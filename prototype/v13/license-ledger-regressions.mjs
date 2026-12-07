import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger, vatReturns } from './ledger.mjs';

const licenseId = 'V13-LIZ-ERWERB-01';
const bill = { id: 'LIZ-RE:' + licenseId, kind: 'license-invoice', orderId: null,
  day: 4, validThroughDay: 10, licenseId, invoiceId: 'LR-LIZ-001', amount: 16000 };
const payment = { id: 'ZAHLUNG:' + bill.id, kind: 'operating-payment', orderId: null,
  invoiceId: bill.id, amount: 19040, day: 8 };

function reject(ledger, event, pattern) {
  const snapshot = structuredClone(ledger);
  assert.throws(() => applyFinancialEffects(ledger, [event]), pattern);
  assert.deepEqual(ledger, snapshot);
}

test('V13-I16: Lizenzrechnung bucht 160 Euro Lizenzaufwand und 30,40 Euro Vorsteuer vor der Vollzahlung', () => {
  const start = createLedger({ regularVat: true });
  const billed = applyFinancialEffects(start, [bill]);
  assert.equal(billed.balances.bank, start.balances.bank);
  assert.equal(billed.balances.licenseExpense, 16000);
  assert.equal(billed.balances.inputVat, 3040);
  assert.equal(billed.balances.overheadPayable, -19040);
  assert.deepEqual(billed.overhead[bill.id].license, { licenseId, sourceId: 'V7-LIZ-ERWERB-01',
    invoiceId: bill.invoiceId, validThroughDay: bill.validThroughDay, netCents: 16000 });
  assert.equal(billed.journal.at(-1).documentId, bill.invoiceId);
  assert.equal(billed.overhead[bill.id].paidDay, null);
  const closed = closeLedgerMonth(billed, '2027-01');
  assert.equal(closed.months[0].licenseExpenseCents, 16000);
  assert.equal(closed.months[0].overheadPayableCents, 19040);
  assert.deepEqual(vatReturns(closed).map(row => [row.period, row.inputCents, row.outputCents]), [['2027-01', 3040, 0]]);

  const paid = closeLedgerMonth(applyFinancialEffects(closed, [{ ...payment, day: 31 }]), '2027-02');
  assert.equal(paid.balances.bank, start.balances.bank - 19040);
  assert.equal(paid.balances.overheadPayable, 0);
  assert.equal(paid.balances.inputVat, 3040);
  assert.equal(paid.balances.licenseExpense, 16000);
  for (const account of ['material', 'finished', 'cogs', 'machineAssets', 'outputVat', 'revenue']) assert.equal(paid.balances[account], 0);
  assert.equal(paid.overhead[bill.id].paidDay, 31);
  assert.deepEqual(paid.months[0], closed.months[0]);
  assert.equal(paid.months[1].reconciliation, 'PASS');
  assert.equal(paid.months[1].licenseExpenseCents, 0);
  assert.equal(paid.months[1].overheadPayableCents, 0);
});

test('V13-I16: Lizenz-OP sperrt Dubletten, falsche Periode und eine Zahlung ohne Deckung', () => {
  const start = createLedger({ regularVat: true, openingBankCents: 19039 });
  reject(start, { ...bill, day: 28, validThroughDay: 34 }, /offenen Periode/);
  reject(start, { ...bill, invoiceId: undefined }, /ausdrückliche Rechnungskennung/);
  reject(start, { ...bill, amount: 19040 }, /befristeten Inlandsfall/);
  reject(createLedger(), bill, /befristeten Inlandsfall/);
  const billed = applyFinancialEffects(start, [bill]);
  assert.equal(billed.balances.overheadPayable, -19040);
  reject(billed, bill, /bereits gebucht/);
  reject(billed, payment, /Bankguthaben/);
  reject(billed, { ...payment, amount: 19039 }, /genau den offenen Betriebskostenbeleg/);
  reject(start, payment, /genau den offenen Betriebskostenbeleg/);
  const liquid = applyFinancialEffects(createLedger({ regularVat: true }), [bill, payment]);
  reject(liquid, { ...payment, id: 'DOPPELTE-ZAHLUNG' }, /genau den offenen Betriebskostenbeleg/);
  const tampered = structuredClone(liquid);
  tampered.journal.at(1).lines[0].account = 'trainingExpense';
  assert.throws(() => closeLedgerMonth(tampered, '2027-01'), /Lizenzrechnung/);
});
