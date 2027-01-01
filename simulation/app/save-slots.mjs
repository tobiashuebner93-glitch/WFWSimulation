import { fingerprintV4Json, parseStrictV4Json } from '../accounting/v4-run-save.js';
import { exportRun, importRun } from '../game/run.mjs';

const format = 'gruenderkurs.local-save-slot.v1';
export const slotIds = Object.freeze([1, 2, 3, 4, 5, 6]);

export function slotStorageKey(id) {
  if (!slotIds.includes(id)) throw new RangeError('Ungültiger Speicherplatz.');
  return format + ':' + id;
}

const empty = id => ({ id, status: 'empty', revision: null });
const validTime = value => Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000;

function envelope(id, raw) {
  try {
    const row = parseStrictV4Json(raw);
    if (row?.format === format && row.id === id
      && typeof row.company === 'string' && row.company.trim() === row.company && row.company
      && validTime(row.savedAt) && Number.isSafeInteger(row.sequence) && row.sequence > 0
      && typeof row.stamp === 'string' && typeof row.run === 'string'
      && typeof row.fingerprint === 'string') return row;
  } catch {
    // Unreadable records can still be removed or explicitly replaced.
  }
  return null;
}

async function verifiedEnvelope(id, raw) {
  if (raw === null) return null;
  const row = envelope(id, raw);
  if (row === null) return null;
  const { fingerprint, ...data } = row;
  return fingerprint === await fingerprintV4Json(data) ? row : null;
}

function valid(id, revision, { company, savedAt, sequence }, { events, projection }) {
  return {
    id, status: 'valid', revision, company, savedAt, sequence,
    date: projection.date, period: projection.date.slice(0, 7), events, projection,
  };
}

export function isIncompatible(error) {
  return error?.code === 'RUN_VERSION_MISMATCH' || error?.code === 'RUN_REPLAY_MISMATCH';
}

async function decode(id, raw) {
  if (raw === null) return empty(id);
  const damaged = { id, status: 'damaged', revision: raw, savedAt: null, sequence: null };
  const row = await verifiedEnvelope(id, raw);
  if (row === null) return damaged;
  try {
    return valid(id, raw, row, await importRun(row.run));
  } catch (error) {
    if (error instanceof DOMException) throw error;
    const status = isIncompatible(error) ? 'incompatible' : 'damaged';
    return { ...damaged, status, savedAt: row.savedAt, sequence: row.sequence };
  }
}

function checkRevision(actual, expected) {
  if (actual !== expected) {
    throw Object.assign(new Error('Der Speicherplatz wurde zwischenzeitlich geändert. Bitte wähle ihn erneut aus.'), {
      code: 'SLOT_CONFLICT',
    });
  }
}

// All instances in this page share the queue. Browser tabs also share the origin lock.
let pending = Promise.resolve();
function mutate(operation) {
  const result = pending.then(() => {
    const locks = globalThis.window?.navigator.locks;
    return locks ? locks.request(format, operation) : operation();
  });
  pending = result.catch(() => {});
  return result;
}

export function createSaveSlots(storage, now = () => Date.now()) {
  const readAll = () => slotIds.map(id => storage.getItem(slotStorageKey(id)));
  // Only an exact, previously verified revision can skip another replay during autosave.
  const verifiedRevisions = new Map();
  async function checkWritable(id, raw) {
    if (raw === null || verifiedRevisions.get(id) === raw) return;
    if ((await decode(id, raw)).status === 'incompatible') {
      throw Object.assign(new Error('Dieser Spielstand ist mit der aktuellen Version nicht kompatibel. Der Platz bleibt geschützt.'), {
        code: 'SLOT_INCOMPATIBLE',
      });
    }
  }

  return {
    async list() {
      const rows = await Promise.all(readAll().map((raw, index) => decode(slotIds[index], raw)));
      verifiedRevisions.clear();
      for (const row of rows) {
        if (row.status === 'valid') verifiedRevisions.set(row.id, row.revision);
      }
      return rows;
    },

    async save(id, events, company, expectedRevision) {
      const key = slotStorageKey(id);
      if (typeof company !== 'string' || !company.trim()) throw new TypeError('Ein Unternehmensname ist erforderlich.');
      checkRevision(storage.getItem(key), expectedRevision);
      const run = await exportRun(events);
      const restored = await importRun(run);

      return mutate(async () => {
        const snapshot = readAll();
        checkRevision(snapshot[id - 1], expectedRevision);
        await checkWritable(id, expectedRevision);
        const slots = await Promise.all(snapshot.map((raw, index) => verifiedEnvelope(slotIds[index], raw)));
        const sequence = 1 + Math.max(0, ...slots.map(row => row?.sequence ?? 0));
        const savedAt = now();
        if (!validTime(savedAt) || !Number.isSafeInteger(sequence)) throw new RangeError('Ungültige Speicherzeit oder Speicherreihenfolge.');
        const data = { format, id, company: company.trim(), savedAt, sequence, stamp: globalThis.crypto.randomUUID(), run };
        const fingerprint = await fingerprintV4Json(data);
        const raw = JSON.stringify({ ...data, fingerprint });
        const after = readAll();
        snapshot.forEach((value, index) => checkRevision(after[index], value));
        storage.setItem(key, raw);
        verifiedRevisions.set(id, raw);
        return valid(id, raw, data, restored);
      });
    },

    async remove(id, expectedRevision) {
      const key = slotStorageKey(id);
      return mutate(async () => {
        checkRevision(storage.getItem(key), expectedRevision);
        await checkWritable(id, expectedRevision);
        checkRevision(storage.getItem(key), expectedRevision);
        storage.removeItem(key);
        verifiedRevisions.delete(id);
        return empty(id);
      });
    },
  };
}

const backupFormat = 'gruenderkurs.backup.v2';

export async function createBackup(company, events) {
  if (typeof company !== 'string' || !company.trim() || company !== company.trim() || company.length > 100) {
    throw new Error('Der Unternehmensname muss 1 bis 100 Zeichen lang sein und darf keine Leerzeichen am Rand enthalten.');
  }
  const data = { format: backupFormat, company, run: await exportRun(events) };
  return JSON.stringify({ ...data, fingerprint: await fingerprintV4Json(data) });
}

export async function readBackup(raw) {
  const data = parseStrictV4Json(raw);
  if (data?.format === 'gruenderkurs.backup.v1') {
    // The old outer name is unverified. Ask the player for it instead.
    return importRun(data.run);
  }
  if (data?.format !== backupFormat) return importRun(raw);
  const { fingerprint, ...payload } = data;
  if (Object.keys(payload).length !== 3 || typeof payload.company !== 'string' ||
      !payload.company.trim() || payload.company !== payload.company.trim() ||
      payload.company.length > 100 || typeof payload.run !== 'string' ||
      fingerprint !== await fingerprintV4Json(payload)) {
    throw new Error('Ungültige Sicherung.');
  }
  return { ...await importRun(payload.run), company: payload.company };
}
