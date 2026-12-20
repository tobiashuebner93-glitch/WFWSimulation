import assert from 'node:assert/strict';
import test from 'node:test';
import { previewStockQuotes, stockMaterialChoices } from './operations.mjs';
import { garageStart, projectRun } from './run.mjs';

const next = { domain: 'clock', action: 'next-day' };
const find = (quotes, id) => quotes.find(row => row.id === id);

test('0.14: Vorratsvorschau trennt Mengengrenzen, Preisband und nichtbuchendes Szenario', () => {
  const state = projectRun([garageStart]);
  const before = structuredClone(state);
  assert.deepEqual(stockMaterialChoices.map(row => row.label), ['Stahl', 'Aluminium', 'Normteile']);
  const less = previewStockQuotes(state, 'steel', 35);
  const more = previewStockQuotes(state, 'steel', 36);
  assert.match(find(more, 'local').unavailable, /Tagesbestand/);
  assert.match(find(more, 'nord').unavailable, /Mindestmenge/);
  assert.equal(find(previewStockQuotes(state, 'steel', 100), 'nord').unavailable, null);
  assert.equal(find(less, 'west').volumeDiscount, 0);
  assert.equal(find(more, 'west').volumeDiscount, 5);
  assert.ok(find(more, 'west').unitCents < find(less, 'west').unitCents);
  assert.ok(!find(more, 'mitte'));
  for (const quote of more) {
    assert.ok(quote.unitCents >= quote.minUnitCents && quote.unitCents <= quote.maxUnitCents);
    assert.equal(quote.totalCents, 36 * quote.unitCents + quote.freightCents);
  }
  assert.deepEqual(previewStockQuotes(state, 'steel', 36), more);
  const tomorrow = projectRun([garageStart, next]);
  assert.notEqual(find(previewStockQuotes(tomorrow, 'steel', 36), 'west').unitCents, find(more, 'west').unitCents);
  assert.deepEqual(state, before);
  assert.throws(() => previewStockQuotes(state, 'steel', 0), /Menge/);
});
