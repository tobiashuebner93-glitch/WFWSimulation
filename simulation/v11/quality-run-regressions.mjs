import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const team = (...actions) => actions.map(action => ({ domain: 'qualityTeam', action }));
const training = (...actions) => actions.map(action => ({ domain: 'qualityTraining', action }));
const learning = (...actions) => actions.map(action => ({ domain: 'qualityLearning', action }));
const first = ['probation-plan', 'plan-demo', 'conduct-first'];
const delegation = [...first, 'review-probation', 'delegate-limited'];
const completeTraining = [...delegation, 'plan-second', 'conduct-second', 'document-second'];
const completeLearning = ['start-quality', 'q-identify-limits', 'q-coach-pilot', 'q-retain-supervision'];

const boundaries = [
  ['Schicht der Montage kann nicht zweimal übernommen werden', team('handover-assembly-structured'), team('handover-assembly-oral')],
  ['Gespräch kann in derselben Woche nicht nachgeprüft werden', team('talk-inspection-feedback'), team('review-inspection')],
  ['Förderplan ohne verstrichene Zeit nicht bewerten', team('plan-nina-technical'), team('verify-nina')],
  ['Pilot kann ohne vorangehende Agenda nicht präsentiert werden', team('handover-quality-structured'), team('project-a-brief')],
  ['Dieselbe Fördermaßnahme kann nicht doppelt gebucht werden', team('plan-nina-technical'), team('plan-nina-technical')],
  ['Probezeitplan kann nach Festlegung nicht überschrieben werden', training('probation-plan'), training('probation-six-months')],
  ['Lernerfolg kann vor der zweiten Durchführung nicht dokumentiert werden', training(...delegation, 'plan-second'), training('document-second')],
  ['Verantwortung kann nach Freigabe des begrenzten Übungsteils nicht übertragen werden', training(...delegation), training('delegate-responsibility')],
  ['Nachgewiesene Unterweisung kann nicht wiederholt gebucht werden', training(...completeTraining), training('document-second')],
  ['Lernentscheidung erfordert vorherige Diagnose', learning('start-quality'), learning('q-coach-pilot')],
  ['Zweiter Pilot kann nach erster Auswahl nicht stillschweigend umgesetzt werden', learning(...completeLearning.slice(0, 3)), learning('q-present-pilot')],
];
const expectedCause = {
  qualityTeam: /^Diese Teamentscheidung ist im aktuellen Stand nicht verfügbar\.$/,
  qualityTraining: /^Diese Ausbildungsentscheidung ist noch nicht verfügbar\.$/,
  qualityLearning: /^Diese Lernentscheidung ist nicht verfügbar\.$/,
};
for (const [label, before, extra] of boundaries) {
  test(label, () => {
    const saved = projectRun(before);
    assert.throws(() => projectRun([...before, ...extra]), { message: expectedCause[extra[0].domain] });
    assert.deepEqual(projectRun(before), saved);
  });
}

test('Manipulierter Qualitätsstand wird selbst bei gültiger Ersatzentscheidung erkannt', async () => {
  const saved = JSON.parse(await exportRun(training(...first)));
  saved.events[1].action = 'plan-coach';
  await assert.rejects(() => importRun(JSON.stringify(saved)), { message: /^Die Integritätsprüfung des V5-Spielstands ist fehlgeschlagen\.$/ });
});

const people = ['nina', 'aylin', 'oskar', 'noah'];
const subjects = ['inspection', 'ownership', 'delivery'];
const conflicts = ['deadline', 'responsibility', 'roster'];
function operations(alternative, fallback, format) {
  return team(
    ...['assembly', 'quality', 'service'].map(id => 'handover-' + id + '-structured').slice(0, format ? 3 : 1),
    ...subjects.map(id => 'talk-' + id + '-' + (alternative ? 'instruction' : 'feedback')),
    ...conflicts.map(id => 'conflict-' + id + '-' + (alternative ? 'interest' : 'mediation')),
    ...people.flatMap(id => ['plan-' + id + '-technical', 'plan-' + id + '-social']),
    'agenda-a', 'project-a-brief', 'agenda-b', 'project-b-demo', 'advance-week',
    ...subjects.map(id => 'review-' + id), ...conflicts.map(id => 'resolve-' + id),
    'revise-a', 'revise-b', 'advance-week',
    ...(fallback ? ['apply-fallback'] : []), ...subjects.map(id => 'review-' + id),
    ...people.map(id => 'verify-' + id),
    'advance-week', 'advance-week', 'advance-week', 'advance-week',
  );
}
for (const [index, [alternative, fallback, format]] of [
  [false, false, false], [false, true, false], [true, false, false],
  [true, true, false], [false, true, true], [true, true, true],
].entries()) {
  test('Qualitätsverlauf ' + (index + 1) + ' über sechs Wochen mit Wiederanlauf', async () => {
    const path = operations(alternative, fallback, format);
    const events = [
      ...path.slice(0, 3), ...training(...completeTraining), ...path.slice(3, 10),
      ...learning(...completeLearning), ...path.slice(10),
    ];
    const split = Math.floor(events.length / 2);
    const restored = await importRun(await exportRun(events.slice(0, split)));
    const resumed = [...restored.events, ...events.slice(split)];
    const state = projectRun(resumed);
    assert.deepEqual(state, projectRun(events));
    assert.deepEqual((await importRun(await exportRun(resumed))).projection, state);
    assert.equal(state.qualityTeam.weeks.length, 6);
    assert.equal(state.qualityTeam.metrics.verifiedPrograms, 8);
    assert.equal(state.qualityTraining.outcome.complete, true);
    assert.equal(state.qualityTeam.metrics.trainingMinutes, state.qualityTraining.outcome.trainerMinutes);
    for (const week of state.qualityTeam.weeks) {
      assert.equal(week.netMinutes, week.nominalMinutes - week.absenceMinutes + week.recoveredMinutes -
        week.handoverMinutes - week.reworkMinutes - week.addedMinutes);
    }
    assert.equal(state.qualityTeam.weeks[2].recoveredMinutes, fallback ? 320 : 0);
  });
}
