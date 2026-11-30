import { projectTwoMonthVariance } from './v4-accounting-multi-period-variance.js';

const formatMoney = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const formatMonth = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const money = cents => formatMoney.format(cents / 100);
const signedMoney = cents => cents > 0 ? `+${money(cents)}` : money(cents);

function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function facts(parent, pairs) {
  const list = add(parent, 'dl', '');
  list.className = 'facts';
  for (const [label, value] of pairs) {
    add(list, 'dt', label);
    add(list, 'dd', value);
  }
}

const { months, measure } = projectTwoMonthVariance();
const root = document.getElementById('multiPeriodVariance');
for (const month of months) {
  add(root, 'h3', formatMonth.format(new Date(`${month.period}-01T00:00:00Z`)));
  facts(root, [
    ['Vergleichsbasis', `Los ${month.costObjectId}, ${month.quantity} Stück`],
    ['Plan', money(month.planCents)],
    ['Ist', money(month.actualCents)],
    ['Abweichung (Ist − Plan)', signedMoney(month.deltaCents)],
    ['Ursache', `${month.cause}: ${money(month.plannedPoolCents)} geplant, ${money(month.actualPoolCents)} angefallen`],
    ['Belege der Fallprojektion', month.sourceRefs.join(', ')],
  ]);
}

add(root, 'h3', 'Maßnahme im Februar');
add(root, 'p', 'Beide Februarvarianten verwenden dieselbe Stückzahl, denselben Materialverbrauch und dieselben Fertigungsminuten.');
facts(root, [
  ['Maßnahme', measure.action],
  ['Werkstattkostenpool', `${money(measure.referencePoolCents)} ohne und ${money(measure.withMeasurePoolCents)} mit Maßnahme`],
  ['Herstellkosten ohne Maßnahme', money(measure.referenceCents)],
  ['Herstellkosten mit Maßnahme', money(measure.withMeasureCents)],
  ['Effekt der Maßnahme', signedMoney(measure.effectCents)],
  ['Belege der Fallprojektion', measure.sourceRefs.join(', ')],
]);
