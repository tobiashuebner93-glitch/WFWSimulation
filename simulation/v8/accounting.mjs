const sum = list => list.reduce((total, value) => total + value, 0);
const names = { bank: 'Bank', capital: 'Eigenkapital', asset: 'Maschinen', debt: 'Darlehen',
  ar: 'Forderungen', sales: 'Umsatz', direct: 'Direkte Auftragskosten', overhead: 'Werkstattkosten',
  interest: 'Zinsaufwand', depreciation: 'Abschreibung' };

function distribute(amount, weights) {
  const full = sum(weights);
  if (!full) return { cuts: weights.map(() => 0), remainder: 0 };
  const cuts = weights.map(weight => Math.floor(amount * weight / full));
  const order = weights.map((weight, i) => ({ i, remainder: amount * weight % full }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i);
  const remainder = amount - sum(cuts);
  for (const { i } of order.slice(0, remainder)) cuts[i]++;
  return { cuts, remainder };
}

function costSheet(period, drivers, overhead, capacity) {
  const fixed = period.fixedShopCents;
  const variable = overhead - fixed;
  const plans = [fixed, period.variableShopCents, period.assetDepreciationCents];
  const pools = [
    { name: 'Verwaltung', nature: 'Fix', basis: 'Flächenanteile', cents: fixed, weights: drivers.area },
    { name: 'Werkstattbetrieb', nature: 'Variabel', basis: 'Maschinenzeitanteile', cents: variable, weights: drivers.machine },
    { name: 'Maschinen', nature: 'Fix', basis: 'Maschinenzeitanteile', cents: period.assetDepreciationCents, weights: drivers.machine },
  ].map((pool, index) => {
    const weights = pool.weights.map((weight, i) => period.orders[i].quantity ? weight : 0);
    const units = sum(weights);
    const { cuts, remainder } = distribute(pool.cents, weights);
    return { ...pool, cuts, remainder, planCents: plans[index], planRate: plans[index] / sum(pool.weights),
      actualRate: units ? pool.cents / units : null };
  });
  const jobs = period.orders.map((order, index) => {
    const direct = (order.unitMaterialCents + order.unitLabourCents) * order.quantity;
    const overheadCents = sum(pools.map(pool => pool.cuts[index]));
    const variableOverhead = pools[1].cuts[index];
    const total = direct + overheadCents;
    return { ...order, direct, overheadCents, total, unitCents: order.quantity ? Math.round(total / order.quantity) : null,
      contributionCents: order.revenueCents - direct - variableOverhead };
  });
  return { pools, jobs, poolTotalCents: sum(pools.map(pool => pool.cents)), allocatedCents: sum(jobs.map(job => job.overheadCents)),
    unallocatedCents: sum(pools.map(pool => pool.cents - sum(pool.cuts))),
    contributionCents: sum(jobs.map(job => job.contributionCents)), capacity };
}

export function projectAccounting({ plan, elapsed, drivers, measureMonth }) {
  const totals = Object.fromEntries(Object.keys(names).map(key => [key, 0]));
  const posted = new Set();
  const ledger = [];
  function post(id, date, label, amount, debit, credit) {
    if (!amount) return;
    if (posted.has(id) || !Number.isSafeInteger(amount) || amount < 0) throw new Error('Doppelter oder ungültiger Beleg.');
    posted.add(id);
    totals[debit] += amount;
    totals[credit] -= amount;
    ledger.push({ id, date, label, amount, debit: names[debit], credit: names[credit] });
  }
  post('ERÖFFNUNG', '2027-01-01', 'Eröffnungsbank', plan.openingBankCents, 'bank', 'capital');
  const months = [];
  let previousResult = 0;
  let savings = 0;
  for (const period of plan.periods.slice(0, elapsed)) {
    const from = ledger.length;
    const month = period.month;
    const openingBankCents = totals.bank;
    const reduction = measureMonth !== null && month >= measureMonth ? Math.round(period.variableShopCents / 5) : 0;
    savings += reduction;
    const t = period.transactions;
    const events = [
      ...period.orders.map(order => ({ date: order.invoiceDate, kind: 'invoice', id: order.id + '-R', amountCents: order.revenueCents })),
      ...t,
    ].sort((a, b) => a.date.localeCompare(b.date));
    for (const e of events) {
      const { id, date, amountCents: amount } = e;
      switch (e.kind) {
        case 'loan-draw': post(id, date, 'Darlehensauszahlung', amount, 'bank', 'debt'); break;
        case 'asset-pay': post(id, date, 'Maschinenanschaffung inkl. Nebenkosten', amount, 'asset', 'bank'); break;
        case 'invoice': post(id, date, 'Ausgangsrechnung', amount, 'ar', 'sales'); break;
        case 'customer-pay': post(id, date, 'Zahlung zur Rechnung ' + e.orderId + '-R', amount, 'bank', 'ar'); break;
        case 'order-cost': post(id, date, 'Direkte Auftragskosten ' + e.orderId, amount, 'direct', 'bank'); break;
        case 'overhead': post(id, date, reduction ? 'Werkstattkosten nach Maßnahme' : 'Werkstattkosten', amount - reduction, 'overhead', 'bank'); break;
        case 'loan-service': {
          const installment = plan.offer.schedule[month - 1];
          if (installment.paymentCents !== amount) throw new Error('Abweichende Darlehensrate.');
          post(id + '-Z', date, 'Zins', installment.interestCents, 'interest', 'bank');
          post(id + '-T', date, 'Tilgung', installment.principalCents, 'debt', 'bank');
          break;
        }
        default: throw new Error('Vorgang ohne Buchungsregel.');
      }
    }
    post('AFA-' + month, period.closeDate, 'Planmäßige Abschreibung', period.assetDepreciationCents, 'depreciation', 'asset');
    const netResult = 0 - totals.sales - totals.direct - totals.overhead - totals.interest - totals.depreciation;
    const resultCents = netResult - previousResult;
    previousResult = netResult;
    const assetBasis = plan.capital.purchaseCents + plan.capital.installationCents;
    const depreciationToDate = sum(plan.periods.slice(0, month).map(row => row.assetDepreciationCents));
    const checks = {
      bank: totals.bank === period.endingBankCents + savings,
      debt: -totals.debt === (plan.offer.schedule[month - 1]?.balanceCents ?? 0),
      asset: totals.asset === assetBasis - depreciationToDate,
      result: resultCents === period.resultCents + reduction,
      ledger: sum(Object.values(totals)) === 0,
    };
    const bab = costSheet(period, drivers, period.operatingCostsCents - reduction, period.capacityUnits);
    if (!Object.values(checks).every(Boolean) || bab.allocatedCents + bab.unallocatedCents !== bab.poolTotalCents) throw new Error('Monatsabgleich fehlgeschlagen.');
    months.push({ month, closeDate: period.closeDate, openingBankCents, bankCents: totals.bank, debtCents: 0 - totals.debt,
      assetCents: totals.asset, receivablesCents: totals.ar, resultCents, reduction, checks, ledger: ledger.slice(from),
      bab, utilizationPct: period.utilizationPct });
  }
  return { months, ledger };
}
