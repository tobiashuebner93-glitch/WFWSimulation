import assert from 'node:assert/strict';
import { createRunFromInputs, createFinanceStateForRun, createRunSaveEnvelope, restoreRunSaveEnvelope } from '../economy/run.js';

const run = createRunFromInputs({ scenarioId: 't0123-opening-guard', seed: 'opening-guard-seed', startDate: '2027-01-04', endDate: null });
const finance = createFinanceStateForRun(run);
const validEnvelope = createRunSaveEnvelope(run, finance);
const validEnvelopeBeforeRestore = structuredClone(validEnvelope);
const restored = restoreRunSaveEnvelope(validEnvelope);
assert.deepEqual(restored.runState, validEnvelope.runState, 'valid save/restore preserves the complete run state');
assert.deepEqual(restored.financeState, validEnvelope.financeState, 'valid save/restore preserves the complete finance state');
assert.deepEqual(validEnvelope, validEnvelopeBeforeRestore, 'successful restore does not mutate its input envelope');
assert.equal(restored.financeState.opening.bankCents, 1_000_000, 'valid D-0180 bank opening survives restore');
assert.equal(restored.financeState.opening.equityCents, 1_000_000, 'valid D-0180 equity opening survives restore');
assert.equal(restored.financeState.opening.receivablesCents, 0, 'valid D-0180 receivable opening survives restore');

for (const [label, mutate] of [
  ['bank', envelope => { envelope.financeState.opening.bankCents += 1; }],
  ['equity', envelope => { envelope.financeState.opening.equityCents += 1; }],
  ['receivables', envelope => { envelope.financeState.opening.receivablesCents += 1; }],
  ['receivable source references', envelope => { envelope.financeState.opening.receivableSourceRefs.push('unconfirmed-source'); }],
  ['source references shape', envelope => { envelope.financeState.opening.receivableSourceRefs = 'none'; }],
  ['numeric cents type', envelope => { envelope.financeState.opening.bankCents = '1000000'; }],
  ['model version', envelope => { envelope.financeState.modelVersion = 'tampered-finance-model'; }],
  ['date', envelope => { envelope.financeState.opening.date = '2027-01-02'; }],
  ['source', envelope => { envelope.financeState.opening.sourceRef = 'tampered-opening-source'; }],
]) {
  const tampered = structuredClone(validEnvelope);
  mutate(tampered);
  const tamperedBeforeRestore = structuredClone(tampered);
  assert.throws(() => restoreRunSaveEnvelope(tampered), /Eröffnungsprofil|Opening|D-0180/, `${label} opening tampering is rejected`);
  assert.deepEqual(tampered, tamperedBeforeRestore, `${label} rejection does not mutate the rejected envelope`);
}

const mismatchedRun = structuredClone(validEnvelope);
mismatchedRun.financeState.runId = 'other-run';
const mismatchedRunBeforeRestore = structuredClone(mismatchedRun);
assert.throws(() => restoreRunSaveEnvelope(mismatchedRun), /passen nicht zusammen/, 'finance opening cannot be replayed into another run');
assert.deepEqual(mismatchedRun, mismatchedRunBeforeRestore, 'cross-run rejection does not mutate the rejected envelope');
console.log('T-0123 D-0180 opening guard regression: PASS (full save/restore round-trip, input immutability, bank/equity/receivable/source/model tampering, strict cents typing, cross-run binding)');
