import test from 'node:test';
import assert from 'node:assert/strict';
import { taxCents } from './profile.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const orderAction = (id, suffix) => ({ domain: 'operations', action: 'order-' + id + '-' + suffix });
const get = (state, id = 'O001') => state.operations.orders.find(row => row.id === id);

function to(events, ready, actions = []) {
  for (let steps = 0; steps < 80; steps++) {
    const state = projectRun(events);
    if (ready(state)) return state;
    const pending = state.learning.pending;
    if (pending) {
      events.push({ domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } });
    } else {
      events.push(actions.find(event => state.actions.operations.some(action => action.id === event.action)) ?? clock);
    }
  }
  assert.fail('Laufziel nach 80 Vorgängen nicht erreicht.');
}

test('V13-I11: Käuferwahl führt zur gefertigten Ersatzlieferung ohne zweite Kundenrechnung', async () => {
  const originalId = 'O001';
  const original = suffix => orderAction(originalId, suffix);
  const history = [garageStart, clock, clock, clock, original('offer-value')];
  const paid = to(history, state => get(state).status === 'paid',
    ['buy-local', 'inspect', 'ship', 'pay-supplier', 'invoice'].map(original));
  const initial = get(paid);
  const request = original('request-replacement');
  assert.throws(() => projectRun([...history, request]), /geprüften Rückläufer/);
  history.push(original('agree-return'), original('receive-return'), original('inspect-return'));
  const inspected = projectRun(history);
  assert.throws(() => projectRun([...history, original('agree-rework'), request]), /Ersatzlieferung benötigt/);
  const control = [...history];
  history.push(request);
  const accepted = projectRun(history);
  assert.deepEqual(accepted.balances, inspected.balances);
  const claim = get(accepted).customerReturn.replacement;
  const replacementId = claim.orderId;
  assert.equal(claim.buyer, initial.customer);
  assert.equal(claim.inspectionId, get(inspected).customerReturn.inspection.id);
  const child = suffix => orderAction(replacementId, suffix);
  assert.throws(() => projectRun([...history, request]), /Ersatzlieferung benötigt/);
  assert.throws(() => projectRun([...history, original('agree-rework')]), /Auftragsstatus/);
  assert.throws(() => projectRun([...history, child('ship')]), /Auftragsstatus/);
  assert.throws(() => projectRun([...history, child('invoice')]), /Auftragsstatus/);

  const nextMonthProduction = [...history];
  const made = to(history, state => get(state, replacementId).status === 'manufactured', [child('buy-local')]);
  const replacement = get(made, replacementId);
  assert.deepEqual([replacement.replacementOf, replacement.returnId], [originalId, get(inspected).customerReturn.id]);
  assert.deepEqual(replacement.spec, initial.spec);
  assert.equal(replacement.offer.units, 1);
  assert.equal(replacement.workMinutes, initial.spec.minutesPerUnit);
  assert.equal(replacement.procurement.units, initial.spec.materialPerUnit);
  assert.ok(made.operations.inventory.moves.some(row =>
    row.id === 'L-' + replacementId + '-consume' && row.quantity === -initial.spec.materialPerUnit));
  assert.ok(made.operations.inventory.finishedLots.some(row => row.orderId === replacementId && row.units === 1));
  assert.equal(made.balances.warrantyExpense ?? 0, 0);
  assert.throws(() => projectRun([...history, child('ship')]), /Auftragsstatus/);
  history.push(child('inspect'), child('ship'));
  const received = to(history, state => get(state, replacementId).status === 'replacement-delivered');
  const final = get(received, replacementId);
  assert.equal(final.inspection.id, 'QP-' + replacementId);
  assert.ok(received.operations.work.some(row => row.orderId === replacementId && row.kind === 'shipping' && row.minutes === 30));
  assert.equal(get(received).customerReturn.replacement.deliveryId, final.deliveryId);
  assert.equal(get(received).customerReturn.status, 'replaced-defective-held');
  assert.equal(received.operations.inventory.occupied, 1);
  assert.equal(received.balances.finished, 0);
  assert.equal(received.balances.warrantyExpense, replacement.materialCents);
  assert.deepEqual(get(received).invoice, initial.invoice);
  assert.deepEqual(get(received).offer, initial.offer);
  assert.throws(() => projectRun([...history, child('invoice')]), /Auftragsstatus/);
  assert.deepEqual(received.effects.filter(row => row.orderId === replacementId).map(row => row.kind),
    ['purchase-receipt', 'supplier-invoice', 'production-cost', 'warranty-replacement-delivered']);

  history.push(child('pay-supplier'));
  const closed = to(history, state => state.date === '2027-03-01');
  const baseline = to(control, state => state.day === closed.day);
  assert.equal(closed.closes.at(-1).reconciliation, 'PASS');
  assert.equal(closed.closes.reduce((sum, row) => sum + (row.warrantyExpenseCents ?? 0), 0), replacement.materialCents);
  const stageIn = (state, period) => state.closes.find(row => row.period === period).costReport.manufacturingPreview
    .filter(row => row.orderId === replacementId).map(row => row.stage);
  assert.deepEqual(stageIn(closed, '2027-01'), ['finished']);
  to(nextMonthProduction, state => state.date === '2027-02-01');
  to(nextMonthProduction, state => get(state, replacementId).status === 'replacement-delivered',
    ['buy-local', 'inspect', 'ship'].map(child));
  const sameMonth = to(nextMonthProduction, state => state.date === '2027-03-01');
  assert.deepEqual(stageIn(sameMonth, '2027-02'), ['replacement-delivered']);
  assert.equal(closed.balances.revenue, baseline.balances.revenue);
  assert.equal(closed.balances.outputVat, baseline.balances.outputVat);
  assert.equal(closed.balances.cogs, baseline.balances.cogs);
  assert.equal(baseline.balances.bank - closed.balances.bank, replacement.procurement.amount + taxCents(replacement.procurement.amount));
  assert.deepEqual([closed.balances.receivable, closed.balances.payable], [0, 0]);
  assert.deepEqual((await importRun(await exportRun(history))).projection, closed);
});
