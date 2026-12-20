import { listQualityContracts, projectQualityContract, qualityContractActions } from './quality-contract.mjs';

const get = (id) => document.getElementById('quality-contract-' + id);
const cases = listQualityContracts();
const select = get('case');
let events = [];

for (const item of cases) {
  const option = document.createElement('option');
  option.value = item.id;
  option.textContent = item.title;
  select.append(option);
}

function button(label, handleClick) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', handleClick);
  return node;
}

function render() {
  const item = cases.find(({ id }) => id === select.value);
  const state = projectQualityContract(item.id, events);
  get('title').textContent = item.title;
  get('facts').textContent = item.caseFacts;
  get('before').textContent = item.before;
  get('status').textContent = state.status;
  const sources = get('source');
  sources.replaceChildren('Rechtsgrundlagen ');
  for (const [label, url] of item.sources) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    sources.append(link, ' ');
  }

  const actions = qualityContractActions(item.id, state.progress);
  get('actions').replaceChildren(...actions.map(({ id, label, feedback }) => button(label, () => apply(id, feedback))));
  get('repeat').disabled = events.length === 0;
  const proof = get('proof');
  proof.replaceChildren();
  for (const entry of state.evidence) {
    const row = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = entry.id + ' · ' + entry.date + ' · ' + entry.role;
    const details = document.createElement('p');
    details.textContent = entry.summary + ' · Bezug ' + entry.reference;
    const stateChange = document.createElement('p');
    stateChange.textContent = 'Vorher: ' + entry.before + ' · Nachher: ' + entry.after;
    row.append(label, details, stateChange);
    proof.append(row);
  }
}

function apply(actionId, feedback = '') {
  const candidate = [...events, { actionId }];
  try {
    projectQualityContract(select.value, candidate);
  } catch (error) {
    get('feedback').textContent = error.message;
    return;
  }
  events = candidate;
  render();
  get('feedback').textContent = feedback;
  const next = get('actions').querySelector('button');
  (next ?? get('repeat')).focus();
}

function reset() {
  events = [];
  get('feedback').textContent = '';
  render();
}

select.addEventListener('change', reset);
get('reset').addEventListener('click', reset);
get('repeat').addEventListener('click', () => {
  if (events.length) apply(events.at(-1).actionId);
});
render();
