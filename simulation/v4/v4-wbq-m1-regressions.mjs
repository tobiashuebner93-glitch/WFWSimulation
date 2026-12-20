import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { advanceOrderRun, createOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';
import { getVarianceCase, gradeVarianceCase } from './v4-accounting-variance.js';
import { createCloseTrace } from './v4-accounting-close-trace.js';

const play = (scenario, count) => operations.slice(0, count).reduce((run, operation) =>
  advanceOrderRun(run, operation), createOrderRun(scenario));
const view = (scenario, count) => projectOrderRun(play(scenario, count));

// 2.1: accepted quantity, invoice and payment have distinct effects.
assert.equal(view('payment', 1).stock[0].pendingQuantity, 10);
assert.equal(view('payment', 1).balance.Verbindlichkeiten, 0);
assert.equal(view('payment', 2).balance.Verbindlichkeiten, -4000);
assert.equal(view('payment', 2).bank, 1000000);
assert.equal(view('payment', 3).bank, 996000);

// 2.2: accounting equality and distinct terminal events.
const paid = view('payment', 9);
const defaulted = view('default', 9);
for (const result of [paid, defaulted]) {
  assert.equal(result.assets, result.capitalAndLiabilities);
  for (const entry of result.entries) assert.equal(entry.lines.reduce((sum, [, cents]) => sum + cents, 0), 0);
}
assert.equal(view('payment', 7).balance.Forderungen, 11900);
assert.equal(paid.balance.Forderungen, 0);
assert.equal(defaulted.balance.Forderungen, 0);
assert.ok(paid.entries.some(entry => entry.id === 'ZE-01'));
assert.ok(!paid.entries.some(entry => entry.id === 'FA-01'));
assert.ok(!defaulted.entries.some(entry => entry.id === 'ZE-01'));
for (const id of ['FA-01', 'ST-01']) assert.ok(defaulted.entries.some(entry => entry.id === id));

// 2.3: source pool, order cost and shipment value reconcile.
assert.equal(paid.bab.productionCents + paid.bab.administrationCents, paid.bab.poolCents);
assert.equal(paid.bab.orderCents + paid.bab.otherProductionCents, paid.bab.productionCents);
assert.equal(paid.bab.finishedCostCents, 2000 + paid.bab.orderCents);
assert.equal(paid.balance['Herstellkosten des Umsatzes'], paid.bab.finishedCostCents);

// 2.4: January results agree despite different bank and receivable balances.
assert.equal(paid.january.result, defaulted.january.result);
assert.equal(paid.january.bank - defaulted.january.bank, 11900);
assert.equal(defaulted.january.receivable, 11900);
assert.equal(createCloseTrace(defaulted).history.resultEffectCents, -10000);

// 2.5: the positive and negative cases each exercise the four scoring criteria.
for (const [caseId, sign, actualCents] of [['higher', 'positive', 3600], ['lower', 'negative', 2400]]) {
  assert.equal(getVarianceCase(caseId).actualCents, actualCents);
  const correct = { sign, amountCents: 600, basis: 'same-order-manufacturing-cost', cause: 'workshop-pool' };
  assert.equal(gradeVarianceCase(caseId, correct).correct, 4);
  for (const [field, check, wrong] of [
    ['sign', 'sign', sign === 'positive' ? 'negative' : 'positive'],
    ['amountCents', 'amount', 599],
    ['basis', 'basis', 'workshop-total'],
    ['cause', 'cause', 'allocation'],
  ]) {
    const outcome = gradeVarianceCase(caseId, { ...correct, [field]: wrong });
    assert.equal(outcome.correct, 3);
    assert.equal(outcome.checks[check], false);
  }
}

const page = await readFile(new URL('./accounting-case.html', import.meta.url), 'utf8');
const map = await readFile(new URL('../../docs/learning/v4-wbq-rechnungswesen-kompetenzkarte.md', import.meta.url), 'utf8');
for (const point of [21, 22, 23, 24, 25]) {
  assert.match(page, new RegExp(`id="wbq-${point}"`));
  assert.match(map, new RegExp(`accounting-case\\.html#wbq-${point}\\)`));
}
console.log('V4-M1: five WBQ mappings, playable effects and help anchors PASS');
