import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectQualityTraining } from './quality-training.mjs';

const first = ['probation-plan'];
const rest = ['conduct-first', 'review-probation', 'delegate-limited', 'plan-second', 'conduct-second', 'document-second'];

test('Beide Ausbildungsvarianten erreichen zwei Phasen mit unterschiedlichem Zeitaufwand', () => {
  for (const [plan, minutes] of [['plan-demo', 45], ['plan-coach', 60]]) {
    const events = [...first, plan, ...rest];
    assert.equal(projectQualityTraining(events.slice(0, 2)).outcome.reservedMinutes, minutes);
    assert.equal(projectQualityTraining(events.slice(0, -2)).outcome.reservedMinutes, 35);
    const result = projectQualityTraining(events);
    assert.equal(result.complete, true);
    assert.equal(result.outcome.learnerMinutes, minutes + 35);
    assert.equal(result.outcome.trainerMinutes, minutes + 15);
    assert.equal(result.outcome.helperMinutes, 20);
    assert.equal(result.actions.length, 0);
    assert.deepEqual(projectQualityTraining([...events]), result);
  }
});

test('Unzulässige Probezeit, Kündigung per Mail und vollständige Delegation sperren den Fortgang', () => {
  const events = ['probation-six-months', ...first, 'plan-demo', 'conduct-first', 'probation-email',
    'review-probation', 'delegate-responsibility'];
  const result = projectQualityTraining(events);
  assert.equal(result.outcome.probeMonths, 3);
  assert.equal(result.outcome.delegation, false);
  assert.deepEqual(result.evidence.filter(row => !row.accepted).map(row => row.id),
    ['probation-six-months', 'probation-email', 'delegate-responsibility']);
  assert.ok(result.evidence.every(row => row.sourceUrls.length));
  assert.throws(() => projectQualityTraining([...events, 'conduct-second']), /nicht verfügbar/);
  assert.throws(() => projectQualityTraining([...events, 'delegate-responsibility']), /nicht verfügbar/);
});
