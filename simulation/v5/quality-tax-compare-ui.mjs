import { compareTaxCases, comparisonCases } from './quality-tax-compare.mjs';

const byId = id => document.getElementById(id);
const selector = byId('compareCase');
const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = amount => money.format(amount / 100);
const titles = ['Monat', 'USt-Bemessung Ausgang', 'USt-Zahllast', 'Übungsergebnis', 'Cash aus Geschäften', 'USt-Zahlung', 'Bank am Monatsende'];
const periodName = { '2027-01': 'Januar', '2027-02': 'Februar', '2027-03': 'März' };

function add(parent, tag, label) {
  const item = document.createElement(tag);
  if (label) item.textContent = label;
  parent.append(item);
  return item;
}

for (const [id, row] of Object.entries(comparisonCases)) selector.add(new Option(row.title, id));

function showResults(caseId) {
  const root = byId('compareResults');
  root.replaceChildren();
  for (const [index, side] of compareTaxCases(caseId).entries()) {
    const card = add(root, 'section');
    card.className = 'card panel';
    add(card, 'h2', comparisonCases[caseId].variants[index]);
    const wrap = add(card, 'div');
    wrap.className = 'compare-table-scroll';
    const table = add(wrap, 'table');
    table.className = 'compare-table';
    add(table, 'caption', 'Monatsvergleich in Euro');
    const headers = add(add(table, 'thead'), 'tr');
    for (const label of titles) add(headers, 'th', label).scope = 'col';
    const body = add(table, 'tbody');
    for (const row of side.rows) {
      const line = add(body, 'tr');
      add(line, 'th', periodName[row.period]).scope = 'row';
      for (const value of [row.taxBasisCents, row.vatAssessedCents, row.profitCents, row.commercialCashCents,
        row.vatPaidCents, row.closingBankCents]) add(line, 'td', value === null ? '—' : euro(value));
    }
    const details = add(card, 'details');
    add(details, 'summary', 'Rechnungen und Zahlungsbelege');
    const documents = add(details, 'ul');
    for (const row of side.invoices) {
      const received = row.receivedOn ? ', Eingang ' + row.receivedOn : '';
      add(documents, 'li', row.id + ' · Leistungsbeleg ' + row.performanceRef + ' vom ' + row.performanceDate +
        ', Rechnung vom ' + row.invoiceDate + received + ' · Netto ' + euro(row.netCents) + ', Steuer ' + euro(row.taxCents));
    }
    for (const row of side.adjustments) {
      add(documents, 'li', row.id + ' zu ' + row.invoiceId + ' · Nachlassbeleg ' + row.sourceRef + ' · wirksam am ' +
        row.effectiveDate + ' · Nettominderung ' + euro(row.netReductionCents));
    }
    for (const row of side.rows) add(documents, 'li', periodName[row.period] + ' · Belegbezug: ' + row.refs.join(', '));
    add(card, 'p', 'März zeigt nur den Bankabgang für die Februar-Zahllast. In dieser Übung entstehen im März keine neuen Steuerbelege.');
  }
}

function render() {
  const caseId = selector.value;
  const item = comparisonCases[caseId];
  const choices = byId('compareChoices');
  choices.replaceChildren();
  byId('compareTask').textContent = item.task;
  byId('compareFeedback').textContent = '';
  byId('compareResults').replaceChildren();
  byId('compareSource').href = item.source;
  for (const [index, label] of item.choices.entries()) {
    const button = add(choices, 'button', label);
    button.type = 'button';
    button.addEventListener('click', () => {
      byId('compareFeedback').textContent = (index === item.correct ? 'Richtig. ' : 'Prüfe Leistung, Beleg und Zahlung getrennt. ') + item.explanation;
      const firstAnswer = byId('compareResults').childElementCount === 0;
      if (firstAnswer) showResults(caseId);
    });
  }
}
selector.addEventListener('change', render);
render();
