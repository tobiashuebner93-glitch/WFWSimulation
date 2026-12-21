import test from 'node:test';
import assert from 'node:assert/strict';
import { EQUIPMENT_GROUPS } from '../operations/equipment.js';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { applyOperation, createOperations } from './operations.mjs';
import { taxCents } from './profile.mjs';

const day = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const purchase = item => op('buy-workshop-tool-' + item);
const order = state => state.operations.orders.find(row => row.id === 'O001');

test('V13-I05: zehn Arbeitsplatzgruppen buchen Kauf, Verschleiß und belegte Logistikwirkung', async () => {
  const opening = [garageStart, ...EQUIPMENT_GROUPS.map(({ id }) => purchase(id + '-1'))];
  const initial = projectRun(opening);
  assert.equal(initial.operations.inventory.workplaceTools.length, 10);
  const items = initial.operations.inventory.workplaceTools;
  assert.ok(items.every(item => item.condition === 100));
  assert.equal(initial.balances.bank, 1000000 - items.reduce((sum, item) => sum + item.netCents + taxCents(item.netCents), 0));

  const openContract = [day, day, day, op('order-O001-offer-value'), day, day, day];
  const local = op('order-O001-buy-local');
  const normal = projectRun([garageStart, ...openContract, local]);
  const events = [...opening, purchase('storage-10'), purchase('shipping-10'), ...openContract, local];
  const stocked = projectRun(events);
  assert.ok(stocked.operations.inventory.capacity > normal.operations.inventory.capacity);
  assert.ok(order(stocked).procurement.handling < order(normal).procurement.handling);
  const pc = stocked.operations.inventory.workplaceTools.find(item => item.groupId === 'office-pc');
  assert.ok(pc.condition < 100);
  assert.equal(pc.usedMinutes, order(stocked).procurement.handling);
  events.push(day, op('order-O001-inspect'), op('order-O001-ship'));
  const ready = projectRun(events);
  assert.ok(order(ready).workMinutes < 320);
  assert.ok(order(ready).shippingPlan.minutes < 30);
  events.push(...Array(27).fill(day));
  const closed = projectRun(events);
  assert.ok(closed.effects.some(event => event.kind === 'workplace-tool-depreciation'));
  assert.ok(closed.closes.every(close => close.reconciliation === 'PASS'));
  assert.deepEqual((await importRun(await exportRun(events))).projection, closed);
});


test('V13-I05: kleineres Regal bleibt bei belegtem Lager ohne Teiländerung gesperrt', () => {
  const ops = createOperations({ solo: true });
  applyOperation(ops, 'buy-workshop-tool-storage-10', 0);
  ops.materialLots.push({ id: 'TEST-LAGER', units: 100, status: 'released' });
  const before = structuredClone(ops);
  assert.throws(() => applyOperation(ops, 'buy-workshop-tool-storage-1', 1), /zu wenig Platz/);
  assert.deepEqual(ops, before);
});
