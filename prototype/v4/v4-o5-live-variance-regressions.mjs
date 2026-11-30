import assert from 'node:assert/strict';
import { runYear, scenarios } from './v4-o1-annual-macro-smoke.mjs';
import { projectV4LiveVariance } from './v4-o5-live-variance.js';

const { state, monthCloses } = await runYear(scenarios[0], 'o5-variance-v1');
const { runId } = state.identity;
const planFor = (period, cogsCents, overheadCents) => ({
  runId, period, recordedOn: `${period}-01`, sourceRef: `fixture:plan:${period}`, cogsCents, overheadCents,
});
const plans = [planFor('2027-01', 3000, 500), planFor('2027-02', 0, 0), planFor('2028-01', 2800, 400)];
const inputs = { runId, plans, monthCloses };
const snapshot = structuredClone(inputs);
const rows = projectV4LiveVariance(inputs);
assert.deepEqual(rows.map(row => row.period), [...monthCloses.map(row => row.period), '2028-01']);
const [january, february, march] = rows;
const amounts = row => row.metrics.map(({ plannedCents, actualCents, deltaCents }) => [plannedCents, actualCents, deltaCents]);
assert.equal(january.status, 'PASS');
assert.equal(january.planRef, 'fixture:plan:2027-01');
assert.deepEqual(amounts(january), [[3000, 3200, 200], [500, 400, -100]]);
assert.deepEqual(january.metrics.map(metric => metric.evidence.map(row => [row.eventId, row.amountCents])), [
  [['warenausgang:LS-AUF-1', 3200]],
  [['werkstattkosten:WK-1', 2000], ['umlage:FE-AUF-1', -1600]],
]);
assert.equal(february.status, 'PASS');
assert.deepEqual(amounts(february), [[0, 0, 0], [0, 0, 0]]);
assert.equal(monthCloses[1].reconciled.closing['Herstellkosten des Umsatzes'], 3200);
assert.equal(march.status, 'PENDING');
assert.equal(march.pendingReason, 'plan_missing');
assert.deepEqual(amounts(march), [[null, 0, null], [null, 0, null]]);
assert.equal(rows.at(-1).pendingReason, 'close_missing');
assert.deepEqual(amounts(rows.at(-1)), [[2800, null, null], [400, null, null]]);

const closed = (close, rest = {}) => projectV4LiveVariance({ ...inputs, monthCloses: [close], ...rest })[0];
const notReconciled = closed({ ...monthCloses[0], coveredStatus: 'PENDING' });
assert.equal(notReconciled.status, 'PENDING');
assert.deepEqual(amounts(notReconciled), [[3000, null, null], [500, null, null]]);
assert.equal(closed({ ...monthCloses[0], coveredStatus: 'NONPASS' }).status, 'NONPASS');
assert.throws(() => closed({ ...monthCloses[0], monthPostings: [] }), /Monatsbewegung/);
assert.throws(() => projectV4LiveVariance({ ...inputs, plans: [{ ...plans[0], recordedOn: '2027-01-02' }] }), /Monatsbeginn/);
assert.throws(() => closed({ ...monthCloses[0], runId: 'V4|other' }), /desselben Laufs/);
assert.throws(() => projectV4LiveVariance({ ...inputs, plans: [plans[0], plans[0]] }), /eindeutigen/);
assert.deepEqual(inputs, snapshot);
console.log('V4 O5 live variance: actual monthly journal movements, cited plan, opening carry and pending cases PASS');
