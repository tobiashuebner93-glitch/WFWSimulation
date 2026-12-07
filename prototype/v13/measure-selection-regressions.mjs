import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { measureSelectionPlans, releaseMeasure, weighMeasures } from './measure-selection.mjs';

const day = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const planFrom = state => measureSelectionPlans(state.operations, state.actions.operations).find(row => row.orderId === 'O002');

function advance(history, ready) {
  for (let count = 0; count < 60; count++) {
    const state = projectRun(history);
    if (ready(state)) return state;
    history.push(day);
  }
  assert.fail('Laufziel nach 60 Tagen nicht erreicht.');
}

function competingOrders(opening = []) {
  const history = [garageStart, ...opening, op('machine-move-sendling'), day, day, day, op('order-O001-offer-value')];
  advance(history, state => state.actions.operations.some(row => row.id === 'order-O002-offer-value'));
  history.push(op('order-O002-offer-value'));
  advance(history, state => state.date === '2027-02-01');
  history.push(op('employee-hire-jonas'), day, op('order-O001-buy-local'), op('order-O002-buy-local'));
  return history;
}

test('V13-I15: Drei real ausführbare Engpassmaßnahmen reagieren auf gegenläufige Gewichtung', () => {
  const state = projectRun(competingOrders());
  const plan = planFrom(state);
  assert.equal(plan.competingOrderId, 'O001');
  assert.equal(plan.contractId, state.operations.orders.find(row => row.id === 'O002').contractId);
  assert.equal(plan.device, 'bench');
  assert.deepEqual(plan.alternatives.map(row => row.id), ['prioritize', 'assign', 'inspect']);
  assert.ok(plan.alternatives.every(row => state.actions.operations.some(action => action.id === row.operationId)));
  const deadline = weighMeasures(plan, 'deadline');
  const quality = weighMeasures(plan, 'quality');
  assert.equal(deadline.weights.reduce((total, value) => total + value, 0), 100);
  assert.equal(quality.weights.reduce((total, value) => total + value, 0), 100);
  assert.deepEqual(deadline.alternatives.map(row => row.score), [4.25, 3.6, 2.9]);
  assert.deepEqual(quality.alternatives.map(row => row.score), [3.2, 3.25, 3.95]);
  assert.equal(deadline.bestScore, 4.25);
  assert.equal(quality.bestScore, 3.95);
  assert.deepEqual(measureSelectionPlans(state.operations, state.actions.operations.filter(row => row.id !== 'order-O002-hold-material')), []);
  assert.throws(() => weighMeasures(plan, 'invalid'), /gültige Gewichtung/);
});

test('V13-I15: Freigabe löst genau die gewählte Bestandsaktion ohne Finanzänderung aus', () => {
  const history = competingOrders();
  const opening = projectRun(history);
  const plan = planFrom(opening);
  const compare = (profileId, measureId) => {
    const calls = [];
    const result = releaseMeasure(plan, { profileId, measureId }, opening.day, action => {
      calls.push(action);
      return projectRun([...history, op(action)]);
    });
    assert.deepEqual(calls, [result.decision.operationId]);
    assert.deepEqual(result.effects.effects, opening.effects);
    assert.deepEqual(result.effects.balances, opening.balances);
    assert.equal(result.decision.id, 'NW-O002');
    return result;
  };

  const priority = compare('deadline', 'prioritize');
  assert.deepEqual(priority.effects.operations.priorities.slice(0, 2), ['O002', 'O001']);
  const assignment = compare('deadline', 'assign');
  assert.equal(assignment.effects.operations.assignments.at(-1).orderId, 'O002');
  assert.equal(assignment.effects.operations.assignments.at(-1).minutes, 60);
  const inspection = compare('quality', 'inspect');
  assert.equal(inspection.effects.operations.orders.find(row => row.id === 'O002').procurement.quarantineStatus, 'held');
  assert.equal(planFrom(inspection.effects), undefined);
  assert.throws(() => releaseMeasure(plan, { profileId: 'quality', measureId: 'another-order' }, opening.day,
    () => assert.fail('Ungültige Maßnahmen dürfen keine Operation auslösen.')), /aktuellen Engpassvergleich/);
});


test('V13-I15: gemeinsame Freigabe und Nutzenvergleich bleiben im Spielstand erhalten', async () => {
  const events = competingOrders();
  const baseline = projectRun(events);
  const event = { domain: 'measure-selection', action: { orderId: 'O002', profileId: 'deadline', measureId: 'prioritize' } };
  const authorized = [...events, event];
  const result = projectRun(authorized);
  assert.equal(result.operations.priorities[0], 'O002');
  assert.equal(result.measures.decisions[0].id, 'NW-O002');
  assert.deepEqual(result.balances, baseline.balances);
  assert.throws(() => projectRun([...authorized, event]), /pro Auftrag/);
  assert.deepEqual((await importRun(await exportRun(authorized))).projection, result);

  const inspect = { domain: 'measure-selection', action: { orderId: 'O002', profileId: 'quality', measureId: 'inspect' } };
  const withoutHold = projectRun([...events, day]);
  const withHold = projectRun([...events, inspect, day]);
  const heldOrder = state => state.operations.orders.find(row => row.id === 'O002');
  assert.equal(heldOrder(withoutHold).workMinutes, 320);
  assert.equal(heldOrder(withHold).workMinutes, 0);
  assert.equal(heldOrder(withHold).planDelay, heldOrder(withoutHold).planDelay + 1);
  for (const account of ['bank', 'payable', 'receivable']) {
    assert.equal(withHold.balances[account], withoutHold.balances[account]);
  }
  assert.equal(withHold.balances.material - withoutHold.balances.material, 23040);
  assert.equal(withoutHold.balances.finished - withHold.balances.finished, 23040);
});


test('V13-I17: Januarabweichung löst im Februar eine beleggebundene Betriebsmaßnahme aus', async () => {
  const plan = { domain: 'monthly-operating-plan', action: { bankReserveCents: 1_000_000, grossProfitCents: 50000 } };
  const events = [...competingOrders([plan]), plan];
  const opening = projectRun(events);
  const event = sourcePeriod => ({ domain: 'measure-selection', action: {
    orderId: 'O002', profileId: 'quality', measureId: 'inspect', sourcePeriod } });
  const source = opening.managementPeriods[0];
  assert.ok(source.actual.bankVarianceCents < 0 && source.actual.grossProfitVarianceCents < 0);
  assert.throws(() => projectRun([...events, event('2027-02')]), /abgestimmten Monatsplan/);
  assert.equal(opening.managementPeriods[1].actual, null);
  const history = [...events, event(source.period), day];
  const actual = projectRun(history);
  const control = projectRun([...events, day]);
  assert.deepEqual(actual.measures.decisions[0].source,
    { period: '2027-01', id: 'MONATSABSCHLUSS-2027-01', ...source.actual });
  assert.deepEqual(actual.closes, control.closes);
  assert.equal(actual.balances.bank, control.balances.bank);
  assert.equal(actual.operations.orders.find(row => row.id === 'O002').workMinutes, 0);
  assert.equal(control.operations.orders.find(row => row.id === 'O002').workMinutes, 320);
  const finishFebruary = eventsToClose => {
    for (let count = 0; count < 40; count++) {
      const state = projectRun(eventsToClose);
      if (state.date === '2027-03-01') return state;
      const pending = state.learning.pending;
      const action = ['inspect', 'ship', 'invoice'].map(suffix => 'order-O002-' + suffix)
        .find(id => state.actions.operations.some(row => row.id === id));
      eventsToClose.push(pending ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } } :
        action ? op(action) : day);
    }
    assert.fail('Februarabschluss nach 40 Vorgängen nicht erreicht.');
  };
  const withMeasure = finishFebruary(history);
  const baseline = finishFebruary([...events, day]);
  assert.deepEqual(withMeasure.closes[0], baseline.closes[0]);
  for (const result of [withMeasure, baseline]) {
    const close = result.closes[1];
    assert.equal(close.reconciliation, 'PASS');
    assert.equal(result.managementPeriods[1].actual.grossProfitCents, close.revenueCents - close.cogsCents);
  }
  assert.equal(withMeasure.managementPeriods[1].actual.grossProfitCents, 0);
  assert.ok(baseline.managementPeriods[1].actual.grossProfitCents > 0);
  assert.deepEqual((await importRun(await exportRun(history))).projection, withMeasure);
});
