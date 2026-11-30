import { projectV5VatCase } from './vat-case.mjs';
import { encodeV5CaseSave, decodeV5CaseSave } from './case-save.mjs';

export const vatCaseId = 'V5-M5-WERKSTATT';
export const vatRulesVersion = 'V5-M5-INLAND-B2B-1';
const profile = {
  establishedBusiness: true, location: 'München', priorYear: 2026, priorYearVatCents: 1200000,
  priorYearEvidenceRef: 'UST-2026-01', extendedFilingDeadline: false, taxMethod: 'agreed-consideration', vatPct: 19,
};
const invoice = (id, type, partyRef, performanceDate, invoiceDate, netCents, taxCents, extra = {}) => ({
  id, type, invoiceNumber: id, partyRef, performanceRef: `BELEG:${id}`, performanceDate, invoiceDate, netCents, taxCents,
  domesticTaxableB2B: true, fullInvoiceEvidence: true, advancePayment: false, ...extra,
});
const documents = {
  'AR-501': invoice('AR-501', 'output', 'K-1', '2027-01-18', '2027-01-19', 12000, 2280),
  'ER-501': invoice('ER-501', 'input', 'L-1', '2027-01-20', '2027-01-21', 4000, 760,
    { receivedOn: '2027-01-22', fullyDeductible: true }),
  'AR-502': invoice('AR-502', 'output', 'K-2', '2027-02-08', '2027-02-08', 20000, 3800),
  'ER-502': invoice('ER-502', 'input', 'L-2', '2027-02-09', '2027-02-09', 6000, 1140,
    { receivedOn: '2027-02-09', fullyDeductible: true }),
};
documents['ER-502-KOPIE'] = { ...documents['ER-502'], id: 'ER-502-KOPIE', invoiceNumber: '' };
const adjustment = {
  id: 'KR-501', invoiceId: 'AR-501', sourceRef: 'ENTGELTMINDERUNG-501', effectiveDate: '2027-02-12', netReductionCents: 2000,
};
const periods = {
  '2027-01': { ids: ['AR-501', 'ER-501'], date: '2027-02-08', amountCents: 1520 },
  '2027-02': { ids: ['AR-502', 'ER-502', 'KR-501'], date: '2027-03-08', amountCents: 2280 },
};
export const getVatCaseDocuments = () => structuredClone([...Object.values(documents), adjustment]);

export function projectVatCaseEvents(events) {
  if (!Array.isArray(events)) throw new TypeError('Der Umsatzsteuerfall benötigt eine Ereignisliste.');
  const current = { profile, openingBankCents: 1000000, invoices: [], adjustments: [], approvals: [], payments: [] };
  const checked = new Set();
  let projection = projectV5VatCase(current);
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(event, 'id') || !Object.hasOwn(event, 'type')) {
      throw new Error('Der Umsatzsteuerfall erwartet eine eindeutige Aktion und Belegkennung.');
    }
    if (event.type === 'verify') {
      if (checked.has(event.id)) throw new Error('Dieser Beleg wurde bereits übernommen.');
      if (event.id === adjustment.id) current.adjustments.push(adjustment);
      else if (Object.hasOwn(documents, event.id)) current.invoices.push(documents[event.id]);
      else throw new Error('Unbekannter Umsatzsteuerbeleg.');
      checked.add(event.id);
    } else if (event.type === 'approve') {
      const period = Object.hasOwn(periods, event.id) ? periods[event.id] : null;
      if (!period || !period.ids.every(id => checked.has(id))) {
        throw new Error('Prüfe zunächst alle Rechnungen und Korrekturen des Monats.');
      }
      const month = projection.periods.find(row => row.period === event.id);
      current.approvals.push({
        period: event.id, date: period.date, authorizationRef: `FREIGABE:${event.id}`,
        amountCents: period.amountCents, evidenceIds: month.entries.map(entry => entry.id),
      });
    } else if (event.type === 'pay') {
      const period = projection.periods.find(row => row.period === event.id);
      if (!period?.approval || !Object.hasOwn(periods, event.id)) throw new Error('Gib den geprüften Monat zuerst frei.');
      if (projection.periods.some(row => row.period < event.id && !row.payment)) {
        throw new Error('Begleiche zuerst den früheren Monat dieses Übungsfalls.');
      }
      current.payments.push({
        period: event.id, id: `ZA:${event.id}`, date: period.due, authorizationRef: `ZA-FREIGABE:${event.id}`,
        amountCents: period.assessedCents,
      });
    } else {
      throw new Error('Unbekannte Umsatzsteueraktion.');
    }
    projection = projectV5VatCase(current);
  }
  return { ...projection, checkedIds: [...checked] };
}

const replay = { caseId: vatCaseId, rulesVersion: vatRulesVersion, project: projectVatCaseEvents };
export const saveVatCase = events => encodeV5CaseSave({ caseId: vatCaseId, rulesVersion: vatRulesVersion, events }, replay);
export const restoreVatCase = text => decodeV5CaseSave(text, replay);
