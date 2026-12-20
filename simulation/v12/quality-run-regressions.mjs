import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';
import { caseDefinitions } from './cases.mjs';
import { extraCases } from './quality-case-data.mjs';
import { completeQuestions } from './catalog.mjs';
import { projectStudy } from './study.mjs';
import { competencyEvidence, competencyGaps } from './competency-links.mjs';

const cases = action => ({ domain: 'cases', action });
const exam = action => ({ domain: 'exam', action });
const study = action => ({ domain: 'study', action });
const draw = (mode = 'rotation', subject = 'logistik', tier = 'basic') => ({ type: 'draw', mode, subject, tier });
const start = exam({ type: 'start', id: 'wbq-vwl' });
const variant = exam({ type: 'select-variant', variant: 'b' });
const opened = [cases('case-start-supply'), cases('case-profile-stress'), cases('case-choose-express'), cases('case-choose-advance'), cases('case-advance-day')];
const drawn = study(draw());
const selected = projectRun([drawn]).study.active.questionId;

test('Kompetenzmatrix weist zweimal 40 konkrete Kontexte und meldet tatsächlich fehlende Bezüge', () => {
  assert.equal(competencyEvidence.length, 40);
  assert.deepEqual(competencyGaps(), []);
  assert.deepEqual(competencyGaps([{ ...competencyEvidence[0], applications: [] }]),
    [{ id: competencyEvidence[0].id, contextGap: 2, sourceMissing: false }]);
});

test('Pool liefert jede Frage vor erneuter Ziehung und fokussiert bei Fehlern auf dieselbe Kompetenz', () => {
  const subject = 'logistik';
  const pool = completeQuestions.filter(row => row.areaId === subject && row.difficulty === 'basic');
  const history = [];
  const used = new Set();
  for (let turn = 0; turn < pool.length; turn++) {
    history.push(draw());
    const row = projectStudy(history).active;
    assert.ok(!used.has(row.questionId));
    used.add(row.questionId);
    const question = pool.find(item => item.id === row.questionId);
    history.push({ type: 'answer', id: row.questionId, option: question.correct });
  }
  assert.equal(used.size, pool.length);
  assert.ok(used.has(projectStudy([...history, draw()]).active.questionId));
  const baseline = projectStudy([draw('rotation', 'all', 'all')]).active;
  const target = completeQuestions.find(row => row.id !== baseline.questionId && row.areaId === 'logistik' && row.difficulty === 'transfer');
  const error = { type: 'answer', id: projectStudy([draw('rotation', 'logistik', 'transfer')]).active.questionId, option: 0 };
  const incorrect = completeQuestions.find(row => row.id === error.id);
  error.option = (incorrect.correct + 1) % incorrect.options.length;
  assert.ok(target);
  const challenge = projectStudy([draw('rotation', 'logistik', 'transfer'), error, draw('weakness', 'all', 'all')]).active;
  assert.equal(completeQuestions.find(item => item.id === challenge.questionId).competenceId, incorrect.competenceId);
  const transfer = projectStudy([draw('transfer', 'all', 'all')]).active;
  assert.equal(completeQuestions.find(item => item.id === transfer.questionId).difficulty, 'transfer');
  const success = { ...error, option: incorrect.correct };
  const advanced = projectStudy([draw('rotation', 'logistik', 'transfer'), success, draw('transfer', 'all', 'all')]).active;
  assert.equal(completeQuestions.find(item => item.id === advanced.questionId).competenceId, incorrect.competenceId);
});

for (const [index, [id, model]] of Object.entries({ ...caseDefinitions, ...extraCases }).entries()) {
  test('Qualitätslauf ' + id + ' mit gemeinsamem Wiederanlauf', async () => {
    const history = [exam({ type: 'select-variant', variant: index % 2 ? 'b' : 'a' }), start,
      exam({ type: 'tick', minutes: 1 }), study(draw('transfer', 'all', 'all')),
      cases('case-start-' + id), cases('case-profile-stress'),
      ...model.steps.map((options, step) => cases('case-choose-' + options[(index + step) % options.length].id)),
      cases('case-advance-day')];
    const before = projectRun(history);
    assert.ok(before.cases.blocked);
    assert.ok(before.exam.active);
    const restored = await importRun(await exportRun(history));
    assert.deepEqual(restored.projection, before);
    const resume = [...restored.events];
    for (let turn = 0; turn < 12 && !projectRun(resume).cases.outcome; turn++) {
      const flow = projectRun(resume).cases;
      resume.push(cases(flow.views.cases.actions[0].id));
    }
    const closed = projectRun(resume);
    assert.equal(closed.cases.outcome.planActual.length, 4);
    assert.equal(closed.exam.active, true);
    assert.equal(closed.study.active.mode, 'transfer');
    assert.deepEqual((await importRun(await exportRun(resume))).projection, closed);
  });
}

const boundaries = [
  ['Zweites Störprofil', [cases('case-start-supply'), cases('case-profile-stress')], cases('case-profile-stress'), /nicht verfügbar/],
  ['Profil nach Geschäftsentscheidung', [cases('case-start-supply'), cases('case-choose-express')], cases('case-profile-stress'), /nicht verfügbar/],
  ['Zweiter Fallstart', [cases('case-start-export')], cases('case-start-maintenance'), /nicht verfügbar/],
  ['Fremder Antworttyp im ausgewählten Fall', opened, cases('case-answer-followup-transfer-check-a'), /nicht verfügbar/],
  ['Variantenwechsel in aktiver Zeitprüfung', [variant, start], exam({ type: 'select-variant', variant: 'a' }), /nicht verfügbar/],
  ['Wechsel der Aufgabenfolge in aktiver Zeitprüfung', [variant, start], exam({ type: 'select-order', order: 'alternative' }), /nicht verfügbar/],
  ['Mündliche Übung vor der schriftlichen', [variant, start], exam({ type: 'release-oral' }), /nicht verfügbar/],
  ['Neustart mitten in der Prüfung', [variant, start], exam({ type: 'restart-attempt' }), /nicht verfügbar/],
  ['Zweiter Lernzug ohne Antwort', [drawn], study(draw()), /Trainingsauswahl/],
  ['Antwort für fremde Lernfrage', [drawn], study({ type: 'answer', id: 'unbekannt', option: 0 }), /nicht verfügbar/],
  ['Antwortposition außerhalb der Lernfrage', [drawn], study({ type: 'answer', id: selected, option: 12 }), /ungültig/],
  ['Unpassende Stufe für Transferpfad', [drawn, study({ type: 'answer', id: selected, option: 0 })],
    study(draw('transfer', 'logistik', 'basic')), /Trainingsauswahl/],
];
for (const [label, history, extra, reason] of boundaries) {
  test(label, () => {
    const before = projectRun(history);
    assert.throws(() => projectRun([...history, extra]), reason);
    assert.deepEqual(projectRun(history), before);
  });
}

test('Ein Wechsel des Lernpfads wiederholt keine Frage aus demselben offenen Pool', () => {
  const opening = draw('rotation', 'logistik', 'transfer');
  const first = projectStudy([opening]).active.questionId;
  const second = projectStudy([opening, { type: 'answer', id: first, option: 0 },
    draw('weakness', 'logistik', 'transfer')]).active.questionId;
  assert.notEqual(first, second);
});
