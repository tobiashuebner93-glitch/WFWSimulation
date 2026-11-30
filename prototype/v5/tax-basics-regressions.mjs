import assert from 'node:assert/strict';
import { applyTaxDecision, taxCases } from './tax-basics.mjs';

let records = [];
for (const [index, item] of taxCases.entries()) {
  const wrong = Object.keys(item.options).find(option => option !== item.expected);
  assert.equal(applyTaxDecision(records, item.id, wrong).records, records);
  const result = applyTaxDecision(records, item.id, item.expected);
  assert.equal(result.records.length, index + 1);
  assert.deepEqual(result.records.at(-1), {
    caseId: item.id, id: item.document, action: item.expected, amountCents: null, paymentStatus: 'PENDING',
  });
  records = result.records;
  assert.equal(applyTaxDecision(records, item.id, item.expected).records, records);
}
assert.throws(() => applyTaxDecision(records, 'S03-01', 'unknown'), /Unbekannte/);
console.log('V5 M6: drei Fallentscheidungen, fehlender Zahlungsbetrag und Dublettenschutz PASS');
