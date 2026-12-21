import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';

const claim = Object.freeze({ id: 'AR-STREIT-01', netCents: 12000, dueDate: '2027-02-01', openingBankCents: 1000000 });
export const disputeCases = Object.freeze({
  onTime: { title: 'Pünktliche Vollzahlung', steps: [
    ['settle', 'Zahlungsbeleg erfassen', '2027-02-01', 'ZA-401'],
  ] },
  reminder: { title: 'Ausstehende Zahlung und Mahnung', steps: [
    ['remind', 'Belegten Mahnungszugang erfassen', '2027-02-02', 'MA-401'],
  ] },
  contested: { title: 'Bestrittene Forderung prüfen', steps: [
    ['contest', 'Schriftlichen Einwand zuordnen', '2027-02-02', 'EI-401'],
    ['review', 'Auszahlung für externe Prüfung erfassen', '2027-02-03', 'KP-401'],
  ] },
  defaulted: { title: 'Belegten endgültigen Ausfall erfassen', steps: [
    ['remind', 'Belegten Mahnungszugang erfassen', '2027-02-02', 'MA-401'],
    ['writeOff', 'Belegten Forderungsausfall erfassen', '2027-02-26', 'AU-401'],
  ] },
});

export function disputeEvent(caseId, step) {
  const row = Object.hasOwn(disputeCases, caseId) ? disputeCases[caseId].steps[step] : null;
  if (!row) throw new Error('Für diesen Fall gibt es keinen weiteren Vorgang.');
  const [type, , date, proof] = row;
  return { type, date, proof };
}

export function projectDispute(caseId, events) {
  if (!Object.hasOwn(disputeCases, caseId)) throw new Error('Unbekannter Forderungsfall.');
  const state = {
    claim, status: 'open', receivableCents: claim.netCents, bankCents: claim.openingBankCents,
    costCents: 0, entries: [],
  };
  for (const [index, event] of events.entries()) {
    const expected = disputeEvent(caseId, index);
    if (Object.keys(event).length !== 3 || event.type !== expected.type || event.date !== expected.date ||
      event.proof !== expected.proof) throw new Error('Für die Aktion fehlen der zulässige Zeitpunkt oder der richtige Beleg.');
    const previous = { bankCents: state.bankCents, receivableCents: state.receivableCents, costCents: state.costCents };
    if (event.type === 'settle') {
      state.bankCents += state.receivableCents;
      state.receivableCents = 0;
      state.status = 'settled';
    } else if (event.type === 'remind') state.status = 'overdue';
    else if (event.type === 'contest') state.status = 'contested';
    else if (event.type === 'review') {
      state.costCents += 900;
      state.bankCents -= 900;
      state.status = 'underReview';
    } else if (event.type === 'writeOff') {
      state.costCents += state.receivableCents;
      state.receivableCents = 0;
      state.status = 'writtenOff';
    }
    state.entries.push({ ...event, claimRef: claim.id, bankDeltaCents: state.bankCents - previous.bankCents,
      receivableDeltaCents: state.receivableCents - previous.receivableCents, costDeltaCents: state.costCents - previous.costCents });
  }
  return state;
}

const replayFor = caseId => ({ caseId: 'V5-ZAHLUNGSSTREIT-' + caseId, rulesVersion: 'V5-ZAHLUNGSSTREIT-1',
  project: events => projectDispute(caseId, events) });
export const saveDispute = (caseId, events) => {
  const replay = replayFor(caseId);
  return encodeV5CaseSave({ ...replay, events }, replay);
};
export const restoreDispute = (caseId, text) => decodeV5CaseSave(text, replayFor(caseId));
