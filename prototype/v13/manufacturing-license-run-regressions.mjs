import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const accept = { domain: 'manufacturing-license', action: 'accept' };
const payableId = 'LIZ-RE:V13-LIZ-ERWERB-01';
const payment = { domain: 'finance', action: 'pay-cost:' + payableId };

function advance(events, date) {
  const history = [...events];
  while (projectRun(history).date < date) history.push(clock);
  return history;
}

test('V13-I16: Lizenzrechnung, Nutzungsrecht und Zahlung teilen einen Beleg im laufenden Spiel', async () => {
  const start = advance([garageStart], '2027-01-21');
  const opening = projectRun(start);
  const issued = [...start, accept];
  const accepted = projectRun(issued);
  const { contract } = accepted.manufacturingLicense;
  assert.deepEqual([contract.firstDay, contract.lastDay, contract.maxUnits], [20, 26, 12]);
  assert.equal(accepted.manufacturingLicense.payableId, payableId);
  assert.equal(accepted.operatingPayables.find(row => row.id === payableId).license.invoiceId, contract.feeProofId);
  assert.equal(accepted.balances.bank, opening.balances.bank);
  assert.equal(accepted.balances.inputVat - opening.balances.inputVat, 3040);
  assert.equal(accepted.balances.licenseExpense, 16000);
  assert.equal(accepted.balances.overheadPayable - opening.balances.overheadPayable, -19040);
  assert.throws(() => projectRun([...issued, accept]), /einmalige Fertigungslizenz/);

  const rollover = advance(issued, '2027-02-01');
  const before = projectRun(rollover);
  assert.equal(before.closes[0].reconciliation, 'PASS');
  assert.equal(before.closes[0].licenseExpenseCents, 16000);
  const booked = [...rollover, payment];
  const paid = projectRun(booked);
  assert.deepEqual(paid.closes, before.closes);
  assert.equal(before.balances.bank - paid.balances.bank, 19040);
  assert.equal(paid.balances.overheadPayable - before.balances.overheadPayable, 19040);
  assert.equal(paid.operatingPayables.find(row => row.id === payableId).paidDay, paid.day);
  assert.equal(paid.effects.filter(row => row.kind === 'license-invoice').length, 1);
  assert.throws(() => projectRun([...booked, payment]));
  assert.deepEqual((await importRun(await exportRun(booked))).projection, paid);
});

test('V13-I16: Sieben Tage über den Monatswechsel erzeugen keinen Rechnungsbeleg', () => {
  const history = advance([garageStart], '2027-01-26');
  assert.equal(projectRun(history).manufacturingLicense.quote, null);
  assert.throws(() => projectRun([...history, accept]), /Monatsperiode/);
  assert.equal(projectRun(history).effects.some(row => row.kind === 'license-invoice'), false);
});
