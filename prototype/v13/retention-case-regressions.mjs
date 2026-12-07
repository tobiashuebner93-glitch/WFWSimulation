import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const operation = (orderId, action) => op('order-' + orderId + '-' + action);
const order = (state, id) => state.operations.orders.find(row => row.id === id);
const available = (state, event) => state.actions.operations.some(action => action.id === event.action);
const jonas = state => state.operations.employees.find(person => person.id === 'E02');

function advance(history, ready, choices = []) {
  for (let count = 0; count <= 90; count++) {
    const state = projectRun(history);
    if (ready(state)) return state;
    const pending = state.learning.pending;
    history.push(pending ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } }
      : choices.find(event => available(state, event)) ?? clock);
  }
  assert.fail('Laufziel nach 90 Vorgängen nicht erreicht.');
}

test('I22 Bindung und Reklamationen: geprüfte Tandemarbeit ermöglicht echte Nacharbeitsvertretung', async () => {
  const opening = [garageStart, op('machine-move-sendling'), clock, clock, clock, operation('O001', 'offer-value')];
  const secondOffer = operation('O002', 'offer-value');
  advance(opening, state => available(state, secondOffer));
  opening.push(secondOffer);
  advance(opening, state => state.date === '2027-02-01');
  opening.push(op('employee-hire-jonas'), clock);
  for (const id of ['O001', 'O002']) opening.push(operation(id, 'buy-local'));
  const settlement = ['O001', 'O002'].flatMap(id =>
    ['inspect', 'ship', 'pay-supplier', 'invoice'].map(action => operation(id, action)));
  const paid = advance(opening, state => ['O001', 'O002'].every(id => order(state, id).status === 'paid'), settlement);
  assert.deepEqual(['O001', 'O002'].map(id => order(paid, id).productId), ['plate', 'plate']);
  const returnEvents = id => ['agree-return', 'receive-return', 'inspect-return', 'agree-rework', 'plan-return-coverage']
    .map(action => operation(id, action));
  opening.push(...returnEvents('O001'));
  assert.equal(projectRun(opening).operations.returnCoverage.open, 1);

  const firstQuality = operation('O001', 'release-rework');
  const firstResend = operation('O001', 'resend-return');
  function prepare(method) {
    const events = [...opening];
    const rework = operation('O001', method);
    advance(events, state => available(state, rework));
    events.push(rework);
    const reworked = projectRun(events);
    assert.equal(jonas(reworked).returnPlateRelease, undefined);
    const first = order(reworked, 'O001').customerReturn;
    const team = reworked.operations.work.filter(row => [first.rework.id, first.rework.coachingId].includes(row.id));
    const tandem = method === 'rework-return-tandem';
    assert.deepEqual(team.map(row => [row.employeeId, row.minutes]),
      tandem ? [['E01', 50], ['E02', 50]] : [['E01', 35]]);
    for (const event of [firstQuality, firstResend]) {
      advance(events, state => available(state, event));
      events.push(event);
    }
    const delivered = advance(events, state => Boolean(order(state, 'O001').customerReturn.handoff));
    assert.deepEqual(delivered.operations.returnCoverage, { open: 0, completed: 1 });
    const skill = jonas(delivered).returnPlateRelease;
    assert.equal(Boolean(skill), tandem);
    if (tandem) {
      assert.equal(skill.workId, first.rework.id);
      assert.equal(skill.qualityId, order(delivered, 'O001').customerReturn.release.id);
    }
    events.push(...returnEvents('O002'), op('employee-train-E01'));
    const covering = advance(events, state => {
      const owner = state.operations.employees[0];
      return owner.training.scheduledDay === state.day && !owner.available && jonas(state).available;
    });
    assert.equal(covering.operations.returnCoverage.open, 1);
    return { events, covering };
  }
  const solo = prepare('rework-return');
  const tandem = prepare('rework-return-tandem');
  assert.equal(solo.covering.day, tandem.covering.day);
  const secondRework = operation('O002', 'rework-return');
  assert.equal(available(solo.covering, secondRework), false);
  assert.throws(() => projectRun([...solo.events, secondRework]), /Arbeitszeit/);
  assert.equal(available(tandem.covering, secondRework), true);
  tandem.events.push(secondRework, operation('O002', 'release-rework'), operation('O002', 'resend-return'));
  const shipped = projectRun(tandem.events);
  const substitute = order(shipped, 'O002').customerReturn;
  assert.equal(substitute.rework.mode, 'substitute');
  assert.equal(substitute.rework.employeeId, 'E02');
  assert.deepEqual(shipped.operations.work.filter(row => row.orderId === 'O002' &&
    [substitute.rework.id, substitute.release.id, substitute.reshipment.id].includes(row.id))
    .map(row => [row.employeeId, row.minutes]), [['E02', 35], ['E02', 15], ['E02', 30]]);
  assert.equal(shipped.operations.returnCoverage.open, 1);
  const finished = advance(tandem.events, state => Boolean(order(state, 'O002').customerReturn.handoff));
  const baseline = advance(solo.events, state => state.day === finished.day);
  assert.deepEqual(finished.operations.returnCoverage, { open: 0, completed: 2 });
  assert.deepEqual(baseline.operations.returnCoverage, { open: 1, completed: 1 });
  assert.deepEqual(finished.balances, baseline.balances);
  assert.deepEqual(finished.effects, baseline.effects);
  assert.deepEqual((await importRun(await exportRun(tandem.events))).projection, finished);
});
