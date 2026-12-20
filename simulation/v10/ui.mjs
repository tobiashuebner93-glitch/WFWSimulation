import { exportRun, importRun, projectRun } from './run.mjs';
import { learningProofs, learningTasks } from './learning.mjs';

import { qualityLearningTasks, qualityLearningProofs } from './quality-learning.mjs';

const qualitySections = { 'q-planning': 'Mehrperiodenplanung', 'q-mix': 'Maßnahmenvergleich',
  'q-sales': 'Verhandlung', 'q-results': 'Periodenbericht', 'q-international': 'Auslandsstrategie', 'q-legal': 'Werberecht' };
const sections = { planning: 'Markt und Kunden', mix: 'Marketing-Mix', sales: 'Vertrieb', results: 'Verkaufsbericht',
  international: 'Ausland', legal: 'Rechtsfälle', learning: 'Lernaufgaben', save: 'Spielstand', ...qualitySections };
const nav = document.getElementById('workshopNav');
const body = document.getElementById('viewBody');
const status = document.getElementById('workshopStatus');
const heading = document.getElementById('viewTitle');
const dayLabel = document.getElementById('workday');
let history = [];
let state = projectRun(history);

function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}
function link(label, route) {
  return Object.assign(node('a', label), { href: '#' + route });
}
function button(label, action) {
  const element = node('button', label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}
function panel(title) {
  const element = node('article');
  element.className = 'card panel v7-card';
  element.append(node('h3', title));
  body.append(element);
  return element;
}
function actions() {
  const group = node('div');
  group.className = 'v7-actions';
  return group;
}
function apply(domain, action) {
  try {
    const next = [...history, { domain, action }];
    const projection = projectRun(next);
    history = next;
    state = projection;
    status.textContent = 'Vorgang erfasst.';
    render();
  } catch (error) { status.textContent = error.message; }
}
function evidenceRoute(proof, marker) {
  return marker ? proof + ':' + marker : proof;
}
function renderView(view, route, domain) {
  const p = panel(view.title);
  p.id = 'proof-' + route;
  for (const line of view.summary) p.append(node('p', line));
  const controls = actions();
  for (const action of view.actions) controls.append(button(action.label, () => apply(domain, action.id)));
  p.append(controls);
  if (view.evidence.length) {
    const p = panel('Belege');
    const list = node('ul');
    for (const row of [...view.evidence].reverse()) {
      const item = node('li', row.title + ' · ' + row.detail);
      item.id = 'proof-' + row.id;
      if (row.proof) item.append(' ', link('Zum Fallbeleg', evidenceRoute(row.proof, row.evidenceId)));
      for (const source of row.sourceUrls ?? []) {
        const url = typeof source === 'string' ? source : source.url;
        const label = typeof source === 'string' ? 'Amtliche Quelle' : source.label ?? source.title ?? 'Amtliche Quelle';
        if (url) item.append(' ', Object.assign(node('a', label), { href: url }));
      }
      list.append(item);
    }
    p.append(list);
  }
}
function renderLearning() {
  renderView(state.learning, 'learning', 'learning');
  renderView(state.qualityLearning, 'quality-learning', 'qualityLearning');
  for (const task of [...learningTasks, ...qualityLearningTasks]) {
    const p = panel(task.question);
    p.append(node('p', task.area + ' · ' + task.level));
    if (task.context) p.append(node('p', task.context));
    const feedback = node('p');
    feedback.setAttribute('role', 'status');
    const controls = actions();
    task.answers.forEach((answer, i) => controls.append(button(answer.label, () => {
      feedback.textContent = (i === task.correct ? 'Richtig. ' : 'Prüfe den Beleg. ') + answer.feedback + ' ';
      feedback.append(link('Zum Fallbeleg', evidenceRoute(task.proof, task.evidenceId)));
    })));
    p.append(controls, feedback);
  }
}
function renderSave() {
  const p = panel('Werkstattstand sichern');
  const controls = actions();
  controls.append(button('Spielstand exportieren', async () => {
    try {
      const data = await exportRun(history);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      Object.assign(node('a'), { href: url, download: 'werkstatt-v10.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Spielstand exportiert.';
    } catch (error) { status.textContent = error.message; }
  }), button('Neuen Fall starten', () => {
    if (!confirm('Aktuellen Fall neu beginnen?')) return;
    history = [];
    state = projectRun(history);
    status.textContent = 'Neuer Fall gestartet.';
    render();
  }));
  const label = node('label', 'Spielstand laden ');
  const file = Object.assign(node('input'), { type: 'file', accept: '.json,application/json' });
  label.append(file);
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    const before = history;
    try {
      const candidate = await importRun(await selected.text());
      if (history !== before) throw new Error('Der Spielstand hat sich während des Imports verändert.');
      history = candidate.events;
      state = candidate.projection;
      status.textContent = 'Spielstand wiederhergestellt.';
      render();
    } catch (error) { status.textContent = error.message; }
  });
  p.append(controls, label);
}
function render() {
  const [route, marker] = location.hash.slice(1).split(':');
  const current = Object.hasOwn(sections, route) ? route : 'planning';
  if (Object.hasOwn(qualitySections, current)) advanced.open = true;
  heading.textContent = sections[current];
  dayLabel.textContent = 'Werkstatttag · ' + state.market.day;
  for (const tab of nav.querySelectorAll('a')) {
    if (tab.hash === '#' + current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  body.replaceChildren();
  if (current === 'learning') renderLearning();
  else if (current === 'save') renderSave();
  else if (current === 'q-legal') renderView(state.qualityLegal, current, 'qualityLegal');
  else if (current === 'q-international') renderView(state.qualityInternational, current, 'qualityInternational');
  else if (Object.hasOwn(qualitySections, current)) {
    const view = state.qualityMarket.views[current.slice(2)];
    renderView(view, current, 'qualityMarket');
    if (current === 'q-mix') {
      const p = panel('Kampagnenfreigabe');
      const controls = actions();
      const clearance = state.qualityLegal.clearance;
      if (clearance.targetedOutreach && !state.qualityPermissions.contactSent) {
        controls.append(button('Werbe-E-Mail an freigegebenen Kontakt senden', () => apply('qualityMarket', 'send-contact-campaign')));
      }
      if (clearance.comparisonAdvertising && !state.qualityPermissions.comparisonPublished) {
        controls.append(button('Belegten Vergleich veröffentlichen', () => apply('qualityMarket', 'publish-comparison')));
      }
      p.append(node('p', clearance.targetedOutreach ? 'Direktwerbung: Einwilligung erfasst.' : 'Direktwerbung nach Widerruf gesperrt.'));
      if (state.qualityPermissions.contactSent) p.append(node('p', 'Eine Werbe-E-Mail wurde im Fallverlauf versandt.'));
      if (state.qualityPermissions.comparisonPublished) p.append(node('p', 'Der belegte Vergleich wurde veröffentlicht.'));
      p.append(controls, link('Zu den Rechtsfällen', 'q-legal'));
    }
  }
  else if (current === 'legal' || current === 'international') renderView(state[current], current, current);
  else {
    renderView(state.market.views[current], current, 'market');
    if (current === 'results' && state.international.complete) {
      const report = panel('Auslandsentscheidung');
      report.append(node('p', state.international.evidence.at(-1).detail), link('Zum Auslandsbeleg', 'international:INT-ORDER'));
    }
  }
  const example = qualityLearningProofs[marker] ?? learningProofs[marker];
  if (example?.proof === current) {
    const p = panel('Lernbeleg · ' + example.title);
    p.id = 'proof-' + marker;
    p.append(node('p', example.detail));
    if (example.source) p.append(link('Zum Betriebsbeleg', evidenceRoute(current, example.source)));
    body.prepend(p);
  }
  if (marker) {
    const proof = document.getElementById('proof-' + marker) ?? document.getElementById('proof-' + current);
    if (proof) {
      proof.tabIndex = -1;
      proof.focus({ preventScroll: true });
      proof.scrollIntoView({ block: 'center' });
    }
  }
}
const advanced = node('details');
advanced.append(node('summary', 'Marketing und Vertrieb vertiefen'));
const advancedLinks = actions();
advanced.append(advancedLinks);
for (const [route, label] of Object.entries(sections)) {
  (Object.hasOwn(qualitySections, route) ? advancedLinks : nav).append(link(label, route));
}
nav.append(advanced);
window.addEventListener('hashchange', render);
render();
