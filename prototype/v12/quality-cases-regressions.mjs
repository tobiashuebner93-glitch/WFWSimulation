import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectCases, caseDefinitions } from './cases.mjs';
import { extraCases } from './quality-case-data.mjs';

const options = { quality: true };
const definitions = { ...caseDefinitions, ...extraCases };

function play(id, path, stressed, firstAnswer = true) {
  const events = ['case-start-' + id, ...(stressed ? ['case-profile-stress'] : []), ...path.map(option => 'case-choose-' + option)];
  for (let turn = 0; turn < 12; turn++) {
    const state = projectCases(events, options);
    if (state.outcome) return { state, events };
    const limits = state.views.cases.actions;
    const action = limits[state.blocked && !firstAnswer ? 1 : 0];
    events.push(action.id);
  }
  assert.fail('Fall wurde nicht abgeschlossen: ' + id);
}

const viable = {
  supply: ['express', 'advance'], expansion: ['rent', 'framework'], workshop: ['train', 'targeted'],
  maintenance: ['restore', 'mentor-inspection'], export: ['hedge', 'distribution-partner'],
  retention: ['tandem', 'repair-agreement'],
};

test('sechs Fälle mit eigener Auswirkung, Störprofil und nachvollziehbaren Plan-Ist-Salden', () => {
  assert.equal(Object.keys(definitions).length, 6);
  for (const [id, model] of Object.entries(definitions)) {
    const first = play(id, viable[id], false);
    const alternatives = model.steps.map((choices, index) => choices.find(choice => choice.id !== viable[id][index]).id);
    const second = play(id, alternatives, false);
    const stress = play(id, viable[id], true);
    assert.equal(first.state.outcome.status, 'tragfähig', 'Standardpfad ' + id);
    assert.equal(second.state.outcome.status, 'kritisch', 'Alternativpfad ' + id);
    assert.notDeepEqual(first.state.metrics, second.state.metrics);
    assert.notDeepEqual(first.state.metrics, stress.state.metrics);
    assert.equal(stress.state.shock.after.bank <= stress.state.shock.before.bank, true);
    assert.equal(stress.state.outcome.planActual.length, 4);
    for (const metric of stress.state.outcome.planActual) {
      assert.equal(metric.actual, Math.round((metric.opening + metric.change) * 100) / 100);
      assert.equal(metric.variance, Math.round((metric.actual - metric.plan) * 100) / 100);
      assert.equal(metric.reconciled, true);
      assert.ok(stress.state.views.cases.evidence.some(row => row.id === 'V12-PLAN-IST-' + metric.metric));
    }
    assert.deepEqual(projectCases(JSON.parse(JSON.stringify(stress.events)), options), stress.state);
  }
});

test('zwei Folgeketten lösen bei Kollision zuerst die frühere Folge und dann die Tagesfrage aus', () => {
  for (const [id, chain, subject, metric, delta] of [
    ['supply', 'alternate-route', 'rechnungswesen', 'delivery', 9],
    ['workshop', 'transfer-check', 'marketing-vertrieb', 'skills', 8],
  ]) {
    const { state, events } = play(id, viable[id], true);
    const wrong = play(id, viable[id], true, false).state;
    const answerIndex = events.indexOf('case-answer-followup-' + chain + '-a');
    assert.ok(answerIndex > 0);
    const prefix = events.slice(0, answerIndex);
    const blocked = projectCases(prefix, options);
    assert.equal(blocked.day, 3);
    assert.equal(blocked.pendingFollowup, chain);
    assert.equal(blocked.pendingEvent, subject);
    assert.equal(blocked.status, 'blocked');
    assert.deepEqual(projectCases(JSON.parse(JSON.stringify(prefix)), options), blocked);
    assert.throws(() => projectCases([...prefix, 'case-advance-day'], options), /nicht verfügbar/);
    assert.throws(() => projectCases([...prefix, 'case-answer-' + subject + '-a'], options), /nicht verfügbar/);
    const next = projectCases([...prefix, events[answerIndex]], options);
    assert.equal(next.pendingFollowup, null);
    assert.equal(next.pendingEvent, subject);
    assert.equal(next.metrics[metric] - blocked.metrics[metric], delta);
    assert.throws(() => projectCases([...prefix, events[answerIndex], events[answerIndex]], options), /nicht verfügbar/);
    assert.equal(state.followupAnswers.length, 1);
    assert.equal(wrong.followupAnswers.length, 1);
    assert.equal(wrong.followupAnswers[0].correct, false);
  }
});

test('Störprofil ist pro Fall einmal und nur vor der ersten Entscheidung möglich', () => {
  const start = ['case-start-export'];
  assert.throws(() => projectCases([...start, 'case-profile-stress', 'case-profile-stress'], options), /nicht verfügbar/);
  assert.throws(() => projectCases([...start, 'case-choose-hedge', 'case-profile-stress'], options), /nicht verfügbar/);
  const stress = [...start, 'case-profile-stress'];
  const opened = projectCases([...stress, 'case-choose-open-currency'], options);
  assert.equal(opened.decisions[0].after.margin - opened.decisions[0].before.margin, -34000);
});

test('alle sechs Fälle bieten eine zweite tragfähige Entscheidungskette mit eigenem Beleghintergrund', () => {
  const alternate = {
    supply: ['standard', 'advance', 'staged-release'],
    expansion: ['rent', 'flexible'],
    workshop: ['overtime', 'targeted', 'peer-shift'],
    maintenance: ['restore', 'extra-inspection', 'post-restart-coach'],
    export: ['open-currency', 'distribution-partner'],
    retention: ['tandem', 'replace-batch'],
  };
  for (const [id, route] of Object.entries(alternate)) {
    const standard = play(id, viable[id], false);
    const second = play(id, route, false);
    assert.equal(standard.state.outcome.status, 'tragfähig', 'Standardpfad ' + id);
    assert.equal(second.state.outcome.status, 'tragfähig', 'Alternativpfad ' + id);
    assert.notDeepEqual(standard.state.metrics, second.state.metrics);
    assert.ok(second.state.outcome.planActual.every(row => row.reconciled));
    assert.deepEqual(projectCases(JSON.parse(JSON.stringify(second.events)), options), second.state);
    if (route.length === 3) {
      const prefix = second.events.slice(0, 4);
      assert.throws(() => projectCases([...prefix, prefix.at(-1)], options), /nicht verfügbar/);
    }
  }
});
