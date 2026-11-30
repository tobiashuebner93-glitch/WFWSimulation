import { getAccountingLearningCase, gradeAccountingLearning } from './v4-accounting-learning.js';

const { paid, unpaid, upcomingPayments, journal, questions } = getAccountingLearningCase();
const form = document.getElementById('accountingLearningForm');
const fields = document.getElementById('accountingLearningFields');
const result = document.getElementById('accountingLearningResult');
const answers = new Map();

function addText(parent, tag, value) {
  const item = document.createElement(tag);
  item.textContent = value;
  parent.append(item);
  return item;
}

const formatMoney = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const money = cents => formatMoney.format(cents / 100);
const signedMoney = cents => cents > 0 ? `+${money(cents)}` : money(cents);

function facts(parent, entries) {
  const list = addText(parent, 'dl', '');
  list.className = 'facts';
  for (const [label, value] of entries) {
    addText(list, 'dt', label);
    addText(list, 'dd', value);
  }
}

const journalEvidence = document.getElementById('learningFixedJournal');
for (const entry of journal) {
  addText(journalEvidence, 'p', `${entry.id} · ${entry.date} · ${entry.description}`);
  facts(journalEvidence, entry.lines.map(([account, cents]) =>
    [account, `${cents >= 0 ? 'Soll' : 'Haben'} ${money(Math.abs(cents))}`]));
}

const comparison = document.getElementById('learningFixedComparison');
for (const [label, close] of [['Pünktlich bezahlt', paid], ['Forderung zum Stichtag offen', unpaid]]) {
  addText(comparison, 'p', label);
  facts(comparison, [
    ['Stichtag', close.date],
    ['Bank', money(close.bank)],
    ['Forderungen', money(close.receivable)],
    ['Ergebnis', money(close.result)],
  ]);
}
facts(comparison, [
  ['Bankdifferenz (bezahlt − offen)', signedMoney(paid.bank - unpaid.bank)],
  ['Forderungsdifferenz (bezahlt − offen)', signedMoney(paid.receivable - unpaid.receivable)],
  ['Ergebnisdifferenz (bezahlt − offen)', signedMoney(paid.result - unpaid.result)],
]);

facts(document.getElementById('learningFixedLiquidity'), [
  ['Verfügbare Bankmittel bei offener Forderung', money(unpaid.bank)],
  ['Fällige Auszahlungen laut Aufgabenannahme', money(upcomingPayments)],
  ['Verfügbare Mittel minus Auszahlungen', signedMoney(unpaid.bank - upcomingPayments)],
]);

for (const question of questions) {
  const group = document.createElement('fieldset');
  addText(group, 'legend', question.level);
  const label = addText(group, 'label', question.prompt);
  const select = document.createElement('select');
  select.id = `accountingLearning-${question.id}`;
  select.required = true;
  label.htmlFor = select.id;
  select.add(new Option('Antwort auswählen', ''));
  for (const choice of question.choices) select.add(new Option(choice.text, choice.id));
  group.append(select);
  addText(group, 'a', question.sourceLabel).href = question.source;
  fields.append(group);
  answers.set(question.id, select);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const values = Object.fromEntries([...answers].map(([id, select]) => [id, select.value]));
  const grades = gradeAccountingLearning(questions, values);
  result.replaceChildren();
  addText(result, 'p', `${grades.filter(grade => grade.correct).length} von ${grades.length} richtig.`);
  const details = document.createElement('ul');
  result.append(details);
  for (const grade of grades) {
    const row = addText(details, 'li', `${grade.level} – ${grade.correct ? 'richtig' : 'erneut prüfen'}. ${grade.feedback} `);
    addText(row, 'a', grade.sourceLabel).href = grade.source;
  }
});
