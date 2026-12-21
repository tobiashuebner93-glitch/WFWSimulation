// Test-only, versioned finance layer for the T-0069 annual fixture.
// It never mutates the operational V3 FinanceState and makes no statutory claim.
import { reconcileV3Finance } from '../finance/v3-finance-runtime.js';
import { projectV3FinanceLedger } from '../finance/v3-finance-ledger-projection.js';
import { validateV3RunState } from './v3-run-orchestrator.js';
import { createHash } from 'node:crypto';
export const V3_T0069_FINANCE_PROFILE_ID = 'T0069-FINANCE-SYN-2027-V1';
export const V3_T0069_FINANCE_PROFILE = Object.freeze({
  profileId: V3_T0069_FINANCE_PROFILE_ID,
  scope: 'annual-smoke-test-only',
  grossHourlyRateCents: 2000,
  employeeWithholdingBasisPoints: 1200,
  employeeSocialBasisPoints: 2000,
  employerSocialBasisPoints: 2000,
  machineCostCentsPerHour: 300,
  monthlyOverheadPoolCents: 85000,
  overheadDriver: 'completed_productive_machine_minutes',
  costRounding: 'half-up-to-cent',
  legalStatus: 'synthetic-not-statutory',
});

const fail = message => { throw new TypeError(message); };
const approvedProfileEntries = Object.entries(V3_T0069_FINANCE_PROFILE);
function assertV3T0069FinanceProfile(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) fail('the approved D-0197 finance profile is required');
  const keys = Object.keys(profile);
  if (keys.length !== approvedProfileEntries.length || approvedProfileEntries.some(([key, value]) => !Object.hasOwn(profile, key) || profile[key] !== value)) {
    fail('finance profile does not exactly match the approved D-0197 profile');
  }
  return V3_T0069_FINANCE_PROFILE;
}
const cents = (value, name) => {
  if (!Number.isSafeInteger(value) || value < 0) fail(`${name} must be a nonnegative integer number of cents`);
  return value;
};
const id = (value, name) => {
  if (typeof value !== 'string' || !value.trim()) fail(`${name} must be nonempty`);
  return value;
};
const roundHalfUp = (numerator, denominator) => Math.floor((numerator + denominator / 2) / denominator);
const periodOf = date => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) fail('invalid ISO date');
  return date.slice(0, 7);
};
function periodsBetween(startDate, endDate) {
  let [year, month] = startDate.slice(0, 7).split('-').map(Number);
  const endPeriod = periodOf(endDate);
  const periods = [];
  while (`${year}-${String(month).padStart(2, '0')}` <= endPeriod) {
    periods.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month === 13) { year += 1; month = 1; }
  }
  return periods;
}

export function calculateV3T0069SyntheticPayroll({ runId, period, timeRecords, profile = V3_T0069_FINANCE_PROFILE }) {
  id(runId, 'runId');
  profile = assertV3T0069FinanceProfile(profile);
  if (!/^\d{4}-\d{2}$/.test(period) || !Array.isArray(timeRecords)) fail('period and sourced time records are required');
  const seen = new Set();
  const byPerson = new Map();
  for (const row of timeRecords) {
    id(row?.personId, 'time.personId'); id(row?.sourceRef, 'time.sourceRef');
    if (seen.has(row.sourceRef)) fail(`duplicate payroll source ${row.sourceRef}`);
    seen.add(row.sourceRef);
    if (row.runId !== runId || row.period !== period || periodOf(row.date) !== period || row.status !== 'simulated_actual' || !Number.isFinite(row.minutes) || row.minutes <= 0) fail(`invalid completed-work evidence ${row.sourceRef}: ${JSON.stringify({ runId: row.runId, period: row.period, date: row.date, status: row.status, minutes: row.minutes, requestedPeriod: period })}`);
    const bucket = byPerson.get(row.personId) ?? { personId: row.personId, minutes: 0, sourceRefs: [] };
    bucket.minutes += row.minutes; bucket.sourceRefs.push(row.sourceRef); byPerson.set(row.personId, bucket);
  }
  const payroll = [...byPerson.values()].sort((a, b) => a.personId.localeCompare(b.personId)).map(row => {
    const grossCents = roundHalfUp(profile.grossHourlyRateCents * row.minutes, 60);
    const employeeWithholdingCents = roundHalfUp(grossCents * profile.employeeWithholdingBasisPoints, 10000);
    const employeeSocialCents = roundHalfUp(grossCents * profile.employeeSocialBasisPoints, 10000);
    const employerSocialCents = roundHalfUp(grossCents * profile.employerSocialBasisPoints, 10000);
    return {
      payrollId: `${runId}|${period}|${encodeURIComponent(row.personId)}|payroll`, runId, period,
      personId: row.personId, sourceRefs: row.sourceRefs.sort(), minutes: row.minutes,
      grossCents, employeeWithholdingCents, employeeSocialCents, employerSocialCents,
      netPayCents: grossCents - employeeWithholdingCents - employeeSocialCents,
      employerCostCents: grossCents + employerSocialCents,
      profileId: profile.profileId, status: 'synthetic-test-calculation',
    };
  });
  return payroll;
}

/** Allocate the synthetic monthly production pool by actual completed machine minutes. */
export function allocateV3T0069SyntheticOverhead({ runId, period, activities, profile = V3_T0069_FINANCE_PROFILE }) {
  id(runId, 'runId');
  profile = assertV3T0069FinanceProfile(profile);
  if (!Array.isArray(activities)) fail('versioned profile and activity evidence are required');
  const seen = new Set();
  const eligible = activities.map(row => {
    id(row?.sourceRef, 'activity.sourceRef');
    if (seen.has(row.sourceRef)) fail(`duplicate cost source ${row.sourceRef}`);
    seen.add(row.sourceRef);
    if (row.runId !== runId || row.period !== period || periodOf(row.date) !== period || row.status !== 'simulated_actual' || !Number.isFinite(row.minutes) || row.minutes <= 0) fail(`invalid productive time source ${row.sourceRef}`);
    const machineMinutes = row.machineMinutes ?? row.minutes;
    if (!Number.isFinite(machineMinutes) || machineMinutes <= 0) fail(`invalid machine time source ${row.sourceRef}`);
    const allocationWeight = Math.round(machineMinutes * 1_000_000);
    if (!Number.isSafeInteger(allocationWeight) || allocationWeight <= 0) fail(`machine time precision exceeds allocation limit ${row.sourceRef}`);
    return { ...row, machineMinutes, allocationWeight };
  }).sort((a, b) => a.sourceRef.localeCompare(b.sourceRef));
  if (!eligible.length) return { period, poolCents: profile.monthlyOverheadPoolCents, allocatedCents: 0, unallocatedCents: profile.monthlyOverheadPoolCents, allocations: [] };
  const totalMinutes = eligible.reduce((sum, row) => sum + row.allocationWeight, 0);
  if (!Number.isSafeInteger(totalMinutes) || totalMinutes <= 0) fail('positive productive machine minutes are required');
  const exact = eligible.map(row => ({ ...row, numerator: profile.monthlyOverheadPoolCents * row.allocationWeight }));
  const allocations = exact.map(row => ({ sourceRef: row.sourceRef, amountCents: Math.floor(row.numerator / totalMinutes), remainder: row.numerator % totalMinutes }));
  let leftover = profile.monthlyOverheadPoolCents - allocations.reduce((sum, row) => sum + row.amountCents, 0);
  const remainderOrder = [...allocations].sort((a, b) => b.remainder - a.remainder || a.sourceRef.localeCompare(b.sourceRef));
  for (let index = 0; index < leftover; index += 1) remainderOrder[index].amountCents += 1;
  for (const row of allocations) delete row.remainder;
  const allocatedCents = allocations.reduce((sum, row) => sum + row.amountCents, 0);
  if (allocatedCents + (profile.monthlyOverheadPoolCents - allocatedCents) !== profile.monthlyOverheadPoolCents) fail('overhead pool does not reconcile');
  return { period, poolCents: profile.monthlyOverheadPoolCents, allocatedCents, unallocatedCents: profile.monthlyOverheadPoolCents - allocatedCents, allocations };
}

export function calculateV3T0069ProductionCost({ runId, period, activityRef, materialIssues, minutes, overheadCents = 0, profile = V3_T0069_FINANCE_PROFILE }) {
  id(runId, 'runId'); id(activityRef, 'activityRef');
  profile = assertV3T0069FinanceProfile(profile);
  if (!/^\d{4}-\d{2}$/.test(period) || !Number.isFinite(minutes) || minutes <= 0) fail('production period and positive sourced minutes are required');
  cents(overheadCents, 'overheadCents');
  if (!Array.isArray(materialIssues)) fail('versioned profile and material issue evidence are required');
  const seen = new Set();
  const materialLines = materialIssues.map((row, index) => {
    id(row?.sourceRef, `materialIssues[${index}].sourceRef`); id(row?.materialId, `materialIssues[${index}].materialId`);
    if (seen.has(row.sourceRef)) fail(`duplicate material issue ${row.sourceRef}`);
    seen.add(row.sourceRef);
    if (!Number.isSafeInteger(row.quantity) || row.quantity <= 0) fail(`materialIssues[${index}].quantity must be a positive integer`);
    const amountCents = row.issueCostCents === undefined
      ? row.quantity * cents(row.movingAverageUnitCostCents, `materialIssues[${index}].movingAverageUnitCostCents`)
      : cents(row.issueCostCents, `materialIssues[${index}].issueCostCents`);
    return { sourceRef: row.sourceRef, materialId: row.materialId, quantity: row.quantity, amountCents };
  });
  const materialCents = materialLines.reduce((sum, row) => sum + row.amountCents, 0);
  const grossLaborCents = roundHalfUp(profile.grossHourlyRateCents * minutes, 60);
  const employerSocialCents = roundHalfUp(grossLaborCents * profile.employerSocialBasisPoints, 10000);
  const laborCents = grossLaborCents + employerSocialCents;
  const machineCents = roundHalfUp(profile.machineCostCentsPerHour * minutes, 60);
  return {
    runId, period, activityRef, profileId: profile.profileId,
    sourceRefs: [...new Set([activityRef, ...materialLines.map(row => row.sourceRef)])].sort(),
    minutes, materialLines, materialCents, grossLaborCents, employerSocialCents, laborCents, machineCents, overheadCents,
    totalCostCents: materialCents + laborCents + machineCents + overheadCents,
    status: 'synthetic-test-cost-nonposting',
  };
}

/** Extract only completed source-bound customer/product work and received material from a validated run. */
export function collectV3T0069FinancialSources(runState) {
  if (!runState || typeof runState !== 'object' || typeof runState.runId !== 'string' || !Array.isArray(runState.dayEvents) || !runState.modules?.product) fail('validated shared run state is required');
  validateV3RunState(runState);
  const runId = runState.runId;
  const product = runState.modules.product;
  const activities = [];
  const nonOutputActivities = [];
  const materialIssues = [];
  const timeRecords = [];
  const byActivity = new Map();
  for (const event of runState.dayEvents.filter(row => row.phase === 'customer_operation_completed')) {
    const operation = product.customerWorkOrderPlans?.find(row => row.workOrderId === event.result?.workOrderId)?.operations?.find(row => row.operationId === event.result?.operationId);
    if (!operation || operation.status !== 'completed' || operation.date > event.occurredAt) fail(`customer operation completion has no matching completed plan: ${event.sourceRef}`);
    const sourceRef = `${event.result.workOrderId}|${event.result.operationId}`;
    // D-0197 test proxy: operation duration stands in for machine running time;
    // the current run model does not provide a separate machine-time measure.
    const activity = { runId, sourceRef, date: event.occurredAt, period: periodOf(event.occurredAt), personId: operation.personId, equipmentId: operation.equipmentId, minutes: operation.hours * 60, machineMinutes: operation.hours * 60, status: 'simulated_actual', kind: 'customer-work', workOrderId: event.result.workOrderId, quantity: 1 };
    activities.push(activity); timeRecords.push(activity); byActivity.set(sourceRef, activity);
    for (const [materialId, quantity] of Object.entries(operation.materials ?? {})) materialIssues.push({ activityRef: sourceRef, materialId, quantity, date: event.occurredAt, sourceRef: `${sourceRef}|material:${materialId}` });
  }
  for (const assignment of product.assignments ?? []) {
    if (assignment.status !== 'completed') continue;
    const sourceRef = assignment.assignmentId;
    const time = assignment.timeEvidence;
    if (time?.status !== 'simulated_actual' || time.sourceRef !== sourceRef || time.period !== periodOf(assignment.completedAt)) fail(`product assignment lacks completed modeled-time evidence: ${sourceRef}`);
    // D-0197 test proxy: operation duration stands in for machine running time;
    // the current run model does not provide a separate machine-time measure.
    const activity = { runId, sourceRef, date: assignment.completedAt, period: time.period, personId: assignment.personId, equipmentId: assignment.equipmentId, minutes: time.minutes, machineMinutes: time.minutes, status: 'simulated_actual', kind: assignment.outputQuantity > 0 ? 'own-product' : 'non-output-work', productId: assignment.productId, quantity: assignment.outputQuantity };
    timeRecords.push(activity);
    if (assignment.outputQuantity > 0) { activities.push(activity); byActivity.set(sourceRef, activity); }
    else nonOutputActivities.push(activity);
    for (const [materialId, quantity] of Object.entries(assignment.materials ?? {})) materialIssues.push({ activityRef: sourceRef, materialId, quantity, date: assignment.completedAt, sourceRef: `${sourceRef}|material:${materialId}` });
  }
  for (const instruction of product.equipmentInstructions ?? []) {
    const instructionEvent = runState.dayEvents.find(row => row.phase === 'equipment_instruction_completed' && row.sourceRef === instruction.sourceRef);
    if (!instructionEvent || instructionEvent.occurredAt !== instruction.completedAt || instructionEvent.result?.record?.durationMinutes !== instruction.durationMinutes) fail(`equipment instruction lacks matching completed time evidence: ${instruction.instructionId}`);
    timeRecords.push({ runId, sourceRef: instruction.sourceRef, date: instruction.completedAt, period: instruction.period, personId: instruction.personId, minutes: instruction.durationMinutes, status: 'simulated_actual', kind: 'paid-training' });
  }
  const receipts = [];
  for (const movement of product.materialMovements ?? []) {
    const invoice = product.supplierInvoiceEvidence?.find(row => row.receiptMovementId === movement.movementId && row.status === 'pending_non_posting');
    const shipment = product.materialShipments?.find(row => row.shipmentId === movement.shipmentId && row.status === 'received');
    if (!invoice || !shipment || invoice.amountCents <= 0 || invoice.materialId !== movement.materialId || invoice.quantity !== movement.quantity || invoice.invoiceDate !== movement.date) fail(`material receipt lacks matching supplier invoice evidence: ${movement.movementId}`);
    receipts.push({ kind: 'receipt', materialId: movement.materialId, sourceRef: invoice.invoiceId, date: movement.date, quantity: movement.quantity, amountCents: invoice.amountCents, invoiceId: invoice.invoiceId, movementId: movement.movementId });
  }
  const employeeIds = new Set((product.people ?? []).map(row => row.id));
  for (const time of timeRecords) if (!employeeIds.has(time.personId)) fail(`completed work refers to unknown employee ${time.personId}`);
  for (const issue of materialIssues) if (!byActivity.has(issue.activityRef)) fail(`material issue is orphaned: ${issue.sourceRef}`);
  return { runId, activities: activities.sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef)), nonOutputActivities: nonOutputActivities.sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef)), timeRecords: timeRecords.sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef)), receipts: receipts.sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef)), materialIssues: materialIssues.sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef)) };
}

export function buildV3T0069SyntheticProductionAccounts({ runState, profile = V3_T0069_FINANCE_PROFILE }) {
  profile = assertV3T0069FinanceProfile(profile);
  const sources = collectV3T0069FinancialSources(runState);
  const periods = [...new Set([...periodsBetween(runState.startDate, runState.currentDate), ...sources.activities.map(row => row.period), ...sources.timeRecords.map(row => row.period)])].sort();
  const payroll = periods.flatMap(period => calculateV3T0069SyntheticPayroll({ runId: sources.runId, period, timeRecords: sources.timeRecords.filter(row => row.period === period), profile }));
  const overhead = periods.map(period => allocateV3T0069SyntheticOverhead({ runId: sources.runId, period, activities: sources.activities.filter(row => row.period === period), profile }));
  const materialResults = new Map();
  const materialIds = [...new Set([...sources.receipts.map(row => row.materialId), ...sources.materialIssues.map(row => row.materialId)])].sort();
  for (const materialId of materialIds) {
    const movements = [
      ...sources.receipts.filter(row => row.materialId === materialId),
      ...sources.materialIssues.filter(row => row.materialId === materialId).map(row => ({ ...row, kind: 'issue' })),
    ].sort((a, b) => a.date.localeCompare(b.date) || (a.kind === b.kind ? a.sourceRef.localeCompare(b.sourceRef) : a.kind === 'receipt' ? -1 : 1));
    materialResults.set(materialId, valueV3T0069MovingAverageMaterial({ materialId, openingQuantity: 0, openingValueCents: 0, movements }));
  }
  const issueBySource = new Map([...materialResults.values()].flatMap(result => result.issues.map(row => [row.sourceRef, row])));
  const activityCosts = sources.activities.map(activity => {
    const overheadCents = overhead.find(row => row.period === activity.period)?.allocations.find(row => row.sourceRef === activity.sourceRef)?.amountCents ?? 0;
    const issues = sources.materialIssues.filter(row => row.activityRef === activity.sourceRef).map(row => {
      const valued = issueBySource.get(row.sourceRef);
      if (!valued) fail(`material issue has no E3 valuation: ${row.sourceRef}`);
      return { sourceRef: row.sourceRef, materialId: row.materialId, quantity: row.quantity, issueCostCents: valued.costCents };
    });
    return { ...activity, cost: calculateV3T0069ProductionCost({ runId: sources.runId, period: activity.period, activityRef: activity.sourceRef, minutes: activity.minutes, materialIssues: issues, overheadCents, profile }) };
  });
  const nonOutputCosts = sources.nonOutputActivities.map(activity => ({ ...activity, machineCostCents: roundHalfUp(profile.machineCostCentsPerHour * activity.machineMinutes, 60), status: 'synthetic-period-expense-nonposting' }));
  return { version: 'V3-T0069-SYNTHETIC-COSTS-1', runId: sources.runId, profileId: profile.profileId, postingEffect: 'none', sources, payroll, overhead, materialValuation: Object.fromEntries(materialResults), activityCosts, nonOutputCosts, status: 'synthetic-test-costs-complete' };
}

/** Moving-average material valuation for test evidence. Opening quantity/value must be explicit. */
export function valueV3T0069MovingAverageMaterial({ materialId, openingQuantity = 0, openingValueCents = 0, movements }) {
  id(materialId, 'materialId');
  if (!Number.isSafeInteger(openingQuantity) || openingQuantity < 0 || !Number.isSafeInteger(openingValueCents) || openingValueCents < 0 || !Array.isArray(movements)) fail('explicit nonnegative opening and ordered material movements are required');
  let quantity = openingQuantity;
  let valueCents = openingValueCents;
  let lastDate = '';
  const sourceRefs = new Set();
  const issues = [];
  const periodClosingMap = {};
  for (const [index, row] of movements.entries()) {
    id(row?.sourceRef, `movements[${index}].sourceRef`);
    if (sourceRefs.has(row.sourceRef)) fail(`duplicate material movement ${row.sourceRef}`);
    sourceRefs.add(row.sourceRef);
    const date = row.date; periodOf(date);
    if (date < lastDate || row.materialId !== materialId || !Number.isSafeInteger(row.quantity) || row.quantity <= 0 || !['receipt', 'issue'].includes(row.kind)) fail(`invalid or unordered material movement ${row.sourceRef}`);
    lastDate = date;
    if (row.kind === 'receipt') {
      cents(row.amountCents, `receipt ${row.sourceRef}.amountCents`);
      if (row.amountCents === 0) fail(`receipt ${row.sourceRef} must have positive evidenced value`);
      quantity += row.quantity; valueCents += row.amountCents;
    } else {
      if (row.amountCents !== undefined) fail(`issue ${row.sourceRef} cannot supply its own cost`);
      if (row.quantity > quantity) fail(`material issue ${row.sourceRef} exceeds available quantity`);
      const costCents = roundHalfUp(valueCents * row.quantity, quantity);
      quantity -= row.quantity; valueCents -= costCents;
      issues.push({ sourceRef: row.sourceRef, date, period: periodOf(date), materialId, quantity: row.quantity, costCents });
    }
    periodClosingMap[periodOf(date)] = { quantity, valueCents };
  }
  return { method: 'E3-moving-average', materialId, opening: { quantity: openingQuantity, valueCents: openingValueCents }, issues, closing: { quantity, valueCents }, periodClosings: periodClosingMap, movementSourceRefs: [...sourceRefs] };
}

export function buildV3T0069BalancedJournal({ runId, events }) {
  id(runId, 'runId');
  if (!Array.isArray(events)) fail('journal events are required');
  const seen = new Set();
  const seenSources = new Set();
  const lines = [];
  for (const event of events) {
    id(event?.eventId, 'event.eventId'); id(event?.sourceRef, 'event.sourceRef');
    if (seen.has(event.eventId)) fail(`duplicate journal event ${event.eventId}`);
    seen.add(event.eventId);
    if (seenSources.has(event.sourceRef)) fail(`duplicate journal source ${event.sourceRef}`);
    seenSources.add(event.sourceRef);
    if (event.runId !== runId) fail(`journal event ${event.eventId} belongs to another run`);
    const amount = cents(event.amountCents, `event ${event.eventId}.amountCents`);
    if (amount === 0) continue;
    if (!Array.isArray(event.postings) || event.postings.length < 2) fail(`event ${event.eventId} needs at least two postings`);
    const rows = event.postings.map((posting, index) => {
      id(posting.account, `posting ${index}.account`);
      const debitCents = cents(posting.debitCents, `posting ${index}.debitCents`);
      const creditCents = cents(posting.creditCents, `posting ${index}.creditCents`);
      if ((debitCents === 0) === (creditCents === 0)) fail(`posting ${index} must have exactly one nonzero side`);
      return { lineId: `${event.eventId}|${index + 1}`, runId, eventId: event.eventId, sourceRef: event.sourceRef, date: event.date, period: periodOf(event.date), profileId: event.profileId ?? null, account: posting.account, debitCents, creditCents };
    });
    const debit = rows.reduce((sum, row) => sum + row.debitCents, 0);
    const credit = rows.reduce((sum, row) => sum + row.creditCents, 0);
    if (debit !== credit || debit !== amount) fail(`journal event ${event.eventId} is not balanced to its source amount`);
    lines.push(...rows);
  }
  if (new Set(lines.map(row => row.lineId)).size !== lines.length) fail('journal contains duplicate line IDs');
  const debitCents = lines.reduce((sum, row) => sum + row.debitCents, 0);
  const creditCents = lines.reduce((sum, row) => sum + row.creditCents, 0);
  if (debitCents !== creditCents) fail('annual journal is not balanced');
  return { version: 'V3-T0069-SYNTHETIC-GL-1', runId, postingEffect: 'none', lines, totals: { debitCents, creditCents }, balanced: true };
}

function lastWorkdayOfMonth(period) {
  const [year, month] = period.split('-').map(Number);
  const date = new Date(Date.UTC(year, month, 0));
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}
function lastCalendarDayOfMonth(period) {
  const [year, month] = period.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}
function customerDueDate(invoiceDate) {
  const date = new Date(`${invoiceDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 13); // invoice date is day 1 under D-0165
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
function addScenarioJournal(events, { eventId, sourceRef, runId, date, amountCents, postings, profileId = V3_T0069_FINANCE_PROFILE_ID }) {
  if (amountCents === 0) return;
  events.push({ eventId, sourceRef, runId, date, amountCents, postings, profileId });
}
function accountNet(lines, account) {
  return lines.filter(row => row.account === account).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);
}
function expectedV3T0069ExpenseBalances(production, cutoff) {
  const activities = production.activityCosts.filter(row => row.date <= cutoff);
  const nonOutput = production.nonOutputCosts.filter(row => row.date <= cutoff);
  const payrollAccruedCents = production.payroll.filter(row => lastWorkdayOfMonth(row.period) <= cutoff).reduce((sum, row) => sum + row.employerCostCents, 0);
  const payrollAbsorbedCents = activities.reduce((sum, row) => sum + row.cost.laborCents, 0);
  const machineSourceCents = activities.reduce((sum, row) => sum + row.cost.machineCents, 0) + nonOutput.reduce((sum, row) => sum + row.machineCostCents, 0);
  const machineAbsorbedCents = activities.reduce((sum, row) => sum + row.cost.machineCents, 0);
  const overheadSourceCents = production.overhead.filter(row => lastWorkdayOfMonth(row.period) <= cutoff).reduce((sum, row) => sum + row.poolCents, 0);
  const overheadAbsorbedCents = activities.reduce((sum, row) => sum + row.cost.overheadCents, 0);
  return {
    payrollExpenseCents: payrollAccruedCents - payrollAbsorbedCents,
    machineCostExpenseCents: machineSourceCents - machineAbsorbedCents,
    manufacturingOverheadExpenseCents: overheadSourceCents - overheadAbsorbedCents,
    syntheticCostSourceCents: -(machineSourceCents + overheadSourceCents),
  };
}

/**
 * Isolated annual accounting mirror for T-0069. The only mutating operational
 * state is supplied as evidence; this function returns a non-posting journal.
 */
export function reconcileV3T0069SyntheticYear({ runState, financeState, profile = V3_T0069_FINANCE_PROFILE }) {
  if (!financeState || financeState.runId !== runState?.runId) fail('matching validated run and finance states are required');
  profile = assertV3T0069FinanceProfile(profile);
  validateV3RunState(runState);
  const endDate = runState.currentDate;
  const base = projectV3FinanceLedger(financeState, endDate);
  const production = buildV3T0069SyntheticProductionAccounts({ runState, profile });
  const extraEvents = [];
  // A single operational activity may feed multiple synthetic cost buckets.
  // Keep the upstream source embedded while making each journal event source unique.
  const push = (key, sourceRef, date, amountCents, postings) => addScenarioJournal(extraEvents, { eventId: `${runState.runId}|T0069|${key}`, sourceRef: `${sourceRef}|${key}`, runId: runState.runId, date, amountCents, postings, profileId: profile.profileId });

  // D-0174 supplier AP remains the source of invoice and payment amounts.
  for (const invoice of financeState.supplierInvoices ?? []) {
    push(`supplier-invoice:${invoice.invoiceId}`, invoice.sourceRef, invoice.invoiceDate, invoice.amountCents, [
      { account: 'raw_material_inventory', debitCents: invoice.amountCents, creditCents: 0 },
      { account: 'supplier_accounts_payable', debitCents: 0, creditCents: invoice.amountCents },
    ]);
    const payment = financeState.events.find(row => row.financeType === 'supplier-payment-executed' && row.invoiceId === invoice.invoiceId);
    if (payment) push(`supplier-payment:${payment.eventId}`, payment.sourceRef, payment.paymentDate, payment.amountCents, [
      { account: 'supplier_accounts_payable', debitCents: payment.amountCents, creditCents: 0 },
      { account: 'bank', debitCents: 0, creditCents: payment.amountCents },
    ]);
  }

  // Payroll is accrued from completed simulated time. No cash settlement date is
  // authorized by D-0197, so payables remain open and payroll cash stays pending.
  for (const row of production.payroll) {
    push(`payroll-accrual:${row.payrollId}`, row.sourceRefs.join('|'), lastWorkdayOfMonth(row.period), row.employerCostCents, [
      { account: 'payroll_expense', debitCents: row.employerCostCents, creditCents: 0 },
      { account: 'net_pay_payable', debitCents: 0, creditCents: row.netPayCents },
      { account: 'scenario_withholding_payable', debitCents: 0, creditCents: row.employeeWithholdingCents },
      { account: 'scenario_employee_social_payable', debitCents: 0, creditCents: row.employeeSocialCents },
      { account: 'scenario_employer_social_payable', debitCents: 0, creditCents: row.employerSocialCents },
    ]);
  }

  // Receipts/consumption and cost allocation are non-posting test sources; they do not alter physical stock or cash.
  for (const row of production.materialValuation ? Object.values(production.materialValuation) : []) {
    const receiptByRef = new Map(production.sources.receipts.filter(item => item.materialId === row.materialId).map(item => [item.sourceRef, item]));
    for (const issue of row.issues) {
      const source = production.sources.materialIssues.find(item => item.sourceRef === issue.sourceRef);
      if (!source) fail(`E3 issue has no operation source: ${issue.sourceRef}`);
      push(`material-issue:${issue.sourceRef}`, issue.sourceRef, issue.date, issue.costCents, [
        { account: 'work_in_progress', debitCents: issue.costCents, creditCents: 0 },
        { account: 'raw_material_inventory', debitCents: 0, creditCents: issue.costCents },
      ]);
    }
    for (const receipt of receiptByRef.values()) {
      if (!(financeState.supplierInvoices ?? []).some(item => item.invoiceId === receipt.invoiceId)) fail(`material receipt ${receipt.sourceRef} has no D-0174 AP mirror`);
    }
  }

  for (const pool of production.overhead) {
    if (pool.poolCents > 0) push(`overhead-source:${pool.period}`, `${profile.profileId}|overhead-pool|${pool.period}`, lastWorkdayOfMonth(pool.period), pool.poolCents, [
      { account: 'manufacturing_overhead_expense', debitCents: pool.poolCents, creditCents: 0 },
      { account: 'synthetic_cost_source', debitCents: 0, creditCents: pool.poolCents },
    ]);
  }
  for (const activity of production.activityCosts) {
    const cost = activity.cost;
    if (cost.materialCents > 0) {
      // Material issue is already debited to WIP above; no duplicate posting here.
    }
    if (cost.laborCents > 0) push(`labor-absorption:${activity.sourceRef}`, activity.sourceRef, activity.date, cost.laborCents, [
      { account: 'work_in_progress', debitCents: cost.laborCents, creditCents: 0 },
      { account: 'payroll_expense', debitCents: 0, creditCents: cost.laborCents },
    ]);
    if (cost.machineCents > 0) push(`machine-cost:${activity.sourceRef}`, `${profile.profileId}|machine|${activity.sourceRef}`, activity.date, cost.machineCents, [
      { account: 'machine_cost_expense', debitCents: cost.machineCents, creditCents: 0 },
      { account: 'synthetic_cost_source', debitCents: 0, creditCents: cost.machineCents },
    ]);
    if (cost.machineCents > 0) push(`machine-absorption:${activity.sourceRef}`, activity.sourceRef, activity.date, cost.machineCents, [
      { account: 'work_in_progress', debitCents: cost.machineCents, creditCents: 0 },
      { account: 'machine_cost_expense', debitCents: 0, creditCents: cost.machineCents },
    ]);
    if (cost.overheadCents > 0) push(`overhead-absorption:${activity.sourceRef}`, activity.sourceRef, activity.date, cost.overheadCents, [
      { account: 'work_in_progress', debitCents: cost.overheadCents, creditCents: 0 },
      { account: 'manufacturing_overhead_expense', debitCents: 0, creditCents: cost.overheadCents },
    ]);
  }
  for (const row of production.nonOutputCosts) if (row.machineCostCents > 0) push(`non-output-machine-cost:${row.sourceRef}`, `${profile.profileId}|non-output-machine|${row.sourceRef}`, row.date, row.machineCostCents, [
    { account: 'machine_cost_expense', debitCents: row.machineCostCents, creditCents: 0 },
    { account: 'synthetic_cost_source', debitCents: 0, creditCents: row.machineCostCents },
  ]);

  const product = runState.modules.product;
  const deliveryByOrder = new Map(runState.dayEvents.filter(row => row.phase === 'customer_delivery').map(row => [row.result.workOrderId, row]));
  const customerActivities = new Map();
  const customerCogsRows = [];
  for (const activity of production.activityCosts.filter(row => row.kind === 'customer-work')) {
    const rows = customerActivities.get(activity.workOrderId) ?? [];
    rows.push(activity); customerActivities.set(activity.workOrderId, rows);
  }
  for (const [workOrderId, activities] of customerActivities) {
    const delivery = deliveryByOrder.get(workOrderId);
    if (!delivery) fail(`costed customer work order ${workOrderId} has no delivery source`);
    const total = activities.reduce((sum, row) => sum + row.cost.totalCostCents, 0);
    if (total > 0) push(`customer-cogs:${workOrderId}`, delivery.sourceRef, delivery.occurredAt, total, [
      { account: 'cost_of_goods_sold', debitCents: total, creditCents: 0 },
      { account: 'work_in_progress', debitCents: 0, creditCents: total },
    ]);
    customerCogsRows.push({ workOrderId, date: delivery.occurredAt, amountCents: total });
  }

  const productLots = [];
  for (const activity of production.activityCosts.filter(row => row.kind === 'own-product')) {
    push(`product-fg:${activity.sourceRef}`, activity.sourceRef, activity.date, activity.cost.totalCostCents, [
      { account: 'finished_goods_inventory', debitCents: activity.cost.totalCostCents, creditCents: 0 },
      { account: 'work_in_progress', debitCents: 0, creditCents: activity.cost.totalCostCents },
    ]);
    productLots.push({ productId: activity.productId, date: activity.date, sourceRef: activity.sourceRef, quantity: activity.quantity, remainingQuantity: activity.quantity, remainingCostCents: activity.cost.totalCostCents });
  }
  const productReceipts = [];
  const productCogsRows = [];
  const sales = [...(product.productSales ?? [])].filter(row => row.dispatchId && row.dispatchDate).sort((a, b) => a.dispatchDate.localeCompare(b.dispatchDate) || a.saleId.localeCompare(b.saleId));
  for (const sale of sales) {
    let needed = sale.quantity; let cogsCents = 0;
    for (const lot of productLots.filter(row => row.productId === sale.productId && row.remainingQuantity > 0).sort((a, b) => a.date.localeCompare(b.date) || a.sourceRef.localeCompare(b.sourceRef))) {
      const take = Math.min(needed, lot.remainingQuantity);
      const partCost = take === lot.remainingQuantity ? lot.remainingCostCents : roundHalfUp(lot.remainingCostCents * take, lot.remainingQuantity);
      lot.remainingQuantity -= take; lot.remainingCostCents -= partCost; needed -= take; cogsCents += partCost;
      if (!needed) break;
    }
    if (needed) fail(`product dispatch ${sale.saleId} exceeds valued FIFO finished goods`);
    push(`product-cogs:${sale.saleId}`, sale.dispatchSourceRef, sale.dispatchDate, cogsCents, [
      { account: 'cost_of_goods_sold', debitCents: cogsCents, creditCents: 0 },
      { account: 'finished_goods_inventory', debitCents: 0, creditCents: cogsCents },
    ]);
    productCogsRows.push({ saleId: sale.saleId, date: sale.dispatchDate, amountCents: cogsCents });
    const net = cents(sale.netPriceCents, `product sale ${sale.saleId}.netPriceCents`);
    const tax = roundHalfUp(net * 1900, 10000); // D-0165: SimTAX per explicit invoice position.
    const gross = net + tax;
    const invoiceDate = sale.dispatchDate;
    const dueDate = customerDueDate(invoiceDate);
    push(`product-invoice:${sale.saleId}`, `${sale.saleId}|synthetic-invoice`, invoiceDate, gross, [
      { account: 'trade_receivables', debitCents: gross, creditCents: 0 },
      { account: 'product_revenue', debitCents: 0, creditCents: net },
      ...(tax ? [{ account: 'simtax_payable', debitCents: 0, creditCents: tax }] : []),
    ]);
    if (dueDate <= endDate) push(`product-receipt:${sale.saleId}`, `${sale.saleId}|synthetic-receipt|${dueDate}`, dueDate, gross, [
      { account: 'bank', debitCents: gross, creditCents: 0 },
      { account: 'trade_receivables', debitCents: 0, creditCents: gross },
    ]);
    productReceipts.push({ saleId: sale.saleId, invoiceDate, dueDate, netCents: net, simTaxCents: tax, grossCents: gross });
  }

  const syntheticJournal = buildV3T0069BalancedJournal({ runId: runState.runId, events: extraEvents });
  const lines = [...base.lines, ...syntheticJournal.lines].sort((a, b) => (a.effectiveDate ?? a.date).localeCompare(b.effectiveDate ?? b.date) || (a.sourceEventId ?? a.eventId).localeCompare(b.sourceEventId ?? b.eventId) || a.lineId.localeCompare(b.lineId));
  const totalDebits = lines.reduce((sum, row) => sum + row.debitCents, 0);
  const totalCredits = lines.reduce((sum, row) => sum + row.creditCents, 0);
  if (totalDebits !== totalCredits) fail('combined annual journal does not balance');
  const baseFinance = reconcileV3Finance(financeState, endDate);
  const payrollAccruedCents = production.payroll.reduce((sum, row) => sum + row.employerCostCents, 0);
  const ownProductReceipts = productReceipts.filter(row => row.dueDate <= endDate).reduce((sum, row) => sum + row.grossCents, 0);
  const expectedBankCents = baseFinance.stocks.bankCents + ownProductReceipts;
  const actualBankCents = accountNet(lines, 'bank');
  const rawMaterialCents = accountNet(lines, 'raw_material_inventory');
  const workInProgressCents = accountNet(lines, 'work_in_progress');
  const finishedGoodsCents = accountNet(lines, 'finished_goods_inventory');
  const expectedRawMaterialCents = Object.values(production.materialValuation).reduce((sum, row) => sum + row.closing.valueCents, 0);
  const expectedFinishedGoodsCents = productLots.reduce((sum, row) => sum + row.remainingCostCents, 0);
  if (actualBankCents !== expectedBankCents) fail(`annual bank journal does not reconcile (${actualBankCents} != ${expectedBankCents})`);
  if (rawMaterialCents !== expectedRawMaterialCents) fail(`raw-material inventory does not reconcile (${rawMaterialCents} != ${expectedRawMaterialCents})`);
  if (workInProgressCents !== 0) fail(`year-end WIP remains ${workInProgressCents} cents`);
  if (finishedGoodsCents !== expectedFinishedGoodsCents) fail(`finished-goods inventory does not reconcile (${finishedGoodsCents} != ${expectedFinishedGoodsCents})`);
  const payrollPayablesCents = -['net_pay_payable', 'scenario_withholding_payable', 'scenario_employee_social_payable', 'scenario_employer_social_payable'].reduce((sum, account) => sum + accountNet(lines, account), 0);
  if (payrollPayablesCents !== payrollAccruedCents) fail(`synthetic payroll liabilities do not equal accrued payroll (${payrollPayablesCents} != ${payrollAccruedCents})`);
  const supplierApCents = accountNet(lines, 'supplier_accounts_payable');
  if (supplierApCents !== baseFinance.stocks.supplierAccountsPayableCents) fail('supplier AP mirror differs from the D-0174 subledger');
  const expectedExpenseBalances = expectedV3T0069ExpenseBalances(production, endDate);
  const actualExpenseBalances = {
    payrollExpenseCents: accountNet(lines, 'payroll_expense'),
    machineCostExpenseCents: accountNet(lines, 'machine_cost_expense'),
    manufacturingOverheadExpenseCents: accountNet(lines, 'manufacturing_overhead_expense'),
    syntheticCostSourceCents: accountNet(lines, 'synthetic_cost_source'),
  };
  for (const key of Object.keys(expectedExpenseBalances)) if (actualExpenseBalances[key] !== expectedExpenseBalances[key]) fail(`annual ${key} does not reconcile (${actualExpenseBalances[key]} != ${expectedExpenseBalances[key]})`);
  const periodSet = new Set(periodsBetween(runState.startDate, endDate));
  for (const row of [...production.sources.activities, ...production.sources.timeRecords, ...production.sources.receipts]) periodSet.add(row.period ?? periodOf(row.date));
  for (const event of financeState.events ?? []) {
    const date = event.effectiveDate ?? event.paymentDate ?? event.date;
    if (date) periodSet.add(periodOf(date));
  }
  for (const invoice of [...(financeState.invoices ?? []), ...(financeState.supplierInvoices ?? [])]) {
    const date = invoice.invoiceDate ?? invoice.issuedAt;
    if (date) periodSet.add(periodOf(date));
  }
  const periods = [...periodSet].filter(period => period <= periodOf(endDate)).sort();
  const monthlyControls = [];
  for (const period of periods) {
    const cutoff = lastCalendarDayOfMonth(period);
    const monthLines = lines.filter(row => (row.effectiveDate ?? row.date) <= cutoff);
    const monthDebits = monthLines.reduce((sum, row) => sum + row.debitCents, 0);
    const monthCredits = monthLines.reduce((sum, row) => sum + row.creditCents, 0);
    if (monthDebits !== monthCredits) fail(`journal does not balance at ${period} close`);
    const financeMonth = reconcileV3Finance(financeState, cutoff);
    const payrollAccruedToDate = production.payroll.filter(row => row.period <= period).reduce((sum, row) => sum + row.employerCostCents, 0);
    const ownReceiptsToDate = productReceipts.filter(row => row.dueDate <= cutoff).reduce((sum, row) => sum + row.grossCents, 0);
    const expectedBank = financeMonth.stocks.bankCents + ownReceiptsToDate;
    const rawExpected = Object.values(production.materialValuation).reduce((sum, row) => {
      const value = Object.entries(row.periodClosings).filter(([month]) => month <= period).sort(([a], [b]) => a.localeCompare(b)).at(-1)?.[1].valueCents ?? row.opening.valueCents;
      return sum + value;
    }, 0);
    const productProducedToDate = production.activityCosts.filter(row => row.kind === 'own-product' && row.date <= cutoff).reduce((sum, row) => sum + row.cost.totalCostCents, 0);
    const productCogsToDate = productCogsRows.filter(row => row.date <= cutoff).reduce((sum, row) => sum + row.amountCents, 0);
    const expectedFinishedGoods = productProducedToDate - productCogsToDate;
    const productInvoicesToDate = productReceipts.filter(row => row.invoiceDate <= cutoff);
    const productReceiptsToDate = productReceipts.filter(row => row.dueDate <= cutoff);
    const expectedReceivables = financeMonth.stocks.receivablesCents
      + productInvoicesToDate.reduce((sum, row) => sum + row.grossCents, 0)
      - productReceiptsToDate.reduce((sum, row) => sum + row.grossCents, 0);
    const expectedSimTax = financeMonth.stocks.simTaxPayableCents + productInvoicesToDate.reduce((sum, row) => sum + row.simTaxCents, 0);
    const expectedRevenue = financeMonth.flows.recognizedRevenueCents + productInvoicesToDate.reduce((sum, row) => sum + row.netCents, 0);
    const expectedCogs = [...customerCogsRows, ...productCogsRows].filter(row => row.date <= cutoff).reduce((sum, row) => sum + row.amountCents, 0);
    const payrollLiabilities = -['net_pay_payable', 'scenario_withholding_payable', 'scenario_employee_social_payable', 'scenario_employer_social_payable'].reduce((sum, account) => sum + accountNet(monthLines, account), 0);
    const expectedExpenses = expectedV3T0069ExpenseBalances(production, cutoff);
    const actuals = {
      bankCents: accountNet(monthLines, 'bank'),
      supplierApCents: accountNet(monthLines, 'supplier_accounts_payable'),
      payrollLiabilitiesCents: payrollLiabilities,
      rawMaterialCents: accountNet(monthLines, 'raw_material_inventory'),
      workInProgressCents: accountNet(monthLines, 'work_in_progress'),
      finishedGoodsCents: accountNet(monthLines, 'finished_goods_inventory'),
      receivablesCents: accountNet(monthLines, 'trade_receivables'),
      simTaxPayableCents: -accountNet(monthLines, 'simtax_payable'),
      revenueCents: -accountNet(monthLines, 'customer_revenue') - accountNet(monthLines, 'product_revenue'),
      cogsCents: accountNet(monthLines, 'cost_of_goods_sold'),
      ...Object.fromEntries(Object.keys(expectedExpenses).map(key => [key, accountNet(monthLines, key.replace(/Cents$/, '').replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`))])),
    };
    const expected = {
      bankCents: expectedBank,
      supplierApCents: financeMonth.stocks.supplierAccountsPayableCents,
      payrollLiabilitiesCents: payrollAccruedToDate,
      rawMaterialCents: rawExpected,
      workInProgressCents: 0,
      finishedGoodsCents: expectedFinishedGoods,
      receivablesCents: expectedReceivables,
      simTaxPayableCents: expectedSimTax,
      revenueCents: expectedRevenue,
      cogsCents: expectedCogs,
      ...expectedExpenses,
    };
    for (const key of Object.keys(expected)) if (actuals[key] !== expected[key]) fail(`${period} ${key} does not reconcile (${actuals[key]} != ${expected[key]})`);
    monthlyControls.push({ period, cutoff, balanced: true, controls: actuals });
  }
  const journalSummary = {
    lineCount: lines.length, debitCents: totalDebits, creditCents: totalCredits, balanced: true,
    sha256: createHash('sha256').update(JSON.stringify(lines)).digest('hex'),
  };
  return {
    version: 'V3-T0069-SYNTHETIC-ANNUAL-RECONCILIATION-1', runId: runState.runId, profileId: profile.profileId,
    status: 'PASS', postingEffect: 'none', endDate,
    journal: journalSummary,
    controls: { bank: { expectedCents: expectedBankCents, actualCents: actualBankCents }, supplierApCents, payrollPayables: { expectedCents: payrollAccruedCents, actualCents: payrollPayablesCents }, payrollCashStatus: 'PENDING-no-authorized-settlement-schedule', expenses: { expected: expectedExpenseBalances, actual: actualExpenseBalances }, rawMaterial: { expectedCents: expectedRawMaterialCents, actualCents: rawMaterialCents }, workInProgressCents, finishedGoods: { expectedCents: expectedFinishedGoodsCents, actualCents: finishedGoodsCents }, monthly: monthlyControls },
    summary: {
      payrollRows: production.payroll.length,
      grossPayrollCents: production.payroll.reduce((sum, row) => sum + row.grossCents, 0),
      employerSocialCents: production.payroll.reduce((sum, row) => sum + row.employerSocialCents, 0),
      payrollCashCents: 0,
      payrollCashStatus: 'PENDING-no-authorized-settlement-schedule',
      activityCount: production.activityCosts.length,
      directMaterialIssueCents: production.activityCosts.reduce((sum, row) => sum + row.cost.materialCents, 0),
      laborCostAllocatedCents: production.activityCosts.reduce((sum, row) => sum + row.cost.laborCents, 0),
      machineCostCents: production.activityCosts.reduce((sum, row) => sum + row.cost.machineCents, 0) + production.nonOutputCosts.reduce((sum, row) => sum + row.machineCostCents, 0),
      overheadAllocatedCents: production.activityCosts.reduce((sum, row) => sum + row.cost.overheadCents, 0),
      cogsCents: accountNet(lines, 'cost_of_goods_sold'),
      productRevenueCents: productReceipts.reduce((sum, row) => sum + row.netCents, 0),
      productSimTaxCents: productReceipts.reduce((sum, row) => sum + row.simTaxCents, 0),
      productGrossReceiptsCents: ownProductReceipts,
    },
    production, productReceipts,
    limitations: ['Nur T-0069-Testprofil D-0197; keine gesetzliche Payroll-/Steuerabrechnung.', 'Nicht-postender Testjournalspiegel; keine operative FinanceRuntime- oder V3-COGS-Buchung.', 'Payroll-Zahlungs-/Abführungstermine sind nicht autorisiert; die Testlaufzeit erfasst nur Aufwand und offene synthetische Verbindlichkeiten, Cash bleibt PENDING.', 'Die dynamische BAB der Produktversion bleibt davon getrennt.', 'Produktverkaufsrechnung/-zahlung ist eine explizite Testfixture auf Basis des angenommenen Dispatchs und der bestätigten 14-Tage-/SimTAX-Spielregeln.'],
  };
}
