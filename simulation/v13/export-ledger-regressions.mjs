import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger, receivableStatus, vatReturns } from './ledger.mjs';

const orderId = 'O001';
const receipt = { id: 'O001:purchase-receipt', kind: 'purchase-receipt', orderId, day: 1,
  amount: 40000, movementId: 'L-O001-receipt' };
const supplier = { id: 'O001:supplier-invoice', kind: 'supplier-invoice', orderId, day: 1,
  amount: 40000, invoiceId: 'LR-O001' };
const production = { id: 'O001:production-cost', kind: 'production-cost', orderId, day: 8,
  amount: 40000, materialAmount: 40000, laborAmount: 0, movementId: 'L-O001-consume', units: 4 };
const paidSupplier = { id: 'O001:supplier-payment', kind: 'supplier-payment', orderId, day: 10,
  amount: 47600, invoiceId: 'LR-O001' };
const invoice = { id: 'O001:export-invoice', kind: 'export-invoice', orderId, day: 30,
  amount: 84001, invoiceId: 'R-O001', chfCents: 80001, proofId: 'AV-CH-O001', performanceDay: 29, units: 4 };
const payment = { id: 'O001:export-payment', kind: 'export-payment', orderId, invoiceId: 'R-O001',
  chfCents: 80001 };
const prepare = (regularVat = true) => applyFinancialEffects(createLedger({ regularVat }),
  [receipt, supplier, production, paidSupplier]);

for (const example of [{ title: 'Kursverlust', day: 46, bank: 80001, loss: 4000, gain: 0 },
  { title: 'Kursgewinn', day: 45, bank: 88001, loss: 0, gain: 4000 }]) {
  test('V13-I19 CH: Ausfuhr mit ' + example.title + ' gleicht Rechnung, Bank und Monatsabschluss ab', () => {
    const billed = applyFinancialEffects(prepare(), [{ ...invoice, paymentDay: example.day }]);
    assert.deepEqual([billed.balances.receivable, billed.balances.exportRevenue, billed.balances.revenue],
      [84001, -84001, 0]);
    assert.equal(billed.balances.finished, 0);
    assert.equal(billed.balances.cogs, 40000);
    assert.equal(billed.balances.outputVat, 0);
    assert.equal(billed.balances.inputVat, 7600);
    assert.equal(receivableStatus(billed, orderId, 30).outstandingChfCents, 80001);
    const january = closeLedgerMonth(billed, '2027-01');
    const before = january.months[0];
    assert.equal(before.bankClosingCents, 952400);
    assert.equal(before.receivableCents, 84001);
    assert.equal(before.exportRevenueCents, 84001);
    assert.equal(before.revenueCents, 84001);
    assert.equal(before.cogsCents, 40000);
    assert.deepEqual(vatReturns(january).map(row => [row.inputCents, row.outputCents]), [[7600, 0]]);

    const settled = applyFinancialEffects(january, [{ ...payment, day: example.day, amount: example.bank }]);
    assert.equal(settled.balances.receivable, 0);
    assert.equal(receivableStatus(settled, orderId, example.day).paidEurCents, example.bank);
    const closed = closeLedgerMonth(settled, '2027-02');
    const after = closed.months[1];
    assert.deepEqual(closed.months[0], before);
    assert.deepEqual([after.bankMovementCents, after.bankClosingCents, after.receivableCents, after.reconciliation],
      [example.bank, 952400 + example.bank, 0, 'PASS']);
    assert.deepEqual([after.revenueCents, after.cogsCents, after.fxGainCents, after.fxLossCents],
      [0, 0, example.gain, example.loss]);
    assert.equal(after.totalDebitCents, after.totalCreditCents);
  });
}

test('V13-I19 CH: fehlt Nachweis, Menge, Kurs oder Fälligkeit, bleibt das Hauptbuch atomar unverändert', () => {
  const opening = prepare();
  const bill = { ...invoice, paymentDay: 46 };
  const reject = (ledger, event, pattern) => {
    const before = structuredClone(ledger);
    assert.throws(() => applyFinancialEffects(ledger, [event]), pattern);
    assert.deepEqual(ledger, before);
  };
  reject(opening, { ...bill, proofId: '' }, /Ausfuhrnachweis/);
  reject(opening, { ...bill, proofId: 'AV-CH-O002' }, /Ausfuhrnachweis/);
  reject(opening, { ...bill, units: 5 }, /Ausfuhrnachweis/);
  reject(opening, { ...bill, performanceDay: 7 }, /Ausfuhrnachweis/);
  reject(opening, { ...bill, day: 32 }, /offene Periode/);
  reject(opening, { ...bill, amount: 84000 }, /EUR-Gegenwert/);
  reject(prepare(false), bill, /Ausfuhrnachweis/);
  const booked = applyFinancialEffects(opening, [bill]);
  reject(booked, { ...bill, id: 'other-export-invoice' }, /Rechnungskennung/);
  reject(booked, { ...payment, amount: 88001, day: 46 }, /Bankkurs/);
  reject(booked, { ...payment, amount: 80001, day: 45 }, /Zahlungstag/);
  reject(booked, { ...payment, amount: 80001, day: 46, chfCents: 80000 }, /Ausfuhrrechnung/);
  reject(booked, { ...payment, day: 46, kind: 'customer-payment', amount: 84001 }, /offenen Bruttorechnungsbetrag/);
  reject(booked, { ...payment, day: 46, kind: 'customer-write-off', amount: 84001 }, /Forderungsvorgang/);
  const settled = applyFinancialEffects(booked, [{ ...payment, day: 46, amount: 80001 }]);
  reject(settled, { ...payment, id: 'second-export-payment', day: 46, amount: 80001 }, /offene Ausfuhrrechnung/);

  const changed = structuredClone(settled);
  changed.journal.at(-1).lines.at(-1).account = 'marketingExpense';
  assert.throws(() => closeLedgerMonth(closeLedgerMonth(changed, '2027-01'), '2027-02'), /Ausfuhrbeleg/);
});
