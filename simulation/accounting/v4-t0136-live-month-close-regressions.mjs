import assert from 'node:assert/strict';
import { createV4T0136OpeningEvidence } from './v4-run-save-2.js';
import { advanceV4InvoiceSource, createV4InvoiceSource, V4_INVOICE_SOURCE_ONLINE_VERSION } from './v4-run-invoice-source.js';
import { applyV4LiveOrderAction, createV4LiveOrders, issueV4LiveOrderInvoice } from './v4-t0136-live-orders.js';
import { applyV4InvoiceSourceEvents, createV4T0136FinanceLedger } from './v4-t0136-finance-ledger.js';
import { projectV4LiveMonthClose } from './v4-t0136-live-month-close.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4SupplierInvoiceEvidence } from './v4-t0136-supplier-invoice-evidence.js';

const runId = 'V4|live-month-regression';
const effectiveDate = '2027-01-01';
const balances = { bankCents: 1000000, receivableCents: 0, revenueCents: 0, simTaxCents: 0, receivableLossCents: 0 };
const financeOpening = await createV4T0136OpeningEvidence({
  runId, effectiveDate, balances, sourceRefsByBalance: { bankCents: 'decision-log:D-0233' },
});
let financeLedger = createV4T0136FinanceLedger({ runId, openingBalances: balances, openingFingerprint: financeOpening.fingerprint });
let invoiceSource = createV4InvoiceSource({ runId, startDate: effectiveDate,
  customerProfilesById: { buyer: 'on_time' }, version: V4_INVOICE_SOURCE_ONLINE_VERSION });
let orders = createV4LiveOrders(runId);
const project = period => projectV4LiveMonthClose({ orders, invoiceSource, financeLedger, financeOpening, period });
const action = (date, type, args) => {
  orders = applyV4LiveOrderAction(orders, { date, type, ...args });
};
assert.throws(() => project('2027-01'), /noch nicht abgeschlossen/);
assert.throws(() => project('2027-13'), /gültige Periode/);

for (let today = new Date(`${effectiveDate}T12:00:00Z`); today.toISOString().slice(0, 10) <= '2027-02-26';
  today.setUTCDate(today.getUTCDate() + 1)) {
  if ([0, 6].includes(today.getUTCDay())) continue;
  const date = today.toISOString().slice(0, 10);
  invoiceSource = advanceV4InvoiceSource(invoiceSource, date);
  if (date === '2027-01-25') action(date, 'create', { name: 'Halterung', quantity: 2, netCents: 12000, customerId: 'buyer' });
  if (date === '2027-01-26') action(date, 'produce', { orderId: 'AUF-1' });
  if (date === '2027-01-27') action(date, 'ship', { orderId: 'AUF-1' });
  if (date === '2027-01-28') {
    ({ orders, invoiceSource } = issueV4LiveOrderInvoice(orders, invoiceSource, 'AUF-1'));
  }
  financeLedger = applyV4InvoiceSourceEvents(financeLedger, invoiceSource);
}

const january = project('2027-01');
assert.equal(january.status, 'PENDING');
assert.equal(january.customerStatus, 'PASS');
assert.equal(january.reconciled.checks.bankCents.actualCents, 1000000);
assert.equal(january.reconciled.checks.receivableCents.actualCents, 14280);
assert.equal(january.reconciled.checks.simTaxCents.actualCents, 2280);
assert.equal(january.reconciled.checks.payableCents.status, 'PENDING');
assert.equal(january.reconciled.resultCents, 12000);
assert.deepEqual(january.orders.invoiceIds, ['AR-AUF-1']);
assert.deepEqual(january.orders.unvaluedShipmentIds, ['LS-AUF-1']);
assert.deepEqual(january.orders.unvaluedLotIds, ['FE-AUF-1']);
assert.match(january.pendingReasons.join(' '), /Herstellkosten/);

const february = project('2027-02');
assert.equal(february.status, 'PENDING');
assert.equal(february.customerStatus, 'PASS');
assert.equal(february.reconciled.opening.Forderungen, 14280);
assert.equal(february.reconciled.checks.bankCents.actualCents, 1014280);
assert.equal(february.reconciled.checks.receivableCents.actualCents, 0);
assert.equal(february.reconciled.resultCents, 0);
assert.equal(february.reconciled.evidence.length, 1);
assert.deepEqual(project('2027-01'), january);
assert.throws(() => project('2027-03'), /noch nicht abgeschlossen/);
assert.throws(() => projectV4LiveMonthClose({
  orders, invoiceSource, financeOpening, financeLedger: { ...financeLedger, sourceEvents: [] }, period: '2027-01',
}), /demselben Lauf/);
assert.throws(() => projectV4LiveMonthClose({
  orders: { ...orders, finishedEvents: [] }, invoiceSource, financeOpening, financeLedger, period: '2027-01',
}), /gespeicherten Belegen/);

let procurement = createV4PhysicalProcurement(runId);
procurement = applyV4PhysicalProcurementAction(procurement, {
  type: 'order', date: '2027-01-25', supplier: 'Metallhandel', materialId: 'Stahl', unit: 'kg',
  quantity: 10, expectedDate: '2027-01-27',
});
procurement = applyV4PhysicalProcurementAction(procurement, { type: 'receive', date: '2027-01-27', orderLineId: 'BEST-1' });
const purchaseInvoice = { runId, id: 'ER-1', date: '2027-01-29', supplier: 'Metallhandel', receiptId: 'WE-1',
  orderLineId: 'BEST-1', quantity: 10, amountBasis: 'net', amountCents: 4000,
  valuationStatus: 'documented_inventory_cost', inventoryCostCents: 4000, valuationRef: 'invoice:ER-1:line-1' };
const supplierEvents = invoices => projectV4SupplierInvoiceEvidence({
  procurement, liveOrders: orders, runId, startDate: effectiveDate, throughDate: invoiceSource.lastProcessedThroughDate, invoices,
}).events;
const projectWithSuppliers = (period, supplierEvidenceEvents) => projectV4LiveMonthClose({
  orders, invoiceSource, financeLedger, financeOpening, period, supplierEvidenceEvents,
});
const supplierJanuary = projectWithSuppliers('2027-01', supplierEvents([purchaseInvoice]));
assert.equal(supplierJanuary.status, 'PENDING');
assert.equal(supplierJanuary.customerStatus, 'PASS');
assert.equal(supplierJanuary.supplierStatus, 'PASS');
assert.equal(supplierJanuary.reconciled.closing.Rohmaterial, 4000);
assert.equal(supplierJanuary.reconciled.checks.payableCents.actualCents, 4000);
assert.equal(supplierJanuary.reconciled.checks.bankCents.actualCents, 1000000);
assert.ok(supplierJanuary.reconciled.evidence.some(entry => entry.sourceEventId === 'ER-1' && entry.sourceRef === 'WE-1'));

const supplierFebruary = projectWithSuppliers('2027-02', supplierEvents([purchaseInvoice]));
assert.equal(supplierFebruary.reconciled.opening.Rohmaterial, 4000);
assert.equal(supplierFebruary.reconciled.opening.Verbindlichkeiten, -4000);
assert.equal(supplierFebruary.reconciled.checks.payableCents.actualCents, 4000);
assert.equal(supplierFebruary.reconciled.checks.bankCents.actualCents, 1014280);
assert.equal(supplierFebruary.reconciled.evidence.length, 1);

const delayedSupplierEvents = supplierEvents([{ ...purchaseInvoice, date: '2027-02-01' }]);
const unvaluedJanuary = projectWithSuppliers('2027-01', delayedSupplierEvents);
assert.equal(unvaluedJanuary.supplierStatus, 'PENDING');
assert.equal(unvaluedJanuary.reconciled.closing.Rohmaterial, 0);
assert.deepEqual(unvaluedJanuary.supplier.pendingReceiptIds, ['WE-1']);
assert.deepEqual(unvaluedJanuary, projectWithSuppliers('2027-01', supplierEvents([])));
const valuedFebruary = projectWithSuppliers('2027-02', delayedSupplierEvents);
assert.equal(valuedFebruary.reconciled.opening.Rohmaterial, 0);
assert.equal(valuedFebruary.reconciled.closing.Rohmaterial, 4000);
assert.equal(valuedFebruary.reconciled.checks.payableCents.actualCents, 4000);
assert.throws(() => projectWithSuppliers('2027-02', [...delayedSupplierEvents,
  { runId, id: 'ZA-1', date: '2027-02-03', type: 'supplier_payment' }]), /Vollzahlungsfreigabe/);
const februaryPaid = projectWithSuppliers('2027-02', [...supplierEvents([purchaseInvoice]),
  { runId, id: 'ZA-1', date: '2027-02-01', type: 'supplier_payment', invoiceId: 'ER-1',
    amountCents: 4000, authorizationRef: 'payment:ER-1' },
  { runId, id: 'ME-1', date: '2027-02-02', type: 'material_issue', materialId: 'Stahl',
    unit: 'kg', quantity: 4, costObjectId: 'AUF-1' }]);
assert.equal(februaryPaid.reconciled.checks.payableCents.actualCents, 0);
assert.equal(februaryPaid.reconciled.checks.bankCents.actualCents, 1010280);
assert.equal(februaryPaid.reconciled.closing.Rohmaterial, 2400);
assert.equal(februaryPaid.reconciled.closing['Unfertige Erzeugnisse'], 1600);
assert.throws(() => projectWithSuppliers('2027-02', delayedSupplierEvents.map(event => ({ ...event, runId: 'V4|fremd' }))),
  /desselben Laufs/);
console.log('V4 live monthly close: January invoice, February payment, scoped supplier postings, carry-forward and source validation PASS');
