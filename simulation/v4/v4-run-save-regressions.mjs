import assert from 'node:assert/strict';
import { createV4RunSaveEnvelope, restoreV4RunSave, canonicalizeV4Json, parseStrictV4Json, fingerprintV4Json, fingerprintV4MacroInput, fingerprintV4MacroOutput } from './v4-run-save.js';

const basketVersion = 'spi-basket-v4-synthetic-1';
const monthlyFactor = (1.02) ** (1 / 12);
const monthDistance = (period, base) => {
  const [py, pm] = period.split('-').map(Number); const [by, bm] = base.split('-').map(Number);
  return (by - py) * 12 + bm - pm;
};
const periods = [];
for (let monthIndex = 2025 * 12 + 11; monthIndex <= 2026 * 12 + 11; monthIndex++) {
  const year = Math.floor(monthIndex / 12); const month = monthIndex % 12 + 1;
  const period = `${year}-${String(month).padStart(2, '0')}`;
  periods.push({ period, index: 100 / monthlyFactor ** monthDistance(period, '2027-01') });
}
const initialConditions = {
  version: 'V4-INITIAL-CONDITIONS-1', sourceType: 'synthetic_initial_condition',
  sourceRef: 'scenario:v4:mro-warm-start:2026-12', assumptionStatus: 'synthetic_uncalibrated',
  formulaId: 'a02.v4.mro.inflation-affine-monthly.v1', parameterSetId: 'v4-mro-synthetic-baseline-2026-11-v1',
  dataVintage: '2026-11-14', spi: { basketVersion, basePeriod: '2027-01', baseIndex: 100,
    annualInflationPct: 2, monthlyFactor, history: periods },
  macroWarmStart: { inputPeriod: '2026-12', inflationYoyPct: 2, sourceType: 'synthetic_initial_condition',
    sourceRef: 'scenario:v4:mro-warm-start:2026-12', effectiveForPeriod: '2027-01' },
};
const profileRef = { profileId: 'v4-mro-profile-v1', parameterSetId: 'v4-mro-synthetic-baseline-2026-11-v1',
  dataVintage: '2026-11-14', spiBasketVersion: basketVersion };
const runId = 'V4|base-2027|seed-001|2027-01-01';
const period = { period: '2027-01', effectiveFrom: '2027-01-01', processingDate: '2027-01-01', inputPeriod: '2026-12', inflationYoyPct: 2,
  mroPctPA: 2.65, dispoPctPA: 8.15, sourceType: 'synthetic_scenario',
  sourceRef: 'formula:a02.v4.mro.inflation-affine-monthly.v1',
  formulaId: 'a02.v4.mro.inflation-affine-monthly.v1', parameterSetId: 'v4-mro-synthetic-baseline-2026-11-v1',
  dataVintage: '2026-11-14', spiBasketVersion: basketVersion,
  inputFingerprint: 'sha256:input-fixture', outputFingerprint: 'sha256:output-fixture' };
period.inputFingerprint = await fingerprintV4MacroInput(period);
period.outputFingerprint = await fingerprintV4MacroOutput(period);
const event = { eventId: `${runId}|macro_month|2027-01`, idempotencyKey: `${runId}|macro_month|2027-01`,
  type: 'macro_month', period: '2027-01', occurredAt: '2027-01-01', effectiveFrom: '2027-01-01',
  sourceType: 'synthetic_scenario', sourceRef: period.sourceRef, inputFingerprint: period.inputFingerprint,
  outputFingerprint: period.outputFingerprint };
const dayOpen = await fingerprintV4Json({ runId, date: '2027-01-01', lastClosedDate: null,
  macroOutputFingerprint: period.outputFingerprint, pendingMacro: null, seed: 'seed-001' });
const dayClose = await fingerprintV4Json({ runId, date: '2027-01-01', dayOpenFingerprint: dayOpen, dayState: 'closed' });
const input = () => ({
  identity: { runId, scenarioId: 'base-2027', seed: 'seed-001', startDate: '2027-01-01',
    savedAtSimulationDate: '2027-01-04', lastClosedDate: '2027-01-01', saveBoundary: 'after-day-close' },
  profileRef: structuredClone(profileRef), initialConditions: structuredClone(initialConditions),
  runState: { runId, currentDate: '2027-01-04', lastClosedDate: '2027-01-01', activeDay: null,
    macroPeriods: [structuredClone(period)], events: [structuredClone(event)], pendingMacroPeriods: [],
    dayOpenFingerprints: { '2027-01-01': dayOpen }, dayCloseFingerprints: { '2027-01-01': dayClose } },
  financeState: { runId, modelVersion: 'V4-FINANCE-1', dispoRateRefs: [{ effectiveDate: '2027-01-01', mroPeriod: '2027-01', mroPctPA: 2.65, spreadPp: 5.5, appliedDecisionId: 'D-0191', annualDispoRatePctPA: 8.15, macroOutputFingerprint: period.outputFingerprint }] },
});

assert.equal(canonicalizeV4Json({ b: 1, a: 2 }), '{"a":2,"b":1}');
const envelope = await createV4RunSaveEnvelope(input());
const restored = await restoreV4RunSave(JSON.stringify(envelope));
assert.equal(restored.runState.macroPeriods[0].dispoPctPA, 8.15);
assert.equal(restored.initialConditions.spi.history.length, 13);
assert.equal(restored.runState.initialConditionsFingerprint, restored.initialConditions.fingerprint);
assert.equal(restored.financeState.dispoRateRefs[0].annualDispoRatePctPA, 8.15);
assert.equal(await fingerprintV4Json({ a: 1 }), await fingerprintV4Json({ a: 1 }));

await assert.rejects(restoreV4RunSave('{"x":1,"x":2}'), /Doppelter JSON-Objektschlüssel/);
await assert.rejects(restoreV4RunSave('{"format":"wfwsimulation.browser-save","saveVersion":"V3-RUN-SAVE-2"}'), /Nicht unterstütztes V4-Sicherungsformat/);
const changedRate = structuredClone(envelope); changedRate.runState.macroPeriods[0].mroPctPA = 3.2;
await assert.rejects(restoreV4RunSave(changedRate), /MRO-|Finanzzinsreferenz/);
const changedPayload = structuredClone(envelope); changedPayload.runState.events[0].idempotencyKey = 'other';
await assert.rejects(restoreV4RunSave(changedPayload), /Makro-Event|Event-ID/);
const missingEvent = structuredClone(envelope); missingEvent.runState.events = [];
await assert.rejects(restoreV4RunSave(missingEvent), /Events und Snapshots/);
const activeDay = input(); activeDay.runState.activeDay = { date: '2027-01-02' };
await assert.rejects(createV4RunSaveEnvelope(activeDay), /geschlossene Tagesgrenze/);
const wrongBasket = input(); wrongBasket.profileRef.spiBasketVersion = 'other-basket';
await assert.rejects(createV4RunSaveEnvelope(wrongBasket), /Initialisierung/);
const mismatchedFinance = structuredClone(envelope); mismatchedFinance.financeState.dispoRateRefs[0].annualDispoRatePctPA = 8.0;
await assert.rejects(restoreV4RunSave(mismatchedFinance), /Finanzzinsreferenz/);
const unknownVersion = structuredClone(envelope); unknownVersion.versions.financeModel = 'V5-FINANCE-1';
await assert.rejects(restoreV4RunSave(unknownVersion), /Versionskombination/);
const extraVersionKey = structuredClone(envelope); extraVersionKey.versions.experimental = 'x';
await assert.rejects(restoreV4RunSave(extraVersionKey), /unbekannte Schlüssel/);

const rfcInput = JSON.parse(String.raw`{"numbers":[333333333.33333329,1E30,4.50,2e-3,0.000000000000000000000000001],"string":"\u20ac$\u000F\u000aA'\u0042\u0022\u005c\\\"\/","literals":[null,true,false]}`);
const rfcExpected = String.raw`{"literals":[null,true,false],"numbers":[333333333.3333333,1e+30,4.5,0.002,1e-27],"string":"€$\u000f\nA'B\"\\\\\"/"}`;
assert.equal(canonicalizeV4Json(rfcInput), rfcExpected, 'RFC 8785 number/string serialization vector');
const unicodeKeys = parseStrictV4Json(String.raw`{"\u20ac":1,"\r":2,"\ufb33":3,"1":4,"\ud83d\ude00":5,"\u0080":6,"\u00f6":7}`);
const unicodeCanonical = canonicalizeV4Json(unicodeKeys);
const orderedKeyPositions = ['\r','1','\u0080','\u00f6','\u20ac','😀','\ufb33'].map(key => unicodeCanonical.indexOf(`${JSON.stringify(key)}:`));
assert.deepEqual(orderedKeyPositions, [...orderedKeyPositions].sort((a,b)=>a-b), 'RFC 8785 UTF-16 property ordering vector');
assert.equal(canonicalizeV4Json({ largeScientific: 1e30 }), '{"largeScientific":1e+30}');
await assert.rejects(restoreV4RunSave('{"x":9007199254740992}'), /sicheren IEEE-754-Bereich/);
await assert.rejects(restoreV4RunSave('{"x":9007199254740993.0}'), /sicheren IEEE-754-Bereich/);
await assert.rejects(restoreV4RunSave('{"x":9007199254740993e0}'), /sicheren IEEE-754-Bereich/);
await assert.rejects(restoreV4RunSave('{"a":1,"\\u0061":2}'), /Doppelter JSON-Objektschlüssel/);
await assert.rejects(restoreV4RunSave('{"x":1} trailing'), /Unerwarteter Inhalt/);
const preStart = input(); preStart.identity.saveBoundary = 'before-start'; preStart.identity.savedAtSimulationDate = '2027-01-01'; delete preStart.identity.lastClosedDate; preStart.runState.currentDate = '2027-01-01';
preStart.runState.lastClosedDate = null; preStart.runState.macroPeriods = []; preStart.runState.events = [];
preStart.runState.dayOpenFingerprints = {}; preStart.runState.dayCloseFingerprints = {}; preStart.financeState = { runId, modelVersion: 'V4-FINANCE-1', dispoRateRefs: [] };
const preStartEnvelope = await createV4RunSaveEnvelope(preStart);
const preStartLoaded = await restoreV4RunSave(JSON.stringify(preStartEnvelope));
assert.equal(preStartLoaded.identity.saveBoundary, 'before-start');
const restoredAgain = await restoreV4RunSave(JSON.stringify(envelope));
assert.deepEqual(restoredAgain, restored, 'repeated restore is idempotent');
const untouchedEnvelope = structuredClone(envelope);
await assert.rejects(restoreV4RunSave(changedRate));
assert.deepEqual(envelope, untouchedEnvelope, 'failed import leaves caller state unchanged');
const gapInput = input();
gapInput.identity.savedAtSimulationDate = '2027-03-02'; gapInput.identity.lastClosedDate = '2027-03-01';
gapInput.runState.currentDate = '2027-03-02'; gapInput.runState.lastClosedDate = '2027-03-01';
const march = { ...period, period: '2027-03', inputPeriod: '2027-02', effectiveFrom: '2027-03-01', processingDate: '2027-03-01',
  mroPctPA: 2.65, dispoPctPA: 8.15, sourceRef: period.sourceRef };
march.inputFingerprint = await fingerprintV4MacroInput(march); march.outputFingerprint = await fingerprintV4MacroOutput(march);
const marchEvent = { ...event, period: '2027-03', eventId: `${runId}|macro_month|2027-03`,
  idempotencyKey: `${runId}|macro_month|2027-03`, occurredAt: '2027-03-01', effectiveFrom: '2027-03-01',
  inputFingerprint: march.inputFingerprint, outputFingerprint: march.outputFingerprint };
gapInput.runState.macroPeriods = [period, march]; gapInput.runState.events = [event, marchEvent];
await assert.rejects(createV4RunSaveEnvelope(gapInput), /Makromonat fehlt im Replayverlauf \(2027-02\)/);
const unsupportedEvent = input(); unsupportedEvent.runState.events[0].type = 'player_action';
await assert.rejects(createV4RunSaveEnvelope(unsupportedEvent), /Unbekannter Ereignistyp/);
const crossRunEvent = input(); crossRunEvent.runState.events[0] = { ...crossRunEvent.runState.events[0], eventId: 'V4|other|seed|2027-01-01|macro_month|2027-01', idempotencyKey: 'V4|other|seed|2027-01-01|macro_month|2027-01' };
await assert.rejects(createV4RunSaveEnvelope(crossRunEvent), /nicht an den gespeicherten Lauf gebunden/);
const invalidPending = input(); invalidPending.runState.pendingMacroPeriods = [{ period: '<img src=x>', status: 'PENDING', reason: 'missing_or_invalid_spi_input', sourceRef: null, financeEffect: 'none' }];
await assert.rejects(createV4RunSaveEnvelope(invalidPending), /Ungültiger Monatsbezug/);
const invalidPendingRef = input();
invalidPendingRef.identity.savedAtSimulationDate = '2027-02-01'; invalidPendingRef.identity.lastClosedDate = '2027-01-29';
invalidPendingRef.runState.currentDate = '2027-02-01'; invalidPendingRef.runState.lastClosedDate = '2027-01-29';
invalidPendingRef.runState.pendingMacroPeriods = [{ period: '2027-02', status: 'PENDING',
  reason: 'prior_macro_period_pending_or_missing', sourceRef: '2026-12', financeEffect: 'none' }];
await assert.rejects(createV4RunSaveEnvelope(invalidPendingRef), /erwarteten Vorperiode/);
const skippedMacroMonth = input();
skippedMacroMonth.identity.savedAtSimulationDate = '2027-03-02'; skippedMacroMonth.identity.lastClosedDate = '2027-03-01';
skippedMacroMonth.runState.currentDate = '2027-03-02'; skippedMacroMonth.runState.lastClosedDate = '2027-03-01';
skippedMacroMonth.runState.pendingMacroPeriods = [{ period: '2027-03', status: 'PENDING',
  reason: 'prior_macro_period_pending_or_missing', sourceRef: '2027-02', financeEffect: 'none' }];
await assert.rejects(createV4RunSaveEnvelope(skippedMacroMonth), /Makromonat fehlt im Replayverlauf \(2027-02\)/);
const preStartPending = input(); preStartPending.runState.pendingMacroPeriods = [{ period: '2026-12', status: 'PENDING',
  reason: 'missing_or_invalid_spi_input', sourceRef: null, financeEffect: 'none' }];
await assert.rejects(createV4RunSaveEnvelope(preStartPending), /außerhalb des vom Lauf erreichten Periodenbereichs/);
const preStartPendingAtRunStart = structuredClone(preStart);
preStartPendingAtRunStart.runState.pendingMacroPeriods = [{ period: '2027-01', status: 'PENDING',
  reason: 'missing_or_invalid_spi_input', sourceRef: null, financeEffect: 'none' }];
await assert.rejects(createV4RunSaveEnvelope(preStartPendingAtRunStart), /Pre-Start-Save darf noch keine Laufereignisse oder Tagesfingerprints enthalten/);
const badOpenFingerprint = structuredClone(envelope); badOpenFingerprint.runState.dayOpenFingerprints['2027-01-01'] = `sha256:${'0'.repeat(64)}`;
await assert.rejects(restoreV4RunSave(badOpenFingerprint), /Tagesstart-Fingerprint/);
const badCloseFingerprint = structuredClone(envelope); badCloseFingerprint.runState.dayCloseFingerprints['2027-01-01'] = `sha256:${'0'.repeat(64)}`;
await assert.rejects(restoreV4RunSave(badCloseFingerprint), /Tagesabschluss-Fingerprint/);
console.log('V4 save/restore regressions: PASS (day-close and pre-start roundtrips, RFC 8785, strict I-JSON parser, replay continuity, Finance binding, fail-closed restore)');
