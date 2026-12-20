import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';
import { taxCents } from './profile.mjs';

const op = action => ({ domain: 'operations', action });
const nextDay = { domain: 'clock', action: 'next-day' };
const sum = numbers => numbers.reduce((total, number) => total + number, 0);
const digest = value => createHash('sha256').update(value).digest('hex');
const scenarios = ['stable', 'capacity', 'material', 'slump'];

function regularEvents(scenario) {
  if (scenario === 'stable') {
    return JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  }
  const events = [garageStart, { domain: 'market', action: scenario }, op('machine-move-sendling')];
  let acceptedBids = 0;
  let state;
  while ((state = projectRun(events)).day < 365) {
    const { operations } = state.actions;
    const available = pattern => operations.find(action => pattern.test(action.id));
    if (state.learning.pending) {
      events.push({ domain: 'learning', action: { type: 'stop-answer', id: state.learning.pending.id, option: 0 } });
      continue;
    }
    if (scenario === 'slump') {
      const hire = available(/^employee-hire-jonas$/);
      events.push(hire ? op(hire.id) : nextDay);
      continue;
    }
    const tax = state.vat.find(row => row.payableCents > 0 && !row.paidDate && row.payableCents <= state.balances.bank);
    if (tax) {
      events.push({ domain: 'finance', action: 'pay-vat-' + tax.period });
      continue;
    }
    const action = available(/-(inspect|ship|invoice|pay-supplier)$/) ?? available(/^order-O\d+-buy$/);
    if (action) {
      events.push(op(action.id));
      continue;
    }
    // Exercise repeated procurement/sales in each quarter while keeping this verification bounded.
    const quarter = Math.floor(Number(state.date.slice(5, 7)) / 3 - 1 / 3);
    const bid = state.operations.orders.find(order => order.kind === 'kauf' &&
      order.status === 'request' && order.estimate?.quotes[1].afterOwnerTimeCents > 0);
    if (bid && acceptedBids < 2 * (quarter + 1) && state.day < 335) {
      events.push(op('order-' + bid.id + '-offer-value'));
      acceptedBids++;
    } else {
      events.push(nextDay);
    }
    assert.ok(events.length < 950, 'Der Jahreslauf überschritt das Nachweisfenster.');
  }
  return events;
}

function reconcile(state) {
  assert.equal(state.profile, 'garage');
  assert.equal(state.day, 365);
  assert.equal(state.closes.length, 12);
  for (const [index, close] of state.closes.entries()) {
    assert.equal(close.period, '2027-' + String(index + 1).padStart(2, '0'));
    assert.equal(close.reconciliation, 'PASS');
    assert.equal(close.totalDebitCents, close.totalCreditCents);
    assert.equal(close.bankOpeningCents, index === 0 ? 1000000 : state.closes[index - 1].bankClosingCents);
    assert.equal(close.bankOpeningCents + close.bankMovementCents, close.bankClosingCents);
    assert.equal(close.inventoryCents, close.materialCents + close.wipCents + close.finishedCents);
    const { costReport: cost } = close;
    assert.equal(cost.fixedCents, cost.idleCents + cost.nonProductionSpaceCents + sum(cost.jobs.map(row => row.cents)));
  }

  const { balances } = state;
  const last = state.closes.at(-1);
  assert.equal(sum(Object.values(balances)), 0);
  assert.equal(last.bankClosingCents, balances.bank);
  assert.equal(last.receivableCents, balances.receivable);
  assert.equal(last.payableCents, -balances.payable || 0);
  assert.equal(last.overheadPayableCents ?? 0, -balances.overheadPayable || 0);
  assert.equal(last.inventoryCents, balances.material + balances.wip + balances.finished);
  assert.equal(balances.material, sum(state.operations.inventory.lots.map(lot => lot.amount)));
  const movements = new Map(state.operations.inventory.moves.map(move => [move.id, move]));
  const sold = new Set(state.effects.filter(row => row.kind === 'customer-invoice').map(row => row.orderId));
  const manufacturing = state.effects.filter(row => ['production-cost', 'manufacturing-adjustment'].includes(row.kind));
  for (const effect of manufacturing.filter(row => row.kind === 'production-cost')) {
    const move = movements.get(effect.movementId);
    assert.equal(move?.orderId, effect.orderId);
    assert.equal(move.amount, -effect.materialAmount);
  }
  const cogs = sum(manufacturing.filter(row => sold.has(row.orderId)).map(row => row.amount));
  assert.equal(cogs, balances.cogs);
  assert.equal(cogs, sum(state.closes.map(close => close.cogsCents)));
  assert.equal(last.receivableCents, sum(state.operations.orders.filter(order => order.status === 'invoice')
    .map(order => order.invoice.gross)));
  assert.equal(last.payableCents, sum(state.effects.filter(row => row.kind === 'supplier-invoice')
    .filter(row => !state.effects.some(payment => payment.kind === 'supplier-payment' &&
      payment.invoiceId === row.invoiceId))
    .map(row => row.amount + taxCents(row.amount))));
  assert.equal(last.overheadPayableCents ?? 0,
    sum(state.operatingPayables.filter(row => row.paidDay === null).map(row => row.amount)));
  return last;
}

async function run(scenario) {
  const events = regularEvents(scenario);
  const state = projectRun(events);
  const close = reconcile(state);
  const save = await exportRun(events);
  const restored = await importRun(save);
  assert.deepEqual(restored.events, events);
  assert.deepEqual(restored.projection, state);
  assert.equal(await exportRun(restored.events), save);
  const paidOrders = state.operations.orders.filter(order => order.status === 'paid').length;
  const result = { scenario, events: events.length, months: state.closes.length, date: state.date,
    paidOrders, bankCents: close.bankClosingCents, receivableCents: close.receivableCents,
    payableCents: close.payableCents, overheadPayableCents: close.overheadPayableCents,
    inventoryCents: close.inventoryCents, cogsCents: state.balances.cogs, monthlyBankCents: state.closes.map(row => row.bankClosingCents),
    workloadSha256: digest(JSON.stringify(events)), saveSha256: digest(save) };
  if (scenario === 'stable') assert.ok(result.bankCents > 1000000 && paidOrders > 0 && !result.payableCents && !result.overheadPayableCents);
  if (scenario === 'slump') assert.ok(result.bankCents < 113700 && paidOrders === 0 && result.overheadPayableCents > 0);
  return result;
}

function verifyFinancialFacets() {
  const cases = [
    'Belegter Vollausfall mindert', 'Gemeinsamer Dispo deckt',
    'Endgültiger Vollausfall und originale SimTAX-Korrektur',
    'Hauptbuch: Dispoabruf und unmittelbare Vollzahlung',
  ];
  const files = ['run-regressions.mjs', 'ledger-regressions.mjs', 'credit-regressions.mjs']
    .map(name => fileURLToPath(new URL(name, import.meta.url)));
  const check = spawnSync(process.execPath, ['--test', '--test-reporter=spec', '--test-name-pattern', cases.join('|'), ...files],
    { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr + check.stdout);
  for (const prefix of cases) assert.ok(check.stdout.split('\n').some(line => line.startsWith('✔ ' + prefix)), prefix);
  console.log(check.stdout.trim());
}

const selected = process.argv[2];
if (selected) assert.ok(scenarios.includes(selected), 'Unbekannter O4-Jahresfall.');
for (const scenario of selected ? [selected] : scenarios) console.log(JSON.stringify(await run(scenario)));
if (!selected) verifyFinancialFacets();
