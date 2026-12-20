import { learningCases } from './learning-data.mjs';

const levels = { G: 'Grundwissen', A: 'Aufbauwissen', T: 'Transferwissen' };
const root = document.getElementById('learningCases');
function add(parent, tag, value = '') {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}
for (const item of learningCases) {
  const card = add(root, 'section');
  card.className = 'card panel';
  add(card, 'p', levels[item.id.at(-1)]);
  add(card, 'h2', item.title);
  const proof = add(card, 'details');
  proof.id = `beleg-${item.id}`;
  add(proof, 'summary', `Fallbeleg ${item.id} öffnen`);
  add(proof, 'p', item.evidence);
  for (const [index, href] of item.sources.entries()) {
    add(proof, 'p').append(Object.assign(document.createElement('a'), { href, textContent: `Primärquelle ${index + 1}` }));
  }
  const form = add(card, 'form');
  const group = add(form, 'fieldset');
  add(group, 'legend', item.question);
  for (const option of item.options) {
    const label = add(group, 'label');
    const radio = Object.assign(document.createElement('input'), { type: 'radio', name: item.id, value: option.key, required: true });
    label.append(radio, ` ${option.text}`);
    add(group, 'br');
  }
  add(form, 'button', 'Antwort prüfen').type = 'submit';
  const status = add(card, 'p');
  status.setAttribute('role', 'status');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const choice = item.options.find(row => row.key === new FormData(form).get(item.id));
    status.textContent = choice ? choice.feedback : 'Bitte eine Antwort wählen.';
    proof.open = true;
  });
}
