import { canonicalizeV4Json, fingerprintCanonicalV4Json, fingerprintV4Json, parseStrictV4Json } from '../accounting/v4-run-save.js';

const format = 'wfwsimulation.v5.case-save';
const saveVersion = 'V5-CASE-SAVE-1';
const envelopeKeys = ['format', 'saveVersion', 'caseId', 'rulesVersion', 'events', 'resultFingerprint', 'integrityFingerprint'];
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = value => typeof value === 'string' && Boolean(value) && value.trim() === value;
const isFingerprint = value => typeof value === 'string' && /^sha256:[0-9a-f]{64}$/.test(value);

function verifyCase(caseId, rulesVersion, project) {
  if (!isId(caseId) || !isId(rulesVersion) || typeof project !== 'function') {
    throw new TypeError('Fallkennung, Regelversion und Replay-Funktion sind erforderlich.');
  }
}

function verifyEvents(events) {
  if (!Array.isArray(events) || !events.every(isRecord)) {
    throw new TypeError('Der V5-Spielstand benötigt eine geordnete Liste von Ereignisobjekten.');
  }
}

// The V4 imports are pure JSON primitives, independent of any V4 save format or state.
function snapshot(value) {
  // Canonical output has unique keys by construction. Imports still use the strict parser.
  return JSON.parse(canonicalizeV4Json(value, { safeIntegers: true }));
}

async function replayJson(events, project) {
  return canonicalizeV4Json(await project(structuredClone(events)), { safeIntegers: true });
}

// By default every case still verifies exactly one complete canonical replay.
// A case with versioned proofs supplies its own ordered candidates, never from the file.
async function* resultHashes(json, proofs) {
  if (!proofs) {
    yield fingerprintCanonicalV4Json(json);
    return;
  }
  for await (const candidate of proofs(JSON.parse(json))) {
    yield fingerprintCanonicalV4Json(canonicalizeV4Json(candidate, { safeIntegers: true }));
  }
}

/** Encode a local V5 case as JSON text. The scenario validates events through project(events). */
export async function encodeV5CaseSave({ caseId, rulesVersion, events }, { project, proofs }) {
  verifyCase(caseId, rulesVersion, project);
  verifyEvents(events);
  const recordedEvents = snapshot(events);
  const projectionJson = await replayJson(recordedEvents, project);
  const payload = {
    format, saveVersion, caseId, rulesVersion, events: recordedEvents,
    resultFingerprint: (await resultHashes(projectionJson, proofs).next()).value,
  };
  const integrityFingerprint = await fingerprintV4Json(payload);
  return `${JSON.stringify({ ...payload, integrityFingerprint }, null, 2)}\n`;
}

/** Return a reconstructed candidate. The caller replaces live state only after successful decode. */
export async function decodeV5CaseSave(text, { caseId, rulesVersion, project, proofs }) {
  verifyCase(caseId, rulesVersion, project);
  const envelope = parseStrictV4Json(text);
  if (!isRecord(envelope) || envelope.format !== format || envelope.saveVersion !== saveVersion) {
    throw new TypeError('Unbekanntes V5-Spielstandformat oder nicht unterstützte Version.');
  }
  if (Object.keys(envelope).length !== envelopeKeys.length || !envelopeKeys.every(key => Object.hasOwn(envelope, key))
    || !isFingerprint(envelope.integrityFingerprint) || !isFingerprint(envelope.resultFingerprint)) {
    throw new TypeError('Die Felder oder Prüfsummen des V5-Spielstands sind unvollständig oder ungültig.');
  }
  if (envelope.caseId !== caseId || (!proofs && envelope.rulesVersion !== rulesVersion)) {
    throw new TypeError('Der Spielstand gehört zu einem anderen Fall oder einer anderen Regelversion.');
  }
  verifyEvents(envelope.events);
  const { integrityFingerprint, ...payload } = envelope;
  if (integrityFingerprint !== await fingerprintV4Json(payload)) {
    throw new TypeError('Die Integritätsprüfung des V5-Spielstands ist fehlgeschlagen.');
  }
  if (envelope.rulesVersion !== rulesVersion) {
    const error = new TypeError('Der Spielstand gehört zu einem anderen Fall oder einer anderen Regelversion.');
    if (isId(envelope.rulesVersion)) error.code = 'RUN_VERSION_MISMATCH';
    throw error;
  }
  const projectionJson = await replayJson(envelope.events, project);
  for await (const hash of resultHashes(projectionJson, proofs)) {
    if (envelope.resultFingerprint === hash) {
      return { caseId, rulesVersion, events: structuredClone(envelope.events), projection: JSON.parse(projectionJson) };
    }
  }
  const error = new TypeError('Das Replay-Ergebnis stimmt nicht mit dem gespeicherten V5-Nachweis überein.');
  if (proofs) error.code = 'RUN_REPLAY_MISMATCH';
  throw error;
}
