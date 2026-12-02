import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectQualityLegal } from './quality-legal.mjs';

test('Vergleichswerbung wird erst nach Auswahl der überprüfbaren Preisbasis freigegeben', () => {
  const events = ['compare', 'compare-wrong'];
  assert.equal(projectQualityLegal(events).clearance.comparisonAdvertising, false);
  assert.equal(projectQualityLegal([...events, 'compare-right']).clearance.comparisonAdvertising, true);
  assert.throws(() => projectQualityLegal(['compare-right']), /nicht verfügbar/);
});

test('Widerruf sperrt den Kontakt sofort und wird über Replay wiederhergestellt', () => {
  assert.equal(projectQualityLegal().clearance.targetedOutreach, true);
  assert.equal(projectQualityLegal(['withdraw']).clearance.targetedOutreach, false);
  assert.equal(projectQualityLegal(['withdraw', 'withdraw-wrong']).clearance.targetedOutreach, false);
  const events = ['withdraw', 'withdraw-wrong', 'withdraw-right', 'compare', 'compare-right'];
  const result = projectQualityLegal(events);
  assert.equal(result.complete, true);
  assert.deepEqual(result.clearance, { comparisonAdvertising: true, targetedOutreach: false });
  assert.deepEqual(projectQualityLegal([...events]), result);
  assert.ok(result.evidence.every(row => row.sourceUrls.length >= 2));
});
