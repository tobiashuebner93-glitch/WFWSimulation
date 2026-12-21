import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { relative, sep } from 'node:path';

const prototypeRoot = fileURLToPath(new URL('../', import.meta.url));
const dependencies = /^\s*(?:import|export)\s+(?:[^;'"]*?\s+from\s+)?['"](\.[^'"]+)['"]/gm;
const sha256 = value => createHash('sha256').update(value).digest('hex');

export function benchmarkBuild() {
  const sources = new Map();
  function visit(url) {
    const name = relative(prototypeRoot, fileURLToPath(url)).split(sep).join('/');
    assert.ok(!name.startsWith('../'), 'V13-Buildquelle liegt außerhalb von prototype.');
    if (sources.has(name)) return;
    const source = readFileSync(url);
    sources.set(name, sha256(source));
    for (const match of source.toString('utf8').matchAll(dependencies)) visit(new URL(match[1], url));
  }
  for (const entry of ['index.html', '../accounting/run.css', './ui.mjs', './benchmark-regular.mjs',
    './benchmark-series.mjs', './benchmark-regular-workload.json', '../package.json']) {
    visit(new URL(entry, import.meta.url));
  }
  const files = Object.fromEntries([...sources.entries()].sort(([left], [right]) => left.localeCompare(right, 'en')));
  return { sha256: sha256(JSON.stringify(files)), files };
}
