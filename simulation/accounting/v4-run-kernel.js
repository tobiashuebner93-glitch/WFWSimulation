import {
  V4_FINANCE_MODEL_VERSION,
  V4_MRO_FORMULA_ID,
  V4_MRO_PROFILE_VERSION,
  V4_RUN_MODEL_VERSION,
  fingerprintV4Json,
  fingerprintV4MacroInput,
  fingerprintV4MacroOutput,
  restoreV4RunSave,
} from './v4-run-save.js';

export const V4_MRO_PARAMETER_SET_ID = 'v4-mro-synthetic-baseline-2026-11-v1';
export const V4_SPI_BASKET_VERSION = 'spi-basket-v4-synthetic-1';
const MRO_ANCHOR = 2.65;
const MRO_SLOPE = 0.5;
const INFLATION_TARGET = 2.0;
const DISPO_SPREAD_PP = 5.5;
const fail = message => { throw new TypeError(message); };

const monthOf = date => date.slice(0, 7);
const monthParts = period => {
  if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) fail('Ungültige V4-Makroperiode.');
  const [year, month] = period.split('-').map(Number);
  return { year, month };
};
const periodShift = (period, delta) => {
  const { year, month } = monthParts(period);
  const index = year * 12 + month - 1 + delta;
  return `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`;
};
const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(`${date}T00:00:00Z`))
  && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
const addCalendarDay = date => new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
const isWorkday = date => {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
};
const nextWorkday = date => {
  let result = addCalendarDay(date);
  while (!isWorkday(result)) result = addCalendarDay(result);
  return result;
};
const firstWorkdayOfMonth = period => {
  const { year, month } = monthParts(period);
  let date = `${year}-${String(month).padStart(2, '0')}-01`;
  while (!isWorkday(date)) date = addCalendarDay(date);
  return date;
};
const deepClone = value => structuredClone(value);

function createInitialConditions(spiBasketVersion) {
  const monthlyFactor = (1.02) ** (1 / 12);
  const history = [];
  for (let offset = -13; offset <= -1; offset++) {
    const period = periodShift('2027-01', offset);
    const monthsBack = -offset;
    history.push({ period, index: 100 / monthlyFactor ** monthsBack });
  }
  return {
    version: 'V4-INITIAL-CONDITIONS-1',
    sourceType: 'synthetic_initial_condition',
    sourceRef: 'scenario:v4:mro-warm-start:2026-12',
    assumptionStatus: 'synthetic_uncalibrated',
    formulaId: V4_MRO_FORMULA_ID,
    parameterSetId: V4_MRO_PARAMETER_SET_ID,
    dataVintage: '2026-11-14',
    spi: {
      basketVersion: spiBasketVersion,
      basePeriod: '2027-01',
      baseIndex: 100,
      annualInflationPct: 2,
      monthlyFactor,
      history,
    },
    macroWarmStart: {
      inputPeriod: '2026-12',
      inflationYoyPct: 2,
      sourceType: 'synthetic_initial_condition',
      sourceRef: 'scenario:v4:mro-warm-start:2026-12',
      effectiveForPeriod: '2027-01',
    },
  };
}

function createPendingMacro(period, reason, sourceRef = null) {
  return { period, status: 'PENDING', reason, sourceRef, financeEffect: 'none' };
}

async function buildMacroMonth(state, period) {
  const effectiveFrom = `${period}-01`;
  const processingDate = firstWorkdayOfMonth(period);
  let inputPeriod = periodShift(period, -1);
  let inflationYoyPct;
  let sourceType = 'synthetic_scenario';
  let sourceRef;
  let observedMro = null;
  let spiInputSnapshot;

  if (period === '2027-01') {
    const warm = state.initialConditions.macroWarmStart;
    if (!warm || warm.inputPeriod !== '2026-12' || warm.effectiveForPeriod !== period
      || warm.sourceType !== 'synthetic_initial_condition' || warm.inflationYoyPct !== 2) {
      return { pending: createPendingMacro(period, 'missing_or_invalid_warm_start') };
    }
    inflationYoyPct = warm.inflationYoyPct;
    sourceType = 'synthetic_scenario';
    sourceRef = `formula:${V4_MRO_FORMULA_ID}`;
    spiInputSnapshot = { kind: 'warm_start', sourceRef: warm.sourceRef, inputPeriod, inflationYoyPct };
  } else {
    const supplied = state.runState.macroInputsByPeriod?.[period];
    const spi = supplied?.spi;
    if (!spi || spi.basketVersion !== state.profileRef.spiBasketVersion
      || spi.inputPeriod !== inputPeriod || spi.comparisonPeriod !== periodShift(inputPeriod, -12)
      || !Number.isFinite(spi.inputIndex) || spi.inputIndex <= 0
      || !Number.isFinite(spi.comparisonIndex) || spi.comparisonIndex <= 0
      || typeof spi.sourceRef !== 'string' || !spi.sourceRef.trim()
      || !['observed', 'synthetic_scenario'].includes(spi.sourceType)
      || typeof spi.dataVintage !== 'string' || !spi.dataVintage.trim()) {
      return { pending: createPendingMacro(period, 'missing_or_invalid_spi_input') };
    }
    inflationYoyPct = (spi.inputIndex / spi.comparisonIndex - 1) * 100;
    spiInputSnapshot = {
      kind: 'yoy_index_pair',
      basketVersion: spi.basketVersion,
      inputPeriod: spi.inputPeriod,
      inputIndex: spi.inputIndex,
      comparisonPeriod: spi.comparisonPeriod,
      comparisonIndex: spi.comparisonIndex,
      sourceType: spi.sourceType,
      sourceRef: spi.sourceRef,
      dataVintage: spi.dataVintage,
      inflationYoyPct,
    };
    observedMro = supplied.observedMro ?? null;
    if (observedMro) {
      if (!Number.isFinite(observedMro.ratePctPA) || observedMro.ratePctPA < 0
        || !validDate(observedMro.effectiveFrom) || observedMro.effectiveFrom > effectiveFrom
        || typeof observedMro.observationId !== 'string' || !observedMro.observationId.trim()
        || typeof observedMro.publicationVintage !== 'string' || !observedMro.publicationVintage.trim()
        || typeof observedMro.sourceRef !== 'string' || !observedMro.sourceRef.trim()) {
        return { pending: createPendingMacro(period, 'missing_or_invalid_mro_observation') };
      }
      sourceType = 'observed';
      sourceRef = observedMro.sourceRef;
    } else {
      sourceType = 'synthetic_scenario';
      sourceRef = `formula:${V4_MRO_FORMULA_ID}`;
    }
    if (observedMro) spiInputSnapshot.observedMro = {
      ratePctPA: observedMro.ratePctPA,
      effectiveFrom: observedMro.effectiveFrom,
      observationId: observedMro.observationId,
      publicationVintage: observedMro.publicationVintage,
      sourceRef: observedMro.sourceRef,
    };
  }

  const mroPctPA = observedMro
    ? observedMro.ratePctPA
    : MRO_ANCHOR + MRO_SLOPE * (inflationYoyPct - INFLATION_TARGET);
  const row = {
    period,
    effectiveFrom,
    processingDate,
    inputPeriod,
    inflationYoyPct,
    mroPctPA,
    dispoPctPA: mroPctPA + DISPO_SPREAD_PP,
    sourceType,
    sourceRef,
    formulaId: V4_MRO_FORMULA_ID,
    parameterSetId: state.profileRef.parameterSetId,
    dataVintage: observedMro?.publicationVintage ?? (period === '2027-01' ? state.initialConditions.dataVintage : state.runState.macroInputsByPeriod[period].spi.dataVintage),
    spiBasketVersion: state.profileRef.spiBasketVersion,
    spiInputSnapshot,
    ...(observedMro ? {
      observationId: observedMro.observationId,
      publicationVintage: observedMro.publicationVintage,
      observationEffectiveFrom: observedMro.effectiveFrom,
    } : {}),
    financeEffect: 'none',
  };
  row.inputFingerprint = await fingerprintV4MacroInput(row);
  row.outputFingerprint = await fingerprintV4MacroOutput(row);
  return { row };
}

function assertKernelState(state) {
  if (!state || state.modelVersion !== V4_RUN_MODEL_VERSION || !state.runState || !state.profileRef || !state.initialConditions) fail('Ungültiger V4-Makrolauf.');
  if (state.runState.runId !== state.identity?.runId || state.financeState?.runId !== state.identity?.runId) fail('V4-Run-Identitäten stimmen nicht überein.');
}

export function createV4MacroRun({
  scenarioId = 'base-2027',
  seed = 'seed-001',
  startDate = '2027-01-01',
  spiBasketVersion = V4_SPI_BASKET_VERSION,
  macroInputsByPeriod = {},
} = {}) {
  if (!scenarioId || !seed || !validDate(startDate) || startDate !== '2027-01-01') fail('V4-Makroprofil benötigt einen Start am 01.01.2027.');
  if (typeof spiBasketVersion !== 'string' || !spiBasketVersion.trim()) fail('V4-SPI-Warenkorbversion fehlt.');
  const runId = `V4|${scenarioId}|${seed}|${startDate}`;
  const profileRef = {
    profileId: V4_MRO_PROFILE_VERSION,
    parameterSetId: V4_MRO_PARAMETER_SET_ID,
    dataVintage: '2026-11-14',
    spiBasketVersion,
  };
  const initialConditions = createInitialConditions(spiBasketVersion);
  return {
    modelVersion: V4_RUN_MODEL_VERSION,
    identity: { runId, scenarioId, seed, startDate },
    profileRef,
    initialConditions,
    runState: {
      runId,
      currentDate: startDate,
      lastClosedDate: null,
      activeDay: null,
      macroInputsByPeriod: deepClone(macroInputsByPeriod),
      macroPeriods: [],
      events: [],
      dayOpenFingerprints: {},
      dayCloseFingerprints: {},
      pendingMacroPeriods: [],
    },
    financeState: { runId, modelVersion: V4_FINANCE_MODEL_VERSION, dispoRateRefs: [] },
  };
}

export async function openV4MacroDay(state) {
  assertKernelState(state);
  if (state.runState.activeDay) fail('Ein V4-Simulationstag ist bereits geöffnet.');
  const date = state.runState.currentDate;
  if (!validDate(date) || !isWorkday(date)) fail('V4-Tagescursor muss auf einem Werktag liegen.');
  if (state.runState.lastClosedDate && date !== nextWorkday(state.runState.lastClosedDate)) fail('V4-Tagescursor ist nicht der nächste Werktag nach dem Abschluss.');
  const next = deepClone(state);
  const period = monthOf(date);
  if (date === firstWorkdayOfMonth(period) && !next.runState.macroPeriods.some(row => row.period === period)
    && !next.runState.pendingMacroPeriods.some(row => row.period === period)) {
    const previousPeriod = periodShift(period, -1);
    const priorPending = next.runState.pendingMacroPeriods.find(item => item.period < period);
    const lastRecordedPeriod = next.runState.macroPeriods.at(-1)?.period ?? null;
    const periodGap = period !== '2027-01' && lastRecordedPeriod !== previousPeriod;
    const built = priorPending || periodGap
      ? { pending: createPendingMacro(period, 'prior_macro_period_pending_or_missing', priorPending?.period ?? previousPeriod) }
      : await buildMacroMonth(next, period);
    if (built.pending) next.runState.pendingMacroPeriods.push(built.pending);
    else {
      const row = built.row;
      const eventId = `${next.identity.runId}|macro_month|${period}`;
      const event = {
        eventId,
        idempotencyKey: eventId,
        type: 'macro_month',
        period,
        occurredAt: row.processingDate,
        effectiveFrom: row.effectiveFrom,
        sourceType: row.sourceType,
        sourceRef: row.sourceRef,
        inputFingerprint: row.inputFingerprint,
        outputFingerprint: row.outputFingerprint,
      };
      next.runState.macroPeriods.push(row);
      next.runState.events.push(event);
      next.financeState.dispoRateRefs.push({
        effectiveDate: row.effectiveFrom,
        mroPeriod: row.period,
        mroPctPA: row.mroPctPA,
        spreadPp: DISPO_SPREAD_PP,
        appliedDecisionId: 'D-0191',
        annualDispoRatePctPA: row.dispoPctPA,
        macroOutputFingerprint: row.outputFingerprint,
      });
      next.runState.pendingMacroPeriods = next.runState.pendingMacroPeriods.filter(item => item.period !== period);
    }
  }
  const macro = next.runState.macroPeriods.find(row => row.period === period);
  const fingerprint = await fingerprintV4Json({
    runId: next.identity.runId,
    date,
    lastClosedDate: next.runState.lastClosedDate,
    macroOutputFingerprint: macro?.outputFingerprint ?? null,
    pendingMacro: next.runState.pendingMacroPeriods.find(row => row.period === period) ?? null,
    seed: next.identity.seed,
  });
  next.runState.dayOpenFingerprints[date] = fingerprint;
  next.runState.activeDay = { date, status: 'open', macroStatus: macro ? 'ready' : 'PENDING' };
  return next;
}

export async function closeV4MacroDay(state) {
  assertKernelState(state);
  const active = state.runState.activeDay;
  if (!active || active.status !== 'open' || active.date !== state.runState.currentDate) fail('Kein passender V4-Simulationstag ist geöffnet.');
  const next = deepClone(state);
  const date = active.date;
  next.runState.dayCloseFingerprints[date] = await fingerprintV4Json({
    runId: next.identity.runId,
    date,
    dayOpenFingerprint: next.runState.dayOpenFingerprints[date],
    dayState: 'closed',
  });
  next.runState.lastClosedDate = date;
  next.runState.currentDate = nextWorkday(date);
  next.runState.activeDay = null;
  return next;
}

export function createV4MacroSaveInput(state) {
  assertKernelState(state);
  if (state.runState.activeDay) fail('V4-Speicherung ist nur vor Start oder nach Tagesabschluss zulässig.');
  const saveBoundary = state.runState.lastClosedDate === null ? 'before-start' : 'after-day-close';
  const savedAtSimulationDate = saveBoundary === 'before-start'
    ? state.identity.startDate
    : state.runState.currentDate;
  return {
    identity: {
      ...state.identity,
      savedAtSimulationDate,
      saveBoundary,
      ...(saveBoundary === 'after-day-close' ? { lastClosedDate: state.runState.lastClosedDate } : {}),
    },
    profileRef: deepClone(state.profileRef),
    initialConditions: deepClone(state.initialConditions),
    runState: deepClone(state.runState),
    financeState: deepClone(state.financeState),
  };
}

export async function restoreV4MacroRun(envelope) {
  const restored = await restoreV4RunSave(envelope);
  const state = {
    modelVersion: V4_RUN_MODEL_VERSION,
    identity: {
      runId: restored.identity.runId,
      scenarioId: restored.identity.scenarioId,
      seed: restored.identity.seed,
      startDate: restored.identity.startDate,
    },
    profileRef: restored.profileRef,
    initialConditions: restored.initialConditions,
    runState: restored.runState,
    financeState: restored.financeState,
  };
  assertKernelState(state);
  await verifyV4MacroReplay(state);
  return state;
}

export async function verifyV4MacroReplay(state) {
  assertKernelState(state);
  const rows = state.runState.macroPeriods;
  const events = state.runState.events;
  if (rows.length !== events.length || state.financeState.dispoRateRefs.length !== rows.length) fail('V4-Makromonate, Events und D-0191-RateRefs müssen 1:1 sein.');
  const seen = new Set();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const input = row.spiInputSnapshot;
    if (row.effectiveFrom !== `${row.period}-01` || row.processingDate !== firstWorkdayOfMonth(row.period)) fail('V4-Wirksamkeits-/Verarbeitungsdatum ist nicht reproduzierbar.');
    if (row.period === '2027-01') {
      if (input?.kind !== 'warm_start' || input.inflationYoyPct !== 2) fail('Januar-2027 benötigt den D-0192-Warm-start.');
    } else {
      if (input?.kind !== 'yoy_index_pair' || input.inputPeriod !== periodShift(row.period, -1)
        || input.comparisonPeriod !== periodShift(input.inputPeriod, -12)
        || Math.abs(input.inflationYoyPct - (input.inputIndex / input.comparisonIndex - 1) * 100) > 1e-10
        || Math.abs(row.inflationYoyPct - input.inflationYoyPct) > 1e-10) fail('V4-SPI-Jahresvergleich ist nicht reproduzierbar.');
    }
    if (row.sourceType === 'observed') {
      const observation = input?.observedMro;
      if (!observation || observation.ratePctPA !== row.mroPctPA || observation.effectiveFrom !== row.observationEffectiveFrom
        || observation.observationId !== row.observationId || observation.publicationVintage !== row.publicationVintage
        || observation.sourceRef !== row.sourceRef || !validDate(observation.effectiveFrom) || observation.effectiveFrom > row.effectiveFrom) fail('Beobachteter MRO ist nicht vollständig an seine Quelle und Wirksamkeit gebunden.');
    }
    const expectedMro = row.sourceType === 'observed'
      ? row.mroPctPA
      : MRO_ANCHOR + MRO_SLOPE * (row.inflationYoyPct - INFLATION_TARGET);
    if (!['observed', 'synthetic_scenario'].includes(row.sourceType)
      || Math.abs(expectedMro - row.mroPctPA) > 1e-10
      || Math.abs(row.dispoPctPA - (row.mroPctPA + DISPO_SPREAD_PP)) > 1e-10
      || row.financeEffect !== 'none') fail('V4-MRO-/Dispo-Replay weicht von D-0191/D-0192 ab.');
    const expectedInput = await fingerprintV4MacroInput(row);
    const expectedOutput = await fingerprintV4MacroOutput(row);
    if (row.inputFingerprint !== expectedInput || row.outputFingerprint !== expectedOutput) fail('V4-Makro-Fingerprint ist nicht reproduzierbar.');
    const event = events[i];
    if (!event || event.type !== 'macro_month' || event.period !== row.period || event.eventId !== event.idempotencyKey
      || event.occurredAt !== row.processingDate || event.effectiveFrom !== row.effectiveFrom
      || event.inputFingerprint !== row.inputFingerprint || event.outputFingerprint !== row.outputFingerprint) fail('V4-macro_month-Event ist nicht an den Makrosnapshot gebunden.');
    const ref = state.financeState.dispoRateRefs[i];
    if (ref.mroPeriod !== row.period || ref.mroPctPA !== row.mroPctPA || ref.spreadPp !== DISPO_SPREAD_PP
      || ref.appliedDecisionId !== 'D-0191' || ref.annualDispoRatePctPA !== row.dispoPctPA
      || ref.macroOutputFingerprint !== row.outputFingerprint) fail('Nichtbuchende V4-RateRef ist nicht replaygebunden.');
    if (seen.has(row.period) || (i && periodShift(rows[i - 1].period, 1) !== row.period)) fail('V4-Makromonate sind doppelt oder nicht chronologisch.');
    seen.add(row.period);
  }
  const eventIds = new Set();
  for (const event of events) {
    if (eventIds.has(event.eventId) || !event.eventId) fail('Doppeltes V4-Makroevent.');
    eventIds.add(event.eventId);
  }
  return true;
}








