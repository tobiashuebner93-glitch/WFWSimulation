import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { inquiryCard } from './run.js';

const runUi = readFileSync(new URL('./run.js', import.meta.url), 'utf8');

assert.match(runUi, /Kunden-Gegenangebot annehmen · Vertrag sofort schließen/);
assert.match(runUi, /Niedrigeren Preis anbieten · Entscheidung in 1–3 Tagen/);
assert.match(runUi, /cents===counterPrice/);
const inquiry = {
  inquiryId: 'inquiry-1', customerId: 'buyer-1', sizeClass: 'small', segmentId: 'small',
  receivedAt: '2027-01-04', expiresAt: '2027-01-05', status: 'countered',
  ownOffer: { status: 'countered', netPriceCents: 11000 },
  negotiation: {
    status: 'countered', negotiationId: 'negotiation-1', counterPriceCents: 10400,
    responseDueAt: '2027-01-08',
  },
};
const card = inquiryCard(inquiry, true, false, '', '2027-01-06');
assert.match(card, /name="netPrice"[^>]*value="104,00"/);
assert.match(card, /<form class="counter-response-form"[^>]*data-counter-price-cents="10400"/);
assert.match(runUi, /data-counter-price-cents=/);

// Exercise the registered handler with the actual form data and a minimal DOM stub.
const counterPriceCents = card.match(/data-counter-price-cents="(\d+)"/)[1];
const registration = runUi.split(/\r?\n/).find(line =>
  line.includes('document.addEventListener("input"') && line.includes('.counter-response-form'));
assert.ok(registration);
let onInput;
runInNewContext(registration, {
  document: { addEventListener(type, handler) {
    assert.equal(type, 'input');
    onInput = handler;
  } },
});
const button = {};
const form = { dataset: { counterPriceCents }, querySelector: () => button };
for (const [value, expected] of [
  ['104,00', 'Kunden-Gegenangebot annehmen · Vertrag sofort schließen'],
  ['103,99', 'Niedrigeren Preis anbieten · Entscheidung in 1–3 Tagen'],
  ['104,01', 'Preis über Kundenangebot · wird abgelehnt'],
]) {
  onInput({ target: { value, matches: () => true, closest: () => form } });
  assert.equal(button.textContent, expected);
}
assert.match(runUi, /sent\.result\?\.contractCreated===true/);
assert.match(runUi, /Der Vertrag ist sofort geschlossen und der Auftrag angelegt/);
assert.match(runUi, /Kundenentscheidung erwartet bis/);
assert.match(runUi, /finanzielle Wirkung entsteht erst durch die getrennten Leistungs-\/Rechnungsereignisse/);
assert.match(runUi, /Vor Vertragsschluss entsteht aus der Verhandlung weder ein Auftrag noch eine Finanzwirkung/);
assert.match(runUi, /Der Vertrag und Auftrag sind geschlossen\. Die Verhandlung selbst erzeugt keine Finanzbuchung/);
assert.match(runUi, /const footer=n\.status===\"accepted\"/);
assert.doesNotMatch(runUi, /Ein Gegenangebot erzeugt noch keinen Auftrag oder Zahlungseingang/);
assert.doesNotMatch(runUi, /Kundengegenangebot.*wird.*1–3 Tage.*bei exakter Annahme/);

console.log('A05 T-0115 counteroffer UI regression checks passed');
