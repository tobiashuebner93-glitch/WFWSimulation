import test from 'node:test';
import assert from 'node:assert/strict';
import { projectQualityTeam } from './quality-team.mjs';

const topics = ['inspection', 'ownership', 'delivery'];
const cases = ['deadline', 'responsibility', 'roster'];
const people = ['aylin', 'noah', 'nina', 'oskar'];
const plans = people.flatMap(person => ['technical', 'social'].map(type => 'plan-' + person + '-' + type));
const verify = people.map(person => 'verify-' + person);
const reviews = topics.map(topic => 'review-' + topic);

export const qualityFullPath = [
  'handover-assembly-structured', 'handover-quality-structured', 'handover-service-structured',
  'talk-inspection-feedback', 'talk-ownership-instruction', 'talk-delivery-feedback',
  'conflict-deadline-mediation', 'conflict-responsibility-interest', 'conflict-roster-interest',
  'agenda-a', 'project-a-brief', 'agenda-b', 'project-b-brief', ...plans, 'advance-week',
  ...reviews, ...cases.map(id => 'resolve-' + id), 'revise-a', 'revise-b', 'advance-week',
  'apply-fallback', ...reviews, ...verify, 'advance-week', 'advance-week', 'advance-week', 'advance-week',
];

test('six weeks reconcile three teams and actual fallback capacity', () => {
  const close = Array(6).fill('advance-week');
  const base = projectQualityTeam(close);
  const standard = projectQualityTeam(['handover-assembly-structured', ...close]);
  const improved = projectQualityTeam([
    'handover-assembly-structured', ...close.slice(0, 2), 'apply-fallback', ...close.slice(2),
  ]);
  assert.equal(base.weeks.length, 6);
  assert.equal(improved.weeks[0].netMinutes - base.weeks[0].netMinutes, 14);
  assert.equal(base.weeks[0].defects - improved.weeks[0].defects, 2);
  assert.equal(improved.weeks[2].netMinutes - standard.weeks[2].netMinutes, 321);
  assert.equal(standard.weeks[2].defects - improved.weeks[2].defects, 3);
  assert.equal(improved.weeks[2].recoveredMinutes, 320);
  for (const week of improved.weeks) {
    assert.equal(week.teams.length, 3);
    assert.equal(week.netMinutes, week.nominalMinutes + week.recoveredMinutes - week.absenceMinutes -
      week.handoverMinutes - week.reworkMinutes - week.addedMinutes);
  }
  assert.throws(() => projectQualityTeam([...close, 'advance-week']));
  assert.throws(() => projectQualityTeam(['advance-week', 'apply-fallback']));
});

test('each of three conversations has two separately timed measures and different alternatives', () => {
  for (const topic of topics) {
    const run = kind => projectQualityTeam([
      'talk-' + topic + '-' + kind, 'advance-week', 'review-' + topic, 'advance-week', 'review-' + topic,
    ]).talks[topic].reviews;
    const feedback = run('feedback');
    const instruction = run('instruction');
    assert.deepEqual(feedback.map(row => row.week), [2, 3]);
    assert.ok(feedback[0].observed > instruction[0].observed);
    assert.equal(feedback[1].observed, feedback[1].expected);
    assert.throws(() => projectQualityTeam(['talk-' + topic + '-feedback', 'review-' + topic]));
    assert.throws(() => projectQualityTeam([
      'talk-' + topic + '-feedback', 'advance-week', 'review-' + topic, 'review-' + topic,
    ]));
  }
});

test('conflicts recur before follow-up and mitigation choices change measured consequences', () => {
  for (const id of cases) {
    const run = method => projectQualityTeam([
      'conflict-' + id + '-' + method, 'advance-week', 'resolve-' + id, 'advance-week',
    ]).conflicts[id];
    assert.equal(run('mediation').closes, 2);
    assert.equal(run('mediation').orders, 2);
    assert.equal(run('interest').orders, id === 'roster' ? 3 : 1);
    assert.throws(() => projectQualityTeam(['conflict-' + id + '-interest', 'resolve-' + id]));
  }
});

test('development consumes working time and money and is verified in later work samples', () => {
  const path = [...plans, 'advance-week', 'advance-week', ...verify, 'advance-week'];
  const state = projectQualityTeam(path);
  const training = projectQualityTeam(path, { trainingMinutes: 45 });
  assert.equal(state.weeks[0].recordedCostsCents, 52000);
  assert.equal(state.weeks[0].developmentMinutes, 720);
  assert.equal(state.weeks[2].developmentMinutes, 160);
  assert.equal(state.metrics.verifiedPrograms, 8);
  assert.deepEqual(state.weeks, training.weeks);
  assert.equal(training.metrics.reportedMinutes - state.metrics.reportedMinutes, 45);
  for (const item of Object.values(state.development)) {
    assert.equal(item.verified.week, 3);
    assert.equal(item.verified.expected - item.verified.observed, item.type === 'social' ? 1 : 0);
  }
  assert.throws(() => projectQualityTeam(['plan-aylin-social', 'advance-week', 'verify-aylin']));
  assert.throws(() => projectQualityTeam([...path, 'verify-aylin']));
});

test('project formats match different audiences and correction has its own measured result', () => {
  const initial = ['agenda-a', 'project-a-brief', 'agenda-b', 'project-b-brief'];
  assert.throws(() => projectQualityTeam([...initial, 'revise-b']));
  const { projects } = projectQualityTeam([...initial, 'advance-week', 'revise-a', 'revise-b']);
  assert.deepEqual([projects.a.firstCount, projects.a.after], [3, 4]);
  assert.deepEqual([projects.b.firstCount, projects.b.after], [0, 4]);
  const alternative = projectQualityTeam(['agenda-a', 'project-a-demo', 'agenda-b', 'project-b-demo']);
  assert.deepEqual([alternative.projects.a.firstCount, alternative.projects.b.firstCount], [0, 4]);
});

test('full six-week event stream replays exactly across all five views', () => {
  const state = projectQualityTeam(qualityFullPath);
  assert.deepEqual(state, projectQualityTeam(JSON.parse(JSON.stringify(qualityFullPath))));
  assert.equal(state.weeks.length, 6);
  const evidence = Object.values(state.views).flatMap(view => view.evidence.map(row => row.id));
  assert.equal(evidence.length, new Set(evidence).size);
  for (const id of ['V11Q-COOP', 'V11Q-TALK', 'V11Q-CONFLICT', 'V11Q-DEV', 'V11Q-PROJ']) {
    assert.ok(evidence.includes(id), id);
  }
});
