import { fingerprintV4Json } from './v4-run-save.js';

export const V4_D0225_LEDGER_VERSION = 'V4-D0225-LEDGER-1';
const RULE = 'D-0225';
const fail = message => { throw new TypeError(message); };
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
  && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const periodOf = date => date.slice(0, 7);
const nextPeriod = period => { const [year, month] = period.split('-').map(Number); const n = year * 12 + month; return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`; };
const clone = value => structuredClone(value);
const safeCents = value => Number.isSafeInteger(value) && value >= 0;

function assertEventBase(event, runId) {
  if (!event || event.runId !== runId || typeof event.eventId !== 'string' || !event.eventId.trim()
    || typeof event.sourceRef !== 'string' || !event.sourceRef.trim() || event.currency !== 'EUR'
    || !isDate(event.effectiveDate) || event.period !== periodOf(event.effectiveDate)
    || !isDate(event.occurredAt) || event.occurredAt !== event.effectiveDate) fail('V4-Finanzereignis hat keine gültige Run-, Quellen- oder Datumsbindung.');
}

export function createV4D0225Ledger({ runId, openingReceivablesCents = 0 } = {}) {
  if (typeof runId !== 'string' || !runId.startsWith('V4|') || !safeCents(openingReceivablesCents)) fail('V4-D-0225-Ledger benötigt eine gültige Run-ID und einen nichtnegativen Eröffnungssaldo.');
  return {
    version: V4_D0225_LEDGER_VERSION,
    runId,
    openingReceivablesCents,
    balances: { receivableCents: openingReceivablesCents, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 },
    invoices: [],
    events: [],
    closedPeriods: [],
  };
}

function assertLedger(ledger) {
  if (!ledger || ledger.version !== V4_D0225_LEDGER_VERSION || typeof ledger.runId !== 'string'
    || !Array.isArray(ledger.invoices) || !Array.isArray(ledger.events) || !Array.isArray(ledger.closedPeriods)
    || !ledger.balances || !safeCents(ledger.openingReceivablesCents)) fail('Ungültiger V4-D-0225-Nebenbuchzustand.');
  const expected = replayV4D0225Ledger(ledger);
  if (JSON.stringify(expected.balances) !== JSON.stringify(ledger.balances)) fail('V4-Forderungs-/Ergebnis-/SimTAX-Salden stimmen nicht mit dem Ereignislog überein.');
  return true;
}

export function postV4Invoice(ledger, invoice) {
  assertLedger(ledger);
  if (!invoice || typeof invoice.invoiceId !== 'string' || !invoice.invoiceId.trim() || typeof invoice.sourceRef !== 'string' || !invoice.sourceRef.trim()
    || !isDate(invoice.invoiceDate) || !isDate(invoice.dueDate) || invoice.dueDate < invoice.invoiceDate
    || !safeCents(invoice.netCents) || !safeCents(invoice.simTaxCents)
    || invoice.grossCents !== invoice.netCents + invoice.simTaxCents || !Number.isSafeInteger(invoice.grossCents)) fail('V4-Rechnung benötigt unveränderliche Netto-, SimTAX- und Bruttowerte in Cent.');
  if (ledger.invoices.some(row => row.invoiceId === invoice.invoiceId) || ledger.events.some(event => event.sourceRef === invoice.sourceRef)) fail('V4-Rechnung oder Quellreferenz wurde bereits verarbeitet.');
  const period = periodOf(invoice.invoiceDate);
  if (ledger.closedPeriods.includes(period)) fail('Geschlossene V4-Periode darf keine neue Rechnung aufnehmen.');
  const base = { runId: ledger.runId, eventId: `${ledger.runId}|invoice|${invoice.invoiceId}`, idempotencyKey: `${ledger.runId}|invoice|${invoice.invoiceId}`,
    type: 'customer_invoice', sourceRef: invoice.sourceRef, invoiceId: invoice.invoiceId, currency: 'EUR', occurredAt: invoice.invoiceDate,
    effectiveDate: invoice.invoiceDate, dueDate: invoice.dueDate, period, amountCents: invoice.grossCents, netCents: invoice.netCents, simTaxCents: invoice.simTaxCents,
    statutoryVatCents: null, ruleRef: 'invoice-source-snapshot' };
  const next = clone(ledger);
  next.invoices.push({ invoiceId: invoice.invoiceId, sourceRef: invoice.sourceRef, invoiceDate: invoice.invoiceDate, dueDate: invoice.dueDate, period,
    netCents: invoice.netCents, originalRoundedSimTaxCents: invoice.simTaxCents, grossCents: invoice.grossCents,
    paidCents: 0, finalDefaultEventId: null, simTaxCorrectionEventId: null });
  next.events.push(base);
  next.balances.receivableCents += invoice.grossCents;
  next.balances.revenueCents += invoice.netCents;
  next.balances.simTaxCents += invoice.simTaxCents;
  return next;
}

export function postV4CustomerReceipt(ledger, { receiptId, sourceRef, invoiceId, amountCents, receiptDate } = {}) {
  assertLedger(ledger);
  const invoice = ledger.invoices.find(row => row.invoiceId === invoiceId);
  if (!invoice || typeof receiptId !== 'string' || !receiptId.trim() || typeof sourceRef !== 'string' || !sourceRef.trim()
    || !safeCents(amountCents) || amountCents <= 0 || !isDate(receiptDate)) fail('V4-Kundeneingang benötigt Rechnung, Beleg, Betrag und tatsächliches Datum.');
  const id = `${ledger.runId}|receipt|${receiptId}`;
  if (ledger.events.some(event => event.eventId === id) || invoice.finalDefaultEventId) fail('V4-Eingang ist doppelt oder betrifft eine endgültig ausgefallene Rechnung.');
  if (invoice.paidCents + amountCents > invoice.grossCents) fail('V4-Eingang übersteigt den offenen Rechnungsbetrag.');
  const period = periodOf(receiptDate);
  if (ledger.closedPeriods.includes(period)) fail('Geschlossene V4-Periode darf keinen Zahlungseingang aufnehmen.');
  const next = clone(ledger);
  const row = next.invoices.find(item => item.invoiceId === invoiceId);
  row.paidCents += amountCents;
  next.balances.receivableCents -= amountCents;
  next.events.push({ runId: ledger.runId, eventId: id, idempotencyKey: id, type: 'customer_receipt', sourceRef, invoiceId,
    currency: 'EUR', occurredAt: receiptDate, effectiveDate: receiptDate, period, amountCents, ruleRef: 'receipt-source-event' });
  return next;
}

export function postV4FinalFullDefault(ledger, { defaultEventId, sourceRef, invoiceId, effectiveDate } = {}) {
  assertLedger(ledger);
  const invoice = ledger.invoices.find(row => row.invoiceId === invoiceId);
  if (!invoice || !isDate(effectiveDate) || effectiveDate !== invoice.dueDate) fail('V4-Vollausfall muss am gespeicherten Rechnungsausfalltag eintreten.');
  if (typeof defaultEventId !== 'string' || !defaultEventId.startsWith(`${ledger.runId}|default|`) || typeof sourceRef !== 'string' || !sourceRef.trim()) fail('V4-Vollausfall benötigt eine rungebundene Event-ID und Quellreferenz.');
  if (invoice.finalDefaultEventId || ledger.events.some(event => event.eventId === defaultEventId)) fail('V4-Vollausfall wurde bereits angewendet.');
  if (invoice.paidCents !== 0) fail('Teil- oder Restforderungsausfälle bleiben PENDING und werden nicht als Vollausfall gebucht.');
  const period = periodOf(effectiveDate);
  if (ledger.closedPeriods.includes(period)) fail('V4-Vollausfall kann nicht nachträglich in eine geschlossene Periode geschrieben werden.');
  const next = clone(ledger);
  const row = next.invoices.find(item => item.invoiceId === invoiceId);
  const writeoffId = `${defaultEventId}|writeoff`;
  const correctionId = `${defaultEventId}|simtax-correction`;
  row.finalDefaultEventId = defaultEventId;
  row.simTaxCorrectionEventId = correctionId;
  next.balances.receivableCents -= row.grossCents;
  next.balances.receivableLossCents += row.grossCents;
  next.balances.simTaxCents -= row.originalRoundedSimTaxCents;
  const common = { runId: ledger.runId, sourceRef, invoiceId, currency: 'EUR', occurredAt: effectiveDate, effectiveDate, period };
  next.events.push({ ...common, eventId: writeoffId, idempotencyKey: writeoffId, type: 'final_full_receivable_writeoff',
    amountCents: row.grossCents, resultEffectCents: -row.grossCents, ruleRef: 'D-0223' });
  next.events.push({ ...common, eventId: correctionId, idempotencyKey: correctionId, type: 'simtax_default_correction',
    amountCents: -row.originalRoundedSimTaxCents, originalRoundedSimTaxCents: row.originalRoundedSimTaxCents,
    resultEffectCents: 0, ruleRef: RULE, statutoryVatEffect: 'none' });
  return next;
}

export function replayV4D0225Ledger(ledger) {
  const balances = { receivableCents: ledger?.openingReceivablesCents ?? 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 };
  const ids = new Set();
  const invoices = new Map((ledger?.invoices ?? []).map(row => [row.invoiceId, row]));
  let previousDate = '';
  for (const event of ledger?.events ?? []) {
    assertEventBase(event, ledger.runId);
    if (ids.has(event.eventId) || ids.has(event.idempotencyKey) || event.eventId !== event.idempotencyKey) fail('V4-Finanzereignis oder Idempotenzschlüssel doppelt.');
    if (previousDate && event.effectiveDate < previousDate) fail('V4-Finanzereignisse sind nicht chronologisch sortiert.');
    if (event.effectiveDate < previousDate) fail('V4-Finanzereignisdatum läuft rückwärts.');
    ids.add(event.eventId); ids.add(event.idempotencyKey); previousDate = event.effectiveDate;
    if (event.type === 'customer_invoice') {
      const invoice = invoices.get(event.invoiceId);
      if (!invoice || event.sourceRef !== invoice.sourceRef || event.effectiveDate !== invoice.invoiceDate || event.period !== invoice.period
        || event.dueDate !== invoice.dueDate || event.amountCents !== invoice.grossCents || event.netCents !== invoice.netCents
        || event.simTaxCents !== invoice.originalRoundedSimTaxCents || event.statutoryVatCents !== null
        || event.amountCents !== event.netCents + event.simTaxCents) fail('Rechnungssnapshot ist inkonsistent oder vermischt SimTAX mit gesetzlicher Umsatzsteuer.');
      if (!invoices.has(event.invoiceId)) fail('V4-Rechnungsereignis hat keinen gespeicherten Rechnungssnapshot.');
      balances.receivableCents += event.amountCents; balances.revenueCents += event.netCents; balances.simTaxCents += event.simTaxCents;
    } else if (event.type === 'customer_receipt') {
      const invoice = invoices.get(event.invoiceId);
      if (!invoice || event.amountCents <= 0 || event.effectiveDate < invoice.invoiceDate) fail('V4-Eingang ist nicht an eine gültige Rechnung gebunden.');
      balances.receivableCents -= event.amountCents;
    } else if (event.type === 'final_full_receivable_writeoff') {
      const invoice = invoices.get(event.invoiceId);
      if (!invoice || invoice.dueDate !== event.effectiveDate || event.amountCents !== invoice.grossCents || event.ruleRef !== 'D-0223') fail('V4-Vollausfall stimmt nicht mit gespeichertem Rechnungssnapshot/D-0222/D-0223 überein.');
      balances.receivableCents -= event.amountCents; balances.receivableLossCents += event.amountCents;
    } else if (event.type === 'simtax_default_correction') {
      const invoice = invoices.get(event.invoiceId);
      if (!invoice || invoice.dueDate !== event.effectiveDate || event.originalRoundedSimTaxCents !== invoice.originalRoundedSimTaxCents
        || event.ruleRef !== RULE || event.amountCents !== -event.originalRoundedSimTaxCents || event.statutoryVatEffect !== 'none') fail('V4-SimTAX-Korrektur weicht von D-0225 ab.');
      balances.simTaxCents += event.amountCents;
    } else fail(`Nicht unterstützter V4-Finanzereignistyp: ${event.type}`);
  }
  for (const invoice of ledger?.invoices ?? []) {
    const invoiceEvent = ledger.events.find(event => event.type === 'customer_invoice' && event.invoiceId === invoice.invoiceId);
    const receipts = ledger.events.filter(event => event.type === 'customer_receipt' && event.invoiceId === invoice.invoiceId);
    const paid = receipts.reduce((sum, event) => sum + event.amountCents, 0);
    const writeoffs = ledger.events.filter(event => event.type === 'final_full_receivable_writeoff' && event.invoiceId === invoice.invoiceId);
    if (!invoiceEvent || invoice.paidCents !== paid || paid > invoice.grossCents || writeoffs.length > 1
      || Boolean(invoice.finalDefaultEventId) !== (writeoffs.length === 1)
      || Boolean(invoice.simTaxCorrectionEventId) !== (ledger.events.some(event => event.type === 'simtax_default_correction' && event.invoiceId === invoice.invoiceId))) {
      fail('V4-Rechnungsstatus, Zahlungssumme oder Ausfallbindung stimmt nicht mit Ereignissen überein.');
    }
    if (writeoffs.length && (paid !== 0 || invoice.finalDefaultEventId !== writeoffs[0].eventId.slice(0, -'|writeoff'.length))) fail('Nicht vollständiger/offener Rechnungsbetrag als Vollausfall markiert.');
  }
  return { balances, eventCount: ledger?.events?.length ?? 0 };
}

export async function closeV4D0225Month(ledger, period) {
  assertLedger(ledger);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || ledger.closedPeriods.includes(period)) fail('V4-Monatsabschlussperiode ist ungültig oder bereits geschlossen.');
  const priorClosed = ledger.closedPeriods.at(-1);
  if (priorClosed && period !== nextPeriod(priorClosed)) fail('V4-Monatsabschlüsse müssen lückenlos in Periodenreihenfolge erfolgen.');
  const inPeriod = ledger.events.filter(event => event.period === period);
  for (const writeoff of inPeriod.filter(event => event.type === 'final_full_receivable_writeoff')) {
    const invoice = ledger.invoices.find(row => row.invoiceId === writeoff.invoiceId);
    const events = inPeriod.filter(event => event.eventId.startsWith(`${writeoff.eventId.slice(0, -'|writeoff'.length)}|`));
    if (!invoice || events.length !== 2 || !events.some(event => event.type === 'final_full_receivable_writeoff')
      || !events.some(event => event.type === 'simtax_default_correction' && event.amountCents === -invoice.originalRoundedSimTaxCents)) fail('V4-Monatsabschluss findet keine vollständige D-0225-Korrekturkette.');
  }
  const closingBalances = balancesThroughPeriod(ledger, period);
  const next = clone(ledger);
  next.closedPeriods.push(period);
  next.closedPeriods.sort();
  next.periodCloseFingerprints ??= {};
  next.periodCloseBalances ??= {};
  next.periodCloseBalances[period] = closingBalances;
  next.periodCloseFingerprints[period] = await fingerprintV4Json({ runId: ledger.runId, period,
    events: ledger.events.filter(event => event.period <= period), balances: closingBalances, rule: RULE });
  return next;
}

function balancesThroughPeriod(ledger, period) {
  const balances = { receivableCents: ledger.openingReceivablesCents, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 };
  for (const event of ledger.events.filter(row => row.period <= period)) {
    if (event.type === 'customer_invoice') { balances.receivableCents += event.amountCents; balances.revenueCents += event.netCents; balances.simTaxCents += event.simTaxCents; }
    else if (event.type === 'customer_receipt') balances.receivableCents -= event.amountCents;
    else if (event.type === 'final_full_receivable_writeoff') { balances.receivableCents -= event.amountCents; balances.receivableLossCents += event.amountCents; }
    else if (event.type === 'simtax_default_correction') balances.simTaxCents += event.amountCents;
  }
  return balances;
}

export async function createV4D0225Save(ledger) {
  assertLedger(ledger);
  const body = clone(ledger);
  return { format: V4_D0225_LEDGER_VERSION, body, fingerprint: await fingerprintV4Json(body) };
}

export async function restoreV4D0225Save(save) {
  if (!save || save.format !== V4_D0225_LEDGER_VERSION || !save.body
    || save.fingerprint !== await fingerprintV4Json(save.body)) fail('V4-D-0225-Save ist ungültig oder manipuliert.');
  const ledger = clone(save.body);
  assertLedger(ledger);
  const replay = replayV4D0225Ledger(ledger);
  if (JSON.stringify(replay.balances) !== JSON.stringify(ledger.balances)) fail('V4-D-0225-Restore weicht vom Replay ab.');
  for (const period of ledger.closedPeriods) {
    const closingBalances = balancesThroughPeriod(ledger, period);
    const expected = await fingerprintV4Json({ runId: ledger.runId, period, events: ledger.events.filter(event => event.period <= period), balances: closingBalances, rule: RULE });
    if (JSON.stringify(ledger.periodCloseBalances?.[period]) !== JSON.stringify(closingBalances)
      || ledger.periodCloseFingerprints?.[period] !== expected) fail(`V4-Monatsabschluss-Fingerprint stimmt nicht (${period}).`);
  }
  return ledger;
}
