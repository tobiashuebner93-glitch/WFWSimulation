import test from 'node:test';
import assert from 'node:assert/strict';
import { learningProofs, learningTasks, projectLearning } from './learning.mjs';

test('V10 Lernbestand deckt alle fünf Bereiche mit eigenständigen Belegen ab', () => {
  assert.equal(learningTasks.length, 12);
  assert.equal(new Set(learningTasks.map(row => row.id)).size, 12);
  const fields = new Set(learningTasks.map(row => row.area));
  assert.equal(fields.size, 5);
  for (const field of fields) assert.ok(learningTasks.filter(row => row.area === field).length >= 2);
  assert.ok(learningTasks.filter(row => row.level === 'Transferwissen').length >= 4);
  for (const task of learningTasks) {
    assert.equal(task.proof, learningProofs[task.evidenceId].proof);
    assert.ok(task.answers[task.correct]?.feedback);
    assert.equal(new Set(task.answers.map(row => row.feedback)).size, 3);
  }
});

test('V10 Lernkette hat zwei vollständige Dreischritt-Pfade', () => {
  for (const actions of [['offer-split', 'check-counter'], ['offer-later', 'keep-price']]) {
    const events = ['start', 'check-capacity', ...actions];
    const value = projectLearning(events);
    assert.equal(value.complete, true);
    assert.equal(value.evidence.length, 3);
    assert.ok(value.evidence.every(row => row.correct && learningProofs[row.evidenceId].proof === row.proof));
    assert.deepEqual(projectLearning(JSON.parse(JSON.stringify(events))), value);
    assert.throws(() => projectLearning([...events, actions[1]]), /nicht verfügbar/);
  }
});

test('V10 Fehlantwort erzeugt ihren Beleg, erlaubt Korrektur und sperrt Dubletten', () => {
  const events = ['start', 'quote-all'];
  const state = projectLearning(events);
  assert.equal(state.evidence[0].correct, false);
  assert.equal(state.evidence[0].evidenceId, 'V10L-LOS');
  assert.deepEqual(state.actions.map(row => row.id), ['check-capacity']);
  assert.throws(() => projectLearning([...events, 'quote-all']), /nicht verfügbar/);
  assert.equal(projectLearning([...events, 'check-capacity', 'offer-split', 'check-counter']).complete, true);
});
