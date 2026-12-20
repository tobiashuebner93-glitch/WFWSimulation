import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getAccountingLearningCase, gradeAccountingLearning } from './v4-accounting-learning.js';

const lesson = getAccountingLearningCase();
const snapshot = structuredClone(lesson);
const { paid, unpaid, upcomingPayments, questions } = lesson;
assert.deepEqual(questions.map(row => row.level), ['Grundwissen', 'Aufbauwissen', 'Transferwissen']);
assert.equal(paid.bank - unpaid.bank, 11900);
assert.equal(paid.receivable - unpaid.receivable, -11900);
assert.equal(paid.result, unpaid.result);
assert.equal(upcomingPayments - unpaid.bank, 6000);
assert.deepEqual(lesson.journal.map(({ id, lines }) => [id, lines]), [
  ['AR-01', [['Forderungen', 11900], ['Umsatz', -10000], ['SimTAX', -1900]]],
  ['ZE-01', [['Bank', 11900], ['Forderungen', -11900]]],
]);
assert.deepEqual(questions.map(row => row.source), ['#learningFixedJournal', '#learningFixedComparison', '#learningFixedLiquidity']);
assert.deepEqual(lesson, getAccountingLearningCase());

const good = { invoice: 'cash-for-receivable', comparison: 'cash', decision: 'reserve' };
assert.ok(gradeAccountingLearning(questions, good).every(row => row.correct));
for (const [index, question] of questions.entries()) {
  assert.equal(question.choices.filter(choice => choice.correct).length, 1);
  for (const choice of question.choices) {
    const actual = gradeAccountingLearning(questions, { ...good, [question.id]: choice.id })[index];
    assert.equal(actual.correct, choice.correct === true);
    assert.equal(actual.feedback, choice.feedback);
  }
}
assert.ok(gradeAccountingLearning(questions, {}).every(row => !row.correct));
assert.deepEqual(lesson, snapshot);
const html = await readFile(new URL('./accounting-case.html', import.meta.url), 'utf8');
for (const { source } of questions) assert.ok(html.includes(`id="${source.slice(1)}"`));
assert.match(html, /id="accountingLearningForm"/);
assert.match(html, /v4-accounting-learning-ui\.js/);
console.log('V4 O9: three levels, source-derived balances, distractor feedback and state isolation PASS');
