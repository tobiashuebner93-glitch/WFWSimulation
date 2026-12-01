import assert from 'node:assert/strict';
import test from 'node:test';
import { learningTasks, projectKnowledge, projectMethods } from './methods.mjs';
import { projectKnowledgeQuality, projectMethodsQuality, projectLearningChains, qualityLearningTasks } from './methods-quality.mjs';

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

test('O3 · both IT variants preserve rights, versions and recovery and compare measurable effort', () => {
  const steps = ['access', 'version', 'search', 'resume', 'complete'];
  const events = ['try-files', ...steps, 'try-managed', ...steps];
  assert.throws(() => projectKnowledgeQuality(['try-managed', 'search']), /nicht zulässig/);
  const completed = projectKnowledgeQuality(events);
  assert.deepEqual(completed.results, [
    { variant: 'files', searchMinutes: 6, errors: 2, totalMinutes: 25 },
    { variant: 'managed', searchMinutes: 2, errors: 0, totalMinutes: 9 },
  ]);
  assert.equal(completed.summary.filter(line => /@\d/.test(line)).length, 5);
  assert.match(completed.summary[1], /Arbeitsvorbereitung.*Qualitätssicherung.*Werkstattleitung/);
  for (const variant of ['FILES', 'MANAGED']) {
    assert.match(completed.evidence.find(row => row.id === 'IT-' + variant + '-ACCESS').detail, /gesperrt/);
    assert.match(completed.evidence.find(row => row.id === 'IT-' + variant + '-VERSION').detail, /AA-710@1 wird gesperrt/);
    assert.match(completed.evidence.find(row => row.id === 'IT-' + variant + '-SEARCH').detail, /AA-710@2 und AA-711@1/);
    assert.match(completed.evidence.find(row => row.id === 'IT-' + variant + '-RESUME').detail, /bestätigte Erststückprüfung/);
    assert.match(completed.evidence.find(row => row.id === 'IT-' + variant + '-COMPLETE').detail, /nicht erneut/);
  }
  assert.deepEqual(projectKnowledgeQuality(JSON.parse(JSON.stringify(events))), completed);
  assert.throws(() => projectKnowledgeQuality([...events, 'try-files']), /nicht zulässig/);
});

test('O4 · competing priorities change rank and produce measurable control comparisons in both cases', () => {
  const events = ['open-rush', 'weight-delivery', 'compare-quality', 'choose-buffer', 'test-control', 'justify-retain',
    'open-defects', 'weight-quality', 'compare-delivery', 'choose-checklist', 'test-control', 'justify-reconsider'];
  const result = projectMethodsQuality(events);
  assert.deepEqual(result.results.map(row => [row.caseId, row.selection, row.deltas]), [
    ['rush', 'buffer', [18, 0, 55]],
    ['defects', 'checklist', [-2, -4, 19]],
  ]);
  assert.equal(result.evidence.filter(row => row.id.endsWith('-RANG') && row.detail.includes('Rangwechsel')).length, 2);
  assert.equal(result.evidence.filter(row => row.id.endsWith('-IST') && row.detail.includes('Gleicher Auftragsmix')).length, 2);
  assert.deepEqual(projectMethodsQuality(JSON.parse(JSON.stringify(events))), result);
  assert.throws(() => projectMethodsQuality([...events.slice(0, 4), 'justify-retain']), /nicht zulässig/);
});

test('O8 · 16 original tasks, six or more transfer items and two playable three-step chains', () => {
  const all = [...learningTasks, ...qualityLearningTasks];
  assert.equal(all.length, 16);
  assert.equal(new Set(all.map(item => item.id)).size, 16);
  assert.equal(new Set(all.map(item => item.question)).size, 16);
  assert.equal(new Set(all.map(item => item.area)).size, 4);
  for (const area of new Set(all.map(item => item.area))) assert.equal(all.filter(item => item.area === area).length, 4);
  assert.ok(all.filter(item => item.level === 'Transferwissen').length >= 6);
  assert.ok(all.every(item => item.answers.length === 3 && item.answers[item.correct] && item.proof &&
    item.answers.every(row => row.label.length > 10 && row.feedback.length > 20)));
  const events = ['open-surge', 'reject-1', 'apply-1', 'apply-2', 'apply-3', 'open-drift', 'apply-1', 'reject-2', 'apply-2', 'apply-3'];
  const completed = projectLearningChains(events);
  assert.deepEqual(completed.completed, ['surge', 'drift']);
  assert.equal(completed.evidence.filter(row => !row.id.endsWith('-SPERRE')).length, 6);
  assert.equal(completed.evidence.filter(row => row.id.endsWith('-SPERRE')).length, 2);
  assert.match(completed.evidence.find(row => row.id === 'LK-SURGE-2').detail, /25 Minuten/);
  assert.match(completed.evidence.find(row => row.id === 'LK-DRIFT-3').detail, /Folgeauftrag übernimmt/);
  assert.throws(() => projectLearningChains(['open-surge', 'reject-1', 'apply-2']), /nicht zulässig/);
  assert.deepEqual(projectLearningChains(JSON.parse(JSON.stringify(events))), completed);
});
