import { projectV4SupplierJournal } from './v4-t0136-supplier-journal.js';
import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';
import { bindV4CustomerSale } from './v4-t0136-sales-handoff.js';
import { issueV4InvoiceSource } from './v4-run-invoice-source.js';

// Versioned reference for the bundled one-day scenario. Changing the fixture requires a new reference.
export const workshopShipmentRef = 'example:workshop:v1:LS-01';
export const workshopOrderId = 'BEISPIEL-WERKSTATT-001';

export function projectLinkedWorkshopExample(invoiceSource) {
  const invoice = invoiceSource.invoices.find(row => row.sourceRef === workshopShipmentRef);
  if (!invoice) return null;
  if (invoice.orderId !== workshopOrderId || invoice.netCents !== 10000
    || invoice.originalRoundedSimTaxCents !== 1900 || invoice.grossCents !== 11900) {
    throw new Error('Die Werkstattrechnung stimmt nicht mit dem Beispielauftrag überein.');
  }
  const { runId } = invoiceSource;
  const { material, finished } = buildWorkshopExample(runId, invoice.invoiceDate);
  const [sale] = bindV4CustomerSale({ runId, shipments: finished.shipments, invoices: [{ ...invoice, runId }] });
  return { material, finished, sale };
}

export function issueWorkshopExampleInvoice(invoiceSource, shipments, invoice) {
  bindV4CustomerSale({ runId: invoiceSource.runId, shipments, invoices: [{ ...invoice, runId: invoiceSource.runId }] });
  return issueV4InvoiceSource(invoiceSource, invoice);
}

export function buildWorkshopExample(runId, date) {
  const base = { runId, date };
  const orderLineId = 'WK-BEST-01/1';
  const material = projectV4SupplierJournal({ runId, events: [
    { ...base, type: 'receipt_accepted', id: 'WK-WE-01', orderLineId, materialId: 'steel', unit: 'kg', quantity: 10 },
    { ...base, type: 'supplier_invoice', id: 'WK-ER-01', receiptId: 'WK-WE-01', orderLineId, quantity: 10,
      amountCents: 4000, valuationStatus: 'documented_inventory_cost', inventoryCostCents: 4000,
      valuationRef: 'example:workshop:v1:WK-ER-01' },
    { ...base, type: 'supplier_payment', id: 'WK-ZA-01', invoiceId: 'WK-ER-01', amountCents: 4000,
      authorizationRef: 'example:workshop:v1:approved-payment' },
    { ...base, type: 'material_issue', id: 'WK-ME-01', materialId: 'steel', unit: 'kg', quantity: 5,
      costObjectId: workshopOrderId },
  ] });
  const materialIssue = material.journal.at(-1);
  const finished = projectV4FinishedGoods([
    { type: 'finished_lot', id: 'WK-FE-01', sku: 'WK-TEIL', date, sequence: 1, quantity: 1,
      costCents: materialIssue.cents, costRefs: [materialIssue.sourceEventId] },
    { ...base, type: 'shipment', id: workshopShipmentRef, orderId: workshopOrderId, sku: 'WK-TEIL', quantity: 1 },
  ]);
  return { material, finished };
}
