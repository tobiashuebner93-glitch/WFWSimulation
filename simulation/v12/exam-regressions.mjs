import { test } from 'node:test';
import assert from 'node:assert/strict';
import { competencyMatrix, examProfile, projectExam } from './exam.mjs';

const start = () => ({ type: 'start' });
const submit = () => ({ type: 'submit' });
const answer = (id, value) => ({ type: 'answer', id, value });
const assess = (id, value) => ({ type: 'written-assessment', id, value });
const release = { type: 'release-oral' };

const passingWritten = [
  start(), answer('VWL-1', 20), answer('VWL-2', 'W-A1'), submit(),
  start(), answer('RW-1', 25), answer('RW-2', 'W-B1'), submit(),
  start(), answer('RE-1', 'W-C2'), answer('RE-2', 'Neuer Antrag, erneut entscheiden.'), submit(),
  start(), answer('UF-1', 30), answer('UF-2', 'Schichtleitung, Kontrolle in zwei Wochen.'), submit(),
  start(), answer('HQ-1-N', 260), answer('HQ-1-T', 'Zehn Teile und 60 Minuten fehlen.'),
  answer('HQ-2-B', 'HQ-C'), answer('HQ-2-T', 'Versand bestätigt morgen die Übergabe.'), submit(),
];

test('Vier WBQ- und fünf HQ-Felder mit allen 40 normierten Inhalten', () => {
  assert.deepEqual(competencyMatrix.map(field => field.competencies.length), [4, 5, 2, 3, 4, 5, 5, 5, 7]);
  const competencies = competencyMatrix.flatMap(field => field.competencies);
  assert.equal(new Set(competencies.map(row => row.id)).size, 40);
  assert.ok(competencies.every(row => /Nr\. \d+ WFachwPrV/.test(row.source) &&
    competencyMatrix.some(field => field.id === row.catalogSubjectId)));
  assert.deepEqual(examProfile.official.wbqMinimumMinutes, [60, 90, 60, 90]);
  assert.deepEqual(examProfile.official.hqWrittenTargetMinutes, [480, 510]);
  assert.deepEqual(examProfile.official.hqWrittenEqualWeights, [50, 50]);
  assert.deepEqual(examProfile.official.overallWeights, { wbq: 25, writtenHQ: 50, oralHQ: 25 });
});

test('Zeitablauf gibt verbindlich ab, Belege sind vorher zugänglich und Lösungen fehlen', () => {
  const events = [start(), answer('VWL-1', 20), { type: 'tick', minutes: 3 }];
  const open = projectExam(events);
  assert.equal(open.remainingMinutes, 2);
  assert.equal(open.evidence[0].id, 'W-A1');
  assert.equal(open.debrief.length, 0);
  assert.ok(open.tasks.every(row => !Object.hasOwn(row, 'expected') && !Object.hasOwn(row, 'solution')));
  const expired = [...events, { type: 'tick', minutes: 2 }];
  const closed = projectExam(expired);
  assert.equal(closed.stage, 'wbq-rw');
  assert.equal(closed.active, false);
  assert.equal(closed.debrief[0].reason, 'Zeit abgelaufen');
  assert.equal(closed.debrief[0].autoPoints, 2);
  assert.ok(closed.debrief[0].criteria.every(row => row.rubric.length && row.solution && row.proofIds.length && row.transfer));
  assert.throws(() => projectExam([...expired, answer('VWL-2', 'W-A1')]), /nicht verfügbar/);
  assert.deepEqual(projectExam(JSON.parse(JSON.stringify(expired))), closed);
});

test('HQ ist erst nach WBQ erreichbar und mündliche Freigabe erfordert alle erfolgreichen schriftlichen Abschnitte', () => {
  assert.throws(() => projectExam([{ type: 'start', id: 'hq-written' }]), /nicht verfügbar/);
  const awaiting = projectExam(passingWritten);
  assert.deepEqual(awaiting.debrief.map(row => row.id), ['wbq-vwl', 'wbq-rw', 'wbq-recht', 'wbq-uf', 'hq-written']);
  assert.equal(awaiting.debrief.at(-1).maxPoints, 8);
  assert.equal(awaiting.pendingAssessment.length, 3);
  assert.throws(() => projectExam([...passingWritten, release]), /erfolgreiche Bewertungen/);
  const assessed = [...passingWritten, assess('wbq-recht', 100), assess('wbq-uf', 100), assess('hq-written', 100)];
  const completedEvents = [...assessed, release, start(), submit(), start(),
    answer('M-P', 'Ausgangslage, Zuständigkeit und Kontrolle.'), answer('M-G', 'Beide Rollen hören und Kapazitätslücke lösen.'), submit()];
  const completed = projectExam(completedEvents);
  assert.equal(completed.complete, true);
  assert.equal(completed.debrief.at(-1).pendingPoints, 6);
  assert.deepEqual(projectExam(JSON.parse(JSON.stringify(completedEvents))), completed);
});

test('Leere Freitextantworten erhalten bei Abgabe null Punkte ohne Selbstbewertung', () => {
  const submitted = projectExam(passingWritten.filter(event => event.id !== 'RE-2'));
  const law = submitted.debrief.find(row => row.id === 'wbq-recht');
  assert.equal(law.criteria.find(row => row.id === 'RE-2').points, 0);
  assert.equal(law.pendingPoints, 0);
  assert.throws(() => projectExam([...passingWritten.filter(event => event.id !== 'RE-2'), assess('wbq-recht', 100)]),
    /widerspricht den feststehenden Teilpunkten/);
});

const selectVariant = variant => ({ type: 'select-variant', variant });
const selectOrder = order => ({ type: 'select-order', order });
const restart = { type: 'restart-attempt' };
const completedA = [...passingWritten,
  assess('wbq-recht', 100), assess('wbq-uf', 100), assess('hq-written', 100),
  release, start(), submit(), start(),
  answer('M-P', 'Ausgangslage, Zuständigkeit und Kontrolle.'),
  answer('M-G', 'Rollen und Kapazitätslücke lösen.'),
  answer('M-G2', 'Versandbeleg prüfen, Rolle erfragen, nächsten Pilot messen.'), submit()];
const writtenB = [
  start(), answer('B-VWL-1', 20), answer('B-VWL-2', 'B-W-A1'), submit(),
  start(), answer('B-RW-1', 28), answer('B-RW-2', 'B-W-B1'), submit(),
  start(), answer('B-RE-1', 'B-W-C2'), answer('B-RE-2', 'Neuer Antrag, Materialbedarf prüfen.'), submit(),
  start(), answer('B-UF-1', 25), answer('B-UF-2', 'Schichtleitung bestätigt den Prüfstatus, Stichprobe nach zwei Wochen.'), submit(),
  start(), answer('B-HQ-1-N', 460), answer('B-HQ-1-T', 'Sechs Teile kaufen und Prüfzeit reservieren.'),
  answer('B-HQ-2-N', 550), answer('B-HQ-2-T', 'Wareneingang und Montage melden Stand an die Schichtleitung.'), submit(),
];
const completedB = [...writtenB, assess('wbq-recht', 100), assess('wbq-uf', 100), assess('hq-written', 100),
  release, start(), submit(), start(),
  answer('B-M-P', 'Zentrale Freigabe und Stichprobe vorschlagen.'),
  answer('B-M-G1', 'Vor 14 Uhr einen bestätigten Ersatzkanal nutzen.'),
  answer('B-M-G2', 'Termine und vollständige Übergaben getrennt messen.'), submit()];

test('O3: zwei vollständige Varianten mit gleichen Übungsbudgets, Rubriken und zwei Nachfragen', () => {
  const versions = [completedA, completedB].map((path, i) => projectExam([selectVariant(i ? 'b' : 'a'), ...path]));
  for (const outcome of versions) {
    assert.equal(outcome.complete, true);
    assert.deepEqual(outcome.debrief.map(row => row.id), ['wbq-vwl', 'wbq-rw', 'wbq-recht', 'wbq-uf', 'hq-written', 'oral']);
    assert.deepEqual(outcome.debrief.map(row => row.maxPoints), [4, 4, 4, 4, 8, 9]);
    assert.equal(outcome.debrief.at(-1).criteria.filter(row => row.prompt.startsWith('Fachgespräch')).length, 2);
    assert.equal(outcome.debrief.at(-1).criteria.filter(row => row.prompt.startsWith('Präsentation')).length, 1);
    assert.equal(outcome.pendingAssessment[0].eventType, 'oral-assessment');
  }
  assert.notDeepEqual(versions[0].debrief[4].evidence, versions[1].debrief[4].evidence);
  for (const [i, path] of [completedA, completedB].entries()) {
    const prefix = [selectVariant(i ? 'b' : 'a'), ...path.slice(0, -4)];
    assert.equal(projectExam(prefix).remainingMinutes, 10);
  }
});

test('O3: Reihenfolge lässt Aufgaben anders erscheinen und Bewertungsreihenfolge stabil', () => {
  const standard = [selectVariant('b'), start()];
  const reordered = [selectVariant('b'), selectOrder('alternative'), start()];
  assert.deepEqual(projectExam(reordered).tasks.map(row => row.id), projectExam(standard).tasks.map(row => row.id).reverse());
  assert.deepEqual(projectExam([selectVariant('b'), ...completedB]).debrief,
    projectExam([selectVariant('b'), selectOrder('alternative'), ...completedB]).debrief);
  assert.throws(() => projectExam([...standard, selectVariant('a')]), /aktuellen Abschnitt nicht verfügbar/);
  assert.throws(() => projectExam([...standard, restart]), /aktuellen Abschnitt nicht verfügbar/);
});

test('O4: nachvollziehbarer Folgefehler schützt nur die getrennte, korrekt fortgeführte Rechnung', () => {
  const path = [selectVariant('b'), ...writtenB].map(event =>
    event.id === 'B-HQ-1-N' ? { ...event, value: 420 } :
      event.id === 'B-HQ-2-N' ? { ...event, value: 510 } : event);
  const assessment = projectExam(path).debrief.at(-1).criteria;
  assert.equal(assessment.find(row => row.id === 'B-HQ-1-N').points, 0);
  assert.equal(assessment.find(row => row.id === 'B-HQ-2-N').points, 2);
  assert.match(assessment.find(row => row.id === 'B-HQ-2-N').feedback, /Zwischenwert/);
  const inconsistent = path.map(event => event.id === 'B-HQ-2-N' ? { ...event, value: 500 } : event);
  assert.equal(projectExam(inconsistent).debrief.at(-1).criteria.find(row => row.id === 'B-HQ-2-N').points, 0);
  const direct = path.map(event => event.id === 'B-HQ-2-N' ? { ...event, value: 550 } : event);
  assert.equal(projectExam(direct).debrief.at(-1).criteria.find(row => row.id === 'B-HQ-2-N').points, 2);
});

test('O4: Beispielantworten kalibrieren alle freien Aufgaben erst nach der Abgabe', () => {
  for (const [i, path] of [completedA, completedB].entries()) {
    const select = selectVariant(i ? 'b' : 'a');
    const before = projectExam([select, ...path.slice(0, -1)]);
    assert.ok(before.tasks.every(row => !Object.hasOwn(row, 'calibration')));
    const after = projectExam([select, ...path]);
    for (const criterion of after.debrief.flatMap(row => row.criteria).filter(row => row.kind === 'text')) {
      assert.deepEqual(criterion.calibration.map(row => row.points), [criterion.maxPoints, 1, 0]);
      assert.ok(criterion.calibration.every(row => row.sample.length));
    }
  }
});

test('O4: zwei Versuche vergleichen auch bei Variantenwechsel und weisen offene Bewertungen aus', () => {
  const history = [selectVariant('a'), ...completedA, { type: 'oral-assessment', id: 'oral', value: 89 },
    restart, selectVariant('b'), ...completedB];
  const pending = projectExam(history);
  assert.equal(pending.attempts.length, 1);
  assert.equal(pending.attemptComparison.rows.length, 6);
  assert.equal(pending.attemptComparison.rows.find(row => row.id === 'oral').deltaPercent, null);
  assert.equal(pending.attemptComparison.provisional, true);
  const events = [...history, { type: 'oral-assessment', id: 'oral', value: 100 }];
  const outcome = projectExam(events);
  assert.equal(outcome.attemptComparison.rows.find(row => row.id === 'oral').deltaPercent, 11);
  assert.equal(outcome.attemptComparison.provisional, false);
  assert.deepEqual(projectExam(JSON.parse(JSON.stringify(events))), outcome);
  assert.throws(() => projectExam([...events, { type: 'oral-assessment', id: 'oral', value: 90 }]), /bereits abgeschlossen/);
});
