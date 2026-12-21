import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { leadershipQualityScenario } from './leadership-cycle.mjs';
import { organizationEvent } from './organization.mjs';
import { LEGAL_FORM_QUALITY_CASES } from './legal-forms.mjs';
import { exportLeadershipRun, importLeadershipRun, projectLeadershipRun } from './leadership-run.mjs';

const jan = '2027-01';
const cycle = event => ({ domain: 'cycle', event });
const org = (id, action) => ({ domain: 'organization:' + id, event: organizationEvent(action) });
const form = (caseId, optionId) => ({ domain: 'forms', event: { caseId, optionId } });
const configuration = cycle({ type: 'configure', horizon: 6 });
const plan = cycle({ type: 'plan', period: jan, choiceId: 'delivery' });
const close = cycle({ type: 'close', period: jan });
const blocked = form('gmbh-co-kgaa', 'komplementaerin-vertritt-beide');
const allowed = form('gmbh-co-kgaa', 'aufsichtsrat-vertritt');

function rejectsTransition(prior, event, message) {
  const snapshot = projectLeadershipRun(prior);
  assert.throws(() => projectLeadershipRun([...prior, event]), message);
  assert.deepEqual(projectLeadershipRun(prior), snapshot);
}

test('O7-01 · Freigabe durch unzuständige Person bleibt gesperrt', () => {
  const domain = action => org('organization', action);
  const old = projectLeadershipRun([domain('central'), domain('report-absence')]).organization.organization;
  const next = projectLeadershipRun([domain('central'), domain('report-absence'), domain('wrong-approval')]).organization.organization;
  assert.deepEqual(next.tasks, old.tasks);
  assert.equal(next.evidence.at(-1).id, 'SPERRE-620');
});

test('O7-02 · Monatsabschluss ohne Plan', () => rejectsTransition([configuration], close, /Monat|Maßnahme/));
test('O7-03 · Import mit manipuliertem Hash', async () => {
  const data = JSON.parse(await exportLeadershipRun([plan]));
  data.events.push(close);
  await assert.rejects(importLeadershipRun(JSON.stringify(data)), /Integritätsprüfung/);
});
test('O7-04 · Organvertragskollision bleibt abgewiesen', async () => {
  const persisted = await importLeadershipRun(await exportLeadershipRun([blocked, allowed]));
  assert.deepEqual(persisted.projection.forms.entries.map(row => row.allowed), [false, true]);
});
test('O7-05 · Duplicate Rechtsformentscheidung mit neu berechnetem Hash', async () => {
  const { integrityFingerprint, ...data } = JSON.parse(await exportLeadershipRun([blocked]));
  data.events.push(blocked);
  await assert.rejects(importLeadershipRun(JSON.stringify({
    ...data, integrityFingerprint: await fingerprintV4Json(data),
  })), /bereits belegt/);
});
test('O7-06 · Unvollständige Übergabe sperrt bis zum Reparaturnachweis', () => {
  const domain = action => org('organization-quality', action);
  const initial = ['central', 'machine-absence', 'incomplete-handoff'].map(domain);
  assert.equal(projectLeadershipRun(initial).organization['organization-quality'].comparison.length, 0);
  rejectsTransition(initial, domain('verified-handoff'), /nicht zulässig/);
  const repaired = projectLeadershipRun([...initial, domain('repair-handoff')]).organization['organization-quality'];
  assert.equal(repaired.comparison[0].handoffErrors, 1);
});
test('O7-07 · Verfrühte Kompetenzvergabe', () => {
  const first = [org('training', 'book-course')];
  rejectsTransition(first, org('training', 'certify-training'), /nicht zulässig/);
  assert.deepEqual(projectLeadershipRun(first).organization.training.competencies, ['Materialtransport']);
});
test('O7-08 · Hinter falsche Rechtsform gestellte Option', () =>
  rejectsTransition([blocked], form('eg', 'aufsichtsrat-vertritt'), /gehört nicht/));
test('O7-09 · Unbekannte Spielstandversion wird abgewiesen', async () => {
  const data = JSON.parse(await exportLeadershipRun([]));
  data.rulesVersion = 'V6-LEADERSHIP-99';
  await assert.rejects(importLeadershipRun(JSON.stringify(data)), /Regelversion/);
});
test('O7-10 · Fehlende Prüfdaten ergeben keine scheinbare Nullquote', () => {
  const extended = [configuration, ...leadershipQualityScenario.periods.flatMap(period => [
    cycle({ type: 'plan', period, choiceId: 'delivery' }),
    cycle({ type: 'close', period }),
    cycle({ type: 'review', period, followUpId: 'control', hypothesisId: 'defects' }),
  ])];
  const result = projectLeadershipRun(extended).cycle;
  assert.equal(result.cycles[3].actual.reworkPct, null);
  assert.equal(result.cycles[3].diagnostics.reworkPct.code, 'missing-input');
});
test('O7-11 · Periodenwechsel überspringt keinen Monatsabschluss', () =>
  rejectsTransition([configuration, plan], cycle({ type: 'plan', period: '2027-02', choiceId: 'delivery' }), /Monat/));
test('O7-12 · Ungültige Stellvertretung bringt keine neue Zuteilung', () => {
  const start = [org('organization', 'central')];
  rejectsTransition(start, org('organization', 'activate-backup'), /nicht zulässig/);
});

test('O5 · Zwölf belegte Rechtsformentscheidungen und beide Vergleichsfälle bleiben nach Restore stabil', async () => {
  const verified = [
    form('ag', 'kapital-korrigieren'), form('eg', 'mitgliedschaft-belegen'),
    form('kgaa', 'satzung-notariell-feststellen'), allowed,
    ...LEGAL_FORM_QUALITY_CASES.map(item => form(item.id, 'geordnet')),
  ];
  const denied = LEGAL_FORM_QUALITY_CASES.map(item => form(item.id, 'abweichend'));
  const all = [...verified, ...denied];
  const save = await exportLeadershipRun(all);
  const restored = await importLeadershipRun(save);
  assert.equal(restored.projection.forms.entries.filter(row => row.allowed).length, 12);
  assert.equal(restored.projection.forms.entries.filter(row => !row.allowed).length, 8);
  assert.deepEqual(restored.projection.forms, projectLeadershipRun(all).forms);
  assert.equal(await exportLeadershipRun(restored.events), save);
  assert.deepEqual(LEGAL_FORM_QUALITY_CASES.filter(item => item.comparison === 'organvertrag').map(item => item.formId), ['ag', 'eg']);
  assert.deepEqual(LEGAL_FORM_QUALITY_CASES.filter(item => item.comparison === 'materialbestellung').map(item => item.formId), ['ag', 'eg', 'kgaa', 'gmbh-co-kgaa']);
});
