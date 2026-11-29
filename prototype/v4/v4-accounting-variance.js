import { createOrderRun, advanceOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';

const casePools = { higher: 3200, lower: 800 };
const baseline = { poolCents: 2000, productionMinutes: 60, orderMinutes: 30 };

function completedOrder(poolCents) {
  const order = createOrderRun('payment', { ...baseline, poolCents });
  return projectOrderRun(operations.reduce((run, operation) => advanceOrderRun(run, operation), order));
}

export function getVarianceCase(caseId) {
  if (!Object.hasOwn(casePools, caseId)) throw new Error('Unbekannter Vergleichsfall.');
  const plan = completedOrder(baseline.poolCents);
  const actual = completedOrder(casePools[caseId]);
  return {
    planCents: plan.bab.finishedCostCents, actualCents: actual.bab.finishedCostCents,
    plannedPoolCents: plan.bab.poolCents, actualPoolCents: actual.bab.poolCents,
    quantity: 1, costObjectId: 'A-01', sourceRefs: ['ME-01', 'WK-01', 'FE-01'],
  };
}

export function gradeVarianceCase(caseId, answer) {
  const { planCents, actualCents } = getVarianceCase(caseId);
  const delta = actualCents - planCents;
  const checks = {
    sign: answer.sign === (delta > 0 ? 'positive' : 'negative'),
    amount: answer.amountCents === Math.abs(delta),
    basis: answer.basis === 'same-order-manufacturing-cost',
    cause: answer.cause === 'workshop-pool',
  };
  return { checks, correct: Object.values(checks).filter(Boolean).length };
}
