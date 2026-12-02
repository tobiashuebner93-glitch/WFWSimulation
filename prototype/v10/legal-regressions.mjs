import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectLegal } from './legal.mjs';

test('Drei Vertriebsfälle unterscheiden Einwilligung, Irreführung und Gegenangebot', () => {
  const ids = ['claim', 'email', 'contract'];
  assert.deepEqual(projectLegal().actions.map(({ id }) => id), ids);
  const events = ids.flatMap(id => [id, id + '-wrong', id + '-right']);
  const result = projectLegal(events);
  assert.equal(result.complete, true);
  assert.deepEqual(result.evidence.map(row => row.correct), [false, true, false, true, false, true]);
  assert.match(result.evidence[0].detail, /Geschäftskunden.*5/);
  assert.match(result.evidence[2].detail, /Bestandskundenausnahme/);
  assert.match(result.evidence[4].detail, /neuer Antrag/);
  assert.ok(result.evidence.every(row => row.sourceUrls.some(url => url.includes('gesetze-im-internet.de'))));
  assert.deepEqual(projectLegal([...events]), result);
});

test('Rechtsfälle lehnen Entscheidungen in der falschen Reihenfolge und Wiederholungen ab', () => {
  for (const events of [['email-right'], ['claim', 'contract-right'], ['email', 'email-wrong', 'email-wrong'],
    ['contract', 'contract-right', 'contract'], ['__proto__']]) {
    assert.throws(() => projectLegal(events), /nicht verfügbar/);
  }
  assert.throws(() => projectLegal([{}]), /Ungültige Rechtsentscheidung/);
});
