import { assertV4InvoiceSource } from './v4-run-invoice-source.js';

export const V4_T0136_FINANCE_LEDGER_VERSION = 'V4-T0136-FINANCE-LEDGER-1';
export const V4_T0136_FINANCE_MODEL_VERSION = 'V4-FINANCE-3';
const fail = message => { throw new TypeError(message); };
const clone = value => structuredClone(value);
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
  && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const periodOf = date => date.slice(0, 7);
const safeInt = Number.isSafeInteger;
const equalJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const signedCents = value => safeInt(value);
const unsignedCents = value => safeInt(value) && value >= 0;
const ZERO_BALANCES = Object.freeze({ bankCents: 0, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 });

function assertBalances(balances, { opening = false } = {}) {
  if (!balances || typeof balances !== 'object' || Array.isArray(balances)) fail('V4-Finanzsaldo fehlt.');
  for (const key of Object.keys(ZERO_BALANCES)) {
    const value = balances[key];
    if (!signedCents(value) || (opening && ['receivableCents', 'revenueCents', 'receivableLossCents', 'simTaxCents'].includes(key) && value < 0)) {
      fail(`V4-Finanzsaldo ${key} ist kein gültiger Centbetrag.`);
    }
  }
  if (Object.keys(balances).length !== Object.keys(ZERO_BALANCES).length) fail('V4-Finanzsaldo enthält nicht unterstützte Positionen.');
}

function assertEvent(event, runId) {
  if (!event || event.runId !== runId || typeof event.eventId !== 'string' || !event.eventId.trim()
    || event.idempotencyKey !== event.eventId || typeof event.sourceRef !== 'string' || !event.sourceRef.trim()
    || typeof event.invoiceId !== 'string' || !event.invoiceId.trim() || event.currency !== 'EUR'
    || !isDate(event.effectiveDate) || event.period !== periodOf(event.effectiveDate)
    || !isDate(event.occurredAt) || event.occurredAt !== event.effectiveDate
    || event.financeEffect !== 'source_evidence_only' || !Number.isSafeInteger(event.sequence) || event.sequence < 1) {
    fail('V4-Finanzquelle hat keine gültige Run-, Event-, Cent-, Perioden- oder Quellenbindung.');
  }
}

function sourceInvoice(source, invoiceId) {
  const invoice = source.invoices.find(row => row.invoiceId === invoiceId);
  if (!invoice) fail('V4-Finanzereignis hat keinen Rechnungsquellsnapshot.');
  return invoice;
}

function initialReplay(ledger) {
  const balances = clone(ledger.openingBalances);
  const invoices = [];
  const invoiceById = new Map();
  const journalEvents = [];
  const eventIds = new Set();
  let previousSequence = 0;

  for (const event of ledger.sourceEvents) {
    assertEvent(event, ledger.runId);
    if (event.sequence !== previousSequence + 1 || eventIds.has(event.eventId)) fail('V4-Finanzereignisse sind doppelt oder der Quellcursor ist lückenhaft.');
    eventIds.add(event.eventId);
    previousSequence = event.sequence;
    const row = invoiceById.get(event.invoiceId);
    const journal = (type, fields) => journalEvents.push({
      runId: ledger.runId,
      journalEventId: `${ledger.runId}|finance|${event.eventId}`,
      sourceEventId: event.eventId,
      sourceRef: event.sourceRef,
      invoiceId: event.invoiceId,
      type,
      currency: 'EUR',
      effectiveDate: event.effectiveDate,
      period: event.period,
      bankEffectCents: 0,
      receivableEffectCents: 0,
      revenueEffectCents: 0,
      receivableLossEffectCents: 0,
      simTaxEffectCents: 0,
      statutoryVatEffect: 'none',
      ...fields,
    });

    if (event.type === 'invoice_issued') {
      if (row || !unsignedCents(event.netCents) || event.netCents <= 0
        || !unsignedCents(event.originalRoundedSimTaxCents) || !unsignedCents(event.grossCents)
        || event.grossCents !== event.netCents + event.originalRoundedSimTaxCents
        || event.invoicePeriod !== periodOf(event.effectiveDate)) {
        fail('V4-Rechnung hat ungültige oder veränderte Centbeträge.');
      }
      const invoice = {
        invoiceId: event.invoiceId,
        sourceRef: event.sourceRef,
        invoiceDate: event.effectiveDate,
        invoicePeriod: periodOf(event.effectiveDate),
        dueDate: event.dueDate,
        paymentDate: null,
        netCents: event.netCents,
        originalRoundedSimTaxCents: event.originalRoundedSimTaxCents,
        grossCents: event.grossCents,
        terminalOutcome: null,
        simTaxCorrectionEventId: null,
      };
      invoices.push(invoice);
      invoiceById.set(invoice.invoiceId, invoice);
      balances.receivableCents += event.grossCents;
      balances.revenueCents += event.netCents;
      balances.simTaxCents += event.originalRoundedSimTaxCents;
      journal('customer_invoice', {
        bankEffectCents: 0,
        receivableEffectCents: event.grossCents,
        revenueEffectCents: event.netCents,
        simTaxEffectCents: event.originalRoundedSimTaxCents,
        netCents: event.netCents,
        originalRoundedSimTaxCents: event.originalRoundedSimTaxCents,
        grossCents: event.grossCents,
        statutoryVatCents: null,
        roundingRuleId: event.roundingRuleId,
      });
      continue;
    }

    if (!row) fail('V4-Rechnungsereignis liegt vor der Rechnungserstellung.');
    if (event.sourceRef !== row.sourceRef) fail('V4-Finanzereignis verweist auf eine andere Rechnungsquelle.');

    if (event.type === 'payment_day_fixed') {
      if (row.paymentDate || event.effectiveDate !== row.invoiceDate || event.paymentDate < event.dueDate
        || event.dueDate !== row.dueDate || !isDate(event.paymentDate) || !isDate(event.dueDate)) {
        fail('V4-Zahlungstag wurde doppelt, vor Rechnung oder inkonsistent festgelegt.');
      }
      row.paymentDate = event.paymentDate;
      continue;
    }

    if (event.type === 'customer_full_payment_received') {
      if (!row.paymentDate || row.terminalOutcome || event.effectiveDate !== row.paymentDate
        || event.amountCents !== row.grossCents || event.terminal !== true || !isDate(event.processedOnDate)
        || event.processedOnDate < event.effectiveDate) fail('V4-Zahlung ist nicht der einmalige vollständige Bruttoeingang am gespeicherten Zahlungstag.');
      row.terminalOutcome = 'full_payment';
      balances.receivableCents -= row.grossCents;
      balances.bankCents += row.grossCents;
      journal('customer_full_payment_received', {
        bankEffectCents: row.grossCents,
        receivableEffectCents: -row.grossCents,
        grossCents: row.grossCents,
        processedOnDate: event.processedOnDate,
      });
      continue;
    }

    if (event.type === 'receivable_final_default') {
      if (!row.paymentDate || row.terminalOutcome || event.effectiveDate !== row.paymentDate
        || event.amountCents !== row.grossCents || event.terminal !== true || !isDate(event.processedOnDate)
        || event.processedOnDate < event.effectiveDate) fail('V4-Vollausfall liegt nicht einmalig am gespeicherten Zahlungstag vor.');
      row.terminalOutcome = 'final_default';
      balances.receivableCents -= row.grossCents;
      balances.receivableLossCents += row.grossCents;
      journal('receivable_final_default', {
        receivableEffectCents: -row.grossCents,
        receivableLossEffectCents: row.grossCents,
        grossCents: row.grossCents,
        ruleRef: 'D-0223',
        processedOnDate: event.processedOnDate,
      });
      continue;
    }

    if (event.type === 'simtax_default_correction') {
      if (row.terminalOutcome !== 'final_default' || row.simTaxCorrectionEventId
        || event.effectiveDate !== row.paymentDate || event.amountCents !== -row.originalRoundedSimTaxCents
        || event.originalRoundedSimTaxCents !== row.originalRoundedSimTaxCents
        || event.statutoryVatEffect !== 'none' || !isDate(event.processedOnDate)
        || event.processedOnDate < event.effectiveDate) fail('V4-SimTAX-Ausfallkorrektur muss einmalig den ursprünglichen gerundeten Betrag am Vollausfalltag umkehren.');
      row.simTaxCorrectionEventId = event.eventId;
      balances.simTaxCents += event.amountCents;
      journal('simtax_default_correction', {
        simTaxEffectCents: event.amountCents,
        originalRoundedSimTaxCents: row.originalRoundedSimTaxCents,
        amountCents: event.amountCents,
        ruleRef: 'D-0225',
        statutoryVatEffect: 'none',
        processedOnDate: event.processedOnDate,
      });
      continue;
    }

    fail(`Nicht unterstützter V4-Finanzquelltyp: ${event.type}`);
  }
  return { balances, invoices, journalEvents, lastAppliedSourceSequence: previousSequence };
}

function assertLedger(ledger) {
  if (!ledger || ledger.version !== V4_T0136_FINANCE_LEDGER_VERSION
    || ledger.financeModelVersion !== V4_T0136_FINANCE_MODEL_VERSION
    || typeof ledger.runId !== 'string' || !ledger.runId.startsWith('V4|')
    || typeof ledger.openingFingerprint !== 'string' || !ledger.openingFingerprint.trim()
    || !Array.isArray(ledger.sourceEvents) || !Array.isArray(ledger.journalEvents)
    || !Array.isArray(ledger.invoices) || !Number.isSafeInteger(ledger.lastAppliedSourceSequence)) fail('Ungültiger V4-T-0136-Finanznebenbuchstand.');
  assertBalances(ledger.openingBalances, { opening: true });
  assertBalances(ledger.balances);
  const expected = initialReplay(ledger);
  if (ledger.lastAppliedSourceSequence !== expected.lastAppliedSourceSequence
    || !equalJson(ledger.balances, expected.balances)
    || !equalJson(ledger.invoices, expected.invoices)
    || !equalJson(ledger.journalEvents, expected.journalEvents)) fail('V4-Finanzsalden oder Journalbelege stimmen nicht mit dem Quellereignis-Replay überein.');
  for (const invoice of ledger.invoices) {
    const terminals = ledger.sourceEvents.filter(event => event.invoiceId === invoice.invoiceId
      && ['customer_full_payment_received', 'receivable_final_default'].includes(event.type));
    const corrections = ledger.sourceEvents.filter(event => event.invoiceId === invoice.invoiceId && event.type === 'simtax_default_correction');
    if (terminals.length > 1 || corrections.length !== (invoice.terminalOutcome === 'final_default' ? 1 : 0)
      || (invoice.terminalOutcome === 'full_payment' && corrections.length)) fail('V4-Rechnung hat keinen exklusiven terminalen Ausgang oder eine ungültige SimTAX-Korrekturzahl.');
  }
  return true;
}

export function createV4T0136FinanceLedger({ runId, openingFingerprint, openingBalances = ZERO_BALANCES } = {}) {
  if (typeof runId !== 'string' || !runId.startsWith('V4|') || typeof openingFingerprint !== 'string' || !openingFingerprint.trim()) {
    fail('V4-Finanznebenbuch benötigt Run-ID und unveränderlichen Opening-Fingerprint.');
  }
  assertBalances(openingBalances, { opening: true });
  const opening = clone(openingBalances);
  return {
    version: V4_T0136_FINANCE_LEDGER_VERSION,
    financeModelVersion: V4_T0136_FINANCE_MODEL_VERSION,
    runId,
    openingFingerprint,
    openingBalances: opening,
    balances: clone(opening),
    invoices: [],
    sourceEvents: [],
    journalEvents: [],
    lastAppliedSourceSequence: 0,
  };
}

export function applyV4InvoiceSourceEvents(ledger, source) {
  assertLedger(ledger);
  assertV4InvoiceSource(source);
  if (ledger.runId !== source.runId) fail('V4-Finanznebenbuch und Rechnungsquelle gehören zu verschiedenen Läufen.');
  if (source.events.length < ledger.sourceEvents.length) fail('V4-Finanzquelle ist gegenüber dem angewendeten Eventcursor zurückgelaufen.');
  for (let index = 0; index < ledger.sourceEvents.length; index++) {
    if (!equalJson(ledger.sourceEvents[index], source.events[index])) fail('V4-bereits angewendetes Quellereignis wurde verändert.');
  }
  const next = clone(ledger);
  for (const event of source.events.slice(ledger.sourceEvents.length)) {
    if (event.sequence !== next.lastAppliedSourceSequence + 1) fail('V4-Finanzquelle hat eine Sequenzlücke.');
    next.sourceEvents.push(clone(event));
    next.lastAppliedSourceSequence = event.sequence;
  }
  const state = initialReplay(next);
  next.balances = state.balances;
  next.invoices = state.invoices;
  next.journalEvents = state.journalEvents;
  assertLedger(next);
  return next;
}

export function replayV4T0136FinanceLedger(ledger) {
  assertLedger(ledger);
  const result = initialReplay(ledger);
  return { balances: result.balances, invoices: result.invoices, journalEvents: result.journalEvents,
    eventCount: ledger.sourceEvents.length, journalEventCount: result.journalEvents.length,
    lastAppliedSourceSequence: result.lastAppliedSourceSequence, openingFingerprint: ledger.openingFingerprint };
}

function nextPeriod(period) {
  const [year, month] = period.split('-').map(Number);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

function lastWorkdayOfPeriod(period) {
  if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) fail('V4-Finanzrollforward benötigt eine gültige Monatsperiode.');
  const [year, month] = period.split('-').map(Number);
  const date = new Date(Date.UTC(year, month, 0, 12));
  while ([0, 6].includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * Builds a derived, replay-validated subledger period rollforward. It is not a
 * persisted close, a general-ledger close, or evidence for other subledgers.
 */
export function buildV4T0136FinancePeriodRollforward(ledger, { openingPeriod, invoiceSource } = {}) {
  assertLedger(ledger);
  assertV4InvoiceSource(invoiceSource);
  const closedThroughDate = invoiceSource?.lastProcessedThroughDate;
  if (typeof openingPeriod !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(openingPeriod)
    || !isDate(closedThroughDate) || closedThroughDate !== lastWorkdayOfPeriod(periodOf(closedThroughDate))) {
    fail('V4-Finanzrollforward benötigt Eröffnungsperiode und eine Rechnungsquelle am letzten Arbeitstag ihrer Periode.');
  }
  if (invoiceSource.runId !== ledger.runId || !equalJson(invoiceSource.events, ledger.sourceEvents)) {
    fail('V4-Finanzrollforward ist nicht an die angewendete Rechnungsquelle gebunden.');
  }
  const closingPeriod = periodOf(closedThroughDate);
  if (openingPeriod > closingPeriod) fail('V4-Finanzrollforward endet vor seiner Eröffnungsperiode.');

  const periods = [];
  let period = openingPeriod;
  let openingBalances = clone(ledger.openingBalances);
  while (period <= closingPeriod) {
    const movements = clone(ZERO_BALANCES);
    const journalEvents = ledger.journalEvents.filter(row => row.period === period);
    for (const row of journalEvents) {
      for (const key of Object.keys(ZERO_BALANCES)) {
        const effectKey = `${key.replace('Cents', '')}EffectCents`;
        // The journal names receivable effects as receivableEffectCents and
        // loss effects as receivableLossEffectCents; keep that mapping explicit.
        const mappedKey = key === 'receivableLossCents' ? 'receivableLossEffectCents' : effectKey;
        movements[key] += row[mappedKey] ?? 0;
      }
    }
    const closingBalances = Object.fromEntries(Object.keys(ZERO_BALANCES).map(key => [key, openingBalances[key] + movements[key]]));
    periods.push({
      period,
      openingBalances: clone(openingBalances),
      movements,
      closingBalances,
      journalEventCount: journalEvents.length,
      sourceEventIds: journalEvents.map(row => row.sourceEventId),
      simTaxDefaultCorrectionCents: journalEvents
        .filter(row => row.type === 'simtax_default_correction')
        .reduce((sum, row) => sum + row.simTaxEffectCents, 0),
    });
    openingBalances = closingBalances;
    period = nextPeriod(period);
  }
  if (ledger.journalEvents.some(row => row.period < openingPeriod || row.period > closingPeriod
    || row.effectiveDate > closedThroughDate)) fail('V4-Finanzjournal liegt außerhalb des angegebenen Rollforward-Zeitraums.');
  const last = periods.at(-1);
  if (!equalJson(last.closingBalances, ledger.balances)) fail('V4-Finanzrollforward stimmt nicht mit den replay-validierten Ledger-Salden überein.');
  return {
    kind: 'derived_subledger_period_rollforward',
    openingPeriod,
    closedThroughDate,
    closingPeriod,
    periods,
    closingBalances: clone(last.closingBalances),
    completeGeneralLedger: false,
  };
}

