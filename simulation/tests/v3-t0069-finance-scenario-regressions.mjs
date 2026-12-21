import assert from 'node:assert/strict';
import {
  V3_T0069_FINANCE_PROFILE,
  calculateV3T0069SyntheticPayroll,
  allocateV3T0069SyntheticOverhead,
  calculateV3T0069ProductionCost,
  valueV3T0069MovingAverageMaterial,
  buildV3T0069BalancedJournal,
} from '../game/v3-t0069-finance-scenario.js';

const runId = 'T0069-FINANCE-REGRESSION';
const times = [
  { runId, personId: 'worker-1', sourceRef: 'customer-op-1', date: '2027-01-11', period: '2027-01', minutes: 120, status: 'simulated_actual' },
  { runId, personId: 'worker-1', sourceRef: 'product-step-1', date: '2027-01-12', period: '2027-01', minutes: 60, status: 'simulated_actual' },
];
const payroll = calculateV3T0069SyntheticPayroll({ runId, period: '2027-01', timeRecords: times });
assert.equal(payroll.length, 1);
assert.deepEqual({ minutes: payroll[0].minutes, gross: payroll[0].grossCents, withholding: payroll[0].employeeWithholdingCents, employeeSocial: payroll[0].employeeSocialCents, employerSocial: payroll[0].employerSocialCents, net: payroll[0].netPayCents, totalEmployerCost: payroll[0].employerCostCents }, { minutes: 180, gross: 6000, withholding: 720, employeeSocial: 1200, employerSocial: 1200, net: 4080, totalEmployerCost: 7200 });
assert.throws(() => calculateV3T0069SyntheticPayroll({ runId, period: '2027-01', timeRecords: [...times, times[0]] }), /duplicate payroll source/);
assert.throws(() => calculateV3T0069SyntheticPayroll({ runId, period: '2027-01', timeRecords: [{ ...times[0], status: 'planned' }] }), /invalid completed-work evidence/);
const tamperedProfile = { ...V3_T0069_FINANCE_PROFILE, grossHourlyRateCents: 999999 };
assert.throws(() => calculateV3T0069SyntheticPayroll({ runId, period: '2027-01', timeRecords: times, profile: tamperedProfile }), /exactly match the approved D-0197 profile/);

const allocated = allocateV3T0069SyntheticOverhead({ runId, period: '2027-01', activities: [times[0], times[1]] });
assert.equal(allocated.poolCents, 85000);
assert.equal(allocated.allocatedCents, 85000);
assert.equal(allocated.unallocatedCents, 0);
assert.deepEqual(allocated.allocations.map(row => row.amountCents), [56667, 28333]);
assert.throws(() => allocateV3T0069SyntheticOverhead({ runId, period: '2027-01', activities: [times[0], times[0]] }), /duplicate cost source/);
assert.throws(() => allocateV3T0069SyntheticOverhead({ runId, period: '2027-01', activities: times, profile: { ...V3_T0069_FINANCE_PROFILE, monthlyOverheadPoolCents: 1 } }), /exactly match the approved D-0197 profile/);

const materials = valueV3T0069MovingAverageMaterial({ materialId: 'steel', movements: [
  { kind: 'receipt', materialId: 'steel', sourceRef: 'receipt-1', date: '2027-01-04', quantity: 10, amountCents: 1960 },
  { kind: 'issue', materialId: 'steel', sourceRef: 'issue-1', date: '2027-01-11', quantity: 2 },
] });
assert.deepEqual(materials.issues[0], { sourceRef: 'issue-1', date: '2027-01-11', period: '2027-01', materialId: 'steel', quantity: 2, costCents: 392 });
assert.deepEqual(materials.closing, { quantity: 8, valueCents: 1568 });
assert.throws(() => valueV3T0069MovingAverageMaterial({ materialId: 'steel', movements: [{ kind: 'issue', materialId: 'steel', sourceRef: 'issue-too-much', date: '2027-01-01', quantity: 1 }] }), /exceeds available quantity/);

const cost = calculateV3T0069ProductionCost({ runId, period: '2027-01', activityRef: 'customer-op-1', minutes: 120, materialIssues: [{ sourceRef: 'issue-1', materialId: 'steel', quantity: 2, movingAverageUnitCostCents: 196 }], overheadCents: 56667 });
assert.deepEqual({ material: cost.materialCents, labor: cost.laborCents, machine: cost.machineCents, overhead: cost.overheadCents, total: cost.totalCostCents }, { material: 392, labor: 4800, machine: 600, overhead: 56667, total: 62459 });
assert.equal(cost.profileId, V3_T0069_FINANCE_PROFILE.profileId);
assert.throws(() => calculateV3T0069ProductionCost({ runId, period: '2027-01', activityRef: 'customer-op-1', minutes: 120, materialIssues: [], profile: { ...V3_T0069_FINANCE_PROFILE, machineCostCentsPerHour: 1 } }), /exactly match the approved D-0197 profile/);

const journal = buildV3T0069BalancedJournal({ runId, events: [{
  eventId: 'payroll-accrual-1', sourceRef: 'payroll-source-1', runId, date: '2027-01-29', amountCents: 7200, profileId: V3_T0069_FINANCE_PROFILE.profileId,
  postings: [
    { account: 'payroll_expense', debitCents: 7200, creditCents: 0 },
    { account: 'net_payable', debitCents: 0, creditCents: 4080 },
    { account: 'employee_withholding_payable', debitCents: 0, creditCents: 720 },
    { account: 'employee_social_payable', debitCents: 0, creditCents: 1200 },
    { account: 'employer_social_payable', debitCents: 0, creditCents: 1200 },
  ],
}] });
assert.equal(journal.balanced, true);
assert.equal(journal.totals.debitCents, 7200);
assert.equal(journal.totals.creditCents, 7200);
assert.equal(journal.postingEffect, 'none');
assert.throws(() => buildV3T0069BalancedJournal({ runId, events: [{ eventId: 'unbalanced', sourceRef: 'source', runId, date: '2027-01-31', amountCents: 100, postings: [{ account: 'expense', debitCents: 100, creditCents: 0 }, { account: 'equity', debitCents: 0, creditCents: 99 }] }] }), /not balanced to its source amount/);

console.log(JSON.stringify({ status: 'PASS', profileId: V3_T0069_FINANCE_PROFILE.profileId, payrollRows: payroll.length, overheadAllocatedCents: allocated.allocatedCents, materialIssueCents: materials.issues[0].costCents, productionCostCents: cost.totalCostCents, journalBalanced: journal.balanced }));
