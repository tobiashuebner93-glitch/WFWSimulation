import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Set WFW_EDGE_EXE to the installed, versioned Edge executable if the stable path redirects.
// WFW_QA_USE_RUNNING_SERVER=1 reuses a launcher already running on the package's origin.
const scriptDir = dirname(fileURLToPath(import.meta.url));
const [packageDir, fixtureSource = join(scriptDir, '../game/annual-workload.json')] = process.argv.slice(2);
assert.ok(packageDir, 'Usage: node browser-regressions.mjs <package dir> [V13 annual-workload.json]');
const root = resolve(packageDir);
const work = await mkdtemp(join(tmpdir(), 'wfw-014-edge-'));
const profile = join(work, 'profile');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
const { buildSha256, ...unsignedManifest } = manifest;
assert.equal(sha256(JSON.stringify(unsignedManifest)), buildSha256);
assert.equal(manifest.version, (await import('./version.mjs')).buildVersion);
assert.equal(sha256(await readFile(join(root, manifest.launcher.name))), manifest.launcher.sha256);
for (const [file, hash] of Object.entries(manifest.files)) {
  assert.equal(sha256(await readFile(join(root, manifest.webRoot, file))), hash, file);
}
const url = 'http://127.0.0.1:8414' + manifest.entry;
const launcher = process.env.WFW_QA_USE_RUNNING_SERVER === '1' ? null :
  spawn(process.execPath, [join(root, manifest.launcher.name)], { windowsHide: true, stdio: 'inherit' });
let browser;
async function until(read, reason) {
  for (let attempt = 0; attempt < 160; attempt++) {
    const result = await read();
    if (result) return result;
    await delay(50);
  }
  throw new Error('Timed out: ' + reason);
}

async function unusedPort() {
  const listener = createServer();
  await new Promise((ok, fail) => {
    listener.once('error', fail);
    listener.listen(0, '127.0.0.1', ok);
  });
  const { port } = listener.address();
  await new Promise((ok, fail) => listener.close(error => error ? fail(error) : ok()));
  return port;
}

async function startEdge(attempt = 1) {
  const port = await unusedPort();
  const edgeExe = process.env.WFW_EDGE_EXE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const proc = spawn(edgeExe, [
    '--headless=new', '--remote-debugging-port=' + port, '--edge-skip-compat-layer-relaunch',
    '--no-first-run', '--disable-extensions',
    '--disable-background-networking', '--window-size=1440,900',
    '--user-data-dir=' + profile, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'] });
  let closed = false;
  const exit = new Promise((ok, fail) => {
    proc.once('exit', code => { closed = true; ok(code); });
    proc.once('error', fail);
  });
  exit.catch(() => {});
  let endpoint;
  try {
    endpoint = await until(async () => {
      if (closed) throw new Error('Edge exited before its debugging endpoint became available: ' + proc.exitCode);
      try {
        const candidate = 'http://127.0.0.1:' + port;
        return (await fetch(candidate + '/json/version')).ok && candidate;
      } catch { return false; }
    }, 'Edge process startup');
  } catch (error) {
    if (!closed) proc.kill();
    if (proc.exitCode !== 0 || attempt >= 4) throw error;
    await delay(1200);
    return startEdge(attempt + 1);
  }
  const { Browser: release } = await (await fetch(endpoint + '/json/version')).json();
  const tabs = await (await fetch(endpoint + '/json/list')).json();
  const ws = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => {
    ws.addEventListener('open', ok, { once: true });
    ws.addEventListener('error', fail, { once: true });
  });
  const pending = new Map();
  const errors = [];
  const responses = new Map();
  let nextId = 0;
  ws.addEventListener('message', ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(data);
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails);
    if (method === 'Network.responseReceived') responses.set(params.response.url, params.response.status);
    if (!pending.has(id)) return;
    const { ok, fail, timer } = pending.get(id);
    pending.delete(id);
    clearTimeout(timer);
    if (error) fail(new Error(JSON.stringify(error)));
    else ok(result);
  });
  const cdp = (method, params = {}) => new Promise((ok, fail) => {
    const id = ++nextId;
    const timer = setTimeout(() => { pending.delete(id); fail(new Error('CDP timeout: ' + method)); }, 20000);
    pending.set(id, { ok, fail, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (fn, ...args) => {
    const result = await cdp('Runtime.evaluate', {
      expression: '(' + fn + ')(...' + JSON.stringify(args) + ')', returnByValue: true, awaitPromise: true,
    });
    assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await Promise.all(['Page', 'Runtime', 'Network', 'DOM'].map(domain => cdp(domain + '.enable')));
  const key = async (name, code) => {
    for (const type of [name === 'Enter' ? 'keyDown' : 'rawKeyDown', 'keyUp']) {
      await cdp('Input.dispatchKeyEvent', {
        type, key: name, code: name, windowsVirtualKeyCode: code,
        ...(name === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}),
      });
    }
  };
  return {
    proc, cdp, evaluate, key, errors, responses,
    async open() {
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
        window.slotReads = 0;
        const oldKey = 'gruenderkurs:large-text';
        const readItem = Storage.prototype.getItem;
        const setItem = Storage.prototype.setItem;
        window.seedOldFont = value => setItem.call(localStorage, oldKey, value);
        window.oldFont = () => readItem.call(localStorage, oldKey);
        for (const method of ['getItem', 'setItem', 'removeItem']) {
          const original = Storage.prototype[method];
          Storage.prototype[method] = function(key, ...args) {
            if (key === oldKey) sessionStorage.oldFontAccess = method;
            return original.call(this, key, ...args);
          };
        }
        const checkedRead = Storage.prototype.getItem;
        Storage.prototype.getItem = function(key) {
          if (key.startsWith('gruenderkurs.local-save-slot.')) {
            window.slotReads++;
            if (window.failSlotRead || window.failSlotKey === key) throw new Error('Test: Speicher nicht lesbar');
          }
          if (key === 'gruenderkurs:large-text:v2' && sessionStorage.failFontRead) {
            window.fontReadFailed = true;
            throw new Error('Test: Schriftpräferenz nicht lesbar');
          }
          return checkedRead.call(this, key);
        };
      ` });
      await cdp('Page.navigate', { url });
      await until(() => evaluate(() => document.querySelectorAll('#menuActions button').length === 4), 'main menu');
      assert.equal(await evaluate(() => location.origin), new URL(url).origin);
      assert.equal(await evaluate(() => window.slotReads), 0, 'No slot reads at startup');
      console.log('Edge ' + release + ' · PID ' + proc.pid + ' · profile ' + profile);
    },
    async close() {
      await cdp('Browser.close');
      const code = await Promise.race([exit, delay(8000, 'timeout', { ref: false })]);
      assert.equal(code, 0, 'graceful exit of PID ' + proc.pid);
      await until(async () => {
        try { await fetch(endpoint + '/json/version'); return false; }
        catch { return true; }
      }, 'closed Edge debugging endpoint');
      // Edge's utility processes can briefly hold the profile after the browser process exits.
      await delay(1200);
    },
  };
}

const read = (...args) => browser.evaluate(...args);
const wait = (fn, ...args) => until(() => read(fn, ...args), fn.toString());
const button = async (label, selector = 'button') => {
  assert.ok(await read((text, sel) => {
    const el = [...document.querySelectorAll(sel)].find(item =>
      item.textContent.trim() === text && item.getClientRects().length && !item.disabled);
    el?.click();
    return Boolean(el);
  }, label, selector), 'button ' + label + ' in ' + selector);
};
const reloadMenu = async () => {
  await read(() => { window.beforeReload = true; });
  await browser.cdp('Page.reload');
  await wait(() => !window.beforeReload && document.querySelectorAll('#menuActions button').length === 4);
  assert.equal(await read(() => window.slotReads), 0);
};
const fontState = () => read(() => [
  document.documentElement.dataset.largeText,
  document.querySelector('#submenu input[type=checkbox]').checked,
  localStorage.getItem('gruenderkurs:large-text:v2'),
  window.oldFont(),
  sessionStorage.oldFontAccess ?? null,
]);
const text = selector => read(sel => document.querySelector(sel)?.textContent, selector);
const rawSlots = () => read(async () => {
  const { slotStorageKey, slotIds } = await import('./save-slots.mjs');
  return slotIds.map(id => localStorage.getItem(slotStorageKey(id)));
});
const seedIncompatible = () => read(async () => {
  const { createSaveSlots, slotStorageKey } = await import('./save-slots.mjs');
  const { garageStart } = await import('../game/run.mjs');
  const { fingerprintV4Json } = await import('../accounting/v4-run-save.js');
  const slots = createSaveSlots(localStorage);
  const { revision } = await slots.save(6, [garageStart], 'Versionstest', null);
  const { fingerprint, ...slot } = JSON.parse(revision);
  const { integrityFingerprint, ...run } = JSON.parse(slot.run);
  run.rulesVersion = 'Fremde Version';
  slot.run = JSON.stringify({ ...run, integrityFingerprint: await fingerprintV4Json(run) });
  localStorage.setItem(slotStorageKey(6), JSON.stringify({ ...slot, fingerprint: await fingerprintV4Json(slot) }));
  const backup = { format: 'gruenderkurs.backup.v2', company: slot.company, run: slot.run };
  return JSON.stringify({ ...backup, fingerprint: await fingerprintV4Json(backup) });
});
const auditSlot = id => read(async slotId => {
  const { createSaveSlots } = await import('./save-slots.mjs');
  const { status, company, date, period, sequence, projection, events } =
    (await createSaveSlots(localStorage).list())[slotId - 1];
  return { status, company, date, period, sequence, events: events?.length,
    bank: projection?.balances.bank,
    orders: projection?.operations.orders.map(order => [order.id, order.status]),
    bookings: projection?.finance.evidence.map(entry => entry.id) };
}, id);
const goHome = async (selector, label) => {
  await wait((text, sel) => {
    if (!document.querySelector('#menuShell').hidden && !document.querySelector('#menuActions').hidden) return true;
    const control = [...document.querySelectorAll(sel)].find(item =>
      item.textContent.trim() === text && item.getClientRects().length && !item.disabled);
    control?.click();
    return false;
  }, label ?? 'Zum Hauptmenü', selector ?? '#leaveButton');
};
const openGame = company => wait(name => !document.querySelector('#gameShell').hidden &&
  document.querySelector('#companyHeading').textContent === name, company);
const list = async mode => {
  await button(mode, '#menuActions button');
  await wait(() => document.querySelectorAll('.slot-row').length === 6);
  assert.deepEqual(await read(() => [...document.querySelectorAll('.slot-row')].map(row => row.dataset.slot)),
    ['1', '2', '3', '4', '5', '6']);
};
const selectSlot = (id, label) => button(label, '[data-slot="' + id + '"] button');
const setName = name => read(value => { document.querySelector('#submenu input').value = value; }, name);
const createCompany = async (id, name) => {
  await list('Neues Spiel');
  await setName(name);
  await selectSlot(id, 'Platz wählen');
  await openGame(name);
};
async function upload(file) {
  const { root: documentNode } = await browser.cdp('DOM.getDocument');
  const { nodeId } = await browser.cdp('DOM.querySelector', { nodeId: documentNode.nodeId, selector: 'input[type=file]' });
  assert.ok(nodeId, 'settings backup file input');
  await browser.cdp('DOM.setFileInputFiles', { files: [file], nodeId });
}
async function workshopSnapshot() {
  const date = await text('#workday');
  const bank = await read(() => [...document.querySelectorAll('#viewBody p')].find(row => row.textContent.startsWith('Bank ')).textContent);
  await read(() => { document.querySelector('#workshopNav a[href="#orders"]').click(); });
  await wait(() => document.querySelector('#viewTitle').textContent === 'Aufträge');
  const orders = await text('#viewBody');
  await read(() => { document.querySelector('#workshopNav a[href="#dashboard"]').click(); });
  await wait(() => document.querySelector('#viewTitle').textContent === 'Übersicht');
  return { date, bank, orders };
}
const confirm = () => wait(() => document.querySelector('#slotConfirmation').open);
const confirmAction = label => button(label, '#slotConfirmation button');
const changeSelect = (selector, value) => read((sel, selected) => {
  const field = document.querySelector(sel);
  field.value = selected;
  field.dispatchEvent(new Event('change', { bubbles: true }));
}, selector, value);

async function feedbackRoutes() {
  const navigate = async (target, title, source = '#workshopNav') => {
    assert.ok(await read((route, from) => {
      const link = document.querySelector(from + ' a[href="#' + route + '"]');
      link?.click();
      return Boolean(link);
    }, target, source));
    await wait((route, name) => location.hash === '#' + route && document.querySelector('#viewTitle').textContent === name,
      target, title);
  };
  assert.equal(await read(() => document.querySelector('#workshopNav a[href="#storage"]') !== null), false);
  await navigate('location', 'Standorte');
  const map = '[aria-label="Schematische Lage in München und Umland"]';
  const pointNames = () => read(sel => [...document.querySelectorAll(sel + ' button')].map(point =>
    point.getAttribute('aria-label')), map);
  const all = await pointNames();
  await changeSelect('#viewBody select', 'rent');
  const rents = await pointNames();
  assert.ok(rents.length > 0 && rents.length < all.length);
  assert.match(await text('#viewBody'), /Monatsmiete.*Nachfragefaktor.*Lager und Logistik/s);
  await changeSelect('#viewBody select', 'purchase');
  const purchases = await pointNames();
  assert.ok(purchases.length > 0 && purchases.length < all.length);
  assert.match(await text('#viewBody'), /Kaufpreis|Werkstattkauf/);
  assert.ok(await read(sel => {
    const point = document.querySelector(sel + ' button:last-child');
    const selected = point?.getAttribute('aria-label');
    point?.click();
    return selected && [...document.querySelectorAll('#viewBody section p')].some(item => item.textContent.startsWith(selected));
  }, map));

  const siteOptions = () => read(() => [...document.querySelector('#siteChoice').options].map(option => ({
    id: option.value, area: Number(option.dataset.area), price: Number(option.dataset.price),
  })));
  const assertSiteSort = async (field, base) => {
    assert.ok(new Set(base.map(site => site[field])).size > 1, 'fixture contains different ' + field + ' values');
    for (const [direction, sign] of [['asc', 1], ['desc', -1]]) {
      await changeSelect('#siteSort', field + '-' + direction);
      assert.deepEqual(await siteOptions(), [...base].sort((a, b) => sign * (a[field] - b[field])));
    }
  };
  await assertSiteSort('price', await siteOptions());
  await changeSelect('#siteSort', 'default');
  await changeSelect('#viewBody select', 'rent');
  await assertSiteSort('price', await siteOptions());
  await changeSelect('#siteSort', 'default');
  await changeSelect('#viewBody select', 'all');
  const available = await siteOptions();
  await assertSiteSort('area', available);
  await changeSelect('#siteSort', 'default');
  const enterLimit = (selector, value) => read((sel, limit) => {
    const field = document.querySelector(sel);
    field.value = limit;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }, selector, value);
  const minArea = Math.max(...available.map(site => site.area));
  const largeSites = available.filter(site => site.area === minArea);
  await enterLimit('#siteMinArea', minArea);
  assert.deepEqual(await siteOptions(), largeSites);
  const maxPrice = Math.min(...largeSites.map(site => site.price));
  await enterLimit('#siteMaxPrice', maxPrice);
  assert.deepEqual(await siteOptions(), largeSites.filter(site => site.price === maxPrice));
  await enterLimit('#siteMinArea', '');
  assert.deepEqual(await siteOptions(), available.filter(site => site.price <= maxPrice));
  await enterLimit('#siteMaxPrice', 0);
  assert.deepEqual(await siteOptions(), []);
  assert.deepEqual(await pointNames(), []);
  assert.equal(await read(() => document.querySelector('#siteChoice').disabled), true);
  assert.match(await text('#viewBody [role=status]'), /Keine passenden Standorte/);
  await button('Filter zurücksetzen', '#viewBody button');
  assert.deepEqual(await siteOptions(), available);
  assert.deepEqual(await pointNames(), all);

  await navigate('personnel', 'Personal');
  assert.match(await text('#viewBody'), /Betriebliche Ausbildung.*Ausbildung gesperrt/s);
  await navigate('finance', 'Finanzen');
  assert.match(await text('#viewBody'), /Privates Guthaben vor Lebenshaltung/);
  assert.deepEqual(await read(() => {
    const range = document.querySelector('#viewBody input[type=range]');
    const output = range.closest('article').querySelector('output');
    const submit = [...range.closest('article').querySelectorAll('button')].find(item => item.textContent === 'Privat entnehmen');
    range.value = '0';
    range.dispatchEvent(new Event('input'));
    const zero = submit.disabled;
    range.value = String(Number(range.max) / 2);
    range.dispatchEvent(new Event('input'));
    return [zero, submit.disabled, output.textContent === range.getAttribute('aria-valuetext')];
  }), [true, false, true]);
  await navigate('finance:investition', 'Finanzen', '#viewBody');
  const cases = await read(() => [...document.querySelectorAll('#viewBody select option')].map(item => item.textContent));
  assert.ok(cases.length > 1 && cases.includes('Werkstatt Garching'));
  await changeSelect('#viewBody select', '1');
  assert.match(await text('#viewBody [role=status]'), /Monatsrate.*Zinsen.*Gesamtzahlungen/);
  await navigate('market', 'Unternehmensumfeld');
  assert.deepEqual(await read(() => [...document.querySelectorAll('#viewBody table')].map(table => [
    [...table.querySelectorAll('thead th')].map(cell => cell.textContent),
    table.querySelectorAll('tbody tr').length,
    table.querySelector('tbody tr:last-child td:last-child')?.textContent,
  ])), [[['Zeitraum', '2024', '2025', '2026'], 12, '—'], [['Zeitraum', '2024', '2025', '2026'], 4, '—']]);
  assert.equal(await read(() => document.querySelectorAll('#viewBody a[href^="https://www.destatis.de/"]').length), 2);
  assert.equal(await read(() => document.querySelectorAll('#viewBody input, #viewBody select, #viewBody textarea').length), 0);
  await navigate('learning', 'Lernen und Prüfung');
  assert.equal(await read(() => document.querySelector('#workshopNav a[href="#examination"]') !== null), false);
  await navigate('examination', 'Lernen und Prüfung', '#viewBody');
  await wait(() => document.querySelector('#workshopNav [aria-current=page]')?.hash === '#learning');
  await navigate('dashboard', 'Übersicht');
}

try {
  await until(async () => {
    if (launcher && launcher.exitCode !== null) throw new Error('Package launcher failed');
    try { return (await fetch(url)).ok; } catch { return false; }
  }, 'manifested package launcher');
  const index = await (await fetch(url)).arrayBuffer();
  assert.equal(sha256(Buffer.from(index)), manifest.files['build-0.14/index.html']);
  for (const path of ['build-0.14/main.mjs', 'game/ui.mjs']) {
    const response = await fetch(new URL('/' + path, url));
    assert.ok(response.ok, 'served ' + path);
    assert.equal(sha256(Buffer.from(await response.arrayBuffer())), manifest.files[path], 'served bytes of ' + path);
  }
  const history = JSON.parse(await readFile(fixtureSource, 'utf8'));
  browser = await startEdge();
  await browser.open();
  assert.equal(await read(() => document.title), 'Gründerkurs – Die Wirtschaftssimulation · ' + manifest.version);
  assert.equal(await text('#buildLabel'), 'Build ' + manifest.version);
  assert.match(await text('#releaseNotice'), /Interner Testbuild.*nicht zur Veröffentlichung freigegeben/);
  assert.deepEqual(await read(() => [...document.querySelectorAll('#menuActions button')].map(item => item.textContent)),
    ['Fortsetzen', 'Neues Spiel', 'Spielstand laden', 'Einstellungen']);
  await button('Einstellungen', '#menuActions button');
  assert.deepEqual(await fontState(), ['no', false, null, null, null]);
  assert.match(await text('#submenu label'), /Größere Schrift im Browser speichern.*Abwahl.*lokalen Browserdaten/);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  for (const value of ['0', '1']) {
    await read(old => window.seedOldFont(old), value);
    await reloadMenu();
    await button('Einstellungen', '#menuActions button');
    assert.deepEqual(await fontState(), ['no', false, null, value, null]);
    await goHome('#submenu button', 'Zurück zum Hauptmenü');
  }
  assert.equal(await read(() => window.slotReads), 0);
  await read(() => { window.failSlotRead = true; });
  await button('Fortsetzen', '#menuActions button');
  await wait(() => document.querySelector('#menuStatus').textContent.includes('Speicher nicht lesbar'));
  await read(() => { window.failSlotRead = false; });
  await button('Fortsetzen', '#menuActions button');
  await wait(() => document.querySelector('#menuStatus').textContent.includes('Noch kein Spielstand'));
  assert.ok(await read(() => document.querySelector('#gameShell').hidden));
  await read(async () => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    localStorage.setItem(slotStorageKey(2), 'invalid');
  });
  await button('Fortsetzen', '#menuActions button');
  await wait(() => document.querySelector('#menuStatus').textContent.includes('Beschädigte Plätze: 2'));
  assert.ok(await read(() => document.querySelector('#gameShell').hidden));
  await read(async () => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    localStorage.removeItem(slotStorageKey(2));
    window.slotReads = 0;
  });
  console.log('PASS deferred slot reads, retry after read error, empty and damaged-only slots');
  const incompatibleBackup = await seedIncompatible();
  const protectedSlots = await rawSlots();
  await button('Fortsetzen', '#menuActions button');
  await wait(() => document.querySelector('#menuStatus').textContent.includes('Inkompatible Plätze: 6'));
  for (const mode of ['Spielstand laden', 'Neues Spiel']) {
    await list(mode);
    assert.match(await text('[data-slot="6"]'), /nicht kompatibel.*geschützt/);
    assert.equal(await read(() => document.querySelector('[data-slot="6"] button')), null);
    await goHome('#submenu button', 'Zurück zum Hauptmenü');
  }
  const incompatibleFile = join(work, 'incompatible.json');
  await writeFile(incompatibleFile, incompatibleBackup);
  await button('Einstellungen', '#menuActions button');
  await upload(incompatibleFile);
  await wait(() => document.querySelector('#menuStatus').textContent.includes('nicht kompatibel'));
  const compatibleFile = join(work, 'compatible.json');
  await writeFile(compatibleFile, await read(async () => {
    const { exportRun, garageStart } = await import('../game/run.mjs');
    return exportRun([garageStart]);
  }));
  await upload(compatibleFile);
  await wait(() => document.querySelector('#submenu h2')?.textContent === 'Sicherung übernehmen');
  assert.equal(await read(() => document.querySelector('[data-slot="6"] button')), null);
  assert.deepEqual(await rawSlots(), protectedSlots);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  await read(async () => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    localStorage.removeItem(slotStorageKey(6));
    window.slotReads = 0;
  });
  console.log('PASS incompatible slot protected, incompatible backup rejected, storage unchanged');
  const icon = await read(() => document.querySelector('link[rel="icon"]').href);
  assert.equal(icon, url + 'icon.svg');
  await until(() => browser.responses.get(icon) === 200, 'browser loaded tab icon');
  const iconResponse = await fetch(icon);
  assert.match(iconResponse.headers.get('content-type'), /image\/svg\+xml/);
  assert.equal(sha256(Buffer.from(await iconResponse.arrayBuffer())), manifest.files['build-0.14/icon.svg']);
  await browser.key('Tab', 9);
  assert.equal(await read(() => document.activeElement.textContent), 'Fortsetzen');
  await browser.key('Tab', 9);
  assert.deepEqual(await read(() => [document.activeElement.textContent, document.activeElement.matches(':focus-visible'),
    getComputedStyle(document.activeElement).outlineWidth]), ['Neues Spiel', true, '3px']);
  await browser.key('Enter', 13);
  await wait(() => document.activeElement.textContent === 'Neues Spiel' && document.activeElement.tagName === 'H2');
  assert.equal(await read(() => window.slotReads), 6);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  await button('Einstellungen', '#menuActions button');
  await read(() => document.querySelector('#submenu input[type=checkbox]').click());
  await wait(() => document.documentElement.dataset.largeText === 'yes');
  assert.deepEqual(await fontState(), ['yes', true, '1', '1', null]);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  for (const [width, height] of [[320, 740], [390, 844], [768, 1024]]) {
    await browser.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    assert.ok(await read(() => {
      const heading = document.querySelector('#menuHeading');
      const range = document.createRange();
      range.selectNodeContents(heading);
      const rect = range.getBoundingClientRect();
      const parent = heading.parentElement.getBoundingClientRect();
      return range.getClientRects().length === 1 && rect.left >= parent.left && rect.right <= parent.right;
    }), 'Gründerkurs fits on one line at largest text size and ' + width + ' px viewport');
    await list('Spielstand laden');
    const [viewport, clientWidth, scrollWidth] = await read(() =>
      [innerWidth, document.documentElement.clientWidth, document.documentElement.scrollWidth]);
    assert.equal(viewport, width);
    assert.equal(scrollWidth, clientWidth);
    await goHome('#submenu button', 'Zurück zum Hauptmenü');
  }
  await browser.cdp('Emulation.clearDeviceMetricsOverride');
  console.log('PASS largest text, one-line title and six slots without overflow at 320×740, 390×844 and 768×1024');
  await createCompany(1, 'Prüfbetrieb A');
  await feedbackRoutes();
  console.log('PASS location map, price and area sorting, filters and empty results, garage eligibility, private balance and slider, financing planner, readonly history, combined learning and exam');
  await button('Nächsten Tag starten', '#viewBody button');
  await wait(() => document.querySelector('#workshopStatus').textContent === 'Vorgang gespeichert.');
  const aBeforeLeave = await auditSlot(1);
  const visibleA = await workshopSnapshot();
  assert.ok(aBeforeLeave.date > '2027-01-01');
  const beforeFailedWrite = (await rawSlots())[0];
  await read(() => {
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('gruenderkurs.local-save-slot.')) throw new DOMException('QA quota', 'QuotaExceededError');
      return put.call(this, key, value);
    };
    window.restoreStorage = () => { Storage.prototype.setItem = put; };
  });
  await button('Nächsten Tag starten', '#viewBody button');
  await wait(() => /Vorgang nicht übernommen.*QA quota/.test(document.querySelector('#workshopStatus').textContent));
  assert.equal((await rawSlots())[0], beforeFailedWrite);
  assert.deepEqual(await workshopSnapshot(), visibleA);
  await button('Zum Hauptmenü', '#leaveButton');
  await wait(() => /konnte nicht gespeichert werden.*QA quota/.test(document.querySelector('#workshopStatus').textContent));
  assert.ok(await read(() => !document.querySelector('#gameShell').hidden));
  assert.equal((await rawSlots())[0], beforeFailedWrite);
  await read(() => window.restoreStorage());
  await goHome();
  const savedA = (await rawSlots())[0];
  assert.notEqual(savedA, beforeFailedWrite);
  const aBefore = await auditSlot(1);
  assert.deepEqual(aBefore, { ...aBeforeLeave, sequence: aBeforeLeave.sequence + 1 });
  console.log('PASS six slots, keyboard focus/back, build labels/icon, save failure preserves active and stored state');

  const validBackup = join(work, 'valid-v13.json');
  const invalidBackup = join(work, 'invalid-v13.json');
  let days = 0;
  const cut = history.findIndex(event => event.domain === 'clock' && ++days === 61);
  assert.ok(cut > 0);
  const events = history.slice(0, cut);
  const referenceRun = process.env.WFW_V13_REFERENCE_RUN;
  const reference = referenceRun ? await import(pathToFileURL(resolve(referenceRun)).href) : null;
  const backup = reference ? await reference.exportRun(events) : await read(async rows => {
    const { exportRun } = await import('../game/run.mjs');
    return exportRun(rows);
  }, events);
  await writeFile(validBackup, backup);
  await writeFile(invalidBackup, backup.replace(/"garage"/, '"garage-fixture"'));
  assert.notEqual(await readFile(invalidBackup, 'utf8'), backup, 'fixture actually changed');
  await button('Einstellungen', '#menuActions button');
  await upload(invalidBackup);
  await wait(() => document.querySelector('#menuStatus').textContent.trim());
  assert.equal(await text('#submenu h2'), 'Einstellungen');
  assert.equal((await rawSlots())[1], null);
  const prepareImport = async () => {
    await upload(validBackup);
    await wait(() => document.querySelector('#submenu h2')?.textContent === 'Sicherung übernehmen');
    await setName('Prüfbetrieb B');
  };
  const beforeImport = await rawSlots();
  await prepareImport();
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  assert.equal(await text('#menuStatus'), 'Übernahme abgebrochen. Deine Spielstände bleiben unverändert.');
  assert.deepEqual(await rawSlots(), beforeImport);
  await button('Einstellungen', '#menuActions button');
  await prepareImport();
  await selectSlot(2, 'Platz wählen');
  await wait(() => document.querySelector('#slotConfirmation').open);
  assert.match(await text('#confirmText'), /valid-v13.json.*Ziel: Platz 2.*Prüfbetrieb B.*Sicherungsdatei bleibt erhalten/);
  await confirmAction('Abbrechen');
  await wait(() => document.querySelector('#menuStatus').textContent.includes('abgebrochen'));
  assert.equal((await rawSlots())[1], null);
  await selectSlot(2, 'Platz wählen');
  await confirmAction('Übernehmen');
  await wait(() => document.querySelector('#submenu button')?.textContent === 'Übernommenen Betrieb öffnen');
  const imported = await rawSlots();
  assert.ok(imported[1]);
  assert.ok(await read(() => {
    const logo = document.querySelector('#homeButton[aria-label="Zum Hauptmenü"]');
    if (!logo?.getClientRects().length || logo.disabled) return false;
    logo.click();
    return true;
  }));
  await wait(() => !document.querySelector('#menuShell').hidden && !document.querySelector('#menuActions').hidden);
  assert.doesNotMatch(await text('#menuStatus'), /abgebrochen|unverändert/);
  assert.deepEqual(await rawSlots(), imported);
  console.log('PASS return before and after import, correct status and unchanged slots');

  await button('Einstellungen', '#menuActions button');
  await prepareImport();
  await selectSlot(2, 'Überschreiben');
  await confirmAction('Überschreiben');
  await wait(() => document.querySelector('#submenu button')?.textContent === 'Übernommenen Betrieb öffnen');
  const current = await rawSlots();
  assert.notEqual(current[1], imported[1]);
  const openImported = async (target, failedSlot, expectedError) => {
    await read(async (revision, failId) => {
      const { slotStorageKey } = await import('./save-slots.mjs');
      const key = slotStorageKey(2);
      if (revision === null) localStorage.removeItem(key);
      else localStorage.setItem(key, revision);
      window.failSlotKey = failId ? slotStorageKey(failId) : null;
      window.slotReads = 0;
    }, target, failedSlot);
    await button('Übernommenen Betrieb öffnen', '#submenu button');
    assert.equal(await read(() => window.slotReads), 1);
    await read(() => { window.failSlotKey = null; });
    if (expectedError) {
      assert.match(await text('#menuStatus'), expectedError);
      assert.ok(await read(() => document.querySelector('#gameShell').hidden));
    }
    assert.deepEqual(await rawSlots(), current.map((raw, index) => index === 1 ? target : raw));
  };
  await openImported(current[1], 2, /nicht gelesen/);
  await openImported(null, null, /geändert/);
  await openImported(imported[1], null, /geändert/);
  await openImported(imported[1], null, /geändert/);
  await openImported(current[1], 1);
  console.log('PASS one target read per attempt, read error, deletion, changed revision, retry and unrelated read error');
  await openGame('Prüfbetrieb B');
  const bBefore = await auditSlot(2);
  if (reference) {
    const { projection } = await reference.importRun(backup);
    assert.equal(bBefore.bank, projection.balances.bank);
    assert.equal(bBefore.date, projection.date);
    assert.deepEqual(bBefore.orders, projection.operations.orders.map(order => [order.id, order.status]));
    assert.deepEqual(bBefore.bookings, projection.finance.evidence.map(entry => entry.id));
    console.log('PASS previous package V13 export replay in current build');
  }
  const visibleB = await workshopSnapshot();
  assert.ok(bBefore.bookings.length > aBefore.bookings.length && bBefore.orders.length > 0);
  assert.ok(bBefore.period > aBefore.period && bBefore.sequence > aBefore.sequence);
  assert.notEqual(bBefore.bank, aBefore.bank);
  assert.notDeepEqual(visibleB, visibleA);
  const goodSlots = await rawSlots();
  assert.ok(goodSlots.slice(2).every(value => value === null));
  assert.equal(goodSlots[0], savedA);
  assert.deepEqual(browser.errors, []);
  const firstPid = browser.proc.pid;
  await browser.close();
  browser = await startEdge();
  assert.notEqual(browser.proc.pid, firstPid);
  await browser.open();
  await button('Einstellungen', '#menuActions button');
  assert.deepEqual(await fontState(), ['yes', true, '1', '1', null]);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  assert.doesNotMatch(await text('#resumeHint'), /Prüfbetrieb|Platz [1-6]/);
  await button('Fortsetzen', '#menuActions button');
  await openGame('Prüfbetrieb B');
  assert.deepEqual(await workshopSnapshot(), visibleB);
  assert.deepEqual(await auditSlot(2), bBefore);
  assert.equal(new Set(bBefore.bookings).size, bBefore.bookings.length);
  assert.deepEqual(await rawSlots(), goodSlots);
  console.log('PASS full Edge process restart, same profile and origin, newest save with identical UI and replay', JSON.stringify({
    A: { ...aBefore, bookings: aBefore.bookings.length },
    B: { ...bBefore, bookings: bBefore.bookings.length },
  }));
  await goHome();

  await read(async () => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    const key = slotStorageKey(2);
    const saved = JSON.parse(localStorage.getItem(key));
    saved.run = saved.run.slice(0, -8);
    localStorage.setItem(key, JSON.stringify(saved));
  });
  await seedIncompatible();
  const beforeWarning = await rawSlots();
  await button('Fortsetzen', '#menuActions button');
  await confirm();
  assert.match(await text('#confirmText'), /Beschädigte Plätze: 2.*Inkompatible Plätze: 6.*älteren gültigen Stand auf Platz 1/);
  assert.ok(await read(() => document.querySelector('#gameShell').hidden));
  await confirmAction('Abbrechen');
  await wait(() => !document.querySelector('#slotConfirmation').open && document.querySelector('#gameShell').hidden);
  assert.deepEqual(await rawSlots(), beforeWarning);
  // The dialog close event runs after the button's form submission.
  await until(async () => {
    await button('Fortsetzen', '#menuActions button');
    return read(() => document.querySelector('#slotConfirmation').open);
  }, 'reopen fallback confirmation');
  await confirmAction('Gültigen Stand laden');
  await openGame('Prüfbetrieb A');
  assert.deepEqual(await workshopSnapshot(), visibleA);
  const aRestored = await auditSlot(1);
  assert.deepEqual(aRestored, aBefore);
  const beforeSaveAs = await rawSlots();
  await button('Speichern unter', '#saveAsButton');
  await wait(() => document.querySelector('#submenu h2')?.textContent === 'Speichern unter');
  assert.equal(await read(() => document.querySelector('[data-slot="6"] button')), null);
  assert.equal(await read(() => document.querySelectorAll('#submenu .slot-row').length), 6);
  await selectSlot(2, 'Überschreiben');
  await confirm();
  assert.match(await text('#confirmText'), /Platz 2 überschreiben/);
  await confirmAction('Abbrechen');
  await wait(() => !document.querySelector('#slotConfirmation').open);
  assert.deepEqual(await rawSlots(), beforeSaveAs);
  await selectSlot(3, 'Hier speichern');
  await openGame('Prüfbetrieb A');
  const copy = await auditSlot(3);
  assert.ok(copy.sequence > aRestored.sequence);
  assert.deepEqual(copy, { ...aRestored, sequence: copy.sequence });
  assert.deepEqual((await rawSlots()).map((value, index) => index === 2 ? null : value), beforeSaveAs);
  await goHome();
  assert.equal((await auditSlot(3)).sequence, copy.sequence + 1);
  assert.equal((await rawSlots())[0], beforeSaveAs[0]);
  assert.doesNotMatch(await text('#resumeHint'), /Prüfbetrieb|Platz [1-6]/);
  await read(async () => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    localStorage.removeItem(slotStorageKey(6));
  });
  console.log('PASS existing manual target overwrite cancel, new slot copy, automatic exit saving and active-slot switch');
  for (let id = 4; id <= 6; id++) {
    await createCompany(id, 'Prüfbetrieb ' + id);
    await goHome();
  }
  await list('Neues Spiel');
  assert.match(await text('#submenu'), /Alle Plätze sind belegt/);
  const allSlots = await rawSlots();
  assert.ok(allSlots.every(Boolean));
  await selectSlot(1, 'Überschreiben');
  await confirm();
  await confirmAction('Abbrechen');
  await wait(() => !document.querySelector('#slotConfirmation').open);
  assert.deepEqual(await rawSlots(), allSlots);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  await list('Spielstand laden');
  await selectSlot(3, 'Löschen');
  await confirm();
  assert.match(await text('#confirmText'), /Platz 3 löschen/);
  await confirmAction('Abbrechen');
  await wait(() => !document.querySelector('#slotConfirmation').open);
  assert.deepEqual(await rawSlots(), allSlots);
  await until(async () => {
    await selectSlot(3, 'Löschen');
    return read(() => document.querySelector('#slotConfirmation').open);
  }, 'reopen delete confirmation');
  await confirmAction('Löschen');
  await wait(() => document.querySelector('[data-slot="3"]').textContent.includes('Leer'));
  assert.deepEqual(await rawSlots(), allSlots.map((raw, index) => index === 2 ? null : raw));
  await selectSlot(1, 'Laden');
  await openGame('Prüfbetrieb A');
  assert.deepEqual(await workshopSnapshot(), visibleA);
  assert.deepEqual(await auditSlot(1), aBefore);
  assert.deepEqual(browser.errors, []);
  console.log('PASS invalid import, corrupt-newer warning with cancel/fallback, full-slot overwrite cancel, delete cancel/confirm, independent manual load');
  await goHome();
  // Restore the deliberately corrupted fixture before exercising an ordinary resume.
  await read(async backup => {
    const { slotStorageKey } = await import('./save-slots.mjs');
    localStorage.setItem(slotStorageKey(2), backup);
  }, goodSlots[1]);
  const beforeReplacement = await rawSlots();
  assert.equal(beforeReplacement[2], null);
  await list('Neues Spiel');
  const replacement = 'Prüfbetrieb Neustart';
  await setName(replacement);
  await selectSlot(1, 'Überschreiben');
  await confirm();
  assert.match(await text('#confirmText'), /Platz 1.*Prüfbetrieb A.*Prüfbetrieb Neustart/);
  assert.deepEqual(await rawSlots(), beforeReplacement);
  await confirmAction('Abbrechen');
  await wait(() => !document.querySelector('#slotConfirmation').open);
  assert.deepEqual(await rawSlots(), beforeReplacement);
  await until(async () => {
    await selectSlot(1, 'Überschreiben');
    return read(() => document.querySelector('#slotConfirmation').open);
  }, 'reopen new-game overwrite confirmation with an empty slot');
  await confirmAction('Überschreiben');
  await openGame(replacement);
  assert.notEqual((await rawSlots())[0], beforeReplacement[0]);
  assert.deepEqual((await rawSlots()).slice(1), beforeReplacement.slice(1));
  const newRun = await auditSlot(1);
  assert.deepEqual([newRun.status, newRun.company, newRun.events], ['valid', replacement, 1]);
  await goHome();
  assert.doesNotMatch(await text('#resumeHint'), /Prüfbetrieb|Platz [1-6]/);
  await button('Fortsetzen', '#menuActions button');
  await openGame(replacement);
  assert.deepEqual(await auditSlot(1), { ...newRun, sequence: newRun.sequence + 1 });
  assert.deepEqual((await rawSlots()).slice(1), beforeReplacement.slice(1));
  assert.deepEqual(browser.errors, []);
  console.log('PASS new-game overwrite with a free slot, cancel/confirm, unchanged other slots and Fortsetzen');
  await goHome();
  const savedSlots = await rawSlots();
  await read(() => { sessionStorage.failFontRead = '1'; });
  await reloadMenu();
  assert.ok(await read(() => window.fontReadFailed));
  await read(() => { delete sessionStorage.failFontRead; });
  await button('Einstellungen', '#menuActions button');
  assert.deepEqual(await fontState(), ['no', false, '1', '1', null]);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  await list('Spielstand laden');
  assert.match(await text('#submenu'), /Prüfbetrieb Neustart/);
  await goHome('#submenu button', 'Zurück zum Hauptmenü');
  await reloadMenu();
  await button('Einstellungen', '#menuActions button');
  assert.deepEqual(await fontState(), ['yes', true, '1', '1', null]);
  await read(() => document.querySelector('#submenu input[type=checkbox]').click());
  await wait(() => document.documentElement.dataset.largeText === 'no');
  assert.deepEqual(await fontState(), ['no', false, null, '1', null]);
  await reloadMenu();
  await button('Einstellungen', '#menuActions button');
  assert.deepEqual(await fontState(), ['no', false, null, '1', null]);
  assert.deepEqual(await rawSlots(), savedSlots);
  assert.deepEqual(browser.errors, []);
  console.log('PASS D-0290 font preference, legacy values, restart, read failure and opt-out');
  await browser.close();
  console.log('PASS browser regressions for ' + buildSha256);
} finally {
  if (browser?.proc.exitCode === null) await browser.close().catch(() => browser.proc.kill());
  launcher?.kill();
}
