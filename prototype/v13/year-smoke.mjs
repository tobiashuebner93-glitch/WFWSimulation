import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { exportRun, importRun } from './run.mjs';

import { buildRegularWorkload } from './regular-workload.mjs';

const { history, state } = buildRegularWorkload();

assert.equal(state.day, 365);
assert.equal(state.closes.length, 12);
assert.ok(state.closes.every(row => row.reconciliation === 'PASS'));
assert.ok(state.closes.every(({ costReport }) => costReport.fixedCents === costReport.idleCents + costReport.nonProductionSpaceCents +
  costReport.jobs.reduce((total, row) => total + row.cents, 0)));
assert.ok(state.effects.some(row => row.kind === 'supplier-payment'));
assert.ok(state.effects.some(row => row.kind === 'vat-payment'));
assert.ok(state.effects.some(row => row.kind === 'customer-payment'));
assert.ok(state.effects.some(row => row.kind === 'manufacturing-adjustment'));
assert.ok(state.operations.orders.some(row => row.kind === 'kauf' && row.status === 'paid'));
assert.ok(state.operations.orders.some(row => row.kind === 'werk' && row.status === 'paid' && row.workAcceptance));
assert.ok(state.operations.orders.some(row => row.spec?.revision === 2 && row.status === 'paid'));
const saved = await exportRun(history);
assert.deepEqual((await importRun(saved)).projection, state);
const paid = state.operations.orders.filter(row => row.status === 'paid');
console.log(JSON.stringify({ date: state.date, actions: history.length, months: state.closes.length,
  inquiries: state.operations.orders.length, paidPurchaseOrders: paid.filter(row => row.kind === 'kauf').length,
  paidWorkOrders: paid.filter(row => row.kind === 'werk').length, bankCents: state.balances.bank,
  receivableCents: state.balances.receivable, payableCents: -state.balances.payable,
  operatingPayableCents: -state.balances.overheadPayable, vatPayments: state.effects.filter(row => row.kind === 'vat-payment').length,
  manufacturingAdjustments: state.effects.filter(row => row.kind === 'manufacturing-adjustment').length,
  journalEffects: state.effects.length, saveBytes: Buffer.byteLength(saved), saveSha256: createHash('sha256').update(saved).digest('hex'),
}));
