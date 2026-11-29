import assert from 'node:assert/strict';
import { analyzeV4T0136Payroll } from './v4-t0136-payroll-analysis.js';

const runId = 'V4|payroll-test';
const period = '2027-02';
const employeeTime = {
  runId, period, date: '2027-02-12', personId: 'employee-1', employmentType: 'employee',
  sourceRef: 'completed-work-1', status: 'simulated_actual', minutes: 60,
};
const input = Object.freeze({ runId, period, timeRecords: Object.freeze([Object.freeze(employeeTime)]) });
const report = analyzeV4T0136Payroll(input);
const [row] = report.payroll;
assert.equal(row.grossCents, 2000);
assert.equal(row.employeeWithholdingCents, 240);
assert.equal(row.employeeSocialCents, 400);
assert.equal(row.netPayCents, 1360);
assert.equal(row.employerSocialCents, 400);
assert.equal(row.employerCostCents, 2400);
assert.deepEqual(row.sourceRefs, ['completed-work-1']);
assert.deepEqual(analyzeV4T0136Payroll(input), report);
assert.equal(report.executionMode, 'analysis_only');
assert.equal(report.postingEffect, 'none');
assert.equal(report.cashTiming, 'PENDING');
assert.deepEqual(report.cashEvents, []);

function withRecords(...timeRecords) {
  return analyzeV4T0136Payroll({ runId, period, timeRecords });
}

const second = { ...employeeTime, sourceRef: 'completed-work-2', minutes: 2 };
const first = { ...employeeTime, minutes: 1 };
assert.equal(withRecords(first).payroll[0].grossCents, 33);
assert.equal(withRecords(second).payroll[0].grossCents, 67);
assert.equal(withRecords(first, second).payroll[0].grossCents, 100);
assert.deepEqual(withRecords(first, second), withRecords(second, first));
assert.deepEqual(withRecords().payroll, []);
assert.throws(() => withRecords(employeeTime, employeeTime), /duplicate payroll source/);
for (const patch of [
  { status: 'planned' }, { employmentType: 'owner' }, { runId: 'V4|other' },
  { date: '2027-02-29' }, { date: '2027-03-01' }, { minutes: 0 },
]) {
  assert.throws(() => withRecords({ ...employeeTime, ...patch }), TypeError);
}
console.log('T-0136 isolated V4 payroll analysis: PASS');
