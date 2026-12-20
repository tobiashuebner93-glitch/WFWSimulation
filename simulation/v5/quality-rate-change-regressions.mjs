import assert from 'node:assert/strict';
import { projectRateChanges, rateCases, restoreRateChanges, saveRateChanges } from './quality-rate-change.mjs';

for (const variant of Object.keys(rateCases)) {
  const old = { type: 'open', id: 'ALT-26', variant, year: '2026' };
  const current = { type: 'open', id: 'NEU-27', variant, year: '2027' };
  const issueOld = { type: 'issue', id: old.id };
  const issueCurrent = { type: 'issue', id: current.id };
  const events = variant === 'standVorWechsel'
    ? [old, current, issueCurrent, issueOld]
    : [old, issueOld, current, issueCurrent];
  const start = projectRateChanges([old])[0];
  const results = projectRateChanges(events);
  const municipal = variant === 'hoehererSatz';
  assert.deepEqual(results.map(row => [row.minimumPct, row.effectivePct, row.scenarioTaxCents]),
    [[200, municipal ? 400 : 200, municipal ? 40000 : 20000], [280, municipal ? 400 : 280, municipal ? 40000 : 28000]]);
  assert.deepEqual(results[0], { ...start, status: 'issued' });
  assert.deepEqual((await restoreRateChanges(await saveRateChanges(events))).projection, results);
  assert.throws(() => projectRateChanges([...events, { type: 'issue', id: old.id }]), /einmal/);
}
assert.throws(() => projectRateChanges([{ type: 'open', id: 'UNBELEGT', variant: 'ohneHoeherenSatz', year: '2028' }]), /belegten/);
console.log('V5 O1: zwei Fassungen, drei Stichtagspaare, unveränderter Altbeleg nach Restore und Dublettensperre PASS');
