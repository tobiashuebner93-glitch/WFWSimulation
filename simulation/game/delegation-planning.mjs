import { isWorkday } from './profile.mjs';
import { availableOn, freeMinutes } from './operations.mjs';

// Only personnel records supplied by the simulation can establish delegation rights.
export function marketingAssignment(ops, employeeId, day) {
  const person = ops.people.find(row => row.id === employeeId);
  if (!person) throw new RangeError('Die ausgewählte Person gehört nicht zum Betrieb.');
  const available = isWorkday(day) && availableOn(person, day);
  const booked = ops.assignments.filter(row => row.employeeId === person.id &&
    row.day === day && row.status === 'planned').reduce((total, row) => total + row.minutes, 0);
  const free = available ? freeMinutes(ops, person, day) : 0;
  const worked = ops.work.filter(row => row.employeeId === person.id && row.day === day)
    .reduce((total, row) => total + row.minutes, 0);
  return {
    employeeId, day, available, worked, booked, capacity: available ? free + worked : 0,
    authorized: person.permissions?.some(permission => permission.kind === 'marketing') === true,
    qualified: person.skills.includes('marketing'),
    availableMinutes: Math.max(0, free - booked),
  };
}

const kinds = ['quote', 'production', 'procurement'];
const autoDayMinutes = 480;
const validId = value => typeof value === 'string' && value.trim() === value && value.length > 0;
const positiveInt = value => Number.isSafeInteger(value) && value > 0;
const nonnegativeInt = value => Number.isSafeInteger(value) && value >= 0;
const percent = value => Number.isSafeInteger(value) && value >= 1 && value <= 100;

function adjustedMinutes(minutes, skill) {
  const scaled = minutes * 100;
  if (!Number.isSafeInteger(scaled)) throw new RangeError('Ungültiger Zeitbedarf.');
  return Math.ceil(scaled / skill);
}

function validateAssignment({ person, rules, permissions, day, usedMinutes, workMinutes }) {
  if (!validId(person?.id) || typeof person.available !== 'boolean' || !positiveInt(person.dailyMinutes) ||
      !Array.isArray(person.skills) || !nonnegativeInt(day) || !nonnegativeInt(usedMinutes) ||
      !nonnegativeInt(workMinutes) || !Array.isArray(permissions) || !rules || typeof rules !== 'object') {
    throw new TypeError('Ungültige Daten zur Delegationsplanung.');
  }
  const authorized = new Map();
  for (const permission of permissions) {
    const { kind, maxGrossCents, minimumContributionCents } = permission;
    if (!kinds.includes(kind) || authorized.has(kind) ||
        (kind === 'procurement' && !positiveInt(maxGrossCents)) ||
        (kind === 'quote' && !nonnegativeInt(minimumContributionCents))) {
      throw new TypeError('Ungültige oder mehrfache Rollenfreigabe.');
    }
    const rule = Object.hasOwn(rules, kind) ? rules[kind] : null;
    if (!rule || !positiveInt(rule.baselineMinutes) || !percent(rule.minimumSkill)) {
      throw new TypeError('Die Rolle benötigt eine definierte Grundlast und Mindestkompetenz.');
    }
    const skill = person.roleSkills && Object.hasOwn(person.roleSkills, kind) ? person.roleSkills[kind] : 0;
    if (skill !== 0 && !percent(skill)) throw new TypeError('Ungültiger Kompetenzwert.');
    authorized.set(kind, { permission, rule, skill });
  }
  return authorized;
}

// Tasks and classifications come from the simulation, not from editable UI fields.
// The result reserves time; only the domain handler can execute an approved task.
export function planDelegatedWork({ person, rules, permissions, day, usedMinutes = 0,
  workMinutes, tasks, plannedTaskIds = [] }) {
  const authorized = validateAssignment({ person, rules, permissions, day, usedMinutes, workMinutes });
  if (!Array.isArray(tasks) || !Array.isArray(plannedTaskIds) || !plannedTaskIds.every(validId)) {
    throw new TypeError('Ungültige Aufgabenliste.');
  }
  const present = person.available && isWorkday(day);
  const cap = present ? Math.min(person.dailyMinutes, workMinutes, autoDayMinutes) : 0;
  const roleMinutes = {};
  if (present) {
    for (const [kind, { rule, skill }] of authorized) {
      if (skill >= rule.minimumSkill) roleMinutes[kind] = adjustedMinutes(rule.baselineMinutes, skill);
    }
  }
  const baselineMinutes = Object.values(roleMinutes).reduce((sum, minutes) => sum + minutes, 0);
  if (!Number.isSafeInteger(baselineMinutes)) throw new RangeError('Ungültige Grundlast.');
  let free = Math.max(0, cap - usedMinutes - baselineMinutes);
  const seen = new Set(plannedTaskIds);
  const reservations = [];
  const blocked = [];
  for (const task of tasks) {
    if (!validId(task?.id) || !positiveInt(task.minutes) || !Array.isArray(task.requiredSkills) ||
        !task.requiredSkills.every(validId)) throw new TypeError('Ungültige Aufgabe.');
    const role = authorized.get(task.kind);
    let reason;
    if (seen.has(task.id)) reason = 'duplicate';
    else if (!present) reason = 'absent';
    else if (!kinds.includes(task.kind) || !role) reason = 'not-authorized';
    else if (role.skill < role.rule.minimumSkill || task.requiredSkills.some(skill => !person.skills.includes(skill))) reason = 'skill';
    else if (task.kind === 'procurement' && (!positiveInt(task.grossCents) || task.grossCents > role.permission.maxGrossCents)) reason = 'purchase-limit';
    else if (task.kind === 'quote' && (!Number.isSafeInteger(task.contributionCents) ||
        task.contributionCents < role.permission.minimumContributionCents)) reason = 'quote-limit';
    seen.add(task.id);
    const minutes = reason ? 0 : adjustedMinutes(task.minutes, role.skill);
    if (!reason && minutes > free) reason = 'capacity';
    if (reason) {
      blocked.push({ taskId: task.id, reason });
    } else {
      free -= minutes;
      reservations.push({ taskId: task.id, kind: task.kind, personId: person.id, day, minutes });
    }
  }
  return { cap, roleMinutes, baselineMinutes,
    unallocatedBaselineMinutes: Math.max(0, baselineMinutes - Math.max(0, cap - usedMinutes)),
    remainingMinutes: free, reservations, blocked };
}
