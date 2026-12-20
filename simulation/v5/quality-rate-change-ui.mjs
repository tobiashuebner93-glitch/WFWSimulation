import { projectRateChanges, rateCases, restoreRateChanges, saveRateChanges } from './quality-rate-change.mjs';

const byId = id => document.getElementById(id);
const selector = byId('rateCase');
const status = byId('rateStatus');
const list = byId('rateDocs');
const formatMoney = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
let events = [];
for (const [id, item] of Object.entries(rateCases)) selector.add(new Option(item.title, id));
function render() {
  const documents = projectRateChanges(events);
  selector.disabled = documents.length > 0;
  byId('rateBefore').disabled = documents.some(row => row.year === '2026');
  byId('rateAfter').disabled = documents.some(row => row.year === '2027');
  list.replaceChildren();
  for (const row of documents) {
    const item = document.createElement('li');
    item.append(row.year + ' · ' + row.version + ' · Mindesthebesatz ' + row.minimumPct +
      ' % · im Fall ' + row.effectivePct + ' % · Rechenbetrag ' + formatMoney.format(row.scenarioTaxCents / 100));
    if (row.status === 'open') {
      const issue = document.createElement('button');
      issue.type = 'button';
      issue.textContent = row.year + ' belegen';
      issue.addEventListener('click', () => append({ type: 'issue', id: row.id }));
      item.append(' ', issue);
    } else item.append(' · Beleg ' + row.id + ' erstellt');
    list.append(item);
  }
}
function append(event) {
  const candidate = [...events, event];
  projectRateChanges(candidate);
  events = candidate;
  render();
}
for (const [id, year] of [['rateBefore', '2026'], ['rateAfter', '2027']]) {
  byId(id).addEventListener('click', () => append({ type: 'open', id: 'GEWST-' + year, variant: selector.value, year }));
}
byId('rateReset').addEventListener('click', () => { events = []; status.textContent = ''; render(); });
byId('rateSave').addEventListener('click', async () => {
  try {
    const content = await saveRateChanges(events);
    const href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href, download: 'v5-gewerbesteuer-jahreswechsel.json' }).click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    status.textContent = 'Spielstand exportiert.';
  } catch (error) { status.textContent = error.message; }
});
byId('rateLoad').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const previous = events;
  try {
    const restored = await restoreRateChanges(await file.text());
    if (previous !== events) throw new Error('Der Fall wurde während des Ladens geändert.');
    const variant = restored.projection[0]?.variant;
    if (variant) selector.value = variant;
    events = restored.events;
    render();
    status.textContent = 'Spielstand geprüft und geladen.';
  } catch (error) { status.textContent = error.message; }
});
render();
