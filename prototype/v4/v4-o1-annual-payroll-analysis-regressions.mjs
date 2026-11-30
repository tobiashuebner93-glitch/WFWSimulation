import assert from 'node:assert/strict';
import { runYear, scenarios } from './v4-o1-annual-macro-smoke.mjs';
import { analyzeV4T0136Payroll } from './v4-t0136-payroll-analysis.js';

for (const scenario of scenarios) {
  const { state, monthCloses } = await runYear(scenario);
  const { runId } = state.identity;
  const originalCloses = structuredClone(monthCloses);
  const date = scenario.dates?.[4] ?? '2027-01-26';
  const productionPeriod = date.slice(0, 7);
  for (const { period } of monthCloses) {
    const timeRecords = period === productionPeriod ? [{
      runId, period, date, personId: 'fixture-employee-1',
      employmentType: 'employee', sourceRef: 'fixture:WK-1:approved-analysis-time',
      status: 'simulated_actual', minutes: 60,
    }] : [];
    const input = { runId, period, timeRecords };
    const report = analyzeV4T0136Payroll(input);
    assert.equal(report.executionMode, 'analysis_only');
    assert.equal(report.postingEffect, 'none');
    assert.equal(report.cashTiming, 'PENDING');
    assert.deepEqual(report.cashEvents, []);
    assert.deepEqual(analyzeV4T0136Payroll(structuredClone(input)), report);
    assert.equal(report.payroll.length, timeRecords.length);
    if (timeRecords.length) {
      const { grossCents, employeeWithholdingCents, employeeSocialCents, netPayCents,
        employerSocialCents, employerCostCents } = report.payroll[0];
      assert.deepEqual([grossCents, employeeWithholdingCents, employeeSocialCents, netPayCents,
        employerSocialCents, employerCostCents], [2000, 240, 400, 1360, 400, 2400]);
    }
  }
  assert.deepEqual(monthCloses, originalCloses);
}
console.log('O1 Payroll: D-0234-Analyse in 36 Perioden, unveränderte Abschlüsse, Zahlung offen PASS');
