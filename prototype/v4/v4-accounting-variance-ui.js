import { getVarianceCase, gradeVarianceCase } from './v4-accounting-variance.js';

const byId = id => document.getElementById(id);
const form = byId('varianceForm');
const scenario = byId('varianceCase');
const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const format = cents => money.format(cents / 100);

function showCase() {
  const { planCents, actualCents, plannedPoolCents, actualPoolCents, quantity, costObjectId, sourceRefs } = getVarianceCase(scenario.value);
  byId('varianceData').textContent = `Auftrag ${costObjectId}, ${quantity} Stück. Herstellkosten: Plan ${format(planCents)}, Ist ${format(actualCents)}. Werkstattkosten: Plan ${format(plannedPoolCents)}, Ist ${format(actualPoolCents)}. Materialmenge und Verteilungsschlüssel sind gleich. Belege: ${sourceRefs.join(', ')}.`;
}

scenario.addEventListener('change', () => {
  const value = scenario.value;
  form.reset();
  scenario.value = value;
  byId('varianceResult').textContent = '';
  showCase();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const outcome = gradeVarianceCase(scenario.value, {
    sign: byId('varianceSign').value,
    amountCents: Math.round(byId('varianceAmount').valueAsNumber * 100),
    basis: byId('varianceBasis').value,
    cause: byId('varianceCause').value,
  });
  const labels = { sign: 'Vorzeichen', amount: 'Betrag', basis: 'Vergleichsbasis', cause: 'Ursache' };
  byId('varianceResult').textContent = `${outcome.correct}/4 richtig. ${Object.entries(outcome.checks)
    .map(([key, correct]) => `${labels[key]}: ${correct ? 'richtig' : 'erneut prüfen'}`).join(' · ')}`;
});
showCase();
