import { getQualityVatCase, listQualityVatCases, projectQualityVat, restoreQualityVatCase, saveQualityVatCase } from './quality-vat.mjs';

const find = id => document.getElementById(id);
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const money = cents => euro.format(cents / 100);
const date = iso => iso.split('-').reverse().join('.');
const select = find('qualityVatCase');
const feedback = find('qualityVatFeedback');
const input = find('qualityVatLoad');
let events = [];
let busy = false;
for (const { id, title } of listQualityVatCases()) select.add(new Option(title, id));

function add(parent, tag, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function button(parent, label, disabled, type, id) {
  const control = add(parent, 'button', label);
  control.type = 'button';
  control.disabled = disabled || busy;
  control.addEventListener('click', () => {
    try {
      const next = [...events, { type, id }];
      projectQualityVat(select.value, next);
      events = next;
      render();
      feedback.textContent = id + ' · ' + ({ verify: 'Beleg übernommen', approve: 'Monat freigegeben', pay: 'Zahlung simuliert' })[type];
      document.getElementById('qualityVatAction-' + type + '-' + id)?.focus();
    } catch (error) {
      feedback.textContent = error.message;
    }
  });
  control.id = 'qualityVatAction-' + type + '-' + id;
}

function render() {
  const profile = getQualityVatCase(select.value);
  const result = projectQualityVat(select.value, events);
  const expanded = [...find('qualityVatDocuments').querySelectorAll('details[open]')].map(element => element.id);
  find('qualityVatDescription').textContent = profile.description;
  find('qualityVatBank').textContent = 'Spielbank ' + money(result.bankCents) + ' · Arbeitsdatum ' + date(result.workDate);
  find('qualityVatOpen').textContent = 'Offene freigegebene Steuerbeträge ' + money(result.openCents);
  const documents = find('qualityVatDocuments');
  documents.replaceChildren();
  for (const document of profile.documents) {
    const detail = add(documents, 'details');
    detail.id = 'qualityVatDetail-' + document.id;
    detail.open = expanded.includes(detail.id);
    const labels = { output: 'Ausgangsrechnung', input: 'Eingangsrechnung', adjustment: 'Entgeltminderung' };
    add(detail, 'summary', document.id + ' · ' + labels[document.type]);
    if (document.type === 'adjustment') {
      add(detail, 'p', 'Minderung ' + money(document.netCents) + ' netto zu ' + document.invoiceRef + ' · wirksam am ' + date(document.effectiveDate));
    } else {
      add(detail, 'p', 'Rechnungsnummer ' + (document.invoiceNumber || 'fehlt') + ' · Netto ' + money(document.netCents) +
        ' · Leistung ' + date(document.performanceDate) + ' · Ausstellungsdatum ' + (document.invoiceDate ? date(document.invoiceDate) : 'fehlt'));
      if (document.receivedOn) add(detail, 'p', 'Rechnungseingang ' + date(document.receivedOn));
    }
    const checked = result.checkedIds.includes(document.id);
    button(detail, checked ? 'Übernommen' : 'Beleg prüfen', checked, 'verify', document.id);
  }
  const monthRoot = find('qualityVatPeriods');
  monthRoot.replaceChildren();
  for (const month of result.periods) {
    const section = add(monthRoot, 'section');
    add(section, 'h3', month.label + ' · fällig am ' + date(month.dueDate));
    add(section, 'p', 'Berechneter Monatsbetrag ' + money(month.assessedCents));
    if (month.approved) {
      add(section, 'p', month.approved.id + ' am ' + date(month.approved.date) +
        ' · Vortrag offener Vorperioden zum Freigabezeitpunkt ' + money(month.approved.carriedInCents) +
        ' · Gesamtoffen bei Freigabe ' + money(month.approved.liabilityCents));
      add(section, 'p', 'Aktuell offen für diesen Monat ' + money(month.outstandingCents));
    }
    const list = add(section, 'ul');
    for (const entry of month.entries) add(list, 'li',
      entry.id + (entry.invoiceRef ? ' zu ' + entry.invoiceRef : '') + ' · ' + date(entry.effectiveDate) +
      ' · Steuerbewegung ' + money(entry.taxMovementCents));
    const controls = add(section, 'div');
    controls.className = 'toolbar-actions';
    button(controls, 'Monat freigeben', Boolean(month.approved), 'approve', month.id);
    button(controls, 'Zahlung simulieren', !month.approved || Boolean(month.payment), 'pay', month.id);
    if (month.payment) add(section, 'p', month.payment.id + ' am ' + date(month.payment.date) +
      ' · Bankabgang ' + money(month.payment.amountCents) + (month.payment.date > month.dueDate ? ' · verspätete Spielzahlung ohne Säumnisfolgen' : ''));
  }
  select.disabled = busy;
  input.disabled = busy;
  find('qualityVatSave').disabled = busy;
}

async function run(work) {
  busy = true;
  render();
  try {
    feedback.textContent = await work();
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    busy = false;
    render();
  }
}

select.addEventListener('change', () => {
  events = [];
  feedback.textContent = '';
  render();
});

find('qualityVatSave').addEventListener('click', () => run(async () => {
  const contents = await saveQualityVatCase(select.value, events);
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: 'v5-steuerperioden-' + select.value + '.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'Spielstand exportiert.';
}));

input.addEventListener('change', () => {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  return run(async () => {
    const restored = await restoreQualityVatCase(select.value, await file.text());
    events = restored.events;
    return 'Spielstand geprüft und geladen.';
  });
});

render();
