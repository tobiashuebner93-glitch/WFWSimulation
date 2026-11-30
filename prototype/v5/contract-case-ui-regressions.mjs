import assert from 'node:assert/strict';
import { applyContractCaseEvent, createContractCase, contractCaseFixtures as fx } from './contract-case.mjs';

class Element {
  constructor(tag = 'div') {
    this.tagName = tag;
    this.children = [];
    this.listeners = {};
    this.textContent = '';
    this.value = '';
    this.hidden = false;
    this.disabled = false;
    this.files = [];
  }
  add(child) { this.children.push(child); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  async click() { return this.listeners.click?.({ target: this }); }
  async submit() { return this.listeners.submit?.({ target: this, preventDefault() {} }); }
}

const elements = new Map();
globalThis.document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  },
  createElement(tag) { return new Element(tag); },
};
globalThis.Option = class Option { constructor(text, value) { this.textContent = text; this.value = value; } };
let savedBlob;
globalThis.URL = { createObjectURL(blob) { savedBlob = blob; return 'blob:test'; }, revokeObjectURL() {} };

await import('./contract-case-ui.mjs?ui-regression');
const el = id => document.getElementById(id);
const action = label => {
  const found = el('caseActions').children.find(node => node.textContent === label);
  assert.ok(found, `Expected visible action: ${label}`);
  return found;
};
const click = label => action(label).click();

// R01-N02: late acceptance persists one expiry event, projects EXPIRED and exposes no old offer actions.
await click('Angebot erfassen');
await click('Am 21. Januar annehmen');
assert.equal(el('caseStatus').textContent, 'Angebot abgelaufen');
assert.match(el('caseNotice').textContent, /verspätete Annahme gilt als neuer Antrag/);
assert.equal(el('caseActions').children.length, 0);
assert.deepEqual(el('caseProof').children.map(line => line.textContent.split(':')[0]), ['Angebot', 'Zehn vorhandene Winkel · 120,00 € netto']);
await el('caseSave').click();
const expiredSave = JSON.parse(await savedBlob.text());
assert.deepEqual(expiredSave.events.map(event => event.type), ['OfferIssued', 'OfferExpired']);
assert.equal(expiredSave.events[1].eventId, 'R01-UI-EXPIRE');
const replayed = expiredSave.events.reduce((state, event) => applyContractCaseEvent(state, event), createContractCase('R01-01'));
assert.equal(replayed.status, 'EXPIRED');
assert.equal(replayed.offer.status, 'EXPIRED');
assert.equal(replayed.contract, null);
assert.equal(replayed.order, null);
assert.equal(replayed.invoiceEvidence, null);

// Existing unchanged R01 path still reaches separate delivery and invoice evidence.
await el('caseReset').click();
await click('Angebot erfassen');
await click('Unverändert annehmen');
await click('Lieferbeleg des Verkäufers erfassen');
await click('Rechnungsbeleg des Verkäufers erfassen');
assert.equal(el('caseStatus').textContent, 'Rechnungsevidenz erstellt');
assert.ok(el('caseProof').children.some(line => line.textContent.startsWith('Vertrag: ')));
assert.ok(el('caseProof').children.some(line => line.textContent.startsWith('Auftrag: ')));
assert.ok(el('caseProof').children.some(line => line.textContent.startsWith('Rechnungsbeleg: AR-R01-01')));

// Existing complete counteroffer and R02 besteller-acceptance paths remain available.
await el('caseReset').click();
await click('Angebot erfassen');
await click('Acht Stück als Gegenangebot vorschlagen');
const form = el('caseActions').children.find(node => node.tagName === 'form');
assert.ok(form);
form.children.find(node => node.id === 'counterPrice').value = '120,00';
await form.submit();
await click('Annahme durch Verkäufer erfassen');
assert.equal(el('caseStatus').textContent, 'Vertrag geschlossen');

el('caseSelect').value = 'R02-01';
await el('caseSelect').listeners.change({ target: el('caseSelect') });
await click('Reparaturangebot erfassen');
await click('Als Besteller unverändert annehmen');
await click('Funktionstest belegen');
await click('Abnahme durch Besteller erfassen');
await click('Rechnungsbeleg vom 22. Januar erfassen');
assert.equal(el('caseStatus').textContent, 'Rechnungsevidenz erstellt');
assert.ok(el('caseProof').children.some(line => line.textContent === 'Bestellerabnahme: AB-R02-01'));
assert.ok(el('caseProof').children.some(line => line.textContent === 'Rechnungsbeleg: AR-R02-01'));

console.log('V5 contract case UI regressions: PASS (expiry/replay, unchanged R01, complete counteroffer, R02 besteller acceptance)');
