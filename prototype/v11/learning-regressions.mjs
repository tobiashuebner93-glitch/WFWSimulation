import test from 'node:test';
import assert from 'node:assert/strict';
import { learningProofs, learningTasks, projectLearning } from './learning.mjs';

test('V11 M7 · 14 eigene Aufgaben, sieben Prüfungsfelder und neutrale Sachverhalte', () => {
  assert.equal(learningTasks.length, 14);
  assert.equal(new Set(learningTasks.map(task => task.id)).size, 14);
  assert.equal(new Set(learningTasks.map(task => task.question)).size, 14);
  assert.equal(Object.keys(learningProofs).length, 18);
  const fields = new Set(learningTasks.map(task => task.area));
  assert.equal(fields.size, 7);
  for (const field of fields) assert.equal(learningTasks.filter(task => task.area === field).length, 2);
  assert.ok(learningTasks.filter(task => task.level === 'Transferwissen').length >= 7);
  for (const task of learningTasks) {
    assert.ok(task.context.length > 50);
    assert.equal(task.proof, learningProofs[task.evidenceId].proof);
    assert.equal(new Set(task.answers.map(row => row.feedback)).size, 3);
    assert.ok(task.answers[task.correct]?.feedback);
  }
  assert.match(learningTasks.find(task => task.id === 'V11-P1').context, /8\/20.+4\/20.+30 Minuten/);
  assert.match(learningTasks.find(task => task.id === 'V11-F1').context, /7 von 10.+9 von 10.+10 von 10/);
});

const paths = [['test-handover', 'present-evidence', 'hide-effort', 'PE-KETTE-ERGEBNIS'], ['test-coach', 'retain-target', 'mark-done', 'PE-KETTE-COACH']];

test('V11 M7 · beide Führungszweige ergeben drei Entscheidungen und identisches Replay', () => {
  for (const [branch, finish] of paths) {
    const events = ['start', 'use-observations', branch, finish];
    const result = projectLearning(events);
    assert.ok(result.complete);
    assert.equal(result.evidence.length, 3);
    assert.ok(result.evidence.every(row => row.correct && learningProofs[row.evidenceId].proof === row.proof));
    assert.deepEqual(projectLearning(JSON.parse(JSON.stringify(events))), result);
    assert.throws(() => projectLearning([...events, finish]), /nicht verfügbar/);
  }
});

test('V11 M7 · falsche Entscheidungen führen zu Belegen und lassen Korrektur offen', () => {
  for (const [branch, finish, wrong, evidenceId] of paths) {
    const events = ['start', 'use-observations', branch, wrong];
    const state = projectLearning(events);
    const feedback = state.evidence.at(-1);
    assert.equal(feedback.correct, false);
    assert.equal(feedback.evidenceId, evidenceId);
    assert.equal(feedback.proof, learningProofs[evidenceId].proof);
    assert.throws(() => projectLearning([...events, wrong]), /nicht verfügbar/);
    assert.ok(projectLearning([...events, finish]).complete);
  }
});
