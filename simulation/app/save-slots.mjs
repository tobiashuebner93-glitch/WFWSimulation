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

async function decode(id, raw) {
  if (raw === null) return empty(id);
  const damaged = { id, status: 'damaged', revision: raw, savedAt: null, sequence: null };
  const row = await verifiedEnvelope(id, raw);
  if (row === null) return damaged;
  try {
    return valid(id, raw, row, await importRun(row.run));
  } catch {
    return { ...damaged, savedAt: row.savedAt, sequence: row.sequence };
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

  return {
    async list() {
      return Promise.all(readAll().map((raw, index) => decode(slotIds[index], raw)));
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
        return valid(id, raw, data, restored);
      });
    },

    async remove(id, expectedRevision) {
      const key = slotStorageKey(id);
      return mutate(() => {
        checkRevision(storage.getItem(key), expectedRevision);
        storage.removeItem(key);
        return empty(id);
      });
    },
  };
}
