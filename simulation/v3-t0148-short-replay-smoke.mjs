import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runV3YearSmoke } from './v3-year-smoke.mjs';

export const T0148_SHORT_REPLAY_SEED = 'T-0148-short-replay-seed-v1';
export const T0148_SHORT_REPLAY_START = '2027-01-04';
export const T0148_SHORT_REPLAY_END = '2027-02-02';
export const T0148_MACRO_PROFILES = Object.freeze(['UPSWING', 'BOOM', 'DOWNTURN', 'LOW']);
const HASH_FIELDS = Object.freeze(['stateHash', 'eventHash', 'dailyHash', 'monthlyHash']);

export function runV3T0148ShortReplaySmoke() {
  const results = T0148_MACRO_PROFILES.map(scenario => {
    const input = { scenario, seed: T0148_SHORT_REPLAY_SEED, endDate: T0148_SHORT_REPLAY_END };
    const first = runV3YearSmoke(input);
    const second = runV3YearSmoke(input);
    assert.equal(first.startDate, T0148_SHORT_REPLAY_START, `${scenario} start date`);
    assert.equal(first.dailyLog.length, 30, `${scenario} short window includes 30 calendar dates`);
    assert.equal(first.monthlyLog.length, 2, `${scenario} short window includes January and February snapshots`);
    assert.equal(first.fixtureVersion, second.fixtureVersion, `${scenario} fixture version is stable`);
    assert.equal(first.runnerVersion, second.runnerVersion, `${scenario} runner version is stable`);
    for (const field of HASH_FIELDS) assert.equal(first[field], second[field], `${scenario} ${field} replays identically`);
    assert.equal(first.eventCount, second.eventCount, `${scenario} event count is stable`);
    return {
      scenario, seed: T0148_SHORT_REPLAY_SEED,
      startDate: first.startDate, endDate: first.endDate,
      fixtureVersion: first.fixtureVersion, runnerVersion: first.runnerVersion,
      dayCount: first.dailyLog.length, monthCount: first.monthlyLog.length, eventCount: first.eventCount,
      hashes: Object.fromEntries(HASH_FIELDS.map(field => [field, first[field]])),
      replayEqual: true,
    };
  });
  return { status: 'PASS', nodeVersion: process.version, results };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(runV3T0148ShortReplaySmoke()));
}
