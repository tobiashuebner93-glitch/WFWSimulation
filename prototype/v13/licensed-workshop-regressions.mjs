import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const accept = { domain: 'manufacturing-license', action: 'accept' };
const queue = op('manufacturer-license-lot');
const lots = state => state.operations.orders.filter(order => order.internalLicenseLot);

function advance(history, ready) {
  for (let count = 0; count <= 70; count++) {
    const state = projectRun(history);
    if (ready(state)) return state;
    history.push(clock);
  }
  assert.fail('Laufziel nach 70 Arbeitsschritten nicht erreicht.');
}

test('V13-I16 operativ: fehlende Lizenz, Gerät und Qualifikation sperren dasselbe Los unabhängig', () => {
  const opening = [garageStart, op('machine-move-sendling'), ...Array(31).fill(clock)];
  const queued = [...opening, queue];
  const id = lots(projectRun(queued))[0].id;
  const buy = op('order-' + id + '-buy-local');
  const assign = op('order-' + id + '-assign-E01-60');
  const cases = [
    { before: [], blocker: /Lizenz fehlt/, assignment: /Lizenz fehlt/ },
    { before: [accept], blocker: /Arbeitsmittel/, assignment: /Geräte/ },
    { before: [op('machine-rent-mill'), accept], blocker: /unterwiesene/, assignment: /nicht beauftragt/ },
  ];
  for (const { before, blocker, assignment } of cases) {
    const planned = [...opening, ...before, queue];
    if (!before.length) assert.throws(() => projectRun([...planned, buy]), /Lizenz fehlt/);
    const events = before.length ? [...planned, buy] : planned;
    assert.throws(() => projectRun([...events, assign]), assignment);
    const blocked = projectRun([...events, clock]);
    assert.match(lots(blocked)[0].currentBlocker, blocker);
    assert.equal(lots(blocked)[0].workMinutes, 0);
    assert.ok(!blocked.effects.some(row => row.kind === 'production-cost' && row.orderId === id));
    assert.deepEqual(blocked.manufacturingLicense?.lots ?? [], []);
  }
});

test('V13-I16 operativ: Rechte aus Annahme und Rechnung, realer Bestand, Mengenlimit und Ablauf', async () => {
  const history = [garageStart, op('machine-move-sendling'), ...Array(31).fill(clock),
    op('machine-rent-mill'), op('employee-train-E01')];
  advance(history, state => state.actions.operations.some(action => action.id === 'employee-certify-E01'));
  history.push(op('employee-certify-E01'));
  const ready = projectRun(history);
  history.push(accept);
  const licensed = projectRun(history);
  assert.equal(licensed.balances.bank, ready.balances.bank);
  assert.equal(licensed.balances.licenseExpense, 16000);
  assert.equal(licensed.balances.inputVat - ready.balances.inputVat, 3040);
  assert.equal(licensed.balances.overheadPayable - ready.balances.overheadPayable, -19040);
  assert.equal(licensed.manufacturingLicense.remainingUnits, 12);
  assert.equal(licensed.manufacturingLicense.contract.lastDay - licensed.day, 6);
  assert.throws(() => projectRun([...history, accept]), /einmalige Fertigungslizenz/);

  const licenseOnly = [...history];
  function addLot() {
    history.push(queue);
    const order = lots(projectRun(history)).at(-1);
    history.push(op('order-' + order.id + '-buy-local'));
    return order.id;
  }
  const first = addLot();
  const made = advance(history, state => lots(state).find(order => order.id === first)?.status === 'manufactured');
  const own = lots(made)[0];
  assert.equal(own.workMinutes, 45);
  assert.equal(own.procurement.units, 5);
  assert.equal(made.manufacturingLicense.remainingUnits, 7);
  assert.equal(made.operations.inventory.finishedLots.find(lot => lot.orderId === first).units, 5);
  assert.ok(made.operations.inventory.moves.some(move => move.orderId === first && move.quantity === -5));
  assert.equal(made.operatingPayables.find(row => row.id === licensed.manufacturingLicense.payableId).paidDay, null);
  history.push(op('order-' + first + '-inspect'));
  const passed = projectRun(history);
  assert.equal(lots(passed)[0].status, 'licensed-stock');
  assert.ok(passed.operations.work.some(row => row.orderId === first && row.kind === 'license-inspection' && row.minutes === 25));
  assert.throws(() => projectRun([...history, op('order-' + first + '-ship')]), /Auftragsstatus/);
  assert.throws(() => projectRun([...history, op('order-' + first + '-invoice')]), /Auftragsstatus/);

  const second = addLot();
  const ten = advance(history, state => lots(state).find(order => order.id === second)?.status === 'manufactured');
  assert.equal(ten.manufacturingLicense.remainingUnits, 2);
  assert.equal(ten.operations.manufacturingLicense.lots.reduce((sum, lot) => sum + lot.units, 0), 10);

  assert.ok(!ten.actions.operations.some(row => row.id === queue.action));
  assert.throws(() => projectRun([...history, queue]), /Stückgrenze/);
  assert.deepEqual(ten.actions.operations.filter(row => row.id.startsWith(queue.action + ':')).map(row => row.id),
    [queue.action + ':1', queue.action + ':2']);
  assert.throws(() => projectRun([...history, op(queue.action + ':3')]), /Stückgrenze/);
  assert.throws(() => projectRun([...history, op(queue.action + ':1.5')]), /ganze Stückzahl/);
  const lastLot = [...history, op(queue.action + ':2')];
  const planned = projectRun(lastLot);
  const third = lots(planned).at(-1);
  assert.equal(third.offer.units, 2);
  lastLot.push(op('order-' + third.id + '-buy-local'));
  const finalProduction = advance(lastLot, state => lots(state).at(-1).status === 'manufactured');
  assert.equal(lots(finalProduction).at(-1).workMinutes, 18);
  assert.equal(finalProduction.manufacturingLicense.remainingUnits, 0);
  assert.equal(finalProduction.manufacturingLicense.completedUnits, 12);
  assert.equal(finalProduction.manufacturingLicense.licenseExpenseCents, 16000);
  assert.equal(finalProduction.operations.inventory.finishedLots.find(lot => lot.orderId === third.id).units, 2);
  assert.deepEqual((await importRun(await exportRun(lastLot))).projection, finalProduction);
  const paidBefore = projectRun(history).balances.bank;
  history.push({ domain: 'finance', action: 'pay-cost:' + licensed.manufacturingLicense.payableId });
  const paid = projectRun(history);
  assert.equal(paidBefore - paid.balances.bank, 19040);
  assert.equal(paid.balances.overheadPayable, 0);
  assert.equal(paid.manufacturingLicense.contract.lastDay, licensed.manufacturingLicense.contract.lastDay);
  const expired = advance(history, state => state.day > licensed.manufacturingLicense.contract.lastDay);
  assert.ok(!expired.actions.operations.some(row => row.id === queue.action));
  assert.throws(() => projectRun([...history, queue]), /Lizenzzeitraum abgelaufen/);
  assert.equal(expired.manufacturingLicense.remainingUnits, 2);
  for (const id of [first, second]) {
    assert.ok(!expired.effects.some(row => row.orderId === id && row.kind === 'customer-invoice'));
  }
  advance(licenseOnly, state => state.day === licensed.manufacturingLicense.contract.lastDay);
  licenseOnly.push(queue);
  const draft = projectRun(licenseOnly);
  const lateId = lots(draft).at(-1).id;
  const latePurchase = op('order-' + lateId + '-buy');
  assert.ok(!draft.actions.operations.some(row => row.id === latePurchase.action));
  assert.throws(() => projectRun([...licenseOnly, latePurchase]), /Lizenzzeitraum abgelaufen/);
  const lateLocal = op('order-' + lateId + '-buy-local');
  assert.ok(!draft.actions.operations.some(row => row.id === lateLocal.action));
  assert.throws(() => projectRun([...licenseOnly, lateLocal]), /Lizenzzeitraum abgelaufen/);
  licenseOnly.push(clock);
  assert.throws(() => projectRun([...licenseOnly, lateLocal]), /Lizenzzeitraum abgelaufen/);
  const after = projectRun(licenseOnly);
  assert.ok(!after.actions.operations.some(row => row.id === lateLocal.action));
  assert.ok(!after.effects.some(row => row.orderId === lateId && row.kind === 'supplier-invoice'));
  assert.deepEqual((await importRun(await exportRun(history))).projection, expired);
});
