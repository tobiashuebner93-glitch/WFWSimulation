import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const nextDay = { domain: 'clock', action: 'next-day' };
const op = step => ({ domain: 'operations', action: 'order-O001-' + step });
const firstOrder = state => state.operations.orders.find(order => order.id === 'O001');

function until(events, predicate) {
  for (let count = 0; count <= 45; count++) {
    const state = projectRun(events);
    if (predicate(state)) return state;
    const pending = state.learning.pending;
    events.push(pending ? { domain: 'learning', action: {
      type: 'stop-answer', id: pending.id, option: 0,
    } } : nextDay);
  }
  assert.fail('Simulationsziel nach 45 Vorgängen nicht erreicht.');
}

test('I22 Eilauftrag: gleiche Zusage, lokaler Einkauf hält Termin und Onlinebestellung verspätet sich', async () => {
  const opening = [garageStart, nextDay, nextDay, nextDay];
  assert.ok(projectRun(opening).actions.operations.some(action => action.id === op('offer-rush').action));
  const history = [...opening, op('offer-rush')];
  const proposed = firstOrder(projectRun(history)).offer;
  assert.equal(firstOrder(projectRun(history)).status, 'market-review');
  assert.ok(proposed.deliveryDueDay > proposed.day);
  const contract = firstOrder(until(history, state => firstOrder(state).status === 'contract'));
  assert.ok(contract.contractId);
  assert.deepEqual(contract.offer, proposed);
  assert.throws(() => projectRun([...history, op('offer-rush')]), /Auftragsstatus/);

  async function complete(purchase) {
    const events = [...history, op(purchase)];
    until(events, state => firstOrder(state).status === 'manufactured');
    events.push(op('inspect'), op('ship'));
    const delivered = until(events, state => firstOrder(state).status === 'delivered');
    const order = firstOrder(delivered);
    assert.deepEqual(order.offer, proposed);
    assert.equal(order.procurement.units, 12);
    assert.ok(order.deliveryId);
    events.push(op('pay-supplier'), op('invoice'));
    const paid = until(events, state => firstOrder(state).status === 'paid');
    const paidOrder = firstOrder(paid);
    const effects = paid.effects.filter(effect => effect.orderId === order.id);
    for (const kind of ['purchase-receipt', 'supplier-invoice', 'supplier-payment', 'production-cost',
      'taxable-performance', 'customer-invoice', 'customer-payment']) {
      assert.equal(effects.filter(effect => effect.kind === kind).length, 1, kind);
    }
    assert.equal(paidOrder.invoice.net, proposed.netCents);
    assert.deepEqual([paid.balances.receivable, paid.balances.payable], [0, 0]);
    assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
    return { events, day: paid.day, order: paidOrder, cogs: paid.balances.cogs,
      supplierPayment: effects.find(row => row.kind === 'supplier-payment').amount,
      logisticsMinutes: paid.operations.work.find(row => row.orderId === order.id &&
        ['procurement', 'receiving'].includes(row.kind)).minutes };
  }

  const local = await complete('buy-local');
  const online = await complete('buy-online');
  assert.equal(local.order.deliveredDay, proposed.deliveryDueDay);
  assert.equal(local.order.deliveryOnTime, true);
  assert.ok(online.order.deliveredDay > proposed.deliveryDueDay);
  assert.equal(online.order.deliveryOnTime, false);
  assert.ok(local.cogs > online.cogs);
  assert.ok(local.logisticsMinutes > online.logisticsMinutes);
  const commonDay = Math.max(local.day, online.day);
  const localBank = until(local.events, state => state.day === commonDay).balances.bank;
  const onlineBank = until(online.events, state => state.day === commonDay).balances.bank;
  assert.equal(onlineBank - localBank, local.supplierPayment - online.supplierPayment);
});
