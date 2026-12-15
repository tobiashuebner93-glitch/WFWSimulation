import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

test('V13-I16: eigenes V7-Herstellungsrecht bindet Angebot, Annahme und Laufzeit', async () => {
  const action = value => ({ domain: 'manufacturing-license-grant', action: value });
  const clock = { domain: 'clock', action: 'next-day' };
  const opening = [garageStart];
  assert.throws(() => projectRun([...opening, action('accept')]), /offenes Angebot/);
  const offered = [...opening, action('offer')];
  assert.equal(projectRun(offered).ownRightOffer.status, 'offered');
  const accepted = [...offered, ...Array(6).fill(clock), action('accept')];
  const state = projectRun(accepted);
  const control = projectRun(accepted.slice(0, -1));
  assert.equal(state.ownRightOffer.contract.offerId, control.ownRightOffer.id);
  assert.equal(state.ownRightOffer.contract.sourceId, 'V7-LIZ-EINRAEUMUNG-01');
  assert.equal(state.ownRightOffer.contract.maxUnits, 20);
  assert.equal(state.ownRightOffer.contract.lastDay - state.ownRightOffer.contract.firstDay, 13);
  assert.deepEqual(state.balances, control.balances);
  assert.deepEqual(state.manufacturingLicense, control.manufacturingLicense);
  assert.throws(() => projectRun([...accepted, action('accept')]), /offenes Angebot/);
  const expired = [...offered, ...Array(7).fill(clock)];
  assert.equal(projectRun(expired).ownRightOffer.status, 'expired');
  assert.throws(() => projectRun([...expired, action('accept')]), /offenes Angebot/);
  assert.deepEqual((await importRun(await exportRun(accepted))).projection, state);
});

const clock = { domain: 'clock', action: 'next-day' };
const accept = { domain: 'manufacturing-license', action: 'accept' };
const payableId = 'LIZ-RE:V13-LIZ-ERWERB-01';
const payment = { domain: 'finance', action: 'pay-cost:' + payableId };

function advance(events, date) {
  const history = [...events];
  while (projectRun(history).date < date) history.push(clock);
  return history;
}

test('V13-I16: eigenes Herstellungsrecht bucht Modellvergütung und Zahlung in getrennten Perioden', async () => {
  const action = value => ({ domain: 'manufacturing-license-grant', action: value });
  const offered = [...advance([garageStart], '2027-01-14'), action('offer')];
  const accepted = [...advance(offered, '2027-01-18'), action('accept')];
  const through = advance(accepted, '2027-01-31');
  const before = projectRun(through);
  assert.equal(before.ownRightOffer.invoice, null);
  assert.throws(() => projectRun([...through, action('receive-payment')]), /offene Lizenzrechnung/);
  const issued = [...through, clock];
  const invoiced = projectRun(issued);
  const control = projectRun([...through.filter(item => item !== accepted.at(-1)), clock]);
  assert.equal(invoiced.ownRightOffer.invoice.netCents, 24_000);
  assert.equal(invoiced.ownRightOffer.invoice.taxCents, 4_560);
  assert.equal(invoiced.ownRightOffer.invoice.grossCents, 28_560);
  assert.equal(invoiced.ownRightOffer.invoice.day, 30);
  assert.equal(invoiced.balances.receivable - before.balances.receivable, 28_560);
  assert.equal(invoiced.balances.bank, control.balances.bank);
  assert.equal(invoiced.balances.licenseExpense, before.balances.licenseExpense);
  assert.deepEqual(invoiced.operations.inventory, before.operations.inventory);
  assert.equal(invoiced.closes.at(-1).period, '2027-01');
  assert.equal(invoiced.closes.at(-1).receivableCents, 28_560);
  assert.equal(invoiced.vat.find(row => row.period === '2027-01').outputCents, 4_560);
  const paid = [...issued, action('receive-payment')];
  const settled = projectRun(paid);
  assert.equal(settled.balances.bank - invoiced.balances.bank, 28_560);
  assert.equal(settled.balances.receivable, 0);
  assert.equal(settled.ownRightOffer.payment.day, 31);
  assert.equal(settled.balances.revenue, invoiced.balances.revenue);
  assert.equal(settled.balances.outputVat, invoiced.balances.outputVat);
  assert.throws(() => projectRun([...paid, action('receive-payment')]), /offene Lizenzrechnung/);
  const february = advance(paid, '2027-03-01');
  const closed = projectRun(february);
  assert.equal(closed.closes.at(-1).receivableCents, 0);
  assert.equal(closed.vat.find(row => row.period === '2027-02').outputCents, 0);
  assert.deepEqual((await importRun(await exportRun(february))).projection, closed);
});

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
