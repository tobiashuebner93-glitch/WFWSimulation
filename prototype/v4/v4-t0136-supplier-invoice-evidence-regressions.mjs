import assert from 'node:assert/strict';
import { createV4PhysicalProcurement, applyV4PhysicalProcurementAction } from './v4-t0136-physical-procurement.js';
import { projectV4SupplierInvoiceEvidence } from './v4-t0136-supplier-invoice-evidence.js';
import { projectV4MonthlySupplierPostings } from './v4-t0136-monthly-supplier-postings.js';

const runId = 'V4|supplier-invoice-evidence';
const liveOrders = { runId, orders: [], finishedEvents: [] };
let procurement = createV4PhysicalProcurement(runId);
procurement = applyV4PhysicalProcurementAction(procurement, { type: 'order', date: '2027-01-27',
  supplier: 'Metallhandel', materialId: 'Stahl', unit: 'kg', quantity: 10, expectedDate: '2027-01-29' });
procurement = applyV4PhysicalProcurementAction(procurement, { type: 'receive', date: '2027-01-29', orderLineId: 'BEST-1' });
const inputs = { procurement, liveOrders, runId, startDate: '2027-01-01', throughDate: '2027-02-02' };
const unknown = { id: 'ER-1', runId, date: '2027-02-01', supplier: 'Metallhandel', receiptId: 'WE-1',
  orderLineId: 'BEST-1', quantity: 10, amountCents: 4000, amountBasis: 'net', valuationStatus: 'unknown' };
const documented = { ...unknown, valuationStatus: 'documented_inventory_cost',
  inventoryCostCents: 4000, valuationRef: 'invoice:ER-1:line-1' };
const project = (...invoices) => projectV4SupplierInvoiceEvidence({ ...inputs, invoices });

assert.deepEqual(project().missingInvoiceReceiptIds, ['WE-1']);
assert.deepEqual(project(unknown).missingInvoiceReceiptIds, []);
assert.deepEqual(project(unknown).pendingValuationReceiptIds, ['WE-1']);
const unknownMonth = projectV4MonthlySupplierPostings({ runId, period: '2027-02', events: project(unknown).events });
assert.equal(unknownMonth.status, 'PENDING');
assert.deepEqual(unknownMonth.postings, []);
assert.equal(unknownMonth.bankEffectCents, 0);

const { events, pendingValuationReceiptIds } = project(documented);
assert.deepEqual(events.map(event => event.id), ['WE-1', 'ER-1']);
assert.deepEqual(pendingValuationReceiptIds, []);
const january = projectV4MonthlySupplierPostings({ runId, period: '2027-01', events });
const february = projectV4MonthlySupplierPostings({ runId, period: '2027-02', events });
assert.equal(january.status, 'PENDING');
assert.equal(january.payableCents, 0);
assert.deepEqual(january.postings, []);
assert.equal(february.payableCents, 4000);
assert.equal(february.bankEffectCents, 0);
assert.equal(february.postings[0].sourceRef, 'WE-1');
assert.deepEqual(february.postings[0].lines, [
  { account: 'Rohmaterial', debitCents: 4000, creditCents: 0 },
  { account: 'Verbindlichkeiten', debitCents: 0, creditCents: 4000 },
]);
assert.deepEqual(project({ ...documented, date: '2027-01-29' }).events.map(event => event.id), ['WE-1', 'ER-1']);
for (const mismatch of [{ runId: 'V4|fremd' }, { quantity: 9 }, { orderLineId: 'BEST-99' }, { receiptId: 'WE-99' },
  { supplier: 'Fremd' }, { date: '2027-01-28' }, { date: '2027-02-03' }, { amountCents: 0 }, { id: 'WE-1' }]) {
  assert.throws(() => project({ ...unknown, ...mismatch }), /Wareneingang/);
}
assert.throws(() => project(unknown, { ...unknown, id: 'ER-2' }), /Wareneingang/);
assert.throws(() => project({ ...documented, amountBasis: 'unknown' }), /Nettokostenquelle/);
assert.throws(() => project({ ...unknown, inventoryCostCents: 4000 }), /Nettokostenquelle/);
assert.throws(() => project({ ...documented, inventoryCostCents: 2000 }), /Nettokostenquelle/);
const otherOrder = applyV4PhysicalProcurementAction(inputs.procurement, {
  type: 'order', date: '2027-02-01', supplier: documented.supplier, materialId: 'Stahl',
  unit: 'kg', quantity: 10, expectedDate: '2027-02-02',
});
const otherReceipt = applyV4PhysicalProcurementAction(otherOrder, {
  type: 'receive', date: '2027-02-02', orderLineId: 'BEST-2',
});
assert.throws(() => projectV4SupplierInvoiceEvidence({ ...inputs, procurement: otherReceipt, invoices: [
  documented, { ...documented, id: 'ER-2', receiptId: 'WE-2', orderLineId: 'BEST-2', date: '2027-02-02' },
] }), /bereits erfasst/);
console.log('V4 supplier invoice evidence: same-run receipt binding, period handoff and unknown valuation PASS');
