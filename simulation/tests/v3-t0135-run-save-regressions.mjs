import assert from 'node:assert/strict';
import { createRunFromInputs, installRunOperatingResources, createRunSaveEnvelope, restoreRunSaveEnvelope, openNextRunDay, closeRunDay } from '../economy/run.js';
import { createV3Product, defineV3ProductSteps, estimateV3Product, planV3ProductStep, completeV3ProductStep } from '../operations/v3-product-lifecycle.js';

let run = createRunFromInputs({ scenarioId: 't0135-save-restore', seed: 't0135-save-restore-seed', startDate: '2027-01-04', endDate: null });
run = installRunOperatingResources(run, {
  people: [{ id: 'worker', hoursPerDay: 8, skills: ['turning'], competencies: { fach: 100, methoden: 100, sozial: 100, individual: 100 }, motivation: 100 }],
  equipment: [], materials: [{ id: 'steel', quantity: 1 }], commitments: [], finishedGoodsCapacity: 1, finishedGoodsUsed: 0,
});
let product = run.modules.product;
product = createV3Product(product, { productId: 'split-save-product', name: 'Geteilte Serie', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [{ materialId: 'steel', quantityPerUnit: 1 }] });
product = defineV3ProductSteps(product, 'split-save-product', [{ stepId: 'production', kind: 'production', hours: 13.2, requiredSkills: ['turning'], requiredEquipment: [], predecessors: [] }]);
product = estimateV3Product(product, 'split-save-product', { netPriceCents: 10000, directCosts: [{ id: 'steel-cost', amountCents: 100, variable: true, unit: 'EUR', sourceRef: 'synthetic:test:t0135-run-save', roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: 100 }], costVersion: 't0135-cost-v1' });
product = planV3ProductStep(product, { productId: 'split-save-product', stepId: 'production', date: '2027-01-08', personId: 'worker', equipmentId: null, outputQuantity: 1, materialQuantities: { steel: 1 } });
assert.deepEqual(product.assignments.map(row => row.date), ['2027-01-08', '2027-01-11']);
assert.equal(product.materials[0].quantity, 1);
run = { ...run, modules: { ...run.modules, product } };
const encoded = JSON.stringify(createRunSaveEnvelope(run, null));
const restored = restoreRunSaveEnvelope(JSON.parse(encoded));
assert.deepEqual(restored.runState.modules.product.assignments, product.assignments, 'V3 Run Save/Restore retains all production segment dates and progress');
assert.equal(restored.runState.modules.product.materials[0].quantity, 1, 'V3 Run Save/Restore does not consume materials while planned');
let inFlightRun = restored.runState;
while (!inFlightRun.activeDay || inFlightRun.activeDay.date < '2027-01-08') {
  if (!inFlightRun.activeDay) inFlightRun = openNextRunDay(inFlightRun).state;
  if (inFlightRun.activeDay.date < '2027-01-08') inFlightRun = closeRunDay(inFlightRun).state;
}
assert.equal(inFlightRun.activeDay.date, '2027-01-08', 'run advances to the first production segment date');
const firstSegment = inFlightRun.modules.product.assignments.find(row => row.segmentIndex === 1);
inFlightRun = { ...inFlightRun, modules: { ...inFlightRun.modules, product: completeV3ProductStep(inFlightRun.modules.product, firstSegment.assignmentId) } };
const partialRoundtrip = restoreRunSaveEnvelope(JSON.parse(JSON.stringify(createRunSaveEnvelope(inFlightRun, null))));
assert.equal(partialRoundtrip.runState.modules.product.assignments.find(row => row.segmentIndex === 1).status, 'completed', 'in-flight first segment survives real run save/restore');
assert.equal(partialRoundtrip.runState.modules.product.assignments.find(row => row.segmentIndex === 2).status, 'planned', 'remaining segment survives real run save/restore');
assert.equal(partialRoundtrip.runState.modules.product.materials[0].quantity, 1, 'partial segment restore does not consume material prematurely');
console.log('T-0135 V3 run save/restore regression: PASS (planned and in-flight segments survive the real V3 envelope)');
