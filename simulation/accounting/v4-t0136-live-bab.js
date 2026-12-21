const kinds = ['support', 'admin', 'production'];
const isId = value => typeof value === 'string' && value.trim() === value && value.length > 0;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const compareId = (first, second) => first < second ? -1 : first > second ? 1 : 0;

function sumCents(amounts) {
  const total = amounts.reduce((sum, cents) => sum + cents, 0);
  if (!Number.isSafeInteger(total)) throw new RangeError('Der Kostenpool überschreitet den Centbereich.');
  return total;
}

export function allocate(cents, rows) {
  if (!cents) return rows.map(row => ({ id: row.id, cents: 0 }));
  const denominator = rows.reduce((sum, row) => sum + BigInt(row.weight), 0n);
  const shares = rows.map(row => {
    const numerator = BigInt(cents) * BigInt(row.weight);
    return { id: row.id, cents: Number(numerator / denominator), remainder: numerator % denominator };
  });
  const remaining = cents - sumCents(shares.map(share => share.cents));
  shares.sort((first, second) => first.remainder === second.remainder
    ? compareId(first.id, second.id) : first.remainder > second.remainder ? -1 : 1);
  for (const share of shares.slice(0, remaining)) share.cents += 1;
  return shares.sort((first, second) => compareId(first.id, second.id)).map(({ id, cents }) => ({ id, cents }));
}

function checkRows(rows, period, valid, uniqueId) {
  const ids = new Set();
  const sourceRefs = new Set();
  for (const row of rows) {
    if (!row || !isDate(row.date) || row.date.slice(0, 7) !== period || !isId(row.sourceRef)
      || !valid(row) || ids.has(uniqueId(row)) || sourceRefs.has(row.sourceRef)) {
      throw new Error('Der BAB benötigt gültige, eindeutige Belege derselben Monatsperiode.');
    }
    ids.add(uniqueId(row));
    sourceRefs.add(row.sourceRef);
  }
}

// Pure allocation of documented inputs. The caller retains responsibility for source and lot authenticity.
export function projectV4LiveBab({ runId, period, costSources = [], areaUsage = [], productionUsage = [], supportUsage = [] }) {
  if (!isId(runId) || !runId.startsWith('V4|') || typeof period !== 'string'
    || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)
    || ![costSources, areaUsage, productionUsage, supportUsage].every(Array.isArray)) {
    throw new TypeError('Der BAB benötigt eine V4-Laufkennung, Monatsperiode und Beleglisten.');
  }
  checkRows(costSources, period, row => isCount(row.amountCents), row => row.sourceRef);
  checkRows(areaUsage, period, row => isId(row.id) && kinds.includes(row.kind) && isCount(row.areaUnits), row => row.id);
  checkRows(productionUsage, period, row => isId(row.orderId) && isId(row.lotId) && isCount(row.minutes), row => row.lotId);
  const areaById = new Map(areaUsage.map(row => [row.id, row]));
  checkRows(supportUsage, period, row => areaById.get(row.supportId)?.kind === 'support'
    && ['admin', 'production'].includes(areaById.get(row.targetId)?.kind) && isCount(row.usageUnits),
  row => JSON.stringify([row.supportId, row.targetId]));

  const sources = [...costSources].sort((first, second) => compareId(first.sourceRef, second.sourceRef));
  const area = [...areaUsage].sort((first, second) => compareId(first.id, second.id));
  const usage = [...productionUsage].sort((first, second) => compareId(first.lotId, second.lotId));
  const sourceCents = sources.length ? sumCents(sources.map(row => row.amountCents)) : null;
  const pendingReasons = [];
  const status = () => pendingReasons.length ? 'PENDING' : 'PASS';
  if (sourceCents === null) pendingReasons.push('cost_sources_missing');
  if (!kinds.every(kind => area.some(row => row.kind === kind)) || !area.some(row => row.areaUnits > 0)) {
    pendingReasons.push('area_evidence_missing');
  }
  if (pendingReasons.length) {
    return { runId, period, status: status(), pendingReasons, sourceCents,
      costCenters: [], allocations: [], supportTransfers: [], nonProductionCents: null };
  }

  const costCenters = area.map(({ id, kind, areaUnits, sourceRef, date }) => ({
    id, kind, areaUnits, sourceRef, date, cents: 0, costSources: [],
  }));
  const centerById = new Map(costCenters.map(row => [row.id, row]));
  const weights = area.map(({ id, areaUnits }) => ({ id, weight: areaUnits }));
  for (const source of sources) {
    for (const share of allocate(source.amountCents, weights)) {
      const center = centerById.get(share.id);
      center.cents += share.cents;
      if (share.cents) center.costSources.push({ sourceRef: source.sourceRef, date: source.date, cents: share.cents });
    }
  }

  for (const center of costCenters) center.primaryCents = center.cents;
  const supportTransfers = [];
  for (const center of costCenters.filter(row => row.kind === 'support' && row.cents > 0)) {
    const targets = supportUsage.filter(row => row.supportId === center.id);
    if (!targets.some(row => row.usageUnits > 0)) {
      pendingReasons.push('support_usage_missing');
      continue;
    }
    const supportWeights = targets.map(row => ({ id: row.targetId, weight: row.usageUnits }));
    const targetById = new Map(targets.map(row => [row.targetId, row]));
    for (const source of center.costSources) {
      for (const share of allocate(source.cents, supportWeights).filter(row => row.cents > 0)) {
        const target = centerById.get(share.id);
        const usage = targetById.get(share.id);
        target.cents += share.cents;
        const transfer = { ...source, cents: share.cents, supportId: center.id, usageRef: usage.sourceRef };
        target.costSources.push(transfer);
        supportTransfers.push({ ...transfer, targetId: target.id });
      }
    }
    center.cents = 0;
    center.costSources = [];
  }

  const production = costCenters.filter(center => center.kind === 'production');
  const productionCents = sumCents(production.map(center => center.cents));
  const nonProductionCents = sourceCents - productionCents;
  const allocations = [];
  if (!usage.some(row => row.minutes > 0)) {
    pendingReasons.push('production_minutes_missing');
  } else {
    const byLot = new Map(usage.map(({ orderId, lotId, minutes, sourceRef, date }) => [
      lotId, { orderId, lotId, minutes, sourceRef, date, cents: 0, costSources: [] },
    ]));
    const minuteWeights = usage.map(({ lotId, minutes }) => ({ id: lotId, weight: minutes }));
    for (const center of production) {
      for (const source of center.costSources) {
        for (const share of allocate(source.cents, minuteWeights)) {
          const allocation = byLot.get(share.id);
          allocation.cents += share.cents;
          if (share.cents) allocation.costSources.push({ ...source, cents: share.cents, costCenterId: center.id });
        }
      }
    }
    allocations.push(...byLot.values());
  }
  return { runId, period, status: status(), pendingReasons, sourceCents, costCenters, allocations, supportTransfers, nonProductionCents };
}
