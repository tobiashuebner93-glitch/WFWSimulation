import test from 'node:test';
import assert from 'node:assert/strict';
import { learningProofs, learningTasks } from './learning.mjs';
import { qualityLearningProofs, qualityLearningTasks, projectQualityLearning } from './quality-learning.mjs';

test('V10 O7 · zwanzig eigene Aufgaben, vier je Prüfungsfeld und konkrete Belege', () => {
  const tasks = [...learningTasks, ...qualityLearningTasks];
  const proofs = { ...learningProofs, ...qualityLearningProofs };
  assert.equal(tasks.length, 20);
  assert.equal(new Set(tasks.map(task => task.id)).size, 20);
  assert.equal(new Set(tasks.map(task => task.question)).size, 20);
  assert.equal(Object.keys(proofs).length, 20);
  const fields = new Set(tasks.map(task => task.area));
  assert.equal(fields.size, 5);
  for (const field of fields) assert.equal(tasks.filter(task => task.area === field).length, 4);
  assert.ok(tasks.filter(task => task.level === 'Transferwissen').length >= 8);
  for (const task of qualityLearningTasks) {
    assert.equal(task.proof, proofs[task.evidenceId].proof);
    assert.ok(task.proof.startsWith('q-'));
    assert.equal(task.answers.length, 3);
    assert.ok(task.answers[task.correct]?.feedback);
  }
  assert.ok(Math.ceil((54 + 20) / .9 * 100) === 8223);
});

const paths = [['q-euro', 'q-correct-claim'], ['q-short', 'q-track-margin']];

test('V10 O7 · beide Auslandszweige sind nach drei Entscheidungen vollständig belegt', () => {
  for (const branch of paths) {
    const events = ['start-quality', 'q-confirm-spec', ...branch];
    const result = projectQualityLearning(events);
    assert.ok(result.complete);
    assert.equal(result.evidence.length, 3);
    assert.ok(result.evidence.every(row => row.correct && qualityLearningProofs[row.evidenceId].proof === row.proof));
    assert.deepEqual(projectQualityLearning(JSON.parse(JSON.stringify(events))), result);
    assert.throws(() => projectQualityLearning([...events, branch[1]]), /nicht verfügbar/);
  }
});

test('V10 O7 · falsche Entscheidungen in beiden Zweigen liefern passenden Beleg und sind korrigierbar', () => {
  for (const [index, [branch, finish]] of paths.entries()) {
    const wrong = index ? 'q-reset-price' : 'q-leave';
    const events = ['start-quality', 'q-confirm-spec', branch, wrong];
    const state = projectQualityLearning(events);
    const feedback = state.evidence.at(-1);
    assert.equal(feedback.correct, false);
    assert.equal(feedback.evidenceId, index ? 'V10Q-WAEHRUNG' : 'V10Q-VERFUEGBAR');
    assert.equal(feedback.proof, qualityLearningProofs[feedback.evidenceId].proof);
    assert.throws(() => projectQualityLearning([...events, wrong]), /nicht verfügbar/);
    assert.ok(projectQualityLearning([...events, finish]).complete);
  }
});
