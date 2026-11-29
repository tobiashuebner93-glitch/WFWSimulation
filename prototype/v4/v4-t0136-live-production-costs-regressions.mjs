import assert from 'node:assert/strict';
import { projectV4LiveBab } from './v4-t0136-live-bab.js';
import { projectV4LiveProductionCosts } from './v4-t0136-live-production-costs.js';

const runId = 'V4|production-costs';
const date = '2027-01-29';
const material = { materialId: 'Stahl', unit: 'kg', quantity: 4 };
const lot = { id: 'FE-AUF-1', type: 'finished_lot', runId, date,
  sku: 'Winkel', sequence: 1, quantity: 2, orderId: 'AUF-1', costCents: null };
const shipment = { id: 'LS-AUF-2', type: 'shipment', runId,
  date: '2027-02-01', sku: lot.sku, quantity: 1, orderId: 'AUF-2' };
const liveOrders = {
  runId, orders: [{ id: lot.orderId, lotId: lot.id, material }], finishedEvents: [lot, shipment],
};
const issue = { ...material, id: 'ME-1', type: 'material_issue', runId, date,
  orderId: lot.orderId, costObjectId: lot.orderId, lotId: lot.id, costCents: 1600 };
const materialValuation = { valuedConsumptions: [issue], pendingConsumptions: [] };
const babInputs = {
  runId, period: '2027-01',
  costSources: [{ sourceRef: 'WK-1', date, amountCents: 2000 }],
  areaUsage: [
    { id: 'support', kind: 'support', areaUnits: 0, sourceRef: 'FL-1', date },
    { id: 'admin', kind: 'admin', areaUnits: 2, sourceRef: 'FL-2', date },
    { id: 'production', kind: 'production', areaUnits: 8, sourceRef: 'FL-3', date },
  ],
  productionUsage: [{ orderId: lot.orderId, lotId: lot.id, minutes: 40, sourceRef: 'ZEIT-1', date }],
};
const projection = projectV4LiveBab(babInputs);
const compute = (throughDate, evidenceThroughDate, bab = projection, valuation = materialValuation) =>
  projectV4LiveProductionCosts({ liveOrders, materialValuation: valuation, throughDate,
    babByPeriod: new Map([['2027-01', { projection: bab, evidenceThroughDate }]]) });

const cutoff = compute('2027-02-01', '2027-02-02');
assert.equal(cutoff.shipments[0].fullCostStatus, 'PENDING');
assert.equal(cutoff.shipments[0].valuationAvailableDate, null);
assert.equal(cutoff.shipments[0].materialCostCents, 800);
const late = compute('2027-02-02', '2027-02-02');
assert.equal(late.lots[0].fullCostCents, 3200);
assert.equal(late.lots[0].remainingFullCostCents, 1600);
assert.deepEqual(late.lots[0].sourceRefs, ['ME-1', 'ZEIT-1', 'WK-1']);
assert.equal(late.shipments[0].fullCostCents, 1600);
assert.equal(late.shipments[0].slices[0].lotId, lot.id);
assert.equal(late.shipments[0].date, '2027-02-01');
assert.equal(late.shipments[0].valuationAvailableDate, '2027-02-02');
assert.equal(late.shipments[0].valuationOnShipment, false);
assert.equal(compute('2027-02-01', date).shipments[0].valuationOnShipment, true);
assert.equal(compute('2027-02-01', date, projectV4LiveBab({ ...babInputs, productionUsage: [] }))
  .lots[0].fullCostStatus, 'PENDING');
assert.equal(compute('2027-02-01', date, projection, { valuedConsumptions: [], pendingConsumptions: [issue] })
  .lots[0].fullCostStatus, 'PENDING');
assert.throws(() => compute('2027-02-01', date, { ...projection, runId: 'V4|foreign' }), /Lauf/);
assert.throws(() => compute('2027-02-01', date, { ...projection,
  allocations: [{ ...projection.allocations[0], orderId: 'AUF-2' }] }), /Los- und Kostenbelege/);
assert.throws(() => compute('2027-02-01', '2027-01-28'), /Los- und Kostenbelege/);
console.log('V4 full production cost: source binding, FIFO, actual availability, pending and date rejection PASS');
