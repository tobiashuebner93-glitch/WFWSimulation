import test from 'node:test';
import assert from 'node:assert/strict';
import { learningProofs, learningTasks, projectLearning } from './learning.mjs';
import { projectQualityLearning, qualityLearningProofs, qualityLearningTasks } from './learning-quality.mjs';

test('V9 O7 · zwanzig eigene Fragen, vier pro Themenfeld und konkrete Lernbelege', () => {
  const all = [...learningTasks, ...qualityLearningTasks];
  const proofs = { ...learningProofs, ...qualityLearningProofs };
  const counts = new Map();
  for (const task of all) {
    counts.set(task.area, (counts.get(task.area) ?? 0) + 1);
    assert.ok(task.answers[task.correct]);
    assert.ok(task.answers.every(answer => answer.feedback.length > 35));
    assert.equal(task.proof, proofs[task.evidenceId].proof);
    assert.ok(proofs[task.evidenceId].title && proofs[task.evidenceId].detail);
  }
  assert.equal(qualityLearningTasks.length, 8);
  assert.equal(new Set(all.map(task => task.id)).size, 20);
  assert.equal(new Set(all.map(task => task.question)).size, 20);
  assert.equal(Object.keys(proofs).length, 20);
  assert.equal(counts.size, 5);
  assert.ok([...counts.values()].every(count => count === 4));
  assert.ok(all.filter(task => task.level === 'Transferwissen').length >= 8);
});

test('V9 O7 · zwei voneinander unabhängige verzweigte Ketten mit je drei Entscheidungen', () => {
  const checks = [
    [projectLearning, learningProofs, ['start', 'plan-net'], [['route-wholesale', 'inspect-notice'], ['route-confirm', 'confirm-stock']]],
    [projectQualityLearning, qualityLearningProofs, ['start-quality', 'quality-count'],
      [['quality-shop', 'quality-check'], ['quality-freight', 'quality-check-service']]],
  ];
  for (const [project, proofs, prefix, branches] of checks) {
    for (const branch of branches) {
      const completed = project([...prefix, ...branch]);
      assert.equal(completed.complete, true);
      assert.equal(completed.actions.length, 0);
      assert.equal(completed.evidence.length, 3);
      assert.ok(completed.evidence.every(row => row.correct && proofs[row.evidenceId].proof === row.proof));
      assert.ok(new Set(completed.evidence.map(row => row.proof)).size >= 2);
    }
  }
});

test('V9 O7 · Falschfeedback mit konkretem Beleg sperrt Wiederholung und lässt Korrektur offen', () => {
  const route = ['start-quality', 'quality-count', 'quality-freight'];
  const history = [...route, 'quality-check-count'];
  const state = projectQualityLearning(history);
  assert.equal(state.complete, false);
  assert.equal(state.evidence.at(-1).evidenceId, 'V9Q-SERVICE');
  assert.equal(state.evidence.at(-1).correct, false);
  assert.deepEqual(state.actions.map(row => row.id), ['quality-check-service']);
  assert.throws(() => projectQualityLearning([...history, 'quality-check-count']), /nicht verfügbar/);
  const completed = projectQualityLearning([...history, 'quality-check-service']);
  assert.ok(completed.complete);
  assert.deepEqual(completed, projectQualityLearning(JSON.parse(JSON.stringify([...history, 'quality-check-service']))));
});
