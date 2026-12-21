import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const day = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const prepare = (caseId, choice, period = '2027-02') => ({ domain: 'tax-preparation', action: { caseId, choice, period } });

test('V13-I12: Steuer- und Lohnunterlagen beziehen sich auf echte Betriebsbelege ohne Zahlung', async () => {
  const events = [garageStart, op('machine-move-sendling'), ...Array(31).fill(day)];
  assert.throws(() => projectRun([...events, prepare('S05-01', 'request', '2027-01')]), /offener Betriebsbeleg/);
  events.push(op('employee-hire-jonas'), ...Array(28).fill(day));
  const baseline = projectRun(events);
  assert.deepEqual(baseline.taxPreparation.actions.map(row => row.caseId), ['S03-01', 'S04-01', 'S05-01']);
  assert.throws(() => projectRun([...events, prepare('S05-01', 'estimate')]), /Szenarioabzug/);
  events.push(prepare('S03-01', 'reconcile'), prepare('S04-01', 'collect'), prepare('S05-01', 'request'));
  const opened = projectRun(events);
  assert.equal(opened.taxPreparation.actions.length, 0);
  assert.equal(opened.taxPreparation.records.length, 3);
  assert.match(opened.taxPreparation.records[0].message, /Einzelunternehmens/);
  assert.doesNotMatch(opened.taxPreparation.records[0].message, /beide Varianten/);
  assert.ok(opened.taxPreparation.records.every(row => row.amountCents === null && row.paymentStatus === 'PENDING'));
  assert.ok(opened.taxPreparation.records[2].sourceId.startsWith('PERSONAL:'));
  assert.throws(() => projectRun([...events, prepare('S05-01', 'request')]), /offener Betriebsbeleg/);
  for (const key of ['balances', 'effects', 'finance', 'vat', 'closes']) assert.deepEqual(opened[key], baseline[key]);
  assert.deepEqual((await importRun(await exportRun(events))).projection, opened);
});
