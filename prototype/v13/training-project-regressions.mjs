import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { isoDay, isWorkday } from './profile.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const event = (domain, action) => ({ domain, action });

test('V13-I20: AEVO-Lehrgang und Standortnachweis benötigen Zeit, Eignung und einen Platz', async () => {
  const op = action => event('operations', action);
  const review = op('employee-review-training-site');
  const aevo = op('employee-aevo-course');
  const certify = op('employee-aevo-proof');
  assert.throws(() => projectRun([garageStart, aevo]), /Ausbildungsschritt/);
  const history = [garageStart, op('machine-move-sendling'), ...Array(31).fill(clock),
    op('machine-rent-mill'), op('employee-train-E01')];
  assert.throws(() => projectRun([...history, aevo]), /Ausbildungsschritt/);
  const advance = predicate => {
    for (let count = 0; count <= 25; count++) {
      const state = projectRun(history);
      if (predicate(state)) return state;
      history.push(clock);
    }
    assert.fail('Laufziel nach 25 Tagen nicht erreicht.');
  };
  advance(state => state.actions.operations.some(row => row.id === 'employee-certify-E01'));
  history.push(op('employee-certify-E01'));
  const before = projectRun(history);
  history.push(aevo);
  const booked = projectRun(history);
  assert.equal(booked.effects.find(row => row.id === 'KURS-AEVO-E01').amount, 150_000);
  assert.equal(before.balances.bank - booked.balances.bank, 150_000);
  assert.throws(() => projectRun([...history, certify]), /Ausbildungsschritt/);
  assert.throws(() => projectRun([...history, review]), /Ausbildungsschritt/);
  const graduated = advance(state => state.actions.operations.some(row => row.id === certify.action));
  const records = graduated.operations.work.filter(row => row.id.startsWith('AEVO-E01-'));
  assert.equal(records.length, 10);
  assert.ok(records.every(row => row.minutes === 480));
  history.push(certify);
  advance(state => state.actions.operations.some(row => row.id === review.action));
  history.push(review);
  const ready = projectRun(history);
  assert.equal(ready.operations.trainingSiteReview.trainerProofId, 'AEVO-E01-PRUEFUNG');
  assert.equal(ready.operations.trainingSiteReview.ready, true);
  assert.equal(ready.operations.trainingSiteReview.premises, 'Werkstatt Sendling');
  const occupied = projectRun([...history, op('employee-hire-jonas')]);
  assert.equal(occupied.operations.trainingSiteReview.ready, false);
  assert.deepEqual((await importRun(await exportRun(history))).projection, ready);
  const enroll = op('employee-start-apprenticeship');
  assert.throws(() => projectRun([...history, enroll]), /Ausbildungsschritt/);
  advance(state => state.date.endsWith('-01'));
  assert.throws(() => projectRun([...history, op('employee-hire-jonas'), enroll]), /Ausbildungsschritt/);
  history.push(enroll);
  const contract = projectRun(history).operations.apprenticeship;
  assert.equal(contract.termMonths, 24);
  assert.throws(() => projectRun([...history, op('employee-hire-jonas')]), /freier Arbeitsplatz/);
  assert.throws(() => projectRun([...history, op('employee-confirm-apprenticeship-exam')]), /Ausbildungsschritt/);
  const start = Date.parse(projectRun(history).date + 'T00:00:00Z');
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 24);
  history.push(...Array((end - start) / 86_400_000).fill(clock));
  const trained = projectRun(history);
  assert.equal(trained.operations.apprenticeship.status, 'ended');
  assert.equal(trained.operations.apprenticeship.endedDay, trained.day);
  assert.equal(trained.operations.apprenticeship.examProof, undefined);
  assert.ok(trained.actions.operations.some(row => row.id === 'employee-hire-jonas'));
  const wages = trained.effects.filter(row => row.category === 'apprentice-wage');
  assert.deepEqual(wages.map(row => row.amount), [...Array(12).fill(120_000), ...Array(12).fill(130_000)]);
  for (const wage of wages) {
    assert.ok(isWorkday(wage.day));
    let next = wage.day + 1;
    while (!isWorkday(next)) next++;
    const period = isoDay(wage.day).slice(0, 7);
    assert.notEqual(isoDay(next).slice(0, 7), period);
    assert.equal(trained.closes.find(row => row.period === period).apprenticeWageCents, wage.amount);
  }
  assert.equal(trained.operations.apprenticeship.schoolDays > 0, true);
  assert.equal(trained.operations.apprenticeship.practiceDays > 0, true);
  assert.ok(trained.operations.work.some(row => row.kind === 'apprentice-supervision' && row.minutes === 60));
  history.push(op('employee-confirm-apprenticeship-exam'));
  const passed = projectRun(history);
  assert.equal(passed.operations.apprenticeship.status, 'completed');
  assert.deepEqual((await importRun(await exportRun(history))).projection, passed);
});

test('V13-I20: beide Ausbildungsphasen bleiben mit ihrem Lernnachweis im gemeinsamen Spielstand', async () => {
  const ids = ['probation-six-months', 'probation-plan', 'plan-demo', 'conduct-first', 'review-probation',
    'delegate-limited', 'plan-second', 'conduct-second', 'document-second'];
  const decisions = [garageStart, ...ids.map(id => event('training-case', id))];
  const state = projectRun(decisions);
  assert.equal(state.trainingCase.complete, true);
  assert.equal(state.trainingCase.outcome.learnerMinutes, 80);
  assert.equal(state.trainingCase.evidence[0].accepted, false);
  assert.deepEqual(state.balances, projectRun([garageStart]).balances);
  assert.deepEqual((await importRun(await exportRun(decisions))).projection, state);
});

test('V13-I20: Projektfreigabe beansprucht echte Betriebszeit und bewahrt den Auftragsbezug', async () => {
  const orderId = 'O001';
  const start = event('project-case-start', orderId);
  assert.throws(() => projectRun([garageStart, start]), /offenen Fertigungsauftrag/);
  const opening = [garageStart, clock, clock, clock, event('operations', 'order-O001-offer-value'),
    clock, clock, clock, start];
  const execute = event('project-case', 'project-execute');
  assert.throws(() => projectRun([...opening, execute]), /nicht verfügbar/);
  const agenda = [...opening, ...['agenda', 'compare', 'minutes'].map(id => event('project-case', id))];
  const before = [...agenda, event('project-case', 'present-board')];
  const history = [...before, execute];
  const state = projectRun(history);
  const time = state.operations.work.find(row => row.id === state.projectCase.workId);
  assert.equal(state.projectCase.orderId, orderId);
  assert.deepEqual([time.orderId, time.employeeId, time.day, time.minutes], [orderId, 'E01', state.day, 40]);
  assert.deepEqual(state.balances, projectRun(before).balances);
  assert.throws(() => projectRun([...history, execute]), /nicht verfügbar/);
  assert.deepEqual((await importRun(await exportRun(history))).projection, state);
  assert.throws(() => projectRun([...before, clock, clock, execute]), /verfügbare Minuten/);
  const reworked = projectRun([...agenda, event('project-case', 'present-team'), execute]);
  assert.equal(reworked.operations.work.find(row => row.id === reworked.projectCase.workId).minutes, 25);
  assert.ok(reworked.projectCase.summary.some(line => line.includes('Kostenklärung')));
  assert.match(reworked.projectCase.evidence.at(-1).detail, /Freigabe bleibt offen/);
});
