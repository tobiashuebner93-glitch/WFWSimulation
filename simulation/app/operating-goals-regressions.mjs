import assert from 'node:assert/strict';
import test from 'node:test';
import { applyOperatingGoal, operatingGoalProgress, validateOperatingGoals } from './operating-goals.mjs';
import { exportRun, garageStart, importRun, projectRun } from '../game/run.mjs';

const projection = projectRun([garageStart]);
const dueDate = '2027-01-31';

test('Zielereignisse überstehen Replay und erneutes Laden ohne Finanzwirkung', async () => {
  const action = { type: 'set-goal', level: 'strategic', metric: 'reputation', target: 60, dueDate };
  const set = { domain: 'operating-goals', action };
  const history = [garageStart, set];
  const after = projectRun(history);
  assert.equal(projection.operatingGoals, undefined);
  assert.equal(after.operatingGoals.strategic.target, 60);
  assert.deepEqual(after.balances, projection.balances);
  assert.deepEqual((await importRun(await exportRun(history))).projection, after);
  assert.deepEqual(projectRun([...history, { domain: 'operating-goals',
    action: { type: 'clear-goal', level: 'strategic' } }]), projection);
  assert.throws(() => projectRun([garageStart, { ...set, action: { ...action, dueDate: '2026-12-31' } }]), /Zieldatum/);
});

test('Drei Zielebenen verwenden unabhängige Einträge und bestehende Betriebswerte', () => {
  const strategic = applyOperatingGoal({}, {
    type: 'set-goal', level: 'strategic', metric: 'bank-reserve', target: 1200000, dueDate,
  }, projection.date);
  const tactical = applyOperatingGoal(strategic, {
    type: 'set-goal', level: 'tactical', metric: 'paid-orders', target: 1, dueDate,
  }, projection.date);
  const operational = applyOperatingGoal(tactical, {
    type: 'set-goal', level: 'operational', metric: 'open-orders', target: 0, dueDate,
  }, projection.date);
  assert.deepEqual(Object.keys(strategic), ['strategic']);
  assert.deepEqual(validateOperatingGoals(JSON.parse(JSON.stringify(operational))), operational);
  assert.equal(operatingGoalProgress('strategic', operational.strategic, projection).actual, 1000000);
  assert.equal(operatingGoalProgress('strategic', operational.strategic, projection).reached, false);
  assert.equal(operatingGoalProgress('operational', operational.operational, projection).reached, true);
  assert.deepEqual(applyOperatingGoal(operational, { type: 'clear-goal', level: 'operational' }, projection.date), tactical);
});

test('Zielwerte, Ebenen und Zieldaten sind beim Schreiben und Wiederladen validiert', () => {
  const action = { type: 'set-goal', level: 'strategic', metric: 'reputation', target: 50, dueDate };
  assert.throws(() => applyOperatingGoal({}, { ...action, dueDate: '2027-02-29' }, projection.date), /gültiges Zieldatum/);
  assert.throws(() => applyOperatingGoal({}, { ...action, target: 101 }, projection.date), /zulässigen Bereichs/);
  assert.throws(() => applyOperatingGoal({}, { ...action, dueDate: '2026-12-31' }, projection.date), /vor dem Betriebsdatum/);
  assert.throws(() => validateOperatingGoals({ strategic: { metric: 'open-orders', target: 4, dueDate } }), /Kennzahl/);
  const { strategic } = applyOperatingGoal({}, action, projection.date);
  const result = operatingGoalProgress('strategic', strategic, { ...projection, date: '2027-02-01', reputation: 49.9 });
  assert.equal(result.deadlinePassed, true);
  assert.equal(result.reached, false);
  assert.equal(result.actual, 49.9);
});
