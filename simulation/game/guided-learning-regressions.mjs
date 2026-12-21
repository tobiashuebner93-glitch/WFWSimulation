import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogAreas } from '../learning/catalog.mjs';
import { guidedCases, guidedRecommendation } from './guided-learning.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const history = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
const casesFor = state => guidedCases({ orders: state.operations.orders,
  work: state.operations.work, effects: state.effects, closes: state.closes });

test('O6: vier betriebliche Lernfälle mit 16 Aufgaben und neun Fächern bis Debrief und Replay', async () => {
  const opening = projectRun([garageStart]);
  assert.deepEqual(casesFor(opening), []);
  const base = projectRun(history);
  const cases = casesFor(base);
  const decisions = cases.flatMap(item => item.tasks.map(question => ({ domain: 'guided-learning',
    action: { caseId: item.id, sourceId: item.sourceId, id: question.id, option: question.id === 'F-01' ? 1 : 0 } })));
  assert.equal(cases.length, 4);
  assert.equal(decisions.length, 16);
  assert.deepEqual(new Set(cases.flatMap(item => item.tasks.map(question => question.area))),
    new Set(catalogAreas.map(area => area.id)));
  for (const item of cases) {
    assert.ok(item.decision && item.outcome && item.debrief && item.sourceId);
    assert.ok(item.tasks.every(question => new Set(question.options).size === 3 && question.feedback && question.route));
  }
  assert.throws(() => projectRun([garageStart, decisions[0]]), /nicht verfügbar/);
  const wrong = decisions.find(event => event.action.id === 'F-01');
  assert.equal(guidedRecommendation(cases, []).id, 'V-01');
  const first = projectRun([...history, wrong]);
  assert.equal(first.guidedAnswers[0].correct, false);
  assert.equal(guidedRecommendation(cases, first.guidedAnswers).id, 'F-04');
  const context = [...history, ...decisions];
  const answered = projectRun(context);
  const { guidedAnswers, ...unchanged } = answered;
  assert.deepEqual(unchanged, base);
  assert.equal(guidedAnswers.filter(row => row.correct).length, 15);
  assert.equal(guidedRecommendation(cases, guidedAnswers), null);
  assert.throws(() => projectRun([...history, { ...wrong, action: { ...wrong.action, sourceId: 'AF-XXX' } }]), /nicht verfügbar/);
  assert.throws(() => projectRun([...context, wrong]), /bereits beantwortet/);
  assert.deepEqual((await importRun(await exportRun(context))).projection, answered);
});
