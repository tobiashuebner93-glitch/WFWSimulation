// Isolated T-0136 test adapter using the approved D-0197 arithmetic.
import { calculateV3T0069SyntheticPayroll } from '../game/v3-t0069-finance-scenario.js';

export function analyzeV4T0136Payroll({ runId, period, timeRecords }) {
  if (typeof runId !== 'string' || !/^V4\|\S+$/.test(runId)
    || !/^2027-(0[1-9]|1[0-2])$/.test(period) || !Array.isArray(timeRecords)) {
    throw new TypeError('V4 payroll analysis requires a V4 run, a 2027 period and sourced time records.');
  }

  for (const row of timeRecords) {
    const date = row?.date;
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (row?.employmentType !== 'employee' || typeof date !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime())
      || parsedDate.toISOString().slice(0, 10) !== date) {
      throw new TypeError('Payroll evidence must identify employee time on a valid date.');
    }
  }

  return {
    runId,
    period,
    profileId: 'T0136-V4-PAYROLL-SYN-2027-V1',
    sourceRefs: ['decision-log:D-0197', 'decision-log:D-0234'],
    executionMode: 'analysis_only',
    postingEffect: 'none',
    cashTiming: 'PENDING',
    cashEvents: [],
    payroll: calculateV3T0069SyntheticPayroll({ runId, period, timeRecords }),
  };
}
