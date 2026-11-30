import { applyLegalDecision } from './legal-decisions.mjs';
import { projectVatCaseEvents } from './vat-case-session.mjs';
import { encodeV5CaseSave, decodeV5CaseSave } from './case-save.mjs';

export function projectLegalCaseEvents(events) {
  let records = [];
  const vatEvents = [];
  let contractRelease = null;
  for (const event of events) {
    if (event?.type === 'legal') {
      const isDunning = event.id === 'R04-01';
      const isAuthority = event.id === 'R05-01';
      if (Object.keys(event).length !== (isDunning || isAuthority ? 3 : 2) || !Object.hasOwn(event, 'id') ||
        (isDunning && !Object.hasOwn(event, 'date'))) {
        throw new Error('Die Fallaktion enthält keinen eindeutigen Belegbezug.');
      }
      if (isAuthority && event.signatureRef !== 'SIG-B/501') {
        throw new Error('Für die Gesamtvertretung fehlt der Beleg der zweiten Unterschrift.');
      }
      if (isDunning && event.date !== '2027-02-02') {
        throw new Error('Verzug erst am belegten Mahnungszugang am 02.02.2027 erfassen.');
      }
      const isPaymentBranch = id => id === 'R04-01' || id === 'R04-02';
      if (isPaymentBranch(event.id) && records.some(row => isPaymentBranch(row.caseId) && row.caseId !== event.id)) {
        throw new Error('Für diese Forderung wurde bereits der andere Zahlungsverlauf erfasst.');
      }
      const result = applyLegalDecision(records, event.id, true);
      if (result.records === records) throw new Error(result.message);
      records = result.records;
    } else if (event?.type === 'release-contract' && Object.keys(event).length === 2 && event.id === 'VERTRAG-501') {
      const authority = records.find(row => row.caseId === 'R05-01');
      if (!authority) throw new Error('Die Vertragserklärung benötigt die nachgewiesene zweite Unterschrift.');
      if (contractRelease) throw new Error('Die Vertragserklärung wurde bereits freigegeben.');
      contractRelease = { id: event.id, authorityRef: authority.id, counterparty: authority.counterparty };
    } else if (event?.type === 'tax' && Object.keys(event).length === 3) {
      vatEvents.push({ type: event.action, id: event.id });
    } else {
      throw new Error('Unbekanntes Ereignis im Werkstattfall.');
    }
  }
  return { records, contractRelease, vat: projectVatCaseEvents(vatEvents) };
}

const replay = { caseId: 'V5-WERKSTATT-RECHT', rulesVersion: 'V5-WERKSTATT-RECHT-1', project: projectLegalCaseEvents };
export const saveLegalCase = events => encodeV5CaseSave({ ...replay, events }, replay);
export const restoreLegalCase = text => decodeV5CaseSave(text, replay);
