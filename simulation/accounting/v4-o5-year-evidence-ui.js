import { yearEvidence } from './v4-o5-year-evidence-data.js';

const root = document.getElementById('yearVariance');
const formatMoney = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const formatMonth = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const money = cents => formatMoney.format(cents / 100);
const signedMoney = cents => cents > 0 ? `+${money(cents)}` : money(cents);
const month = period => formatMonth.format(new Date(`${period}-01T00:00:00Z`));

function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function details(summary, pairs) {
  const disclosure = add(root, 'details', '');
  add(disclosure, 'summary', summary);
  const description = add(disclosure, 'dl', '');
  description.className = 'facts';
  for (const [term, value] of pairs) {
    add(description, 'dt', term);
    add(description, 'dd', value);
  }
}

const sources = evidence => evidence.length
  ? evidence.map(row => `${row.sourceRef} (${row.date}, ${signedMoney(row.amountCents)})`).join(' · ')
  : 'Keine Bewegung in diesem Monat';

for (const row of yearEvidence.months) {
  add(root, 'h3', month(row.period));
  for (const metric of row.metrics) {
    details(metric.account, [
      ['Plan', money(metric.plannedCents)],
      ['Ist laut Monatsjournal', money(metric.actualCents)],
      ['Abweichung (Ist − Plan)', signedMoney(metric.deltaCents)],
      ['Planbeleg', `${row.planRef} (${row.planRecordedOn})`],
      ['Istbelege', sources(metric.evidence)],
    ]);
  }
}
const { measure } = yearEvidence;
add(root, 'h3', `Maßnahme im selben Zeitraum: ${month(measure.period)}`);
add(root, 'p', `Der alternative Jahreslauf senkt den Werkstattkostenbeleg von ${money(measure.originalWorkshopCents)} auf ${money(measure.reducedWorkshopCents)}. Preise, Materialverbrauch, Fertigungsminuten und Umlageschlüssel bleiben gleich.`);
for (const metric of measure.metrics) {
  details(metric.account, [
    ['Jahreslauf ohne Maßnahme', money(metric.referenceCents)],
    ['Vergleichslauf mit Maßnahme', money(metric.alternativeCents)],
    ['Effekt der Maßnahme', signedMoney(metric.effectCents)],
    ['Istbelege im Vergleichslauf', sources(metric.evidence)],
  ]);
}
