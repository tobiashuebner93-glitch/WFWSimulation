import assert from 'node:assert/strict';
import { leadershipLearning, assessLeadershipAnswer } from './leadership-learning.mjs';

assert.equal(new Set(leadershipLearning.map(item => item.id)).size, 12);
assert.deepEqual([...new Set(leadershipLearning.map(item => item.area))].sort(), ['Betriebsorganisation', 'Personalentwicklung', 'Personalführung', 'Planung und Analyse (Querschnitt)']);
for (const level of ['Grundwissen', 'Aufbauwissen', 'Transferwissen']) {
  assert.equal(leadershipLearning.filter(item => item.level === level).length, 4);
}
assert.equal(leadershipLearning.filter(item => item.combinedDecisions).length, 4);
assert.equal(new Set(leadershipLearning.map(item => item.question)).size, 12);
for (const item of leadershipLearning) {
  assert.ok(item.proof.length >= 6);
  assert.match(item.link, /^#(?:cycle|organization)$/);
  const responses = item.answers.map((_, option) => assessLeadershipAnswer(item.id, option));
  assert.equal(responses.filter(result => result.correct).length, 1);
  assert.ok(responses.every(result => result.feedback.length > 25 && result.proof === item.proof));
  assert.throws(() => assessLeadershipAnswer(item.id, 9), /Ungültig/);
}
console.log('V6 M6/O6: zwölf eigene Aufgaben, drei Lernstufen, drei WBQ-Unterbereiche und 36 Feedbackpfade PASS');
