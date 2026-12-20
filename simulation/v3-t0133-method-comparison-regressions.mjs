import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getV3ProductionMethodComparisons, V3_PRODUCTION_METHOD_CASES } from './v3-production-method-comparison.js';

const resources = { people: [{ skills: ['manual_fabrication','turning_manual','precision_turning'], skillLevels: { manual_fabrication: 2, turning_manual: 2, precision_turning: 2 } }], equipment: [{ capabilities: ['bench-tools','press-brake','manual-lathe','precision-lathe'] }] };
const first = getV3ProductionMethodComparisons(resources);
const repeated = getV3ProductionMethodComparisons(resources);
assert.equal(first.length, 3);
assert.deepEqual(first, repeated, 'same explicit inputs reproduce identical scenarios');
for (const row of first) {
  assert.equal(row.methods.length, 2);
  assert.ok(row.methods.every(method => method.outputPerEightHourDay > 0 && method.totalPlanningCents >= 0 && method.qualityIndex >= 0 && method.qualityIndex <= 100));
  assert.ok(row.methods.every(method => method.skillAvailable && method.equipmentAvailable));
  assert.ok(row.methods.every(method => method.costStatus === 'synthetic_plan_only_no_posting'));
}
assert.equal(first[0].methods[0].qualityIndex > first[0].methods[1].qualityIndex, true, 'one-off case illustrates a handwork quality advantage');
assert.equal(first[1].methods[1].outputPerEightHourDay > first[1].methods[0].outputPerEightHourDay, true, 'series case illustrates machine throughput');
assert.equal(first[2].methods[1].qualityIndex > first[2].methods[0].qualityIndex, true, 'precision case avoids an absolute handwork-quality rule');
const missing = getV3ProductionMethodComparisons({ people: [], equipment: [] });
assert.ok(missing.every(row => row.methods.every(method => !method.skillAvailable)));
assert.ok(missing.every(row => !row.methods.find(method => method.mode === 'Maschine').equipmentAvailable));
assert.ok(missing.every(row => !row.methods.find(method => method.mode === 'Handarbeit').equipmentAvailable), 'handwork also requires available hand tools');
assert.equal(V3_PRODUCTION_METHOD_CASES.length, 3);
const ui = await readFile(new URL('./v3/run.js', import.meta.url), 'utf8');
assert.match(ui, /Personal- und Maschinenstunden je Stück als serielle Bearbeitung addiert/);
assert.match(ui, /gleichzeitig laufende Maschinenzeit wird nicht abgebildet/);
assert.match(ui, /methodEquipmentLabels = \{ 'bench-tools': 'Handwerkzeug und Grundwerkbank'/);
console.log('T-0133 three reproducible production method cases: PASS');

const css = await readFile(new URL('./v3/run.css', import.meta.url), 'utf8');
assert.match(css, /\.table-scroll\{width:100%;min-width:0;max-width:100%;overflow-x:auto/, 'comparison tables are contained in a horizontally scrollable mobile wrapper');
console.log('T-0133 responsive table containment: PASS');


assert.match(ui, /method-mobile-cards/, 'mobile production comparison has a compact card view');
assert.match(css, /\.game-nav\{[^}]*display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\);grid-template-rows:repeat\(2,minmax\(52px,auto\)\)[^}]*overflow:hidden/, 'phone navigation lays out every destination in two rows without horizontal scrolling');
assert.match(css, /\.game-nav button\{[^}]*flex:initial;min-width:0/, 'mobile navigation buttons fit their grid cells and keep their labels visible');
assert.match(css, /production-method-comparison \.table-scroll\{display:none\}/, 'mobile uses cards instead of a clipped wide comparison table');
console.log('T-0129/T-0133 mobile navigation and comparison readability: PASS');

const [packageHtml, packageManifestText, sourceCss, sourceJs] = await Promise.all([
  readFile(new URL('./v3-mobile-package/werkstatt-v3-iphone-ipad.html', import.meta.url)),
  readFile(new URL('./v3-mobile-package/werkstatt-v3-mobile-manifest.json', import.meta.url), 'utf8'),
  readFile(new URL('./v3/run.css', import.meta.url)),
  readFile(new URL('./v3/run.js', import.meta.url)),
]);
const packageManifest = JSON.parse(packageManifestText);
const sha256 = value => createHash('sha256').update(value).digest('hex');
assert.equal(packageManifest.sourceSha256['v3/run.css'], sha256(sourceCss), 'offline package CSS hash matches the current responsive source');
assert.equal(packageManifest.sourceSha256['v3/run.js'], sha256(sourceJs), 'offline package entry hash matches the current UI source');
assert.equal(packageManifest.artifactSha256['werkstatt-v3-iphone-ipad.html'], sha256(packageHtml), 'offline package artifact hash matches its manifest');
assert.ok(packageHtml.includes(`<style>\n${sourceCss.toString('utf8')}\n</style>`), 'offline package embeds the exact current stylesheet');
console.log(`T-0133 offline package asset identity: PASS (${packageManifest.sourceRevision}; ${Object.keys(packageManifest.sourceSha256).length} source hashes)`);

