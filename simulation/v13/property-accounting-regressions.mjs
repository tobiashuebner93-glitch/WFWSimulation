import { test } from 'node:test';
import assert from 'node:assert/strict';
import { garchingProperty, propertyCharge, propertyPurchaseAccounting, propertyDepreciationCents } from './property-accounting.mjs';
import { applyPropertyPurchase, createPropertyPurchaseState } from './property-purchase.mjs';
import { isoDay } from './profile.mjs';
import { propertyTransferTaxDueDate } from './property-accounting.mjs';

test('model transfer tax deadline skips weekends and Munich holidays', () => {
  assert.equal(propertyTransferTaxDueDate('2027-12-30'), '2028-01-31');
  assert.equal(propertyTransferTaxDueDate('2027-11-25'), '2027-12-27');
  assert.equal(propertyTransferTaxDueDate('2027-04-30'), '2027-05-31');
});
test('confirmed property, purchase price and negotiated debt remain separate', () => {
  assert.deepEqual(
    [garchingProperty.facilityId, garchingProperty.purchasePriceCents, garchingProperty.loanPrincipalCents,
      garchingProperty.annualRateBps, garchingProperty.termMonths],
    ['site-12', 8_000_000, 5_000_000, 650, 180],
  );
  assert.equal(garchingProperty.modelOnly, true);
});

test('sums model purchase and funding charges from evidenced tariff items', () => {
  const plan = propertyPurchaseAccounting();
  assert.equal(plan.grossFundingCents, 8_431_928);
  assert.equal(plan.minimumEquityCents, 3_431_928);
  assert.equal(plan.acquisitionFeesNetCents, 380_550);
  assert.equal(plan.financingCostsNetCents, 35_000);
  assert.equal(plan.potentialInputVatCents, 16_378);
  assert.equal(propertyCharge('transfer-tax').grossCents, 280_000);
  assert.equal(propertyCharge('purchase-notary').grossCents, 80_563);
  assert.equal(propertyCharge('purchase-registry').grossCents, 32_850);
  assert.equal(propertyCharge('security-notary').grossCents, 22_015);
  assert.equal(propertyCharge('security-registry').grossCents, 16_500);
  assert.ok(plan.charges.every(row => row.modelOnly && row.modelReference.startsWith('V13-MODELL-')));
  assert.equal(propertyCharge('real-unknown-notice'), null);
});

test('only separately indicated due notices increase cash needed at settlement', () => {
  const baseline = propertyPurchaseAccounting();
  const multipleFeesDue = propertyPurchaseAccounting(['purchase-notary', 'security-registry']);
  assert.equal(baseline.cashRequiredCents, 3_000_000);
  assert.equal(baseline.acquisitionDueNowCents, 0);
  assert.equal(multipleFeesDue.settlementGrossCents, 8_097_063);
  assert.equal(multipleFeesDue.cashRequiredCents, 3_097_063);
  assert.equal(multipleFeesDue.futureChargesCents, 334_865);
  assert.equal(multipleFeesDue.grossFundingCents, baseline.grossFundingCents);
  assert.ok(multipleFeesDue.laterCharges.some(row => row.id === 'transfer-tax'));
  assert.throws(() => propertyPurchaseAccounting(['transfer-tax', 'transfer-tax']), /eindeutig/);
  assert.throws(() => propertyPurchaseAccounting(['external-fee']), /bekannt/);
});

test('capitalizes only acquisition costs, split to land and building on evidenced basis', () => {
  const plan = propertyPurchaseAccounting();
  assert.equal(plan.acquisitionCostsCents, 380_550);
  assert.equal(plan.capitalizedTotalCents, 8_380_550);
  assert.deepEqual(plan.purchaseAllocation, { landCents: 2_400_000, buildingCents: 5_600_000 });
  assert.equal(plan.landCents, 2_514_165);
  assert.equal(plan.buildingCents, 5_866_385);
  for (const field of ['landCents', 'buildingCents']) {
    assert.equal(plan.charges.filter(row => row.category === 'acquisition').reduce((total, row) => total + row[field], plan.purchaseAllocation[field]), plan[field]);
  }
  assert.equal(plan.taxDepreciationFullYearCents, 175_992);
});

test('the actual accounting plan is accepted by the purchase contract without double counting the price', () => {
  const day = 181;
  const facilityId = garchingProperty.facilityId;
  const proof = id => ({ id, facilityId, day });
  let state = createPropertyPurchaseState();
  for (const [action, at] of [['request-loan', day - 2], ['issue-loan-offer', day - 1], ['accept-loan-offer', day]]) {
    const result = applyPropertyPurchase(state, action, at);
    assert.equal(result.error, null);
    state = result.state;
  }
  const accounting = propertyPurchaseAccounting();
  const result = applyPropertyPurchase(state, 'complete-purchase', day, {
    accounting, bankCents: accounting.minimumEquityCents,
    proofs: { notarial: { ...proof('NOTAR'), purchasePriceCents: accounting.purchasePriceCents },
      priorityNotice: proof('VORMERKUNG'),
      collateralAuthorization: { ...proof('BEWILLIGUNG'), loanId: garchingProperty.loanId,
        amountCents: garchingProperty.loanPrincipalCents },
      collateral: { ...proof('GRUNDSCHULD'), loanId: garchingProperty.loanId,
        amountCents: garchingProperty.loanPrincipalCents }, handover: proof('UEBERGABE') },
  });
  assert.equal(isoDay(day), '2027-07-01');
  assert.equal(result.error, null);
  assert.equal(result.effect.landCents + result.effect.buildingCents, accounting.capitalizedTotalCents);
  assert.equal(result.effect.cashRequiredCents, 3_000_000);
});

test('book depreciation is cumulative cent exact from first use and capped at 360 months', () => {
  const first = '2027-01';
  assert.equal(propertyDepreciationCents(first, '2026-12'), 0);
  assert.equal(propertyDepreciationCents(first, first), 16_296);
  const schedule = Array.from({ length: 360 }, (_, elapsed) => propertyDepreciationCents(first,
    `${2027 + Math.floor(elapsed / 12)}-${String(elapsed % 12 + 1).padStart(2, '0')}`));
  assert.equal(schedule.slice(0, 12).reduce((total, amount) => total + amount, 0), 195_546);
  assert.equal(schedule.reduce((total, amount) => total + amount, 0), 5_866_385);
  assert.equal(propertyDepreciationCents(first, '2057-01'), 0);
  assert.equal(propertyDepreciationCents(first, first, 5_600_000), 15_556);
  assert.equal(propertyDepreciationCents(first, '2056-12', 3600, '2056-12'), 3600);
  assert.equal(propertyDepreciationCents(first, '2057-01', 3600, '2056-12'), 0);
  assert.throws(() => propertyDepreciationCents(first, '2027-13'), /Monat/);
  assert.throws(() => propertyDepreciationCents(first, first, 8_000_000), /Basis/);
});
