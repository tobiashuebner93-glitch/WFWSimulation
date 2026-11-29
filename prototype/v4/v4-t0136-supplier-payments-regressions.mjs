import assert from 'node:assert/strict';
import { projectV4SupplierPayments } from './v4-t0136-supplier-payments.js';
import { projectV4MonthlySupplierPostings } from './v4-t0136-monthly-supplier-postings.js';

const runId = 'V4|supplier-payment-test';
const supplierEvents = [
  { runId, id: 'WE-1', type: 'receipt_accepted', date: '2027-01-04', orderLineId: 'BEST-1',
    materialId: 'Stahl', unit: 'kg', quantity: 10 },
  { runId, id: 'ER-WE-1', type: 'supplier_invoice', date: '2027-01-05', orderLineId: 'BEST-1', receiptId: 'WE-1',
    quantity: 10, amountCents: 4000, valuationStatus: 'documented_inventory_cost',
    inventoryCostCents: 4000, valuationRef: 'L-42' },
];
const customerReceipt = { runId, journalEventId: 'CJ-1', type: 'customer_full_payment_received',
  effectiveDate: '2027-02-01', processedOnDate: '2027-02-01', bankEffectCents: 20 };
const payment = { invoiceId: 'ER-WE-1', date: '2027-02-01' };
const input = {
  runId, startDate: '2027-01-01', throughDate: '2027-02-02', openingBankCents: 3980,
  customerJournal: [customerReceipt], supplierEvents, payments: [payment],
};

assert.deepEqual(projectV4SupplierPayments(input), projectV4SupplierPayments(structuredClone(input)));
const result = projectV4SupplierPayments(input);
assert.equal(result.bankCents, 0, 'same-day customer receipt funds the full supplier payment');
assert.deepEqual(result.events, [{
  runId, type: 'supplier_payment', id: 'ZA-ER-WE-1', invoiceId: 'ER-WE-1', date: '2027-02-01',
  amountCents: 4000, authorizationRef: 'manual:ER-WE-1:2027-02-01',
}]);
const events = [...supplierEvents, ...result.events];
const january = projectV4MonthlySupplierPostings({ runId, period: '2027-01', events });
const february = projectV4MonthlySupplierPostings({ runId, period: '2027-02', events });
assert.equal(january.payableCents, 4000);
assert.equal(january.bankEffectCents, 0);
assert.equal(february.payableCents, 0);
assert.equal(february.bankEffectCents, -4000);
assert.deepEqual(february.postings[0].lines, [
  { account: 'Verbindlichkeiten', debitCents: 4000, creditCents: 0 },
  { account: 'Bank', debitCents: 0, creditCents: 4000 },
]);
assert.throws(() => projectV4SupplierPayments({ ...input, payments: [{ ...payment, date: '2027-01-29' }] }), /reicht.*nicht aus/);
assert.throws(() => projectV4SupplierPayments({ ...input, customerJournal: [{ ...customerReceipt, processedOnDate: '2027-02-02' }] }), /reicht.*nicht aus/);
assert.throws(() => projectV4SupplierPayments({ ...input, payments: [{ ...payment, date: '2027-01-30' }] }), /Zahlungstag/);
assert.throws(() => projectV4SupplierPayments({ ...input, payments: [payment, payment] }), /offene belegte Rechnung/);
assert.throws(() => projectV4SupplierPayments({ ...input, payments: [{ ...payment, amountCents: 1 }] }), /offene belegte Rechnung/);
assert.throws(() => projectV4SupplierPayments({ ...input, customerJournal: [customerReceipt, customerReceipt] }), /Banklauf/);
assert.throws(() => projectV4SupplierPayments({ ...input, supplierEvents: [{ ...supplierEvents[0], runId: 'V4|foreign' }, supplierEvents[1]] }), /außerhalb/);
assert.equal(projectV4SupplierPayments({ ...input, payments: [] }).bankCents, 4000);
console.log('V4 supplier payments: complete, same-day funded, period-correct and replay-safe PASS');
