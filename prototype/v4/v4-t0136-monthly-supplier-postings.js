import { projectV4SupplierJournal } from './v4-t0136-supplier-journal.js';

const isDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;

export function projectV4MonthlySupplierPostings({ runId, period, events }) {
  if (typeof runId !== 'string' || !runId.startsWith('V4|') || runId.trim() !== runId
    || typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) {
    throw new TypeError('Lieferantenabgleich benötigt Lauf und Monatsperiode.');
  }
  if (events == null) {
    return { status: 'PENDING', postings: [], stock: null, payableCents: null, bankEffectCents: null,
      materialIssueCents: 0, valuationPending: null, pendingReceiptIds: null };
  }
  if (!Array.isArray(events) || events.some(event => !isDate(event?.date))) {
    throw new TypeError('Beschaffungsbelege benötigen gültige Ereignisdaten.');
  }
  const throughPeriod = events.filter(event => event.date.slice(0, 7) <= period);
  const { journal, receipts, stock, payableCents, bankEffectCents, valuationPending } =
    projectV4SupplierJournal({ runId, events: throughPeriod });
  const evidence = new Map(throughPeriod.map(event => [event.id, event]));
  const postings = journal.filter(entry => entry.period === period && entry.cents !== 0).map(entry => {
    const event = evidence.get(entry.sourceEventId);
    const sourceRef = event.receiptId ?? event.invoiceId ?? event.costObjectId;
    return {
      runId, source: 'supplier', sourceEventId: entry.sourceEventId, sourceRef, date: entry.date,
      lines: [
        { account: entry.debit, debitCents: entry.cents, creditCents: 0 },
        { account: entry.credit, debitCents: 0, creditCents: entry.cents },
      ],
    };
  });
  return {
    status: valuationPending ? 'PENDING' : 'PASS', postings, stock, payableCents, bankEffectCents,
    materialIssueCents: journal.filter(entry => entry.debit === 'Unfertige Erzeugnisse')
      .reduce((total, entry) => total + entry.cents, 0),
    valuationPending, pendingReceiptIds: receipts.filter(receipt => receipt.inventoryCostCents === null)
      .map(receipt => receipt.id),
  };
}
