import assert from 'node:assert/strict';
import { applyPropertyPurchase, createPropertyPurchaseState, garchingPurchaseTerms, propertyInstallmentDue,
  propertySaleBlock } from './property-purchase.mjs';
import { isoDay, isWorkday } from './profile.mjs';

const { facilityId, loanId, purchasePriceCents, loanPrincipalCents } = garchingPurchaseTerms;
const day = 181;
const available = createPropertyPurchaseState();
const proof = (id, evidenceDay = day) => ({ id, facilityId, day: evidenceDay });
const input = {
  bankCents: 4_255_705,
  accounting: { facilityId, landCents: 2_500_000, buildingCents: 5_900_000,
    acquisitionCostsCents: 400_000, acquisitionDueNowCents: 120_000 },
  proofs: {
    notarial: { ...proof('TEST-NOTAR'), purchasePriceCents },
    priorityNotice: proof('TEST-VORMERKUNG'),
    collateralAuthorization: { ...proof('TEST-BEWILLIGUNG'), loanId, amountCents: loanPrincipalCents },
    collateral: { ...proof('TEST-GRUNDSCHULD'), loanId, amountCents: loanPrincipalCents },
    handover: proof('TEST-UEBERGABE'),
  },
};

function step(state, action, stepDay, parameters) {
  const result = applyPropertyPurchase(state, action, stepDay, parameters);
  assert.equal(result.error, null);
  return result;
}

function reject(state, action, stepDay, parameters, error) {
  const result = applyPropertyPurchase(state, action, stepDay, parameters);
  assert.equal(result.state, state);
  assert.equal(result.effect, null);
  assert.equal(result.error, error);
}

reject(available, 'issue-loan-offer', day, {}, 'property_loan_request_missing');
reject(available, 'complete-purchase', day, input, 'property_loan_not_accepted');
const request = step(available, 'request-loan', day - 2);
const offer = step(request.state, 'issue-loan-offer', day - 1);
const acceptance = step(offer.state, 'accept-loan-offer', day);
const accepted = acceptance.state;
[request, offer, acceptance].forEach(result => {
  assert.equal(result.state.loan, null);
  assert.equal(result.effect, null);
});

reject(accepted, 'complete-purchase', day - 1, input, 'invalid_property_day');
reject(accepted, 'complete-purchase', day, { ...input, bankCents: 3_119_999 }, 'property_funds_insufficient');
reject(accepted, 'complete-purchase', day, { ...input, bankCents: 3_120_000,
  accounting: { ...input.accounting, minimumEquityCents: 3_431_928 } }, 'property_funds_insufficient');
reject(accepted, 'complete-purchase', day + 1, input, 'property_handover_period_invalid');
reject(accepted, 'complete-purchase', day, { ...input, accounting: { ...input.accounting, landCents: 1 } },
  'property_acquisition_snapshot_invalid');
const { proofs } = input;
for (const wrong of [
  { priorityNotice: null },
  { priorityNotice: { ...proofs.priorityNotice, day: day - 3 } },
  { collateralAuthorization: { ...proofs.collateralAuthorization, day: day + 1 } },
  { handover: { ...proofs.handover, id: proofs.priorityNotice.id } },
  { collateral: { ...proofs.collateral, facilityId: 'site-11' } },
  { collateral: { ...proofs.collateral, loanId: 'OTHER-LOAN' } },
  { collateral: { ...proofs.collateral, amountCents: loanPrincipalCents - 1 } },
]) {
  reject(accepted, 'complete-purchase', day + 1, { ...input, proofs: { ...proofs, ...wrong } },
    'property_acquisition_proof_invalid');
}

const acquisition = step(accepted, 'complete-purchase', day, input);
const { state: acquired, effect } = acquisition;
assert.deepEqual(acquisition, step(JSON.parse(JSON.stringify(accepted)), 'complete-purchase', day,
  JSON.parse(JSON.stringify(input))));
assert.equal(acquired.status, 'acquired');
assert.equal(accepted.purchase, null);
assert.equal(effect.loanPrincipalCents, 5_000_000);
assert.equal(effect.purchasePriceCents, 8_000_000);
assert.equal(effect.cashRequiredCents, 3_120_000);
assert.equal(effect.acquisitionCostsCents - effect.acquisitionDueNowCents, 280_000);
assert.deepEqual(effect.proofs, input.proofs);
assert.notEqual(effect.proofs.collateral, input.proofs.collateral);
assert.equal(propertySaleBlock(acquired, facilityId), 'property_title_pending');
const titleProofs = { conveyance: proof('TEST-AUFLASSUNG', day + 2),
  taxClearance: proof('TEST-UNBEDENKLICH', day + 3), title: proof('TEST-EIGENTUM', day + 4) };
reject(acquired, 'record-title', day + 2, { proofs: titleProofs }, 'property_title_proof_invalid');
const titled = step(acquired, 'record-title', day + 4, { proofs: titleProofs }).state;
assert.equal(propertySaleBlock(titled, facilityId), 'property_loan_outstanding');
reject(titled, 'record-title', day + 4, { proofs: titleProofs }, 'property_acquisition_missing');
assert.equal(propertySaleBlock(acquired, 'site-08'), null);
reject(acquired, 'complete-purchase', day, input, 'property_loan_not_accepted');

const firstDue = acquired.loan.nextDueDay;
assert.equal(isoDay(day), '2027-07-01');
assert.equal(isoDay(firstDue), '2027-07-30');
const first = propertyInstallmentDue(acquired, firstDue);
assert.equal(first.amount, 43_555);
assert.equal(first.interestCents, 27_083);
assert.equal(first.principalCents, 16_472);
assert.equal(propertyInstallmentDue(acquired, firstDue - 1), null);
reject(acquired, 'pay-installment', firstDue, { bankCents: first.amount - 1 }, 'property_funds_insufficient');
assert.equal(propertyInstallmentDue(acquired, firstDue + 3).dueDay, firstDue);
const firstPaid = step(acquired, 'pay-installment', firstDue + 3, { bankCents: first.amount });
assert.equal(firstPaid.effect.day, firstDue + 3);
assert.equal(isoDay(firstPaid.state.loan.nextDueDay), '2027-08-31');
reject(firstPaid.state, 'pay-installment', firstDue + 3, { bankCents: first.amount }, 'property_installment_not_due');

let state = titled;
let principalTotal = 0;
const ids = new Set();
for (let month = 1; month <= 180; month++) {
  const due = state.loan.nextDueDay;
  assert.ok(isWorkday(due));
  const result = step(state, 'pay-installment', due, { bankCents: 100_000 });
  assert.equal(result.effect.id, loanId + ':' + month);
  assert.ok(!ids.has(result.effect.id));
  ids.add(result.effect.id);
  assert.equal(result.effect.amount, result.effect.principalCents + result.effect.interestCents);
  principalTotal += result.effect.principalCents;
  state = result.state;
}
assert.equal(principalTotal, loanPrincipalCents);
assert.equal(state.loan.principalCents, 0);
assert.equal(state.loan.nextDueDay, null);
assert.equal(propertySaleBlock(state, facilityId), null);
console.log('PASS V13 Standortkauf: Antrag, Grundschuld, Erwerb, getrennte Zahlung, 180 Monatsraten und Replay');
