export const measures = Object.freeze({
  energy: 'Werkstattverbrauch senken',
  discount: 'Schnellere Zahlung mit Preisnachlass anbieten',
  volume: 'Zusatzlos einplanen',
});

const sum = list => list.reduce((total, value) => total + value, 0);
function operatingFacts(period) {
  const [first] = period.orders;
  return {
    quantity: sum(period.orders.map(row => row.quantity)),
    price: first.unitPriceCents,
    unitCost: first.unitMaterialCents + first.unitLabourCents,
    revenue: sum(period.orders.map(row => row.revenueCents)),
    costs: sum(period.orders.map(row => row.quantity * (row.unitMaterialCents + row.unitLabourCents))),
  };
}

export function compareControl({ plan, actual, targets }) {
  const planned = new Map(plan.periods.map(month => [month.closeDate, month]));
  return actual.periods.map(month => {
    const reference = planned.get(month.closeDate);
    if (!reference) throw new RangeError('Plan- und Istperiode stimmen nicht überein.');
    const a = operatingFacts(month);
    const b = operatingFacts(reference);
    const priceCents = a.quantity * (a.price - b.price);
    const plannedShopRate = b.quantity ? reference.variableShopCents / b.quantity : 0;
    const quantityCents = Math.round((a.quantity - b.quantity) * (b.price - b.unitCost - plannedShopRate));
    const salesAndDirectDelta = a.revenue - a.costs - (b.revenue - b.costs);
    const otherCostsCents = month.resultCents - reference.resultCents - salesAndDirectDelta;
    const costCents = salesAndDirectDelta - priceCents - quantityCents + otherCostsCents;
    const bankDeltaCents = month.endingBankCents - reference.endingBankCents;
    const resultDeltaCents = month.resultCents - reference.resultCents;
    return {
      month: month.month, date: month.closeDate, priceCents, quantityCents, costCents, bankDeltaCents, resultDeltaCents,
      bankCents: month.endingBankCents, resultCents: month.resultCents,
      planBankCents: reference.endingBankCents, planResultCents: reference.resultCents,
      warning: month.lowestBankCents < targets.bankCents ? 'Liquiditätsreserve unterschritten' :
        month.utilizationPct > targets.utilizationPct ? 'Auslastung über Soll' : 'Innerhalb der Schwellen',
      sourceRefs: month.transactions.map(item => item.id),
    };
  });
}
