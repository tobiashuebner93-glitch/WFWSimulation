import assert from 'node:assert/strict';
import test from 'node:test';
import { isoDay } from './profile.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const orderAction = (id, suffix) => op('order-' + id + '-' + suffix);
const order = (state, id) => state.operations.orders.find(row => row.id === id);
const may = (state, event) => state.actions.operations.some(row => row.id === event.action);

function advanceTo(history, predicate) {
  for (let steps = 0; steps < 100; steps++) {
    const state = projectRun(history);
    if (predicate(state)) return state;
    const pending = state.learning.pending;
    history.push(pending
      ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } }
      : clock);
  }
  assert.fail('Laufziel nach 100 Fortschritten nicht erreicht.');
}

const batch = ['O014', 'O015', 'O018', 'O019', 'O035', 'O038'];
const workOrders = ['O014', 'O018', 'O019'];
const ownBatch = ['O001', 'O002', 'O004', 'O005', 'O006', 'O007'];
const batchOrders = state => batch.map(id => order(state, id));

function acceptOrders(history, ids) {
  for (const id of ids) {
    const offer = orderAction(id, 'offer-value');
    advanceTo(history, state => may(state, offer));
    history.push(offer);
  }
  return advanceTo(history, state => ids.every(id => order(state, id).status === 'contract'));
}

function openSixOrders() {
  const history = [garageStart, op('machine-move-sendling'), op('employee-train-E01')];
  advanceTo(history, state => state.date === '2027-02-01');
  history.push(op('machine-rent-mill'), op('employee-certify-E01'));
  const open = acceptOrders(history, batch);
  assert.equal(open.date, '2027-03-23');
  assert.deepEqual(batchOrders(open).map(row => [row.id, row.productId, row.offer.units]), [
    ['O014', 'fixture', 3], ['O015', 'plate', 14], ['O018', 'fixture', 3],
    ['O019', 'fixture', 3], ['O035', 'plate', 14], ['O038', 'plate', 14],
  ]);
  return history;
}

function orderMaterials(history) {
  for (const id of batch) history.push(orderAction(id, 'buy'));
  for (const id of workOrders) history.push(orderAction(id, 'rights'));
  history.push(orderAction('O018', 'hold-material'));
  return projectRun(history);
}

function finishBatch(history, ids = batch, works = workOrders) {
  const allHaveStatus = status => state => ids.every(id => order(state, id).status === status);
  advanceTo(history, allHaveStatus('manufactured'));
  for (const id of ids) history.push(orderAction(id, 'inspect'), orderAction(id, 'ship'));
  advanceTo(history, allHaveStatus('delivered'));
  for (const id of works) history.push(orderAction(id, 'customer-acceptance'));
  for (const id of ids) history.push(orderAction(id, 'pay-supplier'), orderAction(id, 'invoice'));
  return advanceTo(history, allHaveStatus('paid'));
}

test('V13-O3: sechs Aufträge für zwei Eigenprodukte teilen den lokalen Stahlbestand und die Werkbank', async t => {
  const add = op('product-add-bracket');
  const prior = [garageStart, clock, clock, clock];
  const previousInquiry = order(projectRun(prior), 'O001');
  assert.equal(previousInquiry.productId, 'plate');
  assert.deepEqual(order(projectRun([...prior, add]), 'O001'), previousInquiry);
  assert.throws(() => projectRun([garageStart, add, add]), /nicht erneut in den Katalog/);

  const history = [garageStart, add];
  const open = acceptOrders(history, ownBatch);
  assert.equal(open.date, '2027-01-20');
  assert.deepEqual(ownBatch.map(id => order(open, id).productId), ['bracket', 'plate', 'bracket', 'plate', 'bracket', 'plate']);
  const bracket = order(open, 'O006');
  const plate = order(open, 'O002');
  assert.deepEqual([bracket.spec.material, bracket.spec.materialPerUnit, bracket.spec.minutesPerUnit, bracket.spec.qualityTarget],
    ['steel', 1, 39, 94]);
  assert.equal(plate.spec.material, bracket.spec.material);
  const localQuote = row => row.supplierOptions.find(quote => quote.id === 'local');
  assert.deepEqual([localQuote(bracket).units, localQuote(plate).units], [14, 12]);
  assert.equal(localQuote(bracket).unavailable, null);
  assert.equal(localQuote(plate).unavailable, null);

  const buyBracket = orderAction(bracket.id, 'buy-local');
  const buyPlate = orderAction(plate.id, 'buy-local');
  history.push(buyBracket);
  const heldByBracket = projectRun(history);
  assert.match(localQuote(order(heldByBracket, plate.id)).unavailable, /lokaler Tagesbestand/);
  assert.throws(() => projectRun([...history, buyPlate]), /lokaler Tagesbestand reicht nicht/);
  assert.equal(order(projectRun(history), plate.id).procurement, null);
  history.push(clock);
  assert.equal(localQuote(order(projectRun(history), plate.id)).unavailable, null);
  history.push(buyPlate, clock);
  const competing = projectRun(history);
  assert.ok(order(competing, bracket.id).workMinutes < 14 * 39);
  assert.equal(order(competing, plate.id).status, 'manufactured');
  assert.deepEqual(competing.operations.work.filter(row => row.day === competing.day && row.kind === 'manufacturing')
    .map(row => [row.orderId, row.device, row.employeeId, row.minutes]), [
    [plate.id, 'bench', 'E01', 320], [bracket.id, 'bench', 'E01', 11],
  ]);
  for (const id of ownBatch.filter(id => id !== bracket.id && id !== plate.id)) history.push(orderAction(id, 'buy'));
  const paid = finishBatch(history, ownBatch, []);
  assert.equal(order(paid, bracket.id).workMinutes, 546);
  assert.equal(order(paid, bracket.id).inspection.target, 94);
  assert.equal(paid.balances.receivable, 0);
  assert.deepEqual((await importRun(await exportRun(history))).projection, paid);
  t.diagnostic(JSON.stringify({ date: open.date, orderIds: ownBatch, competingOn: competing.date,
    localSteelUnits: [localQuote(bracket).units, localQuote(plate).units], completed: paid.date }));
});

test('V13-O3: sechs laufende Aufträge teilen Lagerplätze und Arbeitszeit für Montageplatte und Instandsetzung', async t => {
  const history = openSixOrders();
  const ordered = orderMaterials(history);
  const storage = ordered.operations.inventory.capacity;
  assert.equal(storage, 152);
  assert.equal(batchOrders(ordered).reduce((total, row) => total + row.procurement.units, 0), 162);
  assert.equal(new Set(batchOrders(ordered).map(row => row.procurement.plannedDay)).size, 1);
  history.push(clock);
  const competing = projectRun(history);
  assert.equal(competing.date, '2027-03-24');
  assert.equal(batchOrders(competing).filter(row => row.receiptDay === competing.day).length, 5);
  const waiting = order(competing, 'O038');
  assert.equal(waiting.procurement.receiptBlockedBy, 'Lagerkapazität');
  assert.match(waiting.currentBlocker, /Lagerkapazität/);
  assert.equal(waiting.receiptDay, null);
  assert.equal(waiting.procurement.invoiceId, null);
  assert.ok(waiting.procurement.arrival > waiting.procurement.plannedDay);
  assert.match(order(competing, 'O018').currentBlocker, /Quarantäne/);
  assert.equal(order(competing, 'O018').availableUnits, 0);
  assert.equal(order(competing, 'O018').workMinutes, 0);
  assert.deepEqual(competing.operations.work.filter(row => row.day === competing.day && row.kind === 'manufacturing')
    .map(row => [row.employeeId, row.orderId, row.device, row.minutes]), [
    ['E01', 'O014', 'mill', 315], ['E01', 'O015', 'bench', 136],
  ]);
  assert.equal(order(competing, 'O015').status, 'contract');
  assert.equal(order(competing, 'O015').workMinutes, 136);
  assert.ok(!competing.effects.some(row => row.orderId === 'O015' && row.kind === 'production-cost'));
  history.push(orderAction('O018', 'release-material'));
  const released = projectRun(history);
  assert.equal(order(released, 'O018').availableUnits, 12);
  const paid = finishBatch(history);
  assert.ok(order(paid, 'O038').receiptDay > waiting.procurement.plannedDay);
  assert.ok(order(paid, 'O018').manufacturedDay > competing.day);
  assert.equal(order(paid, 'O015').workMinutes, 1120);
  assert.ok(order(paid, 'O015').manufacturedDay > competing.day);
  assert.equal(paid.balances.receivable, 0);
  assert.equal(paid.balances.payable, 0);
  assert.deepEqual((await importRun(await exportRun(history))).projection, paid);
  t.diagnostic(JSON.stringify(batchOrders(paid).map(row => ({
    orderId: row.id, productId: row.productId, units: row.offer.units,
    plannedReceipt: isoDay(row.procurement.plannedDay), actualReceipt: isoDay(row.receiptDay),
    manufactured: isoDay(row.manufacturedDay), workMinutes: row.workMinutes,
  }))));
});

test('V13-O3: zwei Beschaffungspreise ändern bei gleicher Auftragsmenge Herstellkosten, Umsatzkosten und Bank', t => {
  const opening = [garageStart, op('product-add-bracket')];
  acceptOrders(opening, ownBatch);
  const baseline = [...opening];
  const higherPrices = [...opening, { domain: 'market', action: 'material' }];
  for (const history of [baseline, higherPrices]) for (const id of ownBatch) history.push(orderAction(id, 'buy'));
  const baselinePurchases = projectRun(baseline);
  const higherPurchases = projectRun(higherPrices);
  for (const id of ownBatch) {
    const original = order(baselinePurchases, id);
    const higher = order(higherPurchases, id);
    assert.deepEqual(higher.offer, original.offer);
    assert.equal(higher.procurement.units, original.procurement.units);
    assert.ok(higher.procurement.amount > original.procurement.amount);
  }
  const base = finishBatch(baseline, ownBatch, []);
  const high = finishBatch(higherPrices, ownBatch, []);
  const costsByProduct = new Map();
  for (const id of ownBatch) {
    const original = order(base, id);
    const higher = order(high, id);
    assert.equal(higher.workMinutes, original.workMinutes);
    assert.equal(higher.manufacturedDay, original.manufacturedDay);
    const extra = higher.materialCents - original.materialCents;
    assert.ok(extra > 0);
    costsByProduct.set(original.productId, (costsByProduct.get(original.productId) ?? 0) + extra);
    const effect = high.effects.find(row => row.orderId === id && row.kind === 'production-cost');
    assert.equal(effect.materialAmount, higher.materialCents);
  }
  const extraCost = [...costsByProduct.values()].reduce((sum, cents) => sum + cents, 0);
  assert.equal(costsByProduct.size, 2);
  assert.equal(high.balances.cogs - base.balances.cogs, extraCost);
  assert.equal(high.balances.revenue, base.balances.revenue);
  assert.ok(high.balances.bank < base.balances.bank);
  t.diagnostic(JSON.stringify({
    materialCentsByOrder: ownBatch.map(id => [id, order(base, id).materialCents, order(high, id).materialCents]),
    extraMaterialCentsByProduct: Object.fromEntries(costsByProduct),
    extraCogsCents: extraCost, bankDeltaCents: high.balances.bank - base.balances.bank,
  }));
});

test('V13-O3: verspäteter Wareneingang und Nacharbeit verschieben Fertigung und Wiederauslieferung', () => {
  const history = [garageStart, clock, clock, clock, orderAction('O001', 'offer-value'), clock, clock, clock,
    orderAction('O001', 'buy-west')];
  const delayed = advanceTo(history, state => state.date === '2027-01-11');
  const planned = order(delayed, 'O001').procurement;
  assert.equal(isoDay(planned.plannedDay), '2027-01-11');
  assert.equal(isoDay(planned.arrival), '2027-01-13');
  assert.match(order(delayed, 'O001').currentBlocker, /Material/);
  assert.equal(order(delayed, 'O001').workMinutes, 0);
  const completed = advanceTo(history, state => order(state, 'O001').status === 'manufactured');
  assert.equal(order(completed, 'O001').manufacturedDay, planned.arrival);
  history.push(orderAction('O001', 'inspect'), orderAction('O001', 'ship'));
  advanceTo(history, state => order(state, 'O001').status === 'delivered');
  history.push(orderAction('O001', 'invoice'), orderAction('O001', 'agree-return'),
    orderAction('O001', 'receive-return'), orderAction('O001', 'inspect-return'), orderAction('O001', 'agree-rework'));
  const held = projectRun(history);
  assert.equal(order(held, 'O001').customerReturn.status, 'held');
  assert.equal(order(held, 'O001').customerReturn.units, 1);
  assert.throws(() => projectRun([...history, orderAction('O001', 'resend-return')]), /Auftragsstatus/);
  for (const stage of ['rework-return', 'release-rework', 'resend-return']) {
    const event = orderAction('O001', stage);
    advanceTo(history, state => may(state, event));
    history.push(event);
  }
  const shipped = projectRun(history);
  const returnNote = order(shipped, 'O001').customerReturn;
  assert.equal(shipped.operations.inventory.occupied, held.operations.inventory.occupied - 1);
  assert.deepEqual(shipped.operations.work.filter(row => row.id.startsWith(returnNote.id + '-'))
    .map(row => [row.kind, row.minutes]), [['return-rework', 35], ['return-quality', 15], ['shipping', 30]]);
  const delivered = advanceTo(history, state => Boolean(order(state, 'O001').customerReturn.handoff));
  assert.equal(delivered.day, returnNote.reshipment.arrival);
  assert.ok(delivered.day > returnNote.rework.day);
  assert.equal(delivered.management.metrics.returnedCustomerUnits, 1);
  assert.deepEqual(order(delivered, 'O001').invoice, order(held, 'O001').invoice);
  assert.deepEqual(delivered.balances, held.balances);
});

test('V13-D0258: die Werk-Endrechnung nach Vorkasse erfordert den Beleg des Bestellers', async () => {
  const events = [garageStart, op('machine-move-sendling'), op('employee-train-E01')];
  advanceTo(events, state => state.date === '2027-02-01');
  events.push(op('machine-rent-mill'), op('employee-certify-E01'));
  const id = 'O018';
  const action = suffix => orderAction(id, suffix);
  advanceTo(events, state => may(state, action('offer-value')));
  events.push(action('offer-value-prepaid'));
  const deposit = advanceTo(events, state => order(state, id).customerPrepayment?.paidDay !== undefined);
  const vatAfterDeposit = deposit.balances.outputVat;
  assert.ok(vatAfterDeposit < 0);
  events.push(action('rights'), action('buy'));
  advanceTo(events, state => order(state, id).status === 'manufactured');
  events.push(action('inspect'), action('ship'));
  const delivered = advanceTo(events, state => order(state, id).status === 'delivered');
  assert.equal(order(delivered, id).workAcceptance, undefined);
  assert.throws(() => projectRun([...events, action('invoice')]), /Bestellerabnahme/);
  events.push(action('customer-acceptance'), action('invoice'));
  const closed = projectRun(events);
  assert.equal(order(closed, id).status, 'paid');
  assert.equal(order(closed, id).workAcceptance.issuer, order(closed, id).customer);
  assert.equal(closed.balances.outputVat, vatAfterDeposit);
  assert.equal(closed.balances.customerAdvance, 0);
  assert.equal(closed.balances.receivable, 0);
  assert.equal(closed.balances.bank, delivered.balances.bank);
  assert.deepEqual((await importRun(await exportRun(events))).projection, closed);
});
