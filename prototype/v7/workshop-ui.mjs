import { learningEvidence } from './learning-evidence.mjs';
import { domains, exportWorkshop, importWorkshop, projectWorkshop } from './workshop-run.mjs';
import { learningTasks } from './methods.mjs';
import { qualityLearningTasks } from './methods-quality.mjs';

const nav = document.getElementById('workshopNav');
const body = document.getElementById('viewBody');
const heading = document.getElementById('viewTitle');
const status = document.getElementById('workshopStatus');
const places = { ...Object.fromEntries(Object.entries(domains).map(([id, domain]) => [id, domain.title])),
  learning: 'Lernaufgaben', save: 'Spielstand' };
let events = [];
let views = projectWorkshop(events);

function node(tag, text) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  return item;
}
function button(label, action) {
  const item = node('button', label);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}
function card(title) {
  const panel = node('article');
  panel.className = 'card panel v7-card';
  if (title) panel.append(node('h3', title));
  return panel;
}
function actions() {
  const group = node('div');
  group.className = 'v7-actions';
  return group;
}
function selectPlace(place) {
  return Object.hasOwn(places, place) ? place : 'operations';
}
function render() {
  const route = selectPlace(location.hash.slice(1).split(':')[0]);
  if (route.endsWith('Quality') || route === 'learningChains') extra.open = true;
  heading.textContent = places[route];
  body.replaceChildren();
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === '#' + route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (route === 'learning') renderLearning();
  else if (route === 'save') renderSave();
  else renderDomain(route);
  const marker = location.hash.split(':')[1];
  if (marker) {
    let evidence = document.getElementById('evidence-' + marker);
    const example = evidence ? undefined : learningEvidence(route, marker);
    if (example) {
      evidence = card('Beispielbeleg · ' + example.id);
      evidence.id = 'evidence-' + marker;
      evidence.tabIndex = -1;
      evidence.append(node('p', example.title + ' · ' + example.detail));
      body.prepend(evidence);
    }
    if (evidence) {
      evidence.scrollIntoView({ block: 'center' });
      evidence.focus({ preventScroll: true });
    } else {
      status.textContent = 'Der Beleg ' + marker + ' entsteht, sobald der zugehörige Vorgang ausgeführt wurde.';
    }
  }
}
function renderDomain(id) {
  const current = views[id];
  const panel = card(current.title);
  for (const line of current.summary) panel.append(node('p', line));
  const group = actions();
  for (const choice of current.actions) group.append(button(choice.label, () => {
    try {
      const proposed = [...events, { domain: id, action: choice.id }];
      views = projectWorkshop(proposed);
      events = proposed;
      status.textContent = 'Entscheidung gespeichert.';
      render();
      const latest = views[id].evidence.at(-1);
      if (id === 'learningChains' && latest?.id.endsWith('-SPERRE')) {
        const feedback = node('a', 'Entscheidungsbeleg öffnen');
        feedback.href = '#' + id + ':' + latest.id;
        status.append(' ', feedback);
      }
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    } catch (error) {
      status.textContent = error.message;
    }
  }));
  panel.append(group);
  if (current.sources?.length) {
    const sourceList = node('ul');
    for (const source of current.sources) {
      const row = node('li');
      const link = node('a', source.title ?? source.label);
      link.href = source.url;
      row.append(link);
      sourceList.append(row);
    }
    const sourceDetails = node('details');
    sourceDetails.append(node('summary', 'Fachquellen'), sourceList);
    panel.append(sourceDetails);
  }
  body.append(panel);
  if (current.evidence.length) {
    const proofs = card('Belege');
    const list = node('ul');
    for (const proof of [...current.evidence].reverse()) {
      const row = node('li', proof.id + ' · ' + proof.title + ' · ' + proof.detail);
      row.id = 'evidence-' + proof.id;
      row.tabIndex = -1;
      list.append(row);
    }
    proofs.append(list);
    body.append(proofs);
  }
}
function renderLearning() {
  for (const item of [...learningTasks, ...qualityLearningTasks]) {
    const panel = card(item.question);
    panel.append(node('p', item.level + ' · ' + item.area));
    const ref = node('a', 'Vorgang öffnen · ' + item.proof);
    ref.href = '#' + item.domain + ':' + item.proof;
    panel.append(ref);
    const group = actions();
    const feedback = node('p');
    feedback.setAttribute('role', 'status');
    item.answers.forEach((answer, index) => group.append(button(answer.label, () => {
      feedback.textContent = (index === item.correct ? 'Richtig. ' : 'Prüfe den Beleg. ') + answer.feedback;
      if (index !== item.correct) feedback.append(' ', ref.cloneNode(true));
    })));
    panel.append(group, feedback);
    body.append(panel);
  }
}
function renderSave() {
  const panel = card('Betrieb sichern oder neu beginnen');
  const group = actions();
  group.append(button('Spielstand exportieren', async () => {
    try {
      const data = await exportWorkshop(events);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      Object.assign(node('a'), { href: url, download: 'werkstatt-v7.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Spielstand exportiert.';
    } catch (error) { status.textContent = error.message; }
  }), button('Fälle neu beginnen', () => {
    events = [];
    views = projectWorkshop(events);
    status.textContent = 'Die Werkstatt startet mit dem Ausgangsstand.';
  }));
  const label = node('label', 'Spielstand laden ');
  const file = node('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    const previous = events;
    try {
      const restored = await importWorkshop(await selected.text());
      if (previous !== events) throw new Error('Der Spielstand wurde während des Imports verändert.');
      events = restored.events;
      views = restored.projection;
      status.textContent = 'Spielstand wiederhergestellt.';
    } catch (error) { status.textContent = error.message; }
  });
  label.append(file);
  panel.append(group, label);
  body.append(panel);
}
const extra = node('details');
extra.append(node('summary', 'Vertiefung'));
const extraLinks = node('div');
extraLinks.className = 'v7-nav';
extra.append(extraLinks);
for (const [id, title] of Object.entries(places)) {
  const link = node('a', title);
  link.href = '#' + id;
  if (id.endsWith('Quality') || id === 'learningChains') extraLinks.append(link);
  else nav.append(link);
}
nav.append(extra);
window.addEventListener('hashchange', render);
render();
