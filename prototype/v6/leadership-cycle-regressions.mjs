import assert from 'node:assert/strict';
import { leadershipQualityScenario, leadershipScenario, projectLeadershipCycle } from './leadership-cycle.mjs';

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

const configuration = { type: 'configure', horizon: 6 };
const extendedReview = (period, followUpId, hypothesisId) => ({ ...review(period, followUpId), hypothesisId });
const qualityPeriods = leadershipQualityScenario.periods;
const sixMonths = (choiceId, followUpId) => [
  configuration,
  ...qualityPeriods.flatMap((period, index) => [
    plan(period, choiceId), close(period),
    extendedReview(period, index === 1 ? 'control' : followUpId, index % 2 === 0 ? 'deadline' : 'defects'),
  ]),
];
const extendedDeliveryLog = sixMonths('delivery', 'quality');
const extendedQualityLog = sixMonths('quality', 'delivery');
const extendedDelivery = projectLeadershipCycle(extendedDeliveryLog);
const extendedQuality = projectLeadershipCycle(extendedQualityLog);
assert.deepEqual(extendedDelivery, projectLeadershipCycle(extendedDeliveryLog));
assert.deepEqual(extendedQuality, projectLeadershipCycle(extendedQualityLog));
for (const result of [extendedDelivery, extendedQuality]) {
  assert.equal(result.horizon, 6);
  assert.equal(result.complete, true);
  assert.deepEqual(result.cycles.map(month => month.period), ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
  for (const month of result.cycles) {
    for (const field of ['target', 'measure', 'owner', 'actual', 'followUp', 'tradeoff', 'hypothesis']) assert.ok(month[field]);
    assert.equal(month.followUp.hypothesisRef, month.hypothesis.ref);
    assert.equal(month.followUp.tradeoffRef, month.tradeoff.ref);
    assert.equal(month.hypothesis.source, month.evidence.id);
    assert.equal(month.tradeoff.source, month.evidence.id);
  }
  assert.equal(result.cycles[0].hypothesis.support, true);
  assert.equal(result.cycles[1].hypothesis.support, true);
  assert.equal(result.cycles[2].comparison.mode, 'control');
  assert.deepEqual(result.cycles[2].comparison.deltas, {
    utilizationPct: 0, onTimePct: 0, reworkPct: 0, measureCostCents: 0,
  });
  assert.equal(result.cycles[3].actual.reworkPct, null);
  assert.equal(result.cycles[3].variances.reworkPct, null);
  assert.equal(result.cycles[3].diagnostics.reworkPct.code, 'missing-input');
  assert.equal(result.cycles[3].hypothesis.support, null);
  assert.equal(result.cycles[4].actual.onTimePct, null);
  assert.equal(result.cycles[4].variances.onTimePct, null);
  assert.equal(result.cycles[4].diagnostics.onTimePct.code, 'zero-denominator');
  assert.equal(result.cycles[4].hypothesis.support, null);
  assert.equal(result.cycles[5].followUp.effectivePeriod, null);
}
assert.equal(extendedDelivery.cycles[0].tradeoff.deliveryAdvantage, 10);
assert.equal(extendedDelivery.cycles[0].tradeoff.qualityAdvantage, 15);
assert.equal(extendedDelivery.cycles[1].comparison.mode, 'plan-change');
assert.equal(extendedDelivery.cycles[1].comparison.deltas.reworkPct, -5);
assert.equal(extendedDelivery.cycles[1].comparison.focusKpi, 'reworkPct');
assert.equal(extendedDelivery.cycles[1].comparison.baselineInputs.reworkedOrders, 5);
assert.deepEqual(extendedDelivery.cycles[1].comparison.sources.reworkPct, ['PRUEF-2027-02', 'NA-2027-02']);
assert.equal(extendedDelivery.cycles[1].plan.reworkPct, 10);
assert.equal(extendedQuality.cycles[1].comparison.mode, 'plan-change');
assert.equal(extendedQuality.cycles[1].comparison.deltas.onTimePct, 10);
assert.equal(extendedQuality.cycles[1].plan.onTimePct, 100);
assert.ok(extendedDelivery.cycles[0].actual.onTimePct > extendedQuality.cycles[0].actual.onTimePct);
assert.ok(extendedQuality.cycles[0].actual.reworkPct < extendedDelivery.cycles[0].actual.reworkPct);
for (const badEvents of [
  [{ type: 'configure', horizon: 4 }], [configuration, configuration],
  [configuration, plan(january, 'quality'), close(january), review(january, 'delivery')],
  [configuration, plan(january, 'quality'), close(january), extendedReview(january, 'delivery', 'other')],
  [...extendedDeliveryLog, plan('2027-07', 'quality')],
]) assert.throws(() => projectLeadershipCycle(badEvents), /Szenariostart|Monat|Folgeentscheidung/);

console.log('V6 O1/O4: zwei Sechsmonatsläufe, Zielkonflikt, zwei Hypothesen, Planänderung, Kontrolle und KPI-Grenzfälle PASS');