import assert from 'node:assert/strict';
import { reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';
import { projectV4MonthlySupplierPostings } from './v4-t0136-monthly-supplier-postings.js';

const runId = 'V4|supplier-month-regression';
const receipt = { runId, date: '2027-01-27', type: 'receipt_accepted', id: 'WE-1',
  orderLineId: 'BEST-1/1', materialId: 'steel', unit: 'kg', quantity: 10 };
const invoice = { runId, date: '2027-01-29', type: 'supplier_invoice', id: 'ER-1',
  orderLineId: receipt.orderLineId, receiptId: receipt.id, quantity: 10, amountCents: 4000,
  valuationStatus: 'documented_inventory_cost', inventoryCostCents: 4000, valuationRef: 'bill-1' };
const payment = { runId, date: '2027-02-12', type: 'supplier_payment', id: 'ZA-1',
  invoiceId: invoice.id, amountCents: 4000, authorizationRef: 'released-1' };
const issue = { runId, date: '2027-02-15', type: 'material_issue', id: 'ME-1',
  materialId: receipt.materialId, unit: receipt.unit, quantity: 5, costObjectId: 'AUF-1' };
const events = [receipt, invoice, payment, issue];
const project = (period, source = events) => projectV4MonthlySupplierPostings({ runId, period, events: source });
const january = project('2027-01');
assert.deepEqual(january, project('2027-01', [receipt, invoice]));
assert.equal(january.status, 'PASS');
assert.equal(january.payableCents, 4000);
assert.equal(january.bankEffectCents, 0);
assert.equal(january.stock[0].valueCents, 4000);
assert.deepEqual(january.postings.map(row => [row.sourceEventId, row.sourceRef]), [['ER-1', 'WE-1']]);
const first = reconcileV4MonthlyJournal({ runId, period: '2027-01',
  opening: { Bank: 1000000, Eigenkapital: -1000000 }, postings: january.postings,
  expectedClosing: { bankCents: 1000000, payableCents: 4000, receivableCents: 0, simTaxCents: 0 } });
assert.equal(first.status, 'PASS');

const february = project('2027-02');
assert.equal(february.payableCents, 0);
assert.equal(february.bankEffectCents, -4000);
assert.equal(february.stock[0].valueCents, 2000);
assert.deepEqual(february.postings.map(row => [row.sourceEventId, row.sourceRef]), [['ZA-1', 'ER-1'], ['ME-1', 'AUF-1']]);
const second = reconcileV4MonthlyJournal({ runId, period: '2027-02',
  opening: first.closing, postings: february.postings,
  expectedClosing: { bankCents: 996000, payableCents: 0, receivableCents: 0, simTaxCents: 0 } });
assert.equal(second.status, 'PASS');
assert.equal(second.closing['Unfertige Erzeugnisse'], 2000);
assert.equal(second.closing.Rohmaterial, 2000);

const missing = projectV4MonthlySupplierPostings({ runId, period: '2027-01' });
assert.equal(missing.status, 'PENDING');
assert.equal(missing.payableCents, null);
assert.equal(project('2027-01', []).status, 'PASS');
const unvalued = project('2027-02', [receipt, { ...invoice, valuationStatus: 'pending' }, payment]);
assert.equal(unvalued.status, 'PENDING');
assert.equal(unvalued.bankEffectCents, -4000);
assert.deepEqual(unvalued.postings, []);
assert.deepEqual(unvalued.pendingReceiptIds, ['WE-1']);
assert.throws(() => project('2027-02', [...events, issue]), /doppelte/);
assert.throws(() => project('2027-01', [{ ...receipt, date: '2027-01-32' }]), /gültige Ereignisdaten/);
console.log('V4 supplier monthly postings: historical scope, AP payment, material, missing source and validation PASS');
