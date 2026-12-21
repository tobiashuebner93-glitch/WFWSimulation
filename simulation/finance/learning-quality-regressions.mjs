import assert from 'node:assert/strict';
import test from 'node:test';
import { learningTasks } from './learning.mjs';
import { qualityLearningTasks, projectQualityLearning } from './learning-quality.mjs';

const fields = ['investment', 'finance', 'funding', 'bab', 'control'];

test('O7 · twenty distinct questions with four per area and at least eight transfer questions', () => {
  const all = [...learningTasks, ...qualityLearningTasks];
  assert.equal(all.length, 20);
  assert.equal(new Set(all.map(({ id }) => id)).size, 20);
  assert.equal(new Set(all.map(({ question }) => question)).size, 20);
  assert.equal(new Set(all.map(({ area }) => area)).size, 5);
  assert.ok(all.filter(item => item.level === 'Transferwissen').length >= 8);
  for (const field of fields) {
    const area = learningTasks.find(item => item.proof === field).area;
    assert.equal(all.filter(item => item.area === area).length, 4);
    assert.ok(qualityLearningTasks.filter(item => item.area === area).every(item => item.proof === 'quality-' + field));
  }
  for (const { answers, correct, example } of qualityLearningTasks) {
    assert.equal(answers.length, 3);
    assert.ok(answers[correct]);
    assert.ok(example);
    assert.ok(answers.every(({ label, feedback }) => label.length > 10 && feedback.length > 30));
    assert.equal(new Set(answers.map(answer => answer.feedback)).size, 3);
  }
});

test('O7 · four branching routes each complete three cross-functional decisions with linked evidence', () => {
  const investmentBranches = [
    ['opt-compact', 'opt-control-compact'],
    ['opt-delay', 'opt-control-delay'],
  ];
  const fundingBranches = [
    ['gap-bridge', 'gap-bridge-control'],
    ['gap-schedule', 'gap-schedule-control'],
  ];
  for (const investment of investmentBranches) {
    for (const finance of fundingBranches) {
      const path = ['open-options', 'opt-compare', ...investment, 'open-shortfall', 'gap-date', ...finance];
      const result = projectQualityLearning(path);
      assert.deepEqual(result.completed, ['options', 'shortfall']);
      assert.deepEqual(result.actions, []);
      assert.equal(result.evidence.length, 6);
      assert.ok(result.evidence.every(item => item.correct && fields.some(field => item.proof === 'quality-' + field)));
      assert.ok(result.evidence.every(item => item.example && item.detail.length > 30));
      assert.deepEqual(projectQualityLearning(JSON.parse(JSON.stringify(path))), result);
    }
  }
});

test('O7 · wrong actions require a correction and open their exact evidence route', () => {
  const failed = ['open-options', 'opt-price'];
  const result = projectQualityLearning(failed);
  assert.deepEqual(result.actions.map(action => action.id), ['opt-compare']);
  assert.deepEqual(result.evidence.map(item => [item.correct, item.proof, item.example]), [
    [false, 'quality-investment', 'duration'],
  ]);
  assert.throws(() => projectQualityLearning([...failed, 'opt-price']), /nicht verfügbar/);
  assert.throws(() => projectQualityLearning([...failed, 'opt-compact']), /nicht verfügbar/);
  assert.throws(() => projectQualityLearning(['open-constructor']), /nicht verfügbar/);
  assert.throws(() => projectQualityLearning(['open-options', 'opt-compare', 'opt-delay', 'opt-control-compact']), /nicht verfügbar/);
  assert.throws(() => projectQualityLearning(['open-options', 'opt-compare', 'opt-delay', 'opt-control-delay', 'open-options']), /nicht verfügbar/);
});
