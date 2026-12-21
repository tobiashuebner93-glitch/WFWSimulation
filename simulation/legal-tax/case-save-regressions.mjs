import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';

const caseId = 'R01';
const rulesVersion = 'R01-v1';
const initialized = () => ({ status: 'open', bankCents: 1000000, evidence: [] });
function project(events) {
  const result = initialized();
  for (const event of events) {
    const expected = result.status === 'open' ? 'offer' : result.status === 'offered' ? 'accept' : null;
    if (event.type !== expected || event.sequence !== result.evidence.length + 1) {
      throw new TypeError('Unzulässiges Szenarioereignis oder Duplikat.');
    }
    result.evidence.push(event.sequence);
    result.status = event.type === 'offer' ? 'offered' : 'accepted';
  }
  return result;
}
const options = { caseId, rulesVersion, project };
const events = [{ type: 'offer', sequence: 1 }, { type: 'accept', sequence: 2 }];
const input = { caseId, rulesVersion, events };
const empty = await encodeV5CaseSave({ ...input, events: [] }, options);
assert.deepEqual((await decodeV5CaseSave(empty, options)).projection, initialized());

const saved = await encodeV5CaseSave(input, options);
assert.equal(await encodeV5CaseSave(input, options), saved);
assert.deepEqual(await decodeV5CaseSave(saved, options), { ...input, projection: project(events) });
assert.deepEqual(await decodeV5CaseSave(saved, { ...options, project: async steps => project(steps) }),
  { ...input, projection: project(events) });
assert.deepEqual(await decodeV5CaseSave(saved, { ...options, project: steps => {
  const result = project(steps);
  steps.reverse();
  return result;
} }), { ...input, projection: project(events) });

const mutate = change => {
  const envelope = JSON.parse(saved);
  change(envelope);
  return JSON.stringify(envelope);
};
async function resign(change) {
  const { integrityFingerprint, ...payload } = JSON.parse(mutate(change));
  return JSON.stringify({ ...payload, integrityFingerprint: await fingerprintV4Json(payload) });
}

await assert.rejects(decodeV5CaseSave('{"format":"wfwsimulation.browser-save","saveVersion":"V4-RUN-SAVE-2"}', options),
  /Format|Version/i);
await assert.rejects(decodeV5CaseSave(mutate(row => { row.saveVersion = 'V5-CASE-SAVE-2'; }), options), /Version/i);
await assert.rejects(decodeV5CaseSave(mutate(row => { row.unexpected = 1; }), options), /Felder/i);
await assert.rejects(decodeV5CaseSave(saved.replace('"sequence": 1', '"sequence": 1, "sequence": 1'), options), /Doppelter/i);
await assert.rejects(decodeV5CaseSave(saved, { ...options, caseId: 'R02' }), /anderen Fall/i);
await assert.rejects(decodeV5CaseSave(saved, { ...options, rulesVersion: 'R01-v2' }), /Regelversion/i);
await assert.rejects(decodeV5CaseSave(mutate(row => { row.events.pop(); }), options), /Integritätsprüfung/i);
await assert.rejects(decodeV5CaseSave(await resign(row => { row.events.pop(); }), options), /Replay-Ergebnis/i);
await assert.rejects(decodeV5CaseSave(await resign(row => { row.events.push(row.events[1]); }), options), /Duplikat/i);
await assert.rejects(decodeV5CaseSave(await resign(row => { row.events.reverse(); }), options), /Szenarioereignis/i);
await assert.rejects(decodeV5CaseSave(saved, { ...options, project: steps => ({
  ...project(steps), bankCents: 1000001,
}) }), /Replay-Ergebnis/i);
await assert.rejects(encodeV5CaseSave({ ...input, events: [null] }, options), /Ereignisobjekten/i);
await assert.rejects(encodeV5CaseSave({ ...input, events: [{ ...events[0], unsafe: Number.MAX_SAFE_INTEGER + 1 }] }, options),
  /Ganzzahl-Lexem/i);
let reads = 0;
const changingEvent = { ...events[0], get sequence() {
  return ++reads === 1 ? 1 : Number.MAX_SAFE_INTEGER + 1;
} };
assert.equal(await encodeV5CaseSave({ ...input, events: [changingEvent, events[1]] }, options), saved);
assert.equal(reads, 1, 'Der kodierte Wert muss aus derselben Lesung wie der geprüfte Wert stammen.');
assert.deepEqual(events, [{ type: 'offer', sequence: 1 }, { type: 'accept', sequence: 2 }]);
console.log('V5 case save PASS: deterministic JSON, strict versions, replay, mutation guards and isolated candidate');
