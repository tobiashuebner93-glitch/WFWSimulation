import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';
import { projectV4LiveFinishedValuation } from './v4-t0136-live-finished-valuation.js';

const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isCents = value => Number.isSafeInteger(value) && value >= 0;
const isRef = value => typeof value === 'string' && Boolean(value.trim());

function takeSourceShares(sources, targetCents) {
  if (!targetCents) return [];
  const total = BigInt(sources.reduce((sum, source) => sum + source.cents, 0));
  const shares = sources.map((source, index) => {
    const numerator = BigInt(source.cents) * BigInt(targetCents);
    return { index, cents: Number(numerator / total), remainder: numerator % total };
  });
  const centsToAssign = targetCents - shares.reduce((sum, share) => sum + share.cents, 0);
  shares.sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  for (const share of shares.slice(0, centsToAssign)) share.cents++;
  return shares.sort((a, b) => a.index - b.index).filter(share => share.cents > 0).map(({ index, cents }) => {
    sources[index].cents -= cents;
    return { ...sources[index], cents };
  });
}

// Accounting estimates from available evidence, without dated ledger effects.
export function projectV4LiveProductionCosts({ liveOrders, materialValuation, babByPeriod, throughDate }) {
  const material = projectV4LiveFinishedValuation({ liveOrders, materialValuation, throughDate });
  if (!(babByPeriod instanceof Map)) throw new TypeError('Der Loswert benötigt periodisierte BAB-Nachweise.');
  const materialLots = new Map(material.lots.map(lot => [lot.id, lot]));
  const costs = new Map();
  for (const [period, { projection, evidenceThroughDate }] of babByPeriod) {
    if (!isDate(evidenceThroughDate) || projection?.runId !== liveOrders.runId || projection.period !== period
      || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || evidenceThroughDate.slice(0, 7) < period
      || !['PASS', 'PENDING'].includes(projection.status)) {
      throw new Error('BAB-Nachweis gehört nicht zu Lauf, Kostenperiode oder Erfassungsdatum.');
    }
    if (projection.status !== 'PASS' || evidenceThroughDate > throughDate) continue;
    const periodLots = material.lots.filter(lot => lot.date.slice(0, 7) === period && lot.date <= evidenceThroughDate);
    const allocations = new Map();
    for (const entry of projection.allocations) {
      const lot = materialLots.get(entry.lotId);
      if (!lot || lot.orderId !== entry.orderId || lot.date !== entry.date || entry.date.slice(0, 7) !== period
        || entry.date > evidenceThroughDate || allocations.has(lot.id) || !isCents(entry.cents)
        || !Number.isSafeInteger(entry.minutes) || entry.minutes <= 0 || !isRef(entry.sourceRef)
        || !Array.isArray(entry.costSources) || entry.costSources.some(source =>
          !isRef(source.sourceRef) || !isDate(source.date) || source.date.slice(0, 7) !== period
          || source.date > evidenceThroughDate || !isCents(source.cents))
        || entry.costSources.reduce((sum, source) => sum + source.cents, 0) !== entry.cents) {
        throw new Error('BAB-Zuordnung benötigt eindeutige und zeitlich passende Los- und Kostenbelege.');
      }
      allocations.set(lot.id, entry);
    }
    if (periodLots.some(lot => !allocations.has(lot.id))) continue;
    for (const lot of periodLots) {
      if (lot.materialCostCents === null) continue;
      const entry = allocations.get(lot.id);
      const fullCostCents = lot.materialCostCents + entry.cents;
      if (!isCents(fullCostCents)) throw new RangeError('Der Loswert überschreitet den Centbereich.');
      costs.set(lot.id, { fullCostCents, workshopCostCents: entry.cents, valuationAvailableDate: evidenceThroughDate,
        sourceBalances: [{ kind: 'material', sourceRefs: lot.materialCostRefs, cents: lot.materialCostCents },
          ...entry.costSources.map(source => ({ ...source, kind: 'workshop' }))],
        sourceRefs: [...new Set([...lot.materialCostRefs, entry.sourceRef, ...entry.costSources.map(source => source.sourceRef)])] });
    }
  }

  const events = liveOrders.finishedEvents.filter(event => event.date <= throughDate).map(event => {
    if (event.type !== 'finished_lot') return event;
    const cost = costs.get(event.id);
    return { ...event, costCents: cost?.fullCostCents ?? null, costRefs: cost?.sourceRefs ?? [] };
  });
  const fifo = projectV4FinishedGoods(events);
  const lots = fifo.lots.map(({ costCents, remainingCostCents, costRefs, ...lot }) => ({
    ...lot, materialCostCents: materialLots.get(lot.id).materialCostCents, fullCostCents: costCents,
    remainingFullCostCents: remainingCostCents, workshopCostCents: costs.get(lot.id)?.workshopCostCents ?? null,
    valuationAvailableDate: costs.get(lot.id)?.valuationAvailableDate ?? null, sourceRefs: costRefs,
    fullCostStatus: costCents === null ? 'PENDING' : 'VALUED',
  }));
  const shipments = fifo.shipments.map(({ costCents, slices, ...shipment }, index) => {
    const valuationAvailableDate = costCents === null ? null
      : slices.reduce((latest, slice) => {
        const available = costs.get(slice.lotId).valuationAvailableDate;
        return latest < available ? available : latest;
      }, shipment.date);
    const valuedSlices = slices.map(({ costCents: sliceCost, ...slice }) => ({ ...slice, fullCostCents: sliceCost,
      sourceShares: sliceCost === null ? [] : takeSourceShares(costs.get(slice.lotId).sourceBalances, sliceCost) }));
    const materialCostCents = costCents === null ? material.shipments[index].materialCostCents
      : valuedSlices.flatMap(slice => slice.sourceShares).filter(source => source.kind === 'material')
        .reduce((sum, source) => sum + source.cents, 0);
    return { ...shipment, materialCostCents, fullCostCents: costCents,
      valuationAvailableDate, valuationOnShipment: valuationAvailableDate === shipment.date,
      fullCostStatus: costCents === null ? 'PENDING' : 'VALUED',
      slices: valuedSlices };
  });
  return { lots, shipments };
}
