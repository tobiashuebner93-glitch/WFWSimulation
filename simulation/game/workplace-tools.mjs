import { EQUIPMENT_CATALOG } from '../operations/equipment.js';
import { isoDay, isWorkday } from './profile.mjs';

export const workplaceEquipment = EQUIPMENT_CATALOG;
export const workshopTools = EQUIPMENT_CATALOG.filter(item => ['workbench', 'hand-tools'].includes(item.groupId));
export const toolRentalCatalog = {
  bench: { name: 'Maschinenschraubstock und Spannmittel', rateCents: 1200, production: 0.06 },
  mill: { name: 'Präzisionsmessmittel-Satz', rateCents: 1000, production: 0.04 },
};

export function toolBookValue(tool, period) {
  if (tool.netCents <= 80000) return 0;
  const [year, month] = period.split('-').map(Number);
  const [startYear, startMonth] = isoDay(tool.day).split('-').map(Number);
  const elapsed = Math.max(0, (year - startYear) * 12 + month - startMonth + 1);
  return tool.netCents - Math.min(tool.netCents, Math.round(tool.netCents * elapsed / tool.lifeMonths));
}

export function toolDepreciation(tool, day) {
  const period = isoDay(day).slice(0, 7);
  const previous = new Date(Date.parse(period + '-01') - 86400000).toISOString().slice(0, 7);
  const amount = toolBookValue(tool, previous) - toolBookValue(tool, period);
  return amount > 0 ? { id: 'AFA:' + tool.id + ':' + period, kind: 'workplace-tool-depreciation',
    assetId: tool.id, day, amount, orderId: null } : null;
}

export function toolCondition(tool) {
  return Math.max(0, 100 - tool.usedMinutes * tool.wearPerWorkday / 480);
}

function effectiveTools(ops, activity) {
  return (ops.workplaceTools ?? []).filter(tool => tool.replacedDay === undefined && toolCondition(tool) > 0 &&
    (tool.bonus?.[activity] ?? (activity === 'production' ? tool.production : 0)) > 0);
}

export function equipmentBonus(ops, activity) {
  return Math.min(0.25, effectiveTools(ops, activity).reduce((total, tool) =>
    total + (tool.bonus?.[activity] ?? tool.production) * toolCondition(tool) / 100, 0));
}

export function wearEquipment(ops, activity, minutes) {
  const activities = Array.isArray(activity) ? activity : [activity];
  const tools = new Set(activities.flatMap(kind => effectiveTools(ops, kind)));
  for (const tool of tools) tool.usedMinutes += minutes;
}

export function equipmentStorageCapacity(ops) {
  if (!ops.premises) return null;
  const bonusSlots = effectiveTools(ops, 'storage').reduce((total, tool) =>
    total + Math.floor((tool.capacityBonus ?? 0) * toolCondition(tool) / 100), 0);
  return ops.premises.storageSlots + bonusSlots;
}

export function workplacePlan(ops, order, day) {
  const standardMinutes = order.offer.units * order.spec.minutesPerUnit;
  const used = order.spec.device === 'bench' ?
    effectiveTools(ops, 'production') : [];
  const rental = order.toolRental?.firstDay <= day && order.toolRental.lastDay >= day ? order.toolRental : null;
  if (!used.length && !rental) return null;
  const bonus = used.length ? equipmentBonus(ops, 'production') : 0;
  const setupMinutes = Math.min(60, standardMinutes);
  const setupSaving = rental ? setupMinutes - Math.ceil(setupMinutes / (1 + rental.production)) : 0;
  return { standardMinutes, targetMinutes: Math.ceil(standardMinutes / (1 + bonus)) - setupSaving,
    toolIds: used.map(tool => tool.id), ...(rental ? { rentalId: rental.id, setupSavingMinutes: setupSaving } : {}) };
}

export function rentalSchedule(day, workdays) {
  let firstDay = day;
  while (!isWorkday(firstDay)) firstDay++;
  let lastDay = firstDay;
  for (let remaining = workdays - 1; remaining > 0;) if (isWorkday(++lastDay)) remaining--;
  return { firstDay, lastDay };
}
