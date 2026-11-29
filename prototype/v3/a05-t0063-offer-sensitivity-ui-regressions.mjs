import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readV3RunModuleGraph } from './a05-v3-run-module-graph-cache.mjs';

const base = new URL('./', import.meta.url);
const html = await readFile(new URL('run.html', base), 'utf8');
const js = await readFile(new URL('run.js', base), 'utf8');
const css = await readFile(new URL('run.css', base), 'utf8');
const jsBytes = await readFile(new URL('run.js', base));
const cssBytes = await readFile(new URL('run.css', base));
const jsHash = createHash('sha256').update(jsBytes).digest('hex');
const cssHash = createHash('sha256').update(cssBytes).digest('hex');
const graph = await readV3RunModuleGraph();

assert.match(js, /name="laborRateEuro"/, 'offer UI captures an explicit plan-hour rate');
assert.match(js, /name="materialRateEuro"/, 'offer UI captures an explicit recipe-unit rate');
assert.match(js, /calculateV3OfferPlanSensitivity/, 'separate explicit sensitivity calculation remains available');
assert.match(js, /pending_deferred_bab/, 'offer UI records BAB as deferred, not fabricated');
assert.doesNotMatch(js, /name="costProfile"|name="directCostsJson"|name="sourcePoolsJson"|name="offerDriversJson"/, 'customer offer form no longer exposes internal IDs, JSON or synthetic cost-profile defaults');
assert.match(js, /keine Markt- oder Istwerte/);
assert.match(js, /keine Buchung/);
assert.match(html, new RegExp(`run\\.js\\?v=sha256-${jsHash}&graph=${graph.graphToken}`), 'entry token binds to run.js and the complete static graph');
assert.match(html, new RegExp(`run\\.css\\?v=sha256-${cssHash}`), 'entry token binds to exact run.css bytes');
assert.match(html, new RegExp(`build-${jsHash}-${cssHash}-${graph.graphHash}`), 'logo navigation uses the current complete build token');
assert.match(css, /\.offer-form/);
console.log(`A05 T-0063/T-0132 offer plan UI regressions PASS (run.js sha256-${jsHash})`);