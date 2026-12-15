import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLedger, applyFinancialEffects, closeLedgerMonth, propertyDepreciationEffect } from './ledger.mjs';
import { garageStart, projectRun } from './run.mjs';
import { propertyPurchaseAccounting } from './property-accounting.mjs';
import { garchingPurchaseTerms } from './property-purchase.mjs';
import { propertyInstallmentFromJournal } from './property-purchase.mjs';

test('property settlement books the price and loan once and balances the purchase month', () => {
  const plan = propertyPurchaseAccounting();
  const opening = createLedger({ regularVat: true, openingBankCents: 4_000_000 });
  const event = { id: garchingPurchaseTerms.id, kind: 'property-acquisition', day: 0,
    orderId: null, amount: plan.purchasePriceCents, facilityId: plan.facilityId,
    loanPrincipalCents: plan.loanPrincipalCents, ...plan.purchaseAllocation,
    proofs: { notarial: { id: 'NOTAR', facilityId: plan.facilityId, day: 0, purchasePriceCents: plan.purchasePriceCents },
      collateral: { id: 'GRUNDSCHULD', facilityId: plan.facilityId, day: 0,
        loanId: garchingPurchaseTerms.loanId, amountCents: plan.loanPrincipalCents },
      handover: { id: 'UEBERGABE', facilityId: plan.facilityId, day: 0 } } };
  const bought = applyFinancialEffects(opening, [event]);
  assert.equal(opening.balances.bank, 4_000_000);
  assert.equal(bought.balances.bank, 1_000_000);
  assert.equal(bought.balances.propertyDebt, -5_000_000);
  assert.equal(bought.balances.propertyLand + bought.balances.propertyBuilding, 8_000_000);
  assert.equal(closeLedgerMonth(bought, '2027-01').months[0].reconciliation, 'PASS');
  assert.throws(() => applyFinancialEffects(bought, [event]), /bereits gebucht/);
  assert.throws(() => applyFinancialEffects(createLedger({ regularVat: true, openingBankCents: 2_999_999 }), [event]), /Bankguthaben/);
  assert.throws(() => applyFinancialEffects(opening, [{ ...event, landCents: event.landCents + 1,
    buildingCents: event.buildingCents - 1 }]), /Kaufpreisaufteilung/);
  assert.throws(() => applyFinancialEffects(opening, [{ ...event, proofs: { ...event.proofs,
    collateral: { ...event.proofs.collateral, amountCents: plan.loanPrincipalCents - 1 } } }]), /Sicherheit/);
  const installment = propertyInstallmentFromJournal(0, [], 28);
  assert.equal(installment?.dueDay, 28);
  assert.throws(() => applyFinancialEffects(bought, [{ ...installment, id: installment.id,
    loanId: garchingPurchaseTerms.loanId, amount: installment.amount - 1, orderId: null }]), /Werkstattrate/);
  const paid = applyFinancialEffects(bought, [{ ...installment, loanId: garchingPurchaseTerms.loanId,
    orderId: null }]);
  assert.equal(paid.balances.propertyDebt, -(5_000_000 - installment.principalCents));
  assert.equal(paid.balances.propertyInterest, installment.interestCents);
  assert.equal(closeLedgerMonth(paid, '2027-01').months[0].reconciliation, 'PASS');
  const charge = plan.charges.find(row => row.id === 'purchase-notary');
  const invoice = { id: charge.modelReference, kind: 'property-charge-invoice',
    orderId: event.id, chargeId: charge.id, amount: charge.grossCents, day: 30 };
  assert.throws(() => applyFinancialEffects(opening, [invoice]), /Werkstattkauf/);
  const withCost = applyFinancialEffects(paid, [invoice]);
  assert.equal(withCost.balances.bank, paid.balances.bank);
  assert.equal(withCost.balances.overheadPayable, -charge.grossCents);
  assert.equal(withCost.balances.propertyBuilding, plan.purchaseAllocation.buildingCents + charge.buildingCents);
  assert.equal(withCost.balances.inputVat, charge.vatCents);
  assert.throws(() => applyFinancialEffects(withCost, [invoice]), /bereits gebucht/);
  const payment = { id: 'ZAHLUNG:' + invoice.id, invoiceId: invoice.id, kind: 'operating-payment',
    orderId: null, amount: invoice.amount, day: 30 };
  const settled = applyFinancialEffects(withCost, [payment]);
  assert.equal(settled.balances.bank, withCost.balances.bank - charge.grossCents);
  assert.equal(settled.balances.overheadPayable, 0);
  const depreciation = propertyDepreciationEffect(withCost, 30);
  const monthEnd = applyFinancialEffects(settled, [depreciation]);
  assert.equal(monthEnd.balances.propertyBuilding, withCost.balances.propertyBuilding - depreciation.amount);
  assert.equal(monthEnd.balances.propertyLand, withCost.balances.propertyLand);
  assert.equal(closeLedgerMonth(monthEnd, '2027-01').months[0].reconciliation, 'PASS');
});

test('regular garage run declines an underfunded handover without moving or drawing the loan', () => {
  const property = action => ({ domain: 'property-purchase', action });
  const history = [garageStart, ...['request-loan', 'issue-loan-offer', 'accept-loan-offer'].map(property)];
  const before = projectRun(history);
  assert.throws(() => projectRun([...history, property('complete-purchase')]), /Eigenkapital|eigen.*Bankguthaben/);
  assert.equal(before.operations.premises.tenure === 'owned', false);
  assert.equal(before.balances.propertyDebt, 0);
  assert.deepEqual(projectRun(history), before);
});
