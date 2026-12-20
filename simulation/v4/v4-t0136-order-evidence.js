import { assertV4InvoiceSource } from './v4-run-invoice-source.js';
import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';
import { bindV4CustomerSale } from './v4-t0136-sales-handoff.js';

// A physical-goods source must supply saved runtime evidence, not reconstructed fixture events.
export function projectV4OrderEvidence({ invoiceSource, finishedEvents }) {
  assertV4InvoiceSource(invoiceSource);
  const { runId, startDate, lastProcessedThroughDate } = invoiceSource;
  if (!Array.isArray(finishedEvents)) throw new Error('Fertigwarenereignisse sind erforderlich.');
  for (const event of finishedEvents) {
    if (event?.runId !== runId || typeof event.date !== 'string'
      || event.date < startDate || event.date > lastProcessedThroughDate) {
      throw new Error('Fertigwarenereignis liegt außerhalb des Laufs oder des verarbeiteten Zeitraums.');
    }
    if (event.type === 'shipment' && (typeof event.orderId !== 'string' || !event.orderId.trim())) {
      throw new Error('Der Versand benötigt eine Auftragsreferenz.');
    }
  }

  const { lots, shipments } = projectV4FinishedGoods(finishedEvents);
  const sales = bindV4CustomerSale({
    runId, shipments, invoices: invoiceSource.invoices.map(invoice => ({ ...invoice, runId })),
  });
  const invoiced = new Set(sales.map(sale => sale.shipmentId));
  return {
    runId, lots, shipments, sales,
    uninvoicedShipmentIds: shipments.filter(shipment => !invoiced.has(shipment.id)).map(shipment => shipment.id),
  };
}
