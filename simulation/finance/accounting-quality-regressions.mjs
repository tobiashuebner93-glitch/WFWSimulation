import assert from 'node:assert/strict';
import test from 'node:test';
import { projectAccountingQuality, disposalQuote } from './accounting-quality.mjs';
import { rollingFinancePlan } from './finance-quality.mjs';

const drivers = { machine: [60, 40], area: [55, 45] };
const close = (plan, overrides = {}) => projectAccountingQuality({ plan, elapsed: 12, drivers, ...overrides });
const sum = values => values.reduce((total, value) => total + value, 0);

test('V8 O4 · two contracts form independently balanced twelve-month journal chains', () => {
  const standard = rollingFinancePlan({ contractVariant: 'standard' });
  const flex = rollingFinancePlan({ contractVariant: 'flex' });
  const outcomes = [standard, flex].map(plan => close(plan));
  assert.equal(new Set(outcomes.map(outcome => outcome.contractId)).size, 2);
  assert.notEqual(outcomes[0].months[11].debtCents, outcomes[1].months[11].debtCents);
  for (const [index, run] of outcomes.entries()) {
    const plan = [standard, flex][index];
    assert.equal(run.months.length, 12);
    for (const [index, month] of run.months.entries()) {
      assert.equal(month.bankCents, plan.periods[index].endingBankCents);
      assert.equal(month.resultCents, plan.periods[index].resultCents);
      assert.equal(month.debtCents, plan.offer.schedule[index].balanceCents);
      assert.equal(month.assetsCents, month.debtAndEquityCents);
      assert.ok(Object.values(month.checks).every(Boolean));
      assert.ok(month.ledger.every(row => row.date.slice(0, 7) === month.closeDate.slice(0, 7)));
      assert.ok(month.ledger.some(row => row.debit === 'Zinsaufwand'));
      assert.ok(month.ledger.some(row => row.debit === 'Darlehen'));
    }
    assert.equal(new Set(run.ledger.map(row => row.id)).size, run.ledger.length);
    assert.deepEqual(run, close(JSON.parse(JSON.stringify(plan))));
  }
});

test('V8 O4 · lender approval gates disposal, and the final-period sale reduces the account to zero', () => {
  const plan = rollingFinancePlan({});
  const reference = close(plan);
  assert.throws(() => close(plan, { disposeMonth: 12 }), /Freigabe/);
  const disposal = close(plan, { disposeMonth: 12, securityRelease: true });
  assert.deepEqual(disposal.months.slice(0, 11), reference.months.slice(0, 11));
  const baseline = reference.months[11];
  const last = disposal.months[11];
  assert.equal(last.disposal.releaseRef, 'V8-ABGANG-BANKFREIGABE');
  assert.equal(last.disposal.writtenOffCents, baseline.assetCents);
  assert.equal(last.disposal.proceedsCents, disposalQuote(baseline.assetCents));
  assert.equal(last.resultCents - baseline.resultCents, last.disposal.proceedsCents - baseline.assetCents);
  assert.equal(last.bankCents - baseline.bankCents, last.disposal.proceedsCents);
  assert.equal(last.assetCents, 0);
  assert.equal(last.debtCents, baseline.debtCents);
  assert.equal(last.disposal.remainingDebtCents, baseline.debtCents);
  assert.equal(last.assetsCents, last.debtAndEquityCents);
  assert.equal(last.ledger.filter(row => row.id.startsWith('V8-ABGANG')).length, 2);
});

test('V8 O4 · late workshop evidence creates a payable in the open period and preserves the closed month', () => {
  const plan = rollingFinancePlan({});
  const reference = close(plan);
  const source = { id: 'W-2027-01-19', serviceMonth: 1, month: 2, amountCents: 2501 };
  const actual = close(plan, { corrections: [source] });
  assert.deepEqual(actual.months[0], reference.months[0]);
  const second = actual.months[1];
  assert.equal(second.resultCents, reference.months[1].resultCents - source.amountCents);
  assert.equal(second.bankCents, reference.months[1].bankCents);
  assert.equal(second.workshopPayableCents, source.amountCents);
  const posting = second.ledger.find(row => row.id === 'V8-KORR-' + source.id);
  assert.equal(posting.credit, 'Werkstattverbindlichkeiten');
  assert.match(posting.label, /Monat 1/);
  assert.equal(posting.date, second.closeDate);
  assert.equal(actual.months[11].workshopPayableCents, source.amountCents);
  assert.throws(() => close(plan, { corrections: [source, source] }), /eindeutige Referenz/);
  assert.throws(() => close(plan, { corrections: [{ ...source, month: 1 }] }), /frühere Periode/);
});

test('V8 O5 · flexible budget, variances and both contribution stages reconcile across six months', () => {
  const baselinePlan = rollingFinancePlan({});
  const actualPlan = rollingFinancePlan({ extraCosts: true });
  const months = close(actualPlan, { elapsed: 6, baselinePlan }).months;
  assert.equal(new Set(months.map(month => month.flexibleBab.employment)).size, 3);
  assert.ok(months.some(month => month.flexibleBab.spendingVarianceCents !== 0));
  for (const { bab, flexibleBab: row, checks } of months) {
    assert.equal(row.actualCents, bab.poolTotalCents);
    assert.equal(bab.allocatedCents + bab.unallocatedCents, bab.poolTotalCents);
    assert.equal(row.fixedPlanCents + row.variableAtActualCents, row.flexibleBudgetCents);
    assert.equal(row.fixedAppliedCents + row.variableAtActualCents, row.appliedStandardCents);
    assert.equal(row.employmentVarianceCents + row.spendingVarianceCents, row.totalVarianceCents);
    assert.equal(Math.sign(row.employmentVarianceCents), Math.sign(row.normalVolume - row.actualVolume));
    assert.equal(sum(row.jobs.map(job => job.contributionI)), row.contributionI);
    assert.equal(sum(row.jobs.map(job => job.contributionII)), row.contributionII);
    assert.ok(checks.contribution);
  }
  const changedDrivers = close(actualPlan, { elapsed: 6, baselinePlan, drivers: { machine: [35, 65], area: [40, 60] } });
  assert.notEqual(changedDrivers.months[0].bab.jobs[0].overheadCents, months[0].bab.jobs[0].overheadCents);
  assert.equal(changedDrivers.months[0].flexibleBab.totalVarianceCents, months[0].flexibleBab.totalVarianceCents);
  assert.equal(changedDrivers.months[0].flexibleBab.contributionII, months[0].flexibleBab.contributionII);
});
