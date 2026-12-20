import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { exportRun, importRun, projectRun } from './run.mjs';

const nextDay = { domain: 'clock', action: 'next-day' };
const history = [nextDay];
const start = performance.now();
const cpuStart = process.cpuUsage();
const op = action => ({ domain: 'operations', action });
for (const kind of ['kauf', 'werk', 'kauf']) {
  history.push(op('order-request-' + kind));
  const order = projectRun(history).operations.orders.at(-1);
  for (const step of ['offer', 'accept', 'buy']) history.push(op('order-' + order.id + '-' + step));
  if (kind === 'werk') history.push(op('order-' + order.id + '-rights'));
}
history.push(op('machine-restore-mill'), op('employee-train-E02'), op('employee-absence-E01'));
for (let round = 0; round < 250; round++) {
  const snapshot = projectRun(history);
  if (snapshot.day === 31) {
    if (snapshot.actions.finance.some(row => row.id === 'pay-simtax')) {
      history.push({ domain: 'finance', action: 'pay-simtax' });
    }
    break;
  }
  if (snapshot.learning.pending) {
    history.push({ domain: 'learning', action: { type: 'stop-answer', id: snapshot.learning.pending.id, option: 0 } });
    continue;
  }
  const action = snapshot.actions.operations.find(row => /(?:certify-E02|pay-supplier|inspect|ship|customer-acceptance|invoice)$/.test(row.id));
  history.push(action ? op(action.id) : { domain: 'clock', action: 'next-day' });
}
const snapshot = projectRun(history);
if (snapshot.day !== 31 || snapshot.closes[0]?.reconciliation !== 'PASS' ||
    !snapshot.effects.some(row => row.kind === 'tax-payment') || snapshot.operations.orders.some(row => row.status !== 'paid')) {
  throw new Error('Das 30-Tage-Kandidatenprofil ist noch nicht vollständig.');
}
const text = await exportRun(history);
const restored = await importRun(text);
assert.deepEqual(restored.projection, snapshot);
const usage = process.cpuUsage(cpuStart);
console.log(JSON.stringify({
  profile: 'V13-WERKSTATT-3-AUFTRAEGE-30-TAGE', day: snapshot.day, measuredDays: 30, closePeriods: snapshot.closes.map(row => row.period),
  orders: snapshot.operations.orders.length, actions: history.length, financeEvents: snapshot.effects.length,
  inventoryMoves: snapshot.operations.inventory.moves.length, studyEffects: snapshot.learning.answered.length,
  bankCents: snapshot.balances.bank, receivableCents: snapshot.balances.receivable, payableCents: -snapshot.balances.payable,
  saveBytes: Buffer.byteLength(text), saveSha256: createHash('sha256').update(text).digest('hex'),
  wallMs: Math.round(performance.now() - start), cpuUs: usage.user + usage.system,
  peakRssBytes: process.resourceUsage().maxRSS * 1024, runtime: process.version,
}));
