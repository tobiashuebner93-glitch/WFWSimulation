import { projectV4PhysicalProcurement, restoreV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';

const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isAmount = cents => Number.isSafeInteger(cents) && cents > 0;

// Bind explicit invoice facts. This does not post payments or value material issues.
export function projectV4SupplierInvoiceEvidence({ procurement, liveOrders, runId, startDate, throughDate, invoices }) {
  if (!Array.isArray(invoices)) throw new TypeError('Explizite Lieferantenrechnungen sind erforderlich.');
  const replay = restoreV4PhysicalProcurement(procurement, { runId, startDate, throughDate, liveOrders });
  const { purchases, receipts, consumptions } = projectV4PhysicalProcurement(replay);
  const purchaseById = new Map(purchases.map(purchase => [purchase.id, purchase]));
  const receiptById = new Map(receipts.map(receipt => [receipt.id, receipt]));
  const knownIds = new Set([...purchases, ...receipts, ...consumptions].map(event => event.id));
  const byReceipt = new Map();
  const documentedInvoices = new Set();
  for (const invoice of invoices) {
    const receipt = receiptById.get(invoice?.receiptId);
    const purchase = purchaseById.get(receipt?.orderLineId);
    if (!receipt || !purchase || invoice.runId !== runId || !isId(invoice.id) || knownIds.has(invoice.id)
      || byReceipt.has(receipt.id) || invoice.orderLineId !== purchase.id || invoice.supplier !== purchase.supplier
      || invoice.quantity !== receipt.quantity || !isDate(invoice.date) || invoice.date < receipt.date
      || !throughDate || invoice.date > throughDate || !isAmount(invoice.amountCents)) {
      throw new Error('Lieferantenrechnung passt nicht eindeutig zu Lauf, Lieferant und bestätigtem Wareneingang.');
    }
    const valued = invoice.valuationStatus === 'documented_inventory_cost';
    if (valued ? invoice.inventoryCostCents !== invoice.amountCents || !isId(invoice.valuationRef) || invoice.amountBasis !== 'net'
      : invoice.valuationStatus !== 'unknown' || invoice.inventoryCostCents != null || invoice.valuationRef != null
        || !['net', 'unknown'].includes(invoice.amountBasis)) {
      throw new Error('Der Lagerwert benötigt eine explizite und passende Nettokostenquelle.');
    }
    if (valued) {
      const key = JSON.stringify([purchase.supplier, invoice.valuationRef]);
      if (documentedInvoices.has(key)) throw new Error('Diese Lieferantenrechnung wurde bereits erfasst.');
      documentedInvoices.add(key);
    }
    knownIds.add(invoice.id);
    byReceipt.set(receipt.id, {
      type: 'supplier_invoice', runId, id: invoice.id, date: invoice.date,
      supplier: purchase.supplier, receiptId: receipt.id, orderLineId: purchase.id,
      quantity: receipt.quantity, amountCents: invoice.amountCents, amountBasis: invoice.amountBasis,
      valuationStatus: invoice.valuationStatus,
      ...(valued ? { inventoryCostCents: invoice.inventoryCostCents, valuationRef: invoice.valuationRef } : {}),
    });
  }
  // Same-day receipts precede invoices so the existing supplier projection can replay them.
  const events = [...receipts, ...byReceipt.values()].sort((first, second) =>
    first.date.localeCompare(second.date) || Number(first.type === 'supplier_invoice') - Number(second.type === 'supplier_invoice')
    || first.id.localeCompare(second.id));
  return {
    events,
    missingInvoiceReceiptIds: receipts.filter(receipt => !byReceipt.has(receipt.id)).map(receipt => receipt.id),
    pendingValuationReceiptIds: receipts.filter(receipt =>
      byReceipt.get(receipt.id)?.valuationStatus !== 'documented_inventory_cost').map(receipt => receipt.id),
  };
}
