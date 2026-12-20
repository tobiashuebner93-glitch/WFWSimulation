import assert from 'node:assert/strict';
import test from 'node:test';
import { activeMarketingUplift, applyMarketingWorkflow, availableMarketingMeasures, createMarketingWorkflow,
  marketingTransferQuestion, quoteMarketingMeasure } from './marketing-workflow.mjs';

const ready = { canRelease: true, availableBudgetCents: 500_000 };
const assignment = (day, detail = {}) => ({ assignment: { employeeId: 'E01', day, authorized: true,
  qualified: true, availableMinutes: 120, ...detail } });
const plan = (id, kind, budgetCents, day = 0) => ({ type: 'plan', id, kind, budgetCents, day });
const work = (id, workId, minutes, day = 0) => ({ type: 'work', id, employeeId: 'E01', workId, minutes, day });
const release = (id, day = 0) => ({ type: 'release', id, day });
const change = (state, event, context) => applyMarketingWorkflow(state, event, context).state;

test('Modellkorridore skalieren Budget, Aufwand und Nachfrage verschiedener Maßnahmen', () => {
  const [targeted, fair] = availableMarketingMeasures();
  assert.equal(targeted.budgetCents, 65_000);
  assert.equal(fair.budgetCents, 110_000);
  assert.notEqual(fair.segment, targeted.segment);
  assert.ok(fair.minutes > targeted.minutes);
  assert.ok(quoteMarketingMeasure('targeted', 85_000).uplift > targeted.uplift);
  for (const budget of [NaN, 1_000, 32_500.50, 97_501]) {
    assert.throws(() => quoteMarketingMeasure('targeted', budget), /Modellkorridor/);
  }
  assert.throws(() => quoteMarketingMeasure('__proto__', 65_000), /Unbekannte/);
});

test('Teilblöcke brauchen freie Zeit, eindeutige Belege und aktuelle Berechtigungen', () => {
  const original = change(createMarketingWorkflow(), plan('M1', 'targeted', 65_000));
  assert.throws(() => change(original, release('M1'), ready), /vollständige Arbeit/);
  for (const detail of [{ day: 1 }, { qualified: false }, { authorized: false }, { availableMinutes: 14 }]) {
    assert.throws(() => change(original, work('M1', 'W1', 30), assignment(0, detail)), /Arbeitsbeleg/);
  }
  assert.throws(() => change(original, work('M1', 'W1', 30, 1), assignment(1)), /Arbeitsbeleg/);
  const first = applyMarketingWorkflow(original, work('M1', 'W1', 30), assignment(0));
  assert.deepEqual(first.effects, [{ type: 'reserve-marketing-work', id: 'MARKETING-WORK:W1', employeeId: 'E01', day: 0, minutes: 30 }]);
  assert.deepEqual(original.campaigns[0].work, []);
  assert.throws(() => change(first.state, work('M1', 'W1', 30), assignment(0)), /Arbeitsbeleg/);
  assert.throws(() => change(first.state, work('M1', 'W2', 61), assignment(0)), /Arbeitsbeleg/);
  const complete = change(first.state, work('M1', 'W2', 60, 3), assignment(3));
  assert.throws(() => change(complete, release('M1'), ready), /zurückdatierter/);
  assert.throws(() => change(complete, release('M1', 3), { ...ready, availableBudgetCents: 64_999 }), /verfügbares Budget/);
});

test('Wiederholung am gleichen Tag führt zu genau einem Kostenbeleg und begrenzter Wirkung', () => {
  function replay() {
    let state = createMarketingWorkflow();
    for (const id of ['M1', 'M2']) {
      state = change(state, plan(id, 'targeted', 80_000));
      state = change(state, work(id, id + 'W', 90), assignment(0));
    }
    return applyMarketingWorkflow(state, release('M1'), ready);
  }
  const result = replay();
  assert.deepEqual(result, replay());
  assert.deepEqual(result.effects, [{ id: 'WERBUNG:WORKFLOW:M1', kind: 'marketing-expense', amount: 80_000,
    orderId: null, campaignId: 'M1', day: 0 }]);
  assert.throws(() => change(result.state, release('M1', 3), ready), /nicht mehr bearbeitbar/);
  assert.throws(() => change(result.state, release('M2'), ready), /einmalige Maßnahme/);
  assert.equal(activeMarketingUplift(result.state, 'kauf', 0), 9);
  assert.equal(activeMarketingUplift(result.state, 'werk', 0), 0);
  assert.equal(activeMarketingUplift(result.state, 'kauf', 14), 0);
});

test('Je Maßnahme steht eine passende Transferfrage ohne Buchungswirkung bereit', () => {
  const targeted = marketingTransferQuestion('targeted');
  const fair = marketingTransferQuestion('fair');
  assert.notEqual(fair.question, targeted.question);
  assert.notEqual(fair.correctOption, targeted.correctOption);
  assert.match(targeted.options[targeted.correctOption], /Deckungsbeitrag/);
  assert.match(fair.options[fair.correctOption], /Messe- und Nachfasskosten/);
  targeted.options[0] = 'Test';
  assert.notEqual(marketingTransferQuestion('targeted').options[0], 'Test');
});
