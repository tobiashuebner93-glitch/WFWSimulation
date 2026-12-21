import { decideV4OnlineDefault } from './v4-d0238-default-placement.js';

export const V4_INVOICE_SOURCE_VERSION = 'V4-RUN-INVOICE-SOURCE-1';
export const V4_INVOICE_SOURCE_ONLINE_VERSION = 'V4-RUN-INVOICE-SOURCE-2';
const sourceVersions = new Set([V4_INVOICE_SOURCE_VERSION, V4_INVOICE_SOURCE_ONLINE_VERSION]);

const PROFILE_RANGES = Object.freeze({
  on_time: Object.freeze({ minDelayDays: 0, maxDelayDays: 0, defaultQuotaPer1000: 2 }),
  occasionally_late: Object.freeze({ minDelayDays: 12, maxDelayDays: 20, defaultQuotaPer1000: 6 }),
  frequently_late: Object.freeze({ minDelayDays: 14, maxDelayDays: 30, defaultQuotaPer1000: 12 }),
});
const fail = message => { throw new TypeError(message); };
const clone = value => structuredClone(value);
const periodOf = date => date.slice(0, 7);
const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(`${date}T12:00:00Z`))
  && new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date;
const addCalendarDays = (date, count) => new Date(Date.parse(`${date}T12:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
const isWorkday = date => ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
const nextWorkday = date => {
  let result = date;
  while (!isWorkday(result)) result = addCalendarDays(result, 1);
  return result;
};
const nextSimulationWorkday = date => nextWorkday(addCalendarDays(date, 1));
const safeCents = value => Number.isSafeInteger(value) && value >= 0;
const categoryNames = Object.keys(PROFILE_RANGES);
const keyCounts = () => Object.fromEntries(categoryNames.map(category => [category, 0]));

function randomUint32() {
  const bytes = new Uint32Array(1);
  if (!globalThis.crypto?.getRandomValues) fail('Nicht an den Run-Seed gebundene Ziehung ist in dieser Laufzeit nicht verfügbar.');
  globalThis.crypto.getRandomValues(bytes);
  return bytes[0];
}

function drawInclusive(min, max, drawUint32) {
  const range = max - min + 1;
  const limit = Math.floor(0x100000000 / range) * range;
  let value;
  do {
    value = drawUint32();
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) fail('Ungültiger Zahlungsverzögerungs-Ziehungswert.');
  } while (value >= limit);
  return min + (value % range);
}

export function calculateV4InvoiceDueDate(invoiceDate) {
  if (!validDate(invoiceDate)) fail('V4-Rechnung benötigt ein gültiges Rechnungsdatum.');
  // D-0205: Rechnungstag ist Tag 1; D-0206: Wochenendfälligkeit auf Arbeitstag schieben.
  return nextWorkday(addCalendarDays(invoiceDate, 13));
}

function validateCustomerProfiles(customerProfilesById) {
  if (!customerProfilesById || typeof customerProfilesById !== 'object' || Array.isArray(customerProfilesById)) fail('V4-Szenario benötigt feste Kundenprofile.');
  for (const [customerId, profile] of Object.entries(customerProfilesById)) {
    if (!customerId.trim() || !PROFILE_RANGES[profile]) fail('V4-Kundenprofilzuordnung ist ungültig.');
  }
}

export function createV4InvoiceSource({ runId, startDate = '2027-01-01', customerProfilesById = {},
  version = V4_INVOICE_SOURCE_VERSION } = {}) {
  if (typeof runId !== 'string' || !runId.startsWith('V4|') || !validDate(startDate)) fail('V4-Rechnungsquelle benötigt Run-ID und Startdatum.');
  validateCustomerProfiles(customerProfilesById);
  if (!sourceVersions.has(version)) fail('Unbekannte Version der V4-Rechnungsquelle.');
  return {
    version,
    runId,
    startDate,
    customerProfilesById: clone(customerProfilesById),
    invoices: [],
    events: [],
    totalInvoiceCount: 0,
    placedDefaultCountByCategory: keyCounts(),
    targetDefaultCountByCategory: keyCounts(),
    unplacedDefaultCountByCategory: keyCounts(),
    lastProcessedThroughDate: addCalendarDays(startDate, -1),
    nextEventSequence: 1,
  };
}

function makeEvent(source, invoice, type, effectiveDate, payload = {}) {
  const eventId = `${source.runId}|${type}|${invoice.invoiceId}`;
  if (source.events.some(event => event.eventId === eventId)) fail('V4-Rechnungsquelle enthält ein doppeltes Event.');
  const event = {
    runId: source.runId,
    eventId,
    idempotencyKey: eventId,
    type,
    sourceRef: invoice.sourceRef,
    invoiceId: invoice.invoiceId,
    orderId: invoice.orderId,
    customerId: invoice.customerId,
    customerProfile: invoice.customerProfile,
    invoiceSequence: invoice.sequence,
    currency: 'EUR',
    occurredAt: effectiveDate,
    effectiveDate,
    period: periodOf(effectiveDate),
    sequence: source.nextEventSequence,
    processedOnDate: source.lastProcessedThroughDate,
    financeEffect: 'source_evidence_only',
    ...payload,
  };
  source.nextEventSequence += 1;
  source.events.push(event);
  return event;
}

function updateFailureQuotas(source) {
  for (const category of categoryNames) {
    const quota = PROFILE_RANGES[category].defaultQuotaPer1000;
    const target = Math.floor((quota * source.totalInvoiceCount) / 1000);
    source.targetDefaultCountByCategory[category] = target;
    source.unplacedDefaultCountByCategory[category] = target - source.placedDefaultCountByCategory[category];
  }
}

export function issueV4InvoiceSource(source, {
  invoiceId, orderId, sourceRef, customerId, invoiceDate,
  netCents, originalRoundedSimTaxCents, grossCents, roundingRuleId,
} = {}, { drawUint32 = randomUint32 } = {}) {
  assertV4InvoiceSource(source);
  if (typeof invoiceId !== 'string' || !invoiceId.trim() || typeof orderId !== 'string' || !orderId.trim()
    || typeof sourceRef !== 'string' || !sourceRef.trim() || typeof customerId !== 'string' || !customerId.trim()
    || !validDate(invoiceDate) || !safeCents(netCents) || netCents <= 0
    || !safeCents(originalRoundedSimTaxCents) || !Number.isSafeInteger(grossCents)
    || grossCents !== netCents + originalRoundedSimTaxCents
    || typeof roundingRuleId !== 'string' || !roundingRuleId.trim()) fail('V4-Rechnungsquelle benötigt eine vollständige, unveränderliche Rechnungsbasis.');
  if (invoiceDate !== source.lastProcessedThroughDate || !isWorkday(invoiceDate)) fail('V4-Rechnung muss am aktuell verarbeiteten Arbeitstag erstellt werden.');
  if (!Object.hasOwn(source.customerProfilesById, customerId)) fail('V4-Kunde hat keine feste Szenariozuordnung für sein Zahlungsverhalten.');
  if (source.invoices.some(invoice => invoice.invoiceId === invoiceId || invoice.sourceRef === sourceRef)) fail('V4-Rechnung oder Quellreferenz wurde bereits verwendet.');
  const profile = source.customerProfilesById[customerId];
  const range = PROFILE_RANGES[profile];
  const dueDate = calculateV4InvoiceDueDate(invoiceDate);
  const paymentDelayDays = profile === 'on_time' ? 0 : drawInclusive(range.minDelayDays, range.maxDelayDays, drawUint32);
  const paymentDate = profile === 'on_time' ? dueDate : addCalendarDays(dueDate, paymentDelayDays);
  const sequence = source.totalInvoiceCount + 1;
  const next = clone(source);
  next.totalInvoiceCount = sequence;
  updateFailureQuotas(next);
  const category = profile;
  const mustDefault = next.version === V4_INVOICE_SOURCE_ONLINE_VERSION
    ? decideV4OnlineDefault({ category, rank: sequence, placedCount: next.placedDefaultCountByCategory[category],
      lastDefaultRank: next.invoices.findLast(row => row.category === category && row.terminalOutcome === 'final_full_default')?.sequence ?? null }).shouldDefault
    : next.unplacedDefaultCountByCategory[category] > 0;
  if (mustDefault) {
    next.placedDefaultCountByCategory[category] += 1;
    next.unplacedDefaultCountByCategory[category] -= 1;
  }
  const invoice = {
    sequence,
    invoiceId,
    orderId,
    sourceRef,
    customerId,
    customerProfile: profile,
    category,
    invoiceDate,
    invoicePeriod: periodOf(invoiceDate),
    dueDate,
    paymentDate,
    paymentDelayDays,
    delayDrawBasis: profile === 'on_time' ? 'fixed_due_date' : 'unseeded_draw_saved_at_invoice_issue',
    netCents,
    originalRoundedSimTaxCents,
    grossCents,
    roundingRuleId,
    terminalOutcome: mustDefault ? 'final_full_default' : 'full_payment',
    terminalEventProcessedOn: null,
  };
  next.invoices.push(invoice);
  makeEvent(next, invoice, 'invoice_issued', invoiceDate, {
    invoicePeriod: invoice.invoicePeriod,
    dueDate,
    netCents,
    originalRoundedSimTaxCents,
    grossCents,
    roundingRuleId,
    ruleRefs: ['D-0205', 'D-0206', 'D-0165', 'D-0166'],
  });
  makeEvent(next, invoice, 'payment_day_fixed', invoiceDate, {
    dueDate,
    paymentDate,
    paymentDelayDays,
    delayDrawBasis: invoice.delayDrawBasis,
    profileRuleRef: profile === 'on_time' ? 'D-0210' : profile === 'occasionally_late' ? 'D-0211-D-0216' : 'D-0217-D-0219',
  });
  return next;
}

function emitTerminalEvents(source, invoice, processedOnDate) {
  if (invoice.terminalEventProcessedOn) fail('V4-Rechnung hat bereits ein terminales Ereignis.');
  invoice.terminalEventProcessedOn = processedOnDate;
  if (invoice.terminalOutcome === 'full_payment') {
    makeEvent(source, invoice, 'customer_full_payment_received', invoice.paymentDate, {
      amountCents: invoice.grossCents,
      terminal: true,
      processedOnDate,
      ruleRef: 'D-0221:D-0231',
    });
    return;
  }
  makeEvent(source, invoice, 'receivable_final_default', invoice.paymentDate, {
    amountCents: invoice.grossCents,
    terminal: true,
    processedOnDate,
    ruleRefs: ['D-0220', 'D-0221', 'D-0222', 'D-0223'],
  });
  makeEvent(source, invoice, 'simtax_default_correction', invoice.paymentDate, {
    amountCents: -invoice.originalRoundedSimTaxCents,
    originalRoundedSimTaxCents: invoice.originalRoundedSimTaxCents,
    ruleRef: 'D-0225',
    statutoryVatEffect: 'none',
    processedOnDate,
  });
}

export function advanceV4InvoiceSource(source, simulationDate) {
  assertV4InvoiceSource(source);
  if (!validDate(simulationDate) || !isWorkday(simulationDate) || simulationDate !== nextSimulationWorkday(source.lastProcessedThroughDate)) {
    fail('V4-Rechnungsquelle benötigt exakt den nächsten Simulationstag auf einem Arbeitstag.');
  }
  const next = clone(source);
  const from = addCalendarDays(next.lastProcessedThroughDate, 1);
  for (const invoice of next.invoices) {
    if (!invoice.terminalEventProcessedOn && invoice.paymentDate >= from && invoice.paymentDate <= simulationDate) {
      emitTerminalEvents(next, invoice, simulationDate);
    }
  }
  next.lastProcessedThroughDate = simulationDate;
  return next;
}

export function assertV4InvoiceSource(source) {
  if (!source || !sourceVersions.has(source.version) || typeof source.runId !== 'string'
    || !source.runId.startsWith('V4|') || !validDate(source.startDate)
    || !Array.isArray(source.invoices) || !Array.isArray(source.events)
    || !Number.isSafeInteger(source.totalInvoiceCount) || !source.placedDefaultCountByCategory
    || !source.targetDefaultCountByCategory || !source.unplacedDefaultCountByCategory) fail('Ungültige V4-Rechnungsquelle.');
  validateCustomerProfiles(source.customerProfilesById);
  if (source.totalInvoiceCount !== source.invoices.length || source.nextEventSequence !== source.events.length + 1
    || !validDate(source.lastProcessedThroughDate)) fail('V4-Rechnungsquellenzähler oder Tagescursor stimmen nicht.');
  const ids = new Set();
  const sources = new Set();
  const placed = keyCounts();
  const lastDefaultRanks = new Map();
  for (let index = 0; index < source.invoices.length; index++) {
    const invoice = source.invoices[index];
    if (invoice.sequence !== index + 1 || typeof invoice.invoiceId !== 'string' || !invoice.invoiceId.trim()
      || typeof invoice.orderId !== 'string' || !invoice.orderId.trim()
      || typeof invoice.sourceRef !== 'string' || !invoice.sourceRef.trim()
      || ids.has(invoice.invoiceId) || sources.has(invoice.sourceRef)
      || source.customerProfilesById[invoice.customerId] !== invoice.customerProfile
      || !PROFILE_RANGES[invoice.customerProfile] || invoice.category !== invoice.customerProfile
      || !validDate(invoice.invoiceDate) || !isWorkday(invoice.invoiceDate)
      || invoice.invoicePeriod !== periodOf(invoice.invoiceDate)
      || calculateV4InvoiceDueDate(invoice.invoiceDate) !== invoice.dueDate
      || !validDate(invoice.paymentDate) || !Number.isSafeInteger(invoice.paymentDelayDays)
      || invoice.paymentDate !== (invoice.customerProfile === 'on_time'
        ? invoice.dueDate : addCalendarDays(invoice.dueDate, invoice.paymentDelayDays))
      || invoice.netCents <= 0 || !safeCents(invoice.netCents) || !safeCents(invoice.originalRoundedSimTaxCents)
      || invoice.grossCents !== invoice.netCents + invoice.originalRoundedSimTaxCents
      || !Number.isSafeInteger(invoice.grossCents) || typeof invoice.roundingRuleId !== 'string'
      || !invoice.roundingRuleId.trim()
      || invoice.delayDrawBasis !== (invoice.customerProfile === 'on_time' ? 'fixed_due_date' : 'unseeded_draw_saved_at_invoice_issue')) fail('V4-Rechnungssnapshot ist nicht reproduzierbar.');
    const range = PROFILE_RANGES[invoice.customerProfile];
    if (invoice.paymentDelayDays < range.minDelayDays || invoice.paymentDelayDays > range.maxDelayDays) fail('V4-Zahlungstag liegt außerhalb des bestätigten Kundenprofils.');
    const target = Math.floor((range.defaultQuotaPer1000 * (index + 1)) / 1000);
    const expectedDefault = source.version === V4_INVOICE_SOURCE_ONLINE_VERSION
      ? decideV4OnlineDefault({ category: invoice.category, rank: index + 1, placedCount: placed[invoice.category],
        lastDefaultRank: lastDefaultRanks.get(invoice.category) ?? null }).shouldDefault
      : target > placed[invoice.category];
    if (invoice.terminalOutcome !== (expectedDefault ? 'final_full_default' : 'full_payment')) fail('V4-Ausfallzuordnung weicht von der gespeicherten Regelversion ab.');
    if (expectedDefault) {
      placed[invoice.category] += 1;
      lastDefaultRanks.set(invoice.category, index + 1);
    }
    if (invoice.terminalEventProcessedOn !== null
      && (!validDate(invoice.terminalEventProcessedOn) || invoice.terminalEventProcessedOn < invoice.paymentDate
        || invoice.terminalEventProcessedOn > source.lastProcessedThroughDate)) fail('V4-terminales Zahlungsergebnis liegt außerhalb des verarbeiteten Laufs.');
    const shouldBeSettled = invoice.paymentDate <= source.lastProcessedThroughDate;
    if (Boolean(invoice.terminalEventProcessedOn) !== shouldBeSettled
      || (shouldBeSettled && invoice.terminalEventProcessedOn !== nextWorkday(invoice.paymentDate))) fail('V4-Zahlungsereignis wurde nicht am ersten verarbeiteten Arbeitstag nach seinem gespeicherten Zahlungstag ausgelöst.');
    ids.add(invoice.invoiceId);
    sources.add(invoice.sourceRef);
  }
  const targetCounts = keyCounts();
  const unplaced = keyCounts();
  for (const category of categoryNames) {
    targetCounts[category] = Math.floor((PROFILE_RANGES[category].defaultQuotaPer1000 * source.totalInvoiceCount) / 1000);
    unplaced[category] = targetCounts[category] - placed[category];
    if (source.placedDefaultCountByCategory[category] !== placed[category]
      || source.targetDefaultCountByCategory[category] !== targetCounts[category]
      || source.unplacedDefaultCountByCategory[category] !== unplaced[category] || unplaced[category] < 0) fail('V4-Ausfallquoten-Fortschreibung ist inkonsistent.');
  }
  const eventIds = new Set();
  const byInvoice = new Map(source.invoices.map(invoice => [invoice.invoiceId, []]));
  let priorSequence = 0;
  for (const event of source.events) {
    if (event.runId !== source.runId || !event.eventId || event.eventId !== event.idempotencyKey
      || eventIds.has(event.eventId) || !Number.isSafeInteger(event.sequence) || event.sequence <= priorSequence
      || !byInvoice.has(event.invoiceId) || event.sequence !== priorSequence + 1 || !validDate(event.effectiveDate)
      || event.period !== periodOf(event.effectiveDate) || event.financeEffect !== 'source_evidence_only') fail('V4-Quellereignis ist doppelt oder nicht an den Lauf gebunden.');
    eventIds.add(event.eventId);
    priorSequence = event.sequence;
    byInvoice.get(event.invoiceId).push(event);
  }
  for (const invoice of source.invoices) {
    const events = byInvoice.get(invoice.invoiceId);
    const issued = events.filter(event => event.type === 'invoice_issued');
    const fixedDay = events.filter(event => event.type === 'payment_day_fixed');
    const payment = events.filter(event => event.type === 'customer_full_payment_received');
    const defaults = events.filter(event => event.type === 'receivable_final_default');
    const corrections = events.filter(event => event.type === 'simtax_default_correction');
    const expectedTerminal = invoice.terminalEventProcessedOn ? 1 : 0;
    const allowedTypes = new Set(['invoice_issued', 'payment_day_fixed', 'customer_full_payment_received', 'receivable_final_default', 'simtax_default_correction']);
    if (events.some(event => !allowedTypes.has(event.type)
      || event.eventId !== `${source.runId}|${event.type}|${invoice.invoiceId}`
      || event.sourceRef !== invoice.sourceRef || event.orderId !== invoice.orderId
      || event.customerId !== invoice.customerId || event.customerProfile !== invoice.customerProfile
      || event.invoiceSequence !== invoice.sequence || event.occurredAt !== event.effectiveDate)
      || issued.length !== 1 || fixedDay.length !== 1 || payment.length + defaults.length !== expectedTerminal
      || payment.length > 1 || defaults.length > 1 || corrections.length !== (defaults.length ? 1 : 0)
      || (payment.length && invoice.terminalOutcome !== 'full_payment')
      || (defaults.length && invoice.terminalOutcome !== 'final_full_default')) fail('V4-Rechnung hat nicht genau einen exklusiven terminalen Ausgang.');
    const eventPositions = events.map(event => source.events.indexOf(event));
    if (issued[0].effectiveDate !== invoice.invoiceDate || issued[0].processedOnDate !== invoice.invoiceDate
      || issued[0].netCents !== invoice.netCents || issued[0].originalRoundedSimTaxCents !== invoice.originalRoundedSimTaxCents
      || issued[0].grossCents !== invoice.grossCents || issued[0].roundingRuleId !== invoice.roundingRuleId
      || fixedDay[0].effectiveDate !== invoice.invoiceDate || fixedDay[0].processedOnDate !== invoice.invoiceDate
      || fixedDay[0].dueDate !== invoice.dueDate || fixedDay[0].paymentDate !== invoice.paymentDate
      || fixedDay[0].paymentDelayDays !== invoice.paymentDelayDays
      || eventPositions.some((position, positionIndex) => positionIndex > 0 && position <= eventPositions[positionIndex - 1])) fail('V4-Rechnungs-/Zahlungstagquelle weicht vom Snapshot ab.');
    if (payment.length && (payment[0].effectiveDate !== invoice.paymentDate || payment[0].amountCents !== invoice.grossCents
      || payment[0].terminal !== true || payment[0].processedOnDate !== invoice.terminalEventProcessedOn)) fail('V4-Vollzahlung stimmt nicht mit dem gespeicherten Tag oder Bruttobetrag überein.');
    if (defaults.length && (defaults[0].effectiveDate !== invoice.paymentDate || defaults[0].amountCents !== invoice.grossCents
      || defaults[0].terminal !== true || defaults[0].processedOnDate !== invoice.terminalEventProcessedOn
      || corrections[0].effectiveDate !== invoice.paymentDate || corrections[0].amountCents !== -invoice.originalRoundedSimTaxCents
      || corrections[0].originalRoundedSimTaxCents !== invoice.originalRoundedSimTaxCents
      || corrections[0].processedOnDate !== invoice.terminalEventProcessedOn
      || corrections[0].statutoryVatEffect !== 'none')) fail('V4-Vollausfall-/SimTAX-Quellkette weicht vom Rechnungsnapshot ab.');
  }
  return true;
}
