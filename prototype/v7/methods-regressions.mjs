import assert from 'node:assert/strict';
import test from 'node:test';
import { learningTasks, projectKnowledge, projectMethods } from './methods.mjs';

test('M3 · two instructions require both drafting and role-specific release', () => {
  const beginning = projectKnowledge([]);
  assert.equal(beginning.releasedInstructions, false);
  assert.throws(() => projectKnowledge(['release-setup']), /nicht zulässig/);
  const draft = projectKnowledge(['draft-setup', 'draft-inspection']);
  assert.deepEqual(draft.documents.map(document => document.status), ['Entwurf', 'Entwurf']);
  assert.notEqual(draft.documents[0].owner, draft.documents[0].approver);
  assert.throws(() => projectKnowledge(['draft-setup', 'release-setup', 'apply-instructions']), /nicht zulässig/);

  const log = ['draft-setup', 'draft-inspection', 'release-setup', 'release-inspection'];
  const released = projectKnowledge(log);
  assert.equal(released.releasedInstructions, true);
  assert.deepEqual(released.releaseRefs, ['AA-710@2', 'AA-711@1']);
  assert.deepEqual(released.documents.map(document => document.status), ['Freigegeben', 'Freigegeben']);
  assert.throws(() => projectKnowledge([...log, 'release-setup']), /nicht zulässig/);
});

test('M3 · obsolete and missing instructions stay blocked and a documented lesson transfers', () => {
  const log = ['check-outdated', 'check-missing', 'draft-setup', 'release-setup', 'draft-inspection', 'release-inspection'];
  assert.equal(projectKnowledge(log).learned, false);
  assert.throws(() => projectKnowledge([...log, 'reuse-lesson']), /nicht zulässig/);
  log.push('apply-instructions', 'record-lesson', 'reuse-lesson');
  const used = projectKnowledge(log);
  assert.deepEqual(used.evidence.map(item => item.id).filter(id => id.startsWith('SP-')), ['SP-710', 'SP-711']);
  assert.match(used.evidence.find(item => item.id === 'SP-710').detail, /gesperrt/);
  assert.match(used.evidence.find(item => item.id === 'AU-710-DOK').detail, /AA-710@2 und AA-711@1/);
  assert.match(used.evidence.find(item => item.id === 'AU-711-WL').detail, /WL-710/);
  assert.equal(used.learned, true);
  assert.equal(used.learnedRef, 'WL-710');
  assert.deepEqual(projectKnowledge(JSON.parse(JSON.stringify(log))), used);
});

test('M4 · prioritization and three alternatives precede a weighted decision', () => {
  const log = ['prioritize-deadline', 'collect-checklist', 'collect-buffer', 'collect-batch'];
  assert.equal(projectMethods(log).selectedMeasure, null);
  assert.throws(() => projectMethods(['collect-checklist']), /nicht zulässig/);
  assert.throws(() => projectMethods([...log.slice(0, -1), 'weigh-proof']), /nicht zulässig/);
  assert.throws(() => projectMethods([...log, 'choose-checklist']), /nicht zulässig/);
  const quality = projectMethods([...log, 'weigh-proof', 'choose-checklist']);
  const delivery = projectMethods([...log, 'weigh-delivery', 'choose-buffer']);
  assert.deepEqual(quality.criteria, ['Terminwirkung', 'Qualitätswirkung', 'Umsetzungsaufwand']);
  assert.deepEqual(quality.weights, [25, 60, 15]);
  assert.deepEqual(quality.alternatives.map(row => row.score), [4.35, 2.9, 3.55]);
  assert.deepEqual(delivery.alternatives.map(row => row.score), [3.65, 3.95, 3.9]);
  assert.equal(quality.selectedMeasure, 'checklist');
  assert.equal(delivery.selectedMeasure, 'buffer');
  assert.equal(quality.measureRef, 'ME-710');
  assert.match(quality.evidence.at(-1).detail, /4,35/);
  assert.throws(() => projectMethods([...log, 'weigh-proof', 'choose-buffer', 'choose-checklist']), /nicht zulässig/);
});

test('M8 · eight original questions cover four areas, distinct levels and operational evidence', () => {
  assert.equal(learningTasks.length, 8);
  assert.equal(new Set(learningTasks.map(item => item.id)).size, learningTasks.length);
  assert.deepEqual([...new Set(learningTasks.map(item => item.level))].sort(),
    ['Aufbauwissen', 'Grundwissen', 'Transferwissen']);
  const areas = new Set(learningTasks.map(item => item.area));
  assert.equal(areas.size, 4);
  for (const area of areas) assert.equal(learningTasks.filter(item => item.area === area).length, 2);
  assert.ok(learningTasks.filter(item => item.level === 'Transferwissen').length >= 2);
  for (const item of learningTasks) {
    assert.match(item.proof, /^[A-Z0-9-]+$/);
    assert.ok(['operations', 'knowledge', 'methods'].includes(item.domain));
    assert.equal(item.answers.length, 3);
    assert.ok(Number.isInteger(item.correct) && item.correct >= 0 && item.correct < item.answers.length);
    assert.ok(item.answers.every(answer => answer.label.length > 10 && answer.feedback.length > 20));
    assert.equal(new Set(item.answers.map(answer => answer.feedback)).size, item.answers.length);
  }
});
