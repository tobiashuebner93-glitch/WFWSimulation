import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = resolve(process.argv[2] ?? '');
const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.version, (await import('./version.mjs')).buildVersion);
const sha256 = value => createHash('sha256').update(value).digest('hex');
for (const [file, hash] of Object.entries(manifest.files)) {
  assert.equal(sha256(await readFile(join(root, manifest.webRoot, file))), hash, file);
}
assert.equal(sha256(await readFile(join(root, manifest.launcher.name))), manifest.launcher.sha256);
const identityPort = createServer();
await new Promise((ok, fail) => {
  identityPort.once('error', fail);
  identityPort.listen(8414, '127.0.0.1', () => identityPort.close(ok));
});
const server = spawn(process.execPath, [join(root, manifest.launcher.name)], { windowsHide: true, stdio: 'ignore' });
const port = await new Promise((ok, fail) => {
  const listener = createServer();
  listener.once('error', fail);
  listener.listen(0, '127.0.0.1', () => {
    const assigned = listener.address().port;
    listener.close(() => ok(assigned));
  });
});
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--remote-debugging-port=' + port, '--no-first-run',
  '--disable-extensions', '--disable-background-networking',
  '--user-data-dir=' + join(process.env.TEMP, 'wfw-m1-browser-' + process.pid), 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
const until = async (probe, label) => {
  for (let i = 0; i < 180; i++) {
    const value = await probe().catch(() => null);
    if (value) return value;
    await sleep(100);
  }
  throw new Error('Timed out: ' + label);
};
let ws;
try {
  const endpoint = 'http://127.0.0.1:' + port;
  const servedMain = await until(async () => {
    const response = await fetch('http://127.0.0.1:8414' + manifest.entry + 'main.mjs');
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  }, 'package server');
  assert.equal(sha256(servedMain), manifest.files['build-0.14/main.mjs'], 'served package identity');
  await until(() => fetch(endpoint + '/json/version').then(r => r.ok), 'Edge endpoint');
  const tabs = await (await fetch(endpoint + '/json/list')).json();
  ws = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => {
    ws.addEventListener('open', ok, { once: true });
    ws.addEventListener('error', fail, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    clearTimeout(item.timer);
    message.error ? item.fail(new Error(JSON.stringify(message.error))) : item.ok(message.result);
  });
  const cdp = (method, params = {}) => new Promise((ok, fail) => {
    const id = ++nextId;
    const timer = setTimeout(() => { pending.delete(id); fail(new Error('CDP timeout: ' + method)); }, 30000);
    pending.set(id, { ok, fail, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalPage = async (fn, ...args) => {
    const result = await cdp('Runtime.evaluate', {
      expression: '(' + fn + ')(...' + JSON.stringify(args) + ')', returnByValue: true, awaitPromise: true,
    });
    assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await Promise.all(['Page', 'Runtime'].map(name => cdp(name + '.enable')));
  await cdp('Page.navigate', { url: 'http://127.0.0.1:8414' + manifest.entry });
  await until(() => evalPage(() => document.querySelectorAll('#menuActions button').length === 4), 'main menu');
  const click = async (selector, label) => {
    const clicked = await evalPage((sel, wanted) => {
      const item = [...document.querySelectorAll(sel)].find(el =>
        el.textContent.trim() === wanted && !el.disabled && el.getClientRects().length);
      item?.click();
      return Boolean(item);
    }, selector, label);
    if (!clicked) console.log('AVAILABLE', await evalPage(sel => [...document.querySelectorAll(sel)]
      .map(el => ({ text: el.textContent.trim(), disabled: el.disabled, visible: Boolean(el.getClientRects().length) })), selector));
    assert.ok(clicked, label);
  };
  const clickContaining = async (selector, phrase) => {
    assert.ok(await evalPage((sel, wanted) => {
      const item = [...document.querySelectorAll(sel)].find(el =>
        el.textContent.includes(wanted) && !el.disabled && el.getClientRects().length);
      item?.click();
      return Boolean(item);
    }, selector, phrase), phrase);
  };
  const body = () => evalPage(() => document.querySelector('#viewBody')?.textContent);
  const slot = () => evalPage(async () => {
    const { createSaveSlots } = await import('./save-slots.mjs');
    const entry = (await createSaveSlots(localStorage).list())[0];
    const run = entry.projection;
    return { status: entry.status, day: run?.day, date: run?.date, material: run?.balances.material, bank: run?.balances.bank,
      payable: run?.balances.payable, pending: run?.learning.pending,
      production: run?.effects.filter(event => event.kind === 'production-cost' && event.orderId === 'O001'),
      consumption: run?.operations.inventory.moves.filter(move => move.id === 'L-O001-consume'),
      orders: run?.operations.orders.map(o => ({
        id: o.id, status: o.status, stockAllocationId: o.stockAllocationId,
      })), reservations: (run?.stockPurchasing.reservations ?? []).map(r => ({
        id: r.id, orderId: r.orderId, units: r.units,
      })), purchases: run?.stockPurchasing.purchases.map(p => ({
        id: p.id, arrivalDay: p.arrivalDay, receiptDay: p.receipt?.day,
        invoiceDay: p.invoiceEvidence?.invoiceDay, dueDay: p.invoiceEvidence?.dueDay,
      })), events: entry.events?.length };
  });
  await click('#menuActions button', 'Neues Spiel');
  await until(() => evalPage(() => document.querySelectorAll('.slot-row').length === 6), 'slots');
  await evalPage(() => { document.querySelector('#submenu input').value = 'M1 Browserprüfung'; });
  await click('[data-slot="1"] button', 'Platz wählen');
  await until(() => evalPage(() => !document.querySelector('#gameShell').hidden), 'game');
  const go = route => evalPage(value => { location.hash = '#' + value; }, route);
  await go('purchasing');
  await until(async () => (await body()).includes('9 kg Stahl lokal bestellen'), 'local offer');
  assert.match(await body(), /Mindestmenge.*Lieferzeit.*Gesamt/s);
  await click('#viewBody button', '9 kg Stahl lokal bestellen');
  await until(async () => (await body()).includes('4 kg Stahl online bestellen'), 'online offer');
  await click('#viewBody button', '4 kg Stahl online bestellen');
  await go('inventory');
  await until(async () => (await body()).includes('Wareneingang für VORRAT-1 erfassen'), 'local receipt');
  await click('#viewBody button', 'Wareneingang für VORRAT-1 erfassen');
  await click('#viewBody button', 'Modellrechnung für VORRAT-1 buchen');
  assert.match(await body(), /Modellrechnung M1-LR-1.*offen/s);
  assert.equal((await slot()).payable, -2099);
  await click('#viewBody button', 'Modellrechnung M1-LR-1 vollständig bezahlen');
  let before = await slot();
  assert.equal(before.bank, 1000000 - 2099);
  assert.equal(before.payable, 0);
  for (let day = 0; day < 6; day++) {
    await click('#viewBody button', 'Nächsten Tag starten');
    await until(async () => (await slot()).day === day + 1, 'day ' + (day + 1));
    if (day === 2) {
      await go('orders:O001');
      await until(async () => (await body()).includes('10 % Preisnachlass'), 'customer offer');
      await clickContaining('#viewBody button', '10 % Preisnachlass');
    }
  }
  assert.equal((await slot()).orders.find(o => o.id === 'O001')?.status, 'contract');
  await go('inventory');
  await click('#viewBody button', 'Wareneingang für VORRAT-2 erfassen');
  await click('#viewBody button', 'Modellrechnung für VORRAT-2 buchen');
  before = await slot();
  assert.deepEqual(before.purchases[1], {
    id: 'VORRAT-2', arrivalDay: 5, receiptDay: 6, invoiceDay: 6, dueDay: 19,
  });
  assert.equal(before.payable, -1630);
  assert.match(await body(), /fällig am 2027-01-20/);
  await go('purchasing');
  await until(async () => (await body()).includes('12 Einheiten für Auftrag O001 reservieren'), 'reserve action');
  const bankBeforeReserve = before.bank;
  const payableBeforeReserve = before.payable;
  await click('#viewBody button', '12 Einheiten für Auftrag O001 reservieren');
  before = await slot();
  assert.deepEqual(before.reservations.map(r => [r.orderId, r.units]), [['O001', 12]]);
  assert.equal(before.orders.find(o => o.id === 'O001').stockAllocationId, 'STOCK-O001');
  assert.equal(before.bank, bankBeforeReserve);
  assert.equal(before.payable, payableBeforeReserve);
  assert.match(await body(), /12 Einheiten für Auftrag O001 reserviert/);
  assert.equal(await evalPage(() => [...document.querySelectorAll('#viewBody button')]
    .filter(el => /für Auftrag O001 reservieren/.test(el.textContent)).length), 0);
  await go('inventory');
  await click('#viewBody button', 'Modellrechnung M1-LR-2 vollständig bezahlen');
  before = await slot();
  assert.equal(before.bank, 1000000 - 2099 - 1630);
  assert.equal(before.payable, 0);
  assert.equal(before.material, 3134);
  assert.deepEqual(before.production, []);
  assert.deepEqual(before.consumption, []);
  for (let steps = 0; before.orders[0].status !== 'manufactured' && steps < 80; steps++) {
    if (before.pending) {
      await go('learning');
      await until(async () => (await body()).includes('Offenes Lernereignis'), 'learning event');
      await click('#viewBody button', before.pending.options[0]);
    } else {
      await go('orders:O001');
      await click('#viewBody button', 'Nächsten Tag starten');
    }
    const previousCount = before.events;
    await until(async () => (await slot()).events === previousCount + 1, 'saved decision');
    before = await slot();
  }
  assert.equal(before.orders[0].status, 'manufactured');
  assert.equal(before.material, 241);
  assert.equal(before.consumption.length, 1);
  assert.equal(before.consumption[0].quantity, -12);
  assert.equal(before.production.length, 1);
  assert.equal(before.production[0].materialAmount, 2893);
  assert.equal(before.production[0].movementId, before.consumption[0].id);
  assert.equal(before.production[0].stockAllocationId, 'STOCK-O001');
  assert.equal(before.payable, 0);
  assert.match(await body(), /Fertigung abgeschlossen/);
  await click('#leaveButton', 'Zum Hauptmenü');
  await until(() => evalPage(() => !document.querySelector('#menuShell').hidden), 'menu again');
  await click('#menuActions button', 'Fortsetzen');
  await until(() => evalPage(() => !document.querySelector('#gameShell').hidden), 'continued game');
  assert.deepEqual(await slot(), before);
  assert.equal(await evalPage(() => document.querySelector('#companyHeading').textContent), 'M1 Browserprüfung');
  assert.equal(await evalPage(() => document.querySelector('#workday').textContent), 'Betriebsdatum · ' + before.date);
  await go('orders:O001');
  assert.match(await body(), /Fertigung abgeschlossen/);
  await go('inventory');
  assert.match(await body(), /Modellrechnung M1-LR-1.*bezahlt.*Modellrechnung M1-LR-2.*bezahlt/s);
  assert.equal(await evalPage(() => [...document.querySelectorAll('#viewBody button')]
    .filter(el => /Modellrechnung.*vollständig bezahlen/.test(el.textContent)).length), 0);
  await go('purchasing');
  assert.match(await body(), /12 Einheiten für Auftrag O001 reserviert/);
  assert.deepEqual(errors, []);
  console.log('PASS M1 browser: two offers, separate orders/receipts/invoices/payments, later-order reservation, single material consumption, late receipt, save/continue', { date: before.date, material: before.material, production: before.production, events: before.events });
} finally {
  ws?.close();
  edge.kill();
  server.kill();
}
