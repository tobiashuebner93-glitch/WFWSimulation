import assert from 'node:assert/strict';
import test from 'node:test';
import { createOperations } from './operations.mjs';
import { compareMarketingCampaigns, exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { inviteBoost } from './environment.mjs';
import { prepareDirectApproach, previewDirectApproach, activeMarketingUplift, applyMarketingWorkflow, availableMarketingMeasures, createMarketingWorkflow,
  marketingTransferQuestion, quoteMarketingMeasure } from './marketing-workflow.mjs';

const ready = { canRelease: true, availableBudgetCents: 500_000 };
const assignment = (day, detail = {}) => ({ assignment: { employeeId: 'E01', day, authorized: true,
  qualified: true, availableMinutes: 120, ...detail } });
const plan = (id, kind, budgetCents, day = 0) => ({ type: 'plan', id, kind, budgetCents, day });
const work = (id, workId, minutes, day = 0) => ({ type: 'work', id, employeeId: 'E01', workId, minutes, day });
const release = (id, day = 0) => ({ type: 'release', id, day });
const change = (state, event, context) => applyMarketingWorkflow(state, event, context).state;

test('O2-3: zwei Kampagnen behalten ihre Belege, ein später Zuschlag zählt nur zum Ziel', async () => {
  const clock = { domain: 'clock', action: 'next-day' };
  const campaign = [
    { domain: 'marketing', action: { type: 'plan-direct-approach', employeeId: 'E01', budgetCents: 65000 } },
    { domain: 'marketing', action: { type: 'execute-direct-approach' } },
  ];
  const events = [garageStart, { domain: 'operating-goals', action: {
    type: 'set-goal', level: 'operational', metric: 'new-purchase-inquiries', target: 18, dueDate: '2027-02-28',
  } }, ...campaign, ...Array(16).fill(clock), { domain: 'operations', action: 'order-O006-offer-value' },
  ...Array(26).fill(clock), ...campaign, ...Array(17).fill(clock)];
  const result = projectRun(events);
  const [first, second] = result.marketing.reviews;
  const [one, two] = result.purchaseInquiryGoal.timeline;
  assert.equal(first.campaignId, one.campaignId);
  assert.equal(second.campaignId, two.campaignId);
  assert.notEqual(one.workId, two.workId);
  assert.notEqual(one.expenseId, two.expenseId);
  assert.deepEqual(one.acceptedIds, ['O006']);
  assert.deepEqual(first.acceptedIds, []);
  assert.deepEqual(two.acceptedIds, []);
  assert.ok(first.requestIds.includes('O006'));
  assert.ok(!second.requestIds.includes('O006'));
  for (const [effect, review] of [[one, first], [two, second]]) {
    assert.equal(effect.workId, review.workId);
    assert.equal(effect.expenseId, review.expenseId);
    assert.deepEqual(effect.requestIds, review.requestIds);
    assert.deepEqual(effect.additionalIds, review.additionalIds);
    assert.ok(result.finance.evidence.some(row => row.id === effect.expenseId));
    assert.ok(result.operations.work.some(row => row.id === effect.workId));
  }
  assert.deepEqual((await importRun(await exportRun(events))).projection, result);
});

test('O2-2: Fertigung und Marketing teilen die Kapazität, Budgetänderung vor der Freigabe', async () => {
  const clock = { domain: 'clock', action: 'next-day' };
  const operation = action => ({ domain: 'operations', action });
  const start = [garageStart, { domain: 'operating-goals', action: {
    type: 'set-goal', level: 'operational', metric: 'new-purchase-inquiries', target: 3, dueDate: '2027-01-31',
  } }, clock, clock, clock, operation('order-O001-offer-value'), clock, clock, clock,
  operation('order-O001-buy-local'), clock];
  const initial = projectRun(start);
  const marketing = action => ({ domain: 'marketing', action });
  const draft = [...start, marketing({ type: 'plan-direct-approach', employeeId: 'E01', budgetCents: 65000 })];
  const adjust = budgetCents => marketing({ type: 'adjust-direct-approach', budgetCents });
  const cancel = marketing({ type: 'cancel-direct-approach' });
  const execute = marketing({ type: 'execute-direct-approach' });
  assert.equal(initial.operations.work.at(-1).orderId, 'O001');
  assert.equal(initial.directApproach.previews[0].assignment.availableMinutes, 131);
  assert.deepEqual(projectRun([...draft, cancel]), initial);
  assert.throws(() => projectRun([...draft, adjust(97501)]), /Modellkorridor/);
  const revised = [...draft, adjust(85000)];
  const updated = projectRun(revised);
  assert.equal(updated.directApproach.plan.uplift, 9);
  assert.deepEqual(updated.balances, initial.balances);
  assert.deepEqual(updated.operations, initial.operations);
  assert.deepEqual(updated.purchaseInquiryGoal, initial.purchaseInquiryGoal);
  const events = [...revised, execute];
  const done = projectRun(events);
  const row = done.purchaseInquiryGoal.timeline[0];
  assert.deepEqual([row.capacity, row.otherMinutes, row.minutes, row.remaining], [451, 320, 90, 41]);
  assert.equal(done.balances.bank, initial.balances.bank - 85000);
  assert.equal(done.finance.evidence.filter(row => row.kind === 'marketing-expense').length, 1);
  assert.throws(() => projectRun([...events, adjust(65000)]), /Planung/);
  assert.throws(() => projectRun([...events, cancel]), /Planung/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, done);
});

test('O2-1: zwei Kampagnen und Kontrolllauf aus demselben Betrieb ohne Buchung im Original', async () => {
  const events = [garageStart, { domain: 'operating-goals', action: {
    type: 'set-goal', level: 'operational', metric: 'new-purchase-inquiries', target: 8, dueDate: '2027-01-31',
  } }];
  const before = projectRun(events);
  const comparison = compareMarketingCampaigns(events, 'E01');
  assert.deepEqual(comparison, compareMarketingCampaigns(events, 'E01'));
  assert.equal(comparison.start, '2027-01-04');
  assert.equal(comparison.end, '2027-01-31');
  assert.deepEqual(comparison.baseline, { purchase: 7, work: 2 });
  const [direct, fair] = comparison.variants;
  assert.deepEqual([direct.costCents, direct.minutes, direct.bankCents, direct.additional], [65000, 90, 935000, 0]);
  assert.deepEqual([fair.costCents, fair.minutes, fair.bankCents, fair.additional], [110000, 180, 890000, 1]);
  assert.deepEqual(direct.inquiries, comparison.baseline);
  assert.deepEqual(fair.inquiries, { purchase: 7, work: 3 });
  assert.equal(direct.end, '2027-01-17');
  assert.equal(fair.end, '2027-01-31');
  assert.deepEqual(projectRun(events), before);
  const restored = await importRun(await exportRun(events));
  assert.deepEqual(compareMarketingCampaigns(restored.events, 'E01'), comparison);
  assert.throws(() => projectRun([...events, { domain: 'marketing', action: {
    type: 'compare-campaign', kind: 'fair', employeeId: 'E01',
  } }]), /Vorgang|Aktion|unbekannt|Ungültig/i);
  assert.throws(() => compareMarketingCampaigns(events, 'E99'), /Person/);
});

test('M2: die Freigabe prüft die aktuelle Person und die verbleibende Zeit erneut', () => {
  const ops = createOperations({ solo: true });
  const goal = { metric: 'new-purchase-inquiries', target: 3, dueDate: '2027-01-31' };
  const plan = { ...previewDirectApproach(ops, goal, 0, 'E01', 65000, null), id: 'DIREKT-0' };
  const execute = (state, budget = 65000) => prepareDirectApproach(state, plan, goal, 0, null, budget);
  for (const [change, reason] of [
    [person => { person.skills = ['bench']; }, /kompetenz/i],
    [person => { person.permissions = []; }, /befugnis/i],
    [person => { person.absentOn = 0; }, /verfügbar/],
  ]) {
    const current = structuredClone(ops);
    change(current.people[0]);
    const before = structuredClone(current);
    assert.throws(() => execute(current), reason);
    assert.deepEqual(current, before);
  }
  const current = structuredClone(ops);
  current.assignments.push({ employeeId: 'E01', day: 0, status: 'planned', minutes: plan.assignment.availableMinutes - 89 });
  const before = structuredClone(current);
  assert.throws(() => execute(current), /Arbeitszeit/);
  assert.deepEqual(current, before);
  current.assignments[0].minutes--;
  assert.equal(execute(current).work.minutes, 90);
  assert.throws(() => execute(current, 64999), /Budget/);
});

test('M2: Freigabe, Wiederholung, Wirkungsfenster und Replay im Betrieb', async () => {
  const events = [garageStart, { domain: 'operating-goals', action: {
    type: 'set-goal', level: 'operational', metric: 'new-purchase-inquiries', target: 3, dueDate: '2027-02-28',
  } }, ...Array(28).fill({ domain: 'clock', action: 'next-day' }),
  { domain: 'marketing', action: { type: 'plan-direct-approach', employeeId: 'E01', budgetCents: 65000 } }];
  const release = { domain: 'marketing', action: { type: 'execute-direct-approach' } };
  const before = projectRun(events);
  events.push(release);
  const after = projectRun(events);
  assert.equal(after.balances.bank, before.balances.bank - 65000);
  assert.equal(after.operations.work.filter(row => row.kind === 'marketing').length, 1);
  assert.equal(after.operations.work.at(-1).minutes, 90);
  assert.equal(after.finance.evidence.filter(row => row.kind === 'marketing-expense').length, 1);
  assert.throws(() => projectRun([...events, release]), /Planung/);
  assert.throws(() => projectRun([...events, { domain: 'marketing', action: 'fair' }]), /Kampagne/);
  assert.deepEqual(projectRun(events), after);
  const boost = day => inviteBoost(after.marketing, 'order-request-kauf', day);
  assert.deepEqual([boost(30), boost(31), boost(44), boost(45)], [0, 8, 8, 0]);
  events.push(...Array(17).fill({ domain: 'clock', action: 'next-day' }));
  const end = projectRun(events);
  assert.equal(end.marketing.active, null);
  assert.equal(end.closes[0].marketingExpenseCents, 65000);
  assert.equal(end.finance.evidence.filter(row => row.kind === 'marketing-expense').length, 1);
  assert.deepEqual((await importRun(await exportRun(events))).projection, end);
});

test('M2-4: gleiche Tagesfolgen mit und ohne Direktansprache, einschließlich Zieltermin', async () => {
  const clock = { domain: 'clock', action: 'next-day' };
  const campaign = [
    { domain: 'marketing', action: { type: 'plan-direct-approach', employeeId: 'E01', budgetCents: 65000 } },
    { domain: 'marketing', action: { type: 'execute-direct-approach' } },
  ];
  for (const [day, expected] of [[28, 0], [42, 1]]) {
    const start = [garageStart, { domain: 'operating-goals', action: {
      type: 'set-goal', level: 'operational', metric: 'new-purchase-inquiries', target: 18, dueDate: '2027-02-28',
    } }, ...Array(day).fill(clock)];
    const days = Array(17).fill(clock);
    const withCampaign = [...start, ...campaign, ...days];
    const actual = projectRun(withCampaign);
    const control = projectRun([...start, ...days]);
    const goal = actual.purchaseInquiryGoal;
    assert.equal(goal.withoutCampaign, control.purchaseInquiryGoal.actual);
    assert.equal(goal.difference, expected);
    assert.equal(goal.actual - control.purchaseInquiryGoal.actual, expected);
    assert.equal(goal.accepted, 0);
    assert.equal(goal.costCents, 65000);
    assert.equal(goal.minutes, 90);
    assert.equal(actual.balances.revenue, 0);
    assert.deepEqual((await importRun(await exportRun(withCampaign))).projection, actual);
    if (day === 42) {
      const earlier = projectRun(withCampaign.slice(0, -3));
      assert.equal(earlier.date, '2027-02-26');
      assert.equal(earlier.purchaseInquiryGoal.difference, 0);
      assert.equal(goal.actual, 18);
      assert.equal(goal.withoutCampaign, 17);
      assert.deepEqual(projectRun([...withCampaign, clock]).purchaseInquiryGoal, goal);
      const review = actual.marketing.reviews[0];
      assert.equal(review.additional, 1);
      const decision = actual.marketing.history[0];
      const effect = goal.timeline[0];
      for (const ref of [review, effect]) {
        assert.equal(ref.campaignId, decision.id);
        assert.equal(ref.workId, decision.workId);
        assert.equal(ref.expenseId, decision.expenseId);
        assert.deepEqual(ref.additionalIds, decision.additionalIds);
        assert.deepEqual(ref.requestIds, review.requestIds);
        assert.deepEqual(ref.acceptedIds, review.acceptedIds);
      }
      assert.equal(review.additionalIds.length, 1);
      assert.ok(goal.requestIds.includes(review.additionalIds[0]));
      assert.equal(review.requestIds.length, 6);
      assert.equal(review.acceptedIds.length, 0);
      assert.equal(review.expenseId, actual.finance.evidence.find(row => row.kind === 'marketing-expense').id);
      assert.equal(review.workId, actual.operations.work.find(row => row.kind === 'marketing').id);
      const answer = { domain: 'marketing', action: {
        type: 'answer-direct-approach', campaignId: review.campaignId, option: 1,
      } };
      assert.throws(() => projectRun([...withCampaign.slice(0, -1), answer]), /Lernrückblick/);
      assert.throws(() => projectRun([...withCampaign, { ...answer, action: { ...answer.action, option: 3 } }]), /Lernrückblick/);
      const answered = projectRun([...withCampaign, answer]);
      assert.match(answered.marketing.reviews[0].feedback, /Deckungsbeitrag/);
      assert.deepEqual(answered.finance, actual.finance);
      assert.deepEqual(answered.operations, actual.operations);
      assert.deepEqual(answered.purchaseInquiryGoal, actual.purchaseInquiryGoal);
      assert.deepEqual(answered.balances, actual.balances);
      assert.deepEqual(answered.exam, actual.exam);
      assert.deepEqual((await importRun(await exportRun([...withCampaign, answer]))).projection, answered);
      assert.throws(() => projectRun([...withCampaign, answer, answer]), /Lernrückblick/);
    }
  }
});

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
