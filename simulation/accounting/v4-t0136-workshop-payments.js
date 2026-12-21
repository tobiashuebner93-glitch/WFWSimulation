const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isCents = value => Number.isSafeInteger(value) && value >= 0;
const isWorkday = value => isDate(value) && ![0, 6].includes(new Date(value).getUTCDay());

function uniqueReference(known, id) {
  if (!isId(id) || known.has(id)) throw new Error('Die Zahlung benötigt einen eindeutigen Beleg.');
  known.add(id);
}

export function projectV4WorkshopPayments({
  runId, startDate, throughDate, openingBankCents, customerJournal, supplierPaymentEvents, workshopJournal, workshopPayments,
}) {
  if (!isId(runId) || !runId.startsWith('V4|') || !isDate(startDate) || !isDate(throughDate)
    || startDate > throughDate || !isCents(openingBankCents)
    || ![customerJournal, supplierPaymentEvents, workshopJournal?.postings, workshopPayments].every(Array.isArray)) {
    throw new Error('Werkstattzahlung benötigt Lauf, Tagesstand und belegten Bankbestand.');
  }
  const withinRun = date => isDate(date) && startDate <= date && date <= throughDate;
  const workshopDebts = new Map();
  for (const posting of workshopJournal.postings) {
    const [expense, payable] = posting?.lines ?? [];
    if (posting?.runId !== runId || posting.source !== 'workshop' || !withinRun(posting.date)
      || !isId(posting.sourceRef) || workshopDebts.has(posting.sourceRef)
      || posting.sourceEventId !== `werkstattkosten:${posting.sourceRef}` || posting.lines.length !== 2
      || expense?.account !== 'Übrige Gemeinkosten' || payable?.account !== 'Werkstattverbindlichkeiten'
      || !isCents(expense.debitCents) || !expense.debitCents || expense.creditCents !== 0
      || payable.debitCents !== 0 || payable.creditCents !== expense.debitCents) {
      throw new Error('Zur Zahlung fehlt eine eindeutig belegte Werkstattverbindlichkeit.');
    }
    workshopDebts.set(posting.sourceRef, { date: posting.date, cents: payable.creditCents });
  }

  const cashEvents = [];
  const customerIds = new Set();
  for (const event of customerJournal) {
    if (event?.runId !== runId || !withinRun(event.effectiveDate) || !isCents(event.bankEffectCents)) {
      throw new Error('Kundenzahlung gehört nicht zum Banklauf.');
    }
    uniqueReference(customerIds, event.journalEventId);
    if (!event.bankEffectCents) continue;
    if (event.type !== 'customer_full_payment_received' || !withinRun(event.processedOnDate)
      || event.processedOnDate < event.effectiveDate) throw new Error('Kundenzahlung ist noch nicht verarbeitet.');
    cashEvents.push({ date: event.processedOnDate, cents: event.bankEffectCents });
  }

  const settledSupplierInvoices = new Set();
  for (const event of supplierPaymentEvents) {
    if (event?.runId !== runId || event.type !== 'supplier_payment' || !withinRun(event.date) || !isWorkday(event.date)
      || !isCents(event.amountCents) || !event.amountCents || event.id !== `ZA-${event.invoiceId}`) {
      throw new Error('Lieferantenzahlung gehört nicht zum Banklauf.');
    }
    uniqueReference(settledSupplierInvoices, event.invoiceId);
    cashEvents.push({ date: event.date, cents: -event.amountCents });
  }

  const postings = [];
  const settledWorkshopRefs = new Set();
  let lastWorkshopPaymentDate = startDate;
  for (const payment of workshopPayments) {
    const { date, sourceRef } = payment ?? {};
    const debt = workshopDebts.get(sourceRef);
    if (!debt || !withinRun(date) || !isWorkday(date) || date < debt.date || date < lastWorkshopPaymentDate
      || Object.keys(payment).length !== 2) throw new Error('Werkstattzahlung benötigt einen offenen Beleg und einen gültigen Zahlungstag.');
    uniqueReference(settledWorkshopRefs, sourceRef);
    lastWorkshopPaymentDate = date;
    cashEvents.push({ date, cents: -debt.cents });
    postings.push({
      runId, source: 'workshop', sourceEventId: `werkstattzahlung:${sourceRef}`, sourceRef, date,
      lines: [
        { account: 'Werkstattverbindlichkeiten', debitCents: debt.cents, creditCents: 0 },
        { account: 'Bank', debitCents: 0, creditCents: debt.cents },
      ],
    });
  }

  cashEvents.sort((left, right) => left.date.localeCompare(right.date) || Number(right.cents > 0) - Number(left.cents > 0));
  let bankCents = openingBankCents;
  for (const event of cashEvents) {
    bankCents += event.cents;
    if (bankCents < 0) throw new Error('Das Bankguthaben reicht für die Vollzahlung nicht aus.');
    if (!isCents(bankCents)) throw new RangeError('Der Bankbestand überschreitet den Centbereich.');
  }
  return { bankCents, postings };
}
