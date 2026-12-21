import assert from 'node:assert/strict';
import { advanceOrderRun, createOrderRun, operations } from './v4-accounting-order-run.js';
import { buildAccountingOrderSave2Check, verifyAccountingOrderSave2Check } from './v4-accounting-order-save2-check.js';

const costs = { poolCents: 3000, productionMinutes: 48, orderMinutes: 40 };
const play = (count, costInputs = costs) => operations.slice(0, count)
  .reduce((run, operation) => advanceOrderRun(run, operation), createOrderRun('payment', costInputs));
for (const [count, bank, receivable, invoiceCount] of [[6, 993000, 0, 0], [7, 993000, 11900, 1], [9, 1004900, 0, 1]]) {
  const order = play(count);
  const { save2, reconciliation } = await buildAccountingOrderSave2Check(order);
  assert.equal(save2.invoiceSource.invoices.length, invoiceCount);
  assert.equal(reconciliation.shipmentId, 'LS-01');
  assert.equal(reconciliation.bankCents, bank);
  assert.equal(reconciliation.receivableCents, receivable);
  assert.deepEqual(await verifyAccountingOrderSave2Check(order, JSON.parse(JSON.stringify(save2))), reconciliation);
  await assert.rejects(() => verifyAccountingOrderSave2Check(play(count, { ...costs, poolCents: 3001 }), save2), /gehört nicht/);
}
const defaultOrder = count => operations.slice(0, count)
  .reduce((run, operation) => advanceOrderRun(run, operation), createOrderRun('default', costs));
for (const [count, receivable, netLoss] of [[6, 0, 0], [8, 11900, 0], [9, 0, 10000]]) {
  const order = defaultOrder(count);
  const { save2, reconciliation } = await buildAccountingOrderSave2Check(order);
  assert.equal(reconciliation.bankCents, 993000);
  assert.equal(reconciliation.receivableCents, receivable);
  assert.equal(reconciliation.netLossCents, netLoss);
  const invoice = save2.invoiceSource.invoices.find(row => row.invoiceId === 'AR-01');
  if (count >= 8) {
    assert.equal(invoice.sequence, 84);
    assert.equal(invoice.paymentDate, '2027-02-04');
    assert.equal(invoice.terminalOutcome, 'final_full_default');
  }
  const entries = save2.financeLedger.journalEvents.filter(row => row.invoiceId === 'AR-01');
  assert.equal(entries.filter(row => row.type === 'simtax_default_correction').length, Number(count === 9));
  if (count === 9) assert.equal(entries.at(-1).period, '2027-02');
  assert.deepEqual(await verifyAccountingOrderSave2Check(order, JSON.parse(JSON.stringify(save2))), reconciliation);
}
console.log('V4 staged order / SAVE-2 check: pre-invoice, receivable, month close and cross-order binding PASS');
