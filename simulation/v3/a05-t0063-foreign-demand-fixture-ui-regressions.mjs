import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRunFromInputs, createRunSaveEnvelope, restoreRunSaveEnvelope, V3_RUN_UI_DEFAULTS } from './run.js';

const baseUrl = new URL('./', import.meta.url);
const [html, js] = await Promise.all([
  readFile(new URL('run.html', baseUrl), 'utf8'),
  readFile(new URL('run.js', baseUrl), 'utf8'),
]);

assert.match(html, /name="foreignDemandFixtureId"/, 'start form exposes the L2 export-mix fixture');
assert.match(html, /value="NEUTRAL" selected>Neutral · keine Nachfrageverschiebung/, 'neutral remains the default');
assert.match(html, /value="V3-L2-EXPORT-SHIFT-5PP-LAG1"/, 'the named synthetic scenario is selectable');
assert.match(html, /foreign-demand-fixture-help/, 'synthetic provenance and constraints are explained');
assert.match(html, /Anteil exportfähiger Segmente in bestehenden Anfragen um 5 Prozentpunkte/, 'copy describes the demand mix shift');
assert.match(html, /Die wöchentliche Gesamtzahl der Anfragen bleibt unverändert/, 'UI states that weekly total demand is preserved');
assert.match(html, /keine zusätzlichen Aufträge oder Finanzwirkungen/, 'UI does not imply an automatic award or finance effect');
assert.match(html, /Datumsfelder werden nicht automatisch geändert/, 'copy promises no automatic date changes');
assert.match(js, /foreignDemandSelect\.setCustomValidity/);
const foreignHelpSource = js.slice(js.indexOf('const updateForeignDemandConstraints ='), js.indexOf('const updateFxOfferPlanConstraints ='));
assert.match(foreignHelpSource, /nach einem Monat Verzögerung ab Februar/);
assert.match(foreignHelpSource, /ein Enddatum ist nicht erforderlich/);
assert.match(foreignHelpSource, /Bei Auswahl bleibt der Lauf unbegrenzt/);
assert.doesNotMatch(foreignHelpSource, /Ende mindestens/);
assert.match(js, /createRunFromInputs\(Object\.fromEntries\(new FormData\(startForm\)\)\)/, 'selected fixture reaches the run API');
assert.match(js, /export const V3_RUN_UI_DEFAULTS = Object\.freeze\(\{ startDate: '2027-01-04', endDate: null \}\)/, 'V3 defaults to an unbounded run');

const base = { scenarioId: 'A05-L2-UI', seed: 'seed-l2-ui', macroPath: 'UPSWING', startDate: V3_RUN_UI_DEFAULTS.startDate };
const neutralUnbounded = createRunFromInputs({ ...base });
assert.equal(neutralUnbounded.endDate, null);
assert.equal(neutralUnbounded.foreignDemandFixtureId, 'NEUTRAL');
const neutralBounded = createRunFromInputs({ ...base, endDate: '2027-01-29' });
assert.equal(neutralBounded.endDate, '2027-01-29', 'limited harness runs are still supported');
const selectedUnbounded = createRunFromInputs({ ...base, foreignDemandFixtureId: 'V3-L2-EXPORT-SHIFT-5PP-LAG1' });
assert.equal(selectedUnbounded.endDate, null, 'the optional fixture can run in the unbounded default profile');
assert.equal(selectedUnbounded.foreignDemandFixtureId, 'V3-L2-EXPORT-SHIFT-5PP-LAG1');
assert.ok(selectedUnbounded.runId.endsWith('|V3-L2-EXPORT-SHIFT-5PP-LAG1'), 'Run-ID binds the explicit selection');
const selectedBounded = createRunFromInputs({ ...base, endDate: '2027-02-05', foreignDemandFixtureId: 'V3-L2-EXPORT-SHIFT-5PP-LAG1' });
assert.equal(selectedBounded.endDate, '2027-02-05');
assert.throws(() => createRunFromInputs({ ...base, startDate: '2027-01-05', foreignDemandFixtureId: 'V3-L2-EXPORT-SHIFT-5PP-LAG1' }), /V3 beginnt im aktuellen Startprofil am 04\.01\.2027/);
assert.throws(() => createRunFromInputs({ ...base, foreignDemandFixtureId: 'UNKNOWN-FIXTURE' }), /Unbekanntes Auslandsnachfrage-Fixture/);

const save = createRunSaveEnvelope(selectedUnbounded, null);
assert.equal(restoreRunSaveEnvelope(save).runState.foreignDemandFixtureId, selectedUnbounded.foreignDemandFixtureId);
assert.equal(restoreRunSaveEnvelope(save).runState.endDate, null);
const tampered = structuredClone(save);
tampered.runState.foreignDemandFixtureId = 'NEUTRAL';
assert.throws(() => restoreRunSaveEnvelope(tampered), /passt nicht zur Laufkennung/);

console.log('A05 T-0063 L2 fixture UI regressions PASS (fixed start, unbounded default, bounded harness, mix copy, run/save binding, tamper rejection)');
