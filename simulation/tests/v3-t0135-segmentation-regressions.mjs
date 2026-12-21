import assert from 'node:assert/strict';
import {
  createV3ProductState,
  createV3Product,
  defineV3ProductSteps,
  estimateV3Product,
  planV3ProductStep,
  completeV3ProductStep,
  advanceV3ProductDate,
  planV3PersonnelAbsence,
  planV3EquipmentInstruction,
  recordV3EquipmentInstruction,
  planV3CustomerWorkOrder,
  validateV3ProductWorkdayAssignments,
} from '../operations/v3-product-lifecycle.js';

const line = {
  id: 'direct-steel', amountCents: 100, variable: true, unit: 'EUR',
  sourceRef: 'synthetic:test:t0135-steel',
  roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: 100,
};
const stateInputs = (runId, { hoursPerDay = 8, commitments = [] } = {}) => ({
  runId, currentDate: '2027-01-04',
  people: [{ id: 'worker', hoursPerDay, skills: ['turning'], competencies: { fach: 100, methoden: 100, sozial: 100, individual: 100 }, motivation: 100 }],
  equipment: [{ id: 'bench', hoursPerDay, capabilities: ['turning'], condition: 100, bonus: { production: 0.25 } }],
  materials: [{ id: 'steel', quantity: 1 }], finishedGoodsCapacity: 1, finishedGoodsUsed: 0, commitments,
});
const makeTenHourStep = (runId, inputs, standardHours = 13.2) => {
  let value = createV3ProductState(stateInputs(runId, inputs));
  if (value.equipment.length) {
    value = planV3EquipmentInstruction(value, { instructionId: `${runId}-instruction`, personId: 'worker', equipmentId: 'bench', plannedDate: value.currentDate, sourceRef: `instruction:${runId}-instruction` });
    value = recordV3EquipmentInstruction(value, { instructionId: `${runId}-instruction` });
    value = advanceV3ProductDate(value);
  }
  value = createV3Product(value, { productId: 'product', name: '10-Stunden-Serie', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [{ materialId: 'steel', quantityPerUnit: 1 }] });
  value = defineV3ProductSteps(value, 'product', [{ stepId: 'production', kind: 'production', hours: standardHours, requiredSkills: ['turning'], requiredEquipment: [], predecessors: [] }]);
  return estimateV3Product(value, 'product', { netPriceCents: 10000, directCosts: [line], costVersion: `${runId}-cost`, babVersion: 'DEFERRED-BAB-V3' });
};

assert.throws(() => createV3ProductState(stateInputs('T-0135-zero-person', { hoursPerDay: 0 })), /people\.worker\.hoursPerDay is invalid/, 'zero-capacity people are rejected before planning');
assert.throws(() => createV3ProductState({ ...stateInputs('T-0135-zero-equipment'), equipment: [{ id: 'bench', hoursPerDay: 0, capabilities: ['turning'] }] }), /equipment\.bench\.hoursPerDay is invalid/, 'zero-capacity equipment is rejected before planning');

const configuredTenHourState = makeTenHourStep('T-0135-configured-ten-hours', { hoursPerDay: 10 });
const configuredTenHourPlan = planV3ProductStep(configuredTenHourState, { productId: 'product', stepId: 'production', date: '2027-01-05', personId: 'worker', equipmentId: 'bench' });
assert.deepEqual(configuredTenHourPlan.assignments.map(row => [row.date, Number(row.hours.toFixed(6))]), [['2027-01-05', 8], ['2027-01-06', 2]], '10h profile capacity is not implicit overtime approval; automatic work remains 8h + 2h');

const fourHourReservationState = makeTenHourStep('T-0135-four-hour-reservation', { hoursPerDay: 10, commitments: [{ date: '2027-01-05', personId: 'worker', equipmentId: 'bench', hours: 4 }] });
const fourHourReservationPlan = planV3ProductStep(fourHourReservationState, { productId: 'product', stepId: 'production', date: '2027-01-05', personId: 'worker', equipmentId: 'bench' });
assert.deepEqual(fourHourReservationPlan.assignments.map(row => [row.date, Number(row.hours.toFixed(6))]), [['2027-01-05', 4], ['2027-01-06', 6]], 'a real 4h person-and-equipment reservation leaves 4h of the automatic 8h daily cap');

let lateCompletionState = makeTenHourStep('T-0135-late-completion-reservation', { hoursPerDay: 10, commitments: [{ date: '2027-01-07', personId: 'worker', equipmentId: 'bench', hours: 7 }] });
lateCompletionState = planV3ProductStep(lateCompletionState, { productId: 'product', stepId: 'production', date: '2027-01-05', personId: 'worker', equipmentId: 'bench' });
assert.deepEqual(lateCompletionState.assignments.map(row => [row.date, Number(row.hours.toFixed(6))]), [['2027-01-05', 8], ['2027-01-06', 2]], '10h profile schedules the initial sequence at the automatic cap');
lateCompletionState = advanceV3ProductDate(lateCompletionState);
lateCompletionState = completeV3ProductStep(lateCompletionState, lateCompletionState.assignments[0].assignmentId);
assert.equal(lateCompletionState.assignments[1].date, '2027-01-08', 'late completion skips a 7h reservation on Jan 7 instead of scheduling 2h into a 9h day');
assert.equal(validateV3ProductWorkdayAssignments(lateCompletionState), true, 'rescheduled person and equipment assignments remain within the effective 8h cap');
const invalidLateReschedule = structuredClone(lateCompletionState);
invalidLateReschedule.assignments[1].date = '2027-01-07';
assert.throws(() => validateV3ProductWorkdayAssignments(invalidLateReschedule), /daily capacity exceeded 8h automatic cap/, 'the product assignment validator rejects persisted product work above the effective 8h cap');

let commitmentCollision = makeTenHourStep('T-0135-global-commitment-check', { hoursPerDay: 10, commitments: [{ date: '2027-01-05', personId: 'worker', equipmentId: 'bench', hours: 7 }] }, 2.64);
commitmentCollision = planV3ProductStep(commitmentCollision, { productId: 'product', stepId: 'production', date: '2027-01-05', personId: 'worker', equipmentId: 'bench' });
assert.deepEqual(commitmentCollision.assignments.map(row => [row.date, Number(row.hours.toFixed(6))]), [['2027-01-05', 1], ['2027-01-06', 1]], 'automatic planner leaves only one hour beside a 7h commitment');
const persistedCommitmentCollision = structuredClone(commitmentCollision);
persistedCommitmentCollision.assignments[1].date = '2027-01-05';
assert.throws(() => validateV3ProductWorkdayAssignments(persistedCommitmentCollision), /daily capacity exceeded 8h automatic cap/, 'persisted 7h commitment plus 2h product work fails the global validator');

const customerOnlyBase = createV3ProductState({ runId: 'T-0135-customer-only-overload', currentDate: '2027-01-04', people: [{ id: 'worker', hoursPerDay: 10, skills: ['turning'] }], equipment: [], materials: [], finishedGoodsCapacity: 0, finishedGoodsUsed: 0, commitments: [] });
const customerContract = { contractRef: 'contract', inquiryId: 'inquiry', offerId: 'offer', decisionId: 'decision', contractType: 'customer-contract', customerPartyId: 'customer', buyerPartyId: 'buyer', acceptancePartyId: 'acceptance', performanceCriterionRef: 'performance', acceptanceCriterionRef: 'acceptance-criteria', orderQuantity: 1, orderUnit: 'pieces' };
let customerProductCollision = makeTenHourStep('T-0135-customer-product-overload', { hoursPerDay: 10 }, 2.64);
customerProductCollision = planV3CustomerWorkOrder(customerProductCollision, { workOrderId: 'customer-seven-hour', contractSnapshot: customerContract, operations: [
  { operationId: 'customer-7h', date: '2027-01-05', personId: 'worker', equipmentId: null, hours: 7, requiredSkills: [], requiredEquipmentCapabilities: [], predecessors: [], materials: {} },
] });
customerProductCollision = planV3ProductStep(customerProductCollision, { productId: 'product', stepId: 'production', date: '2027-01-05', personId: 'worker', equipmentId: 'bench' });
assert.deepEqual(customerProductCollision.assignments.map(row => [row.date, Number(row.hours.toFixed(6))]), [['2027-01-05', 1], ['2027-01-06', 1]], 'product planner accounts for a 7h customer work-order reservation');
const persistedCustomerProductCollision = structuredClone(customerProductCollision);
persistedCustomerProductCollision.assignments[1].date = '2027-01-05';
assert.throws(() => validateV3ProductWorkdayAssignments(persistedCustomerProductCollision), /daily capacity exceeded 8h automatic cap/, 'a customer work order plus a persisted 2h product block cannot exceed 8h');
let customerOnlyState = structuredClone(planV3CustomerWorkOrder(customerOnlyBase, { workOrderId: 'customer-only', contractSnapshot: customerContract, operations: [
  { operationId: 'op-5h', date: '2027-01-05', personId: 'worker', equipmentId: null, hours: 5, requiredSkills: [], requiredEquipmentCapabilities: [], predecessors: [], materials: {} },
  { operationId: 'op-4h', date: '2027-01-06', personId: 'worker', equipmentId: null, hours: 4, requiredSkills: [], requiredEquipmentCapabilities: [], predecessors: [], materials: {} },
] }));
customerOnlyState.customerAssignments[1].date = '2027-01-05';
customerOnlyState.customerWorkOrderPlans[0].operations[1].date = '2027-01-05';
assert.throws(() => validateV3ProductWorkdayAssignments(customerOnlyState), /daily capacity exceeded 8h automatic cap/, 'customer-work-only persisted overbooking is rejected globally');

const machineOverloadState = createV3ProductState({ runId: 'T-0135-machine-only-overload', currentDate: '2027-01-04', people: [
  { id: 'worker-a', hoursPerDay: 10, skills: [] }, { id: 'worker-b', hoursPerDay: 10, skills: [] },
], equipment: [{ id: 'bench', hoursPerDay: 10, capabilities: [] }], materials: [], finishedGoodsCapacity: 0, finishedGoodsUsed: 0, commitments: [
  { date: '2027-01-05', personId: 'worker-a', equipmentId: 'bench', hours: 4.5 },
  { date: '2027-01-05', personId: 'worker-b', equipmentId: 'bench', hours: 4.5 },
] });
assert.throws(() => validateV3ProductWorkdayAssignments(machineOverloadState), /equipment bench daily capacity exceeded 8h automatic cap/, 'machine-only commitment overload is rejected even with each person under 8h');

let state = createV3ProductState({
  runId: 'T-0135-10h-segments', currentDate: '2027-01-04',
  people: [{
    id: 'worker', hoursPerDay: 8, skills: ['turning'],
    competencies: { fach: 100, methoden: 100, sozial: 100, individual: 100 }, motivation: 100,
  }],
  equipment: [{ id: 'bench', hoursPerDay: 8, capabilities: ['turning'], condition: 100, bonus: { production: 0.25 } }],
  materials: [{ id: 'steel', quantity: 1 }],
  finishedGoodsCapacity: 1, finishedGoodsUsed: 0, commitments: [],
});
state = createV3Product(state, {
  productId: 'long-job-product', name: '10-Stunden-Serienauftrag', targetSegment: 'small',
  marketCapabilities: ['turning'], unitStorage: 1,
  recipe: [{ materialId: 'steel', quantityPerUnit: 1 }],
});
state = defineV3ProductSteps(state, 'long-job-product', [{
  stepId: 'production', kind: 'production', hours: 13.2,
  requiredSkills: ['turning'], requiredEquipment: [], predecessors: [],
}]);
state = estimateV3Product(state, 'long-job-product', {
  netPriceCents: 10000, directCosts: [line], costVersion: 't0135-cost-v1', babVersion: 'DEFERRED-BAB-V3',
});
const stateBeforePlan = state;
state = planV3ProductStep(state, {
  productId: 'long-job-product', stepId: 'production', date: '2027-01-08',
  personId: 'worker', equipmentId: null, outputQuantity: 1, materialQuantities: { steel: 1 },
});
const segments = state.assignments;
assert.equal(segments.length, 2, '10 modeled hours split into two work blocks');
assert.deepEqual(segments.map(row => row.date), ['2027-01-08', '2027-01-11'], 'Friday segment continues on Monday');
assert.equal(segments[0].hours, 8, 'first block fills but does not exceed daily cap');
assert.ok(Math.abs(segments[1].hours - 2) < 1e-9, 'second block completes the 10-hour total within floating-point tolerance');
assert.ok(Math.abs(segments.reduce((sum, row) => sum + row.hours, 0) - 10) < 1e-9);
assert.equal(segments[0].outputQuantity, 0);
assert.deepEqual(segments[0].materials, {}, 'intermediate segment has no material or output effect');
assert.equal(segments[1].outputQuantity, 1, 'only final segment carries output');
assert.deepEqual(segments[1].materials, { steel: 1 }, 'only final segment carries material consumption');
assert.equal(state.materials[0].quantity, 1, 'planning does not consume material');

// Product state remains serializable between planned work blocks.
const plannedSnapshot = JSON.stringify(state);
state = JSON.parse(plannedSnapshot);
assert.deepEqual(state.assignments, segments, 'planned segment schedule survives JSON save/restore');
assert.equal(state.materials[0].quantity, 1, 'restore does not consume material');

let absenceState = planV3PersonnelAbsence(stateBeforePlan, { absenceId: 'monday-illness', personId: 'worker', date: '2027-01-11', absenceType: 'illness' });
absenceState = planV3ProductStep(absenceState, {
  productId: 'long-job-product', stepId: 'production', date: '2027-01-08',
  personId: 'worker', equipmentId: null, outputQuantity: 1, materialQuantities: { steel: 1 },
});
assert.deepEqual(absenceState.assignments.map(row => row.date), ['2027-01-08', '2027-01-12'], 'a full-day illness on the next workday pushes the later segment to Tuesday');
assert.equal(validateV3ProductWorkdayAssignments(absenceState), true, 'illness-adjusted segment plan passes schedule invariants');

for (let day = 0; day < 4; day++) state = advanceV3ProductDate(state);
assert.equal(state.currentDate, '2027-01-08');
state = advanceV3ProductDate(state);
assert.equal(state.currentDate, '2027-01-11');
assert.throws(
  () => completeV3ProductStep(state, segments[1].assignmentId),
  /production segment 1 must be completed first/,
  'a later segment cannot complete before its predecessor',
);
state = completeV3ProductStep(state, segments[0].assignmentId);
assert.equal(state.assignments[0].status, 'completed', 'late completion is recorded while overdue successor is replanned');

const partialSnapshot = JSON.stringify(state);
state = JSON.parse(partialSnapshot);
assert.equal(state.assignments[0].status, 'completed', 'completed first segment survives JSON restore');
assert.equal(state.assignments[1].status, 'planned', 'remaining segment stays pending after JSON restore');
assert.equal(state.materials[0].quantity, 1, 'mid-series restore does not consume material early');
assert.equal(state.assignments[1].date, '2027-01-12', 'overdue successor moves to the next available workday');
assert.equal(state.assignments[0].status, 'completed');
assert.equal(state.materials[0].quantity, 1, 'material remains until the final segment');
state = advanceV3ProductDate(state);
assert.equal(state.currentDate, '2027-01-12');
state = completeV3ProductStep(state, segments[1].assignmentId);
assert.equal(state.assignments[1].status, 'completed');
assert.equal(state.materials[0].quantity, 0, 'material is consumed exactly once at final completion');
assert.equal(state.products[0].outputQuantity, 1, 'finished output is produced exactly once');
assert.equal(state.finishedGoodsUsed, 1, 'finished-goods capacity is updated once');
assert.equal(validateV3ProductWorkdayAssignments(state), true);
console.log('T-0135 segmentation regression: PASS (8h auto cap with 10h profile, zero-capacity rejection, 4h reserved capacity, weekends, illness, predecessor gate, late reschedule, JSON roundtrip, one-time material/output effects)');


