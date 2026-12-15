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

test('V13-I11: dokumentierte Nachfrist und Käufererklärung eröffnen nur die Rückgewähr', async () => {
  const action = suffix => orderAction('O001', suffix);
  const history = [garageStart, clock, clock, clock, action('offer-value')];
  to(history, state => get(state).status === 'paid',
    ['buy-local', 'inspect', 'ship', 'pay-supplier', 'invoice'].map(action));
  assert.throws(() => projectRun([...history, action('set-remedy-deadline')]), /Auftragsstatus/);
  history.push(...['agree-return', 'receive-return', 'inspect-return', 'set-remedy-deadline'].map(action));
  const deadline = get(projectRun(history)).customerReturn.remedyDeadline;
  const withdraw = action('record-buyer-withdrawal');
  to(history, state => state.day === deadline.throughDay);
  assert.throws(() => projectRun([...history, withdraw]), /Auftragsstatus/);
  const before = to(history, state => state.day === deadline.throughDay + 1);
  assert.throws(() => projectRun([...history, withdraw]), /Auftragsstatus/);
  history.push(action('record-remedy-expiry'), withdraw);
  const after = projectRun(history);
  assert.equal(get(after).customerReturn.withdrawal.deadlineId, deadline.id);
  assert.equal(get(after).customerReturn.withdrawal.restitution, 'pending');
  assert.deepEqual(after.balances, before.balances);
  assert.deepEqual(after.effects, before.effects);
  assert.throws(() => projectRun([...history, withdraw]), /Auftragsstatus/);
  assert.throws(() => projectRun([...history, action('return-to-customer')]), /Rückgewähr/);
  assert.deepEqual((await importRun(await exportRun(history))).projection, after);
});

test('V13-I11: vollständige Rückgewähr verbindet Sperrlager, Rückzahlung und Steuerkorrektur', async () => {
  const action = suffix => orderAction('O001', suffix);
  const history = [garageStart, clock, clock, clock, action('offer-value')];
  const paid = to(history, state => get(state).status === 'paid',
    ['buy-local', 'inspect', 'ship', 'pay-supplier', 'invoice'].map(action));
  const { invoice, offer } = get(paid);
  history.push(...['agree-return', 'receive-return', 'inspect-return', 'set-remedy-deadline'].map(action));
  const deadline = get(projectRun(history)).customerReturn.remedyDeadline;
  to(history, state => state.day === deadline.throughDay + 1);
  history.push(action('record-remedy-expiry'), action('record-buyer-withdrawal'));
  const refund = action('settle-withdrawal');
  const receipt = action('receive-withdrawal-remainder');
  const pending = projectRun(history);
  assert.throws(() => projectRun([...history, refund]), /vollständigen Warenrückgabe/);
  history.push(receipt);
  const received = projectRun(history);
  const returned = get(received).customerReturn;
  assert.equal(returned.restitutionReceipt.withdrawalId, returned.withdrawal.id);
  assert.equal(returned.remedyDeadline.assumedDefectScope, 'substantial-entire-lot');
  assert.equal(returned.restitutionReceipt.voluntaryEarlyReturn, true);
  assert.equal(returned.restitutionReceipt.units, offer.units);
  assert.equal(received.operations.inventory.occupied - pending.operations.inventory.occupied, offer.units - 1);
  assert.deepEqual(received.balances, pending.balances);
  assert.throws(() => projectRun([...history, receipt]), /offenen Rückgewährfall/);
  history.push(refund);
  const settled = projectRun(history);
  assert.equal(settled.balances.bank - received.balances.bank, -invoice.gross);
  assert.equal(settled.balances.revenue - received.balances.revenue, invoice.net);
  assert.equal(settled.balances.outputVat - received.balances.outputVat, invoice.tax);
  assert.equal(settled.balances.finished, received.balances.finished);
  assert.equal(settled.operations.inventory.occupied, received.operations.inventory.occupied);
  assert.equal(get(settled).customerReturn.status, 'restituted-defective-held');
  assert.equal(get(settled).customerReturn.withdrawal.restitution, 'settled');
  assert.equal(settled.effects.at(-1).receiptId, returned.restitutionReceipt.id);
  assert.throws(() => projectRun([...history, refund]), /vollständigen Warenrückgabe/);
  assert.deepEqual((await importRun(await exportRun(history))).projection, settled);
  const nextMonth = to(history, state => state.closes.some(row => row.period === settled.date.slice(0, 7)));
  assert.equal(nextMonth.closes.at(-1).reconciliation, 'PASS');
});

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
