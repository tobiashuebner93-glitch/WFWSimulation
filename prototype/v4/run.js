import { projectV4AccountDrilldown } from './v4-o2-account-drilldown.js';
import {
  createV4MacroRun,
  openV4MacroDay,
  closeV4MacroDay,
  createV4MacroSaveInput,
  restoreV4MacroRun,
} from './v4-run-kernel.js';
import { createV4RunSaveEnvelope, fingerprintV4Json, parseStrictV4Json } from './v4-run-save.js';
import {
  V4_RUN_SAVE_2_VERSION,
  createV4T0136OpeningEvidence,
  createV4T0136RunSave2Envelope,
  restoreV4T0136RunSave2,
} from './v4-run-save-2.js';
import { createV4InvoiceSource, advanceV4InvoiceSource, issueV4InvoiceSource, V4_INVOICE_SOURCE_ONLINE_VERSION } from './v4-run-invoice-source.js';
import { createV4T0136FinanceLedger, applyV4InvoiceSourceEvents } from './v4-t0136-finance-ledger.js';
import { projectV4CustomerJournal } from './v4-t0136-journal.js';
import { buildWorkshopExample, issueWorkshopExampleInvoice, projectLinkedWorkshopExample, workshopOrderId, workshopShipmentRef } from './v4-linked-workshop-example.js';
import { advanceOrderRun, createOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';
import { buildLiveOrder, liveOrderFormat, restoreLiveOrder } from './v4-accounting-order-live.js';
import { applyV4LiveOrderAction, createV4LiveOrders, issueV4LiveOrderInvoice, restoreV4LiveOrders } from './v4-t0136-live-orders.js';
import { mountV4LiveOrderUI } from './v4-t0136-live-order-ui.js';
import { projectV4LiveMonthClose } from './v4-t0136-live-month-close.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement, projectV4PhysicalProcurement, restoreV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { mountV4PhysicalProcurementUI } from './v4-t0136-physical-procurement-ui.js';
import { projectV4SupplierInvoiceEvidence } from './v4-t0136-supplier-invoice-evidence.js';
import { projectV4SupplierPayments } from './v4-t0136-supplier-payments.js';
import { projectV4MaterialValuation } from './v4-t0136-material-valuation.js';
import { projectV4LiveBabRecords } from './v4-t0136-live-bab-records.js';
import { projectV4LiveProductionCosts } from './v4-t0136-live-production-costs.js';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';
import { projectV4WorkshopPayments } from './v4-t0136-workshop-payments.js';
import { projectV4ProductionBooking } from './v4-t0136-production-booking.js';
import { mountV4LiveBabUI } from './v4-t0136-live-bab-ui.js';

const $ = id => document.getElementById(id);
let run = createV4MacroRun({ scenarioId: 'base-2027', seed: 'browser-v4-001' });
let finance = null;
let liveOrder = null;
let freeOrders = null;
let physicalProcurement = null;
let supplierInvoices = [];
let supplierPayments = [];
let workshopPayments = [];
let productionBookingDates = [];
let babRecords = [];
let babRecordedDates = [];
let selectedBabPeriod = null;
let monthCloseCache = null;
let busy = false;
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const exampleCustomerId = 'beispielkunde';
const freeOrderFormat = 'V4-LIVE-ORDERS-BUNDLE-1';
const procurementFormat = 'V4-LIVE-ORDERS-BUNDLE-2';
const supplierInvoiceFormat = 'V4-LIVE-ORDERS-BUNDLE-3';
const supplierPaymentFormat = 'V4-LIVE-ORDERS-BUNDLE-4';
const babFormat = 'V4-LIVE-ORDERS-BUNDLE-5';
const productionCostFormat = 'V4-LIVE-ORDERS-BUNDLE-6';
const workshopPaymentFormat = 'V4-LIVE-ORDERS-BUNDLE-7';
const productionBookingFormat = 'V4-LIVE-ORDERS-BUNDLE-8';

function bookedProduction(throughDate, bookingDates = productionBookingDates, verifyLatest = false) {
  if (!bookingDates.length && !verifyLatest) return { postings: [], unappliedPostings: [] };
  return projectV4ProductionBooking({ liveOrders: freeOrders, procurement: physicalProcurement,
    invoices: supplierInvoices, babRecords, babRecordedDates, bookingDates,
    startDate: run.identity.startDate, throughDate }, { verifyLatest });
}

function recordedBabByPeriod(liveOrders, startDate, throughDate, currentDate) {
  const lots = new Map(liveOrders.finishedEvents.filter(event => event.type === 'finished_lot')
    .map(event => [event.id, event]));
  const datesByPeriod = new Map();
  babRecords.forEach((record, index) => {
    const date = record.type === 'usage' ? lots.get(record.fields.lotId).date : record.fields.date;
    const period = date.slice(0, 7);
    const recorded = babRecordedDates[index] ?? currentDate;
    const prior = datesByPeriod.get(period);
    if (!prior || prior < recorded) datesByPeriod.set(period, recorded);
  });
  return new Map([...datesByPeriod].filter(([, date]) => date <= throughDate)
    .map(([period, evidenceThroughDate]) => [period, { evidenceThroughDate,
      projection: projectV4LiveBabRecords({ liveOrders, startDate, throughDate, records: babRecords, period }) }]));
}

function supplierEvidence(procurement, liveOrders, identity, throughDate, invoices) {
  return projectV4SupplierInvoiceEvidence({ procurement, liveOrders, ...identity, throughDate, invoices }).events;
}

function paymentProjection(procurement, orders, identity, currentFinance, invoices, payments,
  workshopState = { records: babRecords, dates: babRecordedDates, payments: workshopPayments }) {
  const throughDate = currentFinance.invoiceSource.lastProcessedThroughDate;
  const sourceEvents = supplierEvidence(procurement, orders, identity, throughDate, invoices);
  const projected = projectV4SupplierPayments({ ...identity, throughDate,
    openingBankCents: currentFinance.financeOpening.balances.bankCents,
    customerJournal: currentFinance.financeLedger.journalEvents,
    supplierEvents: sourceEvents, payments });
  const workshopJournal = projectV4WorkshopJournal({ runId: identity.runId, throughDate,
    babRecords: workshopState.records, babRecordedDates: workshopState.dates });
  const workshop = projectV4WorkshopPayments({ ...identity, throughDate,
    openingBankCents: currentFinance.financeOpening.balances.bankCents,
    customerJournal: currentFinance.financeLedger.journalEvents,
    supplierPaymentEvents: projected.events, workshopJournal, workshopPayments: workshopState.payments });
  return { bankCents: workshop.bankCents,
    workshopJournal: { ...workshopJournal, postings: [...workshopJournal.postings, ...workshop.postings] },
    events: [...sourceEvents, ...projected.events].sort((left, right) => left.date.localeCompare(right.date)) };
}
const freeOrderAvailable = () => !liveOrder && (!finance || freeOrders !== null)
  && run.identity.startDate === '2027-01-01';

async function openExampleFinance() {
  const { runId, startDate } = run.identity;
  const balances = { bankCents: 1000000, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 };
  const financeOpening = await createV4T0136OpeningEvidence({
    runId, effectiveDate: startDate, balances, sourceRefsByBalance: { bankCents: 'decision-log:D-0233' },
  });
  let invoiceSource = createV4InvoiceSource({
    runId, startDate, customerProfilesById: { [exampleCustomerId]: 'on_time' }, version: V4_INVOICE_SOURCE_ONLINE_VERSION,
  });
  // Catch up an empty invoice source when the player has already advanced the macro run.
  if (run.runState.lastClosedDate) {
    // An empty source has no events to replay before its first invoice.
    invoiceSource = { ...invoiceSource, lastProcessedThroughDate: run.runState.lastClosedDate };
  }
  return {
    invoiceSource, financeOpening,
    financeLedger: createV4T0136FinanceLedger({ runId, openingFingerprint: financeOpening.fingerprint, openingBalances: balances }),
  };
}

function advanceFinanceDay(current, date, issueExample) {
  let invoiceSource = advanceV4InvoiceSource(current.invoiceSource, date);
  if (issueExample) {
    const workshop = issueExample === 'workshop';
    const invoice = {
      invoiceId: 'BEISPIEL-001', orderId: workshop ? workshopOrderId : 'BEISPIEL-AUFTRAG-001',
      sourceRef: workshop ? workshopShipmentRef : 'example:delivered-catalog-order',
      customerId: exampleCustomerId, invoiceDate: date, netCents: 10000,
      originalRoundedSimTaxCents: 1900, grossCents: 11900, roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
    };
    invoiceSource = workshop
      ? issueWorkshopExampleInvoice(invoiceSource, buildWorkshopExample(invoiceSource.runId, date).finished.shipments, invoice)
      : issueV4InvoiceSource(invoiceSource, invoice);
  }
  if (issueExample === 'workshop') projectLinkedWorkshopExample(invoiceSource);
  return { ...current, invoiceSource, financeLedger: applyV4InvoiceSourceEvents(current.financeLedger, invoiceSource) };
}

function renderFinance() {
  const liveView = liveOrder && projectOrderRun(liveOrder.envelope.order);
  const invoice = liveOrder
    ? liveOrder.envelope.save2.invoiceSource.invoices.find(entry => entry.invoiceId === 'AR-01')
    : finance?.invoiceSource.invoices.at(-1);
  const balances = liveView
    ? { bankCents: liveView.bank, receivableCents: liveView.balance.Forderungen }
    : finance?.financeLedger.balances;
  $('exampleInvoiceBtn').disabled = busy || liveOrder !== null || finance !== null || run.identity.startDate !== '2027-01-01';
  $('workshopExampleBtn').disabled = $('exampleInvoiceBtn').disabled;
  const workshop = finance ? projectLinkedWorkshopExample(finance.invoiceSource) : null;
  const stock = workshop?.material.stock[0];
  $('workshopResult').textContent = workshop
    ? `${stock.quantity} ${stock.unit} Stahl verbleiben im Wert von ${euro.format(stock.valueCents / 100)}. Lieferschein LS-01. Materialanteil der Herstellkosten: ${euro.format(workshop.sale.costOfSalesCents / 100)}.`
    : '—';
  $('workshopSupplierPayment').textContent = workshop ? euro.format(workshop.material.bankEffectCents / 100) : '—';
  $('workshopBank').textContent = workshop ? euro.format((balances.bankCents + workshop.material.bankEffectCents) / 100) : '—';
  $('exampleChoice').textContent = freeOrders ? 'Rechnungen entstehen bei deinen eigenen Aufträgen.'
    : liveOrder ? 'Die Rechnung entsteht im laufenden Werkstattauftrag.'
    : invoice ? 'Das Beispiel ist gewählt. Für die andere Variante öffne einen neuen V4-Lauf.'
    : 'Pro V4-Lauf ist eine der beiden Beispielaktionen verfügbar.';
  const bank = (supplierPayments.length || workshopPayments.length) && freeOrders
    ? paymentProjection(physicalProcurement, freeOrders, run.identity, finance, supplierInvoices, supplierPayments).bankCents
    : balances?.bankCents;
  $('financeBank').textContent = bank === undefined ? '—' : euro.format(bank / 100);
  $('financeReceivable').textContent = balances ? euro.format(balances.receivableCents / 100) : '—';
  $('financeInvoice').textContent = invoice ? euro.format(invoice.grossCents / 100) : '—';
  $('financeDue').textContent = invoice ? fmtDate(invoice.dueDate) : '—';
  $('financeStatus').textContent = !invoice ? 'Noch keine Rechnung' : !invoice.terminalEventProcessedOn
    ? 'Offen' : invoice.terminalOutcome === 'full_payment' ? 'Bezahlt' : 'Ausgefallen';
  const lastWorkshopEntry = liveView?.entries.findLast(entry => ['AR-01', 'ZE-01', 'FA-01', 'ST-01'].includes(entry.id));
  const lastEntry = lastWorkshopEntry ? {
    date: lastWorkshopEntry.date,
    lines: lastWorkshopEntry.lines.map(([account, cents]) => ({
      account, debitCents: Math.max(0, cents), creditCents: Math.max(0, -cents),
    })),
  } : finance ? projectV4CustomerJournal(finance.financeLedger).at(-1) : null;
  $('financeLastEntry').textContent = lastEntry?.lines.length
    ? `${fmtDate(lastEntry.date)} · ${lastEntry.lines.map(line =>
      `${line.debitCents ? 'Soll' : 'Haben'} ${line.account} ${euro.format((line.debitCents || line.creditCents) / 100)}`).join(' · ')}`
    : '—';
}
const workshopSteps = [
  'Wareneingang bestätigen', 'Lieferantenrechnung erfassen', 'Lieferant bezahlen',
  'Material und Kosten erfassen', 'Fertigung abschließen', 'Versenden', 'Kundenrechnung stellen',
  'Januar abschließen', 'Forderung im Februar abschließen',
];

function renderLiveOrder() {
  const order = liveOrder?.envelope.order;
  const step = order?.actions.length ?? 0;
  const view = order && projectOrderRun(order);
  const beforeStart = !run.runState.lastClosedDate && !order;
  $('liveOrderStart').disabled = busy || !beforeStart;
  $('liveOrderScenario').disabled = busy || !beforeStart;
  $('liveOrderNext').disabled = busy || !order || step === operations.length;
  const paymentStepLabel = order?.scenario === 'payment' && {
    7: 'Zahlung verbuchen und Januar abschließen',
    8: 'Auftrag abschließen',
  }[step];
  $('liveOrderNext').textContent = paymentStepLabel || workshopSteps[step] || 'Auftrag abgeschlossen';
  $('liveOrderStatus').textContent = view
    ? `${step}/${operations.length} Schritte · Bank ${euro.format(view.bank / 100)} · Forderungen ${euro.format(view.balance.Forderungen / 100)}`
    : 'Der Werkstattauftrag kann vor dem ersten Tagesabschluss gestartet werden.';
  $('liveOrderEvidence').textContent = order?.actions.flatMap(action => action.evidence)
    .map(beleg => `${beleg.id} · ${fmtDate(beleg.date)}`).join(' | ') || 'Noch keine Belege.';
  $('liveOrderClose').textContent = view?.january
    ? `Januarabschluss · Ergebnis ${euro.format(view.january.result / 100)} · Aktiva und Passiva je ${euro.format(view.january.assets / 100)}`
    : '';
}
const fmtPct = value => Number.isFinite(value) ? `${value.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})} %` : '—';
const fmtDate = date => date ? new Intl.DateTimeFormat('de-DE',{weekday:'long',day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`)) : '—';
const macroGapText = reason => ({
  missing_or_invalid_warm_start: 'Startdaten für den Preisindex fehlen.',
  missing_or_invalid_spi_input: 'Der Preisindex für diesen Monat fehlt oder ist ungültig.',
  missing_or_invalid_mro_observation: 'Der Referenzzinssatz fehlt oder ist ungültig.',
  prior_macro_period_pending_or_missing: 'Die Berechnung wartet auf die fehlenden Daten des Vormonats.',
})[reason] ?? reason;
function renderFreeOrderClose() {
  $('freeOrderMonthClose').hidden = !freeOrders;
  $('productionBook').disabled = busy || !freeOrders?.finishedEvents.some(event => event.type === 'finished_lot');
  $('productionBookStatus').textContent = productionBookingDates.length
    ? `Letzte Herstellkostenbuchung: ${fmtDate(productionBookingDates.at(-1))}.` : '';
  $('freeOrderCloseBalances').hidden = true;
  $('freeOrderPostingDetails').hidden = true;
  if (!freeOrders) {
    monthCloseCache = null;
    return;
  }
  const calendar = run.runState;
  const monthStart = Date.parse(`${calendar.currentDate.slice(0, 7)}-01T00:00:00Z`);
  const period = new Date(monthStart - 1).toISOString().slice(0, 7);
  const status = $('freeOrderCloseStatus');
  const detail = $('freeOrderCloseDetail');
  status.textContent = 'Offen';
  if (period < run.identity.startDate.slice(0, 7)) {
    detail.textContent = 'Der erste Monatsabgleich ist nach dem Monatswechsel verfügbar.';
    return;
  }
  try {
    if (monthCloseCache?.period !== period) {
      const valuation = projectV4MaterialValuation({ procurement: physicalProcurement, liveOrders: freeOrders,
        ...run.identity, throughDate: calendar.lastClosedDate, invoices: supplierInvoices });
      const { events, workshopJournal } = paymentProjection(physicalProcurement, freeOrders, run.identity,
        finance, supplierInvoices, supplierPayments);
      const costEvents = valuation.events.filter(event => event.type === 'material_issue');
      const cutoff = Object.keys(calendar.dayCloseFingerprints).filter(date => date.slice(0, 7) === period).sort().at(-1);
      const { postings: productionPostings, unappliedPostings, postingTrace } = bookedProduction(
        cutoff, productionBookingDates.filter(date => date <= cutoff), true);
      monthCloseCache = { period, productionPostings, postingTrace,
        projection: projectV4LiveMonthClose({ orders: freeOrders, ...finance, period,
          supplierEvidenceEvents: [...events, ...costEvents].sort((left, right) => left.date.localeCompare(right.date)),
          pendingConsumptionDates: valuation.pendingConsumptions.map(entry => entry.date), workshopJournal,
          productionPostings, pendingProduction: unappliedPostings.length > 0 }) };
    }
    const { reconciled, coveredStatus, customerStatus, supplierStatus, pendingReasons, workshopPayableCents, monthPostings } = monthCloseCache.projection;
    status.textContent = coveredStatus === 'PASS' ? 'Belegter Abschluss abgestimmt'
      : customerStatus === 'PASS' ? 'Kundenbuch abgeglichen' : 'Kundenbuch prüfen';
    detail.textContent = `${period} · ${pendingReasons.join(' ')}`;
    $('freeOrderCloseBalances').hidden = false;
    $('freeOrderPostingDetails').hidden = false;
    $('freeOrderCloseAp').textContent = supplierStatus === 'PASS'
      ? euro.format(reconciled.checks.payableCents.actualCents / 100) : 'Offen';
    $('freeOrderCloseWorkshopAp').textContent = euro.format(workshopPayableCents / 100);
    $('freeOrderCloseAssets').textContent = euro.format(reconciled.assetsCents / 100);
    $('freeOrderCloseLiabilities').textContent = euro.format(reconciled.capitalAndLiabilitiesCents / 100);
    $('freeOrderCloseResult').textContent = euro.format(reconciled.resultCents / 100);
    $('freeOrderCloseMovement').textContent = euro.format(reconciled.bankChangeCents / 100);
    $('freeOrderCloseCogs').textContent = euro.format(reconciled.movements['Herstellkosten des Umsatzes'] / 100);
    const accountFilter = $('freeOrderPostingAccount');
    const accounts = Object.keys(reconciled.opening).sort();
    const selectedAccount = accounts.includes(accountFilter.value) ? accountFilter.value : '';
    accountFilter.innerHTML = '<option value="">Alle Konten</option>' + accounts.map(account =>
      `<option value="${escapeHtml(account)}">${escapeHtml(account)}</option>`).join('');
    accountFilter.value = selectedAccount;
    const accountProof = selectedAccount ? projectV4AccountDrilldown(monthCloseCache.projection, selectedAccount) : null;
    const accountSummary = $('freeOrderPostingAccountSummary');
    accountSummary.hidden = !accountProof;
    accountSummary.textContent = accountProof
      ? `${accountProof.period} · ${accountProof.account} · Eröffnung ${euro.format(accountProof.openingCents / 100)} · Bewegung ${euro.format(accountProof.movementCents / 100)} · Schluss ${euro.format(accountProof.closingCents / 100)}`
      : '';
    $('freeOrderPostingTrace').innerHTML = (accountProof?.entries ?? monthPostings).map(posting => {
      const correction = posting.correctionOf ? ` · Korrektur zu ${posting.correctionOf}` : '';
      const trace = monthCloseCache.postingTrace?.get(posting.sourceEventId);
      const snapshots = trace ? [['Vor der Korrektur', trace.before], ['Zum Buchungsstand', trace.after]]
        .filter(([, entries]) => entries.length).map(([label, entries]) => `<p>${label}</p><ul>${entries.map(entry =>
          `<li>Kostenträger ${escapeHtml(entry.orderId)} · Los ${escapeHtml(entry.lotId)} · BAB-Monat ${escapeHtml(entry.period)}
            ${entry.quantity == null ? '' : ` · Versandmenge ${entry.quantity}`}
            <span class="event-detail">Quellbelege: ${(entry.sourceRefs ?? []).map(escapeHtml).join(', ')}</span>
            <ul>${(entry.sourceShares ?? entry.poolSources).map(source => source.kind === 'material'
              ? `<li>Material: Beleg ${source.sourceRefs.map(escapeHtml).join(', ')} · Versandanteil ${euro.format(source.cents / 100)}</li>`
              : `<li>Kostenpool: Beleg ${escapeHtml(source.sourceRef)} · Kostenstelle ${escapeHtml(source.costCenterId)} · ${entry.sourceShares ? 'Versandanteil' : 'Losanteil'} ${euro.format(source.cents / 100)}</li>`).join('')}</ul></li>`
        ).join('')}</ul>`).join('') : '';
      return `<li><strong>${escapeHtml(posting.date)} · ${escapeHtml(posting.sourceEventId)}</strong>
        <span class="event-detail">Beleg ${escapeHtml(posting.sourceRef)}${escapeHtml(correction)}</span><ul>${posting.lines.map(line =>
          `<li>${line.debitCents ? 'Soll' : 'Haben'} ${escapeHtml(line.account)} ${euro.format((line.debitCents || line.creditCents) / 100)}</li>`
        ).join('')}</ul>${snapshots ? `<details><summary>Kostenpool und Kostenträger</summary>${snapshots}</details>` : ''}</li>`;
    }).join('') || '<li>In diesem Monat wurden keine Belege gebucht.</li>';
    $('freeOrderCloseCorrections').textContent = monthCloseCache.productionPostings
      .filter(posting => posting.sourceEventId.startsWith('korrektur:') && posting.date.slice(0, 7) === period)
      .map(posting => {
        const [debit, credit] = posting.lines;
        const original = monthCloseCache.productionPostings.find(entry => entry.sourceEventId === posting.correctionOf);
        const reference = original ? ` · Ursprungsbuchung ${original.date} · ${original.sourceEventId}` : '';
        return `${posting.date} · ${posting.sourceRef} · ${debit.account} an ${credit.account} ${euro.format(debit.debitCents / 100)}${reference}`;
      }).join(' | ') || '—';
    for (const [id, key] of [['freeOrderCloseBank', 'bankCents'], ['freeOrderCloseAr', 'receivableCents'], ['freeOrderCloseTax', 'simTaxCents']]) {
      $(id).textContent = euro.format(reconciled.checks[key].actualCents / 100);
    }
  } catch {
    status.textContent = 'Abgleich nicht verfügbar';
    detail.textContent = `${period} · Die Laufbelege konnten nicht abgeglichen werden.`;
  }
}
function notify(message, error = false) { $('notice').textContent = message; $('notice').classList.toggle('error', error); }
function render() {
  const state = run.runState;
  $('heroDate').textContent = new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${state.currentDate}T12:00:00Z`));
  $('heroWeekday').textContent = fmtDate(state.currentDate).split(',')[0];
  $('nextDate').textContent = fmtDate(state.currentDate);
  $('lastClosed').textContent = fmtDate(state.lastClosedDate) === '—' ? 'Noch keiner' : fmtDate(state.lastClosedDate);
  const boundary = state.lastClosedDate ? 'Nach Tagesabschluss' : 'Vor dem Start';
  $('saveBoundary').textContent = boundary;
  $('runState').textContent = state.activeDay ? 'Tag geöffnet' : (state.lastClosedDate ? 'Laufend' : 'Vor dem ersten Tag');
  const macro = state.macroPeriods.at(-1);
  const pending = state.pendingMacroPeriods.at(-1);
  $('inflation').textContent = fmtPct(macro?.inflationYoyPct);
  $('mro').textContent = fmtPct(macro?.mroPctPA);
  $('dispo').textContent = fmtPct(macro?.dispoPctPA);
  $('macroStatus').textContent = macro ? 'BERECHNET' : (pending ? 'PENDING' : 'AUSSTEHEND');
  $('macroStatus').className = `status ${macro ? 'ready' : 'pending'}`;
  $('macroReason').textContent = macro ? `Wirksam ab ${macro.effectiveFrom}; verarbeitet am ${macro.processingDate}` : (macroGapText(pending?.reason) ?? 'Wird am Monatsanfang verarbeitet');
  $('inflationSource').textContent = macro ? `${macro.inputPeriod} · ${macro.sourceType === 'observed' ? 'Beobachtung' : 'Szenarioannahme'}` : 'Noch keine Monatsverarbeitung';
  $('mroSource').textContent = macro ? `${macro.sourceType === 'observed' ? 'Beobachteter MRO' : 'Synthetischer MRO'} · ${macro.dataVintage}` : 'Nichtbuchende Szenarioreferenz';
  const rows = state.macroPeriods.map(row => `<tr><td>${row.period}</td><td>${fmtPct(row.inflationYoyPct)}</td><td>${fmtPct(row.mroPctPA)}</td><td>${fmtPct(row.dispoPctPA)}</td><td><span class="state-label ok">Berechnet</span></td></tr>`);
  const pendingRows = state.pendingMacroPeriods.map(row => `<tr><td>${escapeHtml(row.period)}</td><td colspan="3">${escapeHtml(macroGapText(row.reason))}</td><td><span class="state-label">Offen</span></td></tr>`);
  $('monthRows').innerHTML = [...rows,...pendingRows].join('') || '<tr><td colspan="5" class="empty">Noch keine Monatsdaten verarbeitet.</td></tr>';
  $('monthCount').textContent = `${state.macroPeriods.length + state.pendingMacroPeriods.length} Monate`;
  const events = state.events.map(event => `<div class="event-item"><span class="event-date">${escapeHtml(event.occurredAt)}</span><div><span class="event-title">Makromonat ${escapeHtml(event.period)}</span><span class="event-detail">Wirksam ${escapeHtml(event.effectiveFrom)} · ${escapeHtml(event.sourceRef)}</span></div><span class="event-chip">${escapeHtml(event.type)}</span></div>`);
  const gaps = state.pendingMacroPeriods.map(item => `<div class="event-item"><span class="event-date">${escapeHtml(item.period)}</span><div><span class="event-title">Makrodaten fehlen</span><span class="event-detail">${escapeHtml(macroGapText(item.reason))}</span></div><span class="event-chip">Offen</span></div>`);
  $('eventList').innerHTML = [...events,...gaps].join('') || '<p class="empty">Der Lauf beginnt mit einem leeren Ereignisprotokoll.</p>';
  $('eventCount').textContent = `${state.events.length + state.pendingMacroPeriods.length} Einträge`;
  $('advanceBtn').disabled = busy || liveOrder !== null;
  $('saveBtn').disabled = busy;
  renderFinance();
  renderLiveOrder();
  renderFreeOrderClose();
  const materialCosts = new Map();
  const materialEvidence = new Map();
  const shipmentMaterialCosts = new Map();
  const shipmentProductionCosts = new Map();
  const bookedShipmentCosts = new Map();
  if (physicalProcurement && freeOrders && state.lastClosedDate) {
    const valuation = projectV4MaterialValuation({ procurement: physicalProcurement, liveOrders: freeOrders,
      ...run.identity, throughDate: state.lastClosedDate, invoices: supplierInvoices });
    for (const entry of valuation.valuedConsumptions) {
      materialCosts.set(entry.orderId, entry.costCents);
      materialEvidence.set(entry.orderId, entry);
    }
    for (const entry of valuation.pendingConsumptions) materialCosts.set(entry.orderId, null);
    const production = projectV4LiveProductionCosts({ liveOrders: freeOrders, materialValuation: valuation,
      babByPeriod: recordedBabByPeriod(freeOrders, run.identity.startDate, state.lastClosedDate, state.currentDate),
      throughDate: state.lastClosedDate });
    for (const shipment of production.shipments) {
      shipmentProductionCosts.set(shipment.orderId, shipment);
      shipmentMaterialCosts.set(shipment.orderId, shipment.materialCostCents);
    }
    const orderByShipment = new Map(production.shipments.map(shipment => [shipment.id, shipment.orderId]));
    const booked = bookedProduction(state.lastClosedDate);
    for (const posting of booked.postings) {
      const line = posting.lines.find(entry => entry.account === 'Herstellkosten des Umsatzes');
      const orderId = orderByShipment.get(posting.sourceRef);
      if (line && orderId) {
        const prior = bookedShipmentCosts.get(orderId)?.cents ?? 0;
        bookedShipmentCosts.set(orderId, { cents: prior + line.debitCents - line.creditCents, date: posting.date });
        const shares = booked.postingTrace.get(posting.sourceEventId)?.after.flatMap(entry => entry.sourceShares ?? []);
        if (shares) shipmentMaterialCosts.set(orderId, shares.filter(source => source.kind === 'material')
          .reduce((sum, source) => sum + source.cents, 0));
      }
    }
  }
  renderFreeOrders({
    orders: freeOrders?.orders ?? [],
    invoices: finance?.invoiceSource.invoices ?? [],
    materialCosts,
    shipmentMaterialCosts,
    shipmentProductionCosts,
    bookedShipmentCosts,
    date: state.currentDate, busy, available: freeOrderAvailable(),
  });
  const latestBabPeriod = state.lastClosedDate?.slice(0, 7) ?? state.currentDate.slice(0, 7);
  const babAvailable = Boolean(freeOrders && state.lastClosedDate);
  const firstBabMonth = Date.parse(`${run.identity.startDate.slice(0, 7)}-01T00:00:00Z`);
  const months = [];
  if (babAvailable) {
    for (const cursor = new Date(firstBabMonth); cursor.toISOString().slice(0, 7) <= latestBabPeriod;
      cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
      months.push(cursor.toISOString().slice(0, 7));
    }
  }
  const period = months.includes(selectedBabPeriod) ? selectedBabPeriod : latestBabPeriod;
  $('liveBabPeriod').disabled = !babAvailable || busy;
  $('liveBabPeriod').innerHTML = months.map(month => `<option value="${month}">${month}</option>`).join('');
  $('liveBabPeriod').value = period;
  const projection = babAvailable ? projectV4LiveBabRecords({
    liveOrders: freeOrders, startDate: run.identity.startDate, throughDate: state.lastClosedDate,
    records: babRecords, period,
  }) : null;
  const paidWorkshop = new Map(workshopPayments.map(payment => [payment.sourceRef, payment.date]));
  const costSources = babRecords.flatMap((record, index) => record.type === 'cost' && record.fields.date.slice(0, 7) === period
    ? [{ ...record.fields, payable: babRecordedDates[index] != null && record.fields.amountCents > 0,
      paidDate: paidWorkshop.get(record.fields.sourceRef) }] : []);
  const driverSources = babRecords.filter(record => ['area', 'support'].includes(record.type) && record.fields.date.slice(0, 7) === period);
  renderBab({ available: babAvailable, busy, period, projection, throughDate: state.lastClosedDate,
    records: { costSources, driverSources },
    materialCosts, materialEvidence,
    lots: (freeOrders?.finishedEvents ?? []).filter(event => event.type === 'finished_lot' && event.date.slice(0, 7) === period)
      .map(event => ({ ...event, name: freeOrders.orders.find(order => order.id === event.orderId)?.name })) });
  const physical = physicalProcurement && projectV4PhysicalProcurement(physicalProcurement);
  renderProcurement({
    available: freeOrderAvailable(), busy, date: state.currentDate,
    purchases: physical?.purchases ?? [], stock: physical?.stock ?? [],
    receipts: physical?.receipts ?? [], invoices: supplierInvoices, payments: supplierPayments,
  });
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
async function advanceDay(issueExample = false) {
  if (busy || liveOrder) return;
  if (issueExample && (finance || run.identity.startDate !== '2027-01-01')) return;
  busy = true; render();
  try {
    const day = run.runState.currentDate;
    const openedDay = await openV4MacroDay(run);
    const currentFinance = issueExample ? await openExampleFinance() : finance;
    const nextFinance = currentFinance ? advanceFinanceDay(currentFinance, day, issueExample) : null;
    const candidate = await closeV4MacroDay(openedDay);
    run = candidate;
    finance = nextFinance;
    const message = issueExample === 'workshop' ? 'Material gekauft, Teil gefertigt, versandt und berechnet.'
      : issueExample ? 'Beispielrechnung erstellt und Tag abgeschlossen.' : 'Tag abgeschlossen.';
    notify(`${message} Nächster Arbeitstag: ${fmtDate(run.runState.currentDate)}.`);
  } catch (error) { notify(error.message || 'Der Simulationstag konnte nicht abgeschlossen werden.', true); }
  finally { busy = false; render(); }
}
$('advanceBtn').addEventListener('click', () => advanceDay());
$('exampleInvoiceBtn').addEventListener('click', () => advanceDay(true));
$('workshopExampleBtn').addEventListener('click', () => advanceDay('workshop'));
async function changeFreeOrder(type, values) {
  if (busy || !freeOrderAvailable()) return false;
  busy = true;
  render();
  try {
    const date = run.runState.currentDate;
    const state = freeOrders ?? createV4LiveOrders(run.identity.runId);
    let nextPhysical = physicalProcurement ?? createV4PhysicalProcurement(run.identity.runId);
    let nextSupplierInvoices = supplierInvoices;
    let nextSupplierPayments = supplierPayments;
    let nextWorkshopPayments = workshopPayments;
    let nextBookingDates = productionBookingDates;
    const opened = await openV4MacroDay(run);
    const currentFinance = advanceFinanceDay(finance ?? await openExampleFinance(), date);
    let nextOrders;
    let nextFinance = currentFinance;
    if (type === 'production-booking') {
      nextOrders = state;
      const previous = bookedProduction(date);
      nextBookingDates = [...productionBookingDates, date];
      const candidate = bookedProduction(date, nextBookingDates);
      if (candidate.postings.length <= previous.postings.length) {
        throw new Error('Es liegen keine neuen belegten Herstellkosten zur Buchung vor.');
      }
    } else if (type === 'workshop-payment') {
      nextOrders = state;
      nextWorkshopPayments = [...workshopPayments, { sourceRef: values.sourceRef, date }];
      paymentProjection(nextPhysical, state, run.identity, currentFinance, supplierInvoices, supplierPayments,
        { records: babRecords, dates: babRecordedDates, payments: nextWorkshopPayments });
    } else if (type === 'supplier-payment') {
      nextOrders = state;
      nextSupplierPayments = [...supplierPayments, { invoiceId: values.invoiceId, date }];
      paymentProjection(nextPhysical, state, run.identity, currentFinance, supplierInvoices, nextSupplierPayments);
    } else if (type === 'supplier-invoice') {
      nextOrders = state;
      const physical = projectV4PhysicalProcurement(nextPhysical);
      const receipt = physical.receipts.find(row => row.id === values.receiptId);
      if (!receipt) throw new Error('Lieferantenrechnung benötigt einen bestätigten Wareneingang.');
      const purchase = physical.purchases.find(row => row.id === receipt.orderLineId);
      nextSupplierInvoices = [...supplierInvoices, {
        runId: state.runId, id: `ER-${receipt.id}`, date, receiptId: receipt.id, orderLineId: purchase.id,
        supplier: purchase.supplier, quantity: receipt.quantity, amountCents: values.amountCents,
        amountBasis: 'net', valuationStatus: 'documented_inventory_cost',
        inventoryCostCents: values.amountCents, valuationRef: values.valuationRef,
      }];
      supplierEvidence(nextPhysical, state, run.identity, date, nextSupplierInvoices);
    } else if (type === 'order' || type === 'receive') {
      nextOrders = state;
      nextPhysical = applyV4PhysicalProcurementAction(nextPhysical, { type, date, ...values }, nextOrders);
    } else if (type === 'invoice') {
      const result = issueV4LiveOrderInvoice(state, currentFinance.invoiceSource, values.orderId);
      nextOrders = result.orders;
      nextFinance = { ...currentFinance, invoiceSource: result.invoiceSource,
        financeLedger: applyV4InvoiceSourceEvents(currentFinance.financeLedger, result.invoiceSource) };
    } else {
      nextOrders = applyV4LiveOrderAction(state, { type, date, ...values });
      const order = type === 'produce' && nextOrders.orders.find(row => row.id === values.orderId);
      if (order?.material) {
        nextPhysical = applyV4PhysicalProcurementAction(nextPhysical, {
          type: 'consume', date, orderId: order.id, ...order.material,
        }, nextOrders);
      }
    }
    const nextRun = await closeV4MacroDay(opened);
    freeOrders = nextOrders;
    physicalProcurement = nextPhysical;
    supplierInvoices = nextSupplierInvoices;
    supplierPayments = nextSupplierPayments;
    workshopPayments = nextWorkshopPayments;
    productionBookingDates = nextBookingDates;
    finance = nextFinance;
    run = nextRun;
    const message = type === 'production-booking' ? 'Belegte Herstellkosten gebucht.'
      : type === 'workshop-payment' ? 'Werkstattbeleg bezahlt.'
      : type === 'supplier-payment' ? 'Lieferantenrechnung bezahlt.'
      : type === 'supplier-invoice' ? 'Lieferantenrechnung erfasst.' : type === 'order' ? 'Bestellung erfasst.'
      : type === 'receive' ? 'Wareneingang erfasst.' : 'Auftrag fortgeschrieben.';
    notify(`${message} Nächster Arbeitstag: ${fmtDate(run.runState.currentDate)}.`);
    return true;
  } catch (error) { notify(error.message, true); return false; }
  finally { busy = false; render(); }
}
const renderFreeOrders = mountV4LiveOrderUI({
  root: $('freeOrders'),
  onCreate: ({ name, quantity, netCents, material }) => changeFreeOrder('create', {
    name, quantity, netCents, material, customerId: exampleCustomerId,
  }),
  onProduce: orderId => changeFreeOrder('produce', { orderId }),
  onShip: orderId => changeFreeOrder('ship', { orderId }),
  onInvoice: orderId => changeFreeOrder('invoice', { orderId }),
});
$('productionBook').addEventListener('click', () => changeFreeOrder('production-booking', {}));
$('freeOrderPostingAccount').addEventListener('change', renderFreeOrderClose);
const renderProcurement = mountV4PhysicalProcurementUI({
  root: $('physicalProcurement'),
  onPlace: ({ supplier, materialId, unit, quantity, expectedDate }) => changeFreeOrder('order', {
    supplier, materialId, unit, quantity, expectedDate,
  }),
  onReceive: orderLineId => changeFreeOrder('receive', { orderLineId }),
  onInvoice: values => changeFreeOrder('supplier-invoice', values),
  onPay: invoiceId => changeFreeOrder('supplier-payment', { invoiceId }),
});
const renderBab = mountV4LiveBabUI({
  root: $('liveBab'),
  onPay: sourceRef => changeFreeOrder('workshop-payment', { sourceRef }),
  onRecord: (type, fields) => {
    if (busy || !freeOrders || !run.runState.lastClosedDate) return false;
    const throughDate = run.runState.lastClosedDate;
    const period = $('liveBabPeriod').value;
    try {
      if (type !== 'usage' && fields.date?.slice(0, 7) !== period) {
        throw new Error('Der Beleg muss zum angezeigten BAB-Monat gehören.');
      }
      if (type === 'usage' && !freeOrders.finishedEvents.some(event =>
        event.type === 'finished_lot' && event.id === fields.lotId && event.date.slice(0, 7) === period)) {
        throw new Error('Das Fertigungslos muss zum angezeigten BAB-Monat gehören.');
      }
      const records = [...babRecords, { type, fields }];
      const dates = [...babRecordedDates, run.runState.currentDate];
      projectV4LiveBabRecords({ liveOrders: freeOrders, startDate: run.identity.startDate,
        throughDate, records, period });
      if (productionBookingDates.length) {
        projectV4ProductionBooking({ liveOrders: freeOrders, procurement: physicalProcurement,
          invoices: supplierInvoices, babRecords: records, babRecordedDates: dates, bookingDates: productionBookingDates,
          startDate: run.identity.startDate, throughDate: run.runState.currentDate }, { verifyLatest: true });
      }
      babRecords = records;
      babRecordedDates = dates;
      notify('Istbeleg für den BAB erfasst.');
      render();
      return true;
    } catch (error) {
      notify(error.message, true);
      return false;
    }
  },
});
$('liveBabPeriod').addEventListener('change', event => {
  selectedBabPeriod = event.target.value;
  render();
});
async function changeLiveOrder(start) {
  if (busy || (start ? liveOrder || run.runState.lastClosedDate : !liveOrder)) return;
  const order = liveOrder?.envelope.order;
  if (!start && order.actions.length === operations.length) return;
  busy = true; render();
  try {
    const next = start ? createOrderRun($('liveOrderScenario').value)
      : advanceOrderRun(order, operations[order.actions.length]);
    const candidate = await buildLiveOrder(next);
    run = candidate.macro;
    finance = null;
    liveOrder = candidate;
    notify(start ? 'Werkstattauftrag gestartet.' : 'Auftrag und Finanzstand wurden fortgeschrieben.');
  } catch (error) { notify(error.message, true); }
  finally { busy = false; render(); }
}
$('liveOrderStart').addEventListener('click', () => changeLiveOrder(true));
$('liveOrderNext').addEventListener('click', () => changeLiveOrder(false));
$('saveBtn').addEventListener('click', async () => {
  if (busy) return;
  busy = true; render();
  try {
    const macroRunInput = createV4MacroSaveInput(run);
    let envelope = liveOrder?.envelope ?? (finance
      ? await createV4T0136RunSave2Envelope({ macroRunInput, ...finance })
      : await createV4RunSaveEnvelope(macroRunInput));
    if (freeOrders) {
      const payload = { format: productionBookingFormat, orders: freeOrders,
        procurement: physicalProcurement, supplierInvoices, supplierPayments, babRecords, babRecordedDates,
        workshopPayments, productionBookingDates,
        productionBookingFingerprint: await fingerprintV4Json(bookedProduction(run.runState.lastClosedDate).postings),
        save2: envelope };
      envelope = { ...payload, fingerprint: await fingerprintV4Json(payload) };
    }
    const blob = new Blob([JSON.stringify(envelope,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `WFWSimulation-V4-${run.runState.currentDate}.json`;
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    notify('V4-Spielstand wurde lokal gespeichert.');
  } catch (error) { notify(error.message || 'Spielstand konnte nicht gespeichert werden.', true); }
  finally { busy = false; render(); }
});
$('loadFile').addEventListener('change', async event => {
  const file = event.target.files?.[0]; event.target.value = '';
  if (!file || busy) return;
  busy = true; render();
  try {
    const raw = await file.text();
    let envelope = parseStrictV4Json(raw);
    if (envelope?.format === liveOrderFormat) {
      const restored = await restoreLiveOrder(envelope);
      run = restored.macro;
      finance = null;
      freeOrders = null;
      physicalProcurement = null;
      supplierInvoices = [];
      supplierPayments = [];
      workshopPayments = [];
      productionBookingDates = [];
      babRecords = [];
      babRecordedDates = [];
      selectedBabPeriod = null;
      liveOrder = restored;
      notify('Werkstattauftrag und Finanzstand geprüft und geladen.');
      return;
    }
    let orderState = null;
    let procurementState = null;
    let invoiceState = [];
    let paymentState = [];
    let babState = [];
    let babDates = [];
    let workshopPaymentState = [];
    let bookingDates = [];
    let bookingFingerprint = null;
    if ([freeOrderFormat, procurementFormat, supplierInvoiceFormat, supplierPaymentFormat, babFormat, productionCostFormat, workshopPaymentFormat, productionBookingFormat].includes(envelope?.format)) {
      const { fingerprint, ...payload } = envelope;
      const hasProcurement = envelope.format !== freeOrderFormat;
      const hasBooking = envelope.format === productionBookingFormat;
      const hasWorkshopPayments = hasBooking || envelope.format === workshopPaymentFormat;
      const hasBabDates = hasWorkshopPayments || envelope.format === productionCostFormat;
      const hasBab = hasBabDates || envelope.format === babFormat;
      const hasPayments = hasBab || envelope.format === supplierPaymentFormat;
      const hasInvoices = hasPayments || envelope.format === supplierInvoiceFormat;
      if (Object.keys(payload).length !== (hasBooking ? 11 : hasWorkshopPayments ? 9 : hasBabDates ? 8 : hasBab ? 7 : hasPayments ? 6 : hasInvoices ? 5 : hasProcurement ? 4 : 3) || !payload.orders
        || (hasProcurement && !payload.procurement)
        || (hasInvoices && !Array.isArray(payload.supplierInvoices))
        || (hasPayments && !Array.isArray(payload.supplierPayments))
        || (hasBab && !Array.isArray(payload.babRecords))
        || (hasWorkshopPayments && !Array.isArray(payload.workshopPayments))
        || (hasBooking && (!Array.isArray(payload.productionBookingDates) || typeof payload.productionBookingFingerprint !== 'string'))
        || (hasBabDates && (!Array.isArray(payload.babRecordedDates)
          || payload.babRecordedDates.length !== payload.babRecords.length))
        || payload.save2?.saveVersion !== V4_RUN_SAVE_2_VERSION || fingerprint !== await fingerprintV4Json(payload)) {
        throw new Error('Auftragsdaten oder Finanzstand sind unvollständig.');
      }
      orderState = payload.orders;
      procurementState = hasProcurement ? payload.procurement : null;
      invoiceState = hasInvoices ? payload.supplierInvoices : [];
      paymentState = hasPayments ? payload.supplierPayments : [];
      babState = hasBab ? payload.babRecords : [];
      babDates = hasBabDates ? payload.babRecordedDates : babState.map(() => null);
      workshopPaymentState = hasWorkshopPayments ? payload.workshopPayments : [];
      bookingDates = hasBooking ? payload.productionBookingDates : [];
      bookingFingerprint = hasBooking ? payload.productionBookingFingerprint : null;
      envelope = payload.save2;
    }
    const candidate = envelope?.saveVersion === V4_RUN_SAVE_2_VERSION
      ? await restoreV4T0136RunSave2(envelope) : null;
    if (!orderState && candidate?.invoiceSource.invoices.some(invoice => /^AUF-\d+$/.test(invoice.orderId)
      && invoice.sourceRef === `LS-${invoice.orderId}`)) {
      throw new Error('Zu diesen Rechnungen fehlen die gespeicherten Auftrags- und Versandbelege.');
    }
    if (candidate) projectLinkedWorkshopExample(candidate.invoiceSource);
    const restoredRun = await restoreV4MacroRun(candidate ? envelope.macroEnvelope : envelope);
    const restoredOrders = orderState ? restoreV4LiveOrders(orderState, candidate.invoiceSource) : null;
    const restoredProcurement = restoredOrders ? restoreV4PhysicalProcurement(
      procurementState ?? createV4PhysicalProcurement(restoredRun.identity.runId), {
        runId: restoredRun.identity.runId, startDate: restoredRun.identity.startDate,
        throughDate: candidate.invoiceSource.lastProcessedThroughDate, liveOrders: restoredOrders,
      },
    ) : null;
    if (restoredOrders) {
      projectV4LiveBabRecords({ liveOrders: restoredOrders, startDate: restoredRun.identity.startDate,
        throughDate: restoredRun.runState.lastClosedDate, records: babState,
        period: restoredRun.runState.lastClosedDate.slice(0, 7) });
      let previousBabDate = '';
      for (const [index, date] of babDates.entries()) {
        if (date === null && !previousBabDate) continue;
        const record = babState[index];
        const effectiveDate = record.type === 'usage'
          ? restoredOrders.finishedEvents.find(event => event.id === record.fields.lotId).date : record.fields.date;
        if (typeof date !== 'string' || date < effectiveDate || date < previousBabDate
          || (date !== restoredRun.runState.currentDate && !Object.hasOwn(restoredRun.runState.dayCloseFingerprints, date))) {
          throw new Error('BAB-Erfassungsdatum stimmt nicht mit dem Beleg und dem Laufkalender überein.');
        }
        previousBabDate = date;
      }
      paymentProjection(restoredProcurement, restoredOrders, restoredRun.identity, candidate, invoiceState, paymentState,
        { records: babState, dates: babDates, payments: workshopPaymentState });
      const production = bookingDates.length
        ? projectV4ProductionBooking({ liveOrders: restoredOrders, procurement: restoredProcurement, invoices: invoiceState,
          babRecords: babState, babRecordedDates: babDates, bookingDates, startDate: restoredRun.identity.startDate,
          throughDate: restoredRun.runState.lastClosedDate }) : { postings: [] };
      if (bookingFingerprint !== null && bookingFingerprint !== await fingerprintV4Json(production.postings)) {
        throw new Error('Herstellkostenbuchungen stimmen nicht mit dem gespeicherten Buchungsnachweis überein.');
      }
      if (invoiceState.some(invoice => invoice.id !== `ER-${invoice.receiptId}`
        || !Object.hasOwn(restoredRun.runState.dayCloseFingerprints, invoice.date))
        || [...paymentState, ...workshopPaymentState].some(payment => !Object.hasOwn(restoredRun.runState.dayCloseFingerprints, payment.date))
        || bookingDates.some(date => !Object.hasOwn(restoredRun.runState.dayCloseFingerprints, date))) {
        throw new Error('Lieferantenrechnung benötigt ihre eindeutige Belegkennung und einen abgeschlossenen Arbeitstag.');
      }
      const actionDates = [...restoredOrders.actions, ...restoredProcurement.actions.filter(action => action.type !== 'consume'),
        ...invoiceState, ...paymentState, ...workshopPaymentState, ...bookingDates.map(date => ({ date }))]
        .map(action => action.date);
      if (new Set(actionDates).size !== actionDates.length) {
        throw new Error('Der Spielstand enthält mehrere tagesabschließende Aktionen am selben Arbeitstag.');
      }
    }
    run = restoredRun;
    liveOrder = null;
    freeOrders = restoredOrders;
    physicalProcurement = restoredProcurement;
    supplierInvoices = invoiceState;
    supplierPayments = paymentState;
    workshopPayments = workshopPaymentState;
    productionBookingDates = bookingDates;
    babRecords = babState;
    babRecordedDates = babDates;
    selectedBabPeriod = null;
    monthCloseCache = null;
    finance = candidate ? {
      invoiceSource: candidate.invoiceSource,
      financeOpening: candidate.financeOpening,
      financeLedger: candidate.financeLedger,
    } : null;
    notify('Spielstand geprüft und vollständig geladen.');
  } catch (error) { notify(`Laden abgebrochen: ${error.message || 'ungültiger Spielstand'}`, true); }
  finally { busy = false; render(); }
});
render();
