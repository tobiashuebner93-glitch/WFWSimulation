import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageFixture, garageStart, importRun, projectRun } from './run.mjs';

const next = { domain: 'clock', action: 'next-day' };
const draw = { domain: 'finance', action: 'withdraw-owner-funds' };

test('V13-I02: Monatsbedarf bleibt ohne Klick und die Entnahme bucht einmal am gewählten Tag', async () => {
  const baseline = [garageStart, ...Array(31).fill(next)];
  const noDraw = projectRun(baseline);
  assert.ok(noDraw.effects.every(row => row.kind !== 'owner-draw'));
  const january = [garageStart, next, draw];
  const paid = projectRun(january);
  assert.deepEqual(paid.ownerWithdrawal, { period: '2027-01', targetCents: 169500, availableCents: 0,
    id: 'PRIVATENTNAHME:2027-01', day: 1, paidCents: 169500 });
  assert.equal(paid.balances.bank, 830500);
  assert.throws(() => projectRun([...january, draw]), /keine weitere Privatentnahme/);
  assert.throws(() => projectRun([garageFixture, draw]), /nicht verfügbar/);
  const history = [...january, ...Array(30).fill(next)];
  const closed = projectRun(history);
  assert.equal(closed.closes[0].ownerDrawingsCents, 169500);
  assert.equal(noDraw.closes[0].bankClosingCents - closed.closes[0].bankClosingCents, 169500);
  assert.deepEqual(closed.vat, noDraw.vat);
  assert.equal(closed.ownerWithdrawal.availableCents, 169500);
  assert.deepEqual((await importRun(await exportRun(history))).projection, closed);
});
