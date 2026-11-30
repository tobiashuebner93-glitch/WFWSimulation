import {
  applyContractCaseEvent, contractCaseFixtures as fx, createContractCase, getContractCaseSummary, listContractCases,
} from './contract-case.mjs';
import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';
import { projectContractVat } from './contract-vat-session.mjs';

const $ = id => document.getElementById(id);
const cases = listContractCases();
const rulesVersion = 'V5-R01-R02-2';
const statusLabels = {
  READY: 'Bereit', OFFERED: 'Offenes Angebot', CONTRACTED: 'Vertrag geschlossen', DELIVERED: 'Ware geliefert',
  WORK_PRESENTED: 'Werk zur Abnahme vorgelegt', ACCEPTED: 'Durch den Besteller abgenommen',
  INVOICE_EVIDENCE: 'Rechnungsevidenz erstellt', COUNTEROFFER_INCOMPLETE: 'Gegenangebot benötigt vollständige Konditionen',
  COUNTEROFFERED: 'Gegenangebot offen', EXPIRED: 'Angebot abgelaufen',
};
const steps = {
  'R01-01': [
    ['READY', 'Angebot erfassen', fx.R01_ISSUE],
    ['OFFERED', 'Unverändert annehmen', fx.R01_ACCEPT],
    ['OFFERED', 'Acht Stück als Gegenangebot vorschlagen',
      { eventId: 'R01-UI-CHANGE', type: 'OfferChanged', actor: 'company', date: '2027-01-19', payload: { quantity: 8 } }],
    ['OFFERED', 'Am 21. Januar annehmen', current => [
      { eventId: 'R01-UI-EXPIRE', type: 'OfferExpired', actor: 'Szenariouhr', date: '2027-01-21', payload: {} },
      { ...fx.R01_ACCEPT, eventId: 'R01-UI-LATE', date: '2027-01-21' },
    ]],
    ['COUNTEROFFERED', 'Annahme durch Verkäufer erfassen', current => ({ eventId: 'R01-UI-COUNTER-ACCEPT', type: 'CounterofferAccepted', actor: 'customer', date: '2027-01-20', payload: { acceptedSnapshot: current.counteroffer.snapshot } })],
    ['CONTRACTED', 'Lieferbeleg des Verkäufers erfassen', current => ({ ...fx.R01_DELIVER, date: current.contract.snapshot.deliveryDate })],
    ['DELIVERED', 'Rechnungsbeleg des Verkäufers erfassen', current => ({ ...fx.R01_INVOICE, payload: { ...fx.R01_INVOICE.payload, totalNetCents: current.contract.snapshot.totalNetCents } })],
  ],
  'R02-01': [
    ['READY', 'Reparaturangebot erfassen', fx.R02_ISSUE],
    ['OFFERED', 'Als Besteller unverändert annehmen', fx.R02_ACCEPT_OFFER],
    ['CONTRACTED', 'Funktionstest belegen', fx.R02_COMPLETE],
    ['WORK_PRESENTED', 'Werkstatt versucht eigene Abnahme', { ...fx.R02_ACCEPT, eventId: 'R02-UI-SELF', actor: 'company' }],
    ['WORK_PRESENTED', 'Abnahme durch Besteller erfassen', fx.R02_ACCEPT],
    ['ACCEPTED', 'Rechnungsbeleg vom 22. Januar erfassen', { ...fx.R02_INVOICE, date: '2027-01-22' }],
  ],
};
const replay = projectContractVat;
let vatEvent = null;
let state = createContractCase(cases[0].caseId);
for (const item of cases) $('caseSelect').add(new Option(item.title, item.caseId));

function render() {
  const item = cases.find(row => row.caseId === state.caseId);
  const summary = getContractCaseSummary(state);
  const vatPanel = $('workVatPanel');
  vatPanel.hidden = state.caseId !== 'R02-01' || !state.invoiceEvidence;
  $('workVatVerify').disabled = Boolean(vatEvent);
  $('workVatResult').textContent = '';
  if (vatEvent) {
    const { vat } = replay(state.caseId, [...state.events, vatEvent]);
    const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
    $('workVatResult').textContent = 'Januar-Umsatzsteuer ' + money.format(vat.periods[0].assessedCents / 100) +
      ' · Bank ' + money.format(vat.bankCents / 100);
  }
  $('caseTitle').textContent = item.title;
  $('caseDescription').textContent = item.summary;
  $('caseStatus').textContent = statusLabels[summary.status] ?? summary.status;
  $('caseActions').replaceChildren();
  for (const [status, label, event] of steps[item.caseId]) {
    if (summary.status !== status) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      try {
        const events = typeof event === 'function' ? event(state) : event;
        for (const nextEvent of Array.isArray(events) ? events : [events]) {
          state = applyContractCaseEvent(state, nextEvent);
        }
        $('caseNotice').textContent = '';
        render();
      } catch (error) {
        $('caseNotice').textContent = state.status === 'EXPIRED'
          ? 'Das Angebot ist abgelaufen. Die verspätete Annahme gilt als neuer Antrag. Es ist noch kein Vertrag geschlossen.'
          : error.message;
        render();
      }
    });
    $('caseActions').append(button);
  }
  if (summary.status === 'COUNTEROFFER_INCOMPLETE') {
    const form = document.createElement('form');
    const price = Object.assign(document.createElement('input'), { id: 'counterPrice', required: true, inputMode: 'decimal' });
    const label = Object.assign(document.createElement('label'), {
      htmlFor: 'counterPrice', textContent: 'Nettogesamtpreis für acht Stück (€)',
    });
    const submit = Object.assign(document.createElement('button'), { type: 'submit', textContent: 'Gegenangebot abgeben' });
    form.append(label, price, submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const parts = /^(\d{1,9})(?:[,.](\d{1,2}))?$/.exec(price.value.trim());
      const cents = parts ? Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0')) : 0;
      if (cents <= 0) {
        $('caseNotice').textContent = 'Bitte einen positiven Nettogesamtpreis in Euro eingeben.';
        return;
      }
      try {
        state = applyContractCaseEvent(state, { eventId: 'R01-UI-COUNTER', type: 'CounterofferIssued', actor: 'company',
          date: '2027-01-19', payload: { offerId: 'A-001-G', validThrough: '2027-01-20',
            snapshot: { ...state.offer.snapshot, description: 'Acht vorhandene Winkel', quantity: 8, totalNetCents: cents } } });
        $('caseNotice').textContent = '';
        render();
      } catch (error) { $('caseNotice').textContent = error.message; }
    });
    $('caseActions').append(form);
  }
  $('caseProof').replaceChildren();
  for (const [label, value] of [
    ['Angebot', state.offer?.offerId], ['Vertrag', summary.contractId], ['Auftrag', summary.orderId],
    ['Lieferschein', summary.deliveryNoteId], ['Funktionstest', summary.workTestEvidenceId],
    ['Bestellerabnahme', summary.acceptanceEvidenceId], ['Rechnungsbeleg', summary.invoiceEvidenceId],
  ]) {
    if (!value) continue;
    const line = document.createElement('li');
    line.textContent = `${label}: ${value}`;
    $('caseProof').append(line);
  }
  const terms = state.contract?.snapshot ?? state.counteroffer?.snapshot ?? state.offer?.snapshot;
  if (terms) {
    const line = document.createElement('li');
    const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(terms.totalNetCents / 100);
    line.textContent = `${terms.description} · ${money} netto${state.contract ? ' fest vereinbart' : ''}`;
    $('caseProof').append(line);
  }
}

function reset(caseId) {
  vatEvent = null;
  state = createContractCase(caseId);
  $('caseNotice').textContent = '';
  render();
}

$('caseSelect').addEventListener('change', event => reset(event.target.value));
$('caseReset').addEventListener('click', () => reset(state.caseId));
$('caseSave').addEventListener('click', async () => {
  const { caseId } = state;
  const events = vatEvent ? [...state.events, vatEvent] : state.events;
  try {
    const text = await encodeV5CaseSave({ caseId, rulesVersion, events }, { project: entries => replay(caseId, entries) });
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `${caseId}-v5.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    $('caseNotice').textContent = 'Fall exportiert.';
  } catch (error) {
    $('caseNotice').textContent = error.message;
  }
});
$('caseLoad').addEventListener('change', async event => {
  const { caseId } = state;
  const file = event.target.files[0];
  if (!file) return;
  const source = state;
  const sourceVat = vatEvent;
  try {
    const restored = await decodeV5CaseSave(await file.text(), {
      caseId, rulesVersion, project: entries => replay(caseId, entries),
    });
    if (state !== source || vatEvent !== sourceVat) throw new Error('Der Fall wurde während des Imports geändert.');
    state = restored.projection.contract;
    vatEvent = restored.events.find(entry => entry.type === 'VatInvoiceVerified') ?? null;
    render();
    $('caseNotice').textContent = 'Fall wiederhergestellt.';
  } catch (error) {
    $('caseNotice').textContent = `Import abgelehnt: ${error.message}`;
  } finally {
    event.target.value = '';
  }
});
render();

$('workVatVerify').addEventListener('click', () => {
  const event = { type: 'VatInvoiceVerified', invoiceEvidenceId: state.invoiceEvidence?.invoiceEvidenceId };
  try {
    replay(state.caseId, vatEvent ? [...state.events, vatEvent, event] : [...state.events, event]);
    vatEvent = event;
    $('caseNotice').textContent = '';
    render();
  } catch (error) {
    $('caseNotice').textContent = error.message;
  }
});
