import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { benchmarkBuild } from './benchmark-build.mjs';

const output = process.argv[2];
assert.ok(output, 'Aufruf: node simulation/game/build-offline.mjs <Ausgabeverzeichnis>');
const artifactRoot = resolve(output);
const root = new URL('../', import.meta.url);
const build = benchmarkBuild();
const sha256 = value => createHash('sha256').update(value).digest('hex');
const importPath = /\b(from\s*|import\s*)(['"])(\.\.?\/[^'"]+)\2/g;
const rewritable = name => /\.(?:mjs|js)$/.test(name) && !name.startsWith('game/benchmark-');
const runtimeModules = Object.entries(build.files).filter(([name]) => rewritable(name)).map(([name, hash]) => {
  const contents = readFileSync(new URL(name, root));
  assert.equal(sha256(contents), hash, 'Laufzeitquelle wurde geändert: ' + name);
  const source = contents.toString('utf8').replace(importPath, (_, prefix, quote, path) => {
    const target = new URL(path, 'https://package.invalid/' + name).pathname.slice(1);
    assert.ok(Object.hasOwn(build.files, target) && rewritable(target), 'Offline-Modul fehlt: ' + target);
    return prefix + quote + 'wfwsim/' + target + quote;
  });
  return ['wfwsim/' + name, source];
});
const html = readFileSync(new URL('game/index.html', root), 'utf8');
const css = readFileSync(new URL('accounting/run.css', root), 'utf8');
assert.equal(sha256(html), build.files['game/index.html']);
assert.equal(sha256(css), build.files['accounting/run.css']);
const stylesheet = '<link rel="stylesheet" href="../accounting/run.css">';
const entry = '<script type="module" src="./ui.mjs"></script>';
assert.ok(html.includes(stylesheet) && html.includes(entry), 'Einstieg oder Stylesheet nicht gefunden.');
const encoded = JSON.stringify(Object.fromEntries(runtimeModules)).replaceAll('<', '\u003c');
const loader = `<script type="application/json" id="wfwsim-sources">${encoded}</script>
<script>
(async () => {
  try {
    const sources = JSON.parse(document.getElementById('wfwsim-sources').textContent);
    const imports = Object.fromEntries(Object.entries(sources).map(([name, source]) =>
      [name, URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))]));
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports });
    document.head.append(map);
    await import(imports['wfwsim/game/ui.mjs']);
  } catch (error) {
    document.getElementById('workshopStatus').textContent =
      'Spiel konnte nicht gestartet werden. Öffne die HTML-Datei direkt im Browser.';
    console.error(error);
  }
})();
</script>`;
const artifact = html.replace(stylesheet, () => '<style>\n' + css + '\n</style>').replace(entry, () => loader);
assert.deepEqual(benchmarkBuild(), build);
mkdirSync(artifactRoot, { recursive: true });
const htmlName = 'werkstatt-v13-iphone-ipad.html';
writeFileSync(join(artifactRoot, htmlName), artifact);
const manifest = { buildSha256: build.sha256, sourceSha256: build.files,
  artifact: { name: htmlName, sha256: sha256(artifact) }, runtimeModuleCount: runtimeModules.length };
writeFileSync(join(artifactRoot, 'werkstatt-v13-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ ...manifest.artifact, buildSha256: build.sha256, modules: runtimeModules.length }));
