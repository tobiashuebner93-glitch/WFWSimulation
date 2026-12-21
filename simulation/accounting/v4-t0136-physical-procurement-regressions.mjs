import assert from 'node:assert/strict';
import {
  applyV4PhysicalProcurementAction,
  createV4PhysicalProcurement,
  projectV4PhysicalProcurement,
  restoreV4PhysicalProcurement,
} from './v4-t0136-physical-procurement.js';

const runId = 'V4|physical-procurement-regression';
const order = { type: 'order', date: '2027-01-29', supplier: 'Metallhandel', materialId: 'Stahl', unit: 'kg',
  quantity: 10, expectedDate: '2027-02-01' };
const receipt = { type: 'receive', date: '2027-02-01', orderLineId: 'BEST-1' };
const consume = { type: 'consume', date: '2027-02-02', orderId: 'AUF-1', materialId: 'Stahl', unit: 'kg', quantity: 6 };
const material = { materialId: 'Stahl', unit: 'kg', quantity: 6 };
const liveOrders = {
  runId,
  orders: [{ id: 'AUF-1', material, lotId: 'FE-AUF-1', status: 'produced' }],
  finishedEvents: [{ runId, id: 'FE-AUF-1', orderId: 'AUF-1', type: 'finished_lot', date: '2027-02-02' }],
};
const context = { runId, startDate: '2027-01-01', throughDate: '2027-02-02', liveOrders };
const initial = createV4PhysicalProcurement(runId);
assert.deepEqual(restoreV4PhysicalProcurement(initial, { ...context, throughDate: null,
  liveOrders: { runId, orders: [], finishedEvents: [] } }), initial);

const ordered = applyV4PhysicalProcurementAction(initial, order);
assert.deepEqual(initial.actions, []);
assert.deepEqual(projectV4PhysicalProcurement(ordered).stock, [{ materialId: 'Stahl', unit: 'kg', quantity: 0 }]);
assert.throws(() => applyV4PhysicalProcurementAction(ordered, { ...receipt, date: '2027-01-29' }), /fällige/);
assert.throws(() => applyV4PhysicalProcurementAction(ordered, { ...receipt, date: '2027-01-30' }), /Arbeitstage/);
assert.throws(() => applyV4PhysicalProcurementAction(ordered, { ...order, unit: 'Stück' }), /Einheit/);
assert.throws(() => applyV4PhysicalProcurementAction(ordered, consume, liveOrders), /Materialbestand/);
const received = applyV4PhysicalProcurementAction(ordered, receipt);
assert.equal(projectV4PhysicalProcurement(received).purchases[0].receiptId, 'WE-1');
assert.equal(projectV4PhysicalProcurement(received).stock[0].quantity, 10);
assert.throws(() => applyV4PhysicalProcurementAction(received, receipt), /offene/);
assert.throws(() => applyV4PhysicalProcurementAction(received, { ...consume, quantity: 5 }, liveOrders), /Bedarf/);
assert.throws(() => applyV4PhysicalProcurementAction(received, { ...consume, date: '2027-02-03' }, liveOrders), /Fertigungslos/);
assert.throws(() => applyV4PhysicalProcurementAction(received, consume, { ...liveOrders, runId: 'V4|fremd' }), /desselben Laufs/);
const consumed = applyV4PhysicalProcurementAction(received, consume, liveOrders);
const view = projectV4PhysicalProcurement(consumed);
assert.deepEqual(view.stock, [{ materialId: 'Stahl', unit: 'kg', quantity: 4 }]);
assert.equal(view.consumptions[0].lotId, 'FE-AUF-1');
assert.equal(view.consumptions[0].costObjectId, 'AUF-1');
assert.equal(view.receipts[0].runId, runId);
assert.equal(view.receipts[0].orderLineId, 'BEST-1');
assert.throws(() => applyV4PhysicalProcurementAction(consumed, consume, liveOrders), /bereits/);
assert.deepEqual(restoreV4PhysicalProcurement(JSON.parse(JSON.stringify(consumed)), context), consumed);
assert.throws(() => restoreV4PhysicalProcurement(received, context), /fehlt/);
assert.throws(() => restoreV4PhysicalProcurement(consumed, { ...context, throughDate: '2027-02-01' }), /außerhalb/);
const tampered = structuredClone(consumed);
tampered.actions.at(-1).lotId = 'FE-fremd';
assert.throws(() => restoreV4PhysicalProcurement(tampered, context), /Wiedergabe/);
console.log('V4 physical procurement: stock provenance, cross-month receipt, exact production consumption and replay checks PASS');
