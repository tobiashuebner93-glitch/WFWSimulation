import test from 'node:test';
import assert from 'node:assert/strict';
import { projectCases, caseDefinitions, caseSubjectIds, defaultLearningEvents } from './cases.mjs';

export const casePaths = {
  supply: [['express', 'advance'], ['standard', 'invoice']],
  expansion: [['rent', 'framework'], ['buy', 'flexible']],
  workshop: [['train', 'targeted'], ['overtime', 'broad']],
};
function end(id, path, right = true) {
  return ['case-start-' + id, ...path.map(option => 'case-choose-' + option),
    ...caseDefinitions[id].subjects.flatMap(subject => [
      'case-advance-day', 'case-answer-' + subject + '-' + (right ? defaultLearningEvents[subject].correct : 'b'),
    ]), 'case-advance-day'];
}

test('three original cases differ economically and together cover nine subjects', () => {
  const covered = new Set();
  for (const [id, [strong, weak]] of Object.entries(casePaths)) {
    const better = projectCases(end(id, strong));
    const worse = projectCases(end(id, weak, false));
    assert.deepEqual(better.answered.map(row => row.subject), caseDefinitions[id].subjects);
    better.answered.forEach(row => covered.add(row.subject));
    assert.equal(better.outcome.status, 'tragfähig', id);
    assert.equal(worse.outcome.status, 'kritisch', id);
    assert.equal(better.day, 5);
    assert.equal(better.decisions.length, 2);
    assert.equal(better.views.cases.actions.length, 0);
    for (const { before, after } of better.decisions) {
      assert.ok(Object.keys(before).filter(key => before[key] !== after[key]).length >= 2);
    }
    assert.ok(better.views.cases.evidence.length >= 8);
  }
  assert.deepEqual([...covered].sort(), [...caseSubjectIds].sort());
});

test('pending learning event survives replay and forbids next day until one answer', () => {
  for (const [id, [strong]] of Object.entries(casePaths)) {
    const path = end(id, strong);
    for (const i of [3, 5, 7]) {
      const prefix = path.slice(0, i + 1);
      const pending = projectCases(prefix);
      const questionId = caseDefinitions[id].subjects[(i - 3) / 2];
      assert.equal(pending.pendingEvent, questionId);
      assert.equal(pending.status, 'blocked');
      assert.deepEqual(projectCases(JSON.parse(JSON.stringify(prefix))), pending);
      assert.throws(() => projectCases([...prefix, 'case-advance-day']), RangeError);
      for (const [choice, delta] of [['a', 2], ['b', -1]]) {
        const answer = 'case-answer-' + questionId + '-' + choice;
        const resolved = projectCases([...prefix, answer]);
        assert.equal(resolved.day, pending.day);
        assert.equal(resolved.blocked, false);
        assert.equal(resolved.metrics.reputation - pending.metrics.reputation, delta);
        assert.equal(resolved.answered.length, pending.answered.length + 1);
        assert.throws(() => projectCases([...prefix, answer, answer]), RangeError);
      }
    }
  }
});

test('external question mapping changes available choices and correct answers', () => {
  const learningEvents = { ...defaultLearningEvents,
    logistik: { prompt: 'Wann kommt das Material an?', options: { today: 'Heute', tomorrow: 'Morgen', friday: 'Freitag' },
      correct: 'friday', solution: 'Die Bestätigung nennt Freitag.' },
  };
  const path = ['case-start-supply', 'case-choose-express', 'case-choose-advance', 'case-advance-day'];
  assert.equal(projectCases(path, { learningEvents }).views.cases.actions.length, 3);
  assert.throws(() => projectCases([...path, 'case-answer-logistik-a'], { learningEvents }), RangeError);
  const state = projectCases([...path, 'case-answer-logistik-friday'], { learningEvents });
  assert.equal(state.answered[0].correct, true);
});

test('out-of-order and foreign actions are rejected deterministically', () => {
  for (const path of [
    ['case-advance-day'], ['case-start-supply', 'case-start-expansion'],
    ['case-start-supply', 'case-choose-advance'], ['case-start-supply', 'case-choose-express', 'case-advance-day'],
    ['case-start-workshop', 'case-answer-logistik-a'],
    [...end('workshop', casePaths.workshop[0]), 'case-advance-day'],
  ]) assert.throws(() => projectCases(path), RangeError);
});
