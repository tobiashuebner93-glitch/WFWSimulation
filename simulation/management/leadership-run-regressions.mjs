import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { exportLeadershipRun, importLeadershipRun, projectLeadershipRun } from './leadership-run.mjs';
import { leadershipScenario } from './leadership-cycle.mjs';
import { organizationEvent } from './organization.mjs';
import { LEGAL_FORM_CASES } from './legal-forms.mjs';

const wrap = (domain, event) => ({ domain, event });
const cycle = leadershipScenario.periods.flatMap(period => [
  wrap('cycle', { type: 'plan', period, choiceId: 'delivery' }),
  wrap('cycle', { type: 'close', period }),
  wrap('cycle', { type: 'review', period, followUpId: 'delivery' }),
]);
const organization = [
  'central', 'report-absence', 'wrong-approval', 'assign-prepare', 'approve-prepare', 'complete-prepare',
  'activate-backup', 'assign-machine', 'approve-machine', 'complete-machine', 'assign-check', 'approve-check', 'complete-check',
].map(action => wrap('organization:organization', organizationEvent(action)));
const form = LEGAL_FORM_CASES.find(row => row.id === 'gmbh-co-kgaa');
const denied = wrap('forms', { caseId: form.id, optionId: form.options.find(option => !option.allowed).id });
const allowed = wrap('forms', { caseId: form.id, optionId: form.options.find(option => option.allowed).id });

async function continueFromSaved(first, rest) {
  const saved = await exportLeadershipRun(first);
  const loaded = await importLeadershipRun(saved);
  assert.deepEqual(loaded.projection, projectLeadershipRun(first));
  assert.equal(await exportLeadershipRun(loaded.events), saved);
  return projectLeadershipRun([...loaded.events, ...rest]);
}

const completed = await continueFromSaved(cycle.slice(0, 4), cycle.slice(4));
assert.equal(completed.cycle.complete, true);
assert.equal(completed.cycle.cycles.length, 3);
assert.equal(completed.cycle.cycles[1].evidence.id, 'IST-2027-02');
for (const row of completed.cycle.cycles) {
  assert.equal(Object.keys(row.actual).length, 4);
  assert.equal(row.followUp.basedOn, row.evidence.id);
}

const staffed = await continueFromSaved(organization.slice(0, 4), organization.slice(4));
assert.equal(staffed.organization.organization.complete, true);
const orgProof = staffed.organization.organization.evidence.map(row => row.id);
assert.ok(orgProof.includes('SPERRE-620') && orgProof.includes('SO-620'));

const governed = await continueFromSaved([denied], [allowed]);
assert.deepEqual(governed.forms.entries.map(row => row.allowed), [false, true]);
assert.equal(governed.forms.entries[0].evidenceId, form.evidenceId);
assert.throws(() => projectLeadershipRun([denied, allowed, allowed]), /bereits belegt/);
assert.throws(() => projectLeadershipRun([cycle[0], cycle[0]]), /nächsten Schritt/);

const combined = [...cycle, ...organization, denied, allowed];
const safe = await exportLeadershipRun(combined);
const hostile = JSON.parse(safe);
hostile.events.push(allowed);
await assert.rejects(importLeadershipRun(JSON.stringify(hostile)), /Integritätsprüfung/);
const { integrityFingerprint: ignored, ...forged } = hostile;
hostile.integrityFingerprint = await fingerprintV4Json(forged);
await assert.rejects(importLeadershipRun(JSON.stringify(hostile)), /bereits belegt/);
const final = await importLeadershipRun(safe);
assert.deepEqual(final.projection, projectLeadershipRun(combined));
console.log('V6 M7: drei Spielpfade, gemeinsamer Export/Import, Replay, falscher Hash und Dubletten PASS');
