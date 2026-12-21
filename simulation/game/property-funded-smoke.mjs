// Run with node --experimental-test-module-mocks simulation/game/property-funded-smoke.mjs
import { mock } from 'node:test';
import assert from 'node:assert/strict';
import * as actualLedger from './ledger.mjs';

// Seed only opening liquidity. Every action then uses the regular game entry point.
mock.module(new URL('./ledger.mjs', import.meta.url), {
  exports: { ...actualLedger, createLedger: options =>
    actualLedger.createLedger({ ...options, openingBankCents: 5_000_000 }) },
});
const { garageStart, projectRun, exportRun, importRun } = await import('./run.mjs');
const history = [garageStart];
function add(action, domain = 'property-purchase') {
  history.push({ domain, action });
  return projectRun(history);
}
for (const action of ['request-loan', 'issue-loan-offer', 'accept-loan-offer']) add(action);
const acquired = add('complete-purchase');
assert.equal(acquired.operations.premises.id, 'site-12');
assert.equal(acquired.balances.bank, 2_000_000);
assert.equal(acquired.propertyPurchase.ownership, null);
assert.equal(acquired.propertyPurchase.moveBlocked, true);
assert.throws(() => projectRun([...history, { domain: 'operations', action: 'machine-rent-site-1' }]),
  /vollständiger Tilgung/);
function settleCharge(id) {
  const recorded = add('record-charge:' + id);
  const reference = recorded.propertyPurchase.fundingPlan.charges.find(row => row.id === id).modelReference;
  const payable = recorded.operatingPayables.find(row => row.id === reference);
  assert.equal(payable.paidDay, null);
  if (id === 'transfer-tax') assert.equal(payable.dueDate, '2027-02-01');
  add('pay-cost:' + reference, 'finance');
}
settleCharge('transfer-tax');
assert.throws(() => projectRun([...history, { domain: 'property-purchase', action: 'record-title' }]),
  /Tag nach der Steuerzahlung/);
add('next-day', 'clock');
assert.ok(add('record-title').propertyPurchase.ownership);
for (const id of ['purchase-notary', 'purchase-registry', 'security-notary', 'security-registry']) {
  settleCharge(id);
}
while (projectRun(history).day < 28) add('next-day', 'clock');
add('pay-installment');
while (projectRun(history).day < 31) add('next-day', 'clock');
const closed = projectRun(history);
assert.equal(closed.closes[0].reconciliation, 'PASS');
assert.equal(closed.closes[0].premisesRentCents, 0);
assert.ok(closed.balances.propertyDepreciation > 0);
assert.equal(closed.balances.propertyDebt, -4_983_528);
assert.deepEqual((await importRun(await exportRun(history))).projection, closed);
console.log('PASS: Garching mit kontrolliertem Startguthaben, Monatsabschluss und Export/Import');
