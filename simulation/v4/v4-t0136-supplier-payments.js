import { projectV4SupplierJournal } from './v4-t0136-supplier-journal.js';

const isDate = value => typeof value === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isCents = value => Number.isSafeInteger(value) && value >= 0;

function addCents(balance, amount) {
  const result = balance + amount;
  if (!isCents(result)) throw new Error('Bankbestand überschreitet den Centbereich.');
  return result;
}

// A payment action records only the selection and workday. Amount and references
// are reconstructed from the confirmed supplier invoice.
export function projectV4SupplierPayments({
  runId, startDate, throughDate, openingBankCents, customerJournal, supplierEvents, payments,
}) {
  if (!isId(runId) || !runId.startsWith('V4|') || !isDate(startDate) || !isDate(throughDate)
    || throughDate < startDate || !isCents(openingBankCents) || !Array.isArray(customerJournal)
    || !Array.isArray(supplierEvents) || !Array.isArray(payments)) {
    throw new Error('Lieferantenzahlung benötigt Lauf, Tagesstand und belegten Bankbestand.');
  }
  const invoices = new Map();
  for (const event of supplierEvents) {
    if (event?.runId !== runId || !isDate(event.date) || event.date < startDate || event.date > throughDate
      || !['receipt_accepted', 'supplier_invoice', 'material_issue'].includes(event.type)) {
      throw new Error('Beschaffungsbeleg liegt außerhalb des Zahlungslaufs.');
    }
    if (event.type === 'supplier_invoice') invoices.set(event.id, event);
  }
  projectV4SupplierJournal({ runId, events: supplierEvents });

  const receipts = [];
  const seenJournalIds = new Set();
  for (const event of customerJournal) {
    if (event?.runId !== runId || !isId(event.journalEventId) || seenJournalIds.has(event.journalEventId)
      || !isDate(event.effectiveDate) || event.effectiveDate < startDate || event.effectiveDate > throughDate
      || !isCents(event.bankEffectCents)) throw new Error('Kundenbuch und Banklauf stimmen nicht überein.');
    seenJournalIds.add(event.journalEventId);
    if (event.bankEffectCents === 0) continue;
    if (event.type !== 'customer_full_payment_received' || !isDate(event.processedOnDate)
      || event.processedOnDate < event.effectiveDate || event.processedOnDate > throughDate) {
      throw new Error('Bankgutschrift benötigt einen bereits verarbeiteten Kundenzahlungsbeleg.');
    }
    receipts.push(event);
  }
  receipts.sort((first, second) => first.processedOnDate.localeCompare(second.processedOnDate));

  let bankCents = openingBankCents;
  let receiptIndex = 0;
  let previousDate = '';
  const paid = new Set();
  const events = [];
  for (const payment of payments) {
    const invoice = invoices.get(payment?.invoiceId);
    const date = payment?.date;
    if (!invoice || invoice.valuationStatus !== 'documented_inventory_cost' || paid.has(invoice.id)
      || !isDate(date) || date < invoice.date || date < previousDate || date > throughDate
      || [0, 6].includes(new Date(date).getUTCDay())
      || Object.keys(payment).length !== 2) {
      throw new Error('Lieferantenzahlung benötigt eine offene belegte Rechnung und einen gültigen Zahlungstag.');
    }
    while (receiptIndex < receipts.length && receipts[receiptIndex].processedOnDate <= date) {
      bankCents = addCents(bankCents, receipts[receiptIndex].bankEffectCents);
      receiptIndex += 1;
    }
    if (bankCents < invoice.amountCents) throw new Error('Das Bankguthaben reicht für die Vollzahlung nicht aus.');
    bankCents -= invoice.amountCents;
    paid.add(invoice.id);
    previousDate = date;
    events.push({
      runId, type: 'supplier_payment', id: `ZA-${invoice.id}`, invoiceId: invoice.id, date,
      amountCents: invoice.amountCents, authorizationRef: `manual:${invoice.id}:${date}`,
    });
  }
  for (const receipt of receipts.slice(receiptIndex)) bankCents = addCents(bankCents, receipt.bankEffectCents);

  // Same-day invoice evidence precedes payment even if entered by another adapter.
  const combined = [...supplierEvents, ...events].sort((first, second) => first.date.localeCompare(second.date));
  projectV4SupplierJournal({ runId, events: combined });
  return { events, bankCents };
}
