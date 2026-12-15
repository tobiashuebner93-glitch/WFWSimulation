import { grantOrderId, ownRightTerms } from './manufacturing-license.mjs';
import { dueDay, taxCents } from './profile.mjs';

const invoiceId = 'AR-' + grantOrderId;
const netCents = ownRightTerms.feeCents;
const vatCents = taxCents(netCents);
const grossCents = netCents + vatCents;
const debit = (account, debitCents) => ({ account, debitCents, creditCents: 0 });
const credit = (account, creditCents) => ({ account, debitCents: 0, creditCents });

export function grantInvoiceEffect(contract, day) {
  if (!contract || contract.lastDay !== day || contract.id !== grantOrderId) return null;
  return { id: invoiceId, kind: 'license-grant-invoice', day, orderId: grantOrderId, invoiceId,
    amount: netCents, acceptanceDay: contract.acceptedDay, sourceId: contract.sourceId };
}

export function grantPaymentEffect(invoice, day) {
  if (!invoice || invoice.documentId !== invoiceId || day < invoice.day) return null;
  return { id: 'ZAHLUNG:' + invoiceId, kind: 'license-grant-payment', day, orderId: grantOrderId,
    invoiceId, amount: grossCents };
}

export function grantInvoiceLines(invoice) {
  return [debit('receivable', invoice.grossCents), credit('revenue', invoice.netCents),
    credit('outputVat', invoice.taxCents)];
}

export const grantPaymentLines = () => [debit('bank', grossCents), credit('receivable', grossCents)];

export function grantPosting(ledger, event, order) {
  if (!ledger.regularVat || ledger.entityId || event.orderId !== grantOrderId || event.invoiceId !== invoiceId) {
    throw new RangeError('Lizenzverkauf benötigt die eindeutige reguläre Inlandsrechnung.');
  }
  if (event.kind === 'license-grant-invoice') {
    if (order.customerInvoice || event.id !== invoiceId || event.amount !== netCents ||
        !Number.isSafeInteger(event.acceptanceDay) || event.acceptanceDay < 0 ||
        event.day !== event.acceptanceDay + 13 || event.sourceId !== ownRightTerms.id) {
      throw new RangeError('Die Lizenzrechnung benötigt die beendete Modelllaufzeit und die gebundene Vergütung.');
    }
    const invoice = { id: event.id, documentId: event.invoiceId, day: event.day, netCents, grossCents,
      taxCents: vatCents, dueDay: dueDay(event.day), acceptanceDay: event.acceptanceDay, sourceId: event.sourceId };
    order.customerInvoice = invoice;
    return grantInvoiceLines(invoice);
  }
  const expected = grantPaymentEffect(order.customerInvoice, event.day);
  if (!expected || order.customerPayment || event.id !== expected.id || event.amount !== expected.amount) {
    throw new RangeError('Lizenzeingang benötigt die vollständig offene Rechnung.');
  }
  order.customerPayment = { id: event.id, invoiceId: order.customerInvoice.id, grossCents, day: event.day };
  return grantPaymentLines();
}

export function validateGrantJournalEntry(entry, order) {
  const invoice = order?.customerInvoice;
  if (entry.orderId !== grantOrderId || entry.documentId !== invoiceId || invoice?.sourceId !== ownRightTerms.id ||
      invoice.netCents !== netCents || invoice.taxCents !== vatCents || invoice.grossCents !== grossCents ||
      invoice.day !== invoice.acceptanceDay + 13 || invoice.dueDay !== dueDay(invoice.day)) return false;
  const issue = entry.kind === 'license-grant-invoice';
  return entry.day === (issue ? invoice.day : order.customerPayment?.day) &&
    JSON.stringify(entry.lines) === JSON.stringify(issue ? grantInvoiceLines(invoice) : grantPaymentLines());
}
