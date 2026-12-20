import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageFixture, garageStart, importRun, ownerPrivateBalanceCents, projectRun } from './run.mjs';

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

test('0.14: eine freiwillige Teilentnahme stimmt centgenau mit Geschäfts- und Privatguthaben ab', async () => {
  const select = amountCents => ({ domain: 'finance', action: { type: 'withdraw-owner-funds', amountCents } });
  const baseline = [garageStart, next];
  const initial = projectRun(baseline);
  const skipped = projectRun([...baseline, select(0)]);
  assert.deepEqual(skipped.balances, initial.balances);
  assert.deepEqual(skipped.ownerWithdrawal, initial.ownerWithdrawal);
  assert.equal(ownerPrivateBalanceCents(skipped), 1500000);
  assert.throws(() => projectRun([...baseline, select(169501)]), /in dieser Höhe/);
  for (const invalid of [-1, 0.1, '10000', undefined]) {
    assert.throws(() => projectRun([...baseline, select(invalid)]), /Centbetrag/);
  }
  const paidHistory = [...baseline, select(12345)];
  const paid = projectRun(paidHistory);
  assert.equal(paid.ownerWithdrawal.paidCents, 12345);
  assert.equal(paid.ownerWithdrawal.availableCents, 0);
  assert.equal(paid.balances.bank, 987655);
  assert.equal(ownerPrivateBalanceCents(paid), 1512345);
  assert.throws(() => projectRun([...paidHistory, select(1)]), /keine weitere Privatentnahme/);
  assert.throws(() => projectRun([...paidHistory, draw]), /keine weitere Privatentnahme/);
  const closedHistory = [...paidHistory, ...Array(30).fill(next)];
  const closed = projectRun(closedHistory);
  assert.equal(closed.closes[0].ownerDrawingsCents, 12345);
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  assert.deepEqual((await importRun(await exportRun(closedHistory))).projection, closed);
});
