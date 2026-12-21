import assert from 'node:assert/strict';
import { createV4PhysicalProcurement, applyV4PhysicalProcurementAction } from './v4-t0136-physical-procurement.js';
import { projectV4MaterialValuation } from './v4-t0136-material-valuation.js';
import { projectV4MonthlySupplierPostings } from './v4-t0136-monthly-supplier-postings.js';

const runId = 'V4|material-valuation';
const liveOrders = { runId, orders: [], finishedEvents: [] };
let procurement = createV4PhysicalProcurement(runId);
const act = action => { procurement = applyV4PhysicalProcurementAction(procurement, action, liveOrders); };
function receive(materialId, date, position) {
  act({ type: 'order', date, supplier: 'Metallhandel', materialId, unit: 'kg', quantity: 3, expectedDate: date });
  act({ type: 'receive', date, orderLineId: `BEST-${position}` });
}
function consume(orderId, materialId, date, quantity) {
  const lotId = `LOT-${orderId}`;
  liveOrders.orders.push({ id: orderId, lotId, material: { materialId, unit: 'kg', quantity } });
  liveOrders.finishedEvents.push({ type: 'finished_lot', id: lotId, runId, orderId, date });
  act({ type: 'consume', orderId, materialId, unit: 'kg', quantity, date });
}
function invoice(position, date, amountCents) {
  return { id: `ER-${position}`, runId, date, supplier: 'Metallhandel',
    receiptId: `WE-${position}`, orderLineId: `BEST-${position}`, quantity: 3,
    amountCents, amountBasis: 'net', valuationStatus: 'documented_inventory_cost',
    inventoryCostCents: amountCents, valuationRef: `rechnung:${position}` };
}
receive('Stahl', '2027-01-27', 1);
receive('Aluminium', '2027-01-28', 2);
consume('AUF-1', 'Stahl', '2027-01-29', 1);
consume('AUF-2', 'Stahl', '2027-02-02', 2);
consume('AUF-3', 'Aluminium', '2027-02-03', 1);

const input = { procurement, liveOrders, runId, startDate: '2027-01-01', throughDate: '2027-02-04' };
const aluminiumInvoice = invoice(2, '2027-02-01', 1000);
const late = projectV4MaterialValuation({ ...input, invoices: [invoice(1, '2027-02-01', 1000), aluminiumInvoice] });
assert.deepEqual(late.pendingConsumptions.map(({ orderId, reason }) => [orderId, reason]), [
  ['AUF-1', 'cost_unavailable_at_issue'], ['AUF-2', 'prior_unvalued_issue'],
]);
assert.deepEqual(late.valuedConsumptions.map(({ orderId, costCents }) => [orderId, costCents]), [['AUF-3', 333]]);
assert.equal(projectV4MonthlySupplierPostings({ runId, period: '2027-01', events: late.events }).postings.length, 0);

const sameDay = projectV4MaterialValuation({ ...input, invoices: [invoice(1, '2027-01-29', 1000), aluminiumInvoice] });
assert.deepEqual(sameDay.pendingConsumptions, late.pendingConsumptions);
const earlyInvoices = [invoice(1, '2027-01-28', 1000), aluminiumInvoice];
const early = projectV4MaterialValuation({ ...input, invoices: earlyInvoices });
assert.deepEqual(early.pendingConsumptions, []);
assert.deepEqual(early.valuedConsumptions.map(({ id, costCents }) => [id, costCents]), [
  ['ME-1', 333], ['ME-2', 667], ['ME-3', 333],
]);
const january = projectV4MonthlySupplierPostings({ runId, period: '2027-01', events: early.events });
assert.equal(january.postings.find(row => row.sourceEventId === 'ME-1').lines[0].debitCents, 333);
assert.equal(january.bankEffectCents, 0);
assert.deepEqual(projectV4MaterialValuation({ ...input, invoices: earlyInvoices }), early);
assert.throws(() => projectV4MaterialValuation({ ...input,
  invoices: [{ ...earlyInvoices[0], runId: 'V4|fremd' }],
}), /Wareneingang/);
console.log('V4 material valuation: dated source, pending propagation and cent-exact E3 PASS');
