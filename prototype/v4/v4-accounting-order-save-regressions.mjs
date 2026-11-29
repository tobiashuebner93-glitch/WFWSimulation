import assert from 'node:assert/strict';
import { advanceOrderRun, createOrderRun, operations } from './v4-accounting-order-run.js';
import { createAccountingOrderSave, restoreAccountingOrderSave } from './v4-accounting-order-save.js';

function play(scenario, count, poolCents = 3000) {
  return operations.slice(0, count).reduce((run, operation) => advanceOrderRun(run, operation),
    createOrderRun(scenario, { poolCents, productionMinutes: 48, orderMinutes: 40 }));
}
for (const scenario of ['payment', 'default']) {
  for (const count of [0, 6, 9]) {
    const order = play(scenario, count);
    const saved = await createAccountingOrderSave(order);
    assert.equal(saved.save2.saveVersion, 'V4-RUN-SAVE-2');
    assert.deepEqual(await restoreAccountingOrderSave(JSON.stringify(saved)), order);
    assert.deepEqual(await restoreAccountingOrderSave(JSON.stringify(order)), order);
    if (count === 6) assert.ok(!saved.save2.invoiceSource.invoices.some(invoice => invoice.invoiceId === 'AR-01'));
    if (count === 9) {
      const other = await createAccountingOrderSave(play(scenario, count, 3001));
      await assert.rejects(restoreAccountingOrderSave(JSON.stringify({ ...saved, save2: other.save2 })), /gehört nicht/);
      const changed = structuredClone(saved);
      changed.order.actions[5].evidence[0].lines[0][1] += 1;
      await assert.rejects(restoreAccountingOrderSave(JSON.stringify(changed)), /rekonstruierten Auftragsfolge/);
    }
  }
}
console.log('V4 joint order save: both scenarios roundtrip, legacy restore, pre-invoice and mismatched data PASS');
