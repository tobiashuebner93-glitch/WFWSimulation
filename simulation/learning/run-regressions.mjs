import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';

const cases = action => ({ domain: 'cases', action });
const exam = action => ({ domain: 'exam', action });
const begin = exam({ type: 'start', id: 'wbq-vwl' });
const right = exam({ type: 'answer', id: 'VWL-1', value: 20 });
const submit = exam({ type: 'submit' });
const start = (id, one, two) => ['case-start-' + id, 'case-choose-' + one, 'case-choose-' + two, 'case-advance-day'].map(cases);
const supply = start('supply', 'express', 'advance');

for (const [id, one, two] of [
  ['supply', 'express', 'advance'], ['expansion', 'rent', 'framework'], ['workshop', 'train', 'targeted'],
]) {
  test('Fachfall ' + id + ' mit Prüfungsabgabe, Tagesstopp und Wiederanlauf', async () => {
    const history = [begin, right, ...start(id, one, two)];
    const initial = projectRun(history);
    assert.ok(initial.cases.pendingEvent);
    assert.equal(initial.exam.remainingMinutes, 5);
    assert.equal(initial.exam.debrief.length, 0);
    const loaded = await importRun(await exportRun(history));
    assert.deepEqual(loaded.projection, initial);
    const resumed = [...loaded.events, submit];
    for (let n = 0; n < 3; n++) {
      const flow = projectRun(resumed).cases;
      assert.ok(flow.pendingEvent);
      const answer = flow.views.cases.actions.find(action => action.id.startsWith('case-answer-'));
      resumed.push(cases(answer.id), cases('case-advance-day'));
    }
    const closed = projectRun(resumed);
    assert.ok(closed.cases.outcome);
    assert.equal(closed.cases.answered.length, 3);
    assert.equal(new Set(closed.cases.answered.map(row => row.eventId)).size, 3);
    assert.equal(closed.exam.debrief[0].autoPoints, 2);
    assert.deepEqual((await importRun(await exportRun(resumed))).projection, closed);
  });
}

const firstAnswer = cases(projectRun(supply).cases.views.cases.actions[0].id);
for (const [title, prefix, wrong, message] of [
  ['Tagessperre gilt bei offenem Katalogereignis', supply, cases('case-advance-day'), /nicht verfügbar/],
  ['Ereigniswirkung kann nicht erneut ausgelöst werden', [...supply, firstAnswer], firstAnswer, /nicht verfügbar/],
  ['Falscher Eingabetyp verändert die Prüfung nicht', [begin], exam({ type: 'answer', id: 'VWL-1', value: 'zwanzig' }), /Antwort passt nicht/],
  ['Nach abgegebener Arbeit bleibt die Antwort abgeschlossen', [begin, right, submit], right, /nicht verfügbar/],
  ['Schriftliche Vorbereitung kann nicht übersprungen werden', [begin], exam({ type: 'start', id: 'hq-written' }), /nicht verfügbar/],
  ['Zeitbudget kann nicht negativ werden', [begin], exam({ type: 'tick', minutes: 6 }), /nicht verfügbar/],
]) {
  test(title, () => {
    const before = projectRun(prefix);
    assert.throws(() => projectRun([...prefix, wrong]), message);
    assert.deepEqual(projectRun(prefix), before);
  });
}

test('Manipulation an einer gültigen Antwort bricht den Import ab', async () => {
  const damaged = JSON.parse(await exportRun([begin, right]));
  damaged.events[1].action.value = 19;
  await assert.rejects(() => importRun(JSON.stringify(damaged)), /Integritätsprüfung/);
});
