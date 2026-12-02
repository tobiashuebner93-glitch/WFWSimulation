import { exportRun, importRun, projectRun } from './run.mjs';
import { learningProofs, learningTasks } from './learning.mjs';

const sections = { cooperation: 'Zusammenarbeit', talk: 'Mitarbeitergespräch', conflict: 'Konflikt',
  development: 'Förderung', training: 'Ausbildung', project: 'Projekt und Präsentation',
  learning: 'Lernaufgaben', save: 'Spielstand' };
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

  for (const task of learningTasks) {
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
      Object.assign(node('a'), { href: url, download: 'werkstatt-v11.json' }).click();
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
  const current = route === 'presentation' ? 'project' : Object.hasOwn(sections, route) ? route : 'cooperation';
  heading.textContent = sections[current];
  dayLabel.textContent = 'Werkstatttag · ' + state.team.day;
  for (const tab of nav.querySelectorAll('a')) {
    if (tab.hash === '#' + current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  body.replaceChildren();
  if (current === 'learning') renderLearning();
  else if (current === 'save') renderSave();
  else if (current === 'training') renderView(state.training, current, 'training');
  else {
    renderView(state.team.views[current], current, 'team');
    if (['talk', 'development'].includes(current)) {
      const advance = state.team.views.cooperation.actions.find(action => action.id === 'advance');
      if (advance) panel('Arbeitszeit').append(button(advance.label, () => apply('team', advance.id)));
    }
  }
  const example = learningProofs[marker];
  if (example && (example.proof === current || (current === 'project' && example.proof === 'presentation'))) {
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

for (const [route, label] of Object.entries(sections)) nav.append(link(label, route));
window.addEventListener('hashchange', render);
render();
