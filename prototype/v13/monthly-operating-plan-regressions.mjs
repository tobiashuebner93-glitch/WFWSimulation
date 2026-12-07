import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const day = { domain: 'clock', action: 'next-day' };

test('V13-I17: Monatsplan bleibt ohne Buchung und gleicht Ist mit dem abgeschlossenen Monat ab', async () => {
  const opening = [garageStart];
  const plan = { domain: 'monthly-operating-plan', action: { bankReserveCents: 950000, grossProfitCents: 50000 } };
  const working = [...opening, plan];
  const before = projectRun(working);
  assert.deepEqual(before.balances, projectRun(opening).balances);
  assert.equal(before.managementPeriods[0].actual, null);
  assert.throws(() => projectRun([...working, plan]), /einmal pro Monat/);
  const closed = [...working, ...Array(31).fill(day)];
  const end = projectRun(closed);
  const report = end.managementPeriods[0].actual;
  assert.equal(end.closes[0].reconciliation, 'PASS');
  assert.deepEqual(end.balances, projectRun([garageStart, ...Array(31).fill(day)]).balances);
  assert.deepEqual(report, { bankCents: 936200, grossProfitCents: 0,
    bankVarianceCents: -13800, grossProfitVarianceCents: -50000 });
  assert.deepEqual((await importRun(await exportRun(closed))).projection, end);
});


test('V13-I17: Verkaufsmonat bindet Rohergebnis an Erlöse und tatsächlich gebuchte Umsatzkosten', async () => {
  const workload = JSON.parse(readFileSync(new URL('./benchmark-regular-workload.json', import.meta.url), 'utf8'));
  const { events, eventsBeforeMeasurement } = workload;
  const baseline = projectRun(events);
  const plan = { domain: 'monthly-operating-plan', action: { bankReserveCents: 1_000_000, grossProfitCents: 500000 } };
  const started = [...events.slice(0, eventsBeforeMeasurement), plan, ...events.slice(eventsBeforeMeasurement)];
  const end = projectRun(started);
  const close = baseline.closes.find(row => row.period === '2027-02');
  assert.ok(close.revenueCents > 0 && close.cogsCents > 0);
  const [report] = end.managementPeriods;
  assert.equal(report.period, '2027-02');
  assert.equal(report.actual.grossProfitCents, close.revenueCents - close.cogsCents);
  assert.equal(report.actual.bankVarianceCents, close.bankClosingCents - plan.action.bankReserveCents);
  assert.equal(report.actual.grossProfitVarianceCents, report.actual.grossProfitCents - plan.action.grossProfitCents);
  for (const key of ['balances', 'finance', 'effects', 'closes', 'vat']) assert.deepEqual(end[key], baseline[key]);
  assert.deepEqual((await importRun(await exportRun(started))).projection, end);
});
