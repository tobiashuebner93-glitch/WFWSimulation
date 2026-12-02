import test from 'node:test';
import assert from 'node:assert/strict';
import { learningTasks } from './learning.mjs';
import { qualityLearningTasks, qualityLearningProofs, projectQualityLearning } from './quality-learning.mjs';

test('V11 O7 · 28 Aufgaben, sieben Felder mit je vier Fragen und neutrale Sachverhalte', () => {
  const tasks = [...learningTasks, ...qualityLearningTasks];
  assert.equal(tasks.length, 28);
  assert.equal(new Set(tasks.map(task => task.id)).size, 28);
  assert.equal(new Set(tasks.map(task => task.question)).size, 28);
  const fields = new Set(tasks.map(task => task.area));
  assert.equal(fields.size, 7);
  for (const field of fields) assert.equal(tasks.filter(task => task.area === field).length, 4, field);
  assert.ok(tasks.filter(task => task.level === 'Transferwissen').length >= 14);
  for (const task of qualityLearningTasks) {
    assert.ok(task.context.length > 50);
    assert.equal(task.proof, qualityLearningProofs[task.evidenceId].proof);
    assert.ok(task.answers[task.correct]?.feedback);
    assert.equal(new Set(task.answers.map(answer => answer.feedback)).size, 3);
  }
  assert.match(qualityLearningTasks.find(task => task.id === 'V11-QP1').context, /zwölf Wochen/);
});

const paths = [
  ['q-coach-pilot', 'q-retain-supervision', 'q-release-early', 'PEQ-KETTE-TRAINING'],
  ['q-order-pilot', 'q-present-pilot', 'q-ignore-cost', 'PEQ-KETTE-REVIEW'],
];

test('V11 O7 · beide neuen Zweige schließen in drei Entscheidungen und sind deterministisch', () => {
  for (const [branch, finish] of paths) {
    const events = ['start-quality', 'q-identify-limits', branch, finish];
    const result = projectQualityLearning(events);
    assert.ok(result.complete);
    assert.equal(result.evidence.length, 3);
    assert.ok(result.evidence.every(row => row.correct && qualityLearningProofs[row.evidenceId].proof === row.proof));
    assert.deepEqual(projectQualityLearning(JSON.parse(JSON.stringify(events))), result);
    assert.throws(() => projectQualityLearning([...events, finish]), /nicht verfügbar/);
  }
});

test('V11 O7 · Fehlerbelege bleiben erreichbar und lassen Korrektur offen', () => {
  for (const [branch, finish, wrong, evidenceId] of paths) {
    const events = ['start-quality', 'q-identify-limits', branch, wrong];
    const result = projectQualityLearning(events);
    assert.equal(result.evidence.at(-1).correct, false);
    assert.equal(result.evidence.at(-1).evidenceId, evidenceId);
    assert.equal(result.evidence.at(-1).proof, qualityLearningProofs[evidenceId].proof);
    assert.throws(() => projectQualityLearning([...events, wrong]), /nicht verfügbar/);
    assert.ok(projectQualityLearning([...events, finish]).complete);
  }
});
