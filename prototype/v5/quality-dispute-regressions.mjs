import assert from 'node:assert/strict';
import { disputeCases, disputeEvent, projectDispute, restoreDispute, saveDispute } from './quality-dispute.mjs';

for (const [id, expected] of Object.entries({
  onTime: ['settled', 0, 1012000, 0],
  reminder: ['overdue', 12000, 1000000, 0],
  contested: ['underReview', 12000, 999100, 900],
  defaulted: ['writtenOff', 0, 1000000, 12000],
})) {
  const events = disputeCases[id].steps.map((_, index) => disputeEvent(id, index));
  const before = projectDispute(id, []);
  assert.throws(() => projectDispute(id, [{ ...events[0], date: '2027-01-31' }]), /Zeitpunkt/);
  assert.throws(() => projectDispute(id, [{ ...events[0], proof: 'FREMD-401' }]), /Beleg/);
  const result = projectDispute(id, events);
  assert.deepEqual([result.status, result.receivableCents, result.bankCents, result.costCents], expected);
  assert.equal(result.entries.reduce((sum, row) => sum + row.bankDeltaCents, before.bankCents), result.bankCents);
  assert.equal(result.entries.reduce((sum, row) => sum + row.receivableDeltaCents, before.receivableCents), result.receivableCents);
  assert.equal(result.entries.reduce((sum, row) => sum + row.costDeltaCents, 0), result.costCents);
  assert.throws(() => projectDispute(id, [...events, events.at(-1)]), /weiteren Vorgang/);
  assert.deepEqual((await restoreDispute(id, await saveDispute(id, events))).projection, result);
}
assert.throws(() => projectDispute('defaulted', [disputeEvent('defaulted', 1)]), /Zeitpunkt/);
console.log('V5 O3: vier Zahlungsstreit-Verläufe, Frist-/Belegprüfung, Kosten/Cash und Replay PASS');
