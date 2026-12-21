import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  regular: { type: 'boolean' },
  'compare-dir': { type: 'string' },
} });
const compareDir = values['compare-dir'];
if (compareDir !== undefined && (!compareDir.trim() || !values.regular)) {
  throw new Error('--compare-dir benötigt ein Verzeichnis und --regular.');
}
const entry = values.regular ? './benchmark-regular.mjs' : './benchmark.mjs';
const runner = fileURLToPath(new URL(entry, import.meta.url));
const comparisonRunner = compareDir ? realpathSync(join(compareDir, 'benchmark-regular.mjs')) : null;
if (comparisonRunner && comparisonRunner === realpathSync(runner)) {
  throw new Error('Zwei getrennte Build-Verzeichnisse sind erforderlich.');
}

const metrics = ['cpuUs', 'peakRssBytes', 'saveBytes', 'wallMs'];
const workload = run => Object.fromEntries(Object.entries(run).filter(([key]) => !metrics.includes(key)));
const cpusOnHost = cpus();
const system = {
  platform: platform(), release: release(), arch: arch(), node: process.version, flags: process.execArgv,
  cpu: cpusOnHost[0]?.model ?? null, logicalCpus: cpusOnHost.length, totalMemoryBytes: totalmem(),
};

function measure(file) {
  const runs = Array.from({ length: 3 }, () => {
    const result = spawnSync(process.execPath, [...process.execArgv, file], { encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr || 'Diagnoselauf fehlgeschlagen: ' + file);
    return JSON.parse(result.stdout);
  });
  const firstWorkload = workload(runs[0]);
  for (const run of runs) {
    assert.deepEqual(workload(run), firstWorkload, 'Fachprojektion und Save-Hash müssen je Wiederholung identisch sein.');
    assert.equal(run.saveBytes, runs[0].saveBytes);
    for (const key of metrics) assert.ok(Number.isSafeInteger(run[key]) && run[key] > 0, 'Ungültige Messung: ' + key);
  }
  if (values.regular) {
    const { runtime, runtimePlatform, runtimeArch, runtimeRelease, runtimeFlags, semanticVersion, semanticSha256, workloadSha256, build } = firstWorkload;
    assert.deepEqual([runtime, runtimePlatform, runtimeArch, runtimeRelease, runtimeFlags],
      [system.node, system.platform, system.arch, system.release, system.flags], 'Laufzeit und Messplattform stimmen nicht überein.');
    assert.equal(semanticVersion, 'V13-BUSINESS-PROJECTION-1', 'Projektionsschema fehlt oder ist inkompatibel.');
    for (const hash of [semanticSha256, workloadSha256, firstWorkload.saveSha256, build?.sha256]) {
      assert.match(hash ?? '', /^[a-f0-9]{64}$/);
    }
    const buildFiles = Object.entries(build.files);
    assert.ok(buildFiles.some(([file]) => file === 'game/run.mjs'));
    assert.ok(buildFiles.some(([file]) => file === 'game/ui.mjs'));
    for (const [, hash] of buildFiles) assert.match(hash, /^[a-f0-9]{64}$/);
  }
  return {
    workload: firstWorkload,
    median: Object.fromEntries(metrics.map(key => [key, runs.map(run => run[key]).sort((a, b) => a - b)[1]])),
    runs: runs.map(run => Object.fromEntries(metrics.map(key => [key, run[key]]))),
  };
}

const candidate = measure(runner);
const report = { status: 'candidate-diagnostics', system, ...candidate };
if (comparisonRunner) {
  const comparison = measure(comparisonRunner);
  const comparable = data => Object.fromEntries(Object.entries(data).filter(([key]) => !['saveSha256', 'build'].includes(key)));
  const candidateWorkload = comparable(candidate.workload);
  const comparisonWorkload = comparable(comparison.workload);
  assert.equal(candidateWorkload.workloadSha256, comparisonWorkload.workloadSha256, 'Eingabedateien unterscheiden sich.');
  assert.equal(candidateWorkload.semanticSha256, comparisonWorkload.semanticSha256, 'Fachliche Projektionen unterscheiden sich.');
  assert.deepEqual(candidateWorkload, comparisonWorkload, 'Fachanker oder Laufzeit unterscheiden sich.');

  const budgets = Object.fromEntries(['cpuUs', 'peakRssBytes'].map(key => [key, {
    candidate: candidate.median[key],
    maximum: comparison.median[key],
    met: candidate.median[key] <= comparison.median[key],
  }]));
  const budgetsMet = Object.values(budgets).every(budget => budget.met);
  Object.assign(report, {
    status: 'comparison-diagnostics',
    candidateRunner: runner,
    comparison: { runner: comparisonRunner, ...comparison },
    budgets, budgetsMet,
  });
  if (!budgetsMet) process.exitCode = 1;
}
console.log(JSON.stringify(report, null, 2));
