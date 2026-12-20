import {
  V4_CANONICALIZATION,
  V4_FINANCE_MODEL_VERSION as V4_MACRO_FINANCE_MODEL_VERSION,
  V4_MRO_FORMULA_ID,
  V4_MRO_PROFILE_VERSION,
  V4_RUN_MODEL_VERSION,
  V4_RUN_SAVE_FORMAT,
  V4_RUN_SAVE_VERSION,
  createV4RunSaveEnvelope,
  fingerprintV4Json,
  parseStrictV4Json,
  restoreV4RunSave,
} from './v4-run-save.js';
import { assertV4InvoiceSource } from './v4-run-invoice-source.js';
import {
  V4_T0136_FINANCE_LEDGER_VERSION,
  V4_T0136_FINANCE_MODEL_VERSION,
  replayV4T0136FinanceLedger,
} from './v4-t0136-finance-ledger.js';

export const V4_RUN_SAVE_2_VERSION = 'V4-RUN-SAVE-2';
export const V4_RUN_SAVE_2_MACRO_VERSION = V4_RUN_SAVE_VERSION;
const fail = message => { throw new TypeError(message); };
const clone = value => structuredClone(value);
const equalJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const hasExactKeys = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).sort().join('|') === [...keys].sort().join('|');
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
  && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const periodOf = date => date.slice(0, 7);
const addDays = (date, count) => new Date(Date.parse(`${date}T12:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
const BALANCE_KEYS = Object.freeze(['bankCents', 'receivableCents', 'revenueCents', 'receivableLossCents', 'simTaxCents']);
const D0233_OPENING_DATE = '2027-01-01';
const D0233_BANK_CENTS = 1000000;
const D0233_BANK_SOURCE = 'decision-log:D-0233';
const OPENING_KEYS = Object.freeze(['runId', 'financeModelVersion', 'effectiveDate', 'balances', 'sourceRefsByBalance', 'fingerprint']);
const SAVE_KEYS = Object.freeze([
  'format', 'saveVersion', 'versions', 'macroEnvelope', 'invoiceSource', 'financeOpening',
  'financeLedger', 'financeSnapshotMeta', 'eventIndex', 'integrity',
]);
const VERSION_KEYS = Object.freeze([
  'canonicalization', 'financeLedger', 'financeModel', 'invoiceSource', 'macroFinanceModel',
  'macroModel', 'macroProfile', 'macroSave', 'runModel',
]);

function assertBalanceVector(balances, { opening = false } = {}) {
  if (!hasExactKeys(balances, BALANCE_KEYS)) fail('V4-Finanzöffnung muss genau die fünf bestätigten Cent-Salden enthalten.');
  for (const key of BALANCE_KEYS) {
    if (!Number.isSafeInteger(balances[key])
      || (opening && key !== 'bankCents' && balances[key] < 0)) fail(`V4-Finanzöffnung enthält keinen gültigen Centbetrag für ${key}.`);
  }
}

function openingBody(opening) {
  return {
    runId: opening.runId,
    financeModelVersion: opening.financeModelVersion,
    effectiveDate: opening.effectiveDate,
    balances: opening.balances,
    sourceRefsByBalance: opening.sourceRefsByBalance,
  };
}

function assertD0233Opening(effectiveDate, balances, sourceRefsByBalance) {
  if (effectiveDate !== D0233_OPENING_DATE
    || balances.bankCents !== D0233_BANK_CENTS
    || balances.receivableCents !== 0
    || balances.revenueCents !== 0
    || balances.receivableLossCents !== 0
    || balances.simTaxCents !== 0
    || !hasExactKeys(sourceRefsByBalance, ['bankCents'])
    || sourceRefsByBalance.bankCents !== D0233_BANK_SOURCE) {
    fail('V4-Finanzöffnung weicht vom bestätigten D-0233-Eröffnungsprofil ab.');
  }
}

function assertOpeningShape(opening, identity, ledger) {
  if (!hasExactKeys(opening, OPENING_KEYS)
    || opening.runId !== identity.runId
    || opening.financeModelVersion !== V4_T0136_FINANCE_MODEL_VERSION
    || !validDate(opening.effectiveDate)
    || opening.effectiveDate > identity.startDate
    || !hasExactKeys(opening.sourceRefsByBalance, Object.keys(opening.sourceRefsByBalance ?? {}))) {
    fail('V4-Finanzöffnung ist nicht an Run, Finanzmodell oder Startdatum gebunden.');
  }
  assertBalanceVector(opening.balances, { opening: true });
  if (!opening.sourceRefsByBalance || typeof opening.sourceRefsByBalance !== 'object' || Array.isArray(opening.sourceRefsByBalance)) {
    fail('V4-Finanzöffnung benötigt Quellenreferenzen für alle nichtnullen Salden.');
  }
  for (const [key, reference] of Object.entries(opening.sourceRefsByBalance)) {
    if (!BALANCE_KEYS.includes(key) || typeof reference !== 'string' || !reference.trim()) fail('V4-Finanzöffnungsquelle ist ungültig.');
  }
  for (const key of BALANCE_KEYS) {
    if (opening.balances[key] !== 0 && !Object.hasOwn(opening.sourceRefsByBalance, key)) {
      fail(`V4-Finanzöffnung ${key} ist nicht durch eine Quelle belegt.`);
    }
  }
  assertD0233Opening(opening.effectiveDate, opening.balances, opening.sourceRefsByBalance);
  if (ledger.openingFingerprint !== opening.fingerprint
    || ledger.financeModelVersion !== opening.financeModelVersion
    || !equalJson(ledger.openingBalances, opening.balances)) fail('V4-Finanzledger weicht von der expliziten Eröffnungsquelle ab.');
}

function expectedVersions(invoiceSourceVersion) {
  return {
    canonicalization: V4_CANONICALIZATION,
    financeLedger: V4_T0136_FINANCE_LEDGER_VERSION,
    financeModel: V4_T0136_FINANCE_MODEL_VERSION,
    invoiceSource: invoiceSourceVersion,
    macroFinanceModel: V4_MACRO_FINANCE_MODEL_VERSION,
    macroModel: V4_MRO_FORMULA_ID,
    macroProfile: V4_MRO_PROFILE_VERSION,
    macroSave: V4_RUN_SAVE_VERSION,
    runModel: V4_RUN_MODEL_VERSION,
  };
}

function deriveFinanceSnapshotMeta(invoiceSource, ledger) {
  return {
    financeModelVersion: ledger.financeModelVersion,
    asOfSimulationDate: invoiceSource.lastProcessedThroughDate,
    periodId: periodOf(invoiceSource.lastProcessedThroughDate),
    lastAppliedSourceSequence: ledger.lastAppliedSourceSequence,
    sourceEventCount: invoiceSource.events.length,
    openingFingerprint: ledger.openingFingerprint,
    balancesFingerprint: null,
  };
}

async function buildEventIndex(macroEnvelope, invoiceSource) {
  const runId = macroEnvelope.identity.runId;
  const rows = [];
  for (const event of macroEnvelope.runState.events) {
    rows.push({
      runId,
      eventId: event.eventId,
      eventType: event.type,
      simulationDate: event.occurredAt,
      effectiveDate: event.effectiveFrom,
      periodId: event.period,
      sourceRef: event.sourceRef,
      stream: 'macro',
      localSequence: 0,
      tieRank: 0,
      payloadFingerprint: await fingerprintV4Json(event),
    });
  }
  for (const event of invoiceSource.events) {
    rows.push({
      runId,
      eventId: event.eventId,
      eventType: event.type,
      simulationDate: event.processedOnDate,
      effectiveDate: event.effectiveDate,
      periodId: event.period,
      sourceRef: event.sourceRef,
      stream: 'commercial',
      localSequence: event.sequence,
      tieRank: 1,
      payloadFingerprint: await fingerprintV4Json(event),
    });
  }
  rows.sort((left, right) => left.simulationDate.localeCompare(right.simulationDate)
    || left.tieRank - right.tieRank || left.localSequence - right.localSequence || left.eventId.localeCompare(right.eventId));
  let priorDate = '';
  let sameDaySequence = 0;
  return rows.map(row => {
    if (row.simulationDate !== priorDate) {
      priorDate = row.simulationDate;
      sameDaySequence = 0;
    }
    sameDaySequence += 1;
    const { tieRank, localSequence, ...projected } = row;
    return { ...projected, sequence: sameDaySequence };
  });
}

async function validateEventIndex(envelope) {
  const expected = await buildEventIndex(envelope.macroEnvelope, envelope.invoiceSource);
  if (!Array.isArray(envelope.eventIndex) || !equalJson(envelope.eventIndex, expected)) {
    fail('V4-SAVE-2-Ereignisfolge weicht von den Makro- und Rechnungsquellen ab.');
  }
  const ids = new Set();
  let priorDate = '';
  let priorSequence = 0;
  for (const event of envelope.eventIndex) {
    if (event.runId !== envelope.macroEnvelope.identity.runId || !event.eventId || ids.has(event.eventId)
      || !validDate(event.simulationDate) || !validDate(event.effectiveDate)
      || event.periodId !== periodOf(event.effectiveDate) || !Number.isSafeInteger(event.sequence) || event.sequence < 1
      || typeof event.sourceRef !== 'string' || !event.sourceRef.trim()
      || !['macro', 'commercial'].includes(event.stream)) fail('V4-SAVE-2-Ereignisindex enthält einen ungültigen Eventbezug.');
    if (event.simulationDate < priorDate || (event.simulationDate === priorDate && event.sequence !== priorSequence + 1)
      || (event.simulationDate !== priorDate && event.sequence !== 1)) fail('V4-SAVE-2-Ereignisindex ist nicht stabil chronologisch sequenziert.');
    ids.add(event.eventId);
    priorDate = event.simulationDate;
    priorSequence = event.sequence;
  }
}

function assertCursorBinding(identity, invoiceSource) {
  if (invoiceSource.startDate !== identity.startDate || invoiceSource.runId !== identity.runId) {
    fail('V4-Rechnungsquelle gehört nicht zum gespeicherten Lauf.');
  }
  const expectedCursor = identity.saveBoundary === 'before-start'
    ? addDays(identity.startDate, -1)
    : identity.lastClosedDate;
  if (!validDate(expectedCursor) || invoiceSource.lastProcessedThroughDate !== expectedCursor) {
    fail('V4-Rechnungsquellen-Cursor stimmt nicht mit der geschlossenen V4-Tagesgrenze überein.');
  }
  if (identity.saveBoundary === 'before-start'
    && (invoiceSource.invoices.length !== 0 || invoiceSource.events.length !== 0 || invoiceSource.totalInvoiceCount !== 0)) {
    fail('V4-Pre-Start-Save darf keine Rechnungen oder kommerziellen Ereignisse enthalten.');
  }
  let priorProcessedDate = '';
  for (const event of invoiceSource.events) {
    if (!validDate(event.processedOnDate) || event.processedOnDate < event.effectiveDate
      || event.processedOnDate > invoiceSource.lastProcessedThroughDate
      || (priorProcessedDate && event.processedOnDate < priorProcessedDate)) {
      fail('V4-Rechnungsereignisse sind nicht an den verarbeiteten Simulationstag gebunden.');
    }
    priorProcessedDate = event.processedOnDate;
  }
}

async function verifySave2Integrity(envelope) {
  const integrity = envelope.integrity;
  if (!hasExactKeys(integrity, [
    'algorithm', 'canonicalization', 'macroEnvelopeFingerprint', 'invoiceSourceFingerprint',
    'financeOpeningFingerprint', 'financeLedgerFingerprint', 'financeSnapshotMetaFingerprint',
    'eventIndexFingerprint', 'envelopeFingerprint',
  ]) || integrity.algorithm !== 'SHA-256' || integrity.canonicalization !== V4_CANONICALIZATION) {
    fail('V4-SAVE-2-Integritätsformat ist unbekannt.');
  }
  const hashEnvelope = { ...envelope, integrity: { ...integrity } };
  delete hashEnvelope.integrity.envelopeFingerprint;
  if (integrity.macroEnvelopeFingerprint !== await fingerprintV4Json(envelope.macroEnvelope)
    || integrity.invoiceSourceFingerprint !== await fingerprintV4Json(envelope.invoiceSource)
    || integrity.financeOpeningFingerprint !== await fingerprintV4Json(envelope.financeOpening)
    || integrity.financeLedgerFingerprint !== await fingerprintV4Json(envelope.financeLedger)
    || integrity.financeSnapshotMetaFingerprint !== await fingerprintV4Json(envelope.financeSnapshotMeta)
    || integrity.eventIndexFingerprint !== await fingerprintV4Json(envelope.eventIndex)
    || integrity.envelopeFingerprint !== await fingerprintV4Json(hashEnvelope)) {
    fail('SHA-256-Integritätsprüfung der V4-SAVE-2-Sicherung fehlgeschlagen.');
  }
}

export async function createV4T0136OpeningEvidence({ runId, effectiveDate, balances, sourceRefsByBalance } = {}) {
  if (typeof runId !== 'string' || !runId.startsWith('V4|') || !validDate(effectiveDate)
    || !sourceRefsByBalance || typeof sourceRefsByBalance !== 'object' || Array.isArray(sourceRefsByBalance)) {
    fail('V4-T-0136-Opening-Evidence benötigt explizite Run-, Datums-, Saldo- und Quellenwerte.');
  }
  assertBalanceVector(balances, { opening: true });
  assertD0233Opening(effectiveDate, balances, sourceRefsByBalance);
  const body = {
    runId,
    financeModelVersion: V4_T0136_FINANCE_MODEL_VERSION,
    effectiveDate,
    balances: clone(balances),
    sourceRefsByBalance: clone(sourceRefsByBalance),
  };
  for (const key of Object.keys(body.sourceRefsByBalance)) {
    if (!BALANCE_KEYS.includes(key) || typeof body.sourceRefsByBalance[key] !== 'string' || !body.sourceRefsByBalance[key].trim()) {
      fail('V4-T-0136-Opening-Quelle muss eine gültige Kontoreferenz enthalten.');
    }
  }
  for (const key of BALANCE_KEYS) {
    if (body.balances[key] !== 0 && !Object.hasOwn(body.sourceRefsByBalance, key)) fail(`V4-T-0136-Opening ${key} benötigt eine Quellenreferenz.`);
  }
  return { ...body, fingerprint: await fingerprintV4Json(body) };
}

export async function verifyV4T0136RunSave2(envelope) {
  if (!hasExactKeys(envelope, SAVE_KEYS) || envelope.format !== V4_RUN_SAVE_FORMAT
    || envelope.saveVersion !== V4_RUN_SAVE_2_VERSION || !hasExactKeys(envelope.versions, VERSION_KEYS)) {
    fail('Nicht unterstütztes oder unvollständiges V4-RUN-SAVE-2-Format.');
  }
  if (!equalJson(envelope.versions, expectedVersions(envelope.invoiceSource?.version))) fail('V4-SAVE-2 nutzt eine unbekannte Modell- oder Subvertragversion.');
  if (!envelope.macroEnvelope || envelope.macroEnvelope.saveVersion !== V4_RUN_SAVE_VERSION) {
    fail('V4-SAVE-2 benötigt unveränderte, separat validierte SAVE-1-Makrostatevidence.');
  }

  // SAVE-1 remains the authority for the independent macro-period/event 1:1 replay.
  const macroState = await restoreV4RunSave(envelope.macroEnvelope);
  const { identity } = macroState;
  assertV4InvoiceSource(envelope.invoiceSource);
  assertCursorBinding(identity, envelope.invoiceSource);
  assertOpeningShape(envelope.financeOpening, identity, envelope.financeLedger);
  if (envelope.financeLedger.version !== V4_T0136_FINANCE_LEDGER_VERSION
    || envelope.financeLedger.financeModelVersion !== V4_T0136_FINANCE_MODEL_VERSION
    || envelope.financeLedger.runId !== identity.runId
    || envelope.invoiceSource.runId !== envelope.financeLedger.runId) {
    fail('V4-SAVE-2-Finanzledger, Rechnungsquelle und Makrolauf haben keine gemeinsame Identität.');
  }
  if (envelope.financeOpening.fingerprint !== await fingerprintV4Json(openingBody(envelope.financeOpening))) {
    fail('V4-SAVE-2-Opening-Fingerprint stimmt nicht mit dem expliziten Openingbeleg überein.');
  }
  if (!equalJson(envelope.financeLedger.sourceEvents, envelope.invoiceSource.events)
    || envelope.financeLedger.lastAppliedSourceSequence !== envelope.invoiceSource.events.length) {
    fail('V4-Finanzledger hat nicht exakt den aktuellen Rechnungsquellen-Eventcursor angewendet.');
  }
  const replay = replayV4T0136FinanceLedger(envelope.financeLedger);
  const expectedMeta = {
    financeModelVersion: V4_T0136_FINANCE_MODEL_VERSION,
    asOfSimulationDate: envelope.invoiceSource.lastProcessedThroughDate,
    periodId: periodOf(envelope.invoiceSource.lastProcessedThroughDate),
    lastAppliedSourceSequence: envelope.invoiceSource.events.length,
    sourceEventCount: envelope.invoiceSource.events.length,
    openingFingerprint: envelope.financeOpening.fingerprint,
    balancesFingerprint: await fingerprintV4Json(replay.balances),
  };
  if (!equalJson(envelope.financeSnapshotMeta, expectedMeta)) fail('V4-Finanzsaldo-Metadaten/Cursor stimmen nicht mit Quelle und Replay überein.');
  await validateEventIndex(envelope);
  await verifySave2Integrity(envelope);
  return true;
}

export async function createV4T0136RunSave2Envelope({ macroRunInput, invoiceSource, financeOpening, financeLedger } = {}) {
  if (!macroRunInput || !invoiceSource || !financeOpening || !financeLedger) {
    fail('V4-SAVE-2 verlangt explizite Makro-, Rechnungsquellen-, Finanzöffnungs- und Ledgerstände.');
  }
  const macroEnvelope = await createV4RunSaveEnvelope(macroRunInput);
  const sourceSnapshot = clone(invoiceSource);
  const opening = clone(financeOpening);
  const ledger = clone(financeLedger);
  assertV4InvoiceSource(sourceSnapshot);
  assertCursorBinding(macroEnvelope.identity, sourceSnapshot);
  assertOpeningShape(opening, macroEnvelope.identity, ledger);
  if (opening.fingerprint !== await fingerprintV4Json(openingBody(opening))) fail('V4-T-0136-Opening-Fingerprint ist nicht reproduzierbar.');
  if (!equalJson(ledger.sourceEvents, sourceSnapshot.events)
    || ledger.lastAppliedSourceSequence !== sourceSnapshot.events.length) fail('V4-Finanzledger hat nicht die vollständige Rechnungsquelle übernommen.');
  const replay = replayV4T0136FinanceLedger(ledger);
  const envelope = {
    format: V4_RUN_SAVE_FORMAT,
    saveVersion: V4_RUN_SAVE_2_VERSION,
    versions: expectedVersions(sourceSnapshot.version),
    macroEnvelope,
    invoiceSource: sourceSnapshot,
    financeOpening: opening,
    financeLedger: ledger,
    financeSnapshotMeta: {
      financeModelVersion: V4_T0136_FINANCE_MODEL_VERSION,
      asOfSimulationDate: sourceSnapshot.lastProcessedThroughDate,
      periodId: periodOf(sourceSnapshot.lastProcessedThroughDate),
      lastAppliedSourceSequence: ledger.lastAppliedSourceSequence,
      sourceEventCount: sourceSnapshot.events.length,
      openingFingerprint: opening.fingerprint,
      balancesFingerprint: await fingerprintV4Json(replay.balances),
    },
    eventIndex: await buildEventIndex(macroEnvelope, sourceSnapshot),
    integrity: {
      algorithm: 'SHA-256',
      canonicalization: V4_CANONICALIZATION,
      macroEnvelopeFingerprint: await fingerprintV4Json(macroEnvelope),
      invoiceSourceFingerprint: await fingerprintV4Json(sourceSnapshot),
      financeOpeningFingerprint: await fingerprintV4Json(opening),
      financeLedgerFingerprint: await fingerprintV4Json(ledger),
      financeSnapshotMetaFingerprint: await fingerprintV4Json({
        financeModelVersion: V4_T0136_FINANCE_MODEL_VERSION,
        asOfSimulationDate: sourceSnapshot.lastProcessedThroughDate,
        periodId: periodOf(sourceSnapshot.lastProcessedThroughDate),
        lastAppliedSourceSequence: ledger.lastAppliedSourceSequence,
        sourceEventCount: sourceSnapshot.events.length,
        openingFingerprint: opening.fingerprint,
        balancesFingerprint: await fingerprintV4Json(replay.balances),
      }),
      eventIndexFingerprint: await fingerprintV4Json(await buildEventIndex(macroEnvelope, sourceSnapshot)),
    },
  };
  envelope.integrity.envelopeFingerprint = await fingerprintV4Json(envelope);
  await verifyV4T0136RunSave2(envelope);
  return envelope;
}

export async function restoreV4T0136RunSave2(text) {
  const envelope = typeof text === 'string' ? parseStrictV4Json(text) : clone(text);
  await verifyV4T0136RunSave2(envelope);
  const macroState = await restoreV4RunSave(envelope.macroEnvelope);
  // Return a candidate only after all streams and derived balances passed validation.
  return clone({
    macroState,
    invoiceSource: envelope.invoiceSource,
    financeOpening: envelope.financeOpening,
    financeLedger: envelope.financeLedger,
    financeSnapshotMeta: envelope.financeSnapshotMeta,
    eventIndex: envelope.eventIndex,
  });
}
