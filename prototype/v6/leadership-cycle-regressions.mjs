import assert from 'node:assert/strict';
import { leadershipScenario, projectLeadershipCycle } from './leadership-cycle.mjs';

const { periods, choices, followUps, kpis } = leadershipScenario;
const plan = (period, choiceId) => ({ type: 'plan', period, choiceId });
const close = period => ({ type: 'close', period });
const review = (period, followUpId) => ({ type: 'review', period, followUpId });
const eventsFor = (choiceId, followUpId = choiceId) =>
  periods.flatMap(period => [plan(period, choiceId), close(period), review(period, followUpId)]);

assert.deepEqual(periods, ['2027-01', '2027-02', '2027-03']);
assert.equal(Object.keys(kpis).length, 4);
for (const kpi of Object.values(kpis)) {
  for (const field of ['title', 'formula', 'unit', 'source']) assert.ok(kpi[field]);
}
const [january, february, march] = periods;
const initial = projectLeadershipCycle([]);
assert.deepEqual(initial, { currentPeriod: january, cycles: [], complete: false, stage: 'plan' });
const deliveryLog = eventsFor('delivery');
const inputCopy = structuredClone(deliveryLog);

const planned = projectLeadershipCycle(deliveryLog.slice(0, 1));
assert.equal(planned.stage, 'close');
assert.equal(planned.cycles[0].owner, choices.delivery.owner);
assert.equal(planned.cycles[0].target, choices.delivery.target);
assert.equal(planned.cycles[0].measure, choices.delivery.measure);
assert.equal(planned.cycles[0].actual, null);
assert.equal(planned.cycles[0].planRef, 'PLAN-2027-01');

const delivery = projectLeadershipCycle(deliveryLog);
assert.deepEqual(delivery, projectLeadershipCycle(deliveryLog));
assert.deepEqual(deliveryLog, inputCopy);
assert.equal(delivery.complete, true);
assert.equal(delivery.currentPeriod, null);
assert.equal(delivery.stage, 'complete');
assert.deepEqual(delivery.cycles.map(cycle => cycle.period), periods);
assert.deepEqual(delivery.cycles.map(cycle => cycle.actual), [
  { utilizationPct: 90, onTimePct: 95, reworkPct: 20, measureCostCents: 9000 },
  { utilizationPct: 93.75, onTimePct: 100, reworkPct: 25, measureCostCents: 11000 },
  { utilizationPct: 88.75, onTimePct: 100, reworkPct: 20, measureCostCents: 11000 },
]);

const quality = projectLeadershipCycle(eventsFor('quality'));
assert.deepEqual(quality.cycles.map(cycle => cycle.actual), [
  { utilizationPct: 92.5, onTimePct: 85, reworkPct: 5, measureCostCents: 14000 },
  { utilizationPct: 96.25, onTimePct: 80, reworkPct: 5, measureCostCents: 17000 },
  { utilizationPct: 91.25, onTimePct: 85, reworkPct: 0, measureCostCents: 17000 },
]);
assert.deepEqual(quality.cycles.map(cycle => cycle.variances.onTimePct), [-5, -10, -5]);
const response = projectLeadershipCycle([plan(january, 'quality'), close(january), review(january, 'delivery'),
  plan(february, 'quality'), close(february)]);
assert.equal(response.cycles[0].followUp.basedOn, 'IST-2027-01');
assert.equal(response.cycles[0].followUp.variance, -5);
assert.equal(response.cycles[0].followUp.effectivePeriod, february);
assert.equal(response.cycles[0].followUp.owner, followUps.delivery.owner);
assert.equal(response.cycles[1].actual.onTimePct, 90);
assert.equal(response.cycles[1].actual.measureCostCents, 16000);
assert.equal(response.cycles[1].evidence.inputs.onTimeOrders, 18);
assert.deepEqual(response.cycles[1].evidence.sources.onTimePct, ['FAE-2027-02', 'LIEF-2027-02']);
assert.equal(delivery.cycles.at(-1).followUp.effectivePeriod, null);

for (const badEvents of [
  [plan(february, 'delivery')], [close(january)], [plan(january, 'unknown')],
  [plan(january, 'delivery'), plan(january, 'delivery')],
  [plan(january, 'delivery'), review(january, 'quality')],
  [plan(january, 'delivery'), close(january), review(january, 'unknown')],
  [...deliveryLog, close(march)],
]) assert.throws(() => projectLeadershipCycle(badEvents), /Monat|Maßnahme|Folgeentscheidung/);

console.log('V6 M1/M4: drei Zyklen, zwei Wahlpfade, vier KPIs, Abweichung, wirksame Gegenmaßnahme und Negativfälle PASS');
