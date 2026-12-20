import test from 'node:test';
import assert from 'node:assert/strict';
import { projectTeam as project } from './team.mjs';

export const standardStart = ['team-standard', 'handover-structured'];
export const mixedStart = ['team-mixed', 'handover-structured'];
export const feedback = ['observe', 'prepare', 'talk-feedback', 'advance', 'advance', 'follow-up'];
export const moderated = ['hear', 'mediate', 'settle'];
export const pilot = ['agenda', 'compare', 'minutes', 'present-board', 'project-execute'];

test('M1 · zwei Teamprofile und Übergabewege ändern Qualitäts- und Kapazitätsbilanz', () => {
  const ordinary = project(standardStart);
  const mixed = project(mixedStart);
  const oral = project(['team-mixed', 'handover-oral']);
  assert.equal(ordinary.metrics.shiftMinutes, 462);
  assert.equal(mixed.metrics.shiftMinutes, 422);
  assert.equal(oral.metrics.shiftMinutes, 394);
  assert.equal(mixed.handover.issues, 1);
  assert.equal(oral.handover.issues, 5);
  assert.equal(new Set([mixed.handover.responsible, mixed.handover.receiver]).size, 2);
  assert.ok(mixed.views.cooperation.evidence.some(row => row.id === 'V11-UEBERGABE'));
  assert.throws(() => project([...mixedStart, 'handover-oral']), /nicht verfügbar/);
});

test('M2 · Gespräch aus belegter Beobachtung, Soll/Ist erst zum Follow-up', () => {
  const start = [...standardStart, 'observe', 'prepare'];
  assert.throws(() => project([...start, 'talk-feedback', 'follow-up']), /nicht verfügbar/);
  const guided = project([...standardStart, ...feedback]);
  const instruction = project([...start, 'talk-instruction', 'advance', 'advance', 'follow-up']);
  assert.equal(guided.metrics.checkedDocuments, 4);
  assert.equal(instruction.metrics.checkedDocuments, 3);
  assert.match(guided.views.talk.evidence.at(-1).detail, /Soll 4\/4, Ist 4\/4/);
  assert.ok(guided.metrics.minutesCommitted > instruction.metrics.minutesCommitted);
});

test('M3 · Moderation und Weisung haben prüfbare verschiedene Folgen', () => {
  const agreement = project([...standardStart, ...moderated]);
  const escalated = project([...standardStart, 'hear', 'direct', 'escalate']);
  assert.equal(agreement.conflict.stage, 'settled');
  assert.equal(escalated.conflict.stage, 'escalated');
  assert.equal(agreement.metrics.scheduledOrders, 2);
  assert.equal(escalated.metrics.scheduledOrders, 1);
  assert.throws(() => project([...standardStart, 'hear', 'direct', 'settle']), /nicht verfügbar/);
});

test('M4 · Entwicklung kostet Geld und Zeit, vier Kompetenzwerte steigen erst nach Praxisnachweis', () => {
  const mentor = [...standardStart, 'development-mentoring'];
  const course = [...standardStart, 'development-course'];
  const planned = project(mentor);
  assert.deepEqual(planned.skills, [55, 45, 54, 60]);
  assert.equal(planned.metrics.developmentCents, 6000);
  assert.equal(project(course).metrics.developmentCents, 14000);
  assert.equal(project(course).metrics.minutesCommitted, 150);
  assert.throws(() => project([...course, 'advance', 'advance', 'development-verify']), /nicht verfügbar/);
  const result = project([...mentor, 'advance', 'advance', 'development-verify']);
  assert.deepEqual(result.skills, [62, 55, 58, 63]);
  assert.ok(result.views.development.evidence.some(row => row.id === 'V11-KOMP'));
});

test('M6 · Projektagenda, Entscheidungsprotokoll und zielgruppengerechte Freigabe', () => {
  const approved = project([...mixedStart, ...pilot]);
  const resubmitted = project([...mixedStart, ...pilot.slice(0, 3), 'present-team', 'project-execute']);
  assert.equal(approved.project.stage, 'running');
  assert.equal(resubmitted.project.stage, 'resubmitted');
  assert.equal(approved.metrics.scheduledOrders, 1);
  assert.equal(resubmitted.metrics.scheduledOrders, 0);
  assert.equal(approved.metrics.minutesCommitted - resubmitted.metrics.minutesCommitted, 15);
  assert.throws(() => project([...mixedStart, 'agenda', 'present-team']), /nicht verfügbar/);
});

test('M8 · integrierte Teamfolgen und Ausbildungsaufwand bleiben deterministisch', () => {
  const path = [...mixedStart, ...feedback, ...moderated, ...pilot, 'development-mentoring', 'advance', 'advance', 'development-verify'];
  const base = project(path);
  const integrated = project(JSON.parse(JSON.stringify(path)), { trainingMinutes: 45 });
  assert.equal(integrated.metrics.totalMinutesCommitted, base.metrics.minutesCommitted + 45);
  assert.deepEqual(integrated.views.cooperation.evidence, base.views.cooperation.evidence);
  assert.equal(integrated.metrics.scheduledOrders, 3);
});
