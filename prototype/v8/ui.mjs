import { qualitySections, renderQuality, renderLearningEvidence } from './quality-ui.mjs';
import { qualityLearningTasks } from './learning-quality.mjs';
import { caseProfile, compareInvestment, financePlan } from './finance.mjs';
import { learningTasks } from './learning.mjs';
import { defaults, exportRun, importRun, projectRun, qualityView } from './run.mjs';

const sections = { ...qualitySections, investment: 'Investition', finance: 'Liquidität', funding: 'Finanzierung', books: 'Monatsabschluss',
  bab: 'Kostenrechnung', control: 'Controlling', learning: 'Lernaufgaben', save: 'Spielstand' };
const scenarioLabels = { base: 'Reguläre Kundenzahlung', stress: 'Verzögerte Kundenzahlung' };
const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = cents => Number.isFinite(cents) ? money.format(cents / 100) : '–';
const el = (tag, text) => Object.assign(document.createElement(tag), text === undefined ? {} : { textContent: text });
const view = document.getElementById('view');
const status = document.getElementById('status');
let events = [];
let state = projectRun(events);
let shownMonth = 1;

function button(label, fn) {
  const item = el('button', label);
  item.type = 'button';
  item.onclick = fn;
  return item;
}
function apply(event, message) {
  try {
    const next = [...events, event];
    state = projectRun(next);
    events = next;
    if (event.type === 'close') shownMonth = event.month;
    status.textContent = message;
    render();
  } catch (error) {
    status.textContent = error.message;
  }
}
function panel(title) {
  const item = el('article');
  item.className = 'card panel';
  item.append(el('h3', title));
  view.append(item);
  return item;
}
function form(panel, label, handler) {
  const item = el('form');
  const submit = el('button', label);
  submit.type = 'submit';
  item.addEventListener('submit', event => { event.preventDefault(); handler(); });
  panel.append(item);
  return [item, submit];
}
function input(parent, title, value, min, max, step = 1) {
  const label = el('label', title);
  const field = el('input');
  Object.assign(field, { type: 'number', value, min, max, step, required: true });
  label.append(field);
  parent.append(label);
  return field;
}
function select(parent, title, choices, value) {
  const label = el('label', title);
  const field = el('select');
  for (const [id, label] of Object.entries(choices)) field.append(Object.assign(el('option', label), { value: id }));
  field.value = value;
  label.append(field);
  parent.append(label);
  return field;
}
function table(container, headers, rows) {
  const wrap = el('div');
  wrap.className = 'table-wrap';
  wrap.tabIndex = 0;
  const grid = el('table');
  const head = el('thead');
  const row = el('tr');
  for (const name of headers) row.append(el('th', name));
  head.append(row);
  const body = el('tbody');
  for (const values of rows) {
    const tr = el('tr');
    for (const value of values) tr.append(el('td', String(value ?? '–')));
    body.append(tr);
  }
  grid.append(head, body);
  wrap.append(grid);
  container.append(wrap);
}
function details(container, label) {
  const item = el('details');
  item.append(el('summary', label));
  container.append(item);
  return item;
}
function renderInvestment() {
  const current = state.assumptions ?? defaults;
  const p = panel('Welche Maschine passt zu den erwarteten Aufträgen?');
  p.id = 'beleg-investment';
  if (!state.committed) {
    const [f, go] = form(p, 'Annahmen bestätigen', () => apply({ type: 'assumptions', quantity: quantity.valueAsNumber,
      years: years.valueAsNumber, discountBp: Math.round(rate.valueAsNumber * 100) }, 'Investitionsannahmen bestätigt.'));
    const quantity = input(f, 'Erwartete Jahresmenge', current.quantity, 1, 10000);
    const years = input(f, 'Nutzungsdauer in Jahren', current.years, 1, 25);
    const rate = input(f, 'Kalkulationszins in %', current.discountBp / 100, 0, 100, .01);
    f.append(go);
  }
  p.append(el('p', state.assumptions ? 'Annahmen bestätigt.' : 'Vorschau mit vorgeschlagenen Annahmen.'));
  const options = Object.values(state.investment.alternatives);
  table(p, ['Alternative', 'Kapazität', 'Kosten pro Jahr', 'Kapitalwert', 'Restwert', 'Bedarf gedeckt'],
    options.map(a => [a.label ?? caseProfile.machines[a.id]?.label, a.capacityUnits, euro(a.annualCostCents),
      euro(a.capitalValueCents), euro(a.residualCents), a.capacityUnits >= current.quantity ? 'Ja' : 'Nein']));
  const recommended = [...options].filter(a => a.capacityUnits >= current.quantity)
    .sort((a, b) => b.capitalValueCents - a.capitalValueCents)[0];
  p.append(el('p', recommended ? 'Bei dieser Menge ist laut Kapitalwertvergleich die beste leistbare Alternative: ' + recommended.label :
    'Für diese Menge reicht die Kapazität keiner Alternative.'));
  p.append(el('p', 'Der erwartete Wiederverkaufswert fließt in den Vergleich ein. Die Buchwerte des Übungsfalls folgen einer linearen Abschreibung über die bestätigte Nutzungsdauer.'));
  if (location.hash.endsWith(':beleg')) {
    const d = details(p, 'Beispielbeleg · Jahresbedarf 150 Stück');
    d.open = true;
    const example = compareInvestment({ ...current, quantity: 150 });
    table(d, ['Alternative', 'Jahreskapazität', 'Bedarf gedeckt', 'Kapitalwert'], example.alternatives.map(a =>
      [a.label, a.capacityUnits, a.capacityUnits >= 150 ? 'Ja' : 'Nein', euro(a.capitalValueCents)]));
  }
  for (const option of options) {
    const d = details(p, 'Zahlungsreihe · ' + option.label);
    table(d, ['Jahr', 'Zahlungsüberschuss'], (option.paymentSeries ?? []).map((row, i) =>
      [row.year ?? i, euro(row.amountCents ?? row.netCents ?? row.cashCents ?? row)]));
  }
}
function renderFunding() {
  const p = panel('Finanzierung der Maschine');
  p.id = 'beleg-funding';
  p.append(el('p', 'Konditionen dieses Werkstattfalls. Kauf und Monatsbelege verwenden Nettobeträge.'));
  if (!state.assumptions) p.append(el('p', 'Vorschau. Bestätige unter Investition die Annahmen, um ein Angebot zu prüfen.'));
  const picked = state.proposal ?? { machine: 'compact', scenario: 'base', financing: 'loan' };
  const labels = { cash: 'Eigenmittel', loan: 'Annuitätendarlehen', lease: 'Leasing' };
  if (state.assumptions && !state.committed) {
    const [f, go] = form(p, 'Angebot prüfen', () => apply({ type: 'offer', machine: machine.value,
      scenario: scenario.value, financing: financing.value }, 'Angebot geprüft.'));
    const machine = select(f, 'Maschine', Object.fromEntries(Object.entries(caseProfile.machines).filter(([id]) => id !== 'current')
      .map(([id, value]) => [id, value.label])), picked.machine);
    const financing = select(f, 'Finanzierung', labels, picked.financing);
    const scenario = select(f, 'Kundenzahlung', scenarioLabels, picked.scenario);
    f.append(go);
  }
  const options = Object.entries(labels).map(([id, label]) => {
    const candidate = financePlan({ ...(state.assumptions ?? defaults), ...picked, financing: id });
    const offer = candidate.offer;
    return [label, euro(offer.initialPaymentCents), euro(offer.principalCents), offer.annualRateBp / 100 + ' %',
      offer.termMonths, euro(offer.schedule[0]?.paymentCents ?? offer.leaseMonthlyCents), euro(offer.totalPaymentCents), offer.security,
      id === 'lease' ? 'Vergleichsangebot · ' + candidate.reason : candidate.eligible ? 'Tragfähig' : candidate.reason];
  });
  table(p, ['Angebot', 'Sofort', 'Darlehen', 'Zins p. a.', 'Monate', 'Rate je Monat', 'Gesamt', 'Sicherheit', 'Prüfung'], options);
  if (!state.quote) return;
  const q = state.quote;
  p.append(el('p', labels[picked.financing] + ' · ' + scenarioLabels[picked.scenario] + ' · ' + q.reason));
  if (state.committed) {
    const prior = financePlan({ ...state.assumptions, machine: 'current', financing: 'cash', scenario: 'base' }).periods[0].capacityUnits;
    p.append(el('p', 'Kauf beauftragt. Kapazität pro Monat: ' + prior + ' → ' + q.periods[0].capacityUnits +
      ' Stück. Die Belege entstehen beim Monatsabschluss.'));
  }
  else if (q.eligible && picked.financing !== 'lease') p.append(button('Kauf beauftragen', () => apply({ type: 'commit' }, 'Kauf beauftragt.')));
  if (q.offer.schedule.length) {
    const d = details(p, 'Zins und Tilgung');
    table(d, ['Fällig', 'Rate', 'Zins', 'Tilgung', 'Restschuld'], q.offer.schedule.map(row =>
      [row.date, euro(row.paymentCents), euro(row.interestCents), euro(row.principalCents), euro(row.balanceCents)]));
  }
}
function renderFinance() {
  const chosen = state.proposal ?? { machine: 'compact', financing: 'loan', scenario: 'base' };
  for (const scenario of ['base', 'stress']) {
    const q = financePlan({ ...(state.assumptions ?? defaults), ...chosen, scenario });
    const p = panel(scenarioLabels[scenario]);
    if (scenario === 'stress') p.id = 'beleg-finance';
    p.append(el('p', 'Kapitalbedarf ' + euro(q.capital.totalCents) + ' · Kauf ' + euro(q.capital.purchaseCents) +
      ' · Nebenkosten ' + euro(q.capital.installationCents) + ' · Kapitalbindung ' + euro(q.capital.workingCapitalCents)));
    p.append(el('p', 'Liquiditätsreserve ' + euro(q.minimumBankCents) + ' · Tiefster Bankstand ' +
      euro(q.lowestBankCents) + ' am ' + q.lowestBankDate + ' · ' + q.reason));
    if (chosen.financing === 'lease') p.append(el('p', 'Leasingvergleich mit Einrichtungsauszahlung und Raten. Es entsteht keine Buchung oder bilanzielle Zuordnung.'));
    table(p, ['Monatsende', 'Anfangsbank', 'Einzahlungen', 'Auszahlungen', 'Endbank', 'Tiefststand', 'Ergebnis'],
      q.periods.map(row => [row.closeDate, euro(row.openingBankCents), euro(row.receiptsCents), euro(row.paymentsCents),
        euro(row.endingBankCents), euro(row.lowestBankCents) + ' · ' + row.lowestBankDate, euro(row.resultCents)]));
    for (const row of q.periods) {
      const d = details(p, 'Zahlungstermine · ' + row.closeDate);
      table(d, ['Datum', 'Beleg', 'Vorgang', 'Betrag'], row.transactions.map(item =>
        [item.date, item.id, transactionLabels[item.kind] ?? item.kind, euro(item.amountCents)]));
    }
  }
}
const transactionLabels = { 'loan-draw': 'Darlehensauszahlung', 'asset-pay': 'Maschinenkauf', 'customer-pay': 'Kundeneingang',
  'order-cost': 'Auftragskosten', overhead: 'Werkstattkosten', 'loan-service': 'Darlehensrate', 'lease-pay': 'Leasingrate', 'lease-setup': 'Einrichtung beim Leasing' };

function renderLearning() {
  const p = panel(state.learning.title);
  for (const line of state.learning.summary) p.append(el('p', line));
  for (const choice of state.learning.actions) p.append(button(choice.label, () =>
    apply({ type: 'learn', action: choice.id }, 'Fallentscheidung ausgewertet.')));
  for (const evidence of state.learning.evidence) {
    const row = el('p', evidence.title + ' · ' + evidence.detail + ' ');
    row.append(Object.assign(el('a', 'Zum Fallbeleg'), { href: '#' + evidence.proof + ':beleg-' + (evidence.example ?? '') }));
    p.append(row);
  }
  const top = qualityView(state).learning;
  const extra = panel(top.title);
  for (const line of top.summary) extra.append(el('p', line));
  for (const choice of top.actions) extra.append(button(choice.label, () =>
    apply({ type: 'quality-learn', action: choice.id }, 'Fallentscheidung ausgewertet.')));
  for (const evidence of top.evidence) {
    const row = el('p', evidence.title + ' · ' + evidence.detail + ' ');
    row.append(Object.assign(el('a', 'Zum Fallbeleg'), { href: '#' + evidence.proof + ':beleg-' + (evidence.example ?? '') }));
    extra.append(row);
  }
  for (const task of [...learningTasks, ...qualityLearningTasks]) {
    const p = panel(task.question);
    p.append(el('p', task.area + ' · ' + task.level));
    const feedback = el('p');
    feedback.setAttribute('role', 'status');
    for (const [i, answer] of task.answers.entries()) p.append(button(answer.label, () => {
      feedback.textContent = (i === task.correct ? 'Richtig. ' : 'Prüfe deine Entscheidung. ') + answer.feedback + ' ';
      feedback.append(Object.assign(el('a', 'Zum Fallbeleg'), { href: '#' + task.proof + ':beleg' + (task.example ? '-' + task.example : '') }));
    }));
    p.append(feedback);
  }
}
function renderSave() {
  const p = panel('Werkstattstand sichern');
  p.append(button('Spielstand exportieren', async () => {
    try {
      const url = URL.createObjectURL(new Blob([await exportRun(events)], { type: 'application/json' }));
      Object.assign(el('a'), { href: url, download: 'werkstatt-v8.json' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Spielstand exportiert.';
    } catch (error) { status.textContent = error.message; }
  }));
  const label = el('label', 'Spielstand laden');
  const file = Object.assign(el('input'), { type: 'file', accept: '.json,application/json' });
  label.append(file);
  p.append(label);
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    file.value = '';
    if (!selected) return;
    const before = events;
    try {
      const loaded = await importRun(await selected.text());
      if (before !== events) throw new Error('Der Spielstand hat sich während des Imports verändert.');
      events = loaded.events;
      state = loaded.projection;
      shownMonth = state.elapsed || 1;
      status.textContent = 'Spielstand wiederhergestellt.';
      render();
    } catch (error) { status.textContent = error.message; }
  });
  p.append(button('Neuen Fall starten', () => {
    if (!confirm('Den aktuellen Werkstattstand durch einen neuen Fall ersetzen?')) return;
    events = [];
    state = projectRun(events);
    shownMonth = 1;
    status.textContent = 'Neuer Fall gestartet.';
    render();
  }));
}
const views = { investment: renderInvestment, funding: renderFunding, finance: renderFinance,
  books: renderBooks, bab: renderBab, control: renderControl, learning: renderLearning, save: renderSave };
function render() {
  const [route, marker] = location.hash.slice(1).split(':');
  const active = Object.hasOwn(sections, route) ? route : 'investment';
  document.getElementById('heading').textContent = sections[active];
  if (Object.hasOwn(qualitySections, active)) advanced.open = true;
  for (const link of document.querySelectorAll('#nav a')) {
    if (link.hash === '#' + active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  view.replaceChildren();
  if (Object.hasOwn(qualitySections, active)) {
    const api = { el, euro, panel, details, table, form, select, button, apply };
    renderQuality(active, qualityView(state), state, api);
    if (marker?.startsWith('beleg-')) renderLearningEvidence(active, marker.slice(6), api);
    const first = view.firstElementChild;
    if (first) first.id = 'beleg-' + active;
  } else views[active]();
  if (marker?.startsWith('beleg')) {
    const specific = marker.startsWith('beleg-') ? document.getElementById('beleg-' + active + '-' + marker.slice(6)) : null;
    const reference = specific ?? document.getElementById('beleg-' + active);
    if (reference) {
      reference.tabIndex = -1;
      reference.focus({ preventScroll: true });
      reference.scrollIntoView({ block: 'center' });
    }
  }
}
const navigation = document.getElementById('nav');
for (const [id, name] of Object.entries(sections).filter(([id]) => !Object.hasOwn(qualitySections, id))) {
  navigation.append(Object.assign(el('a', name), { href: '#' + id }));
}
const advanced = details(navigation, 'Vertiefung');
const advancedLinks = el('nav');
advancedLinks.setAttribute('aria-label', 'Vertiefungsbereiche');
advanced.append(advancedLinks);
for (const [id, name] of Object.entries(qualitySections)) {
  advancedLinks.append(Object.assign(el('a', name), { href: '#' + id }));
}
window.addEventListener('hashchange', render);
render();

function monthSelector(p) {
  const row = el('div');
  row.className = 'actions';
  select(row, 'Monat', Object.fromEntries(state.books.months.map(m => [m.month, m.closeDate])), shownMonth)
    .addEventListener('change', event => { shownMonth = Number(event.target.value); render(); });
  p.append(row);
  return state.books.months.find(m => m.month === shownMonth) ?? state.books.months.at(-1);
}
function renderBooks() {
  const p = panel('Vom Beleg zum Monatsabschluss');
  if (!state.committed) { p.append(el('p', 'Beauftrage zuerst einen tragfähigen Kauf.')); return; }
  if (state.elapsed < 6) p.append(button('Monat ' + (state.elapsed + 1) + ' abschließen', () =>
    apply({ type: 'close', month: state.elapsed + 1 }, 'Monatsabschluss durchgeführt.')));
  if (!state.elapsed) return;
  p.append(el('p', 'Alle Beträge im Fall ohne Umsatzsteuer. Aufträge sind am Rechnungstag vollständig geliefert und abgenommen.'));
  table(p, ['Monatsende', 'Bank', 'Forderungen', 'Darlehen', 'Maschinenwert', 'Ergebnis'], state.books.months.map(m =>
    [m.closeDate, euro(m.bankCents), euro(m.receivablesCents), euro(m.debtCents), euro(m.assetCents), euro(m.resultCents)]));
  const m = monthSelector(p);
  p.append(el('p', 'Bank, Darlehen, Anlage, Ergebnis und Buchungssaldo sind abgestimmt.'));
  table(p, ['Beleg', 'Datum', 'Vorgang', 'Soll', 'Haben', 'Betrag'], m.ledger.map(e =>
    [e.id, e.date, e.label, e.debit, e.credit, euro(e.amount)]));
}
function renderBab() {
  const p = panel('Betriebsabrechnungsbogen');
  p.id = 'beleg-bab';
  if (!state.elapsed) {
    const [f, go] = form(p, 'Verteilung bestätigen', () => apply({ type: 'drivers',
      machine: [ma.valueAsNumber, mb.valueAsNumber], area: [aa.valueAsNumber, ab.valueAsNumber] }, 'Bezugsgrößen bestätigt.'));
    const ma = input(f, 'Maschinenzeitanteil Winkel', state.drivers.machine[0], 1, 10000);
    const mb = input(f, 'Maschinenzeitanteil Grundplatten', state.drivers.machine[1], 1, 10000);
    const aa = input(f, 'Flächenanteil Winkel', state.drivers.area[0], 1, 10000);
    const ab = input(f, 'Flächenanteil Grundplatten', state.drivers.area[1], 1, 10000);
    f.append(go);
    p.append(el('p', 'Die Vorschläge sind Anteile für die Verteilung. Beträge und Stückkosten erscheinen nach dem Monatsabschluss.'));
    const d = details(p, 'Beispielbeleg · BAB Januar');
    const m = learningExample().books.months[0];
    table(d, ['Beleg', 'Pool', 'Istbetrag', 'Winkel', 'Grundplatten'], m.bab.pools.map(r =>
      ['WERK-1 / AFA-1', r.name, euro(r.cents), ...r.cuts.map(euro)]));
    if (location.hash.endsWith(':beleg')) d.open = true;
    return;
  }
  const m = monthSelector(p);
  table(p, ['Kostenstelle', 'Kostenart', 'Treiber', 'Planbetrag', 'Istbetrag', 'Plan je Anteil', 'Ist je Anteil', 'Winkel', 'Grundplatten', 'Verteilte Restcent'],
    m.bab.pools.map(r => [r.name, r.nature, r.basis, euro(r.planCents), euro(r.cents), euro(r.planRate),
      euro(r.actualRate), ...r.cuts.map(euro), r.remainder]));
  p.append(el('p', 'Ist-Pool ' + euro(m.bab.poolTotalCents) + ' · Zugeordnet ' + euro(m.bab.allocatedCents) +
    ' · Offener Rest ' + euro(m.bab.poolTotalCents - m.bab.allocatedCents)));
  table(p, ['Auftrag', 'Menge', 'Direktkosten', 'Gemeinkosten', 'Stückkosten', 'Deckungsbeitrag'], m.bab.jobs.map(j =>
    [j.id + ' · ' + j.article, j.quantity, euro(j.direct), euro(j.overheadCents), euro(j.unitCents), euro(j.contributionCents)]));
}
function renderControl() {
  const p = panel('Soll und Ist vergleichen');
  p.id = 'beleg-control';
  const targets = state.targets;
  if (!state.elapsed) {
    const [f, go] = form(p, 'Sollwerte übernehmen', () => apply({ type: 'targets',
      bankCents: Math.round(bank.valueAsNumber * 100), contributionCents: Math.round(db.valueAsNumber * 100),
      utilizationPct: utilization.valueAsNumber }, 'Sollwerte gesetzt.'));
    const bank = input(f, 'Bank mindestens in €', targets.bankCents / 100, 0, 10000000, .01);
    const db = input(f, 'Deckungsbeitrag in €', targets.contributionCents / 100, 0, 10000000, .01);
    const utilization = input(f, 'Auslastung in %', targets.utilizationPct, 0, 100);
    f.append(go);
    p.append(el('p', 'Die Auswertung erscheint nach dem ersten Monatsabschluss.'));
    renderControlExample(p);
    return;
  }
  if (!(state.measureMonth === 2 && state.elapsed >= 2) && location.hash.endsWith(':beleg')) renderControlExample(p);
  p.append(el('p', 'Sollwerte · Bank ' + euro(targets.bankCents) + ' · DB ' + euro(targets.contributionCents) +
    ' · Auslastung ' + targets.utilizationPct + ' %'));
  table(p, ['Monat', 'Bank Ist / Abweichung', 'DB Ist / Abweichung', 'Auslastung Ist / Abweichung', 'Treiber'],
    state.books.months.map(m => [m.closeDate, euro(m.bankCents) + ' / ' + euro(m.bankCents - targets.bankCents),
      euro(m.bab.contributionCents) + ' / ' + euro(m.bab.contributionCents - targets.contributionCents),
      m.utilizationPct + ' % / ' + (m.utilizationPct - targets.utilizationPct) + ' pp',
      m.bab.jobs.map(j => j.id + ' ' + j.quantity + ' Stk.').join(', ') + ' · offene Forderungen ' + euro(m.receivablesCents) +
      ' · Kapazität ' + m.bab.capacity + ' Stk. · Werkstattbeleg WERK-' + m.month]));
  if (!state.measureMonth && state.elapsed < 6) {
    p.append(button('Rüst- und Energieverbrauch ab Folgemonat senken', () =>
      apply({ type: 'measure', month: state.elapsed + 1 }, 'Maßnahme für den nächsten Monat geplant.')));
  }
  if (state.measureMonth) p.append(el('p', 'Maßnahme ab Monat ' + state.measureMonth + '. Andere Planannahmen bleiben für den Vergleich gleich.'));
  if (state.elapsed >= (state.measureMonth ?? Infinity)) table(p, ['Monat', 'Bank ohne / mit Maßnahme', 'Ergebnis ohne / mit Maßnahme', 'Ersparnis'],
    state.books.months.slice(state.measureMonth - 1).map(m => {
      const base = state.baseline.months[m.month - 1];
      return [m.closeDate, euro(base.bankCents) + ' / ' + euro(m.bankCents), euro(base.resultCents) + ' / ' + euro(m.resultCents), euro(m.reduction)];
    }));
}

function learningExample() {
  const { quantity, years, discountBp } = defaults;
  return projectRun([
    { type: 'assumptions', quantity, years, discountBp },
    { type: 'offer', machine: 'compact', financing: 'loan', scenario: 'base' },
    { type: 'commit' }, { type: 'close', month: 1 }, { type: 'measure', month: 2 }, { type: 'close', month: 2 },
  ]);
}

function renderControlExample(p) {
    const d = details(p, 'Beispielbeleg · Werkstattkosten Februar');
    const example = learningExample();
    const m = example.books.months[1];
    const base = example.baseline.months[1];
    table(d, ['Datum', 'Beleg', 'Kosten ohne Maßnahme', 'Kosten mit Maßnahme', 'Bankwirkung'],
      [[m.closeDate, 'WERK-2', euro(base.ledger.find(e => e.id === 'WERK-2').amount),
        euro(m.ledger.find(e => e.id === 'WERK-2').amount), euro(m.bankCents - base.bankCents)]]);
    if (location.hash.endsWith(':beleg')) d.open = true;
}
