import { buildVersion, gameTitle, gameSubtitle, buildNotice } from './version.mjs';
import { slotStorageKey, createSaveSlots, createBackup, readBackup, isIncompatible } from './save-slots.mjs';
import { garageStart } from '../game/run.mjs';
import { connectWorkshop, workshopIsBusy, workshopSaveEvents } from '../game/ui.mjs';

const byId = id => document.getElementById(id);
const menu = byId('menuShell');
const game = byId('gameShell');
const actions = byId('menuActions');
const sub = byId('submenu');
const notice = byId('menuStatus');
const confirmBox = byId('slotConfirmation');
const largeTextKey = 'gruenderkurs:large-text:v2';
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
} catch (error) {
  storageError = error.message || 'Der lokale Spielstandspeicher ist in diesem Browser nicht verfügbar.';
}

try {
  document.documentElement.dataset.largeText = localStorage.getItem(largeTextKey) === '1' ? 'yes' : 'no';
} catch {
  document.documentElement.dataset.largeText = 'no';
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
  if (row.status === 'incompatible') return 'Mit dieser Version nicht kompatibel. Der Spielstand bleibt geschützt.';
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
    notice.textContent = error.name === 'QuotaExceededError' ?
      'Speicher voll. Der bisherige Spielstand bleibt erhalten.' : error.message;
    if (error.code === 'SLOT_CONFLICT') {
      if (mode !== 'home' && mode !== 'settings') await refreshRows();
      renderMenu(mode, false);
    }
  } finally { menuBusy = false; }
}

function unavailablePlaces(places) {
  const labels = [];
  for (const [status, label] of [['damaged', 'Beschädigte Plätze'], ['incompatible', 'Inkompatible Plätze']]) {
    const ids = places.filter(row => row.status === status).map(row => row.id);
    if (ids.length) labels.push(label + ': ' + ids.join(', '));
  }
  return labels.join('. ');
}

async function continueGame() {
  await refreshRows();
  const newest = recentSave();
  if (!newest) {
    const unavailable = unavailablePlaces(rows);
    notice.textContent = storageError || (unavailable
      ? 'Kein gültiger Spielstand. ' + unavailable + '. Öffne „Spielstand laden“, um sie zu prüfen.'
      : 'Noch kein Spielstand gespeichert. Wähle „Neues Spiel“.');
    return;
  }
  const skipped = unavailablePlaces(rows.filter(row => row.sequence == null || row.sequence >= newest.sequence));
  if (skipped && !await confirmAction(
    skipped +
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
    const resume = button('Fortsetzen', () => handle(continueGame), 'primary');
    resume.disabled = !slots;
    resume.setAttribute('aria-describedby', 'resumeHint');
    const hint = node('p', storageError || 'Fortsetzen prüft die sechs Plätze und öffnet den jüngsten gültigen Spielstand.', 'resume-hint');
    hint.id = 'resumeHint';
    const create = button('Neues Spiel', () => showMenu('new'));
    create.disabled = !slots;
    const load = button('Spielstand laden', () => showMenu('load'));
    load.disabled = !slots;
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
    button('Zurück zum Hauptmenü', async () => {
      await showMenu('home');
      if (next === 'import' && pendingImport) {
        pendingImport = undefined;
        notice.textContent = 'Übernahme abgebrochen. Deine Spielstände bleiben unverändert.';
      }
    }));
  if (mode === 'settings') {
    renderSettings();
  } else if (storageError) {
    notice.textContent = storageError;
  } else {
    renderSlots();
  }
  if (focus) heading.focus();
}

function renderSettings() {
  const label = node('label', ' Größere Schrift im Browser speichern. Gilt bis zur Abwahl oder bis du die lokalen Browserdaten löschst.');
  const checkbox = node('input');
  checkbox.type = 'checkbox';
  checkbox.checked = document.documentElement.dataset.largeText === 'yes';
  checkbox.addEventListener('change', () => {
    void handle(async () => {
      const selected = checkbox.checked;
      try {
        if (selected) localStorage.setItem(largeTextKey, '1');
        else localStorage.removeItem(largeTextKey);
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
    sub.append(node('p', 'Datei und HTTPS verwenden getrennte Spielstände. Exportiere deinen Betrieb hier und öffne die Sicherung am neuen Startort unter Einstellungen.'));
    sub.append(node('p', 'Die Sicherungsdatei enthält den Unternehmensnamen und den Spielstand im Klartext. Beim Löschen eines Platzes bleibt die Datei erhalten.'));
    const backup = node('label', 'Spielstand übernehmen ');
    const file = node('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.addEventListener('cancel', () => { notice.textContent = 'Übernahme abgebrochen. Deine Spielstände bleiben unverändert.'; });
    file.addEventListener('change', () => {
      const selected = file.files[0];
      file.value = '';
      if (selected) void handle(async () => {
        pendingImport = undefined;
        let raw;
        try {
          raw = await selected.text();
        } catch {
          throw new Error('Das Lesen der Sicherung wurde unterbrochen. Deine Spielstände bleiben unverändert.');
        }
        try {
          const restored = await readBackup(raw);
          pendingImport = { ...restored, source: selected.name };
        } catch (error) {
          if (isIncompatible(error)) {
            throw new Error('Diese Sicherung ist mit der aktuellen Version nicht kompatibel. Deine Plätze bleiben unverändert.');
          }
          if (error instanceof DOMException) {
            throw new Error('Die Sicherung konnte nicht geprüft werden. Deine Plätze bleiben unverändert.');
          }
          throw new Error('Diese Sicherung ist beschädigt oder gehört zu einem anderen Spiel. Deine Plätze bleiben unverändert.');
        }
        await refreshRows();
        renderMenu('import', true);
      });
    });
    backup.append(file);
    sub.append(backup, node('p', 'Eine gültige Sicherung wird erst nach Auswahl eines Platzes übernommen.'));
    if (current) sub.append(button('Letzten geöffneten Spielstand exportieren', () => handle(async () => {
      const url = URL.createObjectURL(new Blob([await createBackup(current.company, current.events)], { type: 'application/json' }));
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
  name.value = selectionMode === 'import' ? pendingImport.company ?? '' : defaultCompany;
  if (selectionMode === 'import') {
    sub.append(node('p', 'Quelle ' + pendingImport.source + ' · Spieltag ' + pendingImport.projection.date +
      ' · Nur der gewählte Platz wird geändert. Der ursprüngliche Spielstand bleibt erhalten.'));
    name.readOnly = Boolean(pendingImport.company);
    if (!pendingImport.company) sub.append(node('p', 'Ältere Sicherung. Bitte bestätige den Unternehmensnamen durch Eingabe.'));
  }
  name.maxLength = 100;
  if (selectionMode === 'save') {
    sub.append(node('p', 'Wähle einen Platz für ' + current.company + '.'));
  } else if (selectionMode !== 'load') {
    const company = node('label', 'Unternehmensname ');
    company.append(name);
    const allProtected = rows.every(row => row.status === 'incompatible');
    sub.append(company, node('p', allProtected ? 'Alle sechs Plätze sind geschützt.' :
      occupied ? 'Alle Plätze sind belegt. Wähle einen Platz zum Überschreiben.' : 'Wähle einen Spielstandplatz.'));
  }
  const deletion = selectionMode === 'load' && rows.some(row => row.status === 'valid' || row.status === 'damaged')
    ? ' Du kannst gültige und beschädigte Spielstände hier löschen.' : '';
  sub.append(node('p', 'Das Spiel speichert deine Entscheidungen automatisch im gewählten Platz dieses Browsers.' +
    deletion + ' Verwende einen erfundenen Firmennamen.'));
  const list = node('ol', undefined, 'slot-list');
  for (const row of rows) {
    const item = node('li', undefined, 'card slot-row');
    item.dataset.slot = String(row.id);
    item.append(node('h3', 'Platz ' + row.id), node('p', savedLabel(row)));
    if (row.status === 'incompatible') {
      list.append(item);
      continue;
    }
    if (selectionMode === 'load') {
      if (row.status === 'valid') item.append(button('Laden', () => handle(async () => {
        await refreshRows();
        if (storageError) throw new Error(storageError);
        const latest = rows.find(candidate => candidate.id === row.id);
        if (latest.status === 'incompatible') throw new Error(savedLabel(latest));
        if (latest.status !== 'valid') throw new Error('Der gewählte Spielstand ist nicht mehr gültig.');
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
        const importing = selectionMode === 'import';
        const replacing = row.status !== 'empty';
        if (importing || replacing) {
          const target = 'Platz ' + row.id + ' (' + savedLabel(row) + ')';
          const source = importing ? 'Quelle: ' + pendingImport.source + ' · Spieltag ' +
            pendingImport.projection.date + '. ' : '';
          const action = replacing ? 'Durch „' + company + '“ ersetzen.' : '„' + company + '“ hier speichern.';
          const effect = importing ? ' Nur dieser Platz ändert sich. Die Sicherungsdatei bleibt erhalten.' : '';
          const message = source + 'Ziel: ' + target + '. ' + action + effect;
          if (!await confirmAction(message, replacing ? 'Überschreiben' : 'Übernehmen')) {
            if (importing) notice.textContent = 'Übernahme abgebrochen. Deine Spielstände bleiben unverändert.';
            return;
          }
        }
        const events = selectionMode === 'import' ? pendingImport.events : [garageStart];
        const saved = await slots.save(row.id, events, company, row.revision);
        pendingImport = undefined;
        if (selectionMode === 'import') {
          sub.replaceChildren(node('p', company + ' wurde auf Platz ' + row.id + ' übernommen.'),
            button('Übernommenen Betrieb öffnen', () => handle(async () => {
              let revision;
              try {
                revision = localStorage.getItem(slotStorageKey(saved.id));
              } catch {
                throw new Error('Der Spielstand konnte nicht gelesen werden. Bitte erneut versuchen.');
              }
              if (revision !== saved.revision) throw new Error('Der Platz wurde geändert. Bitte neu laden.');
              showGame(saved);
            })));
          sub.querySelector('button').focus();
        } else showGame(saved);
      }));
      item.append(choice);
    }
    list.append(item);
  }
  sub.append(list);
}

function showMenu(next) {
  if (workshopIsBusy() || menuBusy) return;
  return handle(async () => {
    if (next === 'home' || next === 'settings') {
      rows = [];
    } else {
      await refreshRows();
    }
    if (next === 'save') returnHash = location.hash;
    game.hidden = true;
    menu.hidden = false;
    window.history.replaceState(null, '', location.pathname + location.search);
    renderMenu(next, true);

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
