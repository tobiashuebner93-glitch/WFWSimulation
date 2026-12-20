import test from 'node:test';
import assert from 'node:assert/strict';
import { planDelegatedWork } from './delegation-planning.mjs';

const fullPermission = [
  { kind: 'quote', minimumContributionCents: 5000 },
  { kind: 'production' },
  { kind: 'procurement', maxGrossCents: 25000 },
];
const rules = Object.fromEntries(fullPermission.map(({ kind }) => [kind,
  { baselineMinutes: 10, minimumSkill: 50 }]));
const businessDay = 3; // Monday, 04.01.2027
const person = { id: 'E02', available: true, dailyMinutes: 540, skills: ['bench'],
  roleSkills: { quote: 100, production: 80, procurement: 50 } };
const tasks = [
  { id: 'A1', kind: 'quote', minutes: 25, requiredSkills: [], contributionCents: 5000 },
  { id: 'A2', kind: 'production', minutes: 80, requiredSkills: ['bench'] },
  { id: 'A3', kind: 'procurement', minutes: 30, requiredSkills: [], grossCents: 25000 },
];
const base = { person, rules, permissions: fullPermission, day: businessDay, workMinutes: 490, tasks };

test('T-0198: separate role load and skill-adjusted task time share the 8-hour automatic cap', () => {
  const before = structuredClone(base);
  const plan = planDelegatedWork({ ...base, usedMinutes: 100 });
  assert.equal(plan.cap, 480);
  assert.deepEqual(plan.roleMinutes, { quote: 10, production: 13, procurement: 20 });
  assert.deepEqual(plan.reservations.map(row => [row.taskId, row.personId, row.minutes]),
    [['A1', 'E02', 25], ['A2', 'E02', 100], ['A3', 'E02', 60]]);
  assert.equal(plan.remainingMinutes, 152);
  assert.deepEqual(plan.blocked, []);
  assert.deepEqual(base, before);
});

test('T-0198: permission and competency gates, financial thresholds and payment denial', () => {
  const plan = planDelegatedWork({ ...base, tasks: [
    { ...tasks[0], contributionCents: 4999 },
    { ...tasks[1], requiredSkills: ['mill'] },
    { ...tasks[2], grossCents: 25001 },
    { id: 'A4', kind: 'payment', minutes: 10, requiredSkills: [] },
    { id: 'A5', kind: 'quote', minutes: 10, requiredSkills: [] },
  ] });
  assert.deepEqual(plan.reservations, []);
  assert.deepEqual(plan.blocked.map(row => row.reason),
    ['quote-limit', 'skill', 'purchase-limit', 'not-authorized', 'quote-limit']);
  const unauthorized = planDelegatedWork({ ...base, permissions: [fullPermission[0]] });
  assert.deepEqual(unauthorized.blocked.map(row => row.reason), ['not-authorized', 'not-authorized']);
  const unqualified = planDelegatedWork({ ...base, person: { ...person, roleSkills: { quote: 49 } } });
  assert.deepEqual(unqualified.roleMinutes, {});
  assert.ok(unqualified.blocked.every(row => row.reason === 'skill'));
});

test('T-0198: sickness or weekend denies work; existing reservations and capacity prevent double allocations', () => {
  for (const input of [{ ...base, day: businessDay - 1 }, { ...base, person: { ...person, available: false } }]) {
    const plan = planDelegatedWork(input);
    assert.equal(plan.cap, 0);
    assert.equal(plan.baselineMinutes, 0);
    assert.ok(plan.blocked.every(row => row.reason === 'absent'));
  }
  const plan = planDelegatedWork({ ...base, plannedTaskIds: ['A1'], workMinutes: 145,
    usedMinutes: 30, tasks: [...tasks, tasks[2]] });
  assert.equal(plan.cap, 145);
  assert.deepEqual(plan.reservations.map(row => row.taskId), ['A3']);
  assert.deepEqual(plan.blocked.map(row => row.reason), ['duplicate', 'capacity', 'duplicate']);
  assert.equal(plan.remainingMinutes, 12);
  const overbooked = planDelegatedWork({ ...base, workMinutes: 45, usedMinutes: 30 });
  assert.equal(overbooked.unallocatedBaselineMinutes, 28);
  assert.ok(overbooked.blocked.every(row => row.reason === 'capacity'));
});
