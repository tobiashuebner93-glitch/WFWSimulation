import { leadershipQualityScenario, leadershipScenario } from './leadership-cycle.mjs';
import { organizationCases, organizationEvent } from './organization.mjs';
import { LEGAL_FORM_CASES, LEGAL_FORM_QUALITY_CASES } from './legal-forms.mjs';
import { assessLeadershipAnswer, leadershipLearning, qualificationSource } from './leadership-learning.mjs';
import { exportLeadershipRun, importLeadershipRun, projectLeadershipRun } from './leadership-run.mjs';

const byId = id => document.getElementById(id);
const announcements = byId('leadershipStatus');
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const describe = (value, unit) => value === null || value === undefined ? '—' :
  unit === 'ct' ? euro.format(value / 100) : number.format(value) + ' ' + unit;
let events = [];
let state = projectLeadershipRun(events);
let organizationId = organizationCases[0].id;

function element(tag, value) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
}
function card(parent, heading) {
  const section = element('article');
  section.className = 'card panel v6-card';
  section.append(element('h3', heading));
  parent.append(section);
  return section;
}
function button(parent, label, action, disabled = false) {
  const node = element('button', label);
  node.type = 'button';
  node.disabled = disabled;
  node.addEventListener('click', action);
  parent.append(node);
}
function options(parent, label, values, current, action) {
  const wrapper = element('label', label + ' ');
  const select = element('select');
  for (const [id, title] of values) select.add(new Option(title, id));
  select.value = current;
  select.addEventListener('change', () => action(select.value));
  wrapper.append(select);
  parent.append(wrapper);
}
function append(domain, event, render, errors) {
  const candidate = [...events, { domain, event }];
  try {
    const next = projectLeadershipRun(candidate);
    events = candidate;
    state = next;
    render();
  } catch (error) {
    errors.textContent = error.message;
  }
}
function status(parent) {
  const node = element('p');
  node.setAttribute('role', 'status');
  parent.append(node);
  return node;
}

function renderCycle() {
  const root = byId('cycleContent');
  root.replaceChildren();
  const { currentPeriod: period, cycles, stage, complete } = state.cycle;
  const scenario = state.cycle.horizon === 6 ? leadershipQualityScenario : leadershipScenario;
  const panel = card(root, complete ? scenario.periods.length + ' Führungszyklen abgeschlossen' : 'Monat ' + period);
  const assumptions = element('details');
  assumptions.append(element('summary', 'Ausgangsdaten der Übung'), element('p', scenario.assumptions));
  panel.append(assumptions);
  const errors = status(panel);
  const apply = event => append('cycle', event, renderCycle, errors);
  if (!cycles.length && scenario === leadershipScenario) {
    button(panel, 'Sechs Monate vergleichen', () => apply({ type: 'configure', horizon: 6 }));
  }
  if (stage === 'plan') {
    for (const [choiceId, choice] of Object.entries(scenario.choices)) {
      panel.append(element('p', choice.owner + ' · ' + choice.measure + ' · Ziel: ' + choice.target));
      button(panel, choice.title, () => apply({ type: 'plan', period, choiceId }));
    }
  } else if (stage === 'close') button(panel, 'Monat abschließen', () => apply({ type: 'close', period }));
  else if (stage === 'review') {
    const hypotheses = Object.entries(scenario.hypotheses ?? {});
    let hypothesisId = hypotheses[0]?.[0];
    if (hypotheses.length) {
      options(panel, 'Ursachenhypothese', hypotheses.map(([id, value]) => [id, value.title]),
        hypothesisId, id => { hypothesisId = id; });
    }
    for (const [followUpId, followUp] of Object.entries(scenario.followUps)) {
      button(panel, followUp.title, () => apply({ type: 'review', period, followUpId, ...(hypothesisId ? { hypothesisId } : {}) }));
    }
  }
  for (const cycle of [...cycles].reverse()) {
    const proof = card(root, cycle.period + ' · ' + cycle.planRef);
    proof.append(element('p', 'Ziel: ' + cycle.target + ' · Maßnahme: ' + cycle.measure + ' · Zuständig: ' + cycle.owner));
    if (cycle.followUp) {
      proof.append(element('p', 'Folgeentscheidung: ' + cycle.followUp.title + ' · Zuständig: ' + cycle.followUp.owner +
        ' · Beleg ' + cycle.followUp.ref + ' aus ' + cycle.followUp.basedOn));
    }
    if (cycle.hypothesis) {
      proof.append(element('p', cycle.hypothesis.title + ' · ' + cycle.hypothesis.finding + ' · ' +
        [cycle.hypothesis.ref, ...cycle.hypothesis.sources].join(' · ')));
    }
    if (cycle.tradeoff) {
      proof.append(element('p', cycle.tradeoff.ref + ' · Vorteil Terminpriorität: ' +
        describe(cycle.tradeoff.deliveryAdvantage, 'pp') + ' Termintreue. Vorteil Zusatzprüfung: ' +
        describe(cycle.tradeoff.qualityAdvantage, 'pp') + ' weniger Nacharbeit.'));
    }
    if (cycle.comparison) {
      const mode = cycle.comparison.mode === 'control' ? 'Kontrolllauf' : 'Planänderung';
      const deltas = Object.entries(cycle.comparison.deltas).map(([id, delta]) =>
        scenario.kpis[id].title + ' ' + describe(delta, scenario.kpis[id].unit === '%' ? 'pp' : scenario.kpis[id].unit));
      proof.append(element('p', mode + ' · ' + cycle.comparison.ref + ' · ' + cycle.comparison.basedOn + ' · ' + deltas.join(' · ')));
      const comparison = element('details');
      comparison.append(element('summary', 'Ausgangsplan und Vergleichsbelege'));
      for (const [id, control] of Object.entries(cycle.comparison.baseline)) {
        const rule = scenario.kpis[id];
        comparison.append(element('p', rule.title + ' · Ausgangsplan: ' + describe(control, rule.unit) +
          ' · Ist: ' + describe(cycle.comparison.actual[id], rule.unit) +
          ' · ' + cycle.comparison.sources[id].join(' · ')));
      }
      proof.append(comparison);
    }
    for (const diagnostic of Object.values(cycle.diagnostics ?? {})) {
      proof.append(element('p', diagnostic.text + ' · ' + diagnostic.sources.join(' · ')));
    }
    if (cycle.evidence) {
      const details = element('details');
      details.append(element('summary', 'Ist-Beleg ' + cycle.evidence.id));
      for (const [id, refs] of Object.entries(cycle.evidence.sources)) {
        details.append(element('p', leadershipScenario.kpis[id].title + ' · ' + refs.join(' · ')));
      }
      const inputs = cycle.evidence.inputs;
      details.append(element('p', inputs.usedHours + ' / ' + inputs.availableHours + ' belegte / verfügbare Stunden · ' +
        inputs.onTimeOrders + ' / ' + inputs.dueOrders + ' pünktliche / fällige Aufträge · ' +
        inputs.reworkedOrders + ' / ' + inputs.inspectedOrders + ' Nacharbeiten / geprüfte Aufträge · ' +
        describe(inputs.costCents, 'ct') + ' Maßnahmenkosten'));
      proof.append(details);
    }
    const scroll = element('div');
    scroll.className = 'v6-scroll';
    const table = element('table');
    table.className = 'v6-kpis';
    const head = element('tr');
    for (const label of ['Kennzahl', 'Plan', 'Ist', 'Abweichung']) head.append(element('th', label));
    table.createTHead().append(head);
    const rows = table.createTBody();
    for (const [id, rule] of Object.entries(leadershipScenario.kpis)) {
      const row = element('tr');
      const metric = element('th', rule.title);
      metric.scope = 'row';
      metric.append(element('small', ' · ' + rule.formula + ' · ' + rule.source));
      row.append(metric, element('td', describe(cycle.plan[id], rule.unit)),
        element('td', describe(cycle.actual?.[id], rule.unit)),
        element('td', describe(cycle.variances?.[id], rule.unit === '%' ? 'pp' : rule.unit)));
      rows.append(row);
    }
    scroll.append(table);
    proof.append(scroll);
  }
}

function renderOrganization() {
  const root = byId('organizationContent');
  root.replaceChildren();
  options(root, 'Fall auswählen', organizationCases.map(item => [item.id, item.title]), organizationId, id => {
    organizationId = id;
    renderOrganization();
  });
  const selected = organizationCases.find(item => item.id === organizationId);
  const current = state.organization[selected.id];
  const panel = card(root, selected.title);
  panel.append(element('p', selected.context));
  for (const item of current.summary) panel.append(element('p', item));
  const errors = status(panel);
  for (const action of current.actions) {
    button(panel, action.label, () => append('organization:' + selected.id,
      organizationEvent(action.id), renderOrganization, errors));
  }
  const list = element('ul');
  for (const proof of current.evidence) list.append(element('li', proof.id + ' · ' + proof.title + ' · ' + proof.detail));
  if (current.evidence.length) panel.append(list);
}

function renderForms() {
  const root = byId('formsContent');
  root.replaceChildren();
  const cases = [...LEGAL_FORM_CASES, ...LEGAL_FORM_QUALITY_CASES];
  const comparisons = [
    ['organvertrag', 'Vergleich · Maschinenmiete vom Vorstandsmitglied'],
    ['materialbestellung', 'Vergleich · Materialbestellung beim unabhängigen Händler'],
  ];
  for (const [id, title] of comparisons) {
    const panel = card(root, title);
    const list = element('ul');
    for (const item of cases.filter(row => row.comparison === id)) {
      const line = element('li');
      const form = LEGAL_FORM_CASES.find(row => row.id === item.formId);
      const link = element('a', form.title.split(' · ')[0] + ' · ' + item.evidenceId);
      link.href = '#legal-' + item.id;
      const evidence = state.forms.entries.filter(entry => entry.caseId === item.id);
      line.append(link, element('p', evidence.length ? evidence.map(entry => entry.feedback).join(' ') : 'Entscheidung offen.'));
      list.append(line);
    }
    panel.append(list);
  }
  for (const item of cases) {
    const form = item.formId ? LEGAL_FORM_CASES.find(row => row.id === item.formId) : item;
    const panel = card(root, item.formId ? form.title.split(' · ')[0] + ' · ' + item.title : item.title);
    panel.id = 'legal-' + item.id;
    panel.append(element('p', item.scenario), element('p', 'Haftung · ' + form.liability),
      element('p', 'Vertretung · ' + form.representation));
    if (item.formation) panel.append(element('p', 'Kapital und Gründung · ' + item.formation));
    const sources = element('ul');
    for (const source of item.sources) {
      const link = element('a', source.label);
      link.href = source.url;
      const line = element('li');
      line.append(link);
      sources.append(line);
    }
    panel.append(sources);
    const errors = status(panel);
    const entries = state.forms.entries.filter(entry => entry.caseId === item.id);
    for (const option of item.options) {
      button(panel, option.label, () => append('forms', { caseId: item.id, optionId: option.id }, renderForms, errors),
        entries.some(entry => entry.optionId === option.id));
    }
    for (const entry of entries) panel.append(element('p', (entry.allowed ? 'Zulässig · ' : 'Abgewiesen · ') + entry.evidenceId + ' · ' + entry.feedback));
  }
}
function renderLearning() {
  const root = byId('learningContent');
  const source = element('a', 'WBQ-Prüfungsrahmen');
  source.href = qualificationSource;
  root.append(source);
  for (const item of leadershipLearning) {
    const panel = card(root, item.question);
    panel.append(element('p', item.level + ' · ' + item.area));
    const refs = item.id === 'L6-T4' ? [
      { title: 'QS-622 · Rückmeldung', organizationId: 'feedback' },
      { title: 'PE-623 · Kursnachweis', organizationId: 'training' },
    ] : [{ title: item.proofLabel ? item.proof + ' · ' + item.proofLabel : item.proof, organizationId: item.organizationId }];
    const appendReferences = parent => {
      for (const [index, ref] of refs.entries()) {
        if (index) parent.append(' · ');
        const link = element('a', ref.title);
        link.href = item.link;
        if (ref.organizationId) link.addEventListener('click', () => {
          organizationId = ref.organizationId;
          renderOrganization();
        });
        parent.append(link);
      }
    };
    const evidence = element('p');
    appendReferences(evidence);
    panel.append(evidence);
    const feedback = status(panel);
    for (const [index, [label]] of item.answers.entries()) {
      button(panel, label, () => {
        const answer = assessLeadershipAnswer(item.id, index);
        feedback.textContent = (answer.correct ? 'Richtig. ' : 'Prüfe den Fallbeleg. ') + answer.feedback;
        if (!answer.correct) {
          feedback.append(' ');
          appendReferences(feedback);
        }
      });
    }
  }
}
function render() {
  renderCycle();
  renderOrganization();
  renderForms();
}
byId('leadershipReset').addEventListener('click', () => {
  events = [];
  state = projectLeadershipRun(events);
  render();
  announcements.textContent = 'Fälle neu begonnen.';
});
byId('leadershipSave').addEventListener('click', async () => {
  try {
    const text = await exportLeadershipRun(events);
    const href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href, download: 'werkstatt-v6.json' }).click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    announcements.textContent = 'Spielstand exportiert.';
  } catch (error) { announcements.textContent = error.message; }
});
byId('leadershipLoad').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const previous = events;
  try {
    const candidate = await importLeadershipRun(await file.text());
    if (previous !== events) throw new Error('Der Spielstand wurde während des Imports geändert.');
    events = candidate.events;
    state = candidate.projection;
    render();
    announcements.textContent = 'Spielstand wiederhergestellt.';
  } catch (error) { announcements.textContent = error.message; }
});
render();
renderLearning();
