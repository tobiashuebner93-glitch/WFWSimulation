import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalizeV4Json } from '../accounting/v4-run-save.js';
import { projectOperations } from './operations.mjs';
import { projectOperationsQuality } from './operations-quality.mjs';

const reserve = ['reserve-cover', 'plan-due-date', 'try-unsafe', 'safety-release',
  'execute-week', 'rework-first-lot', 'close-week'];
const second = ['focus-backlog', 'plan-due-date', 'execute-week', 'close-week'];
const third = ['keep-priority', 'plan-due-date', 'execute-week', 'close-week'];
const training = ['book-training', ...reserve.slice(1)];
const references = state => state.evidence.map(item => item.id);
const replay = (ids, context) => projectOperations(ids, ids.map(() => context).concat(context));

test('M1 · three consecutive weeks retain actual work, inputs and weekly decisions', () => {
  const events = [...reserve, ...second, ...third];
  const state = projectOperations(events);
  assert.equal(state.complete, true);
  assert.deepEqual(state.reports.map(row => row.start), ['2027-01-04', '2027-01-11', '2027-01-18']);
  assert.deepEqual(state.reports.map(row => [row.stats.incoming, row.stats.due, row.stats.onTime]), [[3, 3, 2], [2, 2, 2], [2, 2, 2]]);
  assert.deepEqual(state.reports[0].stats, { incoming: 3, daysTotal: 8, delivered: 3, due: 3, onTime: 2, scrap: 1, inspectedUnits: 31 });
  assert.equal(state.reports[1].variation, 33.3);
  assert.equal(state.reports[1].lessonRef, 'OP-FOLGE-01');
  assert.deepEqual(references(state).filter(id => id.startsWith('OP-W0')), ['OP-W01', 'OP-W02', 'OP-W03']);
  assert.equal(canonicalizeV4Json(projectOperations(events)), canonicalizeV4Json(state));
  assert.equal(projectOperations([]).plan, null);
});

test('M1 · the same next-week inputs show the effect of reprioritizing and protecting qualified capacity', () => {
  const changed = projectOperations([...reserve, ...second]).reports[1];
  const ordinary = projectOperations([...reserve, 'keep-priority', ...second.slice(1)]).reports[1];
  assert.deepEqual(changed.comparison, { onTimeBefore: 1, onTimeAfter: 2, slotsBefore: 40, slotsAfter: 70 });
  assert.deepEqual([ordinary.stats.due, ordinary.stats.onTime, changed.stats.due, changed.stats.onTime], [2, 1, 2, 2]);
  assert.deepEqual([ordinary.backlog, changed.backlog], [1, 0]);
});

test('M2 · distinct personnel routes reserve instructional capacity and prevent premature CNC work', () => {
  const plan = projectOperations(training.slice(0, 2)).plan;
  assert.ok(plan.blocks.some(row => row.orderId === 'PE-710' && row.person === 'lead' && row.minutes === 45));
  assert.ok(plan.blocks.some(row => row.orderId === 'PE-710' && row.person === 'learning' && row.minutes === 45 && row.machine === 'CNC' && row.support.includes('machinist')));
  assert.ok(plan.blocks.some(row => row.orderId === 'PE-710' && row.person === 'inspector' && row.minutes === 45));
  assert.equal(plan.blocks.some(row => row.person === 'deputy'), false);
  assert.ok(projectOperations(reserve.slice(0, 2)).plan.blocks.some(row => row.person === 'deputy'));
  assert.throws(() => projectOperations([...training.slice(0, 2), 'confirm-training']), /nicht zulässig/);
  const closed = projectOperations(training);
  assert.deepEqual([closed.reports[0].backlog, closed.qualified], [3, false]);
  const qualified = projectOperations([...training, 'focus-backlog', 'confirm-training', 'plan-due-date']);
  assert.equal(qualified.qualified, true);
  assert.ok(qualified.plan.blocks.some(row => row.person === 'deputy'));
  assert.ok(references(qualified).includes('OP-PE-ABS'));
});

test('M5 · three orders have ordered work steps and non-overlapping capacity, and retain actual cost and dates', () => {
  const initial = projectOperations(reserve.slice(0, 2));
  assert.equal(initial.orders.length, 3);
  for (const order of initial.orders) {
    const rows = initial.plan.blocks.filter(block => block.orderId === order.id);
    assert.deepEqual(rows.map(row => row.step), ['prepare', 'machine', 'inspect']);
    for (const [index, row] of rows.entries()) {
      if (index) assert.ok(row.elapsedEnd - row.minutes >= rows[index - 1].elapsedEnd);
      assert.ok(row.startMinute + row.minutes <= 120);
    }
  }
  for (const resource of ['lead', 'machinist', 'deputy', 'inspector', 'cnc']) {
    const scheduled = initial.plan.blocks.filter(row => row.person === resource || (resource === 'cnc' && row.machine))
      .sort((a, b) => a.elapsedEnd - a.minutes - b.elapsedEnd + b.minutes);
    for (const [index, block] of scheduled.entries()) {
      if (index) assert.ok(block.elapsedEnd - block.minutes >= scheduled[index - 1].elapsedEnd);
    }
    assert.ok(initial.plan.used[resource] <= initial.plan.budget[resource]);
  }
  const normalized = projectOperations(reserve).reports[0];
  assert.equal(normalized.actualCostCents,
    normalized.actual.reduce((sum, row) => sum + row.costCents, 0));
  assert.ok(normalized.actualCostCents > normalized.plannedCostCents);
  assert.ok(normalized.delivered.some(row => row.plannedDate !== row.actualDate));
});

test('M5 · blocked safety, revision and quality steps cannot invoke execution or close', () => {
  const entered = reserve.slice(0, 2);
  assert.throws(() => projectOperations([...entered, 'execute-week']), /nicht zulässig/);
  const denied = projectOperations(reserve.slice(0, 3));
  assert.equal(denied.actualBlocks.length, 0);
  assert.ok(references(denied).includes('OP-FREI-SPERRE'));
  const withSafety = reserve.slice(0, 4);
  const blockedContext = { releasedInstructions: false };
  assert.throws(() => replay([...withSafety, 'execute-week'], blockedContext), /nicht zulässig/);
  const blocked = replay([...withSafety, 'try-instruction-block'], blockedContext);
  assert.ok(references(blocked).includes('OP-AA-SPERRE'));
  assert.equal(blocked.actualBlocks.length, 0);
  assert.throws(() => projectOperations([...reserve.slice(0, 5), 'close-week']), /nicht zulässig/);
  assert.ok(references(projectOperations(reserve)).includes('OP-QLT-FREI'));
});

test('M3/M4/M6 · context snapshots retain instruction refusals and apply evidence, checklist and product revision', () => {
  const before = { releasedInstructions: false };
  const after = { releasedInstructions: true, releaseRefs: ['AA-710@2', 'AA-711@1'],
    learned: true, measure: 'checklist', improvementReleased: true };
  const entered = [...reserve.slice(0, 4), 'try-instruction-block', 'execute-week', 'close-week'];
  const timestamps = entered.map((_, index) => index < 5 ? before : after).concat(after);
  const state = projectOperations(entered, timestamps);
  assert.ok(references(state).includes('OP-AA-SPERRE'));
  assert.ok(state.evidence.find(row => row.id === 'OP-IST-01').detail.includes('AA-710@2'));
  assert.equal(state.reports[0].stats.scrap, 0);
  assert.ok(state.actualBlocks.some(row => row.orderId === 'AU-710' && row.revision === 'REV-V7-HA-01' && row.minutes === 67));
  assert.deepEqual(state, projectOperations(entered, { history: timestamps.slice(0, -1), current: after }));
});

test('M7 · an expired right stops a queued license lot independently of machine and safety approval', () => {
  const absent = { licensed: false };
  const allowed = { licensed: true };
  const proof = replay(['reserve-cover', 'try-licensed-lot'], absent);
  assert.ok(references(proof).includes('OP-LIZ-SPERRE'));
  assert.equal(proof.orders.some(row => row.licenseRequired), false);
  const ids = ['reserve-cover', 'queue-licensed-lot', 'plan-due-date', 'safety-release', 'execute-week'];
  const state = projectOperations(ids, [absent, allowed, allowed, absent, absent, absent]);
  assert.equal(state.safetyReleased, true);
  assert.ok(state.orders.some(row => row.licenseRequired && row.units === 5));
  assert.equal(state.actualBlocks.some(row => row.orderId === 'AU-LIZ-01' && row.step === 'machine'), false);
});

function playComparison(events, take) {
  while (take(projectOperationsQuality(events))) {
    const next = projectOperationsQuality(events).actions[0];
    assert.ok(next, 'Für den laufenden Fall fehlt eine Folgeaktion');
    events.push(next.id);
  }
  return projectOperationsQuality(events);
}

test('O1 · two replayable 12-week runs with matched forecast comparison and invalid denominators', () => {
  const events = [];
  for (const variant of ['standard', 'pressure']) {
    events.push('statistics-' + variant);
    playComparison(events, view => view.active !== null);
  }
  const state = projectOperationsQuality(events);
  assert.deepEqual(state.statisticsRuns.map(run => [run.variant, run.weeks.length]), [['standard', 12], ['pressure', 12]]);
  for (const { weeks, metrics } of state.statisticsRuns) {
    const raw = weeks.flatMap(week => week.durations).sort((a, b) => a - b);
    assert.equal(metrics.orders, raw.length);
    assert.equal(metrics.mean, raw.reduce((sum, duration) => sum + duration, 0) / raw.length);
    assert.equal(metrics.median, (raw[Math.floor((raw.length - 1) / 2)] + raw[Math.floor(raw.length / 2)]) / 2);
    assert.equal(metrics.frequencies.reduce((sum, row) => sum + row.absolute, 0), raw.length);
    assert.ok(Math.abs(metrics.frequencies.reduce((sum, row) => sum + row.relative, 0) - 1) < 1e-10);
    assert.equal(metrics.forecastComparisonWeeks, 9);
    assert.ok(weeks.slice(3).every(row => row.forecasts.last.error !== null && row.forecasts.moving.error !== null));
    assert.notEqual(metrics.meanAbsoluteError.last, metrics.meanAbsoluteError.moving);
    assert.deepEqual([weeks[4].inspectedUnits, weeks[4].scrap], [null, null]);
    assert.deepEqual([weeks[7].dueCount, weeks[7].onTimeRatio], [0, null]);
    for (const delivered of weeks[7].delivered) assert.ok(weeks[8].dueRefs.includes(delivered.id));
  }
  assert.notDeepEqual(state.statisticsRuns[0].weeks.map(week => week.intake), state.statisticsRuns[1].weeks.map(week => week.intake));
  assert.deepEqual(projectOperationsQuality(JSON.parse(JSON.stringify(events))), state);
  assert.equal(canonicalizeV4Json(state), canonicalizeV4Json(projectOperationsQuality(events)));
});

test('O2 · every organizational variant exercises two personnel paths, safeguards and six weeks', () => {
  const events = [];
  for (const variant of ['central', 'decentral', 'hybrid']) {
    for (const path of ['short', 'long']) {
      events.push('staff-' + variant, 'staff-' + path);
      playComparison(events, view => view.active !== null);
    }
  }
  const state = projectOperationsQuality(events);
  assert.equal(state.staffRuns.length, 6);
  assert.equal(new Set(state.staffRuns.map(run => run.comparison.releaseAuthority)).size, 3);
  assert.equal(new Set(state.staffRuns.map(run => run.variant + ':' + run.path)).size, 6);
  for (const { variant, path, weeks, comparison } of state.staffRuns) {
    assert.equal(weeks.length, 6);
    assert.ok(weeks[3].absenceMinutes > 0);
    assert.ok(weeks[3].coverProof);
    assert.ok(weeks[3].used.deputy > 0);
    assert.ok(weeks.every(row => row.releaseAuthority === comparison.releaseAuthority));
    assert.equal(comparison.costCents, weeks.reduce((sum, row) => sum + row.staffCostsCents, 0));
    if (path === 'long') {
      assert.deepEqual(weeks.slice(0, 3).map(week => week.used.learning), [30, 30, 0]);
      assert.deepEqual(weeks.slice(0, 2).map(week => week.used.deputy), [0, 0]);
      assert.match(weeks[2].competence, /belegt/);
      assert.ok(state.evidence.some(item => item.id === 'O2-' + variant + '-long-SPERRE'));
      assert.ok(state.evidence.some(item => item.id === 'O2-' + variant + '-long-KORREKTUR'));
    }
  }
  assert.throws(() => projectOperationsQuality(['staff-decentral', 'staff-long', 'staff-run-week', 'staff-prove-training']), /nicht zulässig/);
  assert.deepEqual(projectOperationsQuality(JSON.parse(JSON.stringify(events))), state);
});

test('O5 · six order IDs survive the two bottlenecks and three measured responses', () => {
  const events = [];
  const block = ['bottleneck-deny-unsafe', 'bottleneck-fix-safety', 'bottleneck-execute', 'bottleneck-fix-quality', 'bottleneck-close'];
  for (const scenario of ['machine', 'staff']) {
    for (const response of ['priority', 'batch', 'reserve']) {
      events.push('bottleneck-' + scenario, 'bottleneck-' + response, ...block);
    }
  }
  const state = projectOperationsQuality(events);
  const runs = state.bottleneckRuns;
  assert.equal(runs.length, 6);
  assert.equal(new Set(runs.map(run => run.variant + ':' + run.reaction)).size, 6);
  for (const run of runs) {
    assert.equal(run.orderIds.length, 6);
    assert.deepEqual(run.orderIds, runs[0].orderIds);
    assert.equal(run.comparison.due, 6);
    assert.equal(run.comparison.costsCents, run.actual.blocks.reduce((sum, row) => sum + row.costCents, 0));
    assert.equal(run.comparison.cncMinutes, run.actual.blocks.filter(row => row.machine).reduce((sum, row) => sum + row.minutes, 0));
  }
  assert.ok(new Set(runs.map(run => run.comparison.onTime)).size > 1);
  assert.ok(new Set(runs.map(run => run.comparison.costsCents)).size > 3);
  assert.ok(runs.some(run => run.comparison.quality === 'freigegeben' && run.comparison.reworkMinutes === 25));
  assert.ok(runs.some(run => run.comparison.quality === 'zurückgestellt'));
  const started = ['bottleneck-staff', 'bottleneck-priority'];
  assert.throws(() => projectOperationsQuality([...started, 'bottleneck-execute']), /nicht zulässig/);
  assert.equal(projectOperationsQuality([...started, ...block.slice(0, 1)]).active.actual, null);
  const inspected = projectOperationsQuality([...started, ...block.slice(0, 3)]);
  assert.ok(inspected.active.heldOrderId);
  assert.ok(inspected.summary.some(item => item.includes('Auslieferung gesperrt:')));
  assert.equal(inspected.actions.some(item => item.id === 'bottleneck-close'), false);
  assert.deepEqual(projectOperationsQuality(JSON.parse(JSON.stringify(events))), state);
});
