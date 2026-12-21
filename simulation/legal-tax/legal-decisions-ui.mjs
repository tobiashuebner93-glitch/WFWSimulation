import { applyLegalDecision, legalCases } from './legal-decisions.mjs';
import { projectLegalCaseEvents, saveLegalCase, restoreLegalCase } from './legal-case-session.mjs';

const root = document.getElementById('legalCases');
const list = document.getElementById('legalRecords');
let events = [];
let state = projectLegalCaseEvents(events);

const vatControls = document.getElementById('legalVatControls');
const vatStatus = document.getElementById('legalVatStatus');
const saveStatus = document.getElementById('legalSaveStatus');
const importInput = document.getElementById('legalImport');
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
function render() {
  const january = state.vat.periods.find(row => row.period === '2027-01');
  vatStatus.textContent = 'Bank ' + euro.format(state.vat.bankCents / 100) +
    ' · Offene Umsatzsteuer Januar ' + euro.format((january?.outstandingCents ?? 0) / 100);
  for (const button of vatControls.querySelectorAll('button')) {
    button.disabled = button.dataset.action === 'approve'
      ? Boolean(january?.approval) || !['AR-501', 'ER-501'].every(id => state.vat.checkedIds.includes(id))
      : state.vat.checkedIds.includes(button.value);
  }
  document.getElementById('contractReleaseStatus').textContent = state.contractRelease
    ? 'Vertragserklärung freigegeben · ' + state.contractRelease.authorityRef
    : 'Vertragserklärung noch nicht freigegeben.';
  list.replaceChildren();
  for (const entry of state.records) add(list, 'li', entry.id + ' · Herkunft ' + entry.source);
}
function append(event) {
  const next = [...events, event];
  state = projectLegalCaseEvents(next);
  events = next;
  render();
}
for (const button of vatControls.querySelectorAll('button')) {
  button.addEventListener('click', () => append({ type: 'tax', action: button.dataset.action || 'verify', id: button.value }));
}
document.getElementById('contractRelease').addEventListener('click', () => {
  try {
    append({ type: 'release-contract', id: 'VERTRAG-501' });
  } catch (error) {
    document.getElementById('contractReleaseStatus').textContent = error.message;
  }
});
document.getElementById('legalExport').addEventListener('click', async () => {
  try {
    const url = URL.createObjectURL(new Blob([await saveLegalCase(events)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'werkstatt-v5-rechtsfall.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    saveStatus.textContent = 'Spielstand exportiert.';
  } catch (error) {
    saveStatus.textContent = error.message;
  }
});
importInput.addEventListener('change', async () => {
  const file = importInput.files[0];
  importInput.value = '';
  if (!file) return;
  try {
    const candidate = await restoreLegalCase(await file.text());
    events = candidate.events;
    state = candidate.projection;
    render();
    for (const feedback of root.querySelectorAll('[role="status"]')) feedback.textContent = '';
    saveStatus.textContent = 'Spielstand geprüft und geladen.';
  } catch (error) {
    saveStatus.textContent = error.message;
  }
});
render();
function add(parent, tag, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
for (const item of legalCases) {
  const card = add(root, 'section');
  card.className = 'card panel';
  add(card, 'h2', item.title);
  const details = add(card, 'details');
  add(details, 'summary', 'Fallbeleg öffnen');
  add(details, 'p', item.evidence);
  add(details, 'a', 'Rechtsgrundlage').href = item.source;
  const actions = add(card, 'div');
  actions.className = 'toolbar-actions';
  const feedback = add(card, 'p');
  feedback.setAttribute('role', 'status');
  const choices = [item.accepted, item.rejected];
  if (item.id === 'R04-01' || item.id === 'R07-01') choices.reverse();
  for (const choice of choices) {
    const button = add(actions, 'button', choice[0]);
    button.type = 'button';
    button.addEventListener('click', () => {
      const result = applyLegalDecision(state.records, item.id, choice === item.accepted);
      try {
        if (item.id === 'R04-01' && result.records === state.records && choice !== item.accepted) {
          append({ type: 'legal', id: item.id, date: '2027-02-01' });
        }
        if (result.records !== state.records) {
          const event = { type: 'legal', id: item.id };
          if (item.id === 'R05-01') event.signatureRef = 'SIG-B/501';
          if (item.id === 'R04-01') event.date = '2027-02-02';
          append(event);
        }
      } catch (error) {
        feedback.textContent = error.message;
        return;
      }
      feedback.textContent = result.message;
      details.open = true;
    });
  }
}
