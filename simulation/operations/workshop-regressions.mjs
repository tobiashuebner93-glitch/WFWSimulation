import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { exportWorkshop, importWorkshop, projectWorkshop } from './workshop-run.mjs';

const events = (domain, ...actions) => actions.map(action => ({ domain, action }));
const knowledge = events('knowledge', 'check-outdated', 'check-missing', 'draft-setup', 'release-setup',
  'draft-inspection', 'release-inspection', 'apply-instructions', 'record-lesson', 'reuse-lesson');
const methods = events('methods', 'prioritize-deadline', 'collect-checklist', 'collect-buffer', 'collect-batch',
  'weigh-proof', 'choose-checklist');
const product = events('product', 'set-quality-target', 'delegate-development', 'compare-concepts', 'select-fixture',
  'run-pilot', 'release-revision');
const licenses = events('licenses', 'acquire-license', 'assign-qualified-worker', 'reserve-machine', 'produce-licensed-batch',
  'advance-license-week', 'attempt-expired-production');

async function restoreAndContinue(history, boundary) {
  const prior = history.slice(0, boundary);
  const saved = await exportWorkshop(prior);
  const loaded = await importWorkshop(saved);
  assert.deepEqual(loaded.projection, projectWorkshop(prior));
  assert.equal(await exportWorkshop(loaded.events), saved);
  const result = projectWorkshop([...loaded.events, ...history.slice(boundary)]);
  assert.deepEqual(result, projectWorkshop(history));
  return result;
}

test('M6/M9 · Produktverbesserung nach gespeichertem Konzept bis Revision', async () => {
  const result = await restoreAndContinue(product, 4);
  assert.equal(result.product.released, true);
  assert.equal(result.product.activeRevision, 'REV-V7-HA-02');
  assert.ok(result.product.pilot);
});

test('M7/M9 · abgelaufenes Herstellungsrecht sperrt ohne weitere Stückzahl', async () => {
  const result = await restoreAndContinue(licenses, 4);
  assert.equal(result.licenses.producedUnits, 8);
  assert.equal(result.licenses.permission.allowed, false);
  assert.equal(result.licenses.permission.competent, true);
  assert.equal(result.licenses.permission.equipped, true);
  assert.ok(result.licenses.evidence.some(row => /gesperrt/i.test(row.title)));
});

test('M3/M4 · Anweisungsfassung, Wissenswiederverwendung und Nutzwertentscheidung bleiben belegbar', async () => {
  const result = await restoreAndContinue([...knowledge, ...methods], 8);
  assert.equal(result.knowledge.releasedInstructions, true);
  assert.equal(result.knowledge.learned, true);
  assert.equal(result.methods.selectedMeasure, 'checklist');
});

test('M9 · Manipulation, fachliche Dublette und Fremddomäne werden abgewiesen', async () => {
  const saved = JSON.parse(await exportWorkshop(product.slice(0, 3)));
  saved.events.push(saved.events[0]);
  await assert.rejects(importWorkshop(JSON.stringify(saved)), /Integritätsprüfung/);
  const { integrityFingerprint, ...payload } = saved;
  const forged = { ...payload, integrityFingerprint: await fingerprintV4Json(payload) };
  await assert.rejects(importWorkshop(JSON.stringify(forged)), /nicht verfügbar/);
  assert.throws(() => projectWorkshop(events('other', 'fake')), /Ungültiger Betrieb/);
});

const work = (...ids) => events('operations', ...ids);
const weeks = [
  ...work('reserve-cover', 'plan-due-date', 'try-unsafe', 'safety-release', 'try-instruction-block'),
  ...knowledge,
  ...work('execute-week', 'rework-first-lot', 'close-week'),
  ...methods,
  ...work('focus-backlog', 'plan-due-date', 'execute-week', 'close-week',
    'keep-priority', 'plan-due-date', 'execute-week', 'close-week'),
];

test('M1/M2/M5/M9 · Engpass, Arbeitsanweisung, Nacharbeit und Umplanung über drei Wochen', async () => {
  const result = await restoreAndContinue(weeks, 6);
  assert.equal(result.operations.complete, true);
  assert.equal(result.operations.reports.length, 3);
  assert.ok(result.operations.evidence.some(row => row.id === 'OP-QLT'));
  assert.ok(result.operations.evidence.some(row => row.id === 'OP-FREI'));
  assert.ok(result.operations.evidence.some(row => row.id === 'OP-W03'));
});

test('M7/M9 · Wochenauftrag und Lizenzlos teilen die Vertragsgrenze', () => {
  const grant = licenses.slice(0, 3);
  const reservation = [...grant, ...work('reserve-cover', 'queue-licensed-lot')];
  assert.throws(() => projectWorkshop([...reservation, licenses[3]]), /nicht verfügbar/);
  const made = [...licenses.slice(0, 4), ...work('reserve-cover')];
  assert.throws(() => projectWorkshop([...made, ...work('queue-licensed-lot')]), /nicht verfügbar/);
  assert.ok(projectWorkshop(reservation).licenses.summary.some(row => /gebunden/.test(row)));
});

test('M7/M9 · Werkstattwoche 2 aktualisiert Lizenzansicht und verfügbare Produktionsaktionen zugleich', async () => {
  const cutoff = weeks.findIndex(event => event.action === 'focus-backlog');
  const history = [...licenses.slice(0, 3), ...events('licenses', 'offer-own-rights'), ...weeks.slice(0, cutoff + 1)];
  const result = await restoreAndContinue(history, history.length - 1);
  assert.equal(result.operations.week, 2);
  assert.equal(result.licenses.week, 2);
  assert.ok(result.licenses.evidence.some(row => row.id === 'V7-LIZ-ANGEBOTSFRIST-01'));
  assert.throws(() => projectWorkshop([...history, ...events('licenses', 'accept-own-rights-offer')]), /nicht verfügbar/);
  assert.equal(result.licenses.permission.allowed, false);
  assert.ok(result.licenses.actions.some(row => row.id === 'attempt-expired-production'));
  assert.ok(!result.operations.actions.some(row => row.id === 'queue-licensed-lot'));
});

test('M6 · Freigabe nach Auftragsplanung schreibt die alte Auftragsrevision nicht um', () => {
  const opening = [...knowledge, ...work('reserve-cover', 'plan-due-date', 'safety-release')];
  const late = projectWorkshop([...opening, ...product, ...work('execute-week')]);
  const early = projectWorkshop([...product, ...opening, ...work('execute-week')]);
  const bracket = result => result.operations.actualBlocks.filter(row => row.orderId === 'AU-710');
  assert.ok(bracket(late).length > 0 && bracket(late).every(row => row.revision === 'REV-V7-HA-01'));
  assert.ok(bracket(early).length > 0 && bracket(early).every(row => row.revision === 'REV-V7-HA-02'));
  assert.ok(early.product.summary.some(row => /Unterweisung/.test(row)));
  assert.ok(early.licenses.summary.some(row => /Unterweisung/.test(row)));
});
