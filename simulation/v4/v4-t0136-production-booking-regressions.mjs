import assert from 'node:assert/strict';
import { applyV4LiveOrderAction, createV4LiveOrders } from './v4-t0136-live-orders.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4ProductionBooking } from './v4-t0136-production-booking.js';

const runId = 'V4|production-booking';
let liveOrders = createV4LiveOrders(runId);
let procurement = createV4PhysicalProcurement(runId);
const act = action => { procurement = applyV4PhysicalProcurementAction(procurement, action, liveOrders); };
const order = action => { liveOrders = applyV4LiveOrderAction(liveOrders, action); };
const materials = { materialId: 'Stahl', unit: 'kg', quantity: 4 };
act({ type: 'order', date: '2027-01-20', supplier: 'Metallhandel', materialId: 'Stahl',
  unit: 'kg', quantity: 10, expectedDate: '2027-01-21' });
act({ type: 'receive', date: '2027-01-21', orderLineId: 'BEST-1' });
const invoices = [{
  id: 'ER-1', runId, date: '2027-01-22', supplier: 'Metallhandel', receiptId: 'WE-1', orderLineId: 'BEST-1',
  quantity: 10, amountCents: 4000, amountBasis: 'net', valuationStatus: 'documented_inventory_cost',
  inventoryCostCents: 4000, valuationRef: 'RE-1',
}];
function produce(index, createDate, productionDate, shipmentDate) {
  const orderId = `AUF-${index}`;
  order({ type: 'create', date: createDate, name: `Werkstück ${index}`, quantity: 2, netCents: 10000,
    customerId: 'K1', material: materials });
  order({ type: 'produce', date: productionDate, orderId });
  act({ type: 'consume', date: productionDate, orderId, ...materials });
  order({ type: 'ship', date: shipmentDate, orderId });
}
produce(1, '2027-01-25', '2027-01-26', '2027-01-27');
const januaryOrders = liveOrders;
const januaryProcurement = procurement;
produce(2, '2027-02-05', '2027-02-08', '2027-02-09');

function records(index, date) {
  return [
    { type: 'cost', fields: { sourceRef: `K-${index}`, date, amountCents: 2000 } },
    { type: 'area', fields: { sourceRef: `F-${index}`, date, units: { admin: 2, support: 0, production: 8 } } },
    { type: 'usage', fields: { sourceRef: `Z-${index}`, lotId: `FE-AUF-${index}`, minutes: 40 } },
  ];
}
const babRecords = [...records(1, '2027-01-26'), ...records(2, '2027-02-08')];
const babRecordedDates = ['2027-02-01', '2027-02-01', '2027-02-01', '2027-02-10', '2027-02-10', '2027-02-10'];
const project = (bookingDates, extra = {}, options) => projectV4ProductionBooking({
  liveOrders, procurement, invoices, babRecords, babRecordedDates, bookingDates,
  startDate: '2027-01-01', throughDate: '2027-02-12', ...extra,
}, options);

const first = project(['2027-02-02']);
assert.deepEqual(first.postings.map(entry => [entry.sourceEventId, entry.date, entry.lines[0].debitCents]), [
  ['umlage:FE-AUF-1', '2027-02-02', 1600],
  ['fertigstellung:FE-AUF-1', '2027-02-02', 3200],
  ['warenausgang:LS-AUF-1', '2027-02-02', 3200],
]);
const second = project(['2027-02-02', '2027-02-11']);
assert.deepEqual(second.postings.slice(0, 3), first.postings);
assert.equal(second.postings.filter(row => row.sourceEventId === 'warenausgang:LS-AUF-1').length, 1);
assert.equal(second.postings.at(-1).date, '2027-02-11');
assert.throws(() => project(['2027-01-29']), /keine neuen/);
assert.throws(() => project(['2027-02-02', '2027-02-02']), /Arbeitstage/);
assert.throws(() => project(['2027-02-02', '2027-02-03']), /keine neuen/);
assert.throws(() => project(['2027-02-06']), /Arbeitstage/);

const late = { babRecords: [...babRecords,
  { type: 'cost', fields: { sourceRef: 'K-alt', date: '2027-01-26', amountCents: 500 } }],
babRecordedDates: [...babRecordedDates, '2027-02-10'] };
assert.deepEqual(project(['2027-02-02'], late), first);
const pendingNext = project(['2027-02-02'], {}, { verifyLatest: true });
assert.deepEqual(pendingNext.postings, first.postings);
assert.equal(pendingNext.unappliedPostings.length, 3);
const pendingCorrection = project(['2027-02-02'], late, { verifyLatest: true });
assert.deepEqual(pendingCorrection.postings, first.postings);
assert.equal(pendingCorrection.unappliedPostings.filter(row => row.correctionOf).length, 3);
const corrected = project(['2027-02-02', '2027-02-11'], late);
assert.deepEqual(corrected.postings.slice(0, 3), first.postings);
const corrections = corrected.postings.filter(row => row.correctionOf);
assert.deepEqual(corrections.map(row => [row.sourceEventId, row.correctionOf, row.sourceRef,
  row.lines[0].debitCents, row.lines[1].creditCents]), first.postings.map(row => [
  `korrektur:2027-02-11:${row.sourceEventId}`, row.sourceEventId, row.sourceRef, 400, 400,
]));
assert.equal(corrected.postings.filter(row => row.sourceEventId.endsWith('LS-AUF-2')).length, 1);
assert.ok(corrected.postings.every(row => row.lines.every(line => line.account !== 'Bank')));
assert.throws(() => project(['2027-02-02', '2027-02-11', '2027-02-12'], late), /keine neuen/);
const later = { babRecords: [...late.babRecords,
  { type: 'cost', fields: { sourceRef: 'K-neu', date: '2027-01-26', amountCents: 100 } }],
babRecordedDates: [...late.babRecordedDates, '2027-02-12'] };
const twoCorrections = project(['2027-02-02', '2027-02-11', '2027-02-12'], later);
assert.deepEqual(twoCorrections.postings.slice(0, corrected.postings.length), corrected.postings);
assert.deepEqual(twoCorrections.postings.slice(-3).map(row => [row.date, row.lines[0].debitCents, row.lines[1].creditCents]),
  Array.from({ length: 3 }, () => ['2027-02-12', 80, 80]));
assert.deepEqual(project(['2027-02-02', '2027-02-11', '2027-02-12'], structuredClone(later)), twoCorrections);

liveOrders = januaryOrders;
procurement = januaryProcurement;
produce(2, '2027-01-28', '2027-01-29', '2027-02-01');
const redistributing = { babRecords: [...records(1, '2027-01-26'),
  { type: 'usage', fields: { sourceRef: 'Z-neu', lotId: 'FE-AUF-2', minutes: 40 } }],
babRecordedDates: ['2027-01-26', '2027-01-26', '2027-01-26', '2027-02-02'] };
const january = project(['2027-01-28'], redistributing);
assert.throws(() => project(['2027-01-28', '2027-02-01'], redistributing), /keine neuen/);
const redistribution = project(['2027-01-28', '2027-02-02'], redistributing);
assert.deepEqual(redistribution.postings.slice(0, 3), january.postings);
assert.deepEqual(redistribution.postings.filter(row => row.correctionOf).map(row =>
  [row.lines[0].creditCents, row.lines[1].debitCents]), [[800, 800], [800, 800], [800, 800]]);
console.log('V4 production booking: fixed dates, chronological append, late evidence and duplicate protection PASS');
