import assert from 'node:assert/strict';
import test from 'node:test';
import { financePlan } from './finance.mjs';
import { compareInvestmentQuality, rollingFinancePlan, compareFinancingQuality, compareFinancingPayments } from './finance-quality.mjs';

const sum = list => list.reduce((total, value) => total + value, 0);

test('O1 · vier gleich ausgelastete Wege, vergleichbare Annuität, Sensitivitäten und belegter Rangwechsel', () => {
  const compared = compareInvestmentQuality();
  assert.equal(compared.alternatives.length, 4);
  assert.ok(compared.alternatives.every(row => row.comparable));
  assert.equal(new Set(compared.alternatives.map(row => row.serviceYears)).size, 2);
  assert.equal(compared.sensitivity.length, 3);
  assert.deepEqual(compared.sensitivity.map(row => row.type), ['quantity', 'discount', 'residual']);
  assert.ok(compared.sensitivity.every(row => row.ranking.length === 4));
  const { previousQuantity, quantity, previousId, nextId, displacedEquivalentCents, nextEquivalentCents } = compared.threshold;
  assert.equal(compareInvestmentQuality({ quantity: previousQuantity }).recommendedId, previousId);
  assert.equal(compareInvestmentQuality({ quantity }).recommendedId, nextId);
  assert.equal(quantity - previousQuantity, 1);
  assert.ok(nextEquivalentCents > displacedEquivalentCents);
  const extended = compared.alternatives.find(row => row.id === 'automation');
  assert.equal(extended.paymentSeries.length, 8);
  assert.ok(extended.amortizationYears > 0);
  assert.equal(rollingFinancePlan({ machine: 'automation' }).capital.purchaseCents, extended.purchaseCents);
});

test('O2 · Szenarien und separat schaltbare Störungen, Zahlungen und GuV auf derselben Datenbasis', () => {
  const baseline = rollingFinancePlan();
  const chance = rollingFinancePlan({ scenario: 'chance' });
  const stress = rollingFinancePlan({ scenario: 'stress' });
  const delayed = rollingFinancePlan({ delayedReceipts: true });
  const extra = rollingFinancePlan({ extraCosts: true });
  const both = rollingFinancePlan({ delayedReceipts: true, extraCosts: true });
  for (const { periods, offer } of [baseline, chance, stress, delayed, extra, both]) {
    assert.equal(periods.length, 12);
    for (const [index, row] of periods.entries()) {
      if (index) assert.equal(periods[index - 1].endingBankCents, row.openingBankCents);
      assert.equal(row.openingBankCents + row.receiptsCents - row.paymentsCents, row.endingBankCents);
      assert.equal(row.revenueCents - row.variableCostCents - row.fixedCostCents, row.resultCents);
      assert.equal(offer.schedule[index].date, row.closeDate);
    }
  }
  assert.equal(baseline.eligible, true);
  assert.equal(stress.eligible, false);
  assert.ok(chance.periods[0].quantity > baseline.periods[0].quantity);
  assert.ok(stress.periods[0].resultCents > 0 && stress.financingGapCents > 0);
  const results = plan => plan.periods.map(row => row.resultCents);
  const receipts = plan => plan.periods.map(row => row.receiptsCents);
  assert.deepEqual(results(baseline), results(delayed));
  assert.deepEqual(receipts(baseline), receipts(extra));
  assert.deepEqual(results(extra), results(both));
  assert.deepEqual(receipts(delayed), receipts(both));
  assert.ok(extra.periods[0].resultCents < baseline.periods[0].resultCents);
  assert.ok(delayed.periods[0].receiptsCents < baseline.periods[0].receiptsCents);
  assert.equal(stress.lowestBankDate.slice(0, 7), '2027-03');
  const sameLoan = financePlan({ machine: 'compact', scenario: 'base', financing: 'loan' }).offer.schedule;
  assert.deepEqual(baseline.offer.schedule.map(row => row.paymentCents), sameLoan.map(row => row.paymentCents));
});

test('O2 · Rollfenster und Maßnahmen mit identischer ungestörter Vergleichsannahme', () => {
  const base = rollingFinancePlan({ extraCosts: true });
  const moved = rollingFinancePlan({ extraCosts: true, startMonth: 3 });
  assert.equal(moved.periods[0].month, 3);
  assert.equal(moved.periods.at(-1).month, 14);
  assert.deepEqual(moved.periods.slice(0, 10), base.periods.slice(2));
  for (const measure of ['energy', 'discount', 'volume']) {
    const next = rollingFinancePlan({ extraCosts: true, measure, effectiveMonth: 3 });
    assert.deepEqual(next.periods.slice(0, 2), base.periods.slice(0, 2));
    assert.deepEqual(next.comparison.map(row => row.baselineBankCents), base.periods.map(row => row.endingBankCents));
    assert.ok(next.comparison.slice(2).some(row => row.deltaResultCents));
    assert.equal(next.periods[2].activeMeasure, measure);
  }
  const energy = rollingFinancePlan({ extraCosts: true, measure: 'energy', effectiveMonth: 3 });
  assert.ok(energy.comparison[2].deltaBankCents > 0);
  assert.ok(energy.periods[2].variableShopCents < base.periods[2].variableShopCents);
  const discount = rollingFinancePlan({ extraCosts: true, measure: 'discount', effectiveMonth: 3 });
  assert.ok(discount.periods[2].orders[0].paymentDate < base.periods[2].orders[0].paymentDate);
  assert.ok(discount.periods[2].orders[0].unitPriceCents < base.periods[2].orders[0].unitPriceCents);
  const volume = rollingFinancePlan({ extraCosts: true, measure: 'volume', effectiveMonth: 3 });
  assert.ok(volume.periods[2].quantity > base.periods[2].quantity);
  assert.deepEqual(base.periods.slice(0, 3).map(row => row.quantity), [10, 8, 12]);
  assert.deepEqual(base.periods.slice(0, 3).map(row => row.normalVariableShopCents), [30000, 30000, 30000]);
});

test('O3 · vier Finanzierungsformen über denselben Horizont und Liquidität als Zu-/Absagegrund', () => {
  const compared = compareFinancingQuality();
  assert.equal(compared.options.length, 4);
  for (const option of compared.options) {
    assert.equal(option.paymentsCents.length, 25);
    assert.equal(option.endBanksCents.length, 24);
    assert.equal(option.paymentHorizonMonths, 24);
    assert.equal(option.totalCents, sum(option.paymentsCents));
  }
  assert.deepEqual(compared.decisions.map(row => row.allowed), [true, false]);
  assert.ok(compared.decisions[0].capitalServiceCents > 0 && compared.decisions[0].security);
  assert.ok(compared.decisions[1].financingGapCents > 0);
  assert.equal(compared.options[3].id, 'retained');
  assert.ok(compared.options[3].waitingMonth > 1);
  assert.equal(compared.options[3].paymentsCents[0], 0);
  assert.equal(compared.options[3].paymentsCents[compared.options[3].waitingMonth], compared.options[3].totalCents);
});

test('O3 · Zinsänderung und Sondertilgung trennen Restschuld, Cashflow und Ergebnis', () => {
  const { baseSchedule, adjustments } = compareFinancingQuality();
  const [rate, principal] = adjustments.map(row => row.schedule);
  for (const rows of [rate, principal]) {
    assert.equal(rows.at(-1).balanceCents, 0);
    assert.deepEqual(rows.slice(0, 3).map(row => row.paymentCents), baseSchedule.slice(0, 3).map(row => row.paymentCents));
    assert.equal(sum(rows.map(row => row.principalCents)), sum(baseSchedule.map(row => row.principalCents)));
    for (const row of rows) {
      assert.equal(row.basePaymentCents - row.paymentCents, row.cashDeltaCents);
      assert.equal(row.baseInterestCents - row.interestCents, row.resultDeltaCents);
      assert.equal(row.balanceCents - row.baseBalanceCents, row.balanceDeltaCents);
    }
  }
  assert.ok(rate[3].interestCents > rate[3].baseInterestCents && rate[3].resultDeltaCents < 0);
  assert.ok(principal[3].cashDeltaCents < 0 && principal[3].balanceDeltaCents < 0);
  assert.equal(principal[3].resultDeltaCents, 0);
  assert.ok(principal[4].resultDeltaCents > 0);
  assert.equal(rollingFinancePlan({ contractVariant: 'flex' }).offer.schedule[3].paymentCents, baseSchedule[3].paymentCents);
});

test('O1–O3 · ungültige Planung und Kreditparameter werden früh verworfen', () => {
  assert.throws(() => compareInvestmentQuality({ quantity: 0 }), /Investitionsannahmen/);
  assert.throws(() => rollingFinancePlan({ startMonth: 0 }), /Finanzplan/);
  assert.throws(() => rollingFinancePlan({ financing: 'unknown' }), /Finanzierungsart/);
  assert.throws(() => compareFinancingQuality({ extraPrincipalCents: -1 }), /Finanzierung/);
});

test('Zahlungsreihen behalten ohne rollierende Betriebsplanung dieselben Angebotswerte', () => {
  const full = compareFinancingQuality().options;
  const direct = compareFinancingPayments();
  assert.equal(direct.length, 3);
  assert.deepEqual(direct, full.slice(0, 3).map(row =>
    Object.fromEntries(Object.keys(direct[0]).map(key => [key, row[key]]))));
});
