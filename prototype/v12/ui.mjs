import { exportRun, importRun, projectRun } from './run.mjs';
import { catalog, catalogAreas } from './catalog.mjs';


import { competencyEvidence, competencyGaps } from './competency-links.mjs';
import { examProfile } from './exam.mjs';

const sections = { cases: 'Betriebsfall', exam: 'Prüfungsübung', catalog: 'Katalog', study: 'Lernpfad', framework: 'Prüfungsrahmen', debrief: 'Auswertung', save: 'Spielstand' };
const nav = document.getElementById('workshopNav');
const body = document.getElementById('viewBody');
const status = document.getElementById('workshopStatus');
const heading = document.getElementById('viewTitle');
const dayLabel = document.getElementById('workday');
let history = [];
let state = projectRun(history);
let lastWork = 'cases';
let catalogSelection;
let catalogMode = 'regular';
const responses = new Map();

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
function draftValue(task, raw) {
  const clean = raw.trim();
  if (!clean) throw new Error('Ein bearbeitetes Antwortfeld ist leer. Trage einen Wert ein oder stelle die vorherige Antwort wieder her.');
  return task.kind === 'numeric' ? Number(clean.replace(',', '.')) : clean;
}
function examDrafts() {
  return state.exam.tasks.filter(task => responses.has(task.id) && responses.get(task.id).trim() !== String(task.value ?? ''))
    .map(task => ({ domain: 'exam', action: { type: 'answer', id: task.id, value: draftValue(task, responses.get(task.id)) } }));
}
function apply(domain, action) {
  try {
    const closesExam = domain === 'exam' && (action.type === 'submit' ||
      (action.type === 'tick' && action.minutes === state.exam.remainingMinutes));
    const next = [...history, ...(closesExam ? examDrafts() : []), { domain, action }];
    const projection = projectRun(next);
    history = next;
    state = projection;
    if (closesExam || (domain === 'exam' && action.type === 'restart-attempt')) responses.clear();
    status.textContent = 'Vorgang erfasst.';
    render();
  } catch (error) {
    status.textContent = error.message;
  }
}
function renderProofs(rows) {
  if (!rows?.length) return;
  const p = panel('Belege');
  const list = node('ul');
  for (const row of rows) {
    const item = node('li');
    item.id = 'proof-' + row.id;
    item.append(node('strong', row.title ?? row.id), node('p', row.detail ?? row.text));
    list.append(item);
  }
  p.append(list);
}
function renderView(view, domain) {
  const p = panel(view.title);
  for (const line of view.summary) p.append(node('p', line));
  const controls = actions();
  for (const action of view.actions) {
    controls.append(button(action.label, () => apply(domain, action.event ?? action.id)));
  }
  p.append(controls);
  renderProofs(view.evidence);
}
function renderExam() {
  const exam = state.exam;
  renderView(exam, 'exam');
  if (Number.isFinite(exam.remainingMinutes)) {
    const p = panel('Übungszeit');
    p.append(node('p', exam.remainingMinutes + ' Minuten im Trainingsprofil'));
  }
  for (const entry of exam.pendingAssessment) {
    const p = panel(entry.title + ' · Rubrik bewerten');
    const label = node('label', 'Gesamtpunkte von ' + entry.min + ' bis ' + entry.max + ' nach Rubrik ');
    const field = Object.assign(node('input'), { type: 'number', min: entry.min, max: entry.max });
    label.append(field);
    p.append(link('Rubrik öffnen', 'debrief:' + entry.id), label, button('Bewertung übernehmen', () => {
      if (!field.value || !field.checkValidity()) return field.reportValidity();
      apply('exam', { type: entry.eventType ?? 'written-assessment', id: entry.id, value: field.valueAsNumber });
    }));
  }
  for (const task of exam.tasks ?? []) {
    const p = panel(task.title ?? task.id);
    p.append(node('p', task.prompt ?? task.question));
    const label = node('label', task.label ?? (task.kind === 'numeric' ? 'Zahlenwert' : 'Deine Antwort'));
    const field = node(task.kind === 'proof' ? 'select' : task.kind === 'text' ? 'textarea' : 'input');
    if (task.kind === 'proof') {
      field.append(Object.assign(node('option', 'Beleg auswählen'), { value: '' }));
      for (const choice of task.choices) field.append(Object.assign(node('option', choice), { value: choice }));
    }
    if (task.kind === 'text') field.maxLength = 4000;
    if (task.kind === 'numeric') field.inputMode = 'decimal';
    field.value = responses.get(task.id) ?? task.value ?? '';
    field.addEventListener('input', () => responses.set(task.id, field.value));
    label.append(field);
    p.append(label, button('Antwort erfassen', () => {
      const raw = field.value.trim();
      if (!raw) {
        status.textContent = 'Bitte eine Antwort eingeben.';
        return;
      }
      const value = draftValue(task, raw);
      apply('exam', { type: 'answer', id: task.id, value });
    }));
  }
}
function renderCatalog(proof) {
  const items = catalog[catalogMode];
  const p = panel('Lernkatalog');
  p.append(node('p', items.length + ' reguläre Aufgaben · ' + catalog.events.length + ' Katalogereignisse'));
  const modes = actions();
  for (const [mode, label] of [['regular', 'Reguläre Fragen'], ['events', 'Lernereignisse üben']]) {
    const control = button(label, () => { catalogMode = mode; catalogSelection = undefined; render(); });
    control.setAttribute('aria-pressed', String(mode === catalogMode));
    modes.append(control);
  }
  p.append(modes);
  if (!items.length) return;
  const subjects = Object.fromEntries(catalogAreas.map(({ id, label }) => [id, label]));
  const levels = { basic: 'Grundwissen', applied: 'Aufbauwissen', transfer: 'Transferwissen' };
  const grouping = item => (subjects[item.areaId] ?? item.areaId) + ' · ' + (levels[item.difficulty] ?? item.difficulty);
  const groups = [...new Set(items.map(grouping))];
  const group = Object.assign(node('select'), { ariaLabel: 'Fach und Lernstufe' });
  for (const subject of groups) group.append(Object.assign(node('option', subject), { value: subject }));
  const linkedItem = items.find(item => item.id === proof);
  group.value = linkedItem ? grouping(linkedItem) : catalogSelection ?? groups[0];
  group.addEventListener('change', () => {
    catalogSelection = group.value;
    if (proof) location.hash = 'catalog';
    else render();
  });
  p.append(group);
  const itemsForGroup = items.filter(item => grouping(item) === group.value);
  for (const task of itemsForGroup) {
    const card = panel(task.question ?? task.prompt);
    card.id = 'proof-' + task.id;
    card.append(node('p', task.context ?? ''));
    const feedback = node('p');
    feedback.setAttribute('role', 'status');
    const choices = actions();
    (task.options ?? task.answers).forEach((answer, index) => {
      choices.append(button(typeof answer === 'string' ? answer : answer.label ?? answer.text, () => {
        const correct = task.correct === index || task.correct === answer.id || answer.correct === true;
        feedback.textContent = (correct ? 'Richtig. ' : 'Prüfe deine Entscheidung. ') +
          (answer.feedback ?? task.explanation ?? '') + (catalogMode === 'events' ? ' Betriebsbezug: ' + task.companyEffect : '');
      }));
    });
    card.append(choices, feedback);
    for (const url of task.sourceUrls ?? []) card.append(Object.assign(node('a', 'Amtliche Quelle'), { href: url }));
  }
}
const levels = { basic: 'Grundwissen', applied: 'Aufbauwissen', transfer: 'Transferwissen' };
function select(label, options) {
  const box = node('label', label + ' ');
  const field = node('select');
  for (const [value, text] of options) field.append(Object.assign(node('option', text), { value }));
  box.append(field);
  return { box, field };
}
function renderStudy() {
  const { active, latest } = state.study;
  const items = new Map(catalog.regular.map(task => [task.id, task]));
  if (latest) {
    const task = items.get(latest.questionId);
    panel(latest.correct ? 'Richtig' : 'Lösung prüfen').append(node('p', task.explanation));
  }
  if (active) {
    const task = items.get(active.questionId);
    const p = panel(task.question);
    p.append(node('p', task.context));
    const controls = actions();
    task.options.forEach((option, index) => controls.append(button(option, () =>
      apply('study', { type: 'answer', id: task.id, option: index }))));
    p.append(controls);
    return;
  }
  const p = panel('Nächste Lernaufgabe wählen');
  const subject = select('Prüfungsfach', [['all', 'Alle neun Fächer'], ...catalogAreas.map(row => [row.id, row.label])]);
  const tier = select('Lernstufe', [['all', 'Alle Stufen'], ...Object.entries(levels)]);
  p.append(subject.box, tier.box);
  const controls = actions();
  for (const [mode, label] of [['rotation', 'Ohne Wiederholung üben'], ['weakness', 'Fehlerschwerpunkte üben'], ['transfer', 'Transfer üben']]) {
    controls.append(button(label, () => apply('study', { type: 'draw', subject: subject.field.value,
      tier: mode === 'transfer' ? 'transfer' : tier.field.value, mode })));
  }
  p.append(controls);
}

function renderFramework() {
  const format = panel('Amtliches Profil und verkürzte Übungszeiten');
  const profile = examProfile.official;
  format.append(node('p', 'Amtlicher Rahmen geprüft am 02.12.2026.'),
    node('p', 'WBQ Mindestzeiten je Fach: ' + profile.wbqMinimumMinutes.join(' / ') + ' Minuten.'),
    node('p', 'Schriftliche HQ: ' + profile.hqWrittenTargetMinutes.join('–') + ' Minuten als Sollrahmen, zwei gleichgewichtige Aufgaben.'),
    node('p', 'Präsentation und Fachgespräch: bis zu ' + profile.oralPrepMaximumMinutes + ' Minuten Vorbereitung, Sollhöchstdauer ' +
      profile.oralTargetMaximumMinutes + ' Minuten.'),
    node('p', examProfile.training.notes));
  for (const note of profile.notes) format.append(node('p', note));
  const sources = actions();
  for (const url of examProfile.sourceUrls) {
    const label = /__(\d+)/.exec(url)?.[1];
    sources.append(Object.assign(node('a', label ? '§ ' + label + ' WFachwPrV' : 'Anlage 1 WFachwPrV'), { href: url }));
  }
  format.append(sources);
  const items = new Map(catalog.regular.map(task => [task.id, task]));
  format.append(node('p', 'Kompetenzmatrix: ' + competencyGaps().length + ' Einträge mit fehlendem Beleg oder zweitem Kontext.'));
  for (const skill of competencyEvidence) {
    const p = panel(skill.label);
    p.append(node('p', skill.subject + ' · ' + skill.source));
    const contexts = node('ul');
    for (const entry of skill.applications) contexts.append(node('li', levels[entry.difficulty] + ' · ' + entry.taskType + ' · ' + entry.context));
    p.append(contexts);
    if (skill.example) p.append(node('p', skill.example.detail), link('Zum Betriebsfall', 'cases'));
    for (const id of skill.eventIds) {
      const reference = link('Zugeordnetes Lernereignis öffnen', 'catalog:' + id);
      reference.addEventListener('click', () => { catalogMode = 'events'; catalogSelection = undefined; });
      p.append(reference);
    }
    if (skill.questionIds.length) {
      const first = items.get(skill.questionIds[0]);
      p.append(node('p', first.context));
      const reference = link('Zugeordnete Lernfrage öffnen', 'catalog:' + first.id);
      reference.addEventListener('click', () => { catalogMode = 'regular'; catalogSelection = undefined; });
      p.append(reference);
    }
  }
}

function renderDebrief() {
  const p = panel('Prüfung und Transfer');
  const debrief = state.exam.debrief;
  if (!debrief || Array.isArray(debrief) && !debrief.length) {
    p.append(node('p', 'Die Auswertung erscheint nach der Abgabe.'), link('Zur Prüfungsübung', 'exam'));
  } else {
    for (const row of debrief) {
      const result = panel(row.title);
      result.id = 'proof-' + row.id;
      result.append(node('p', row.reason + ' · ' + row.autoPoints + ' automatisch ermittelte Punkte von ' + row.maxPoints +
        ' · ' + row.pendingPoints + ' Punkte per Rubrik'));
      for (const criterion of row.criteria) {
        result.append(node('h4', criterion.prompt), node('p', 'Deine Antwort: ' + (criterion.answer ?? 'Offen')),
          node('p', 'Musterlösung: ' + criterion.solution),
          node('p', criterion.points === null ? 'Selbst- oder Fremdbewertung bis ' + criterion.maxPoints + ' Punkte' :
            'Teilpunkte: ' + criterion.points + ' / ' + criterion.maxPoints),
          node('p', 'Transfer: ' + criterion.transfer));
        const rubric = node('ul');
        for (const item of criterion.rubric) rubric.append(node('li', item));
        result.append(rubric);
        if (criterion.feedback) result.append(node('p', criterion.feedback));
        if (criterion.calibration?.length) {
          const notes = node('details');
          notes.append(node('summary', 'Beispielantworten und Punkte'));
          for (const sample of criterion.calibration) {
            notes.append(node('p', sample.label + ' · ' + sample.points + ' Punkte · ' + sample.sample));
          }
          result.append(notes);
        }
        for (const id of criterion.proofIds) result.append(link('Beleg ' + id, 'debrief:' + id), ' ');
      }
      renderProofs(row.evidence);
    }
  }
  const comparison = state.exam.attemptComparison;
  if (comparison) {
    const attempts = panel('Zwei Prüfungsversuche vergleichen');
    const title = variant => variant === 'grunduebung' ? 'Grundübung' : 'Variante ' + variant.toUpperCase();
    attempts.append(node('p', title(comparison.previous.variant) + ' und ' + title(comparison.current.variant)));
    if (comparison.previous.variant === 'grunduebung' || comparison.current.variant === 'grunduebung') {
      attempts.append(node('p', 'Die Grundübung enthält weniger mündliche Aufgaben. Prozentwerte je Abschnitt sind Trainingswerte.'));
    }
    if (comparison.provisional) attempts.append(node('p', 'Zwischenstand mit offenen Bewertungen'));
    for (const row of comparison.rows) {
      const percent = value => value === null || value === undefined ? 'offen' : value + ' %';
      attempts.append(node('p', row.title + ' · zuvor ' + percent(row.previousPercent) + ' · jetzt ' + percent(row.currentPercent) +
        ' · Veränderung ' + (row.deltaPercent == null ? 'offen' : row.deltaPercent + ' Prozentpunkte')));
    }
  }
  if (state.cases.outcome) {
    const outcome = panel('Betriebliche Folgen');
    for (const row of state.cases.views.cases.summary) outcome.append(node('p', row));
    renderProofs(state.cases.views.cases.evidence);
  }
}

function renderSave() {
  const p = panel('Werkstattstand sichern');
  const controls = actions();
  controls.append(button('Spielstand exportieren', async () => {
    try {
      const data = await exportRun([...history, ...examDrafts(), { domain: 'session', action: lastWork }]);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      Object.assign(node('a'), { href: url, download: 'werkstatt-v12.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Spielstand exportiert.';
    } catch (error) { status.textContent = error.message; }
  }), button('Neuen Fall starten', () => {
    if (!confirm('Aktuellen Fall neu beginnen?')) return;
    history = [];
    responses.clear();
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
      responses.clear();
      state = candidate.projection;
      status.textContent = 'Spielstand wiederhergestellt.';
      const open = { exam: state.exam.active, cases: state.cases.blocked, study: Boolean(state.study.active) };
      const resume = open[state.resume] ? state.resume : Object.keys(open).find(key => open[key]) ?? state.resume ?? 'debrief';
      if (location.hash === '#' + resume) render();
      else location.hash = resume;
    } catch (error) { status.textContent = error.message; }
  });
  p.append(controls, label);
}

function render() {
  const [route, proof] = location.hash.slice(1).split(':');
  const current = Object.hasOwn(sections, route) ? route : 'cases';
  if (['cases', 'exam', 'study', 'debrief'].includes(current)) lastWork = current;
  heading.textContent = sections[current];
  dayLabel.textContent = state.cases.day ? 'Betriebstag · ' + state.cases.day : '';
  for (const tab of nav.querySelectorAll('a')) {
    if (tab.hash === '#' + current) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  body.replaceChildren();
  if (current === 'cases') renderView(state.cases.views.cases, 'cases');
  else if (current === 'exam') renderExam();
  else if (current === 'catalog') renderCatalog(proof);
  else if (current === 'study') renderStudy();
  else if (current === 'framework') renderFramework();
  else if (current === 'debrief') renderDebrief();
  else renderSave();
  if (proof) {
    const target = document.getElementById('proof-' + proof);
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    }
  }
}

for (const [route, label] of Object.entries(sections)) nav.append(link(label, route));
window.addEventListener('hashchange', render);
render();
