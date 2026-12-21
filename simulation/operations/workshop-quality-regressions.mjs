import { learningEvidence } from './learning-evidence.mjs';
import { learningTasks } from './methods.mjs';
import { qualityLearningTasks } from './methods-quality.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { exportWorkshop, importWorkshop, projectWorkshop } from './workshop-run.mjs';

const actions = (domain, ...ids) => ids.map(action => ({ domain, action }));
const ops = (...ids) => actions('operations', ...ids);
const licensing = (...ids) => actions('licenses', ...ids);
const documents = (...ids) => actions('knowledge', ...ids);
const prepare = documents('draft-setup', 'release-setup', 'draft-inspection', 'release-inspection');
const production = [...prepare, ...ops('reserve-cover', 'plan-due-date', 'safety-release', 'execute-week',
  'rework-first-lot', 'close-week')];
const right = licensing('acquire-license', 'assign-qualified-worker', 'reserve-machine');
const proposal = actions('product', 'set-quality-target', 'delegate-development', 'compare-concepts', 'select-fixture');

async function remains(prior, invalid) {
  const snapshot = await exportWorkshop(prior);
  assert.throws(() => projectWorkshop([...prior, ...invalid]), /nicht verfügbar/);
  assert.equal(await exportWorkshop(prior), snapshot);
}

test('O9-01 · Fehlende Kompetenz sperrt Lizenzproduktion', async () => {
  const before = licensing('acquire-license', 'reserve-machine');
  const denied = projectWorkshop([...before, ...licensing('attempt-unqualified-production')]);
  assert.equal(denied.licenses.permission.competent, false);
  assert.equal(denied.licenses.producedUnits, 0);
  await remains(before, licensing('produce-licensed-batch'));
});

test('O9-02 · Derselbe Lizenzbeleg lässt sich nicht doppelt erfassen', async () => {
  const before = licensing('offer-own-rights', 'accept-own-rights-offer');
  assert.equal(projectWorkshop(before).licenses.evidence.filter(row => row.id === 'V7-LIZ-EINRAEUMUNG-01').length, 1);
  await remains(before, licensing('accept-own-rights-offer'));
});

test('O9-03 · Kein vorgezogener Wochenwechsel ohne Abschluss', async () => {
  const before = ops('reserve-cover', 'plan-due-date', 'safety-release');
  await remains(before, ops('focus-backlog'));
  const next = projectWorkshop([...production, ...ops('focus-backlog')]);
  assert.equal(next.operations.week, 2);
  assert.equal(next.operations.reports[0].week, 1);
});

test('O9-04 · Ablauf sperrt Los und verspätete Annahme auch nach Restore', async () => {
  const before = [...right, ...licensing('offer-own-rights'), ...production, ...ops('focus-backlog')];
  const loaded = await importWorkshop(await exportWorkshop(before));
  assert.equal(loaded.projection.licenses.week, 2);
  assert.equal(loaded.projection.licenses.permission.allowed, false);
  assert.ok(loaded.projection.licenses.evidence.some(row => row.id === 'V7-LIZ-ANGEBOTSFRIST-01'));
  await remains(loaded.events, licensing('accept-own-rights-offer'));
});

test('O9-05 · Veraltete Anweisung sperrt die Betriebsfreigabe', async () => {
  const before = [...documents('check-outdated'), ...ops('reserve-cover', 'plan-due-date', 'safety-release',
    'try-instruction-block')];
  const blocked = projectWorkshop(before);
  assert.ok(blocked.knowledge.evidence.some(row => row.id === 'SP-710'));
  assert.ok(blocked.operations.evidence.some(row => row.id === 'OP-AA-SPERRE'));
  await remains(before, ops('execute-week'));
});

test('O9-06 · Kaputter JSON-Import ändert einen gültigen Stand nicht', async () => {
  const saved = await exportWorkshop(proposal);
  await assert.rejects(importWorkshop(saved.slice(0, -20)));
  assert.equal(await exportWorkshop(proposal), saved);
});

test('O9-07 · Verfälschtes Ergebnis wird auch mit neuer Integritätssumme abgewiesen', async () => {
  const { integrityFingerprint, ...payload } = JSON.parse(await exportWorkshop(proposal));
  payload.resultFingerprint = 'sha256:' + '0'.repeat(64);
  const tampered = { ...payload, integrityFingerprint: await fingerprintV4Json(payload) };
  await assert.rejects(importWorkshop(JSON.stringify(tampered)), /Replay-Ergebnis/);
});

test('O9-08 · Fehlende Spannvorrichtung wirkt unabhängig von Lizenz und Kompetenz', async () => {
  const before = right.slice(0, 2);
  const denied = projectWorkshop([...before, ...licensing('attempt-unequipped-production')]);
  assert.equal(denied.licenses.permission.licensed, true);
  assert.equal(denied.licenses.permission.competent, true);
  assert.equal(denied.licenses.permission.equipped, false);
  await remains(before, licensing('produce-licensed-batch'));
});

test('O9-09 · Pilotfreigabe vor Messung bleibt gesperrt', async () => remains(proposal, actions('product', 'release-revision')));

test('O9-10 · Fehlende Maschinenfreigabe verhindert den Lauf trotz wirksamer Anweisungen', async () => {
  const before = [...prepare, ...ops('reserve-cover', 'plan-due-date', 'try-unsafe')];
  const blocked = projectWorkshop(before);
  assert.ok(blocked.operations.evidence.some(row => row.id === 'OP-FREI-SPERRE'));
  assert.deepEqual(blocked.operations.actualBlocks, []);
  await remains(before, ops('execute-week'));
});

test('O9-11 · Gesperrtes Qualitätslos kann erst nach Ersatzlauf abgeschlossen werden', async () => {
  const before = production.slice(0, -2);
  assert.equal(projectWorkshop(before).operations.stage, 'quality');
  await remains(before, ops('close-week'));
  assert.equal(projectWorkshop(production).operations.reports.length, 1);
});

test('O9-12 · Qualifizierungszeit allein erlaubt noch keine verfrühte Bestätigung', async () => {
  const before = [...prepare, ...ops('book-training', 'plan-due-date', 'safety-release')];
  assert.equal(projectWorkshop(before).operations.qualified, false);
  await remains(before, ops('confirm-training'));
});

test('O9 · Entscheidungen in allen sechs Vertiefungsbereichen überstehen den gemeinsamen Replay', async () => {
  const forecasts = [
    { domain: 'operationsQuality', action: 'statistics-standard' },
    { domain: 'knowledgeQuality', action: 'try-managed' },
    { domain: 'methodsQuality', action: 'open-rush' },
    { domain: 'productQuality', action: 'orders-week-1' },
    { domain: 'licensesQuality', action: 'compare-fees' },
    { domain: 'learningChains', action: 'open-surge' },
  ];
  const events = [...production, ...forecasts];
  const saved = await exportWorkshop(events);
  const loaded = await importWorkshop(saved);
  assert.equal(loaded.rulesVersion, 'V7-WORKSHOP-2');
  assert.deepEqual(loaded.events, events);
  assert.deepEqual(loaded.projection, projectWorkshop(events));
  assert.equal(loaded.projection.operations.reports.length, 1);
  assert.equal(await exportWorkshop(loaded.events), saved);
});

test('O8 · jeder Lernverweis öffnet auch im Ausgangsstand einen reproduzierten Beispielbeleg', () => {
  for (const item of [...learningTasks, ...qualityLearningTasks]) {
    const evidence = learningEvidence(item.domain, item.proof);
    assert.ok(evidence?.detail, item.domain + ':' + item.proof);
    assert.equal(evidence.id, item.proof);
  }
  assert.equal(learningEvidence('save', 'FAKE'), undefined);
});
