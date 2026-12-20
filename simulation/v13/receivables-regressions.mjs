import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger, receivableStatus, vatReturns } from './ledger.mjs';
import { allocatedTaxCents } from './receivables.mjs';

test('V13-D0256: Umsatzsteuer bei Teilausfall und späterer Vereinnahmung folgt dem Originalbeleg', () => {
  const writeOff = allocatedTaxCents(11900, 1900, 0, 5950);
  assert.equal(writeOff, 950);
  const recovery = allocatedTaxCents(5950, writeOff, 0, 2380);
  assert.equal(recovery, 380);
  assert.equal(allocatedTaxCents(5950, writeOff, 2380, 3570), 570);
  assert.equal(allocatedTaxCents(11900, 1900, 5950, 5950), 950);
});

test('V13-D0256: Splitbuchungen gleichen den Centrest aus und sperren Überbeträge', () => {
  let total = 0;
  let previous = 0;
  for (const gross of [1, 1, 1, 1, 1, 2, 1, 3]) {
    const tax = allocatedTaxCents(11, 2, previous, gross);
    assert.ok(tax >= 0 && tax <= gross);
    total += tax;
    previous += gross;
  }
  assert.equal(total, 2);
  assert.throws(() => allocatedTaxCents(11, 2, 10, 2), /überschreitet/);
  assert.throws(() => allocatedTaxCents(11, 2, 0, 0), /ungültige Centwerte/);
  assert.throws(() => allocatedTaxCents(11, 12, 0, 1), /ungültige Centwerte/);
  assert.throws(() => allocatedTaxCents(11, 2, -1, 1), /ungültige Centwerte/);
  assert.equal(allocatedTaxCents(Number.MAX_SAFE_INTEGER, 1900, 0, Number.MAX_SAFE_INTEGER), 1900);
});

test('V13-D0256: Hauptbuch und Monatsabschlüsse trennen Restforderung, Ausfall und Wiedervereinnahmung', () => {
  const orderId = 'O-FALL';
  const invoiceId = 'RECHNUNG-FALL';
  const effect = (id, kind, day, amount, evidence = {}) => ({ id, kind, day, amount, orderId, ...evidence });
  const evidence = (kind, proofId, day, amount, fields = {}) =>
    effect(kind + ':' + proofId, kind, day, amount, { invoiceId, proofId, ...fields });
  const january = closeLedgerMonth(applyFinancialEffects(createLedger({ regularVat: true }), [
    effect('LAGER-FALL', 'purchase-receipt', 4, 2000),
    effect('FERTIG-FALL', 'production-cost', 8, 2000, { materialAmount: 2000, laborAmount: 0 }),
    effect('LEISTUNG-FALL', 'taxable-performance', 10, 10000, { performanceId: 'VERSAND-FALL' }),
    effect('RE-FALL', 'customer-invoice', 10, 10000, { invoiceId }),
  ]), '2027-01');
  assert.equal(january.balances.receivable, 11900);
  const writeOff = evidence('customer-write-off', 'AUSFALL-1', 35, 5950, { reason: 'documented-uncollectible' });
  assert.throws(() => applyFinancialEffects(january, [{ ...writeOff, day: 30 }]), /Buchungsmonat ist bereits abgeschlossen/);
  assert.throws(() => applyFinancialEffects(january, [{ ...writeOff, reason: 'overdue' }]), /Uneinbringlichkeitsnachweis/);
  assert.throws(() => applyFinancialEffects(january, [{ ...writeOff, invoiceId: 'FREMDE-RECHNUNG' }]),
    /passende Rechnung/);
  const fullyWrittenOff = applyFinancialEffects(january, [{ ...writeOff, amount: 11900 }]);
  assert.equal(fullyWrittenOff.balances.receivable, 0);
  assert.equal(fullyWrittenOff.balances.receivableLoss, 10000);
  assert.equal(fullyWrittenOff.balances.bank, january.balances.bank);
  assert.equal(closeLedgerMonth(fullyWrittenOff, '2027-02').months[1].receivableCents, 0);
  const impaired = applyFinancialEffects(january, [writeOff]);
  assert.equal(impaired.balances.bank, january.balances.bank);
  assert.equal(impaired.balances.receivableLoss, 5000);
  assert.equal(impaired.balances.receivable, 5950);
  assert.equal(receivableStatus(impaired, orderId, 35).writtenOffCents, 5950);
  assert.throws(() => applyFinancialEffects(impaired, [writeOff]), /bereits gebucht/);
  assert.throws(() => applyFinancialEffects(impaired, [
    evidence('customer-recovery', writeOff.proofId, 35, 100, { writeOffId: writeOff.id }),
  ]), /eindeutigen Nachweis/);
  assert.throws(() => applyFinancialEffects(impaired, [
    evidence('customer-write-off', 'AUSFALL-ZU-HOCH', 35, 5951, { reason: 'documented-uncollectible' }),
  ]), /offenen Rechnungsbetrag/);
  const february = closeLedgerMonth(impaired, '2027-02');
  assert.equal(february.months[1].receivableCents, 5950);
  assert.equal(vatReturns(february)[1].payableCents, -950);

  const refund = (kind, id) => ({ id, kind, day: 59, amount: 950, period: '2027-02', orderId: null });
  const refundPayment = refund('vat-refund', 'REFUND-02');
  assert.throws(() => applyFinancialEffects(february, [refundPayment]), /Zustimmung/);
  const refunded = applyFinancialEffects(february, [refund('vat-refund-approval', 'OK-02'), refundPayment]);
  assert.equal(refunded.balances.bank - february.balances.bank, 950);
  assert.ok(refunded.journal.at(-1).lines.every(row => row.debitCents >= 0 && row.creditCents >= 0));
  const recovery = evidence('customer-recovery', 'BANK-TEIL-1', 60, 2380, { writeOffId: writeOff.id });
  const partlyRecovered = applyFinancialEffects(refunded, [recovery]);
  assert.equal(partlyRecovered.balances.bank - refunded.balances.bank, 2380);
  assert.equal(partlyRecovered.balances.receivableLoss, 3000);
  assert.equal(partlyRecovered.balances.receivable, 5950);
  assert.equal(receivableStatus(partlyRecovered, orderId, 60).recoveredCents, 2380);
  assert.throws(() => applyFinancialEffects(partlyRecovered, [
    evidence('customer-recovery', 'BANK-FALSCH', 61, 3571, { writeOffId: writeOff.id }),
  ]), /abgeschriebenen Rest/);
  const paid = applyFinancialEffects(partlyRecovered, [evidence('customer-part-payment', 'BANK-REST', 61, 5950)]);
  const march = closeLedgerMonth(paid, '2027-03');
  assert.equal(march.months[2].receivableCents, 0);
  assert.equal(vatReturns(march)[2].payableCents, 380);
  assert.deepEqual(march.months.slice(0, 2), february.months);
  assert.equal(receivableStatus(march, orderId, 61).paidCents, 5950);
});
