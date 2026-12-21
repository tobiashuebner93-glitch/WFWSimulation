import test from 'node:test';
import assert from 'node:assert/strict';
import { projectLogistics } from './logistics.mjs';

export const twoOrders = [
  'buy-local-steel', 'buy-local-fasteners', 'receive-PO-001', 'receive-PO-002', 'reserve-A', 'cut-A',
  'next-day', 'assemble-A', 'prepare-A', 'send-standard-A', 'buy-local-steel', 'receive-PO-003', 'reserve-B',
  'next-day', 'cut-B', 'assemble-B', 'prepare-B', 'send-express-B', 'next-day', 'deliver-A', 'deliver-B',
];
export const disruptedSupply = [
  'buy-local-steel', 'buy-local-fasteners', 'receive-PO-001', 'receive-PO-002', 'buy-wholesale-steel', 'reserve-A', 'cut-A',
  'next-day', 'assemble-A', 'prepare-A', 'send-standard-A', 'next-day', 'next-day',
  'deliver-A', 'receive-PO-003', 'notify-PO-003', 'confirm-PO-003', 'reserve-B', 'cut-B',
  'next-day', 'assemble-B', 'prepare-B', 'send-express-B', 'next-day', 'deliver-B', 'receive-PO-003', 'pay-PO-003',
];
export const customerReturn = [
  ...twoOrders, 'return-A', 'inspect-return-A', 'rework-return-A', 'prepare-A', 'send-express-A', 'next-day', 'deliver-A',
];
const actions = (state, domain) => state.views[domain].actions.map(row => row.id);
const evidence = (state, domain) => state.views[domain].evidence.map(row => row.id);
const stage = (state, id) => state.orders.find(row => row.id === id).stage;

test('M1 · Zwei Aufträge, Materialfehlmenge, drei beschriebene Kanäle und Bestellbeleg', () => {
  const start = projectLogistics([]);
  assert.equal(actions(start, 'purchasing').filter(id => id.includes('-steel')).length, 3);
  assert.match(start.views.purchasing.summary.join(' '), /Stahl · Bedarf 7 · frei 2 · erwartet 0 · offene Fehlmenge 5/);
  const bought = projectLogistics(['buy-online-steel']);
  assert.ok(evidence(bought, 'purchasing').includes('PO-001'));
  assert.equal(bought.purchases[0].eta - bought.purchases[0].planned, 2);
  assert.equal(bought.metrics.bankCents, start.metrics.bankCents);
  assert.throws(() => projectLogistics(['buy-online-steel', 'receive-PO-001']), /Vorgang nicht verfügbar/);
  const delayed = projectLogistics(['buy-online-steel', 'next-day', 'next-day']);
  assert.ok(evidence(delayed, 'purchasing').includes('PO-001-VERZUG'));
});

test('M2 · Kapazitätssperre erhält Rohbestand und ist dokumentierbar', () => {
  const flow = ['buy-local-fasteners', 'receive-PO-001', 'buy-wholesale-steel', 'next-day', 'next-day', 'next-day'];
  assert.equal(projectLogistics(flow).capacity.rawCount, 7);
  assert.throws(() => projectLogistics([...flow, 'receive-PO-002']), /Vorgang nicht verfügbar/);
  const blocked = projectLogistics([...flow, 'block-PO-002']);
  assert.equal(blocked.capacity.rawCount, 7);
  assert.ok(evidence(blocked, 'inventory').includes('PO-002-KAP-4'));
});

test('M3/M4 · Zwei Aufträge mit abhängiger Fertigung, gemeinsamem Zeitbudget, Fertigwarenlager und Empfängen', () => {
  assert.throws(() => projectLogistics(['assemble-A']), /Vorgang nicht verfügbar/);
  const packed = projectLogistics(twoOrders.slice(0, 9));
  assert.equal(packed.capacity.finishedCount, 1);
  assert.equal(stage(packed, 'A'), 'prepared');
  const sent = projectLogistics(twoOrders.slice(0, 10));
  assert.equal(sent.capacity.finishedCount, 0);
  assert.equal(stage(sent, 'A'), 'transit');
  const both = projectLogistics(twoOrders);
  assert.equal(stage(both, 'A'), 'delivered');
  assert.equal(stage(both, 'B'), 'delivered');
  assert.equal(both.metrics.freightCents, 10000);
  assert.equal(both.metrics.bankCents, 990000);
  assert.ok(evidence(both, 'shipping').includes('A-ZUST-0'));
  assert.ok(evidence(both, 'shipping').includes('B-ZUST-0'));
  assert.throws(() => projectLogistics([...twoOrders, 'cut-A']), /Vorgang nicht verfügbar/);
});

test('M5 · Wareneingang, getrennte Mängelanzeige, Lieferantenzusage und Ersatz', () => {
  const receiveIndex = disruptedSupply.indexOf('receive-PO-003');
  const damaged = projectLogistics(disruptedSupply.slice(0, receiveIndex + 1));
  assert.equal(damaged.purchases[2].status, 'defect');
  assert.equal(damaged.capacity.quarantineCount, 1);
  assert.ok(!actions(damaged, 'purchasing').includes('pay-PO-003'));
  const reported = projectLogistics(disruptedSupply.slice(0, receiveIndex + 2));
  assert.equal(reported.purchases[2].status, 'reported');
  assert.equal(reported.capacity.quarantineCount, 1);
  const completed = projectLogistics(disruptedSupply);
  assert.equal(completed.purchases[2].status, 'stored');
  assert.equal(completed.purchases[2].paid, true);
  assert.equal(completed.capacity.quarantineCount, 0);
  assert.equal(stage(completed, 'B'), 'delivered');
  for (const id of ['PO-003-WE', 'PO-003-RUEGE', 'PO-003-ZUSAGE', 'PO-003-ERSATZ']) {
    assert.ok(evidence(completed, 'inventory').includes(id));
  }
});

test('M4 · Kundensperrbestand, Prüfung, Freigabe und neuer Empfang', () => {
  const waiting = projectLogistics([...twoOrders, 'return-A']);
  assert.equal(waiting.capacity.quarantineCount, 1);
  assert.ok(!actions(waiting, 'shipping').includes('rework-return-A'));
  const complete = projectLogistics(customerReturn);
  assert.equal(complete.capacity.quarantineCount, 0);
  assert.equal(stage(complete, 'A'), 'delivered');
  assert.ok(evidence(complete, 'shipping').includes('A-ZUST-1'));
  assert.equal(complete.metrics.freightCents, 16500);
  assert.deepEqual(projectLogistics(JSON.parse(JSON.stringify(customerReturn))), complete);
});

test('M6 · Gleicher Auftragsmix, echte Zeit- und Kostenwirkung ohne veränderte Geldabgänge', () => {
  const baseline = projectLogistics(twoOrders);
  const compact = projectLogistics(['enable-checklist', ...twoOrders]);
  assert.equal(baseline.metrics.labourMinutes - compact.metrics.labourMinutes, 59);
  assert.equal(baseline.metrics.logisticsCostCents - compact.metrics.logisticsCostCents, 2950);
  assert.equal(compact.metrics.baselineLogisticsCostCents, baseline.metrics.logisticsCostCents);
  assert.equal(compact.metrics.bankCents, baseline.metrics.bankCents);
  assert.equal(compact.metrics.capitalBindingCents, baseline.metrics.capitalBindingCents);
  assert.deepEqual(compact.orders, baseline.orders);
});

test('M3/M8 · Das gemeinsame Zeitbudget verhindert zweite Montage und Belegduplikate', () => {
  const nearlySent = twoOrders.slice(0, 13);
  assert.throws(() => projectLogistics([...nearlySent, 'cut-B']), /Vorgang nicht verfügbar/);
  assert.throws(() => projectLogistics([...twoOrders, 'deliver-A']), /Vorgang nicht verfügbar/);
  const clear = projectLogistics([...twoOrders, 'pay-PO-003']);
  assert.throws(() => projectLogistics([...twoOrders, 'pay-PO-003', 'pay-PO-003']), /Vorgang nicht verfügbar/);
  assert.equal(clear.metrics.paidProcurementCents, 32000);
});
