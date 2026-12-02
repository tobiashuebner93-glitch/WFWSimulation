import test from 'node:test';
import assert from 'node:assert/strict';
import { learningProofs, learningTasks, projectLearning } from './learning.mjs';

test('V9 M7 · zwölf eigene Aufgaben, fünf Prüfungsfelder und konkrete Lernbelege', () => {
  const count = new Map();
  for (const item of learningTasks) {
    count.set(item.area, (count.get(item.area) ?? 0) + 1);
    assert.ok(item.answers[item.correct]);
    assert.ok(item.answers.every(answer => answer.feedback.length > 35));
    const proof = learningProofs[item.evidenceId];
    assert.equal(item.proof, proof.proof);
    assert.ok(proof.title && proof.detail && proof.source);
  }
  assert.equal(learningTasks.length, 12);
  assert.equal(new Set(learningTasks.map(item => item.id)).size, 12);
  assert.equal(new Set(learningTasks.map(item => item.question)).size, 12);
  assert.equal(count.size, 5);
  assert.ok([...count.values()].every(number => number >= 2));
  assert.ok(learningTasks.filter(item => item.level === 'Transferwissen').length >= 4);
});

test('V9 M7 · beide Verzweigungen schließen nach je drei fachlichen Entscheidungen ab', () => {
  for (const [route, end] of [['route-wholesale', 'inspect-notice'], ['route-confirm', 'confirm-stock']]) {
    const path = ['start', 'plan-net', route, end];
    const completed = projectLearning(path);
    assert.equal(completed.complete, true);
    assert.equal(completed.actions.length, 0);
    assert.equal(completed.evidence.length, 3);
    assert.ok(completed.evidence.every(row => row.correct && learningProofs[row.evidenceId].proof === row.proof));
    assert.deepEqual(completed, projectLearning(JSON.parse(JSON.stringify(path))));
  }
});

test('V9 M7 · Fehler mit konkretem Lernbeleg, Korrektur und gesperrter Wiederholung', () => {
  const history = ['start', 'plan-net', 'route-wholesale', 'inspect-use'];
  const state = projectLearning(history);
  assert.equal(state.complete, false);
  assert.equal(state.evidence.at(-1).evidenceId, 'V9-RUEGE');
  assert.equal(state.evidence.at(-1).correct, false);
  assert.deepEqual(state.actions.map(row => row.id), ['inspect-notice']);
  assert.throws(() => projectLearning([...history, 'inspect-use']), /nicht verfügbar/);
  assert.throws(() => projectLearning(['start', 'route-confirm']), /nicht verfügbar/);
  assert.equal(projectLearning([...history, 'inspect-notice']).complete, true);
});
