import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const fixtureHash = '139bfebe262b790db5c4b14d8bf1e2594fe9762e9d14fcc263e19aeeae337f15';
const hash = value => createHash('sha256').update(value).digest('hex');
const variants = ['betrieb', 'betrieb-und-training'];
const repetitions = 3;

function runtimeFingerprint() {
  const sources = new Map();
  function visit(url) {
    if (sources.has(url.href)) return;
    const source = readFileSync(url, 'utf8');
    sources.set(url.href, hash(source));
    for (const match of source.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) visit(new URL(match[1], url));
  }
  visit(new URL('./run.mjs', root));
  return hash(JSON.stringify([...sources.values()]));
}

async function buildWorkload(variant, fixture) {
  if (variant === 'betrieb') return fixture;
  const { projectStudy } = await import(new URL('../learning/study.mjs', root));
  const history = [];
  const learning = [];
  let day = 0;
  for (const event of fixture) {
    history.push(event);
    if (event.domain !== 'clock' || event.action !== 'next-day') continue;
    day++;
    if (day % 30 !== 0) continue;
    for (let question = 0; question < 6; question++) {
      const draw = { type: 'draw', subject: 'all', tier: 'all', mode: 'rotation' };
      learning.push(draw);
      const { active } = projectStudy(learning);
      const answer = { type: 'answer', id: active.questionId, option: 0 };
      learning.push(answer);
      history.push({ domain: 'study', action: draw }, { domain: 'study', action: answer });
    }
  }
  assert.equal(learning.length, 144);
  return history;
}

async function measure(variant) {
  const runtimeSha256 = runtimeFingerprint();
  const { exportRun, garageStart, importRun, projectRun } = await import(new URL('./run.mjs', root));
  const fixture = JSON.parse(readFileSync(new URL('./annual-workload.json', root), 'utf8'));
  assert.equal(hash(JSON.stringify(fixture) + '\n'), fixtureHash);
  assert.deepEqual(fixture[0], garageStart);
  const eventHistory = await buildWorkload(variant, fixture);

  const started = performance.now();
  const cpu = process.cpuUsage();
  const state = projectRun(eventHistory);
  const save = await exportRun(eventHistory);
  const restored = await importRun(save);
  const usage = process.cpuUsage(cpu);
  const peakRssBytes = process.resourceUsage().maxRSS * 1024;
  const wallMs = performance.now() - started;
  assert.deepEqual(restored.events, eventHistory);
  assert.deepEqual(restored.projection, state);
  assert.equal(state.profile, 'garage');
  assert.equal(state.day, 365);
  assert.equal(state.closes.length, 12);
  assert.ok(state.closes.every(close => close.reconciliation === 'PASS'));
  assert.ok(state.operations.orders.some(order => order.kind === 'kauf' && order.status === 'paid' && order.spec.revision === 2));
  assert.ok(state.operations.orders.some(order => order.kind === 'werk' && order.status === 'paid' && order.workAcceptance));
  const studyAnswers = Object.values(state.study.stats).reduce((total, row) => total + row.right + row.wrong, 0);
  assert.equal(studyAnswers, variant === 'betrieb' ? 0 : 72);
  const end = {
    day: state.day, months: state.closes.length,
    orders: state.operations.orders.length, paidOrders: state.operations.orders.filter(order => order.status === 'paid').length,
    inventoryMoves: state.operations.inventory.moves.length, financeEvents: state.effects.length,
    mandatoryAnswers: state.learning.answered.length,
    bankCents: state.balances.bank, receivableCents: state.balances.receivable, payableCents: -state.balances.payable,
  };
  assert.equal(runtimeFingerprint(), runtimeSha256, 'Laufzeitquellen änderten sich während der Messung.');
  return { variant, runtimeSha256, end, studyAnswers, events: eventHistory.length, saveBytes: Buffer.byteLength(save),
    fixtureHash, eventSha256: hash(JSON.stringify(eventHistory)), saveSha256: hash(save),
    businessSha256: hash(JSON.stringify({ date: state.date, operations: state.operations, closes: state.closes,
      balances: state.balances, effects: state.effects, learning: state.learning })),
    cpuUs: usage.user + usage.system, peakRssBytes, wallMs };
}

function launch(variant) {
  const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--worker', variant],
    { encoding: 'utf8', windowsHide: true });
  assert.equal(child.status, 0, child.stderr || child.stdout || String(child.error ?? child.signal));
  return JSON.parse(child.stdout);
}

const median = values => [...values].sort((a, b) => a - b)[1];

function compareReports(reference, candidate) {
  assert.deepEqual(candidate.environment, reference.environment, 'Gerät, Node-Laufzeit oder Messumgebung unterscheiden sich.');
  assert.deepEqual(candidate.metrics, reference.metrics, 'Die Messdefinitionen unterscheiden sich.');
  assert.equal(reference.repetitions, repetitions);
  assert.equal(candidate.repetitions, repetitions);
  return variants.map(variant => {
    const find = report => {
      const entries = report.diagnostics.filter(row => row.variant === variant);
      assert.equal(entries.length, 1, 'Jahresvariante fehlt oder ist mehrfach zugeordnet: ' + variant);
      return entries[0];
    };
    const before = find(reference);
    const after = find(candidate);
    for (const key of ['fixtureHash', 'eventSha256', 'businessSha256', 'end', 'events', 'studyAnswers']) {
      assert.deepEqual(after[key], before[key], variant + ': fachliche Eingabe oder Projektion weicht ab (' + key + ').');
    }
    const measure = (row, field) => {
      const values = row.samples.map(sample => sample[field]);
      assert.equal(values.length, repetitions);
      assert.ok(values.every(value => Number.isSafeInteger(value) && value > 0), 'Ungültige Stichprobe: ' + field);
      const measured = median(values);
      assert.equal(measured, row.medians[field], 'Ausgewiesener Median weicht von den Stichproben ab: ' + field);
      return measured;
    };
    const referenceRss = measure(before, 'peakRssBytes');
    const candidateRss = measure(after, 'peakRssBytes');
    const referenceCpu = measure(before, 'cpuUs');
    const candidateCpu = measure(after, 'cpuUs');
    return { variant,
      ramReductionPercent: (referenceRss - candidateRss) * 100 / referenceRss,
      meetsRamTarget: candidateRss * 100 <= referenceRss * 70,
      meetsCpuTarget: candidateCpu <= referenceCpu,
      referenceRss, candidateRss, referenceCpu, candidateCpu };
  });
}

if (process.argv[2] === '--compare-reports') {
  assert.equal(process.argv.length, 5, 'Aufruf: node performance-year-quality.mjs --compare-reports REFERENZ.json KANDIDAT.json');
  const [reference, candidate] = process.argv.slice(3).map(path => JSON.parse(readFileSync(path, 'utf8')));
  const result = compareReports(reference, candidate);
  console.log(JSON.stringify({ status: 'Rechnerischer Vergleich; D-0248-Freigabe separat nachweisen.', result }, null, 2));
  if (result.some(row => !row.meetsRamTarget || !row.meetsCpuTarget)) process.exitCode = 1;
} else if (process.argv[2] === '--worker') {
  const variant = process.argv[3];
  assert.ok(variants.includes(variant));
  console.log(JSON.stringify(await measure(variant)));
} else {
  const diagnostics = variants.map(variant => {
    const samples = Array.from({ length: repetitions }, () => launch(variant));
    const [first] = samples;
    for (const sample of samples) {
      for (const key of ['variant', 'runtimeSha256', 'end', 'studyAnswers', 'events', 'saveBytes', 'fixtureHash', 'eventSha256', 'saveSha256', 'businessSha256']) {
        assert.deepEqual(sample[key], first[key], variant + ': abweichender Wert ' + key);
      }
    }
    const measures = ['cpuUs', 'peakRssBytes', 'wallMs'];
    return { ...first, samples: samples.map(sample => Object.fromEntries(measures.map(key => [key, sample[key]]))),
      medians: Object.fromEntries(measures.map(key => [key, median(samples.map(sample => sample[key]))])) };
  });
  assert.equal(diagnostics[0].runtimeSha256, diagnostics[1].runtimeSha256);
  assert.equal(diagnostics[0].businessSha256, diagnostics[1].businessSha256);
  assert.equal(diagnostics[0].events + 144, diagnostics[1].events);
  const environment = { runtime: process.version, platform: platform(), release: release(), arch: arch(),
    cpu: cpus()[0]?.model, logicalCpus: cpus().length, physicalMemoryBytes: totalmem() };
  console.log(JSON.stringify({ status: 'Diagnose freier Jahreslasten, D-0248-Referenz offen',
    environment, repetitions, metrics: { cpu: 'projectRun, Export und Import', peakRss: 'Prozessspitze (einschließlich Lastaufbau)' },
    diagnostics }, null, 2));
}
