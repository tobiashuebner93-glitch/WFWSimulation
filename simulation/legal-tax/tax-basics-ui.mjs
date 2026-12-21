import { applyTaxDecision, taxCases } from './tax-basics.mjs';

const root = document.getElementById('cases');
const list = document.getElementById('requests');
let records = [];

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

for (const item of taxCases) {
  const section = add(root, 'section', '');
  section.className = 'card panel';
  add(section, 'h2', item.title);
  const proof = add(section, 'details', '');
  add(proof, 'summary', 'Fallbeleg öffnen');
  add(proof, 'p', item.evidence);
  for (const [url, label] of [[item.source, 'Rechtsgrundlage'], [item.secondarySource, 'Weitere Primärquelle']]) {
    add(proof, 'p', '').append(Object.assign(document.createElement('a'), { href: url, textContent: label }));
  }
  add(section, 'h3', item.decision);
  const actions = add(section, 'div', '');
  actions.className = 'toolbar-actions';
  const feedback = add(section, 'p', '');
  feedback.setAttribute('role', 'status');
  for (const [action, label] of Object.entries(item.options)) {
    const button = add(actions, 'button', label);
    button.type = 'button';
    button.addEventListener('click', () => {
      const result = applyTaxDecision(records, item.id, action);
      if (result.records !== records) {
        records = result.records;
        document.getElementById('empty').hidden = true;
        const entry = records.at(-1);
        add(list, 'li', `${entry.id} · ${item.title} · Zahlungsbetrag offen`);
      }
      feedback.textContent = result.message;
    });
  }
}
