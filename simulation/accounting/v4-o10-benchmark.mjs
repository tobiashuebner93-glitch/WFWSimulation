import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { arch, cpus, release, totalmem, version } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const scriptPath = fileURLToPath(import.meta.url);
const repetitions = 3;
const timeoutMs = 120_000;
const cpuLimitPercent = 105;
const rssLimitPercent = 100;
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');

async function runChild(runnerPath, seed) {
  const { runBenchmark } = await import(pathToFileURL(runnerPath));
  if (typeof runBenchmark !== 'function') throw new Error('Der Jahresrunner muss runBenchmark({ seed }) exportieren.');
  const result = await runBenchmark({ seed });
  if (result?.months !== 12 || !isDigest(result.financeDigest)) {
    throw new Error('Der Jahresrunner muss zwölf Monate und einen SHA-256-Finanzdigest nachweisen.');
  }
  const cpu = process.cpuUsage();
  const peakRssBytes = process.resourceUsage().maxRSS * 1024;
  console.log(JSON.stringify({
    months: result.months, financeDigest: result.financeDigest, cpuMicroseconds: cpu.user + cpu.system, peakRssBytes,
  }));
}

function verifyRunner(root, runnerRelativePath) {
  const runner = realpathSync(resolve(root, runnerRelativePath));
  const relativeToRoot = relative(root, runner);
  if (!relativeToRoot || relativeToRoot === '..' || relativeToRoot.startsWith('..' + sep) || isAbsolute(relativeToRoot)) {
    throw new Error('Der gemeinsame Jahresrunner muss innerhalb des jeweiligen Checkouts liegen.');
  }
  return runner;
}

function measure(root, runner, seed, repetition) {
  const start = performance.now();
  const processResult = spawnSync(process.execPath, [scriptPath, '--child', runner, seed], {
    cwd: root,
    env: { ...process.env, NODE_OPTIONS: '' },
    timeout: timeoutMs,
    maxBuffer: 1024 * 1024,
    encoding: 'utf8',
    windowsHide: true,
  });
  const metadata = {
    repetition, wallMilliseconds: Math.round(performance.now() - start),
    exitCode: processResult.status, signal: processResult.signal,
  };
  if (processResult.error || processResult.status !== 0) {
    return {
      ...metadata, status: 'NONPASS',
      error: processResult.error?.code ?? 'child_process_failed', stderr: processResult.stderr?.trim(),
    };
  }
  let result;
  try {
    result = JSON.parse(processResult.stdout);
  } catch {
    return { ...metadata, status: 'NONPASS', error: 'invalid_runner_output', stderr: processResult.stderr?.trim() };
  }
  if (result?.months !== 12 || !isDigest(result.financeDigest)
    || !Number.isSafeInteger(result.cpuMicroseconds) || result.cpuMicroseconds <= 0
    || !Number.isSafeInteger(result.peakRssBytes) || result.peakRssBytes <= 0) {
    return { ...metadata, status: 'NONPASS', error: 'invalid_runner_measurement', stderr: processResult.stderr?.trim() };
  }
  return { ...metadata, status: 'PASS', ...result, stderr: processResult.stderr?.trim() };
}

function summarize(runs) {
  const cpusMeasured = runs.map(run => run.cpuMicroseconds).sort((left, right) => left - right);
  return { medianCpuMicroseconds: cpusMeasured[1], maxPeakRssBytes: Math.max(...runs.map(run => run.peakRssBytes)) };
}

function compare(baseline, candidate) {
  const allRuns = [...baseline.runs, ...candidate.runs];
  const processesPass = allRuns.every(run => run.status === 'PASS');
  if (!processesPass) {
    return { processesPass, identicalFinance: null, cpuWithinBudget: null, rssWithinBudget: null };
  }
  baseline.metrics = summarize(baseline.runs);
  candidate.metrics = summarize(candidate.runs);
  return {
    processesPass,
    identicalFinance: new Set(allRuns.map(run => run.financeDigest)).size === 1,
    cpuWithinBudget: candidate.metrics.medianCpuMicroseconds * 100 <= baseline.metrics.medianCpuMicroseconds * cpuLimitPercent,
    rssWithinBudget: candidate.metrics.maxPeakRssBytes * 100 <= baseline.metrics.maxPeakRssBytes * rssLimitPercent,
  };
}

function benchmark(args) {
  const [baselinePath, candidatePath, runnerRelativePath, seed] = args;
  if (args.length !== 4 || !runnerRelativePath || isAbsolute(runnerRelativePath) || !seed?.trim()) {
    throw new Error('Aufruf: node v4-o10-benchmark.mjs <Baseline> <Kandidat> <relativer Runnerpfad> <Seed>');
  }
  const baseline = { root: realpathSync(baselinePath), runs: [] };
  const candidate = { root: realpathSync(candidatePath), runs: [] };
  if (baseline.root === candidate.root) throw new Error('Baseline und Kandidat benötigen unterschiedliche Quellverzeichnisse.');
  const baselineRunner = verifyRunner(baseline.root, runnerRelativePath);
  const candidateRunner = verifyRunner(candidate.root, runnerRelativePath);
  const runnerSha256 = sha256(baselineRunner);
  if (runnerSha256 !== sha256(candidateRunner)) throw new Error('Baseline und Kandidat benötigen denselben Runner-Hash.');

  for (let repetition = 1; repetition <= repetitions; repetition += 1) {
    baseline.runs.push(measure(baseline.root, baselineRunner, seed, repetition));
    candidate.runs.push(measure(candidate.root, candidateRunner, seed, repetition));
  }
  const checks = compare(baseline, candidate);
  const status = Object.values(checks).every(value => value === true) ? 'PASS' : 'NONPASS';
  console.log(JSON.stringify({
    status, checks, baseline, candidate, seed, runnerRelativePath, runnerSha256, benchmarkSha256: sha256(scriptPath),
    budgets: { repetitions, timeoutMs, cpuLimitPercent, rssLimitPercent, oomAllowed: false },
    environment: {
      node: process.version, os: version(), osRelease: release(), architecture: arch(),
      cpu: cpus()[0]?.model.trim(), logicalCpus: cpus().length, ramBytes: totalmem(), nodeOptions: [],
    },
  }, null, 2));
  if (status !== 'PASS') process.exitCode = 1;
}

const args = process.argv.slice(2);
try {
  if (args[0] === '--child') await runChild(args[1], args[2]);
  else benchmark(args);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
