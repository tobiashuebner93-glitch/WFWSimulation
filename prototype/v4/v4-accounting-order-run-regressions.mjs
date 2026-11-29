import assert from 'node:assert/strict';
import { advanceOrderRun, createOrderRun, operations, projectOrderRun, restoreOrderRun } from './v4-accounting-order-run.js';

const costs = { poolCents: 3000, productionMinutes: 48, orderMinutes: 40 };
for (const scenario of ['payment', 'default']) {
  let run = createOrderRun(scenario, costs);
  for (const operation of operations.slice(0, 6)) {
    run = advanceOrderRun(run, operation);
    assert.deepEqual(restoreOrderRun(JSON.stringify(run)), run);
    if (operation === 'receive') {
      assert.equal(projectOrderRun(run).stock[0].pendingQuantity, 10);
      assert.equal(projectOrderRun(run).balance.Verbindlichkeiten, 0);
    }
  }
  assert.equal(run.actions.at(-1).evidence[0].id, 'LS-01');
  assert.equal(projectOrderRun(run).balance.Forderungen, 0);
  assert.throws(() => advanceOrderRun(run, 'ship'));
  const tooEarly = createOrderRun(scenario, costs);
  assert.throws(() => advanceOrderRun(tooEarly, 'customer-invoice'));
  const altered = structuredClone(run);
  altered.actions.at(-1).evidence[0].lines[0][1] += 1;
  assert.throws(() => restoreOrderRun(JSON.stringify(altered)));
  const saved = JSON.stringify(run);
  for (const operation of operations.slice(6)) run = advanceOrderRun(run, operation);
  let restored = restoreOrderRun(saved);
  for (const operation of operations.slice(6)) restored = advanceOrderRun(restored, operation);
  assert.deepEqual(restored, run);
  const view = projectOrderRun(run);
  assert.equal(view.january.assets, view.january.capitalAndLiabilities);
  assert.equal(view.january.result, 5000);
  assert.equal(view.balance.Rohmaterial, 2000);
  assert.equal(view.balance['Herstellkosten des Umsatzes'], 3600);
  assert.equal(view.january.bank, scenario === 'payment' ? 1004900 : 993000);
  assert.equal(view.entries.filter(entry => entry.id === 'AR-01').length, 1);
  assert.equal(view.entries.filter(entry => entry.id === 'ZE-01').length, Number(scenario === 'payment'));
  assert.equal(view.entries.filter(entry => entry.id === 'ST-01').length, Number(scenario === 'default'));
}
console.log('V4 staged order: source actions, pre-invoice restore, balances and terminal outcomes PASS');
