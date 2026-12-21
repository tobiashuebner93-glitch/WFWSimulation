import assert from 'node:assert/strict';
import { advanceV4InvoiceSource, createV4InvoiceSource, issueV4InvoiceSource } from './v4-run-invoice-source.js';
import { projectV4OrderEvidence } from './v4-t0136-order-evidence.js';

const runId = 'V4|order-evidence-run';
const date = '2027-02-01';
const openingDate = '2027-01-29';
const unopened = createV4InvoiceSource({ runId, startDate: openingDate, customerProfilesById: { buyer: 'on_time' } });
const opening = advanceV4InvoiceSource(advanceV4InvoiceSource(unopened, openingDate), date);
const finishedEvents = [
  { runId, date: openingDate, type: 'finished_lot', id: 'LOT-01', sku: 'workpiece', quantity: 3, sequence: 1, costCents: 301, costRefs: ['cost-01'] },
  { runId, date: openingDate, type: 'shipment', id: 'DEL-01', orderId: 'order-01', sku: 'workpiece', quantity: 1 },
  { runId, date, type: 'shipment', id: 'DEL-02', orderId: 'order-02', sku: 'workpiece', quantity: 1 },
];
const invoice = {
  invoiceId: 'INV-01', orderId: 'order-01', sourceRef: 'DEL-01', customerId: 'buyer', invoiceDate: date,
  netCents: 100, originalRoundedSimTaxCents: 19, grossCents: 119, roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
};
const invoiceSource = issueV4InvoiceSource(opening, invoice);
const project = (source = invoiceSource, events = finishedEvents) => projectV4OrderEvidence({ invoiceSource: source, finishedEvents: events });

const result = project();
assert.deepEqual(result.uninvoicedShipmentIds, ['DEL-02']);
assert.deepEqual(result.sales.map(row => [
  row.orderId, row.shipmentId, row.inventoryPeriod, row.invoicePeriod, row.costOfSalesCents,
]), [['order-01', 'DEL-01', '2027-01', '2027-02', 100]]);
assert.equal(result.lots[0].remainingQuantity, 1);
assert.deepEqual(project(), result);
assert.deepEqual(project(unopened, []).shipments, []);
assert.throws(() => project(unopened, finishedEvents), /außerhalb/);
assert.throws(() => project({ ...unopened, lastProcessedThroughDate: null }, finishedEvents), /Tagescursor/);
assert.throws(() => project(invoiceSource, [{ ...finishedEvents[0], date: '2027-01-3x' }]), /Fertigwarenevidenz/);
assert.throws(() => project(invoiceSource, [{ ...finishedEvents[0], runId: 'other-run' }, ...finishedEvents.slice(1)]), /außerhalb/);
assert.throws(() => project(invoiceSource, [{ ...finishedEvents[0], date: '2027-01-28' }, ...finishedEvents.slice(1)]), /außerhalb/);
assert.throws(() => project(invoiceSource, [...finishedEvents, { ...finishedEvents[2], id: 'DEL-03', date: '2027-02-02' }]), /außerhalb/);
assert.throws(() => project(invoiceSource, [finishedEvents[0], finishedEvents[2]]), /passenden Versandbeleg/);
assert.throws(() => project(issueV4InvoiceSource(opening, { ...invoice, orderId: 'wrong-order' })), /passenden Versandbeleg/);
assert.throws(() => project(invoiceSource, [finishedEvents[0], { ...finishedEvents[1], orderId: '' }, finishedEvents[2]]), /Auftragsreferenz/);
assert.throws(() => project(invoiceSource, [...finishedEvents, finishedEvents[2]]), /doppelte/);
const pending = project(invoiceSource, [{ ...finishedEvents[0], costCents: null }, ...finishedEvents.slice(1)]);
assert.equal(pending.sales[0].valuationStatus, 'PENDING');
assert.equal(pending.sales[0].costOfSalesCents, null);
console.log('V4 order evidence: two orders, cross-period binding, replay and rejection checks PASS');
