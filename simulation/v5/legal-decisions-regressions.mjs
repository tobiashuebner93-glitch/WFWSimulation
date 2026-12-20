import assert from 'node:assert/strict';
import { applyLegalDecision, legalCases } from './legal-decisions.mjs';

const initial = [];
assert.deepEqual(legalCases.map(row => row.id), ['R03-01', 'R04-01', 'R04-02', 'R05-01', 'R06-01', 'R07-01', 'R08-01', 'R09-01', 'R10-01', 'R11-01']);
const expected = [
  { caseId: 'R03-01', id: 'ERS-301', source: 'LS-301', due: '2027-01-28', reservedMinutes: 120 },
  { caseId: 'R04-01', id: 'VE-401', source: 'MA-401', effectiveDate: '2027-02-02', receivable: 'overdue' },
  { caseId: 'R04-02', id: 'AUS-401', source: 'ZE-401', effectiveDate: '2027-02-01', receivable: 'settled' },
  { caseId: 'R05-01', id: 'FREI-501', source: 'SIG-B/501', counterparty: 'GmbH', personalGuarantee: false },
  { caseId: 'R06-01', id: 'RUEGE-601', source: 'WE-601', sentDate: '2027-01-25' },
  { caseId: 'R07-01', id: 'FREI-701', source: 'PLAN-701', workMinutes: 480, breakMinutes: 30, restMinutes: 870 },
  { caseId: 'R08-01', id: 'FREI-801', source: 'URL-801', date: '2027-02-05', leaveDays: 1 },
  { caseId: 'R09-01', id: 'FREI-901', source: 'PLAN-901', start: '09:00', restMinutes: 660 },
  { caseId: 'R10-01', id: 'FREI-1001', source: 'PLAN-1001', workingDays: 144, netHours: 1152, averageHours: 8 },
  { caseId: 'R11-01', id: 'ZU-1101', source: 'AR-1101', counterparty: 'GmbH', personalGuarantee: false },
];
let state = initial;
for (const proof of expected) {
  const before = structuredClone(state);
  const denied = applyLegalDecision(state, proof.caseId, false);
  assert.deepEqual(denied.records, before);
  const accepted = applyLegalDecision(state, proof.caseId, true);
  assert.deepEqual(state, before);
  assert.deepEqual(accepted.records, [...before, proof]);
  state = accepted.records;
  assert.equal(applyLegalDecision(state, proof.caseId, true).records, state);
}
assert.deepEqual(state, expected);
assert.deepEqual(initial, []);
assert.throws(() => applyLegalDecision(state, 'R99', true), /Unbekannte/);
console.log('V5: ten isolated decision paths, exact references, counterexamples and replay guards PASS');
