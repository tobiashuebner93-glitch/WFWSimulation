import test from 'node:test';
import assert from 'node:assert/strict';
import { buildManagementQualityComparison } from './management-quality.mjs';

test('O5: sechs Monate belegen Soll und Ist sowie den Zielkonflikt von Personalaufbau und Auslastung', () => {
  const report = buildManagementQualityComparison();
  const [base, managed] = report.paths;
  assert.equal(report.fixedInput.endDay, 181);
  assert.equal(report.fixedInput.commonEventCount, 480);
  for (const path of report.paths) {
    assert.equal(path.period.end, '2027-07-01');
    assert.equal(path.period.closedMonths, 6);
    assert.equal(path.period.closedThrough, '2027-06');
    assert.ok(path.qualification.every(person => person.targetMet));
    assert.ok(path.quality.inspections?.length >= 1 || path.quality.sample.length >= 1);
    assert.equal(path.cost.personnelPlanVsActual.reconciles, true);
  }
  assert.equal(managed.replay.eventCount, base.replay.eventCount + 2);
  assert.equal(managed.orders.paid, base.orders.paid);
  assert.equal(base.orders.paid, 37);
  assert.equal(managed.quality.inspectedOrders, 41);
  assert.equal(report.comparison.totalPlannedCapacityMinutesDelta, 51360);
  assert.equal(report.comparison.additionalEmployeeActualMinutes, 5463);
  assert.equal(report.comparison.totalActualMinutesDelta, 0);
  const owner = managed.qualification.find(person => person.employeeId === 'E01');
  assert.equal(owner.training.proofId, 'PE-E01-cnc-PROOF');
  assert.ok(owner.firstMillUseDay > owner.training.completedDay);
  const staff = managed.qualification.find(person => person.employeeId === 'E02');
  assert.deepEqual(staff.targetSkills, ['bench']);
  assert.ok(staff.firstBenchUseDay !== null);
  assert.equal(staff.firstMillUseDay, null);
  const payroll = managed.cost.personnelPlanVsActual;
  assert.equal(payroll.plannedTotalCents, 1862104);
  assert.equal(payroll.actualCents, payroll.plannedTotalCents);
  assert.equal(payroll.varianceCents, 0);
  assert.equal(payroll.manufacturingCostReclassificationCents, 138660);
  assert.equal(payroll.netPersonnelExpenseAfterManufacturingReclassificationCents, 1723444);
  assert.equal(payroll.actualCents, payroll.sourceToPnlReconciliationCents);
});
