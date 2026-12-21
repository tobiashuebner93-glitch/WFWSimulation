import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const actions = (...ids) => ids.map(action => ({ domain: 'operation', action }));
const current = events => projectRun(events).operation;
const delivery = actions('buy-local-steel', 'buy-local-fasteners', 'receive-PO-001', 'receive-PO-002',
  'reserve-A', 'cut-A', 'buy-local-steel', 'next-day', 'receive-PO-003', 'assemble-A', 'prepare-A',
  'send-standard-A', 'reserve-B', 'next-day', 'cut-B', 'assemble-B', 'prepare-B', 'send-express-B',
  'next-day', 'deliver-A', 'deliver-B');
const returnPath = actions('return-A', 'inspect-return-A', 'rework-return-A', 'prepare-A', 'send-express-A', 'next-day', 'deliver-A');

async function restore(events, split) {
  const snapshot = await exportRun(events.slice(0, split));
  const decoded = await importRun(snapshot);
  assert.deepEqual(decoded.projection, projectRun(events.slice(0, split)));
  assert.equal(await exportRun(decoded.events), snapshot);
  const completed = [...decoded.events, ...events.slice(split)];
  assert.deepEqual(projectRun(completed), projectRun(events));
  return current(completed);
}
function proof(state, route, id) {
  return state.views[route].evidence.some(row => row.id === id);
}

test('M8 · Beschaffung, Fertigung und zwei getrennte Zustellungen aus demselben Stand', async () => {
  const state = await restore(delivery, 8);
  assert.ok(state.orders.every(order => order.stage === 'delivered'));
  assert.ok(proof(state, 'shipping', 'A-ZUST-0'));
  assert.ok(proof(state, 'shipping', 'B-ZUST-0'));
  assert.equal(state.capacity.finishedCount, 0);
  assert.equal(state.metrics.bankCents, 990000);
  assert.throws(() => current([...delivery, ...actions('deliver-A')]), /nicht verfügbar/);
});

test('M5/M8 · Mangel sperren, melden, Ersatz zusagen und Kapazitätskonflikt abarbeiten', async () => {
  const path = actions('buy-wholesale-steel', 'buy-local-fasteners', 'next-day', 'next-day', 'next-day',
    'receive-PO-001', 'block-PO-002', 'notify-PO-001', 'confirm-PO-001');
  const snapshot = current(path);
  assert.ok(proof(snapshot, 'inventory', 'PO-001-RUEGE'));
  assert.ok(proof(snapshot, 'inventory', 'PO-002-KAP-4'));
  const state = await restore([...path, ...actions('next-day', 'next-day', 'receive-PO-001')], 7);
  assert.ok(proof(state, 'inventory', 'PO-001-ERSATZ'));
  assert.equal(state.capacity.rawCount, 13);
  assert.equal(state.metrics.bankCents, 1000000);
});

test('M4/M8 · Kundenretoure bleibt gesperrt bis Prüfung und erneuter Zustellung', async () => {
  const path = [...delivery, ...returnPath];
  const held = current([...delivery, ...actions('return-A')]);
  assert.equal(held.capacity.quarantineCount, 1);
  assert.throws(() => current([...delivery, ...actions('return-A', 'send-express-A')]), /nicht verfügbar/);
  const state = await restore(path, delivery.length + 2);
  assert.ok(proof(state, 'shipping', 'A-ZUST-1'));
  assert.equal(state.capacity.quarantineCount, 0);
  assert.equal(state.orders[0].returns, 1);
});

test('M6 · gleicher Auftragsmix mit kürzerer Eingangs- und Versandzeit', () => {
  const baseline = current(delivery);
  const optimized = current([...actions('enable-checklist'), ...delivery]);
  assert.equal(optimized.metrics.labourMinutes, baseline.metrics.labourMinutes - 59);
  assert.equal(optimized.metrics.logisticsCostCents, baseline.metrics.logisticsCostCents - 2950);
  assert.deepEqual(optimized.orders, baseline.orders);
  assert.equal(optimized.metrics.capitalBindingCents, baseline.metrics.capitalBindingCents);
});

test('M7/M8 · Lernweg und gemeinsames Replay lassen keine Spielstandmanipulation zu', async () => {
  const learn = ['start', 'plan-net', 'route-wholesale', 'inspect-notice'].map(action => ({ domain: 'learning', action }));
  const events = [...delivery, ...learn];
  await restore(events, events.length - 1);
  const damaged = JSON.parse(await exportRun(events));
  damaged.events[0].action = 'next-day';
  await assert.rejects(importRun(JSON.stringify(damaged)), /Integritätsprüfung/);
});

test('M2 · belegte Umlagerung löst den Kapazitätskonflikt bei Stahlüberbestand', async () => {
  const backlog = actions('buy-local-steel', 'receive-PO-001', 'buy-online-steel', 'next-day', 'next-day',
    'next-day', 'next-day', 'receive-PO-002', 'buy-local-fasteners', 'block-PO-003');
  const before = current(backlog);
  assert.equal(before.capacity.rawCount, 13);
  assert.throws(() => current([...backlog, ...actions('receive-PO-003')]), /nicht verfügbar/);
  const relief = current([...backlog, ...actions('overflow-steel')]);
  assert.equal(relief.capacity.rawCount, 9);
  assert.equal(relief.metrics.capitalBindingCents, before.metrics.capitalBindingCents);
  const result = await restore([...backlog, ...actions('overflow-steel', 'next-day', 'receive-PO-003', 'reserve-A')], 11);
  assert.equal(result.orders[0].stage, 'reserved');
  assert.ok(result.views.inventory.evidence.some(row => row.title === 'In Ausweichlager umlagern'));
});

test('M2 · belegte Verwertung bleibt bei vollem Ausweichlager möglich', () => {
  const backlog = actions('buy-local-steel', 'receive-PO-001', 'overflow-steel', 'buy-local-steel', 'receive-PO-002',
    'overflow-steel', 'buy-local-steel', 'receive-PO-003', 'buy-online-steel', 'next-day', 'next-day', 'next-day', 'next-day',
    'receive-PO-004', 'buy-local-fasteners', 'block-PO-005');
  const before = current(backlog);
  const relief = current([...backlog, ...actions('recycle-steel', 'receive-PO-005', 'reserve-A')]);
  assert.equal(relief.orders[0].stage, 'reserved');
  assert.equal(relief.metrics.bankCents, before.metrics.bankCents);
  assert.ok(relief.metrics.writeOffCents > 0);
  assert.ok(relief.views.inventory.evidence.some(row => row.title === 'Bestandsabgang zur Verwertung'));
});
