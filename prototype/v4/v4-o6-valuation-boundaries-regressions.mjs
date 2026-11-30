import assert from 'node:assert/strict';
import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';

const lot = { id: 'LOT-1', type: 'finished_lot', sku: 'Winkel', date: '2027-01-28',
  sequence: 1, quantity: 2, costCents: 1, costRefs: ['WK-1'] };
const shipments = [
  { id: 'LS-1', type: 'shipment', sku: lot.sku, date: '2027-01-29', quantity: 1 },
  { id: 'LS-2', type: 'shipment', sku: lot.sku, date: '2027-02-01', quantity: 1 },
  { id: 'LS-3', type: 'shipment', sku: lot.sku, date: '2027-02-02', quantity: 1 },
];

const valid = [lot, ...shipments.slice(0, 2)];
const expected = projectV4FinishedGoods(valid);
assert.deepEqual(expected.shipments.map(row => row.costCents), [1, 0]);
assert.equal(expected.lots[0].remainingCostCents, 0);
assert.equal(expected.lots[0].remainingQuantity, 0);
assert.deepEqual(projectV4FinishedGoods(valid.slice(0, 2)).shipments, expected.shipments.slice(0, 1));
assert.deepEqual(projectV4FinishedGoods([{ ...lot, quantity: 3, costCents: 2 }, ...shipments])
  .shipments.map(row => row.costCents), [1, 1, 0]);

for (const costCents of [0, null]) {
  const result = projectV4FinishedGoods([{ ...lot, costCents }, shipments[0]]);
  assert.equal(result.shipments[0].costCents, costCents);
  assert.equal(result.lots[0].remainingCostCents, costCents);
}

const invalidCases = [
  [[{ ...lot, quantity: -1 }], /Ungültige/],
  [[{ ...lot, costCents: -1 }], /Kostenquellen/],
  [[lot, { ...shipments[0], quantity: -1 }], /Ungültige/],
  [[lot, shipments[0], { ...shipments[1], type: 'return' }], /Unbekannter/],
  [[lot, shipments[1], shipments[0]], /Ungültige/],
  [[lot, ...shipments], /Fertigwarenbestand/],
];
for (const [events, error] of invalidCases) {
  const original = structuredClone(events);
  assert.throws(() => projectV4FinishedGoods(events), error);
  assert.deepEqual(events, original);
  assert.deepEqual(projectV4FinishedGoods(valid), expected);
}
console.log('O6: FIFO, Monatsgrenze, Cent-, Null- und Negativfaelle PASS. Versand-FIFO lehnt Retourenereignisse ab, Quarantaene separat.');
