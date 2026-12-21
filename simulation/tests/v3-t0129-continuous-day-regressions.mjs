import assert from 'node:assert/strict';
import { createRunFromInputs, installRunOperatingResources, openNextRunDay, closeRunDay, createRunSaveEnvelope, restoreRunSaveEnvelope } from '../economy/run.js';
import { createV3StartingResources } from '../learning/v3-occupational-competencies.js';
import { createV3MarketState } from '../economy/v3-market-simulation.js';
import { createV3Run, openV3RunDay, closeV3RunDay } from '../game/v3-run-orchestrator.js';

let run = createRunFromInputs({ scenarioId: 'T0129-CONTINUOUS', seed: 'continuous-same-seed', startDate: '2027-01-04' });
assert.equal(run.endDate, null, 'a normal player run has no end date');
run = installRunOperatingResources(run, { ...createV3StartingResources('metallbauer'), finishedGoodsCapacity: 10, finishedGoodsUsed: 0 });
const dates = [];
for (let i = 0; i < 31; i++) {
  const opened = openNextRunDay(run);
  dates.push(opened.result.date);
  const closed = closeRunDay(opened.state);
  assert.equal(closed.result.date, opened.result.date);
  run = closed.state;
}
assert.equal(dates[0], '2027-01-04');
assert.equal(dates.at(-1), '2027-02-03', 'the run continues past the old 2027-01-29 horizon');
assert.equal(run.currentDate, '2027-02-03');
assert.equal(run.modules.macro.periods.at(-1).period, '2027-02', 'monthly macro processing continues in the next month');
assert.equal(run.dayEvents.filter(e => e.phase === 'day_result').length, 31, 'one unique close event per simulation day');
const restored = restoreRunSaveEnvelope(JSON.parse(JSON.stringify(createRunSaveEnvelope(run, null))));
assert.deepEqual(restored.runState, run, 'unbounded state survives JSON save/restore');
assert.equal(openNextRunDay(restored.runState).result.date, '2027-02-04', 'restored run continues without an end date');
console.log('T-0129 continuous-day regressions: PASS (31 daily transitions, 2027 month boundary, JSON restore)');

// Isolated year-boundary transition; avoids a full-year smoke.
const yearStart = '2027-12-31';
const yearRunId = 'T0129-YEAR-BOUNDARY';
const yearMarket = createV3MarketState({ runId: yearRunId, scenarioId: yearRunId, seed: 'year-boundary-seed', parameterSetId: 't0129-year-boundary', startDate: yearStart, parameters: { weekdayWeights: { mon: 0.2, tue: 0.2, wed: 0.2, thu: 0.2, fri: 0.2 }, invitationWeights: { capacity: 0.25, reputation: 0.35, segmentFit: 0.4 }, minimumInvitationScore: 0.2, maximumInvitations: 4, offerWindowCalendarDays: { min: 3, max: 5 }, customerDecisionDelayCalendarDays: { min: 2, max: 2 }, minimumMonthlyCompetitorSample: 3 }, segments: [{ segmentId: 'small', decisionWeights: { price: 0.6, reputation: 0.2, segmentFit: 0.2 } }], firms: [{ firmId: 'player', role: 'player', reputation: 0.5, capacityUnits: 8, capabilities: ['turning'], segmentFit: { small: 0.5 } }, { firmId: 'c1', role: 'competitor', reputation: 0.5, capacityUnits: 8, capabilities: ['turning'], segmentFit: { small: 0.5 }, offerPriceCentsBySizeClass: { small: 10000 } }, { firmId: 'c2', role: 'competitor', reputation: 0.5, capacityUnits: 8, capabilities: ['turning'], segmentFit: { small: 0.5 }, offerPriceCentsBySizeClass: { small: 10000 } }, { firmId: 'c3', role: 'competitor', reputation: 0.5, capacityUnits: 8, capabilities: ['turning'], segmentFit: { small: 0.5 }, offerPriceCentsBySizeClass: { small: 10000 } }] });
let yearRun = createV3Run({ runId: yearRunId, scenarioId: yearRunId, seed: 'year-boundary-seed', startDate: yearStart, marketState: yearMarket });
for (const date of ['2027-12-31', '2028-01-01']) {
  const opened = openV3RunDay(yearRun, { date });
  assert.equal(opened.result.date, date, `the next calendar day opens deterministically: ${date}`);
  const closed = closeV3RunDay(opened.state, { date });
  assert.equal(closed.result.date, date, `the opened day closes on the same date: ${date}`);
  yearRun = closed.state;
  assert.equal(yearRun.activeDay, null, `close clears the active day before the next date: ${date}`);
  assert.equal(yearRun.currentDate, date, `close advances the run cursor to the processed date: ${date}`);
}
assert.equal(yearRun.currentDate, '2028-01-01', 'continuous run crosses the year boundary');
assert.equal(Object.keys(yearRun.processedDays).length, 2, 'both year-boundary dates are processed once');
