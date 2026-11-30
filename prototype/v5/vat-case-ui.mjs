import { getVatCaseDocuments, projectVatCaseEvents, restoreVatCase, saveVatCase } from './vat-case-session.mjs';

const documents = getVatCaseDocuments();
const byId = id => document.getElementById(id);
const controls = new Map();
const periodName = { '2027-01': 'Januar', '2027-02': 'Februar' };
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const money = cents => euro.format(cents / 100);
const date = value => value.split('-').reverse().join('.');
let events = [];
let projection = projectVatCaseEvents(events);
let busy = false;

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function act(type, id, message) {
  try {
    const candidate = [...events, { type, id }];
    const projected = projectVatCaseEvents(candidate);
    events = candidate;
    projection = projected;
    byId('vatStatus').textContent = message;
    render();
  } catch (error) {
    byId('vatStatus').textContent = error.message;
  }
}

for (const entry of documents) {
  const card = add(byId('vatDocuments'), 'details', '');
  const correction = entry.id === 'KR-501';
  const title = correction ? 'Entgeltminderung' : entry.type === 'output' ? 'Ausgangsrechnung' : 'Eingangsrechnung';
  add(card, 'summary', `${entry.id} · ${title}`);
  if (correction) {
    add(card, 'p', `Wirksam am ${date(entry.effectiveDate)}. Nettominderung ${money(entry.netReductionCents)} zu ${entry.invoiceId}.`);
    add(card, 'p', `Beleg ${entry.sourceRef}.`);
  } else {
    add(card, 'p', `Leistung ${date(entry.performanceDate)}. Rechnung ${date(entry.invoiceDate)}.`
      + (entry.receivedOn ? ` Eingang ${date(entry.receivedOn)}.` : ''));
    add(card, 'p', `Rechnungsnummer ${entry.invoiceNumber || 'fehlt'}. Netto ${money(entry.netCents)}. Steuer ${money(entry.taxCents)}.`);
  }
  const button = add(card, 'button', 'Beleg prüfen');
  button.type = 'button';
  button.id = `verify-${entry.id}`;
  button.addEventListener('click', () => act('verify', entry.id, `${entry.id} geprüft und übernommen.`));
  controls.set(entry.id, button);
}

function action(parent, id, text, disabled, onClick) {
  const button = add(parent, 'button', text);
  button.id = id;
  button.type = 'button';
  button.disabled = disabled;
  button.addEventListener('click', onClick);
}

function render() {
  byId('vatBank').textContent = `Spielbank: ${money(projection.bankCents)}`;
  const checked = new Set(projection.checkedIds);
  for (const [id, button] of controls) {
    button.disabled = busy || checked.has(id);
    button.textContent = checked.has(id) ? 'Übernommen' : 'Beleg prüfen';
  }
  const root = byId('vatMonths');
  root.replaceChildren();
  for (const month of projection.periods) {
    const section = add(root, 'section', '');
    add(section, 'h3', periodName[month.period]);
    add(section, 'p', `Fälligkeit ${date(month.due)}. Erfasster Steuerbetrag ${money(month.assessedCents)}.`);
    const open = month.outstandingCents === null ? 'Freigabe offen' : `Offene Umsatzsteuer ${money(month.outstandingCents)}`;
    add(section, 'p', open + (month.payment ? `. Zahlung simuliert am ${date(month.payment.date)}.` : '')).id = `open-${month.period}`;
    const list = add(section, 'ul', '');
    for (const entry of month.entries) {
      const reference = entry.invoiceId ? ` zu ${entry.invoiceId}` : '';
      add(list, 'li', `${entry.id}${reference} · ${date(entry.effectiveDate)} · ${money(entry.taxMovementCents)}`);
    }
    const toolbar = add(section, 'div', '');
    toolbar.className = 'toolbar-actions';
    action(toolbar, `approve-${month.period}`, 'Steuerbetrag freigeben', busy || Boolean(month.approval),
      () => act('approve', month.period, 'Monatsbetrag freigegeben. Die Spielbank blieb unverändert.'));
    const earlierUnpaid = projection.periods.some(row => row.period < month.period && !row.payment);
    action(toolbar, `pay-${month.period}`, 'Zahlung simulieren', busy || !month.approval || Boolean(month.payment) || earlierUnpaid,
      () => act('pay', month.period, 'Zahlung simuliert. Offener Steuerbetrag und Spielbank sind aktualisiert.'));
  }
  byId('vatSave').disabled = busy;
  byId('vatLoad').disabled = busy;
}

function download(text) {
  const href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href, download: 'v5-umsatzsteuer.json' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

async function perform(work) {
  busy = true;
  render();
  try {
    byId('vatStatus').textContent = await work();
  } catch (error) {
    byId('vatStatus').textContent = error.message;
  } finally {
    busy = false;
    render();
  }
}

byId('vatSave').addEventListener('click', () => perform(async () => {
  download(await saveVatCase(events));
  return 'Geprüfter V5-Spielstand exportiert.';
}));
byId('vatLoad').addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  return perform(async () => {
    const restored = await restoreVatCase(await file.text());
    events = restored.events;
    projection = restored.projection;
    return 'Spielstand erfolgreich geprüft und wiederhergestellt.';
  });
});

render();
