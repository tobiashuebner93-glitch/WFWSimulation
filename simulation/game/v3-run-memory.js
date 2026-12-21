import { cloneV3Data } from './v3-data-clone.js';
// Runtime-only sharing of append-only run history. Persisted values stay unchanged.
// Only objects owned and deeply frozen here are shareable; external freeze flags
// are not trusted, and incoming objects are never frozen or cached.
const immutableHistory = new WeakSet();
const isPlain = value => Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null;
function canFreezeDeep(value, seen = new WeakSet(), active = new WeakSet()) {
  if (!value || typeof value !== 'object' || immutableHistory.has(value)) return true;
  if (!isPlain(value)) return false; // Date/Map/Set internals remain mutable after Object.freeze.
  if (active.has(value)) return false; // Preserve structuredClone support without recursively comparing cycles.
  if (seen.has(value)) return true;
  active.add(value);
  const safe = Object.values(value).every(child => canFreezeDeep(child, seen, active));
  active.delete(value); seen.add(value);
  return safe;
}
function freezeOwned(value, seen = new WeakSet()) {
  if (!value || typeof value !== 'object' || immutableHistory.has(value) || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) freezeOwned(child, seen);
  Object.freeze(value); immutableHistory.add(value);
  return value;
}
function shareEqualOwned(owned, previous) {
  if (Object.is(owned, previous)) return previous;
  if (!owned || typeof owned !== 'object' || !previous || typeof previous !== 'object' || !immutableHistory.has(previous) || Array.isArray(owned) !== Array.isArray(previous)) return owned;
  const keys = Object.keys(owned), previousKeys = Object.keys(previous);
  let equal = keys.length === previousKeys.length && (!Array.isArray(owned) || owned.length === previous.length);
  for (const key of keys) {
    const exists = Object.hasOwn(previous, key);
    owned[key] = exists ? shareEqualOwned(owned[key], previous[key]) : owned[key];
    if (!exists || !Object.is(owned[key], previous[key])) equal = false;
  }
  return equal ? previous : owned;
}
export function cloneV3RunForTransition(input) {
  // All mutable roots/modules retain structuredClone isolation. Only the
  // append-only history uses owned immutable leaves and a fresh array per state.
  const { dayEvents, ...mutable } = input;
  const next = cloneV3Data(mutable);
  let previousInquiryRows = null;
  next.dayEvents = dayEvents.map(event => {
    let saved = event;
    if (!immutableHistory.has(event)) {
      saved = cloneV3Data(event);
      if (canFreezeDeep(saved)) {
        if (saved.phase === 'day_result' && Array.isArray(saved.result?.playerInquiries) && previousInquiryRows) {
          const previousById = new Map(previousInquiryRows.map(row => [row.inquiryId, row]));
          saved.result.playerInquiries = saved.result.playerInquiries.map(row => shareEqualOwned(row, previousById.get(row.inquiryId)));
        }
        freezeOwned(saved);
      }
    }
    if (saved.phase === 'day_result') previousInquiryRows = saved.result?.playerInquiries ?? null;
    return saved;
  });
  return next;
}
