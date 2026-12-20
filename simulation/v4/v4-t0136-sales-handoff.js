import { assertV4InvoiceSource } from './v4-run-invoice-source.js';
const isId = value => typeof value === 'string' && value.trim().length > 0;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

// Full shipment / one customer invoice. Returns posting evidence without posting a second sale.
export function bindV4CustomerSale({ runId, shipments, invoices }) {
  if (!isId(runId) || !Array.isArray(shipments) || !Array.isArray(invoices)
    || shipments.some(shipment => !isId(shipment?.id))) throw new Error('Laufgebundene Verkaufsbelege sind erforderlich.');
  const deliveries = new Map(shipments.map(shipment => [shipment.id, shipment]));
  if (deliveries.size !== shipments.length) throw new Error('Versandbeleg ist doppelt.');
  const invoiceIds = new Set();
  const claimedDeliveries = new Set();
  return invoices.map(invoice => {
    const shipment = deliveries.get(invoice.sourceRef);
    if (!shipment || invoice.runId !== runId || shipment.runId !== runId || shipment.orderId !== invoice.orderId
      || !isId(invoice.orderId) || !isId(invoice.invoiceId) || invoiceIds.has(invoice.invoiceId) || claimedDeliveries.has(shipment.id)
      || !validDate(shipment.date) || !validDate(invoice.invoiceDate) || shipment.date > invoice.invoiceDate
      || !Number.isSafeInteger(shipment.quantity) || shipment.quantity <= 0
      || !Array.isArray(shipment.slices) || shipment.slices.some(slice => !isId(slice?.lotId)
        || !Number.isSafeInteger(slice.quantity) || slice.quantity <= 0
        || (slice.costCents !== null && (!Number.isSafeInteger(slice.costCents) || slice.costCents < 0)))
      || new Set(shipment.slices.map(slice => slice.lotId)).size !== shipment.slices.length
      || shipment.slices.reduce((sum, slice) => sum + slice.quantity, 0) !== shipment.quantity) {
      throw new Error('Rechnung benötigt einen eindeutigen, passenden Versandbeleg desselben Auftrags und Laufs.');
    }
    invoiceIds.add(invoice.invoiceId);
    claimedDeliveries.add(shipment.id);
    const issueCostCents = shipment.slices.some(slice => slice.costCents === null) ? null
      : shipment.slices.reduce((sum, slice) => sum + slice.costCents, 0);
    if (issueCostCents !== shipment.costCents
      || (issueCostCents !== null && (!Number.isSafeInteger(issueCostCents) || issueCostCents < 0))) {
      throw new Error('Versandwert stimmt nicht mit den FIFO-Entnahmen überein.');
    }
    return {
      runId, orderId: shipment.orderId, invoiceId: invoice.invoiceId, shipmentId: shipment.id,
      shipmentDate: shipment.date, inventoryPeriod: shipment.date.slice(0, 7),
      invoiceDate: invoice.invoiceDate, invoicePeriod: invoice.invoiceDate.slice(0, 7),
      sku: shipment.sku, quantity: shipment.quantity,
      lotSlices: shipment.slices.map(slice => ({ ...slice })),
      valuationStatus: issueCostCents === null ? 'PENDING' : 'VALUED',
      inventoryOutflowCents: issueCostCents, costOfSalesCents: issueCostCents,
    };
  });
}

export function projectV4CustomerSalesFromSource(invoiceSource, shipments) {
  assertV4InvoiceSource(invoiceSource);
  return bindV4CustomerSale({
    runId: invoiceSource.runId,
    invoices: invoiceSource.invoices.map(invoice => ({ ...invoice, runId: invoiceSource.runId })),
    shipments,
  });
}
