import assert from 'node:assert/strict';
import { applyV4LiveOrderAction, createV4LiveOrders } from './v4-t0136-live-orders.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4ProductionBooking } from './v4-t0136-production-booking.js';
import { projectV4QuarantinedReturns } from './v4-o6-quarantined-returns.js';

const runId = 'V4|O6-return';
const material = { materialId: 'Stahl', unit: 'kg', quantity: 4 };
const liveOrders = [
  { type: 'create', date: '2027-01-25', name: 'Winkel', quantity: 2, netCents: 10000, customerId: 'K1', material },
  { type: 'produce', date: '2027-01-26', orderId: 'AUF-1' },
  { type: 'ship', date: '2027-01-27', orderId: 'AUF-1' },
].reduce((state, action) => applyV4LiveOrderAction(state, action), createV4LiveOrders(runId));
const procurement = [
  { type: 'order', date: '2027-01-20', supplier: 'Metallhandel', materialId: 'Stahl', unit: 'kg',
    quantity: 10, expectedDate: '2027-01-21' },
  { type: 'receive', date: '2027-01-21', orderLineId: 'BEST-1' },
  { type: 'consume', date: '2027-01-26', orderId: 'AUF-1', ...material },
].reduce((state, action) => applyV4PhysicalProcurementAction(state, action, liveOrders), createV4PhysicalProcurement(runId));
const date = '2027-01-26';
const { postings, postingTrace } = projectV4ProductionBooking({
  liveOrders, procurement, startDate: '2027-01-01', throughDate: '2027-02-05',
  invoices: [{
    id: 'ER-1', runId, date: '2027-01-22', supplier: 'Metallhandel', receiptId: 'WE-1', orderLineId: 'BEST-1',
    quantity: 10, amountCents: 4000, amountBasis: 'net', valuationStatus: 'documented_inventory_cost',
    inventoryCostCents: 4000, valuationRef: 'RE-1',
  }],
  babRecords: [
    { type: 'cost', fields: { sourceRef: 'WK-1', date, amountCents: 2000 } },
    { type: 'area', fields: { sourceRef: 'FL-1', date, units: { admin: 2, support: 0, production: 8 } } },
    { type: 'usage', fields: { sourceRef: 'ZEIT-1', lotId: 'FE-AUF-1', minutes: 40 } },
  ],
  babRecordedDates: [date, date, date], bookingDates: ['2027-01-29'],
});
const shipmentId = 'LS-AUF-1';
const originalPostingId = `warenausgang:${shipmentId}`;
const shipments = liveOrders.finishedEvents.filter(row => row.type === 'shipment');
const receipt = {
  id: 'RET-1', runId, shipmentId, lotId: 'FE-AUF-1', orderId: 'AUF-1', sku: 'Winkel',
  quantity: 2, date: '2027-02-01', sourceRef: 'WE-RET-1',
};
const baseline = { runId, shipments, postings, postingTrace, returns: [receipt] };
const original = structuredClone(baseline);
const expected = [{
  id: receipt.id, shipmentId, lotId: receipt.lotId, sourceRef: receipt.sourceRef,
  date: receipt.date, period: '2027-02', quarantinedQuantity: 2, saleableQuantityDelta: 0,
  status: 'PASS', pendingReason: null, originalCostCents: 3200, originalPostingId,
}];
const project = override => projectV4QuarantinedReturns({ ...baseline, ...override });
assert.deepEqual(project(), expected);
assert.deepEqual(project({ returns: [receipt, { ...receipt }] }), expected);
assert.equal(postings.find(row => row.sourceEventId === originalPostingId).date, '2027-01-29');
for (const [override, reason] of [
  [{ returns: [{ ...receipt, quantity: 1 }] }, 'partial_fifo_slice'],
  [{ returns: [{ ...receipt, date: '2027-01-28' }] }, 'original_cost_evidence_missing'],
  [{ postingTrace: new Map() }, 'original_cost_evidence_missing'],
  [{ postings: [...postings, {
    runId, sourceRef: shipmentId, sourceEventId: 'correction-1', correctionOf: originalPostingId, date: '2027-02-01',
  }] }, 'original_cost_corrected'],
]) {
  const [result] = project(override);
  assert.equal(result.status, 'PENDING');
  assert.equal(result.pendingReason, reason);
  assert.equal(result.originalCostCents, null);
  assert.equal(result.saleableQuantityDelta, 0);
}
for (const [override, error] of [
  [{ returns: [receipt, { ...receipt, id: 'RET-2', sourceRef: 'WE-RET-2' }] }, /bereits/],
  [{ returns: [receipt, { ...receipt, quantity: 1 }] }, /widerspricht/],
  [{ returns: [{ ...receipt, sku: 'Fremdartikel' }] }, /Warenausgangs/],
  [{ returns: [{ ...receipt, lotId: 'FE-AUF-X' }] }, /FIFO-Anteil/],
  [{ returns: [{ ...receipt, orderId: 'AUF-2' }] }, /Warenausgangs/],
  [{ returns: [{ ...receipt, date: '2027-01-26' }] }, /Warenausgangs/],
  [{ returns: [{ ...receipt, runId: 'V4|other' }] }, /desselben Laufs/],
  [{ returns: [{ ...receipt, quantity: 3 }] }, /Warenausgangs/],
  [{ postings: [...postings, postings.find(row => row.sourceEventId === originalPostingId)] }, /eindeutig/],
]) {
  assert.throws(() => project(override), error);
  assert.deepEqual(project(), expected);
}
const alteredTrace = structuredClone(postingTrace);
alteredTrace.get(originalPostingId).after[0].sourceShares[0].cents += 1;
assert.throws(() => project({ postingTrace: alteredTrace }), /Centwert/);
assert.deepEqual(baseline, original);
console.log('V4 O6 returns: posted FIFO value, later-period quarantine, PENDING and rejection vectors PASS');

// Two lots leave an actual rounded zero-cent FIFO remainder in the second shipment.
const centsMaterials = [
  { materialId: 'Zink', unit: 'kg', quantity: 1 },
  { materialId: 'Kupfer', unit: 'kg', quantity: 1 },
];
const centsOrders = [
  ...centsMaterials.map((material, index) => ({
    type: 'create', date: '2027-01-25', name: 'Rundungswinkel', quantity: index === 0 ? 2 : 1,
    netCents: 10000, customerId: 'K1', material,
  })),
  { type: 'produce', date: '2027-01-26', orderId: 'AUF-1' },
  { type: 'produce', date: '2027-01-27', orderId: 'AUF-2' },
  { type: 'ship', date: '2027-01-28', orderId: 'AUF-2' },
  { type: 'ship', date: '2027-01-29', orderId: 'AUF-1' },
].reduce((state, action) => applyV4LiveOrderAction(state, action), createV4LiveOrders(runId));
const centsProcurement = [
  ...centsMaterials.map(material => ({
    ...material, type: 'order', date: '2027-01-20', supplier: 'Metallhandel', expectedDate: '2027-01-21',
  })),
  ...centsMaterials.map((_, index) => ({ type: 'receive', date: '2027-01-21', orderLineId: `BEST-${index + 1}` })),
  ...centsMaterials.map((material, index) => ({
    ...material, type: 'consume', date: index === 0 ? '2027-01-26' : '2027-01-27', orderId: `AUF-${index + 1}`,
  })),
].reduce((state, action) => applyV4PhysicalProcurementAction(state, action, centsOrders), createV4PhysicalProcurement(runId));
const centsCostRecords = [
  { type: 'cost', fields: { sourceRef: 'WK-0', date: '2027-01-26', amountCents: 0 } },
  { type: 'area', fields: { sourceRef: 'FL-1', date: '2027-01-26', units: { admin: 0, support: 0, production: 1 } } },
  { type: 'usage', fields: { sourceRef: 'ZEIT-1', lotId: 'FE-AUF-1', minutes: 40 } },
  { type: 'usage', fields: { sourceRef: 'ZEIT-2', lotId: 'FE-AUF-2', minutes: 40 } },
];
const centsBookingInput = {
  liveOrders: centsOrders, procurement: centsProcurement, startDate: '2027-01-01', throughDate: '2027-02-05',
  invoices: centsMaterials.map((_, index) => ({
    id: `ER-${index + 1}`, runId, date: '2027-01-22', supplier: 'Metallhandel',
    receiptId: `WE-${index + 1}`, orderLineId: `BEST-${index + 1}`,
    quantity: 1, amountCents: index + 1, amountBasis: 'net', valuationStatus: 'documented_inventory_cost',
    inventoryCostCents: index + 1, valuationRef: `RE-${index + 1}`,
  })),
  babRecords: centsCostRecords, babRecordedDates: ['2027-01-26', '2027-01-26', '2027-01-26', '2027-01-27'],
  bookingDates: ['2027-01-29'],
};
const centsBooking = projectV4ProductionBooking(centsBookingInput);
const centsShipmentId = 'LS-AUF-1';
const centsOriginalId = `warenausgang:${centsShipmentId}`;
assert.equal(centsBooking.postings.find(row => row.sourceEventId === 'warenausgang:LS-AUF-2').lines[0].debitCents, 1);
assert.equal(centsBooking.postings.find(row => row.sourceEventId === centsOriginalId).lines[0].debitCents, 2);
assert.deepEqual(centsBooking.postingTrace.get(centsOriginalId).after.map(slice => [
  slice.lotId, slice.quantity, slice.sourceShares.reduce((sum, share) => sum + share.cents, 0),
]), [['FE-AUF-1', 1, 0], ['FE-AUF-2', 1, 2]]);
const centsReturns = centsMaterials.map((_, index) => ({
  ...receipt, id: `RET-CENT-${index + 1}`, sku: 'Rundungswinkel', shipmentId: centsShipmentId, quantity: 1,
  lotId: `FE-AUF-${index + 1}`, sourceRef: `WE-RET-CENT-${index + 1}`,
}));
const centsReturnInput = {
  runId, shipments: centsOrders.finishedEvents.filter(row => row.type === 'shipment'),
  postings: centsBooking.postings, postingTrace: centsBooking.postingTrace, returns: centsReturns,
};
const centsResult = projectV4QuarantinedReturns(centsReturnInput);
assert.deepEqual(centsResult.map(row => [row.period, row.status, row.originalCostCents, row.quarantinedQuantity, row.saleableQuantityDelta]), [
  ['2027-02', 'PASS', 0, 1, 0],
  ['2027-02', 'PASS', 2, 1, 0],
]);
assert.deepEqual(projectV4QuarantinedReturns({
  ...centsReturnInput, returns: [centsReturns[0], ...centsReturns],
}), centsResult);
const [withoutTrace] = projectV4QuarantinedReturns({
  ...centsReturnInput, postingTrace: new Map(), returns: centsReturns.slice(0, 1),
});
assert.equal(withoutTrace.status, 'PENDING');
assert.equal(withoutTrace.originalCostCents, null);
assert.throws(() => projectV4QuarantinedReturns({
  ...centsReturnInput, returns: [{ ...centsReturns[0], quantity: 2 }],
}), /FIFO-Anteil/);

const laterBooking = projectV4ProductionBooking({
  ...centsBookingInput,
  babRecords: [...centsCostRecords, { type: 'cost', fields: {
    sourceRef: 'WK-LATE', date: '2027-01-26', amountCents: 5,
  } }],
  babRecordedDates: [...centsBookingInput.babRecordedDates, '2027-02-03'],
  bookingDates: ['2027-01-29', '2027-02-03'],
});
assert.ok(laterBooking.postings.some(row => row.correctionOf === centsOriginalId && row.date === '2027-02-03'));
const withLaterBooking = {
  ...centsReturnInput, postings: laterBooking.postings, postingTrace: laterBooking.postingTrace,
};
assert.deepEqual(projectV4QuarantinedReturns(withLaterBooking), centsResult);
assert.deepEqual(projectV4QuarantinedReturns({
  ...withLaterBooking, returns: centsReturns.map(row => ({ ...row, date: '2027-02-03' })),
}).map(row => [row.status, row.pendingReason, row.originalCostCents]), [
  ['PENDING', 'original_cost_corrected', null],
  ['PENDING', 'original_cost_corrected', null],
]);
console.log('V4 O6 two-lot return: rounded zero, distinct evidence gaps, chronological correction and quarantine PASS');
