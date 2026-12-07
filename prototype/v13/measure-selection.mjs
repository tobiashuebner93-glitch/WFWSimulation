import { isoDay } from './profile.mjs';

export const measureCriteria = Object.freeze(['Terminwirkung', 'Qualitätswirkung', 'Umsetzungsleichtigkeit']);
export const measureProfiles = Object.freeze([
  Object.freeze({ id: 'deadline', label: 'Termin sichern', weights: Object.freeze([60, 25, 15]) }),
  Object.freeze({ id: 'quality', label: 'Qualität absichern', weights: Object.freeze([25, 60, 15]) }),
]);

export function measureSelectionPlans(ops, availableActions) {
  const relevantOrders = ops.orders.filter(order => order.status === 'contract' &&
    order.spec?.device && Number.isSafeInteger(order.receiptDay) && order.procurement?.inventoryKind !== 'resale-goods');
  const plans = [];
  for (const order of relevantOrders) {
    const competing = relevantOrders.find(other => other.id !== order.id && other.spec.device === order.spec.device);
    if (!competing) continue;
    const prefix = 'order-' + order.id + '-';
    const available = availableActions.filter(action => action.id.startsWith(prefix));
    const priority = available.find(action => action.id === prefix + 'prioritize');
    const assignment = available.find(action => /^assign-E[0-9]+-60$/.test(action.id.slice(prefix.length)));
    const hold = available.find(action => action.id === prefix + 'hold-material');
    if (!priority || !assignment || !hold) continue;
    plans.push({
      orderId: order.id, contractId: order.contractId, competingOrderId: competing.id, device: order.spec.device,
      alternatives: [
        { id: 'prioritize', label: 'Auftrag in der Fertigung vorziehen', operationId: priority.id,
          ratings: [5, 2, 5], detail: 'Rückt in der Reihenfolge nach vorn. Die gemeinsame Kapazität wächst dadurch nicht.' },
        { id: 'assign', label: assignment.label, operationId: assignment.id,
          ratings: [4, 3, 3], detail: 'Reserviert 60 Minuten einer werksseitig verfügbaren Kraft. Diese Zeit fehlt anderen Aufgaben.' },
        { id: 'inspect', label: 'Material bis zur Freigabe prüfen', operationId: hold.id,
          ratings: [2, 5, 3], detail: 'Sperrt das Los bis zur dokumentierten Prüfentscheidung und kann den Fertigungsstart verschieben.' },
      ],
    });
  }
  return plans;
}

export function weighMeasures(plan, profileId) {
  const profile = measureProfiles.find(row => row.id === profileId);
  if (!plan || plan.alternatives.length !== 3 || !profile) {
    throw new RangeError('Maßnahmenvergleich benötigt einen belegten Engpass, drei verfügbare Maßnahmen und eine gültige Gewichtung.');
  }
  const weights = [...profile.weights];
  const alternatives = plan.alternatives.map(row => {
    const ratings = [...row.ratings];
    const score = ratings.reduce((sum, rating, index) => sum + rating * weights[index], 0) / 100;
    return { ...row, ratings, score };
  });
  return { ...plan, profileId, criteria: [...measureCriteria], weights, alternatives,
    bestScore: Math.max(...alternatives.map(row => row.score)) };
}

export function releaseMeasure(plan, { profileId, measureId }, day, apply) {
  const comparison = weighMeasures(plan, profileId);
  const selected = comparison.alternatives.find(row => row.id === measureId);
  if (!selected) throw new RangeError('Maßnahme gehört nicht zum aktuellen Engpassvergleich.');
  const decision = {
    ...comparison, id: 'NW-' + plan.orderId, day, date: isoDay(day),
    measureId, operationId: selected.operationId, operationLabel: selected.label, score: selected.score,
  };
  return { decision, effects: apply(selected.operationId) };
}
