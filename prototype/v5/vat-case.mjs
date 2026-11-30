const legalBasis = Object.freeze({
  output: 'https://www.gesetze-im-internet.de/ustg_1980/__13.html',
  input: 'https://www.gesetze-im-internet.de/ustg_1980/__15.html',
  adjustment: 'https://www.gesetze-im-internet.de/ustg_1980/__17.html',
  settlement: 'https://www.gesetze-im-internet.de/ustg_1980/__18.html',
  calendar: 'https://www.gesetze-im-internet.de/ao_1977/__108.html',
});
const months = Object.freeze({
  '2027-01': Object.freeze({ end: '2027-01-31', due: '2027-02-10' }),
  '2027-02': Object.freeze({ end: '2027-02-28', due: '2027-03-10' }),
});
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const id = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const positive = value => Number.isSafeInteger(value) && value > 0;

function add(first, second) {
  const sum = first + second;
  if (!Number.isSafeInteger(sum)) throw new RangeError('Steuerbetrag überschreitet den Centbereich.');
  return sum;
}

function tax(netCents) {
  return Number((BigInt(netCents) * 19n + 50n) / 100n);
}

function addEntry(target, entry) {
  const bucket = target.get(entry.effectiveDate.slice(0, 7));
  if (!bucket) throw new Error('Steuerbeleg liegt außerhalb der zwei freigegebenen Voranmeldungsmonate.');
  bucket.entries.push(entry);
}

function recordInvoices(invoices, accounts) {
  const invoiceById = new Map();
  const documentKeys = new Set();
  for (const invoice of invoices) {
    if (!id(invoice?.id) || invoiceById.has(invoice.id) || !id(invoice.invoiceNumber) || !id(invoice.partyRef)
      || !id(invoice.performanceRef) || !['output', 'input'].includes(invoice.type)
      || !isDate(invoice.performanceDate) || !isDate(invoice.invoiceDate) || !positive(invoice.netCents)
      || invoice.taxCents !== tax(invoice.netCents) || invoice.domesticTaxableB2B !== true
      || invoice.fullInvoiceEvidence !== true || invoice.advancePayment !== false) {
      throw new Error('Der Steuerfall benötigt einen eindeutigen, vollständig belegten Inlands-B2B-Rechnungsbeleg.');
    }
    const key = JSON.stringify([invoice.type, invoice.type === 'input' ? invoice.partyRef : null, invoice.invoiceNumber]);
    if (documentKeys.has(key)) throw new Error('Die Rechnungsnummer wurde bereits verwendet.');
    documentKeys.add(key);
    invoiceById.set(invoice.id, invoice);
    let effectiveDate = invoice.performanceDate;
    if (invoice.type === 'input') {
      if (!isDate(invoice.receivedOn) || invoice.receivedOn < invoice.invoiceDate || invoice.fullyDeductible !== true) {
        throw new Error('Vorsteuer benötigt eine zulässige Rechnung mit belegtem Eingang und vollem Abzugsrecht.');
      }
      if (invoice.receivedOn > effectiveDate) effectiveDate = invoice.receivedOn;
    }
    addEntry(accounts, {
      id: invoice.id, invoiceNumber: invoice.invoiceNumber, partyRef: invoice.partyRef,
      performanceRef: invoice.performanceRef, type: invoice.type, effectiveDate,
      netCents: invoice.netCents, taxMovementCents: (invoice.type === 'input' ? -invoice.taxCents : invoice.taxCents) || 0,
    });
  }
  return invoiceById;
}

function recordAdjustments(adjustments, invoiceById, accounts) {
  const refs = new Set();
  const totals = new Map();
  for (const adjustment of adjustments) {
    const invoice = invoiceById.get(adjustment?.invoiceId);
    if (!id(adjustment?.id) || refs.has(adjustment.id) || invoiceById.has(adjustment.id)
      || !id(adjustment.sourceRef) || refs.has(adjustment.sourceRef) || adjustment.id === adjustment.sourceRef
      || invoice?.type !== 'output' || !isDate(adjustment.effectiveDate)
      || adjustment.effectiveDate < invoice.performanceDate || !positive(adjustment.netReductionCents)) {
      throw new Error('Eine Entgeltminderung benötigt einen eigenen Beleg zu einer gültigen Ausgangsrechnung.');
    }
    const earlierNet = totals.get(invoice.id) ?? invoice.netCents;
    const remainingNet = earlierNet - adjustment.netReductionCents;
    if (remainingNet < 0) throw new Error('Die Entgeltminderung überschreitet das verbleibende Nettoentgelt.');
    totals.set(invoice.id, remainingNet);
    refs.add(adjustment.id);
    refs.add(adjustment.sourceRef);
    addEntry(accounts, {
      id: adjustment.id, invoiceId: invoice.id, sourceRef: adjustment.sourceRef, type: 'adjustment',
      effectiveDate: adjustment.effectiveDate, netCents: -adjustment.netReductionCents,
      taxMovementCents: tax(remainingNet) - tax(earlierNet),
    });
  }
}

function approvePeriods(approvals, accounts) {
  const authorizationRefs = new Set();
  for (const approval of approvals) {
    const month = accounts.get(approval?.period);
    if (!month || month.approval !== null || !id(approval.authorizationRef)
      || authorizationRefs.has(approval.authorizationRef) || !isDate(approval.date) || approval.date <= month.end
      || approval.amountCents !== month.assessedCents || !Array.isArray(approval.evidenceIds)
      || approval.evidenceIds.length !== month.entries.length
      || month.entries.some((entry, index) => entry.id !== approval.evidenceIds[index])) {
      throw new Error('Die Freigabe benötigt einen abgeschlossenen Monat und eine eigene Autorisierungsreferenz.');
    }
    authorizationRefs.add(approval.authorizationRef);
    month.approval = { date: approval.date, authorizationRef: approval.authorizationRef };
  }
}

function recordPayments(payments, accounts, openingBankCents) {
  let bankCents = openingBankCents;
  let previousDate = '';
  const recorded = new Map();
  const authorizationRefs = new Set([...accounts.values()].filter(month => month.approval)
    .map(month => month.approval.authorizationRef));
  for (const payment of payments) {
    if (!id(payment?.id) || !id(payment.authorizationRef) || !isDate(payment.date) || !positive(payment.amountCents)) {
      throw new Error('Eine simulierte Zahlung benötigt Vollbetrag, Datum und eigene Autorisierung.');
    }
    const fingerprint = JSON.stringify([payment.period, payment.date, payment.amountCents, payment.authorizationRef]);
    if (recorded.has(payment.id)) {
      if (recorded.get(payment.id) !== fingerprint) throw new Error('Die Zahlungs-ID wurde mit anderen Angaben wiederholt.');
      continue;
    }
    const month = accounts.get(payment.period);
    if (!month?.approval || month.payment !== null || authorizationRefs.has(payment.authorizationRef)
      || payment.date < month.approval.date || payment.date < previousDate || payment.amountCents !== month.assessedCents
      || bankCents < payment.amountCents) {
      throw new Error('Die Zahlung muss den freigegebenen Steuer-OP genau einmal vollständig und gedeckt ausgleichen.');
    }
    bankCents -= payment.amountCents;
    month.payment = { id: payment.id, date: payment.date, amountCents: payment.amountCents,
      authorizationRef: payment.authorizationRef };
    recorded.set(payment.id, fingerprint);
    authorizationRefs.add(payment.authorizationRef);
    previousDate = payment.date;
  }
  return bankCents;
}

// Fixed Munich training profile, not a filing API. The dates were checked for the two stated periods.
export function projectV5VatCase({ profile, openingBankCents, invoices, adjustments = [], approvals = [], payments = [] }) {
  if (profile?.establishedBusiness !== true || profile.location !== 'München'
    || profile.priorYear !== 2026 || !Number.isSafeInteger(profile.priorYearVatCents)
    || profile.priorYearVatCents <= 900000 || !id(profile.priorYearEvidenceRef)
    || profile.extendedFilingDeadline !== false || profile.taxMethod !== 'agreed-consideration'
    || profile.vatPct !== 19 || !Number.isSafeInteger(openingBankCents) || openingBankCents < 0
    || ![invoices, adjustments, approvals, payments].every(Array.isArray)) {
    throw new Error('Nur das belegte Münchner Sollbesteuerungsprofil für Januar und Februar 2027 ist freigegeben.');
  }
  const accounts = new Map(Object.entries(months).map(([period, month]) =>
    [period, { period, ...month, entries: [], approval: null, payment: null }]));
  const invoiceById = recordInvoices(invoices, accounts);
  recordAdjustments(adjustments, invoiceById, accounts);
  for (const month of accounts.values()) {
    month.assessedCents = month.entries.reduce((sum, entry) => add(sum, entry.taxMovementCents), 0);
  }
  approvePeriods(approvals, accounts);
  const bankCents = recordPayments(payments, accounts, openingBankCents);

  return {
    version: 'V5-M5-INLAND-B2B-1', legalBasis, priorYearEvidenceRef: profile.priorYearEvidenceRef,
    openingBankCents, bankCents,
    periods: [...accounts.values()].map(month => ({
      ...month,
      outstandingCents: month.approval === null ? null : month.assessedCents - (month.payment?.amountCents ?? 0),
    })),
  };
}
