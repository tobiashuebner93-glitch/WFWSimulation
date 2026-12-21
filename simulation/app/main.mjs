import { buildVersion, gameTitle, gameSubtitle, buildNotice } from './version.mjs';
import { createSaveSlots } from './save-slots.mjs';
import { garageStart, importRun, exportRun } from '../game/run.mjs';
import { connectWorkshop, workshopIsBusy, workshopSaveEvents } from '../game/ui.mjs';

const byId = id => document.getElementById(id);
const menu = byId('menuShell');
const game = byId('gameShell');
const actions = byId('menuActions');
const sub = byId('submenu');
const notice = byId('menuStatus');
const confirmBox = byId('slotConfirmation');
const defaultCompany = 'Riedl Feinwerk';
const timestamp = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
const displayNames = new Map([
  ['Inhaber', 'Lea Riedl'],
  ['Kunde A', 'Roth Maschinenbau'],
  ['Kunde B', 'Schuster Antriebstechnik'],
]);

let slots;
let rows = [];
let current;
let mode = 'home';
let pendingImport;
let returnHash;
let menuBusy = false;
let storageError = '';

document.title = gameTitle + ' – ' + gameSubtitle + ' · ' + buildVersion;
byId('buildLabel').textContent = 'Build ' + buildVersion;
byId('releaseNotice').textContent = buildNotice;
try {
  if (!globalThis.crypto?.subtle || !['https:', 'http:', 'file:'].includes(location.protocol)) {
    throw new Error('Öffne Gründerkurs in einem aktuellen Browser über die Startdatei oder eine vertrauenswürdige Spieladresse.');
  }
  slots = createSaveSlots(localStorage);
  document.documentElement.dataset.largeText = localStorage.getItem('gruenderkurs:large-text') === '1' ? 'yes' : 'no';
} catch (error) {
  storageError = error.message || 'Der lokale Spielstandspeicher ist in diesem Browser nicht verfügbar.';
}

function node(tag, label, className) {
  const element = document.createElement(tag);
  if (label !== undefined) element.textContent = label;
  if (className) element.className = className;
  return element;
}

function button(label, action, className = 'secondary') {
  const choice = node('button', label, className);
  choice.type = 'button';
  choice.addEventListener('click', action);
  return choice;
}

function savedLabel(row) {
  if (row.status === 'empty') return 'Leer';
  if (row.status === 'damaged') return 'Beschädigter Spielstand';
  return [row.company, 'Gespeichert ' + timestamp.format(row.savedAt),
    row.period && 'Spielperiode ' + row.period].filter(Boolean).join(' · ');
}

function recentSave() {
  return rows.filter(row => row.status === 'valid').sort((first, second) =>
    second.sequence - first.sequence || second.savedAt - first.savedAt || second.id - first.id)[0];
}

async function refreshRows() {
  if (!slots) return;
  try {
    rows = await slots.list();
    storageError = '';
  } catch (error) {
    rows = [];
    storageError = 'Spielstände konnten nicht gelesen werden. ' + error.message;
  }
}

function confirmAction(message, label) {
  byId('confirmText').textContent = message;
  byId('confirmAction').textContent = label;
  confirmBox.returnValue = 'cancel';
  return new Promise(resolve => {
    confirmBox.addEventListener('close', () => resolve(confirmBox.returnValue === 'confirm'), { once: true });
    confirmBox.showModal();
  });
}

function showGame(row) {
  current = row;
  menu.hidden = true;
  game.hidden = false;
  byId('companyHeading').textContent = row.company;
  window.history.replaceState(null, '', '#dashboard');
  connectWorkshop({
    displayText: label => displayNames.get(label) ?? label,
    async persist(events) {
      current = await slots.save(current.id, events, current.company, current.revision);
    },
    showSlots: () => showMenu('load'),
  }, row.events, row.projection);
  byId('viewTitle').focus();
}

async function handle(task) {
  if (menuBusy) return;
  menuBusy = true;
  notice.textContent = '';
  try {
    await task();
  } catch (error) {
    notice.textContent = error.message;
    if (error.code === 'SLOT_CONFLICT') {
      await refreshRows();
      renderMenu(mode, false);
    }
  } finally { menuBusy = false; }
}

async function continueGame() {
  await refreshRows();
  const newest = recentSave();
  if (!newest) {
    renderMenu('home', true);
    return;
  }
  const skipped = rows.filter(row => row.status === 'damaged' &&
    (row.sequence == null || row.sequence >= newest.sequence));
  if (skipped.length && !await confirmAction(
    'Beschädigt: Platz ' + skipped.map(row => row.id).join(', ') +
    '. Möchtest du den älteren gültigen Stand auf Platz ' + newest.id + ' laden?', 'Gültigen Stand laden')) return;
  showGame(newest);
}

function renderMenu(next, focus) {
  mode = next;
  actions.hidden = mode !== 'home';
  sub.hidden = mode === 'home';
  actions.replaceChildren();
  sub.replaceChildren();
  if (mode === 'home') {
    const newest = recentSave();
    const resume = button('Fortsetzen', () => handle(continueGame), 'primary');
    resume.disabled = !newest;
    resume.setAttribute('aria-describedby', 'resumeHint');
    const hint = node('p', newest ? 'Letzter Spielstand · Platz ' + newest.id + ' · ' + savedLabel(newest) :
      storageError || 'Es gibt noch keinen gültigen Spielstand.', 'resume-hint');
    hint.id = 'resumeHint';
    const create = button('Neues Spiel', () => showMenu('new'));
    create.disabled = !slots || Boolean(storageError);
    const load = button('Spielstand laden', () => showMenu('load'));
    load.disabled = !slots || Boolean(storageError);
    actions.append(resume, hint, create, load, button('Einstellungen', () => showMenu('settings')));
    if (focus) byId('menuHeading').focus();
    return;
  }

  const titles = { new: 'Neues Spiel', load: 'Spielstand laden', settings: 'Einstellungen', import: 'Sicherung übernehmen',
    save: 'Speichern unter' };
  const heading = node('h2', titles[mode]);
  heading.tabIndex = -1;
  sub.append(heading, mode === 'save' ? button('Zurück zum Betrieb', () => {
    if (menuBusy) return;
    menu.hidden = true;
    game.hidden = false;
    location.hash = returnHash || '#dashboard';
    byId('viewTitle').focus();
  }) :
    button('Zurück zum Hauptmenü', () => showMenu('home')));
  if (mode === 'settings') {
    renderSettings();
  } else {
    renderSlots();
  }
  if (focus) heading.focus();
}

function renderSettings() {
  const label = node('label', ' Größere Schrift');
  const checkbox = node('input');
  checkbox.type = 'checkbox';
  checkbox.checked = document.documentElement.dataset.largeText === 'yes';
  checkbox.addEventListener('change', () => {
    void handle(async () => {
      const selected = checkbox.checked;
      try {
        localStorage.setItem('gruenderkurs:large-text', selected ? '1' : '0');
        document.documentElement.dataset.largeText = selected ? 'yes' : 'no';
      } catch (error) {
        checkbox.checked = !selected;
        throw error;
      }
    });
  });
  label.prepend(checkbox);
  sub.append(label);
  if (slots) {
    const backup = node('label', 'Optionale V13-Sicherung importieren ');
    const file = node('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.addEventListener('change', () => {
      const selected = file.files[0];
      file.value = '';
      if (selected) void handle(async () => {
        pendingImport = await importRun(await selected.text());
        await refreshRows();
        renderMenu('import', true);
      });
    });
    backup.append(file);
    sub.append(backup, node('p', 'Eine gültige Sicherung wird erst nach Auswahl eines Platzes übernommen.'));
    if (current) sub.append(button('Letzten geöffneten Spielstand exportieren', () => handle(async () => {
      const url = URL.createObjectURL(new Blob([await exportRun(current.events)], { type: 'application/json' }));
      const link = node('a');
      link.href = url;
      link.download = 'gruenderkurs-spielstand.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notice.textContent = 'Sicherung exportiert.';
    })));
  }
}

function renderSlots() {
  const selectionMode = mode;
  const occupied = rows.every(row => row.status !== 'empty');
  const name = node('input');
  name.value = selectionMode === 'import' ? defaultCompany + ' (Import)' : defaultCompany;
  name.maxLength = 100;
  if (selectionMode === 'save') {
    sub.append(node('p', 'Wähle einen Platz für ' + current.company + '.'));
  } else if (selectionMode !== 'load') {
    const company = node('label', 'Unternehmensname ');
    company.append(name);
    sub.append(company, node('p', occupied ? 'Alle Plätze sind belegt. Wähle einen Platz zum Überschreiben.' :
      'Wähle einen Spielstandplatz.'));
  }
  const list = node('ol', undefined, 'slot-list');
  for (const row of rows) {
    const item = node('li', undefined, 'card slot-row');
    item.dataset.slot = String(row.id);
    item.append(node('h3', 'Platz ' + row.id), node('p', savedLabel(row)));
    if (selectionMode === 'load') {
      if (row.status === 'valid') item.append(button('Laden', () => handle(async () => {
        await refreshRows();
        const latest = rows.find(candidate => candidate.id === row.id);
        if (latest?.status !== 'valid') throw new Error('Der gewählte Spielstand ist nicht mehr gültig.');
        showGame(latest);
      })));
      if (row.status !== 'empty') item.append(button('Löschen', () => handle(async () => {
        if (!await confirmAction('Spielstand auf Platz ' + row.id + ' löschen?', 'Löschen')) return;
        await slots.remove(row.id, row.revision);
        await refreshRows();
        renderMenu('load', true);
        notice.textContent = 'Platz ' + row.id + ' ist jetzt leer.';
      })));
    } else if (selectionMode === 'save') {
      const sameSlot = row.id === current.id;
      item.append(button(sameSlot ? 'Aktiven Platz speichern' : row.status === 'empty' ? 'Hier speichern' :
        'Überschreiben', () => handle(async () => {
        if (!sameSlot && row.status !== 'empty' && !await confirmAction(
          'Spielstand auf Platz ' + row.id + ' überschreiben?', 'Überschreiben')) return;
        const saved = await slots.save(row.id, workshopSaveEvents(), current.company, sameSlot ? current.revision : row.revision);
        showGame(saved);
        byId('workshopStatus').textContent = 'Spielstand auf Platz ' + row.id + ' gespeichert.';
      })));
    } else {
      const choice = button(row.status === 'empty' ? 'Platz wählen' : 'Überschreiben', () => handle(async () => {
        const company = name.value.trim();
        if (!company) throw new Error('Gib einen Unternehmensnamen ein.');
        if (row.status !== 'empty' && !await confirmAction(
          'Platz ' + row.id + ' (' + savedLabel(row) + ') durch „' + company + '“ ersetzen?', 'Überschreiben')) return;
        const events = selectionMode === 'import' ? pendingImport.events : [garageStart];
        const saved = await slots.save(row.id, events, company, row.revision);
        pendingImport = undefined;
        showGame(saved);
      }));
      item.append(choice);
    }
    list.append(item);
  }
  sub.append(list);
}

function showMenu(next) {
  if (workshopIsBusy() || menuBusy) return;
  void handle(async () => {
    await refreshRows();
    if (next === 'save') returnHash = location.hash;
    game.hidden = true;
    menu.hidden = false;
    window.history.replaceState(null, '', location.pathname + location.search);
    renderMenu(next, true);
    if (storageError && next !== 'home') notice.textContent = storageError;
  });
}

async function leaveWorkshop() {
  if (game.hidden) {
    showMenu('home');
    return;
  }
  if (menuBusy || workshopIsBusy()) return;
  menuBusy = true;
  const status = byId('workshopStatus');
  status.textContent = 'Spielstand wird gespeichert …';
  try {
    current = await slots.save(current.id, workshopSaveEvents(), current.company, current.revision);
  } catch (error) {
    status.textContent = 'Spielstand konnte nicht gespeichert werden. ' + error.message;
    return;
  } finally { menuBusy = false; }
  showMenu('home');
}

byId('homeButton').addEventListener('click', leaveWorkshop);
byId('leaveButton').addEventListener('click', leaveWorkshop);
byId('saveAsButton').addEventListener('click', () => showMenu('save'));
showMenu('home');
