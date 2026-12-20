import assert from 'node:assert/strict';
import { applyV4LiveOrderAction, createV4LiveOrders } from './v4-t0136-live-orders.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4MaterialValuation } from './v4-t0136-material-valuation.js';
import { projectV4LiveFinishedValuation } from './v4-t0136-live-finished-valuation.js';

const runId = 'V4|finished-material';
const startDate = '2027-01-01';
const throughDate = '2027-02-03';
let liveOrders = createV4LiveOrders(runId);
let procurement = createV4PhysicalProcurement(runId);
const buy = action => { procurement = applyV4PhysicalProcurementAction(procurement, action, liveOrders); };
const manage = action => { liveOrders = applyV4LiveOrderAction(liveOrders, action); };
const material = { materialId: 'Stahl', unit: 'kg', quantity: 3 };
buy({ type: 'order', date: '2027-01-22', supplier: 'Metallhandel', ...material, expectedDate: '2027-01-25' });
buy({ type: 'receive', date: '2027-01-25', orderLineId: 'BEST-1' });
const invoice = { id: 'ER-WE-1', runId, date: '2027-01-26', supplier: 'Metallhandel',
  receiptId: 'WE-1', orderLineId: 'BEST-1', quantity: 3, amountCents: 1000, amountBasis: 'net',
  valuationStatus: 'documented_inventory_cost', inventoryCostCents: 1000, valuationRef: 'L1' };

for (const [index, [created, produced, materialQuantity]] of [
  ['2027-01-27', '2027-01-28', 1], ['2027-01-29', '2027-02-01', 2],
].entries()) {
  const orderId = `AUF-${index + 1}`;
  manage({ type: 'create', date: created, customerId: 'K1', name: 'Halter',
    quantity: 2, netCents: 5000, material: { ...material, quantity: materialQuantity } });
  manage({ type: 'produce', date: produced, orderId });
  buy({ type: 'consume', date: produced, orderId, ...material, quantity: materialQuantity });
}
// Both orders use the same product, so the later order physically ships the earlier lot.
manage({ type: 'ship', date: '2027-02-02', orderId: 'AUF-2' });
manage({ type: 'ship', date: '2027-02-03', orderId: 'AUF-1' });
const valuationAt = invoices => projectV4MaterialValuation({ procurement, liveOrders, runId, startDate, throughDate, invoices });
const materialValuation = valuationAt([invoice]);
const result = projectV4LiveFinishedValuation({ liveOrders, materialValuation, throughDate });
assert.deepEqual(result.lots.map(lot => [lot.materialCostCents, lot.remainingMaterialCostCents, lot.fullCostStatus]),
  [[333, 0, 'PENDING'], [667, 0, 'PENDING']]);
assert.deepEqual(result.shipments.map(shipment => [shipment.orderId, shipment.materialCostCents, shipment.slices[0].lotId]),
  [['AUF-2', 333, 'FE-AUF-1'], ['AUF-1', 667, 'FE-AUF-2']]);
assert.deepEqual(result.pendingShipmentIds, ['LS-AUF-2', 'LS-AUF-1']);
assert.ok(result.shipments.every(shipment => shipment.fullCostStatus === 'PENDING' && !Object.hasOwn(shipment, 'costCents')));
assert.deepEqual(projectV4LiveFinishedValuation({ liveOrders, materialValuation, throughDate }), result);

const january = projectV4LiveFinishedValuation({ liveOrders, materialValuation, throughDate: '2027-01-31' });
assert.equal(january.lots.length, 1);
assert.equal(january.lots[0].remainingMaterialCostCents, 333);
assert.equal(january.shipments.length, 0);

const late = projectV4LiveFinishedValuation({ liveOrders,
  materialValuation: valuationAt([{ ...invoice, date: '2027-01-29' }]), throughDate });
assert.ok(late.shipments.every(shipment => shipment.materialCostCents === null));
assert.throws(() => projectV4LiveFinishedValuation({ liveOrders, throughDate, materialValuation: {
  ...materialValuation, valuedConsumptions: [{ ...materialValuation.valuedConsumptions[0], lotId: 'FE-AUF-2' }],
} }), /nicht eindeutig/);
console.log('V4 finished material: E3 handoff, FIFO cross-order shipment, cut-off and pending cost PASS');
