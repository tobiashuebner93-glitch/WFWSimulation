import assert from 'node:assert/strict';
import { applyLegalDecision } from './legal-decisions.mjs';
import { projectLegalCaseEvents, saveLegalCase, restoreLegalCase } from './legal-case-session.mjs';

const baseline = [
  { type: 'tax', action: 'verify', id: 'AR-501' },
  { type: 'tax', action: 'verify', id: 'ER-501' },
  { type: 'tax', action: 'approve', id: '2027-01' },
];
const before = await restoreLegalCase(await saveLegalCase(baseline));
assert.equal(before.projection.vat.periods[0].outstandingCents, 1520);
assert.equal(before.projection.vat.bankCents, 1000000);
for (const [id, evidence, date] of [
  ['R03-01', 'ERS-301', '2027-01-28'],
  ['R04-01', 'VE-401', '2027-02-02'],
  ['R04-02', 'AUS-401', '2027-02-01'],
]) {
  const event = { type: 'legal', id };
  if (id === 'R04-01') event.date = date;
  const events = [...before.events, event];
  const result = projectLegalCaseEvents(events);
  assert.equal(result.records[0].id, evidence);
  assert.equal(result.records[0].due ?? result.records[0].effectiveDate, date);
  assert.deepEqual(result.vat, before.projection.vat);
  assert.deepEqual((await restoreLegalCase(await saveLegalCase(events))).projection, result);
  assert.equal(applyLegalDecision([], id, false).records.length, 0);
  assert.throws(() => projectLegalCaseEvents([...events, event]), /bereits erfasst/);
}
assert.throws(() => projectLegalCaseEvents([...before.events,
  { type: 'legal', id: 'R04-02' }, { type: 'legal', id: 'R04-01', date: '2027-02-02' }]), /andere Zahlungsverlauf/);
const premature = [...before.events, { type: 'legal', id: 'R04-01', date: '2027-02-01' }];
assert.throws(() => projectLegalCaseEvents(premature), /Mahnung/);
await assert.rejects(saveLegalCase(premature), /Mahnung/);
assert.deepEqual(projectLegalCaseEvents(before.events), before.projection);
console.log('PASS: drei Rechtsverläufe nach Restore, fremde Steuerbelege, OP und Bank unverändert.');

const release = { type: 'release-contract', id: 'VERTRAG-501' };
assert.throws(() => projectLegalCaseEvents([...before.events, release]), /zweite Unterschrift/);
await assert.rejects(saveLegalCase([...before.events, release]), /zweite Unterschrift/);
assert.deepEqual(projectLegalCaseEvents(before.events), before.projection);
const firstOnly = [...before.events, { type: 'legal', id: 'R05-01', signatureRef: 'SIG-A/501' }];
assert.throws(() => projectLegalCaseEvents(firstOnly), /zweiten Unterschrift/);
const signed = [...before.events, { type: 'legal', id: 'R05-01', signatureRef: 'SIG-B/501' }, release];
const released = await restoreLegalCase(await saveLegalCase(signed));
assert.deepEqual(released.projection.contractRelease, { id: 'VERTRAG-501', authorityRef: 'FREI-501', counterparty: 'GmbH' });
assert.deepEqual(released.projection.vat, before.projection.vat);
assert.throws(() => projectLegalCaseEvents([...signed, release]), /bereits freigegeben/);
