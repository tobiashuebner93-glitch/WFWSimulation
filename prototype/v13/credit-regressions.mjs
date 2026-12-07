import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCredit, drawCredit, repayCredit, accrueCreditDay, closeCreditMonth, refreshCreditLimit, creditView, addCreditRate,
} from './credit.mjs';
import { applyFinancialEffects, createLedger, closeLedgerMonth } from './ledger.mjs';

const assumed = (fromDay, mroBps) => ({ fromDay, mroBps, source: 'Ausdrücklicher synthetischer Testwert' });
function accrueThrough(credit, day) {
  for (let offset = credit.lastAccruedDay + 1; offset <= day; offset++) credit = accrueCreditDay(credit, offset);
  return credit;
}
const drawRequest = { id: 'DISPO-TEST-1', day: 14, bankCents: 40000, invoiceId: 'SUP-42', orderId: 'ORDER-42',
  invoiceGrossCents: 60000, dueDay: 14, requestedCents: 20000 };
const incoming = { kind: 'customer-payment', id: 'CASH-ORDER-8', orderId: 'ORDER-8', invoiceId: 'INV-8', amount: 14000, day: 20 };

test('D-0123–D-0126: Öffnung, mechanischer Fehlbetrag, manuelle Entscheidung und automatische Rückführung', () => {
  const opening = accrueThrough(createCredit(), 13);
  assert.deepEqual(creditView(opening).limitEvidence[0], {
    day: 0, basisPeriod: 'opening', balanceSheetCents: 1000000, limitCents: 100000,
  });
  assert.throws(() => drawCredit(opening, { ...drawRequest, requestedCents: 19999 }), /genauen positiven Fehlbetrag/);
  assert.throws(() => drawCredit(opening, { ...drawRequest, bankCents: 60000, requestedCents: 0 }), /genauen positiven Fehlbetrag/);
  assert.throws(() => drawCredit(opening, { ...drawRequest, dueDay: 15 }), /fällige offene Lieferantenrechnung/);
  assert.throws(() => drawCredit(opening, { ...drawRequest, invoiceGrossCents: 140001, requestedCents: 100001 }), /Disporahmen reicht/);
  assert.throws(() => drawCredit(opening, { ...drawRequest, otherDebtCents: 80001 }), /Disporahmen reicht/);
  assert.equal(drawCredit(opening, { ...drawRequest, otherDebtCents: 80000 }).credit.principalCents, 20000);
  const drawn = drawCredit(opening, drawRequest);
  assert.deepEqual(drawn.effect, { id: 'DISPO-TEST-1', kind: 'credit-draw', amount: 20000, orderId: 'ORDER-42', invoiceId: 'SUP-42', day: 14 });
  const beforeReceipt = accrueThrough(drawn.credit, 19);
  const repaid = repayCredit(beforeReceipt, incoming);
  assert.equal(repaid.effect.amount, 14000);
  assert.equal(repaid.effect.receiptId, incoming.id);
  assert.equal(repaid.credit.principalCents, 6000);
  assert.equal(creditView(repaid.credit).availableCents, 94000);
  assert.throws(() => repayCredit(repaid.credit, incoming), /bereits verarbeitet/);
  assert.equal(creditView(opening).principalCents, 0);
});

test('Actual/365 gebündelt rundet erst am Monatsende und teilt den Zins am Wirktag auf', () => {
  const opening = accrueThrough(createCredit({ mroSchedule: [assumed(0, 200), assumed(20, 300)] }), 13);
  assert.throws(() => drawCredit(opening, { ...drawRequest, otherDebtCents: 80001 }), /Disporahmen reicht/);
  assert.equal(drawCredit(opening, { ...drawRequest, otherDebtCents: 80000 }).credit.principalCents, 20000);
  const drawn = drawCredit(opening, drawRequest);
  const beforeReceipt = accrueThrough(drawn.credit, 19);
  const repaid = repayCredit(beforeReceipt, incoming);
  const end = accrueThrough(repaid.credit, 30);
  // 6 × 20,000 × 750 + 11 × 6,000 × 850 = 146,100,000 / 3,650,000 cents.
  const closed = closeCreditMonth(end, 30, 100000);
  assert.equal(closed.credit.months[0].numerator, '146100000');
  assert.equal(closed.credit.months[0].interestCents, 40);
  assert.equal(closed.credit.months[0].accruals[6].rateBps, 850);
  assert.deepEqual(closed.effect, { id: 'credit-interest:2027-01', kind: 'credit-interest-charge',
    amount: 40, orderId: null, day: 30, period: '2027-01' });
  assert.throws(() => closeCreditMonth(closed.credit, 30, 100000), /letzten Tag des offenen Monats/);
  assert.equal(closeCreditMonth(end, 30, 39).credit.months[0].status, 'UNFUNDED');
});

test('Fehlender Satz, Nullsaldo, negative Monatszinsgutschrift und exakte halbe Cent bleiben getrennt', () => {
  const base = accrueThrough(createCredit(), 13);
  const pending = closeCreditMonth(accrueThrough(drawCredit(base, drawRequest).credit, 30), 30, 20000);
  assert.equal(pending.credit.months[0].status, 'PENDING');
  assert.equal(pending.credit.months[0].missingDays.length, 17);
  assert.equal(pending.effect, null);
  const zero = closeCreditMonth(accrueThrough(createCredit(), 30), 30, 0);
  assert.equal(zero.credit.months[0].status, 'CLOSED');
  assert.equal(zero.credit.months[0].interestCents, 0);
  assert.equal(zero.effect, null);
  const before = accrueThrough(createCredit({ mroSchedule: [assumed(0, -600)] }), 29);
  const boundary = { ...drawRequest, day: 30, dueDay: 30, bankCents: 0, invoiceGrossCents: 36500, requestedCents: 36500 };
  const negative = closeCreditMonth(accrueCreditDay(drawCredit(before, boundary).credit, 30), 30, 0);
  assert.equal(negative.credit.months[0].numerator, '-1825000');
  assert.equal(negative.credit.months[0].interestCents, -1);
  assert.equal(negative.effect.kind, 'credit-interest-credit');
  assert.equal(negative.effect.amount, 1);
});

test('Quartalsrahmen beruht erst ab April auf März und reduziert eine bestehende Hauptschuld nicht', () => {
  const initial = accrueThrough(createCredit({ mroSchedule: [assumed(0, 200)] }), 13);
  let current = drawCredit(initial, drawRequest).credit;
  for (const monthEnd of [30, 58, 89]) {
    const end = accrueThrough(current, monthEnd);
    current = closeCreditMonth(end, monthEnd, 100000).credit;
  }
  assert.throws(() => accrueCreditDay(current, 90), /neue Quartalsrahmen/);
  assert.throws(() => refreshCreditLimit(current, 90, { priorClosingPeriod: '2027-02', balanceSheetCents: 100000 }),
    /vorherigen Quartals/);
  const reset = refreshCreditLimit(current, 90, { priorClosingPeriod: '2027-03', balanceSheetCents: 100005 });
  assert.equal(creditView(reset).limitCents, 10000);
  assert.equal(creditView(reset).overLimitCents, 10000);
  assert.equal(creditView(reset).availableCents, 0);
  assert.equal(reset.principalCents, 20000);
  assert.throws(() => refreshCreditLimit(reset, 90, { priorClosingPeriod: '2027-03', balanceSheetCents: 200000 }), /einmal je Folgequartal/);
  assert.doesNotThrow(() => accrueCreditDay(reset, 90));
});

test('Hauptbuch: Dispoabruf und unmittelbare Vollzahlung sind atomar, Kundeneingang tilgt und Zins wird abgeschlossen', () => {
  const effect = (orderId, kind, day, amount, extra = {}) => ({ id: orderId + ':' + kind, kind, amount, day, orderId, ...extra });
  const supplier = 'ORDER-42';
  const client = 'ORDER-8';
  const prior = applyFinancialEffects(createLedger({ openingBankCents: 6000 }), [
    effect(supplier, 'purchase-receipt', 0, 10000),
    effect(supplier, 'supplier-invoice', 0, 10000, { invoiceId: 'SUP-42' }),
    effect(client, 'production-cost', 0, 10, { materialAmount: 0, laborAmount: 10 }),
    effect(client, 'customer-invoice', 0, 7000, { invoiceId: 'INV-8' }),
  ]);
  const credit = accrueThrough(createCredit({ openingBalanceSheetCents: 100000 }), 13);
  const draw = drawCredit(credit, { ...drawRequest, bankCents: 6000, invoiceGrossCents: 11900, requestedCents: 5900 });
  const payment = effect(supplier, 'supplier-payment', 14, 11900, { invoiceId: 'SUP-42' });
  assert.throws(() => applyFinancialEffects(prior, [draw.effect]), /zugeordneten sofortigen Vollzahlung/);
  const drawn = applyFinancialEffects(prior, [draw.effect, payment]);
  assert.equal(drawn.balances.bank, 0);
  assert.equal(drawn.balances.creditPrincipal, -5900);
  const receipt = effect(client, 'customer-payment', 20, 8330, { invoiceId: 'INV-8' });
  const repay = repayCredit(accrueThrough(draw.credit, 19), receipt);
  assert.throws(() => applyFinancialEffects(drawn, [repay.effect]), /eindeutigen Kundeneingang/);
  const paid = applyFinancialEffects(drawn, [receipt, repay.effect]);
  assert.equal(paid.balances.bank, 2430);
  assert.equal(paid.balances.creditPrincipal, 0);
  const closeEffect = { id: 'credit-interest:2027-01', kind: 'credit-interest-charge', amount: 50, day: 30, orderId: null, period: '2027-01' };
  const monthly = closeLedgerMonth(applyFinancialEffects(paid, [closeEffect]), '2027-01').months[0];
  assert.equal(monthly.bankClosingCents, 2380);
  assert.equal(monthly.creditInterestExpenseCents, 50);
  assert.equal(monthly.creditInterestIncomeCents, 0);
  assert.equal(monthly.balanceSheetCents, 14280);
  assert.equal(monthly.reconciliation, 'PASS');
  assert.throws(() => applyFinancialEffects(paid, [{ ...closeEffect, day: 29 }]), /letzten Kalendertag/);
});

test('Ein späterer Modell-Leitzins wirkt erst ab dem offenen Wirktag auf den gezogenen Dispo', () => {
  const opening = accrueThrough(createCredit({ mroSchedule: [assumed(0, 265)] }), 13);
  assert.throws(() => drawCredit(opening, { ...drawRequest, otherDebtCents: 80001 }), /Disporahmen reicht/);
  assert.equal(drawCredit(opening, { ...drawRequest, otherDebtCents: 80000 }).credit.principalCents, 20000);
  const drawn = drawCredit(opening, drawRequest);
  const before = accrueThrough(drawn.credit, 19);
  assert.throws(() => addCreditRate(before, 19, 290, 'V13-Test'), /offenen aktuellen Betriebstag/);
  const revised = addCreditRate(before, 20, 290, 'V13-Test');
  assert.equal(creditView(revised).annualRateBps, 840);
  const after = accrueCreditDay(revised, 20);
  assert.equal(after.activeMonth.accruals.at(-2).rateBps, 815);
  assert.equal(after.activeMonth.accruals.at(-1).rateBps, 840);
  assert.equal(after.activeMonth.accruals.at(-1).principalCents, 20000);
  assert.deepEqual(after.activeMonth.accruals.slice(0, -1), before.activeMonth.accruals);
});
