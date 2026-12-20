import assert from 'node:assert/strict';
import test from 'node:test';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const op = action => ({ domain: 'operations', action });
const tick = { domain: 'clock', action: 'next-day' };
const order = (state, id) => state.operations.orders.find(row => row.id === id);
const may = (state, action) => state.actions.operations.some(row => row.id === action);
const bracket = state => state.operations.products.find(row => row.id === 'bracket');
const plan = [
  garageStart, op('product-plan-bracket'), op('product-concept-bracket'),
];

function advanceTo(events, ready) {
  for (let steps = 0; steps < 100; steps++) {
    const state = projectRun(events);
    if (ready(state)) return state;
    events.push(tick);
  }
  assert.fail('Laufziel nach 100 Fortschritten nicht erreicht.');
}

test('V13-I08: Winkelpilot belegt Stahl, Fertigungszeit und Prüfung vor Katalogfreigabe', async () => {
  const release = op('product-release-bracket');
  const events = [...plan];
  assert.throws(() => projectRun([...events, release]), /bestandenes Pilotlos/);
  assert.throws(() => projectRun([...events, op('product-add-bracket')]), /nicht erneut/);
  const request = advanceTo(events, state => may(state, 'order-O001-offer-pilot'));
  const inquiry = order(request, 'O001');
  assert.equal(inquiry.productId, 'bracket');
  assert.equal(inquiry.estimate.materialUnits, 4);
  assert.equal(inquiry.estimate.minutes, 156);
  assert.equal(bracket(request), undefined);
  assert.ok(!may(request, 'order-O001-offer'));
  assert.throws(() => projectRun([...events, op('order-O001-offer')]), /Katalogfreigabe/);

  events.push(op('order-O001-offer-pilot'));
  advanceTo(events, state => order(state, 'O001').status === 'contract');
  advanceTo(events, state => may(state, 'order-O002-offer-value'));
  events.push(op('order-O002-offer-value'), op('order-O001-buy-local'));
  const manufactured = advanceTo(events, state => order(state, 'O001').status === 'manufactured');
  assert.equal(bracket(manufactured), undefined);
  assert.throws(() => projectRun([...events, release]), /bestandenes Pilotlos/);
  events.push(op('order-O001-inspect'));
  const inspected = projectRun(events);
  const proof = inspected.operations.bracketProject.proof;
  assert.equal(inspected.operations.bracketProject.stage, 'verified');
  assert.equal(proof.inspectionId, order(inspected, 'O001').inspection.id);
  assert.ok(proof.qualityScore >= 94);
  assert.deepEqual(inspected.operations.work.filter(row => proof.workIds.includes(row.id))
    .map(row => [row.orderId, row.employeeId, row.kind, row.minutes]), [['O001', 'E01', 'manufacturing', 156]]);
  const movement = inspected.operations.inventory.moves.find(row => row.id === proof.materialMovementId);
  assert.equal(movement.quantity, -4);
  assert.equal(movement.amount, -proof.materialCents);
  assert.equal(bracket(inspected), undefined);

  events.push(release);
  const released = projectRun(events);
  assert.equal(released.operations.bracketProject.stage, 'released');
  assert.equal(bracket(released).revision, 1);
  assert.deepEqual(order(released, 'O002'), order(inspected, 'O002'));
  assert.deepEqual(released.balances, inspected.balances);
  assert.deepEqual(released.effects, inspected.effects);
  assert.throws(() => projectRun([...events, release]), /bestandenes Pilotlos/);
  const future = advanceTo(events, state => state.operations.orders.some(row =>
    row.id !== 'O001' && row.productId === 'bracket' && may(state, 'order-' + row.id + '-offer')));
  const next = future.operations.orders.find(row =>
    row.id !== 'O001' && row.productId === 'bracket' && may(future, 'order-' + row.id + '-offer'));
  events.push(op('order-' + next.id + '-offer'));
  const offered = projectRun(events);
  assert.deepEqual(order(offered, next.id).spec, bracket(offered));
  assert.deepEqual((await importRun(await exportRun(events))).projection, offered);
  assert.equal(bracket(projectRun([garageStart, op('product-add-bracket')])).revision, 1);
});

test('V13-I08: Storno eines unbezahlten Winkelpiloten gibt nur seinen Pilotplatz wieder frei', async () => {
  const events = [...plan];
  advanceTo(events, state => may(state, 'order-O002-offer-value'));
  assert.throws(() => projectRun([...events, op('order-O002-offer-pilot')]), /freigegebene Konzept/);
  events.push(op('product-plan-plate'), op('product-concept-plate'), op('order-O002-offer-pilot'));
  advanceTo(events, state => may(state, 'order-O049-offer-pilot'));
  events.push(op('order-O049-offer-pilot-prepaid'));
  const accepted = advanceTo(events, state => order(state, 'O049')?.status === 'contract');
  const payment = order(accepted, 'O049').customerPrepayment;
  assert.equal(payment.expectedDay, null);
  assert.equal(accepted.operations.bracketProject.orderId, 'O049');
  assert.equal(accepted.operations.plateProject.orderId, 'O002');
  const cancel = op('order-O049-cancel-customer-advance');
  assert.throws(() => projectRun([...events, cancel]), /Kundenvorauszahlung/);
  const expired = advanceTo(events, state => state.day === payment.deadline + 1);
  assert.ok(may(expired, cancel.action));
  events.push(cancel);
  const cancelled = projectRun(events);
  assert.equal(order(cancelled, 'O049').status, 'cancelled');
  assert.equal(order(cancelled, 'O049').procurement, null);
  assert.equal(cancelled.operations.bracketProject.stage, 'concept');
  assert.equal(cancelled.operations.bracketProject.orderId, undefined);
  assert.equal(bracket(cancelled), undefined);
  assert.deepEqual(cancelled.operations.plateProject, expired.operations.plateProject);
  assert.deepEqual(cancelled.balances, expired.balances);
  assert.deepEqual(cancelled.effects, expired.effects);
  assert.deepEqual((await importRun(await exportRun(events))).projection, cancelled);

  const nextPilot = advanceTo(events, state => state.operations.orders.some(row =>
    row.productId === 'bracket' && may(state, 'order-' + row.id + '-offer-pilot')));
  assert.ok(nextPilot.actions.operations.some(row => row.id !== 'order-O049-offer-pilot' && row.id.endsWith('-offer-pilot')));
  assert.equal(nextPilot.operations.plateProject.stage, 'pilot');
});
