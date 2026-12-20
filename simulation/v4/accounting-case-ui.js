import { defaultCostInputs } from './accounting-case.js';
import { advanceOrderRun, createOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';
import { createAccountingOrderSave, restoreAccountingOrderSave } from './v4-accounting-order-save.js';
import { createCloseTrace } from './v4-accounting-close-trace.js';

const byId = id => document.getElementById(id);
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const amount = cents => euro.format(cents / 100);
let costInputs = defaultCostInputs;
let orderRun = createOrderRun('payment');
let busy = false;
const costFields = ['pool', 'productionMinutes', 'orderMinutes'];
const caseStorageKey = 'wfwsimulation.v4.accounting-order.save';
const stageLabels = [
  'Material annehmen', 'Lieferantenrechnung erfassen', 'Lieferantenrechnung bezahlen',
  'Material entnehmen und Werkstattkosten verrechnen', 'Fertigung abschließen', 'Ware versenden',
  'Kundenrechnung erstellen', 'Zahlungstag verarbeiten', 'Januar abschließen',
];

function facts(element, rows) {
  element.replaceChildren(...rows.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    return row;
  }));
}

function readCostInputs() {
  return {
    poolCents: Math.round(byId('pool').valueAsNumber * 100),
    productionMinutes: byId('productionMinutes').valueAsNumber,
    orderMinutes: byId('orderMinutes').valueAsNumber,
  };
}

function linkToEntry(id, label = id) {
  const link = document.createElement('a');
  link.href = `#beleg-${id}`;
  link.textContent = label;
  return link;
}

function renderCloseTrace(view) {
  const trace = createCloseTrace(view);
  const target = byId('closeTrace');
  const history = byId('correctionHistory');
  target.replaceChildren();
  history.replaceChildren();
  if (!trace) return;
  for (const figure of trace.figures) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `${figure.label} · ${amount(figure.totalCents)}`;
    details.append(summary);
    const list = document.createElement('ul');
    for (const line of figure.lines) {
      const item = document.createElement('li');
      item.append(linkToEntry(line.id), ` · Periode ${line.period} · ${line.account} · ${line.cents > 0 ? 'Soll' : 'Haben'} ${amount(Math.abs(line.cents))} · Beitrag ${amount(line.contributionCents)}`);
      for (const reference of line.references) {
        item.append(' · Quelle ', linkToEntry(reference));
      }
      if (line.id === 'WK-01') item.append(` · Werkstattkostenpool ${amount(trace.bab.poolCents)} · Auftrag A-01 ${amount(trace.bab.orderCents)}`);
      list.append(item);
    }
    details.append(list);
    if (!figure.lines.length) details.append('Keine Buchungszeilen für diesen Wert.');
    target.append(details);
  }
  if (!trace.history) return;
  const correction = trace.history;
  const effects = document.createElement('p');
  effects.textContent = `Periode ${correction.period}. Forderung im Januarabschluss: ${amount(correction.before)}. Forderung nach den Februar-Buchungen: ${amount(correction.after)}. Bankbewegung: ${amount(correction.bankMovementCents)}. Ergebniswirkung im Februar: ${amount(correction.resultEffectCents)}.`;
  history.append(effects);
  for (const entry of correction.entries) {
    const row = document.createElement('p');
    row.append(entry.date, ' · ', linkToEntry(entry.id, entry.description));
    for (const reference of entry.references) row.append(' · Bezug ', linkToEntry(reference));
    history.append(row);
  }
}

function render() {
  const step = orderRun.actions.length;
  const view = projectOrderRun(orderRun);
  byId('scenario').disabled = busy || step > 0;
  byId('costInputs').disabled = busy || step > 0;
  const nextStage = view.selection.shouldDefault && step === 7 ? 'Januar abschließen'
    : view.selection.shouldDefault && step === 8 ? 'Endgültigen Ausfall im Februar erfassen' : stageLabels[step];
  byId('advance').textContent = nextStage ?? 'Auftrag abgeschlossen';
  byId('advance').disabled = busy || step === operations.length;
  for (const id of ['reset', 'saveCase', 'loadCase']) byId(id).disabled = busy;
  byId('progress').textContent = step === 6 ? 'Ware versandt. Du kannst jetzt vor der Kundenrechnung speichern.'
    : step < 7 ? `Schritt ${step} von ${operations.length}`
    : `Rechnungsfälligkeit: ${view.dueDate}. ${step < (view.selection.shouldDefault ? 9 : 8) ? 'Forderung offen.' : view.selection.shouldDefault
      ? `Ausfall verarbeitet am ${view.terminalDate}. Der Januarabschluss behält die offene Forderung.`
      : `Zahlung erfasst am ${view.terminalDate}.`}`;
  facts(byId('balances'), Object.entries(view.balance).map(([account, cents]) => [
    account, `${amount(Math.abs(cents))}${cents ? cents > 0 ? ' Soll' : ' Haben' : ''}`,
  ]));
  const bab = view.bab;
  facts(byId('bab'), [
    ['Hilfskostenstelle Werkstatt', amount(bab.poolCents)],
    ['Hauptkostenstelle Fertigung', amount(bab.productionCents)],
    ['Hauptkostenstelle Verwaltung', amount(bab.administrationCents)],
    ['Fertigungskosten für diesen Auftrag', amount(bab.orderCents)],
    ['Übrige Fertigungskosten', amount(bab.otherProductionCents)],
    ['Herstellkosten einschließlich Material', amount(bab.finishedCostCents)],
    ['Abweichung vom Kostenplan (30,00 €)', amount(bab.finishedCostCents - 3000)],
  ]);
  facts(byId('materialStock'), view.stock.map(item => [
    'Stahl', item.pendingQuantity
      ? `${item.quantity} ${item.unit} · Bewertung offen` : `${item.quantity} ${item.unit} · ${amount(item.valueCents)} Lagerwert`,
  ]));
  const receipt = orderRun.actions.find(action => action.operation === 'receive')?.evidence[0];
  const visibleEntries = [...view.entries];
  if (receipt) visibleEntries.splice(1, 0, {
    id: receipt.id, date: receipt.date, description: `Wareneingang: ${receipt.material.quantity} ${receipt.material.unit} Stahl`,
    lines: [],
  });
  byId('journal').replaceChildren(...visibleEntries.map(entry => {
    const item = document.createElement('article');
    item.id = `beleg-${entry.id}`;
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    title.textContent = `${entry.date} · ${entry.id} · ${entry.description}`;
    detail.textContent = entry.lines.length ? entry.lines.map(([account, cents]) =>
      `${cents > 0 ? 'Soll' : 'Haben'} ${account} ${amount(Math.abs(cents))}`).join(' · ')
      : 'Die Menge ist erfasst. Die Bewertung erfolgt mit dem Lieferantenbeleg.';
    item.className = 'callout';
    item.append(title, detail);
    return item;
  }));
  const close = view.january;
  facts(byId('closing'), close ? [
    ['Stichtag', close.date], ['Aktiva', amount(close.assets)],
    ['Passiva einschließlich Ergebnis', amount(close.capitalAndLiabilities)],
    ['Monatsergebnis', amount(close.result)], ['Offene Forderungen', amount(close.receivable)],
    ['Bank', amount(close.bank)], ['Bankveränderung', amount(close.cashChange)],
  ] : [['Status', 'Noch offen']]);
  renderCloseTrace(view);
}

byId('advance').addEventListener('click', () => {
  if (busy) return;
  if (!costFields.every(id => byId(id).reportValidity())) return;
  const step = orderRun.actions.length;
  if (step === 0) orderRun = createOrderRun(byId('scenario').value, readCostInputs());
  if (step < operations.length) {
    orderRun = advanceOrderRun(orderRun, operations[step]);
    render();
  }
});
function previewOrder() {
  if (busy) return;
  if (!costFields.every(id => byId(id).validity.valid)) return;
  costInputs = readCostInputs();
  orderRun = createOrderRun(byId('scenario').value, costInputs);
  render();
}
byId('reset').addEventListener('click', () => {
  if (busy) return;
  byId('costInputs').disabled = false;
  previewOrder();
});
byId('saveCase').addEventListener('click', async () => {
  if (busy || !costFields.every(id => byId(id).reportValidity())) return;
  const snapshot = orderRun.actions.length ? orderRun : createOrderRun(byId('scenario').value, readCostInputs());
  busy = true;
  render();
  try {
    const saved = await createAccountingOrderSave(snapshot);
    localStorage.setItem(caseStorageKey, JSON.stringify(saved));
    byId('saveStatus').textContent = 'Auftrag und Finanzstand in diesem Browser gespeichert.';
  } catch {
    byId('saveStatus').textContent = 'Der Browser konnte die Übung nicht speichern.';
  } finally { busy = false; render(); }
});
byId('loadCase').addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  render();
  try {
    const text = localStorage.getItem(caseStorageKey);
    if (text === null) {
      byId('saveStatus').textContent = 'In diesem Browser ist noch keine Übung gespeichert.';
      return;
    }
    const saved = await restoreAccountingOrderSave(text);
    orderRun = saved;
    costInputs = saved.costInputs;
    byId('scenario').value = saved.scenario;
    byId('pool').value = String(costInputs.poolCents / 100);
    byId('productionMinutes').value = String(costInputs.productionMinutes);
    byId('orderMinutes').value = String(costInputs.orderMinutes);
    render();
    byId('saveStatus').textContent = 'Gespeicherter Auftrag geladen.';
  } catch {
    byId('saveStatus').textContent = 'Der Übungsstand konnte nicht geladen werden.';
  } finally { busy = false; render(); }
});
byId('scenario').addEventListener('change', previewOrder);
for (const id of costFields) byId(id).addEventListener('input', () => {
  if (orderRun.actions.length === 0) previewOrder();
});
render();
