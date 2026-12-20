import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const operation = action => ({ domain: 'operations', action });
const stepOrder = (id, step) => operation('order-' + id + '-' + step);
const order = (state, id) => state.operations.orders.find(row => row.id === id);
const offered = (state, action) => state.actions.operations.some(row => row.id === action.action);

function advance(events, ready, choices = []) {
  for (let count = 0; count < 90; count++) {
    const state = projectRun(events);
    if (ready(state)) return state;
    const pending = state.learning.pending;
    events.push(pending
      ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } }
      : choices.find(action => offered(state, action)) ?? clock);
  }
  assert.fail('Laufziel nach 90 Vorgängen nicht erreicht.');
}

function settleOrders(ids) {
  return ids.flatMap(id => ['inspect', 'ship', 'pay-supplier', 'customer-acceptance', 'invoice']
    .map(step => stepOrder(id, step)));
}

function assertSettled(state, id) {
  const completed = order(state, id);
  assert.equal(completed.status, 'paid');
  assert.ok(completed.contractId);
  assert.equal(completed.invoice.net, completed.offer.netCents);
  assert.ok(completed.invoice.net > 0);
  assert.deepEqual(state.effects.filter(row => row.orderId === id && row.kind === 'customer-payment')
    .map(row => [row.invoiceId, row.amount, row.day]),
  [[completed.invoice.id, completed.invoice.gross, completed.paidDay]]);
  const costs = state.effects.filter(row => row.orderId === id && row.kind === 'production-cost');
  assert.equal(costs.length, 1);
  assert.equal(costs[0].materialAmount, completed.materialCents);
  assert.ok(costs[0].materialAmount > 0);
  assert.ok(state.operations.inventory.moves.some(row => row.id === costs[0].movementId && row.orderId === id));
  return completed;
}

test('V13-I22 Werkstattteam: Zwei bezahlte Kaufverträge konkurrieren mit eingeplantem Coaching um Fachzeit', async () => {
  const ids = ['O001', 'O002'];
  const opening = [garageStart, operation('machine-move-sendling'), clock, clock, clock, stepOrder(ids[0], 'offer-value')];
  const secondOffer = stepOrder(ids[1], 'offer-value');
  advance(opening, state => offered(state, secondOffer));
  opening.push(secondOffer);
  const contracts = advance(opening, state => state.date === '2027-02-01');
  assert.deepEqual(ids.map(id => order(contracts, id).status), ['contract', 'contract']);
  assert.equal(new Set(ids.map(id => order(contracts, id).contractId)).size, 2);
  opening.push(operation('employee-hire-jonas'), clock, ...ids.map(id => stepOrder(id, 'buy-local')));

  const baseline = [...opening, clock];
  const planned = [...opening, stepOrder(ids[1], 'plan-jonas-development'), stepOrder(ids[1], 'moderate-jonas-development')];
  const schedule = projectRun(planned).operations.jonasDevelopment;
  assert.equal(schedule.competingOrderId, ids[0]);
  planned.push(clock);
  const controlDay = projectRun(baseline);
  const scheduledDay = projectRun(planned);
  const workOnDay = state => state.operations.work.filter(row => row.day === state.day);
  const coaching = workOnDay(scheduledDay).filter(row => row.kind === 'coaching');
  assert.deepEqual(coaching.map(row => [row.employeeId, row.minutes]), [['E01', 30], ['E02', 30]]);
  assert.equal(workOnDay(controlDay).some(row => row.kind === 'coaching'), false);
  const production = state => workOnDay(state).filter(row => row.kind === 'manufacturing');
  const withPlan = production(scheduledDay);
  assert.equal(production(controlDay)[0].orderId, ids[0]);
  assert.equal(withPlan[0].orderId, ids[1]);
  const ownerMinutes = rows => rows.filter(row => row.employeeId === 'E01')
    .reduce((sum, row) => sum + row.minutes, 0);
  assert.equal(ownerMinutes(production(controlDay)) - ownerMinutes(withPlan), 30);
  const sample = withPlan.find(row => row.blockId === schedule.assignmentId);
  assert.deepEqual([sample.orderId, sample.employeeId, sample.minutes], [ids[1], 'E02', 60]);

  planned.push(stepOrder(ids[1], 'inspect'), stepOrder(ids[1], 'report-jonas-development'));
  const settle = events => advance(events, state => ids.every(id => order(state, id).status === 'paid'), settleOrders(ids));
  const controlPaid = settle(baseline);
  const plannedPaid = settle(planned);
  for (const id of ids) {
    const control = assertSettled(controlPaid, id);
    const trained = assertSettled(plannedPaid, id);
    assert.equal(trained.contractId, control.contractId);
    assert.equal(trained.invoice.gross, control.invoice.gross);
    assert.equal(trained.paidDay, control.paidDay);
  }
  assert.equal(plannedPaid.operations.jonasDevelopment.proof.workId, sample.id);
  assert.deepEqual(plannedPaid.balances, controlPaid.balances);
  assert.deepEqual((await importRun(await exportRun(planned))).projection, plannedPaid);
});

test('V13-I22 Nachfrage: CNC-Miete verändert Leistung und Bank bei starkem und schwachem Markt', async () => {
  const results = [];
  for (const profile of ['capacity', 'slump']) {
    const opening = [garageStart, { domain: 'market', action: profile },
      operation('machine-move-sendling'), operation('employee-train-E01')];
    const sales = 'O001';
    const salesOffer = stepOrder(sales, 'offer-value');
    advance(opening, state => offered(state, salesOffer));
    opening.push(salesOffer);
    const februaryWorkRequest = state => state.operations.orders.find(row =>
      row.kind === 'werk' && row.status === 'request' && row.requestedDay === 42);
    const inquiry = advance(opening, februaryWorkRequest);
    const work = februaryWorkRequest(inquiry).id;
    opening.push(stepOrder(work, 'offer-value'));
    const contracts = advance(opening, state => state.date === '2027-02-15');
    assert.deepEqual([order(contracts, sales).status, order(contracts, work).status], ['contract', 'contract']);
    assert.throws(() => projectRun([...opening, operation('machine-buy-mill')]), /Bankguthaben/);
    opening.push(stepOrder(sales, 'buy-local'), stepOrder(work, 'buy-local'), stepOrder(work, 'rights'));
    const rented = [...opening, operation('machine-rent-mill'), operation('employee-certify-E01')];
    const waiting = [...opening];
    const endOfComparison = state => state.date === '2027-03-15';
    const choices = settleOrders([sales, work]);
    const withRent = advance(rented, endOfComparison, choices);
    const withoutRent = advance(waiting, endOfComparison, choices);
    const retail = assertSettled(withRent, sales);
    assert.deepEqual(assertSettled(withoutRent, sales).invoice, retail.invoice);
    const completed = assertSettled(withRent, work);
    assert.equal(completed.workAcceptance.issuer, completed.customer);
    assert.ok(withRent.operations.work.some(row => row.orderId === work && row.kind === 'manufacturing' && row.device === 'mill'));
    assert.match(order(withoutRent, work).currentBlocker, /Arbeitsmittel/);
    assert.equal(order(withoutRent, work).workMinutes, 0);
    assert.equal(withoutRent.effects.some(row => row.orderId === work && row.kind === 'customer-payment'), false);
    const rent = withRent.effects.filter(row => row.id.startsWith('CNC-MIETE:'));
    assert.deepEqual(rent.map(row => [row.id, row.amount]), [['CNC-MIETE:2027-02', 21000]]);
    assert.equal(withoutRent.effects.some(row => row.id.startsWith('CNC-MIETE:')), false);
    assert.equal(withRent.balances.bank - withoutRent.balances.bank, completed.invoice.gross - rent[0].amount);
    assert.deepEqual((await importRun(await exportRun(rented))).projection, withRent);
    results.push({ units: retail.offer.units, gross: retail.invoice.gross,
      workCustomer: completed.customer, workNet: completed.invoice.net });
  }
  assert.deepEqual(results.map(result => result.units), [5, 3]);
  assert.ok(results[0].gross > results[1].gross);
  assert.equal(results[0].workCustomer, results[1].workCustomer);
  assert.equal(results[0].workNet, results[1].workNet);
});
