import { defaultCostInputs, projectAccountingCase } from './accounting-case.js';
import { canonicalizeV4Json, parseStrictV4Json } from './v4-run-save.js';

export const operations = Object.freeze([
  'receive', 'supplier-invoice', 'supplier-payment', 'material-and-costs', 'produce',
  'ship', 'customer-invoice', 'resolve-january', 'finish',
]);

const version = 'V4-ACCOUNTING-ORDER-1';
const projectionSteps = [0, 1, 1, 2, 3, 4, 5, 5, 6, 7];

export function projectOrderRun(run) {
  const count = run.actions.length;
  return projectAccountingCase(projectionSteps[count], run.scenario, run.costInputs, {
    receiptOnly: count === 1, shipmentOnly: count === 6,
  });
}

export function createOrderRun(scenario, costInputs = defaultCostInputs) {
  const run = { version, scenario, costInputs: {
    poolCents: costInputs.poolCents, productionMinutes: costInputs.productionMinutes, orderMinutes: costInputs.orderMinutes,
  }, actions: [] };
  projectOrderRun(run);
  return run;
}

export function advanceOrderRun(run, operation) {
  if (!operation || operation !== operations[run.actions.length]) {
    throw new Error('Aktion ist erst nach dem unmittelbar vorhergehenden Beleg möglich.');
  }
  const previous = projectOrderRun(run);
  const action = { operation, evidence: [] };
  const next = { ...run, actions: [...run.actions, action] };
  const view = projectOrderRun(next);
  action.evidence = view.entries.slice(previous.entries.length);
  if (operation === 'receive') action.evidence.push({
    id: 'WE-01', date: '2027-01-04', type: 'receipt_accepted', material: view.stock[0],
  });
  if (view.january && !previous.january) action.evidence.push({ id: 'MA-01', ...view.january });
  return next;
}

export function restoreOrderRun(text) {
  const saved = parseStrictV4Json(text);
  if (saved?.version !== version || !saved.costInputs || !Array.isArray(saved.actions) || saved.actions.length > operations.length) {
    throw new Error('Ungültiger Werkstatt-Spielstand.');
  }
  let replay = createOrderRun(saved.scenario, saved.costInputs);
  for (const action of saved.actions) replay = advanceOrderRun(replay, action?.operation);
  if (canonicalizeV4Json(saved) !== canonicalizeV4Json(replay)) {
    throw new Error('Gespeicherte Belege stimmen nicht mit der rekonstruierten Auftragsfolge überein.');
  }
  return replay;
}
