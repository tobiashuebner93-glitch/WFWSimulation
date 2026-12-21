import assert from 'node:assert/strict';
import { projectV4LiveBab } from './v4-t0136-live-bab.js';

const period = '2027-02';
const date = '2027-02-05';
const base = {
  runId: 'V4|bab',
  period,
  costSources: [
    { sourceRef: 'rent', date, amountCents: 1001 },
    { sourceRef: 'energy', date, amountCents: 1 },
  ],
  areaUsage: [
    { id: 'F', kind: 'production', areaUnits: 1, sourceRef: 'area:F', date },
    { id: 'V', kind: 'admin', areaUnits: 1, sourceRef: 'area:V', date },
    { id: 'H', kind: 'support', areaUnits: 1, sourceRef: 'area:H', date },
  ],
  productionUsage: [
    { orderId: 'AUF-2', lotId: 'LOT-2', minutes: 10, sourceRef: 'time:2', date },
    { orderId: 'AUF-1', lotId: 'LOT-1', minutes: 10, sourceRef: 'time:1', date },
  ],
};

const noSupport = projectV4LiveBab(base);
assert.equal(noSupport.status, 'PENDING');
assert.deepEqual(noSupport.pendingReasons, ['support_usage_missing']);
assert.equal(noSupport.costCenters.find(row => row.id === 'H').cents, 334);
assert.deepEqual(noSupport.allocations.map(row => row.cents), [168, 167]);

const supportUsage = [
  { supportId: 'H', targetId: 'F', usageUnits: 1, sourceRef: 'use:F', date },
  { supportId: 'H', targetId: 'V', usageUnits: 1, sourceRef: 'use:V', date },
];
const complete = projectV4LiveBab({ ...base, supportUsage });
assert.equal(complete.status, 'PASS');
assert.equal(complete.sourceCents, 1002);
assert.deepEqual(complete.costCenters.map(row => [row.id, row.primaryCents, row.cents]),
  [['F', 335, 502], ['H', 334, 0], ['V', 333, 500]]);
assert.equal(complete.nonProductionCents, 500);
assert.deepEqual(complete.allocations.map(row => [row.lotId, row.cents]), [['LOT-1', 252], ['LOT-2', 250]]);
assert.equal(complete.supportTransfers.reduce((cents, row) => cents + row.cents, 0), 334);
assert.equal(complete.costCenters.every(row => row.costSources.reduce((total, line) => total + line.cents, 0) === row.cents), true);
assert.equal(complete.allocations.every(row => row.costSources.reduce((total, line) => total + line.cents, 0) === row.cents), true);
assert.deepEqual(projectV4LiveBab({
  ...base,
  costSources: [...base.costSources].reverse(), areaUsage: [...base.areaUsage].reverse(),
  productionUsage: [...base.productionUsage].reverse(), supportUsage: [...supportUsage].reverse(),
}), complete);

assert.equal(projectV4LiveBab({ ...base, costSources: [] }).sourceCents, null);
assert.deepEqual(projectV4LiveBab({ ...base, productionUsage: [], supportUsage }).pendingReasons, ['production_minutes_missing']);
assert.throws(() => projectV4LiveBab({ ...base, costSources: [base.costSources[0], base.costSources[0]] }), /eindeutige/);
assert.throws(() => projectV4LiveBab({ ...base, productionUsage: [{ ...base.productionUsage[0], date: '2027-03-01' }] }), /Monatsperiode/);
assert.throws(() => projectV4LiveBab({ ...base, supportUsage: [{ ...supportUsage[0], targetId: 'H' }] }), /Monatsperiode/);
assert.throws(() => projectV4LiveBab({ ...base, costSources: [{ ...base.costSources[0], amountCents: Number.MAX_SAFE_INTEGER }, base.costSources[1]] }), /Centbereich/);
console.log('V4 BAB: period and source binding, documented support transfers, largest remainder and pending inputs PASS');
