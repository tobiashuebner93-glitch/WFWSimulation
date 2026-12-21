import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const operation = action => ({ domain: 'operations', action });
const purchase = operation('order-O001-buy-local');
const outage = operation('order-O001-report-inspection-outage');
const normalInspection = operation('order-O001-inspect');
const alternateInspection = operation('order-O001-inspect-manual');
const restore = operation('order-O001-restore-inspection-station');
const ship = operation('order-O001-ship');
const order = state => state.operations.orders.find(row => row.id === 'O001');
const owner = state => state.operations.employees.find(row => row.id === 'E01');
const offered = (state, event) => state.actions.operations.some(row => row.id === event.action);

function advance(events, ready) {
  for (let count = 0; count < 30; count++) {
    const state = projectRun(events);
    if (ready(state)) return state;
    const pending = state.learning.pending;
    events.push(pending
      ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } }
      : clock);
  }
  assert.fail('Laufziel nach 30 Vorgängen nicht erreicht.');
}

function producedPlate() {
  const events = [garageStart, clock, clock, clock, operation('order-O001-offer-value')];
  advance(events, state => offered(state, purchase));
  events.push(purchase);
  advance(events, state => order(state).status === 'manufactured');
  return events;
}

test('V13-I22 Plattenprüfstation: Handmessung verbraucht Arbeitszeit und gibt die Lieferung frei', async () => {
  const events = producedPlate();
  const produced = projectRun(events);
  assert.ok(order(produced).contractId);
  assert.ok(produced.operations.work.some(row => row.orderId === 'O001' && row.kind === 'manufacturing'));
  assert.ok(offered(produced, normalInspection));
  assert.equal(offered(produced, alternateInspection), false);
  assert.throws(() => projectRun([...events, alternateInspection]), /gemeldete Sperre/);
  const regularQuality = order(projectRun([...events, normalInspection])).inspection;

  events.push(outage);
  const blocked = projectRun(events);
  const station = blocked.operations.inventory.plateInspectionOutage;
  assert.deepEqual(station, { id: 'PRUEFSTATION-PLATTE', orderId: 'O001', day: blocked.day });
  assert.equal(offered(blocked, normalInspection), false);
  assert.equal(offered(blocked, ship), false);
  assert.throws(() => projectRun([...events, normalInspection]), /Plattenprüfstation ist gesperrt/);
  assert.throws(() => projectRun([...events, ship]), /Auftragsstatus/);
  assert.throws(() => projectRun([...events, outage]), /verfügbare Plattenprüfstation/);
  assert.deepEqual(projectRun(events), blocked);
  assert.deepEqual(blocked.effects, produced.effects);
  assert.deepEqual(blocked.balances, produced.balances);
  assert.ok(offered(blocked, alternateInspection));

  events.push(alternateInspection);
  const inspected = projectRun(events);
  const quality = order(inspected).inspection;
  assert.deepEqual({ id: quality.id, day: quality.day, score: quality.score, target: quality.target }, regularQuality);
  assert.equal(quality.route.id, 'HANDMESSSTRECKE');
  assert.equal(quality.route.blockedStationId, station.id);
  assert.equal(quality.route.employeeId, owner(blocked).id);
  assert.ok(owner(blocked).skills.includes('bench'));
  assert.equal(owner(blocked).remainingMinutes - owner(inspected).remainingMinutes, 30);
  assert.equal(order(inspected).workMinutes, order(produced).workMinutes);
  assert.deepEqual(inspected.operations.work.filter(row => row.inspectionId === quality.id), [
    { id: quality.route.workId, day: inspected.day, employeeId: quality.route.employeeId,
      orderId: 'O001', minutes: 30, kind: 'inspection', device: 'bench', inspectionId: quality.id },
  ]);
  assert.deepEqual(inspected.effects, produced.effects);
  assert.deepEqual(inspected.balances, produced.balances);
  assert.deepEqual(inspected.operations.inventory.finishedLots, produced.operations.inventory.finishedLots);
  assert.throws(() => projectRun([...events, alternateInspection]), /Auftragsstatus/);
  assert.ok(offered(inspected, ship));
  events.push(ship);
  const delivered = advance(events, state => order(state).status === 'delivered');
  assert.ok(order(delivered).deliveryId);
  assert.deepEqual(order(delivered).inspection, quality);
  assert.deepEqual((await importRun(await exportRun(events))).projection, delivered);
});

test('V13-I22 Plattenprüfstation: Fehlende qualifizierte Arbeitszeit hält die Ware bis zur Wiederfreigabe gesperrt', () => {
  const events = producedPlate();
  events.push(outage, operation('employee-train-E01'));
  const blocked = advance(events, state => state.operations.work.some(row => row.day === state.day && row.kind === 'training'));
  assert.equal(owner(blocked).remainingMinutes, 0);
  assert.equal(offered(blocked, alternateInspection), false);
  assert.equal(offered(blocked, normalInspection), false);
  assert.throws(() => projectRun([...events, alternateInspection]), /30 freie Minuten einer werkbankqualifizierten Fachkraft/);
  assert.throws(() => projectRun([...events, ship]), /Auftragsstatus/);
  assert.deepEqual(projectRun(events), blocked);

  events.push(restore);
  const restored = projectRun(events);
  assert.equal(restored.operations.inventory.plateInspectionOutage, undefined);
  assert.ok(restored.operations.notes.some(row => row.id.startsWith('PRUEFSTATION-PLATTE-FREIGABE-')));
  assert.ok(offered(restored, normalInspection));
  assert.equal(offered(restored, alternateInspection), false);
  assert.deepEqual(restored.balances, blocked.balances);
  assert.deepEqual(restored.effects, blocked.effects);
});
