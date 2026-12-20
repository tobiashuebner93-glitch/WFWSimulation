export const V3_METHOD_COMPARE_VERSION = 'V3-METHOD-COMPARE-1';
export const V3_METHOD_COMPARE_ASSUMPTIONS = Object.freeze({
  hourlyLaborCents: 3500,
  workdayHours: 8,
  label: 'synthetische Vergleichsannahme, keine Istkosten oder externe Marktbeobachtung',
});

export const V3_PRODUCTION_METHOD_CASES = Object.freeze([
  Object.freeze({ id: 'custom-bracket', label: 'Einzelstück: Montagewinkel, 5 Stück', quantity: 5, skill: 'manual_fabrication', materialCentsPerUnit: 250, manual: { equipmentCapability: 'bench-tools', laborHoursPerUnit: 0.65, machineHoursPerUnit: 0, consumableCentsPerUnit: 80, quality: 94 }, machine: { equipmentCapability: 'press-brake', laborHoursPerUnit: 0.18, machineHoursPerUnit: 0.12, consumableCentsPerUnit: 45, setupCentsPerBatch: 2000, hourlyMachineCents: 600, quality: 86 } }),
  Object.freeze({ id: 'spacer-series', label: 'Kleinserie: Distanzhülse, 50 Stück', quantity: 50, skill: 'turning_manual', materialCentsPerUnit: 180, manual: { equipmentCapability: 'bench-tools', laborHoursPerUnit: 0.5, machineHoursPerUnit: 0, consumableCentsPerUnit: 40, quality: 82 }, machine: { equipmentCapability: 'manual-lathe', laborHoursPerUnit: 0.08, machineHoursPerUnit: 0.05, consumableCentsPerUnit: 25, setupCentsPerBatch: 3000, hourlyMachineCents: 800, quality: 88 } }),
  Object.freeze({ id: 'precision-sleeve', label: 'Präzisionsteil: Buchse, 10 Stück', quantity: 10, skill: 'precision_turning', materialCentsPerUnit: 400, manual: { equipmentCapability: 'bench-tools', laborHoursPerUnit: 0.9, machineHoursPerUnit: 0, consumableCentsPerUnit: 150, quality: 90 }, machine: { equipmentCapability: 'precision-lathe', laborHoursPerUnit: 0.22, machineHoursPerUnit: 0.08, consumableCentsPerUnit: 70, setupCentsPerBatch: 8000, hourlyMachineCents: 1000, quality: 96 } }),
]);

function skillLevel(person, skill) { return Number(person?.skillLevels?.[skill] ?? (person?.skills?.includes(skill) ? 2 : 0)); }
function matchesSkill(people, skill) { return (people ?? []).some(person => skillLevel(person, skill) >= 1); }
function matchesEquipment(equipment, capability) { return (equipment ?? []).some(item => item.capabilities?.includes(capability)); }

export function calculateV3ProductionMethodComparison(testCase, resources = {}) {
  if (!V3_PRODUCTION_METHOD_CASES.some(row => row.id === testCase?.id) || !Number.isSafeInteger(testCase.quantity) || testCase.quantity < 1) throw new TypeError('unknown or invalid production comparison case');
  const laborRate = V3_METHOD_COMPARE_ASSUMPTIONS.hourlyLaborCents;
  const make = (mode, row) => {
    const laborHours = row.laborHoursPerUnit * testCase.quantity;
    const machineHours = row.machineHoursPerUnit * testCase.quantity;
    const laborCents = Math.round(laborHours * laborRate);
    const machineCents = Math.round(machineHours * (row.hourlyMachineCents ?? 0));
    const setupCents = row.setupCentsPerBatch ?? 0;
    const consumableCents = row.consumableCentsPerUnit * testCase.quantity;
    const materialCents = testCase.materialCentsPerUnit * testCase.quantity;
    const totalCents = materialCents + laborCents + machineCents + setupCents + consumableCents;
    const employeeHoursPerUnit = row.laborHoursPerUnit;
    const combinedCapacityHoursPerUnit = employeeHoursPerUnit + row.machineHoursPerUnit;
    return {
      mode, quantity: testCase.quantity, laborHours, machineHours,
      outputPerEightHourDay: Math.floor(V3_METHOD_COMPARE_ASSUMPTIONS.workdayHours / combinedCapacityHoursPerUnit),
      qualityIndex: row.quality, materialCents, laborCents, machineCents, setupCents, consumableCents, totalPlanningCents: totalCents,
      planningCentsPerUnit: Math.round(totalCents / testCase.quantity),
      skillAvailable: matchesSkill(resources.people, testCase.skill),
      equipmentAvailable: row.equipmentCapability ? matchesEquipment(resources.equipment, row.equipmentCapability) : true,
      requiredSkill: testCase.skill, requiredEquipment: row.equipmentCapability ?? null,
      costStatus: 'synthetic_plan_only_no_posting',
    };
  };
  return { version: V3_METHOD_COMPARE_VERSION, caseId: testCase.id, label: testCase.label, quantity: testCase.quantity, assumptions: { ...V3_METHOD_COMPARE_ASSUMPTIONS }, methods: [make('Handarbeit', testCase.manual), make('Maschine', testCase.machine)] };
}

export function getV3ProductionMethodComparisons(resources = {}) {
  return V3_PRODUCTION_METHOD_CASES.map(testCase => calculateV3ProductionMethodComparison(testCase, resources));
}
