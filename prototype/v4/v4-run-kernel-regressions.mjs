import assert from 'node:assert/strict';
import {
  createV4MacroRun,
  openV4MacroDay,
  closeV4MacroDay,
  createV4MacroSaveInput,
  restoreV4MacroRun,
  verifyV4MacroReplay,
} from './v4-run-kernel.js';
import { createV4RunSaveEnvelope } from './v4-run-save.js';

const start = () => createV4MacroRun({ scenarioId: 'base-2027', seed: 'seed-0143' });
const preparedFebruary = () => createV4MacroRun({
  scenarioId: 'base-2027',
  seed: 'seed-0143',
  macroInputsByPeriod: {
    '2027-02': {
      spi: {
        basketVersion: 'spi-basket-v4-synthetic-1',
        inputPeriod: '2027-01',
        inputIndex: 100.2,
        comparisonPeriod: '2026-01',
        comparisonIndex: 98.2,
        sourceType: 'synthetic_scenario',
        sourceRef: 'fixture:spi:2027-01',
        dataVintage: 'fixture-v1',
      },
    },
  },
});

const initial = start();
assert.equal(Object.hasOwn(initial, 'macroInputsByPeriod'), false, 'macro inputs have one canonical persisted home');
assert.deepEqual(initial.runState.macroInputsByPeriod, {});
assert.equal(initial.runState.events.length, 0, 'pre-start contains no run events');
assert.equal(initial.runState.currentDate, '2027-01-01');
const initialSave = await createV4RunSaveEnvelope(createV4MacroSaveInput(initial));
const restoredInitial = await restoreV4MacroRun(initialSave);
assert.equal(restoredInitial.runState.currentDate, '2027-01-01', 'pre-start save restores exact cursor');
assert.equal(Object.hasOwn(restoredInitial, 'macroInputsByPeriod'), false, 'restore does not recreate an unsaved duplicate input map');

let run = await openV4MacroDay(restoredInitial);
assert.equal(run.runState.macroPeriods.length, 1);
assert.equal(run.runState.events.length, 1);
assert.equal(run.runState.events[0].type, 'macro_month');
assert.equal(run.runState.macroPeriods[0].period, '2027-01');
assert.equal(run.runState.macroPeriods[0].inflationYoyPct, 2);
assert.equal(run.runState.macroPeriods[0].mroPctPA, 2.65);
assert.equal(run.runState.macroPeriods[0].dispoPctPA, 8.15);
assert.equal(run.financeState.dispoRateRefs[0].appliedDecisionId, 'D-0191');
assert.equal(run.financeState.dispoRateRefs[0].annualDispoRatePctPA, 8.15);
assert.equal('bankBalanceCents' in run.financeState, false, 'kernel does not mutate bank balance');
assert.equal('ledger' in run.financeState, false, 'kernel does not mutate ledger');
await assert.rejects(openV4MacroDay(run), /bereits geöffnet/);

const closed = await closeV4MacroDay(run);
assert.equal(closed.runState.currentDate, '2027-01-04', 'Friday close advances to Monday, skipping weekend');
assert.equal(closed.runState.lastClosedDate, '2027-01-01');
assert.equal(closed.runState.activeDay, null);
assert.equal(await verifyV4MacroReplay(closed), true);
const closedSaveInput = createV4MacroSaveInput(closed);
assert.equal(closedSaveInput.identity.savedAtSimulationDate, '2027-01-04');
assert.equal(closedSaveInput.identity.lastClosedDate, '2027-01-01');
assert.equal(closedSaveInput.runState.currentDate, '2027-01-04');
assert.equal(closedSaveInput.runState.lastClosedDate, '2027-01-01');

let monthRun = preparedFebruary();
assert.equal(Object.hasOwn(monthRun, 'macroInputsByPeriod'), false, 'runtime reads inputs from the same map that save/restore persists');
assert.equal(monthRun.runState.macroInputsByPeriod['2027-02'].spi.inputIndex, 100.2);
for (let day = 0; day < 21; day++) {
  monthRun = await openV4MacroDay(monthRun);
  monthRun = await closeV4MacroDay(monthRun);
}
assert.equal(monthRun.runState.currentDate, '2027-02-01');
const preFebruaryInputSave = await createV4RunSaveEnvelope(createV4MacroSaveInput(monthRun));
monthRun = await restoreV4MacroRun(preFebruaryInputSave);
assert.equal(monthRun.runState.macroInputsByPeriod['2027-02'].spi.inputIndex, 100.2,
  'the future macro input survives the real envelope before its period is processed');
monthRun = await openV4MacroDay(monthRun);
assert.equal(monthRun.runState.macroPeriods.length, 2);
assert.deepEqual(monthRun.runState.macroPeriods.map(row => row.period), ['2027-01', '2027-02']);
assert.equal(monthRun.runState.events[1].type, 'macro_month');
assert.equal(monthRun.runState.events[1].occurredAt, '2027-02-01');
assert.equal(monthRun.runState.macroPeriods[1].inflationYoyPct, (100.2 / 98.2 - 1) * 100);
assert.equal(monthRun.runState.macroPeriods[1].mroPctPA, 2.65 + 0.5 * (monthRun.runState.macroPeriods[1].inflationYoyPct - 2));
assert.equal(await verifyV4MacroReplay(monthRun), true);

let missing = start();
for (let day = 0; day < 21; day++) {
  missing = await openV4MacroDay(missing);
  missing = await closeV4MacroDay(missing);
}
missing = await openV4MacroDay(missing);
assert.equal(missing.runState.currentDate, '2027-02-01');
assert.equal(missing.runState.macroPeriods.length, 1, 'missing SPI never creates a macro rate');
assert.deepEqual(missing.runState.pendingMacroPeriods, [{
  period: '2027-02',
  status: 'PENDING',
  reason: 'missing_or_invalid_spi_input',
  sourceRef: null,
  financeEffect: 'none',
}]);
assert.equal(missing.financeState.dispoRateRefs.length, 1, 'PENDING does not create a rate reference');
assert.equal(missing.runState.events.length, 1, 'PENDING does not create a macro event');
assert.equal(await verifyV4MacroReplay(missing), true);
console.log('V4 run kernel regressions: PASS (pre-start save/restore, January warm-start, D-0191 reference, weekday cursor, month-boundary SPI, missing-input PENDING, replay fingerprints)');

let gap = createV4MacroRun({
  scenarioId: 'base-2027',
  seed: 'seed-gap',
  macroInputsByPeriod: {
    '2027-03': {
      spi: {
        basketVersion: 'spi-basket-v4-synthetic-1',
        inputPeriod: '2027-02',
        inputIndex: 100.4,
        comparisonPeriod: '2026-02',
        comparisonIndex: 99.1,
        sourceType: 'synthetic_scenario',
        sourceRef: 'fixture:spi:2027-02',
        dataVintage: 'fixture-v1',
      },
    },
  },
});
for (let day = 0; day < 41; day++) {
  gap = await openV4MacroDay(gap);
  gap = await closeV4MacroDay(gap);
}
assert.equal(gap.runState.currentDate, '2027-03-01');
gap = await openV4MacroDay(gap);
assert.equal(gap.runState.macroPeriods.length, 1, 'later data cannot skip a missing February period');
assert.equal(gap.runState.events.length, 1);
assert.deepEqual(gap.runState.pendingMacroPeriods.map(row => [row.period, row.reason]), [
  ['2027-02', 'missing_or_invalid_spi_input'],
  ['2027-03', 'prior_macro_period_pending_or_missing'],
]);
assert.equal(await verifyV4MacroReplay(gap), true);
console.log('V4 macro-gap regression: PASS (later month remains PENDING after missing February input)');
const afterCloseEnvelope = await createV4RunSaveEnvelope(closedSaveInput);
const restoredAfterClose = await restoreV4MacroRun(afterCloseEnvelope);
assert.equal(restoredAfterClose.runState.currentDate, '2027-01-04');
assert.equal(restoredAfterClose.runState.lastClosedDate, '2027-01-01');
assert.equal(restoredAfterClose.runState.activeDay, null);
assert.equal(await verifyV4MacroReplay(restoredAfterClose), true);
console.log('V4 after-close save fixture: PASS (next-workday cursor and closed date survive save/restore)');

const monthlyInputs = {
  '2027-02': { spi: { basketVersion: 'spi-basket-v4-synthetic-1', inputPeriod: '2027-01', inputIndex: 100.2, comparisonPeriod: '2026-01', comparisonIndex: 98.2, sourceType: 'synthetic_scenario', sourceRef: 'fixture:spi:jan', dataVintage: 'fixture-v1' } },
  '2027-03': { spi: { basketVersion: 'spi-basket-v4-synthetic-1', inputPeriod: '2027-02', inputIndex: 100.3, comparisonPeriod: '2026-02', comparisonIndex: 98.3, sourceType: 'synthetic_scenario', sourceRef: 'fixture:spi:feb', dataVintage: 'fixture-v1' } },
  '2027-04': { spi: { basketVersion: 'spi-basket-v4-synthetic-1', inputPeriod: '2027-03', inputIndex: 100.4, comparisonPeriod: '2026-03', comparisonIndex: 98.4, sourceType: 'synthetic_scenario', sourceRef: 'fixture:spi:mar', dataVintage: 'fixture-v1' } },
  '2027-05': { spi: { basketVersion: 'spi-basket-v4-synthetic-1', inputPeriod: '2027-04', inputIndex: 100.5, comparisonPeriod: '2026-04', comparisonIndex: 98.5, sourceType: 'synthetic_scenario', sourceRef: 'fixture:spi:apr', dataVintage: 'fixture-v1' } },
};
let weekendMonth = createV4MacroRun({ scenarioId: 'base-2027', seed: 'seed-weekend', macroInputsByPeriod: monthlyInputs });
while (weekendMonth.runState.currentDate !== '2027-05-03') {
  weekendMonth = await openV4MacroDay(weekendMonth);
  weekendMonth = await closeV4MacroDay(weekendMonth);
}
weekendMonth = await openV4MacroDay(weekendMonth);
const may = weekendMonth.runState.macroPeriods.at(-1);
assert.equal(may.effectiveFrom, '2027-05-01', 'synthetic rate remains effective from calendar month start');
assert.equal(may.processingDate, '2027-05-03', 'Saturday month start is processed on Monday');
assert.equal(weekendMonth.runState.events.at(-1).occurredAt, '2027-05-03');
assert.equal(weekendMonth.runState.events.at(-1).effectiveFrom, '2027-05-01');
assert.equal(weekendMonth.financeState.dispoRateRefs.at(-1).effectiveDate, '2027-05-01');
assert.equal(await verifyV4MacroReplay(weekendMonth), true);

const alteredSnapshot = structuredClone(monthRun);
alteredSnapshot.runState.macroPeriods[1].spiInputSnapshot.inputIndex *= 2;
alteredSnapshot.runState.macroPeriods[1].spiInputSnapshot.comparisonIndex *= 2;
await assert.rejects(verifyV4MacroReplay(alteredSnapshot), /Fingerprint/);

let observed = createV4MacroRun({
  scenarioId: 'observed-test',
  seed: 'seed-observed',
  macroInputsByPeriod: {
    '2027-02': {
      spi: monthlyInputs['2027-02'].spi,
      observedMro: {
        ratePctPA: 2.4,
        effectiveFrom: '2026-09-16',
        observationId: 'ecb-mro-observation-test',
        publicationVintage: '2027-01-15',
        sourceRef: 'fixture:ecb:mro',
      },
    },
  },
});
for (let day = 0; day < 21; day++) {
  observed = await openV4MacroDay(observed);
  observed = await closeV4MacroDay(observed);
}
observed = await openV4MacroDay(observed);
const observedFebruary = observed.runState.macroPeriods.at(-1);
assert.equal(observedFebruary.sourceType, 'observed');
assert.equal(observedFebruary.mroPctPA, 2.4);
assert.equal(observedFebruary.spiInputSnapshot.observedMro.observationId, 'ecb-mro-observation-test');
assert.equal(await verifyV4MacroReplay(observed), true);
console.log('V4 provenance/date regressions: PASS (full SPI/MRO input binding; calendar effectiveness distinct from processing day)');

const negativeRateRunStart = createV4MacroRun({
  scenarioId: 'negative-rate-boundary',
  seed: 'seed-negative-rate',
  macroInputsByPeriod: {
    '2027-02': {
      spi: {
        basketVersion: 'spi-basket-v4-synthetic-1',
        inputPeriod: '2027-01',
        inputIndex: 84,
        comparisonPeriod: '2026-01',
        comparisonIndex: 100,
        sourceType: 'synthetic_scenario',
        sourceRef: 'fixture:spi:negative-rate',
        dataVintage: 'fixture-negative-v1',
      },
    },
  },
});
let negativeRate = negativeRateRunStart;
for (let day = 0; day < 21; day++) {
  negativeRate = await openV4MacroDay(negativeRate);
  negativeRate = await closeV4MacroDay(negativeRate);
}
negativeRate = await openV4MacroDay(negativeRate);
const negativeFebruary = negativeRate.runState.macroPeriods.at(-1);
assert.ok(Math.abs(negativeFebruary.inflationYoyPct - (-16)) < 1e-10);
assert.ok(Math.abs(negativeFebruary.mroPctPA - (-6.35)) < 1e-10, 'negative synthetic MRO is not floored');
assert.ok(Math.abs(negativeFebruary.dispoPctPA - (-0.85)) < 1e-10, 'negative total dispo rate follows MRO plus spread');
assert.ok(Math.abs(negativeRate.financeState.dispoRateRefs.at(-1).annualDispoRatePctPA - (-0.85)) < 1e-10);
assert.equal('bankBalanceCents' in negativeRate.financeState, false, 'negative rate reference does not book to bank');
assert.equal('ledger' in negativeRate.financeState, false, 'negative rate reference does not book to ledger');
assert.equal(await verifyV4MacroReplay(negativeRate), true);
negativeRate = await closeV4MacroDay(negativeRate);
const negativeEnvelope = await createV4RunSaveEnvelope(createV4MacroSaveInput(negativeRate));
const restoredNegative = await restoreV4MacroRun(negativeEnvelope);
assert.ok(Math.abs(restoredNegative.financeState.dispoRateRefs.at(-1).annualDispoRatePctPA - (-0.85)) < 1e-10, 'signed reference survives V4 save/restore');
assert.equal(await verifyV4MacroReplay(restoredNegative), true);
console.log('V4 negative-rate regression: PASS (uncapped signed MRO/dispo reference; no cash/ledger posting; save/restore replay)');

