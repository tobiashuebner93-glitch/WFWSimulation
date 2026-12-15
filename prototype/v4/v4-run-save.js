export const V4_RUN_SAVE_FORMAT = 'wfwsimulation.browser-save';
export const V4_RUN_SAVE_VERSION = 'V4-RUN-SAVE-1';
export const V4_RUN_MODEL_VERSION = 'V4-RUN-1';
export const V4_MRO_PROFILE_VERSION = 'v4-mro-profile-v1';
export const V4_MRO_FORMULA_ID = 'a02.v4.mro.inflation-affine-monthly.v1';
export const V4_FINANCE_MODEL_VERSION = 'V4-FINANCE-1';
export const V4_CANONICALIZATION = 'JCS-RFC8785';
const SPREAD_PP = 5.5;
const equalRate = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-10;
const fail = message => { throw new TypeError(message); };

function assertUnicode(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) fail('Ungültige Unicode-Zeichenfolge im Save.');
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) fail('Ungültige Unicode-Zeichenfolge im Save.');
  }
}
function assertIJson(value, depth = 0) {
  if (depth > 256) fail('JSON-Struktur ist zu tief.');
  if (value === null || typeof value === 'boolean') return;
  if (typeof value === 'string') return assertUnicode(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) fail('Save enthält keine endliche JSON-Zahl.');
    return;
  }
  if (Array.isArray(value)) { for (const item of value) assertIJson(item, depth + 1); return; }
  if (typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    for (const [key, item] of Object.entries(value)) { assertUnicode(key); assertIJson(item, depth + 1); }
    return;
  }
  fail('Save enthält einen nicht unterstützten JSON-Wert.');
}

// RFC 8785 property ordering follows UTF-16 code units; ECMAScript's default
// string sort and JSON number/string serialization provide those primitives.
export function canonicalizeV4Json(value, { safeIntegers = false } = {}) {
  const encode = (item, depth) => {
    if (depth > 256) fail('JSON-Struktur ist zu tief.');
    if (item === null || typeof item === 'boolean') return JSON.stringify(item);
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) fail('Save enthält keine endliche JSON-Zahl.');
      if (safeIntegers && Number.isInteger(item) && !Number.isSafeInteger(item)) {
        fail('Ganzzahl-Lexem außerhalb des sicheren IEEE-754-Bereichs; als Zeichenfolge speichern.');
      }
      return JSON.stringify(item);
    }
    if (typeof item === 'string') {
      assertUnicode(item);
      return JSON.stringify(item);
    }
    if (Array.isArray(item)) {
      const entries = [];
      for (const element of item) entries.push(encode(element, depth + 1));
      return `[${entries.join(',')}]`;
    }
    if (typeof item === 'object' && (Object.getPrototypeOf(item) === Object.prototype || Object.getPrototypeOf(item) === null)) {
      return `{${Object.keys(item).sort().map(key => {
        assertUnicode(key);
        return `${JSON.stringify(key)}:${encode(item[key], depth + 1)}`;
      }).join(',')}}`;
    }
    fail('Save enthält einen nicht unterstützten JSON-Wert.');
  };
  return encode(value, 0);
}
export async function fingerprintCanonicalV4Json(canonicalJson) {
  const bytes = new TextEncoder().encode(canonicalJson);
  if (!globalThis.crypto?.subtle) fail('SHA-256 ist in dieser Browserumgebung nicht verfügbar.');
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
  return `sha256:${Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')}`;
}
const sha256 = value => fingerprintCanonicalV4Json(canonicalizeV4Json(value));
export const fingerprintV4Json = value => sha256(value);
export async function fingerprintV4MacroInput(row) {
  return sha256({ period: row.period, inputPeriod: row.inputPeriod, inflationYoyPct: row.inflationYoyPct,
    sourceType: row.sourceType, sourceRef: row.sourceRef, formulaId: row.formulaId,
    parameterSetId: row.parameterSetId, dataVintage: row.dataVintage, spiBasketVersion: row.spiBasketVersion,
    spiInputSnapshot: row.spiInputSnapshot ?? null,
    ...(row.sourceType === 'observed' ? { observedMroPctPA: row.mroPctPA, observationId: row.observationId, publicationVintage: row.publicationVintage } : {}) });
}
export async function fingerprintV4MacroOutput(row) {
  return sha256({ period: row.period, effectiveFrom: row.effectiveFrom, processingDate: row.processingDate, mroPctPA: row.mroPctPA,
    dispoPctPA: row.dispoPctPA, sourceType: row.sourceType, sourceRef: row.sourceRef,
    formulaId: row.formulaId, parameterSetId: row.parameterSetId, dataVintage: row.dataVintage,
    spiBasketVersion: row.spiBasketVersion,
    ...(row.sourceType === 'observed' ? { observationId: row.observationId, publicationVintage: row.publicationVintage } : {}) });
}const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([name]) => name !== key));
const isWorkday = date => ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
const nextWorkday = date => { let next = new Date(Date.parse(`${date}T12:00:00Z`) + 86400000).toISOString().slice(0, 10); while (!isWorkday(next)) next = new Date(Date.parse(`${next}T12:00:00Z`) + 86400000).toISOString().slice(0, 10); return next; };const monthIndex = period => {
  if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) fail('Ungültiger Monatsbezug im V4-Save.');
  const [year, month] = period.split('-').map(Number);
  return year * 12 + month - 1;
};
const nextMonth = period => { const index = monthIndex(period) + 1; return `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`; };
const firstWorkdayOfMonth = period => {
  const [year, month] = period.split('-').map(Number);
  let date = `${year}-${String(month).padStart(2, '0')}-01`;
  while (!isWorkday(date)) date = new Date(Date.parse(`${date}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  return date;
};
const monthDistance = (a, b) => monthIndex(b) - monthIndex(a);
const expectedSpi = (baseIndex, monthlyFactor, period, basePeriod) => baseIndex / monthlyFactor ** monthDistance(period, basePeriod);

// Small strict JSON parser: JSON.parse alone discards duplicate object names,
// so inspect names while parsing before accepting an imported save.
export function parseStrictV4Json(text) {
  if (typeof text !== 'string') fail('Die Sicherung muss UTF-8-JSON-Text sein.');
  let at = 0;
  const ws = () => { while (/[\u0020\u0009\u000a\u000d]/.test(text[at] ?? '\0') && at < text.length) at++; };
  const string = () => {
    const start = at++;
    while (at < text.length) {
      const ch = text[at++];
      if (ch === '"') {
        let parsed;
        try { parsed = JSON.parse(text.slice(start, at)); } catch { fail(`Ungültige JSON-Zeichenfolge bei Zeichen ${start}.`); }
        assertUnicode(parsed);
        return parsed;
      }
      if (ch === '\\') { if (at >= text.length) fail('Unvollständige JSON-Escape-Sequenz.'); at++; }
      else if (ch.charCodeAt(0) < 0x20) fail('Nicht escaptes Steuerzeichen im JSON.');
    }
    fail('Nicht abgeschlossene JSON-Zeichenfolge.');
  };
  const value = depth => {
    if (depth > 256) fail('JSON-Struktur ist zu tief.');
    ws(); const ch = text[at];
    if (ch === '"') return string();
    if (ch === '{') {
      at++; ws(); const object = Object.create(null); const names = new Set();
      if (text[at] === '}') { at++; return object; }
      while (at < text.length) {
        ws(); if (text[at] !== '"') fail('JSON-Objektschlüssel muss eine Zeichenfolge sein.');
        const key = string(); if (names.has(key)) fail(`Doppelter JSON-Objektschlüssel: ${key}`); names.add(key);
        ws(); if (text[at++] !== ':') fail('Doppelpunkt im JSON-Objekt fehlt.');
        object[key] = value(depth + 1); ws(); const delim = text[at++];
        if (delim === '}') return object;
        if (delim !== ',') fail('Ungültiger Trenner im JSON-Objekt.');
      }
      fail('Nicht abgeschlossenes JSON-Objekt.');
    }
    if (ch === '[') {
      at++; ws(); const array = [];
      if (text[at] === ']') { at++; return array; }
      while (at < text.length) { array.push(value(depth + 1)); ws(); const delim = text[at++]; if (delim === ']') return array; if (delim !== ',') fail('Ungültiger Trenner im JSON-Array.'); }
      fail('Nicht abgeschlossenes JSON-Array.');
    }
    for (const [literal, parsed] of [['true', true], ['false', false], ['null', null]]) if (text.startsWith(literal, at)) { at += literal.length; return parsed; }
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(at));
    if (match) { at += match[0].length; const number = Number(match[0]); if (!Number.isFinite(number)) fail('JSON-Zahl liegt außerhalb des endlichen IEEE-754-Bereichs.'); if (Number.isInteger(number) && !Number.isSafeInteger(number)) fail('Ganzzahl-Lexem außerhalb des sicheren IEEE-754-Bereichs; als Zeichenfolge speichern.'); return number; }
    fail(`Ungültiger JSON-Wert bei Zeichen ${at}.`);
  };
  const parsed = value(0); ws(); if (at !== text.length) fail(`Unerwarteter Inhalt nach JSON-Ende bei Zeichen ${at}.`); assertIJson(parsed); return parsed;
}
function assertProfile(profileRef, versions) {
  if (!profileRef || profileRef.profileId !== V4_MRO_PROFILE_VERSION || profileRef.dataVintage !== '2026-11-14'
    || profileRef.parameterSetId !== 'v4-mro-synthetic-baseline-2026-11-v1'
    || typeof profileRef.spiBasketVersion !== 'string' || !profileRef.spiBasketVersion.trim()
    || versions.spiBasket !== profileRef.spiBasketVersion) fail('V4-Profil-/Warenkorbversion ist nicht exakt gebunden.');
}function assertInitialConditions(initial, profileRef) {
  if (!initial || initial.version !== 'V4-INITIAL-CONDITIONS-1' || initial.sourceType !== 'synthetic_initial_condition' || typeof initial.sourceRef !== 'string' || !initial.sourceRef.trim()
    || initial.assumptionStatus !== 'synthetic_uncalibrated' || initial.formulaId !== V4_MRO_FORMULA_ID
    || initial.parameterSetId !== profileRef.parameterSetId || initial.dataVintage !== '2026-11-14') fail('V4-Initialbedingungen haben eine unbekannte Version oder Provenienz.');
  const spi = initial.spi;
  if (!spi || spi.basketVersion !== profileRef.spiBasketVersion || spi.basePeriod !== '2027-01' || spi.baseIndex !== 100
    || spi.annualInflationPct !== 2 || !equalRate(spi.monthlyFactor, (1.02) ** (1 / 12)) || !Array.isArray(spi.history)) fail('Synthetische SPI-Initialisierung passt nicht zu D-0192.');
  const periods = [];
  for (let d = monthIndex('2025-12'); d <= monthIndex('2026-12'); d++) periods.push(`${Math.floor(d / 12)}-${String(d % 12 + 1).padStart(2, '0')}`);
  if (spi.history.length !== periods.length) fail('SPI-Vorgeschichte muss lückenlos von 2025-12 bis 2026-12 vorliegen.');
  spi.history.forEach((row, i) => { if (row?.period !== periods[i] || !equalRate(row.index, expectedSpi(spi.baseIndex, spi.monthlyFactor, row.period, spi.basePeriod))) fail('SPI-Vorgeschichte ist nicht reproduzierbar oder lückenlos.'); });
  const warm = initial.macroWarmStart;
  if (!warm || warm.inputPeriod !== '2026-12' || warm.effectiveForPeriod !== '2027-01' || warm.inflationYoyPct !== 2
    || warm.sourceType !== 'synthetic_initial_condition' || warm.sourceRef !== initial.sourceRef) fail('MRO-Warm-start fehlt oder weicht von D-0192 ab.');
}
async function assertRunReplay(runState, identity, initial) {
  if (!runState || runState.runId !== identity.runId || runState.currentDate !== identity.savedAtSimulationDate
    || runState.lastClosedDate !== (identity.lastClosedDate ?? null) || runState.activeDay !== null
    || runState.initialConditionsFingerprint !== initial.fingerprint || !Array.isArray(runState.macroPeriods)
    || !Array.isArray(runState.events)) fail('Run ist nicht an geschlossene Tagesgrenze und Initialbedingungen gebunden.');
  const pendingRows = runState.pendingMacroPeriods;
  if (!Array.isArray(pendingRows)) fail('PENDING-Makromonate müssen als Liste gespeichert sein.');
  const pendingReasons = new Set(['missing_or_invalid_warm_start', 'missing_or_invalid_spi_input', 'missing_or_invalid_mro_observation', 'prior_macro_period_pending_or_missing']);
  const pendingPeriods = new Set(); let previousPendingPeriod = null;
  for (const [pendingIndex, pending] of pendingRows.entries()) {
    monthIndex(pending?.period);
    if (pending.status !== 'PENDING' || !pendingReasons.has(pending.reason) || pending.financeEffect !== 'none'
      || !(pending.sourceRef === null || typeof pending.sourceRef === 'string')) fail('PENDING-Makromonat hat ein ungültiges Format oder eine unzulässige Wirkung.');
    if (pending.reason === 'prior_macro_period_pending_or_missing') {
      monthIndex(pending.sourceRef);
      if (monthIndex(pending.sourceRef) >= monthIndex(pending.period)) fail('PENDING-Verweis muss auf eine frühere Makroperiode zeigen.');
      const previousIndex = monthIndex(pending.period) - 1;
      const previousPeriod = `${Math.floor(previousIndex / 12)}-${String(previousIndex % 12 + 1).padStart(2, '0')}`;
      const priorPending = pendingRows.slice(0, pendingIndex).find(row => row?.period < pending.period);
      if (pending.sourceRef !== (priorPending?.period ?? previousPeriod)) fail('PENDING-Verweis weicht von der erwarteten Vorperiode ab.');
    } else if (pending.sourceRef !== null) fail('PENDING-Makromonat führt für diesen Grund keine Quellperiode.');
    if (pendingPeriods.has(pending.period) || (previousPendingPeriod && monthIndex(pending.period) <= monthIndex(previousPendingPeriod))) fail('PENDING-Makromonate sind doppelt oder nicht chronologisch.');
    if (runState.macroPeriods.some(row => row.period === pending.period)) fail('Makroperiode kann nicht gleichzeitig berechnet und PENDING sein.');
    pendingPeriods.add(pending.period); previousPendingPeriod = pending.period;
  }
  const dayOpen = runState.dayOpenFingerprints;
  const dayClose = runState.dayCloseFingerprints;
  const isFingerprintMap = value => value && typeof value === 'object' && !Array.isArray(value)
    && Object.values(value).every(ref => typeof ref === 'string' && /^sha256:[0-9a-f]{64}$/.test(ref));
  if (!isFingerprintMap(dayOpen) || !isFingerprintMap(dayClose)) fail('Ungültige Tagesstart-/Tagesabschluss-Fingerprintliste.');
  if (identity.saveBoundary === 'before-start') {
    if (runState.macroPeriods.length || runState.events.length || pendingRows.length || Object.keys(dayOpen).length || Object.keys(dayClose).length) fail('Pre-Start-Save darf noch keine Laufereignisse oder Tagesfingerprints enthalten.');
    return;
  }
  if (!isWorkday(identity.startDate) || !isWorkday(identity.lastClosedDate)) fail('Tagesfingerprints benötigen einen Werktagsstart und Werktagsschluss.');
  const firstPeriodIndex = monthIndex('2027-01');
  const lastClosedPeriodIndex = monthIndex(identity.lastClosedDate.slice(0, 7));
  const coveredPeriods = new Set();
  for (const row of runState.macroPeriods) {
    const index = monthIndex(row.period);
    if (index < firstPeriodIndex || index > lastClosedPeriodIndex) fail('Makromonat liegt außerhalb des vom Lauf erreichten Periodenbereichs.');
    coveredPeriods.add(row.period);
  }
  for (const row of pendingRows) {
    const index = monthIndex(row.period);
    if (index < firstPeriodIndex || index > lastClosedPeriodIndex) fail('PENDING-Makromonat liegt außerhalb des vom Lauf erreichten Periodenbereichs.');
    coveredPeriods.add(row.period);
  }
  for (let index = firstPeriodIndex; index <= lastClosedPeriodIndex; index++) {
    const period = `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`;
    if (!coveredPeriods.has(period)) fail(`Makromonat fehlt im Replayverlauf (${period}); er muss berechnet oder PENDING sein.`);
  }
  const expectedDates = [];
  for (let date = identity.startDate; date <= identity.lastClosedDate; date = new Date(Date.parse(`${date}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)) {
    if (isWorkday(date)) expectedDates.push(date);
  }
  const expectedKeys = expectedDates;
  const openKeys = Object.keys(dayOpen).sort(); const closeKeys = Object.keys(dayClose).sort();
  if (openKeys.length !== expectedKeys.length || closeKeys.length !== expectedKeys.length
    || expectedKeys.some(date => !Object.hasOwn(dayOpen, date) || !Object.hasOwn(dayClose, date))) fail('Tagesstart- und Tagesabschluss-Fingerprints müssen jeden abgeschlossenen Werktag genau abdecken.');
  let priorClosedDate = null;
  for (const date of expectedDates) {
    const period = date.slice(0, 7);
    const macro = runState.macroPeriods.find(row => row.period === period);
    const pending = pendingRows.find(row => row.period === period) ?? null;
    const expectedOpen = await fingerprintV4Json({ runId: identity.runId, date, lastClosedDate: priorClosedDate,
      macroOutputFingerprint: macro?.outputFingerprint ?? null, pendingMacro: pending, seed: identity.seed });
    if (dayOpen[date] !== expectedOpen) fail(`Tagesstart-Fingerprint stimmt nicht mit dem Replay überein (${date}).`);
    const expectedClose = await fingerprintV4Json({ runId: identity.runId, date, dayOpenFingerprint: expectedOpen, dayState: 'closed' });
    if (dayClose[date] !== expectedClose) fail(`Tagesabschluss-Fingerprint stimmt nicht mit dem Replay überein (${date}).`);
    priorClosedDate = date;
  }
  const seenPeriods = new Set(); let previousPeriod = null;
  for (const row of runState.macroPeriods) {
    monthIndex(row.period);
    if (row.effectiveFrom !== `${row.period}-01` || row.processingDate !== firstWorkdayOfMonth(row.period) || row.formulaId !== V4_MRO_FORMULA_ID
      || row.parameterSetId !== initial.parameterSetId || row.spiBasketVersion !== initial.spi.basketVersion
      || nextMonth(row.inputPeriod) !== row.period) fail('Makromonat hat inkonsistente Periode, Wirksamkeit oder Modellversion.');
    if (row.sourceType === 'synthetic_scenario' && !equalRate(row.mroPctPA, 2.65 + 0.5 * (row.inflationYoyPct - 2.0))) fail('Synthetischer MRO-Replay stimmt nicht mit D-0192 überein.');
    if (row.sourceType === 'observed' && (!row.observationId || !row.publicationVintage)) fail('Beobachteter MRO benötigt Quellen- und Veröffentlichungsstand.');
    if (!equalRate(row.dispoPctPA, row.mroPctPA + SPREAD_PP)) fail('Dispozins-Replay stimmt nicht mit D-0191 überein.');
    if (!['synthetic_scenario', 'observed'].includes(row.sourceType) || !row.sourceRef || !row.inputFingerprint || !row.outputFingerprint) fail('Makromonat-Provenienz oder Fingerprint fehlt.');
    if (row.inputFingerprint !== await fingerprintV4MacroInput(row) || row.outputFingerprint !== await fingerprintV4MacroOutput(row)) fail('Makro-Eingabe-/Ausgabefingerprint stimmt nicht mit den gespeicherten Werten überein.');
    if (seenPeriods.has(row.period)) fail('Doppelter Makromonat im V4-Run.');
    if (previousPeriod && nextMonth(previousPeriod) !== row.period) fail('Lücke oder falsche Reihenfolge im Makromonatsverlauf.');
    seenPeriods.add(row.period); previousPeriod = row.period;
  }
  if (runState.macroPeriods.length < 1 || runState.macroPeriods[0].period !== '2027-01') fail('V4-Replay muss mit dem belegten Januar-2027-Warm-start beginnen.');
  const first = runState.macroPeriods[0];
  if (first.inputPeriod !== initial.macroWarmStart.inputPeriod || first.inflationYoyPct !== initial.macroWarmStart.inflationYoyPct) fail('Erste Makroperiode ist nicht an den freigegebenen Warm-start gebunden.');
  const seenIds = new Set(); const seenKeys = new Set(); let priorDate = '';
  for (const event of runState.events) {
    if (!event || event.type !== 'macro_month' || typeof event.eventId !== 'string' || !event.eventId
      || typeof event.idempotencyKey !== 'string' || !event.idempotencyKey) fail('Unbekannter Ereignistyp oder fehlender Event-/Idempotenzschlüssel.');
    if (event.eventId !== `${identity.runId}|macro_month|${event.period}` || event.idempotencyKey !== event.eventId) fail('V4-Event-ID ist nicht an den gespeicherten Lauf gebunden.');
    if (seenIds.has(event.eventId) || seenKeys.has(event.idempotencyKey)) fail('Doppeltes Event oder Idempotenzschlüssel im V4-Log.');
    if (priorDate && event.occurredAt < priorDate) fail('V4-Eventlog ist nicht chronologisch stabil sortiert.');
    seenIds.add(event.eventId); seenKeys.add(event.idempotencyKey); priorDate = event.occurredAt;
  }
  if (runState.events.length !== runState.macroPeriods.length) fail('Makromonat-Events und Snapshots sind nicht 1:1.');
  for (let i = 0; i < runState.macroPeriods.length; i++) {
    const row = runState.macroPeriods[i]; const event = runState.events[i];
    if (!event || event.period !== row.period || event.eventId !== event.idempotencyKey || event.occurredAt !== firstWorkdayOfMonth(row.period)
      || event.effectiveFrom !== row.effectiveFrom || event.sourceType !== row.sourceType || event.sourceRef !== row.sourceRef
      || event.initialConditionsFingerprint !== initial.fingerprint || event.inputFingerprint !== row.inputFingerprint
      || event.outputFingerprint !== row.outputFingerprint) fail('Makro-Event und gespeicherter Snapshot weichen voneinander ab.');
  }
}function validateVersions(envelope) {
  if (envelope.format !== V4_RUN_SAVE_FORMAT || envelope.saveVersion !== V4_RUN_SAVE_VERSION) fail('Nicht unterstütztes V4-Sicherungsformat.');
  const v = envelope.versions;
  const versionKeys = ['canonicalization', 'financeModel', 'macroModel', 'profile', 'runModel', 'spiBasket'];
  if (!v || Object.keys(v).sort().join('|') !== versionKeys.join('|')) fail('V4-Versionstabelle enthält fehlende oder unbekannte Schlüssel.');
  if (!v || v.runModel !== V4_RUN_MODEL_VERSION || v.profile !== V4_MRO_PROFILE_VERSION || v.macroModel !== V4_MRO_FORMULA_ID
    || v.financeModel !== V4_FINANCE_MODEL_VERSION || v.canonicalization !== V4_CANONICALIZATION || typeof v.spiBasket !== 'string' || !v.spiBasket) fail('V4-Sicherung nutzt eine unbekannte oder unvollständige Versionskombination.');
  if (Array.isArray(envelope.criticalExtensions) && envelope.criticalExtensions.length) fail('Sicherung verlangt eine nicht unterstützte kritische Erweiterung.');
}
function validateIdentity(identity) {
  const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
    && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
  if (!identity || typeof identity.runId !== 'string' || !identity.runId.startsWith('V4|') || !identity.scenarioId || !identity.seed
    || !validDate(identity.startDate) || !validDate(identity.savedAtSimulationDate)
    || !['before-start', 'after-day-close'].includes(identity.saveBoundary)) fail('V4-Laufidentität oder Speichergrenze ist ungültig.');
  if (identity.saveBoundary === 'before-start' && (identity.savedAtSimulationDate !== identity.startDate || identity.lastClosedDate != null)) fail('V4-Startsave muss vor dem ersten Tag liegen.');
  if (identity.saveBoundary === 'after-day-close' && (!validDate(identity.lastClosedDate)
    || identity.lastClosedDate < identity.startDate || nextWorkday(identity.lastClosedDate) !== identity.savedAtSimulationDate)) fail('V4-Day-close-Save muss den nächsten Werktag-Cursor und den zuletzt geschlossenen Tag getrennt belegen.');
}async function verifyEnvelope(envelope) {
  validateVersions(envelope); validateIdentity(envelope.identity); assertProfile(envelope.profileRef, envelope.versions);
  assertInitialConditions(envelope.initialConditions, envelope.profileRef);
  if (envelope.identity.savedAtSimulationDate < envelope.identity.startDate) fail('Savezeit liegt vor dem Simulationsstart.');
  await assertRunReplay(envelope.runState, envelope.identity, envelope.initialConditions);
  if (!envelope.financeState || envelope.financeState.runId !== envelope.identity.runId || envelope.financeState.modelVersion !== V4_FINANCE_MODEL_VERSION) fail('Finanzzustand fehlt oder passt nicht zum V4-Lauf/Finanzmodell.');
  const rateRefs = envelope.financeState.dispoRateRefs;
  if (!Array.isArray(rateRefs) || rateRefs.length !== envelope.runState.macroPeriods.length) fail('Finanzzinsreferenzen und Makromonate sind nicht 1:1.');
  for (let i = 0; i < rateRefs.length; i++) {
    const ref = rateRefs[i]; const macro = envelope.runState.macroPeriods[i];
    if (!macro || ref.effectiveDate !== macro.effectiveFrom || ref.mroPeriod !== macro.period || ref.mroPctPA !== macro.mroPctPA
      || ref.spreadPp !== SPREAD_PP || ref.appliedDecisionId !== 'D-0191' || ref.annualDispoRatePctPA !== macro.dispoPctPA
      || ref.macroOutputFingerprint !== macro.outputFingerprint) fail('Finanzzinsreferenz ist nicht an den gespeicherten Makrosnapshot gebunden.');
  }
  const integrity = envelope.integrity;
  if (!integrity || integrity.algorithm !== 'SHA-256' || integrity.canonicalization !== V4_CANONICALIZATION) fail('Integritätsformat ist unbekannt.');
  if (integrity.initialConditionsFingerprint !== envelope.initialConditions.fingerprint
    || integrity.runStateFingerprint !== await sha256(envelope.runState)
    || integrity.financeStateFingerprint !== await sha256(envelope.financeState)
    || integrity.eventLogFingerprint !== await sha256(envelope.runState.events)
    || envelope.initialConditions.fingerprint !== await sha256(without(envelope.initialConditions, 'fingerprint'))
    || integrity.envelopeFingerprint !== await sha256({ ...envelope, integrity: without(integrity, 'envelopeFingerprint') })) fail('SHA-256-Integritätsprüfung der V4-Sicherung fehlgeschlagen.');
  return envelope;
}
export async function createV4RunSaveEnvelope(input) {
  if (!input || typeof input !== 'object') fail('V4-Save-Eingabe fehlt.');
  const clone = structuredClone(input);
  const versions = { runModel: V4_RUN_MODEL_VERSION, profile: V4_MRO_PROFILE_VERSION, macroModel: V4_MRO_FORMULA_ID,
    spiBasket: clone.profileRef?.spiBasketVersion, financeModel: V4_FINANCE_MODEL_VERSION, canonicalization: V4_CANONICALIZATION };
  const initialConditions = { ...clone.initialConditions, fingerprint: await sha256(without(clone.initialConditions, 'fingerprint')) };
  const runState = { ...clone.runState, runId: clone.identity?.runId, initialConditionsFingerprint: initialConditions.fingerprint,
    events: (clone.runState?.events ?? []).map(event => event?.type === 'macro_month' ? { ...event, initialConditionsFingerprint: initialConditions.fingerprint } : event) };
  const envelope = { format: V4_RUN_SAVE_FORMAT, saveVersion: V4_RUN_SAVE_VERSION, versions,
    identity: clone.identity, profileRef: clone.profileRef, initialConditions, runState, financeState: clone.financeState ?? null,
    integrity: { algorithm: 'SHA-256', canonicalization: V4_CANONICALIZATION } };
  envelope.integrity.initialConditionsFingerprint = initialConditions.fingerprint;
  envelope.integrity.runStateFingerprint = await sha256(runState);
  envelope.integrity.financeStateFingerprint = await sha256(envelope.financeState);
  envelope.integrity.eventLogFingerprint = await sha256(runState.events);
  envelope.integrity.envelopeFingerprint = await sha256(envelope);
  await verifyEnvelope(envelope);
  return envelope;
}
export async function restoreV4RunSave(text) {
  const envelope = typeof text === 'string' ? parseStrictV4Json(text) : structuredClone(text);
  await verifyEnvelope(envelope);
  return structuredClone({ identity: envelope.identity, profileRef: envelope.profileRef, initialConditions: envelope.initialConditions,
    runState: envelope.runState, financeState: envelope.financeState });
}
