// State data is predominantly plain JSON-like records. Native structuredClone
// also allocates copies of their immutable strings. Preserve primitive values
// while detaching every mutable object/array. Unsupported graphs use the native
// implementation as a whole, preserving its Map/Date/typed-array semantics.
const nativeFallback = Symbol('native structuredClone fallback');
export function cloneV3Data(input) {
  const seen = new Map();
  function copy(value) {
    const kind = typeof value;
    if (kind === 'symbol' || kind === 'function') throw nativeFallback;
    if (value === null || kind !== 'object') return value;
    if (seen.has(value)) return seen.get(value);
    const array = Array.isArray(value), prototype = Object.getPrototypeOf(value);
    if (!array && prototype !== Object.prototype && prototype !== null) throw nativeFallback;
    const result = array ? new Array(value.length) : {};
    seen.set(value, result);
    for (const key of Object.keys(value)) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw nativeFallback;
      const child = copy(descriptor.value);
      if (key === '__proto__') Object.defineProperty(result, key, {value:child,enumerable:true,writable:true,configurable:true});
      else result[key] = child;
    }
    return result;
  }
  try { return copy(input); }
  catch (error) { if (error !== nativeFallback) throw error; return structuredClone(input); }
}
