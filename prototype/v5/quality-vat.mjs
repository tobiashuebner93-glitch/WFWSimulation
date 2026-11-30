import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';

export const qualityVatRules = 'V5-O5-MUNICH-MONTHLY-1';
export const qualityVatOpeningBank = 1000000;

const periodCalendar = [
  { id: '2027-01', label: 'Januar', reviewDate: '2027-02-09', dueDate: '2027-02-10' },
  { id: '2027-02', label: 'Februar', reviewDate: '2027-03-09', dueDate: '2027-03-10' },
  { id: '2027-03', label: 'März', reviewDate: '2027-04-09', dueDate: '2027-04-12' },
];
const cutoff = date => date.slice(0, 7);
const tax = cents => Number((BigInt(cents) * 19n + 50n) / 100n);
const sum = values => values.reduce((total, value) => total + value, 0);
const dateIn = (month, day) => '2027-0' + (month + 1) + '-' + day;
const later = (left, right) => left > right ? left : right;

function makeCase(id, title, description, sales, costs, adjustment) {
  const documents = [];
  for (let month = 0; month < periodCalendar.length; month += 1) {
    const monthNumber = month + 1;
    documents.push({
      id: id + '-AR-' + monthNumber, type: 'output', netCents: sales[month],
      performanceDate: dateIn(month, '15'), invoiceDate: dateIn(month, '16'),
    });
    const receivedOn = costs[month].receivedOn ?? dateIn(month, '21');
    documents.push({
      id: id + '-ER-' + monthNumber, type: 'input', netCents: costs[month].netCents,
      performanceDate: dateIn(month, '18'), invoiceDate: dateIn(month, '20'), receivedOn,
    });
  }
  documents.push({
    id: id + '-KR', type: 'adjustment', netCents: adjustment.netCents,
    invoiceRef: id + '-AR-' + (adjustment.original + 1),
    effectiveDate: dateIn(adjustment.period, '25'),
  });
  for (const document of documents) {
    document.effectiveDate ??= document.receivedOn ?? document.performanceDate;
    document.period = cutoff(document.effectiveDate);
    if (document.invoiceDate) document.invoiceNumber = document.id;
  }
  documents.push({
    ...documents[3], id: id + '-KOPIE', invoiceDate: null, valid: false,
  });
  return { id, title, description, documents };
}

const profiles = [
  makeCase('BR', 'Regelbetrieb', 'Alle Eingangsrechnungen treffen im Leistungsmonat ein. Die Februar-Minderung bezieht sich auf den Januar.',
    [10000, 12000, 15000], [4000, 4000, 4500].map(netCents => ({ netCents })),
    { original: 0, period: 1, netCents: 1000 }),
  makeCase('RE', 'Verspäteter Rechnungseingang', 'Die Januar-Eingangsrechnung liegt erst im Februar vor. Eine Februar-Ausgangsrechnung wird im März gemindert.',
    [10000, 20000, 12000], [{ netCents: 6000, receivedOn: '2027-02-03' }, { netCents: 4000 }, { netCents: 2000 }],
    { original: 1, period: 2, netCents: 2000 }),
  makeCase('EM', 'Späte Preisminderung', 'Ein Preisnachlass auf den Januar-Auftrag wird erst im März wirksam.',
    [16000, 10000, 14000], [6000, 3000, 3000].map(netCents => ({ netCents })),
    { original: 0, period: 2, netCents: 2500 }),
  makeCase('CR', 'Cent-Rundung', 'Kleine Beträge machen die Rundungsdifferenz bei der Preisminderung sichtbar.',
    [103, 204, 307], [51, 53, 101].map(netCents => ({ netCents })),
    { original: 0, period: 1, netCents: 2 }),
];
const caseById = new Map(profiles.map(profile => [profile.id, profile]));

export function listQualityVatCases() {
  return profiles.map(({ id, title }) => ({ id, title }));
}

export function getQualityVatCase(id) {
  const profile = caseById.get(id);
  if (!profile) throw new Error('Unbekannter Umsatzsteuerfall.');
  return structuredClone(profile);
}

function postDocument(document, documents, verified, period) {
  if (!document) throw new Error('Der Rechnungsbeleg fehlt.');
  if (document.type !== 'adjustment' && !document.invoiceDate) {
    throw new Error('Das Ausstellungsdatum auf dem Rechnungsbeleg fehlt.');
  }
  if (verified.has(document.id)) throw new Error('Dieser Beleg wurde bereits übernommen.');
  if (period.approved) throw new Error('Der Belegmonat ist bereits abgeschlossen.');
  if (document.type === 'adjustment') {
    const origin = documents.get(document.invoiceRef);
    if (!origin || !verified.has(origin.id) || origin.type !== 'output') {
      throw new Error('Prüfe zuerst die zur Entgeltminderung gehörende Ausgangsrechnung.');
    }
    const correction = tax(origin.netCents - document.netCents) - tax(origin.netCents);
    period.entries.push({ ...document, taxMovementCents: correction });
  } else {
    period.entries.push({
      ...document, taxMovementCents: (document.type === 'output' ? 1 : -1) * tax(document.netCents),
    });
  }
  verified.add(document.id);
}

export function projectQualityVat(id, events = []) {
  const profile = getQualityVatCase(id);
  const documents = new Map(profile.documents.map(document => [document.id, document]));
  const verified = new Set();
  const periods = periodCalendar.map(period => ({ ...period, entries: [], approved: null, payment: null }));
  const byPeriod = new Map(periods.map(period => [period.id, period]));
  let bankCents = qualityVatOpeningBank;
  let workDate = '2027-01-01';
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(event, 'id') || !Object.hasOwn(event, 'type')) {
      throw new Error('Der Steuerfall erwartet Aktion und Beleg- oder Periodenkennung.');
    }
    if (event.type === 'verify') {
      const document = documents.get(event.id);
      postDocument(document, documents, verified, byPeriod.get(document?.period));
      workDate = later(workDate, document.effectiveDate);
    } else if (event.type === 'approve') {
      const period = byPeriod.get(event.id);
      if (!period || period.approved) throw new Error('Dieser Monat ist unbekannt oder bereits freigegeben.');
      const earlier = periods.filter(row => row.id < period.id);
      if (earlier.some(row => !row.approved)) throw new Error('Gib zuerst alle früheren Monate frei.');
      if (profile.documents.some(document => document.valid !== false && document.period === period.id && !verified.has(document.id))) {
        throw new Error('Prüfe zuerst alle gültigen Belege des Monats.');
      }
      workDate = later(workDate, period.reviewDate);
      const assessedCents = sum(period.entries.map(entry => entry.taxMovementCents));
      const carriedInCents = sum(earlier.map(row => row.approved.assessedCents - (row.payment?.amountCents ?? 0)));
      period.approved = {
        id: id + '-FREIGABE-' + period.id, date: workDate, assessedCents, carriedInCents,
        liabilityCents: carriedInCents + assessedCents, evidenceIds: period.entries.map(entry => entry.id),
      };
    } else if (event.type === 'pay') {
      const period = byPeriod.get(event.id);
      if (!period?.approved) throw new Error('Gib den Monat vor der Zahlung frei.');
      if (period.payment) throw new Error('Dieser Monatsbetrag wurde bereits gezahlt.');
      const amountCents = period.approved.assessedCents;
      if (amountCents <= 0 || bankCents < amountCents) throw new Error('Nur gedeckte positive Monatsbeträge können simuliert gezahlt werden.');
      workDate = later(workDate, period.dueDate);
      bankCents -= amountCents;
      period.payment = { id: id + '-ZAHLUNG-' + period.id, date: workDate, amountCents };
    } else {
      throw new Error('Unbekannte Aktion im Steuerperiodenfall.');
    }
  }
  return {
    id, version: qualityVatRules, openingBankCents: qualityVatOpeningBank, bankCents,
    checkedIds: [...verified], workDate,
    openCents: sum(periods.map(period => (period.approved?.assessedCents ?? 0) - (period.payment?.amountCents ?? 0))),
    periods: periods.map(period => ({
      ...period, assessedCents: sum(period.entries.map(entry => entry.taxMovementCents)),
      outstandingCents: period.approved && period.approved.assessedCents - (period.payment?.amountCents ?? 0),
    })),
  };
}

function replay(id) {
  return { caseId: 'V5-O5-' + id, rulesVersion: qualityVatRules, project: events => projectQualityVat(id, events) };
}

export function saveQualityVatCase(id, events) {
  const options = replay(id);
  return encodeV5CaseSave({ caseId: options.caseId, rulesVersion: options.rulesVersion, events }, options);
}

export function restoreQualityVatCase(id, text) {
  return decodeV5CaseSave(text, replay(id));
}
