import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { release } from 'node:os';
import { performance } from 'node:perf_hooks';
import { exportRun, importRun, projectRun } from './run.mjs';
import { benchmarkBuild } from './benchmark-build.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const bytes = readFileSync(new URL('./benchmark-regular-workload.json', import.meta.url));
const workload = JSON.parse(bytes);
const history = workload.events.slice(0, workload.eventsBeforeMeasurement);
const build = benchmarkBuild();
const opening = projectRun(history);
assert.equal(opening.profile, 'garage');
assert.equal(opening.date, workload.start);

const start = performance.now();
const cpuStart = process.cpuUsage();
let end = opening;
for (const event of workload.events.slice(workload.eventsBeforeMeasurement)) {
  history.push(event);
  end = projectRun(history);
}
const saved = await exportRun(history);
assert.deepEqual((await importRun(saved)).projection, end);
const cpu = process.cpuUsage(cpuStart);
const wallMs = Math.round(performance.now() - start);
const peakRssBytes = process.resourceUsage().maxRSS * 1024;

assert.equal(end.date, workload.end);
assert.equal(end.day - opening.day, 30);
const periods = end.closes.slice(opening.closes.length);
assert.ok(periods.length && periods.every(month => month.reconciliation === 'PASS'));
const settled = end.operations.orders.filter(order => order.status === 'paid' && order.paidDay > opening.day);
assert.ok(settled.some(order => order.kind === 'kauf' && order.spec.revision === 2));
assert.ok(settled.some(order => order.kind === 'werk' && order.workAcceptance));
const byKind = rows => Object.fromEntries([...new Set(rows.map(row => row.kind))].sort()
  .map(kind => [kind, rows.filter(row => row.kind === kind).length]));
const finance = byKind(end.effects.slice(opening.effects.length));
for (const kind of ['purchase-receipt', 'supplier-invoice', 'supplier-payment', 'production-cost',
  'customer-invoice', 'customer-payment', 'vat-payment', 'manufacturing-adjustment']) {
  assert.ok(finance[kind], kind + ' fehlt in der Messlast.');
}
const answers = byKind(end.learning.answered.slice(opening.learning.answered.length));
assert.equal(answers.stop, 1);

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
}

// Keep this projection outside the timed replay and independent of the save envelope and UI.
function businessProjection(state) {
  const { inventory, orders, work, assignments } = state.operations;
  return {
    profile: state.profile,
    day: state.day,
    orders: orders.map(order => ({
      id: order.id, kind: order.kind, productId: order.productId, status: order.status,
      contractId: order.contractId, revision: order.spec?.revision, units: order.offer?.units,
      priceCents: order.offer?.netCents, materialPerUnit: order.spec?.materialPerUnit,
      minutesPerUnit: order.spec?.minutesPerUnit, workMinutes: order.workMinutes,
      reservedUnits: order.reservedUnits, availableUnits: order.availableUnits,
      receiptDay: order.receiptDay, manufacturedDay: order.manufacturedDay,
      procurement: order.procurement, materialCents: order.materialCents, laborCents: order.laborCents,
      inspection: order.inspection, shipment: order.shipment, deliveryId: order.deliveryId,
      deliveredDay: order.deliveredDay, workAcceptance: order.workAcceptance,
      invoice: order.invoice, paidDay: order.paidDay,
    })),
    inventory: {
      moves: inventory.moves, lots: inventory.lots, finishedLots: inventory.finishedLots,
      occupied: inventory.occupied, capacity: inventory.capacity, devices: inventory.devices,
    },
    work, assignments,
    balances: state.balances, effects: state.effects, closes: state.closes, vat: state.vat,
    operatingPayables: state.operatingPayables,
    learning: { pending: state.learning.pending?.id ?? null, answered: state.learning.answered },
  };
}
const semanticSha256 = hash(JSON.stringify(canonicalize({ opening: businessProjection(opening), end: businessProjection(end) })));

assert.deepEqual(benchmarkBuild(), build, 'Buildquellen wurden während der Messung geändert.');
console.log(JSON.stringify({
  build, profile: workload.id, workloadSha256: hash(bytes),
  start: opening.date, end: end.date, measuredDays: end.day - opening.day,
  preludeActions: workload.eventsBeforeMeasurement, actions: history.length - workload.eventsBeforeMeasurement,
  closePeriods: periods.map(month => month.period), paidOrders: settled.map(order => order.id),
  newInquiries: end.operations.orders.length - opening.operations.orders.length,
  inventoryMoves: end.operations.inventory.moves.length - opening.operations.inventory.moves.length,
  work: byKind(end.operations.work.slice(opening.operations.work.length)),
  preludeTraining: opening.operations.work.filter(row => row.kind === 'training').length,
  finance, answers, openingBankCents: opening.balances.bank, closingBankCents: end.balances.bank,
  receivableCents: end.balances.receivable, payableCents: -end.balances.payable,
  semanticVersion: 'V13-BUSINESS-PROJECTION-1', semanticSha256,
  saveBytes: Buffer.byteLength(saved), saveSha256: hash(saved),
  cpuUs: cpu.user + cpu.system, wallMs, peakRssBytes, runtime: process.version,
  runtimePlatform: process.platform, runtimeArch: process.arch, runtimeRelease: release(),
  runtimeFlags: process.execArgv,
}));
