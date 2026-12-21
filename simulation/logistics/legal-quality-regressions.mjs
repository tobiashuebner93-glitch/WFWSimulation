import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectLegalQuality } from './legal-quality.mjs';

const caseIds = ['open', 'hidden', 'freight', 'customer'];
test('Vier Rechtsfälle zeigen getrennte Folgen, Adressaten und Vertragsvarianten', () => {
  assert.deepEqual(projectLegalQuality().actions.map(({ id }) => id), caseIds);
  const events = caseIds.flatMap(id => [id, id + '-wrong', id + '-right']);
  const result = projectLegalQuality(events);
  assert.equal(result.complete, true);
  assert.deepEqual(result.actions, []);
  assert.equal(result.evidence.length, 8);
  assert.deepEqual(result.evidence.filter(row => row.correct).map(row => row.proof),
    ['inventory', 'inventory', 'shipping', 'shipping']);
  assert.ok(result.evidence.filter(row => row.correct).every(row =>
    row.detail.includes('Vergleich:') && row.sourceUrls.every(url => url.startsWith('https://www.gesetze-im-internet.de/'))));
  assert.deepEqual(projectLegalQuality([...events]), result);
});

test('Nicht verfügbare, wiederholte und fallfremde Entscheidungen werden abgewiesen', () => {
  for (const events of [['open-right'], ['open', 'hidden-right'], ['open', 'open-wrong', 'open-wrong'],
    ['open', 'open-right', 'open'], ['__proto__']]) {
    assert.throws(() => projectLegalQuality(events), /nicht verfügbar/);
  }
  assert.deepEqual(projectLegalQuality(['freight', 'freight-wrong']).actions.map(({ id }) => id), ['freight-right']);
});
