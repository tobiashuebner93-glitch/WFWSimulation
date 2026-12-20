import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { deserialize, serialize } from 'node:v8';
import { buildRegularWorkload } from './regular-workload.mjs';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const yearHash = '139bfebe262b790db5c4b14d8bf1e2594fe9762e9d14fcc263e19aeeae337f15';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const operation = action => ({ domain: 'operations', action });
const nextDay = { domain: 'clock', action: 'next-day' };
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { freeze: { type: 'boolean' }, worker: { type: 'boolean' } },
});
assert.ok(positionals.length === 1 && !(values.freeze && values.worker),
  'Aufruf: node annual-consistency.mjs [--freeze] <Ereignisliste.json>');
const [workloadPath] = positionals;

function assertYear(state) {
  assert.equal(state.profile, 'garage');
  assert.equal(state.day, 365);
  assert.equal(state.closes.length, 12);
  assert.ok(state.closes.every(close => close.reconciliation === 'PASS'));
  assert.ok(state.closes.every(({ costReport }) => costReport.fixedCents === costReport.idleCents +
    costReport.nonProductionSpaceCents + costReport.jobs.reduce((total, row) => total + row.cents, 0)));
  const paid = state.operations.orders.filter(order => order.status === 'paid');
  assert.ok(paid.some(order => order.kind === 'kauf' && order.spec.revision === 2));
  assert.ok(paid.some(order => order.kind === 'werk' && order.workAcceptance));
  for (const kind of ['supplier-payment', 'customer-payment', 'vat-payment', 'manufacturing-adjustment']) {
    assert.ok(state.effects.some(effect => effect.kind === kind), 'Buchung fehlt: ' + kind);
  }
}

function loadYear() {
  const events = JSON.parse(readFileSync(workloadPath, 'utf8'));
  assert.equal(hash(JSON.stringify(events) + '\n'), yearHash, 'Die fixierte Jahreslast wurde verändert.');
  assert.deepEqual(events[0], garageStart);
  assert.equal(events.filter(event => event.domain === 'clock' && event.action === 'next-day').length, 365);
  return events;
}

async function replayYear() {
  const events = loadYear();
  const start = performance.now();
  const projection = projectRun(events);
  assertYear(projection);
  const save = await exportRun(events);
  const restored = await importRun(save);
  assert.deepEqual(restored.events, events);
  assert.deepEqual(restored.projection, projection);
  return {
    projection: serialize(projection).toString('base64'),
    saveSha256: hash(save),
    replayAndRestoreMs: Math.round(performance.now() - start),
  };
}

function firstEvent(events, predicate) {
  const index = events.findIndex(predicate);
  assert.notEqual(index, -1, 'Fall fehlt in der fixierten Jahreslast.');
  return { event: events[index], before: events.slice(0, index), after: events.slice(0, index + 1) };
}

function until(history, ready) {
  const events = [...history];
  for (let steps = 0; steps < 31; steps++) {
    const state = projectRun(events);
    if (ready(state)) return events;
    events.push(nextDay);
  }
  assert.fail('Fristfall wurde aus dem gültigen Ausgangszustand nicht erreicht.');
}

async function reject(type, name, history, event, message) {
  const baseline = projectRun(history);
  const save = await exportRun(history);
  const restored = await importRun(save);
  assert.deepEqual(restored.projection, baseline);
  assert.throws(() => projectRun([...restored.events, event]), { message });
  assert.deepEqual(projectRun(restored.events), baseline);
  assert.equal(await exportRun(restored.events), save);
  return { type, name, date: baseline.date, action: event.action, rejectedWith: message };
}

async function boundaryCases(events) {
  const supplierPayment = firstEvent(events, ({ domain, action }) =>
    domain === 'operations' && /^order-O\d+-pay-supplier$/.test(action));
  const vatPayment = firstEvent(events, ({ domain, action }) =>
    domain === 'finance' && /^pay-vat-/.test(action));
  const stopAnswer = firstEvent(events, ({ domain, action }) =>
    domain === 'learning' && action.type === 'stop-answer');
  const initialInquiry = [garageStart, nextDay, nextDay, nextDay];
  const order = state => state.operations.orders.find(row => row.id === 'O001');
  const expiredInquiry = until(initialInquiry, state => order(state)?.status === 'expired');
  const negotiation = [...initialInquiry, operation('order-O001-offer-negotiation'), nextDay, nextDay, nextDay];
  assert.equal(order(projectRun(negotiation)).status, 'counteroffered');
  const expiredCounter = until(negotiation, state => order(state)?.status === 'expired');
  const contract = [...initialInquiry, operation('order-O001-offer-value'), nextDay, nextDay, nextDay];
  assert.equal(order(projectRun(contract)).status, 'contract');
  assert.ok(projectRun(stopAnswer.before).learning.pending);
  assert.ok(projectRun(initialInquiry).actions.operations.some(action => action.id === 'order-O001-offer-value'));
  return [
    await reject('doppelt', 'Lieferantenzahlung erneut', supplierPayment.after, supplierPayment.event,
      'Lieferantenzahlung benötigt genau eine belegte offene Rechnung.'),
    await reject('doppelt', 'Umsatzsteuer erneut abführen', vatPayment.after, vatPayment.event,
      'Es gibt keine offene positive Umsatzsteuerzahllast für diese Periode.'),
    await reject('verspätet', 'Angebot nach Anfragefrist', expiredInquiry, operation('order-O001-offer-value'),
      'Betriebsvorgang im aktuellen Auftragsstatus nicht verfügbar: order-O001-offer-value'),
    await reject('verspätet', 'Gegenangebot nach Bindungsfrist annehmen', expiredCounter, operation('order-O001-accept-counter'),
      'Angebot kann nach Ablauf der Frist nicht mehr angenommen werden.'),
    await reject('ungültig', 'Kaufrechnung vor Lieferung stellen', contract, operation('order-O001-invoice'),
      'Betriebsvorgang im aktuellen Auftragsstatus nicht verfügbar: order-O001-invoice'),
    await reject('ungültig', 'Trotz Lerngate Tag starten', stopAnswer.before, nextDay,
      'Beantworte zuerst das offene Lernereignis.'),
  ];
}

function freshReplay() {
  const entry = fileURLToPath(import.meta.url);
  const result = spawnSync(process.execPath, [...process.execArgv, entry, '--worker', workloadPath],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

if (values.freeze) {
  const start = performance.now();
  const { history, state } = buildRegularWorkload();
  assertYear(state);
  const workload = JSON.stringify(history) + '\n';
  assert.equal(hash(workload), yearHash, 'Der Generator liefert nicht mehr die fixierte Jahreslast.');
  writeFileSync(workloadPath, workload, { flag: 'wx' });
  console.log(JSON.stringify({ events: history.length, workloadSha256: yearHash, ms: Math.round(performance.now() - start) }));
} else if (values.worker) {
  console.log(JSON.stringify(await replayYear()));
} else {
  const start = performance.now();
  const events = loadYear();
  const runs = [freshReplay(), freshReplay()];
  const [first, second] = runs.map(run => deserialize(Buffer.from(run.projection, 'base64')));
  assert.deepEqual(second, first);
  assert.equal(runs[0].saveSha256, runs[1].saveSha256);
  const boundary = await boundaryCases(events);
  console.log(JSON.stringify({
    workloadSha256: yearHash, days: first.day, date: first.date, events: events.length, months: first.closes.length,
    paidOrders: first.operations.orders.filter(order => order.status === 'paid').length,
    effects: first.effects.length, bankCents: first.balances.bank,
    projectionSha256: hash(JSON.stringify(first)), saveSha256: runs[0].saveSha256,
    replayAndRestoreMs: runs.map(run => run.replayAndRestoreMs), boundary,
    totalMs: Math.round(performance.now() - start),
  }, null, 2));
}
