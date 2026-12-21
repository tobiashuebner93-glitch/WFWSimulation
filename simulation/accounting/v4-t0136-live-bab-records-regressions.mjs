import assert from 'node:assert/strict';
import { projectV4LiveBabRecords } from './v4-t0136-live-bab-records.js';

const runId = 'V4|bab-evidence';
const liveOrders = {
  runId,
  orders: [{ id: 'A', lotId: 'L-A' }, { id: 'B', lotId: 'L-B' }],
  finishedEvents: [
    { type: 'finished_lot', id: 'L-A', orderId: 'A', runId, date: '2027-01-15' },
    { type: 'finished_lot', id: 'L-B', orderId: 'B', runId, date: '2027-01-16' },
  ],
};
const record = (type, fields) => ({ type, fields });
const records = [
  record('cost', { sourceRef: 'B-1', date: '2027-01-02', amountCents: 1002 }),
  record('area', { sourceRef: 'F-1', date: '2027-01-14', units: { support: 1, admin: 1, production: 1 } }),
  record('support', { sourceRef: 'S-1', date: '2027-01-18', units: { admin: 1, production: 1 } }),
  record('usage', { sourceRef: 'Z-A', lotId: 'L-A', minutes: 5 }),
  record('usage', { sourceRef: 'Z-B', lotId: 'L-B', minutes: 5 }),
  record('cost', { sourceRef: 'B-2', date: '2027-02-02', amountCents: 9000 }),
];
const project = (input, overrides = {}) => projectV4LiveBabRecords({
  liveOrders, startDate: '2027-01-01', throughDate: '2027-02-02',
  period: '2027-01', records: input, ...overrides,
});

const january = project(records);
assert.equal(january.status, 'PASS');
assert.equal(january.sourceCents, 1002);
assert.deepEqual(january.allocations.map(({ orderId, lotId, date, cents }) => ({ orderId, lotId, date, cents })), [
  { orderId: 'A', lotId: 'L-A', date: '2027-01-15', cents: 251 },
  { orderId: 'B', lotId: 'L-B', date: '2027-01-16', cents: 250 },
]);
assert.equal(january.nonProductionCents, 501);
assert.deepEqual(project([...records].reverse()), january);
assert.equal(project(records, { period: '2027-02' }).sourceCents, 9000);
assert.equal(project(records.filter((_, index) => index !== 4)).status, 'PENDING');
assert.throws(() => project([...records, record('usage', { sourceRef: 'Z-fremd', lotId: 'fremd', minutes: 2 })]), /Fertigungslos/);
assert.throws(() => project([...records, record('usage', { sourceRef: 'Z-doppelt', lotId: 'L-A', minutes: 2 })]), /eindeutige Belege/);
assert.throws(() => project([...records, record('cost', { sourceRef: 'F-1', date: '2027-02-02', amountCents: 50 })]), /eindeutigen Belegverweis/);
assert.throws(() => project([...records, record('cost', { sourceRef: 'F-2', date: '2027-02-03', amountCents: 10 })]), /außerhalb/);
assert.throws(() => project([{ ...records[0], unexpected: true }]), /gültige Felder/);
assert.throws(() => project(records, { liveOrders: {
  ...liveOrders,
  finishedEvents: liveOrders.finishedEvents.map(lot => ({ ...lot, runId: 'V4|foreign' })),
} }), /desselben Laufs/);
console.log('V4 BAB records: run/lot-bound workshop evidence, historical month, gaps and malformed input PASS');
