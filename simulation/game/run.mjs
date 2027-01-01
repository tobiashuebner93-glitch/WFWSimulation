import { applyPropertyPurchase, createPropertyPurchaseState, garchingPurchaseTerms, propertyInstallmentDue, propertySaleBlock } from './property-purchase.mjs';
import { propertyPurchaseAccounting } from './property-accounting.mjs';
import { acceptManufacturingLicense, manufacturingLicenseQuote, remainingManufacturingLicenseUnits,
  projectOwnRightOffer, changeOwnRightOffer, grantOrderId } from './manufacturing-license.mjs';
import { grantInvoiceEffect, grantPaymentEffect } from './license-grant-finance.mjs';
import { availableTaxPreparations, recordTaxPreparation } from './tax-preparation.mjs';
import { measureSelectionPlans, releaseMeasure } from './measure-selection.mjs';
import { toolDepreciation } from './workplace-tools.mjs';
import { isCustomerReceipt } from './receivables.mjs';
import { agencyMonthlyCosts } from './agency.mjs';
import { runProofs } from './run-proof.mjs';
import { dailyQuestionLimit, nextDailyQuestion } from './daily-learning.mjs';
import { guidedCases } from './guided-learning.mjs';
import { transferOperation } from './m3-transfer.mjs';
import { transferFinance } from './m3-finance.mjs';
import { formationFundingView, formationPrivateOpeningCents, recordFormation } from './formation-record.mjs';
import { previewDirectApproach, prepareDirectApproach, directApproachReview } from './marketing-workflow.mjs';
import { purchaseInquiryProgress, applyOperatingGoal } from '../app/operating-goals.mjs';
import { compactMill, compactMillLease, leasePeriods, machineDepreciation, machineInstallmentDue, machineInstallmentQuote } from './machine-asset.mjs';
import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { LEGAL_FORM_QUALITY_CASES, evaluateLegalFormChoice, projectLegalForms } from '../management/legal-forms.mjs';
import { projectExam } from '../learning/exam.mjs';
import { projectStudy } from '../learning/study.mjs';
import { apprenticeshipWage } from './apprenticeship.mjs';
import { projectQualityTraining } from '../leadership/quality-training.mjs';
import { projectTeam } from '../leadership/team.mjs';
import { compareFinancingPayments } from '../finance/finance-quality.mjs';
import { getV3SupplierScenarioQuotes } from '../operations/v3-product-lifecycle.js';
import {
  createStockPurchasing, issueStock, orderStock, receiveStock, recordStockInvoice, reserveStock, stockMaterialBalance,
} from './stock-purchasing.mjs';

import { createOperations, operationActions, applyOperation, advanceOperations, operationViews, resaleSource, availableOn, propertyTarget, recordProjectWork, bindStockAllocation, previewStockQuotes, stockDeliveryDay, stockMaterialChoices } from './operations.mjs';
import { ownerDrawEffect, OWNER_DRAW_TARGET_CENTS, createLedger, applyFinancialEffects, closeLedgerMonth, ledgerView, receivableStatus, vatReturns, propertyDepreciationEffect, formatEuroCents, postStockInvoice, payStockInvoice, registerStockAllocation, isPostedStockInvoice } from './ledger.mjs';
import { initialEnvironment, marketActions, changeMarket, createMarketing, campaignCostCents, campaignActions, startCampaign, inviteBoost, linkCampaign, nextInquiry, reportMarket, inquiryKind } from './environment.mjs';
import { advanceEconomy, effectiveMarket } from './economy.mjs';
import { projectCostReport } from './cost-report.mjs';
import { isoDay, isWorkday, taxCents, vatDueDate } from './profile.mjs';
import { createCredit, drawCredit, repayCredit, accrueCreditDay, closeCreditMonth, refreshCreditLimit, creditView, addCreditRate } from './credit.mjs';
import { createManagement, managementActions, changeManagement, applyPurchaseControl, managementMetrics, managementWeeks } from './management.mjs';

const learningItem = {
  id: 'V13-LERN-RECHNUNG', question: 'Welche Aussage passt zur eben gestellten Rechnung?',
  options: ['Der Beleg eröffnet eine Forderung. Erst der belegte Zahlungseingang erhöht die Bank.',
    'Die Bruttorechnung erhöht sofort das Bankguthaben.', 'Die Rechnung kann erst nach dem Kundeneingang als Vorgang erfasst werden.'],
  correct: 0, explanation: 'Rechnung und Zahlung sind verschiedene Geschäftsvorfälle. Die Rechnung eröffnet zunächst einen Kundenposten.',
};
const liveProof = {
  'contract': ['Vertrag', 'Was verbindet der bestätigte Vertrag mit dem Auftrag?', 'Die freigegebene Angebotsfassung und deren Preis', 'Den erwarteten Zahlungseingang als Guthaben', 'Die aktuelle unverbindliche Marktpreisprognose'],
  'inspection': ['Qualitätsprüfung', 'Welcher Nachweis gehört zur Freigabe?', 'Messwert und Zielvorgabe des vereinbarten Auftrags', 'Nur der Name des Lieferanten', 'Der Betrag der Kundenzahlung'],
  'delivery': ['Kundenzustellung', 'Was zeigt dieser Beleg?', 'Die Übergabe an den Empfänger', 'Bei jedem Werk automatisch die Bestellerabnahme', 'Die Auszahlung an den Lieferanten'],
  'purchase-receipt': ['Wareneingang', 'Welche Folge dokumentiert dieser Beleg?', 'Physischer Materialzugang', 'Kundenzahlung', 'Bestellerabnahme'],
  'supplier-invoice': ['Lieferantenrechnung', 'Welche Verpflichtung entsteht aus diesem Beleg?', 'Offener Lieferantenposten', 'Kundenforderung', 'Ausgezahlter Kredit'],
  'supplier-payment': ['Lieferantenzahlung', 'Was sinkt beim belegten Zahlungsvorgang?', 'Bank und offene Lieferantenverbindlichkeit', 'Nur der Materialbestand', 'Die Kundenforderung'],
  'production-cost': ['Fertigungsnachweis', 'Welche Kosten werden hier dem Auftrag zugeordnet?', 'Belegte Material- und Arbeitskosten', 'Der Bruttoverkaufspreis', 'Der gesamte Bankbestand'],
  'customer-invoice': ['Kundenrechnung', 'Was verändert die Rechnung zunächst?', 'Offene Forderung und Erlös', 'Bankeingang in gleicher Höhe', 'Die Zahl der Beschäftigten'],
  'export-invoice': ['CHF-Ausfuhrrechnung', 'Was bleibt zwischen Rechnung und Zahlung in CHF fest?',
    'Der vom Kunden geschuldete Rechnungsbetrag', 'Der EUR-Gegenwert der Bankgutschrift', 'Der Kurs am Zahlungstag'],
  'export-payment': ['CHF-Zahlung', 'Warum kann die EUR-Gutschrift vom gebuchten Forderungswert abweichen?',
    'Die Bank rechnet die Zahlung zum Zahlungstagskurs um', 'Die Stückzahl wird rückwirkend geändert', 'Der Lieferantenpreis wurde erhöht'],
  'customer-payment': ['Kundeneingang', 'Was gleicht der Eingang aus?', 'Den zugehörigen offenen Kundenposten', 'Den Fertigungsplan', 'Eine Lieferantenrechnung'],
  'tax-payment': ['SimTAX-Abführung', 'Welchen Saldo mindert die modellierte Abführung?', 'Die SimTAX-Zahllast', 'Den Nettoverkaufspreis', 'Die physische Lagermenge'],
};
const swissFranc = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'CHF' });
function asCurrency(cents, currency = 'EUR') {
  if (currency === 'EUR') return formatEuroCents(cents);
  if (currency === 'CHF') return swissFranc.format(cents / 100);
  return (cents / 100).toLocaleString('de-DE', { style: 'currency', currency });
}
function orderProofs(orders) {
  return orders.flatMap(order => [
    ...(order.contractId ? [{ id: order.contractId, kind: 'contract', orderId: order.id, day: order.acceptedDay, amount: order.offer.netCents,
      ...(order.offer.currency ? { currency: order.offer.currency } : {}) }] : []),
    ...(order.inspection ? [{ id: order.inspection.id, kind: 'inspection', orderId: order.id, day: order.inspection.day, amount: null }] : []),
    ...(order.deliveryId ? [{ id: order.deliveryId, kind: 'delivery', orderId: order.id, day: order.deliveredDay, amount: null }] : []),
  ]);
}
const caseId = 'V13-WERKSTATT-BETRIEB';
const rulesVersion = 'V13-BETRIEB-18';
export const garageStart = Object.freeze({ domain: 'start', action: 'garage' });
export const garageFixture = Object.freeze({ domain: 'start', action: 'garage-fixture' });

export function ownerPrivateBalanceCents(state) {
  return (state.privateAccount?.balanceCents ?? formationPrivateOpeningCents) + state.balances.ownerDrawings;
}

function taxablePerformance(order, day) {
  const source = resaleSource(order);
  return { id: order.id + ':taxable-performance', kind: 'taxable-performance',
    orderId: order.id, day, amount: order.offer.netCents,
    performanceId: order.kind === 'werk' ? order.workAcceptance.id : order.shipment.id,
    ...(source ? { resaleSource: source } : {}),
    ...(order.customerPrepayment ? { advanceId: order.customerPrepayment.id } : {}) };
}

export function projectGarageOpening() {
  const ops = createOperations({ solo: true });
  const ledger = createLedger();
  return {
    date: isoDay(0),
    premises: { kind: 'garage', tenure: 'rented' },
    taxProfile: { regime: 'regular', basis: 'accrual', domesticStandardRateBps: 1900 },
    operations: operationViews(ops),
    balances: { ...ledger.balances },
  };
}

function operatingPlanActual(plan, close) {
  if (!close || close.reconciliation !== 'PASS') return null;
  const grossProfitCents = close.revenueCents - close.cogsCents;
  return { bankCents: close.bankClosingCents, grossProfitCents,
    bankVarianceCents: close.bankClosingCents - plan.bankReserveCents,
    grossProfitVarianceCents: grossProfitCents - plan.grossProfitCents };
}

function costCorrections(close, ledger, day) {
  return (close?.costReport?.manufacturingPreview ?? []).filter(row => !row.reviewRequired &&
    ledger.orders[row.orderId]?.receipt).map(row => ({
      id: 'HK:' + row.sourceId + ':' + row.orderId, kind: 'manufacturing-adjustment',
      day, orderId: row.orderId, sourceId: row.sourceId, amount: row.cents,
    })).filter(event => !Object.hasOwn(ledger.sourceIds, event.id));
}

export function projectRun(events = []) {
  return replayRun(events);
}

export function previewStockIssue(events, orderId) {
  return replayRun(events, undefined, { stockIssuePreview: { orderId } });
}

function projectTeamCase(decisions) {
  return projectTeam(['team-standard', 'handover-structured', ...decisions]);
}

function projectCaseView(caseState) {
  const view = projectTeamCase(caseState.decisions).views.project;
  return { ...view, orderId: caseState.orderId, workId: caseState.workId,
    evidence: view.evidence.map((entry, index) => {
      if (index === 0) return entry;
      const detail = entry.id === 'V11-PROJ-FOLGE' && caseState.workId
        ? caseState.decisions.includes('present-board')
          ? 'Pilotzeit für den verknüpften Auftrag erfasst. Fertigung und Prüfung folgen dem Auftrag.'
          : 'Nacharbeit der Unterlagen für den verknüpften Auftrag erfasst. Die Freigabe bleibt offen.'
        : entry.detail.replace(/^\d{4}-\d{2}-\d{2} · /, '');
      return { ...entry, detail: isoDay(caseState.actionDays[index - 1]) + ' · ' + detail };
    }) };
}

function supplierNotices(orders, day) {
  return orders.flatMap(({ id: orderId, procurement }) => {
    if (!procurement?.invoiceId || !Number.isSafeInteger(procurement.due)) return [];
    return [[10, 'Zahlungserinnerung'], [24, 'Mahnung']].flatMap(([offset, title]) => {
      const noticeDay = procurement.due + offset;
      if (day < noticeDay || (procurement.paidDay != null && procurement.paidDay < noticeDay)) return [];
      const invoiceId = procurement.invoiceId;
      return [{ id: 'LIEFERANT-' + offset + '-' + invoiceId, orderId, invoiceId, day: noticeDay,
        title: title + ' · ' + invoiceId, supplierNotice: true }];
    });
  });
}

function pendingStockReceipts(stock, ledger, day) {
  const pending = [];
  for (const { id, receipt, material, unit } of stock.purchases) {
    if (!receipt || receipt.day > day) continue;
    const proof = ledger.stockInvoices?.[id];
    if (isPostedStockInvoice(proof) && proof.receiptId === receipt.id && proof.day <= day) continue;
    pending.push({ purchaseId: id, receiptId: receipt.id, day: receipt.day, units: receipt.units,
      material, materialLabel: stockMaterialChoices.find(row => row.id === material).label,
      unit: unit ?? (material === 'parts' ? 'Stück' : 'kg') });
  }
  return pending;
}

function stockPurchaseView(stock, ledger) {
  return { purchases: stock.purchases.map(({ unitCents, freightCents, netCents, receipt, invoice, ...purchase }) => ({
    ...purchase, quotedUnitCents: unitCents, quotedFreightCents: freightCents,
    quotedNetCents: netCents,
    valuationStatus: isPostedStockInvoice(ledger.stockInvoices?.[purchase.id]) ? 'POSTED' : 'PENDING',
    ...(isPostedStockInvoice(ledger.stockInvoices?.[purchase.id]) ? {
      invoiceEvidence: { id: ledger.stockInvoices[purchase.id].invoiceId,
        documentId: ledger.stockInvoices[purchase.id].documentId,
        invoiceDay: ledger.stockInvoices[purchase.id].invoiceDay,
        dueDay: ledger.stockInvoices[purchase.id].dueDay,
        netCents: ledger.stockInvoices[purchase.id].netCents,
        taxCents: ledger.stockInvoices[purchase.id].taxCents,
        grossCents: ledger.stockInvoices[purchase.id].grossCents, status: 'POSTED' },
    } : invoice ? { invoiceEvidence: { ...invoice, status: 'UNVERIFIED' } } : {}),
    ...(receipt ? { receipt: { id: receipt.id, day: receipt.day, sequence: receipt.sequence,
      units: receipt.units, remainingUnits: receipt.remainingUnits } } : {}),
  })), ...(stock.reservations?.length ? { reservations: stock.reservations.map(row => ({ ...row })) } : {}) };
}

function stockIssueView(stock, order, day) {
  if (!order || order.status !== 'contract' || order.procurement || order.stockAllocationId || order.workMinutes || order.receiptDay !== null ||
      !order.spec || !order.offer) {
    throw new RangeError('Die Entnahmevorschau benötigt einen angenommenen Fertigungsauftrag ohne auftragsbezogenen Materialbezug.');
  }
  const { material, materialPerUnit } = order.spec;
  const units = materialPerUnit * order.offer.units;
  const preview = issueStock(structuredClone(stock), {
    day, orderId: order.id, issueId: 'VORRAT-VORSCHAU:' + order.id, material, units,
  });
  const { netCents, lots } = preview.issues.at(-1);
  const remaining = stockMaterialBalance(preview, material);
  return { status: 'UNVERIFIED_PREVIEW', posted: false, day, orderId: order.id, material, units,
    estimatedNetCents: netCents, lots, remaining: { units: remaining.units, estimatedNetCents: remaining.netCents } };
}

function replayRun(events, purchaseReview, { forSave = false, stockIssuePreview, campaignTrial } = {}) {
  if (!Array.isArray(events)) throw new TypeError('Spielvorgänge müssen als Liste vorliegen.');
  let day = 0;
  const garage = events[0]?.domain === 'start' && [garageStart.action, garageFixture.action].includes(events[0]?.action)
    && Object.keys(events[0]).length === 2;
  const liveMarket = garage && events[0].action === garageStart.action;
  const readMail = new Set();
  const reports = [];
  let ledger = createLedger({ regularVat: garage });
  let market = initialEnvironment();
  let economy = liveMarket ? advanceEconomy(null, isoDay(0).slice(0, 7)) : null;
  let credit = createCredit({ mroSchedule: [economy ?
    { fromDay: 0, mroBps: economy.mroBps, source: 'V13-Geldpolitik:' + economy.period } :
    { fromDay: 0, mroBps: 265, source: 'V4-Szenarioanker Beta, synthetisch' }] });
  const marketing = createMarketing();
  let pending = null;
  let machineLoan = null;
  let millLease = null;
  let reputation = 50;
  let ops = createOperations({ solo: garage });
  let businessTransfer = null;
  const management = createManagement({ staffName: ops.people[1]?.name });
  const exam = [];
  const legalChoices = [];
  let formation = null;
  let operatingGoals = {};
  let inquiryGoalStart = null;
  const purchaseInquiries = [];
  const comparisonInquiries = [];
  let directApproachPlan = null;
  const study = [];
  const effectHistory = [];
  const closes = [];
  const answered = [];
  const dailyAnswers = [];
  const guidedAnswers = [];
  const usedProofs = new Set();
  const receivableCases = new Map();
  const customerRelations = new Map();
  const customerFollowUps = [];
  const measureDecisions = [];
  const monthlyPlans = new Map();
  let propertyPurchase = createPropertyPurchaseState();
  let stockPurchasing = createStockPurchasing();
  const freeStockUnits = () => stockPurchasing.purchases.reduce((units, row) =>
    units + (row.receipt?.remainingUnits ?? 0), 0);
  let ownRightOffer = null;
  const trainingDecisions = [];
  let projectCase = null;
  const projectOrders = () => ops.orders.filter(order => order.status === 'contract' &&
    !order.internalLicenseLot && !order.replacementOf && !order.workMinutes);
  const propertyFunding = liveMarket ? propertyPurchaseAccounting() : null;
  const ownBankCents = () => Math.max(0, ledger.balances.bank - credit.principalCents);
  const taxPreparations = [];
  const closedPeriod = period => closes.some(row => row.period === period);

  function receivableCaseMessage(row) {
    return { ...row, day: row.deliveryDay, correctionPending: closedPeriod(row.period) && row.bookedDay === undefined,
      title: 'Ausfallnachweis ' + row.invoiceId,
      receivable: receivableStatus(ledger, row.orderId, day) };
  }

  const defaultPlans = new Set();
  function licenseOffer() {
    if (!liveMarket || ops.manufacturingLicense) return null;
    const quote = manufacturingLicenseQuote(day);
    if (isoDay(quote.firstDay).slice(0, 7) !== isoDay(quote.lastDay).slice(0, 7)) return null;
    return quote;
  }

  const delegatedBuyerAvailable = () => {
    const buyer = ops.people.find(person => person.id === 'E02');
    return Boolean(buyer && availableOn(buyer, day));
  };

  function post(effects) {
    if (!effects?.length) return;
    const postings = [];
    for (const effect of effects) {
      postings.push(effect);
      if (isCustomerReceipt(effect.kind)) {
        const updated = repayCredit(credit, effect, { replayOwnedCredit: true });
        credit = updated.credit;
        if (updated.effect) postings.push(updated.effect);
      }
    }
    // The ledger belongs to this replay. A rejected event aborts the entire projection.
    applyFinancialEffects(ledger, postings, { replayOwnedLedger: true });
    effectHistory.push(...postings);
    const invoice = effects.find(row => row.kind === 'customer-invoice' || row.kind === 'export-invoice');
    if (invoice && !pending && !answered.some(row => row.kind === 'stop')) {
      pending = { id: learningItem.id, orderId: invoice.orderId, proofId: invoice.id, amount: invoice.amount };
    }
  }

  function settleLeaseRates() {
    if (!millLease || !isWorkday(day)) return;
    for (const row of millLease.periods.slice(0, millLease.billed)) {
      if (day < row.dueDay) break;
      const invoiceId = 'CNC-LEASING:' + row.period;
      const invoice = ledger.overhead[invoiceId];
      if (invoice?.paidDay === null && ledger.balances.bank >= invoice.amount) {
        post([{ id: 'ZAHLUNG:' + invoiceId, kind: 'operating-payment', invoiceId, amount: invoice.amount, orderId: null, day }]);
      }
    }
  }

  function optionFinanceQuote() {
    const finalPeriod = millLease.periods.at(-1);
    const closingCosts = millLease.status === 'active' && isoDay(day).startsWith(finalPeriod.period) ?
      ops.premises.monthlyRentCents + compactMillLease.monthlyNetCents + taxCents(compactMillLease.monthlyNetCents) : 0;
    return machineInstallmentQuote(Math.max(0, ledger.balances.bank - closingCosts), credit.limitCents,
      credit.principalCents + (machineLoan?.principalCents ?? 0), day, compactMillLease.optionAsset.grossCents);
  }

  for (const event of garage ? events.slice(1) : events) {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(event, 'domain') || !Object.hasOwn(event, 'action')) {
      throw new TypeError('Ungültiger Betriebsvorgang.');
    }
    const { domain, action } = event;
    if (businessTransfer && domain === 'operations' && typeof action === 'string' && action.startsWith('order-O002-')) {
      throw new RangeError('O002 bleibt beim Einzelunternehmen.');
    }
    if (domain === 'clock' && action === 'next-day') {
      if (pending) throw new RangeError('Beantworte zuerst das offene Lernereignis.');
      const licenseInvoice = grantInvoiceEffect(ownRightOffer?.contract, day);
      if (licenseInvoice) post([licenseInvoice]);
      const currentMonth = isoDay(day).slice(0, 7);
      const nextMonth = isoDay(day + 1).slice(0, 7);
      const exportAwaitingInvoice = currentMonth !== nextMonth &&
        ops.orders.find(order => order.exportSwiss && order.status === 'delivered');
      if (exportAwaitingInvoice) {
        throw new RangeError('Monatsabschluss wartet auf Ausfuhrnachweis und CHF-Rechnung für ' + exportAwaitingInvoice.id + '.');
      }
      const leasePeriod = millLease?.periods[millLease.billed];
      if (leasePeriod?.day === day) {
        post([{ id: 'CNC-LEASING:' + leasePeriod.period, kind: 'operating-cost', category: 'lease-rate',
          amount: compactMillLease.monthlyNetCents, day, orderId: null }]);
        millLease.billed++;
      }
      settleLeaseRates();
      if (millLease?.status === 'option') {
        millLease.status = 'returned';
        millLease.returnedDay = day;
      }
      if (liveMarket && isWorkday(day)) {
        const due = ops.orders.filter(({ procurement }) => procurement?.automaticPayment === true &&
          procurement.paidDay === null && procurement.due <= day)
          .sort((a, b) => a.procurement.due - b.procurement.due ||
            a.receiptDay - b.receiptDay || a.procurement.invoiceId.localeCompare(b.procurement.invoiceId, 'de'));
        for (const order of due) {
          const net = order.procurement.amount;
          if (ledger.balances.bank >= net + taxCents(net)) {
            post(applyOperation(ops, 'order-' + order.id + '-pay-supplier', day));
          }
        }
      }
      credit = accrueCreditDay(credit, day, { replayOwnedCredit: true });
      if (currentMonth !== nextMonth) {
        if (garage) {
          const monthDays = Number(isoDay(day).slice(-2));
          const leasedDays = ops.millRentStart === undefined ? 0 : Math.min(monthDays, day - ops.millRentStart + 1);
          const machineRent = Math.round(ops.millRentCents * leasedDays / monthDays);
          const depreciation = machineDepreciation(ops.millPurchase, day);
          const buildingDepreciation = propertyPurchase.purchase && propertyDepreciationEffect(ledger, day);
          const personnel = ops.people.filter(person => person.monthlyCostCents && person.hiredDay <= day).map(person => ({
            id: 'PERSONAL:' + person.id + ':' + currentMonth, day, kind: 'operating-cost', category: 'personnel',
            amount: Math.round(person.monthlyCostCents * Math.min(monthDays, day - person.hiredDay + 1) / monthDays),
          }));
          post([
            ...personnel,
            ...agencyMonthlyCosts(ops.people, day),
            ...(depreciation ? [depreciation] : []),
            ...(buildingDepreciation ? [buildingDepreciation] : []),
            ...(ops.workplaceTools ?? []).map(tool => toolDepreciation(tool, day)).filter(Boolean),
            ...(ops.premises.monthlyRentCents ? [{ id: 'MIETE:' + currentMonth, day, kind: 'operating-cost',
              category: 'premises', amount: ops.premises.monthlyRentCents, layoutId: ops.premises.layout.id }] : []),
            ...(machineRent ? [{ id: 'CNC-MIETE:' + currentMonth, day, kind: 'operating-cost', category: 'machine', amount: machineRent }] : []),
          ]);
        }
        const interest = closeCreditMonth(credit, day, ledger.balances.bank);
        credit = interest.credit;
        if (interest.effect) post([interest.effect]);
        ledger = closeLedgerMonth(ledger, currentMonth);
        const close = ledger.months.at(-1);
        // Keep the reporting-date facts even when the invoice arrives in a later month.
        const pending = pendingStockReceipts(stockPurchasing, ledger, day);
        const snapshot = garage ? { ...close, costReport: projectCostReport(ops, close, day, ledger.journal),
          ...(pending.length ? { valuationStatus: 'PENDING', pendingStockReceipts: pending } : {}) } : close;
        if (garage) ledger = { ...ledger, months: [...ledger.months.slice(0, -1), snapshot] };
        closes.push(snapshot);
        if (liveMarket) economy = advanceEconomy(economy, nextMonth);
        if (liveMarket) reports.push({ id: 'MARKT-' + currentMonth, day: day + 1,
          title: 'Marktbericht ' + currentMonth, rows: reportMarket(ops.orders, currentMonth) });
      }
      day++;
      directApproachPlan = null;
      if (marketing.active?.endDay < day) marketing.active = null;
      if (millLease?.status === 'active' && day === millLease.optionDay) {
        millLease.status = 'option';
        ops.devices.mill = false;
      }
      const staff = ops.people.find(person => person.id === 'E02');
      if (staff && day >= (staff.hiredDay ?? 0)) management.staffName = staff.name;
      if (economy && currentMonth !== nextMonth) credit = addCreditRate(credit, day, economy.mroBps, 'V13-Geldpolitik:' + economy.period);
      if (['04-01', '07-01', '10-01', '01-01'].includes(isoDay(day).slice(5))) {
        const prior = ledger.months.at(-1);
        credit = refreshCreditLimit(credit, day, { priorClosingPeriod: prior.period, balanceSheetCents: prior.balanceSheetCents });
      }
      const effects = advanceOperations(ops, day, reputation, receivableCases).map(effect => {
        if (effect.kind !== 'customer-payment' || !defaultPlans.has(effect.orderId)) return effect;
        const order = ops.orders.find(row => row.id === effect.orderId);
        order.status = 'defaulted';
        order.paidDay = null;
        order.defaultDay = day;
        return { ...effect, id: effect.orderId + ':customer-final-default', kind: 'customer-final-default' };
      });
      post(effects);
      const trainingWage = garage && apprenticeshipWage(ops.apprentice, day);
      if (trainingWage) post([trainingWage]);
      for (const order of ops.orders.filter(row => row.replacementOf && row.deliveredDay === day)) {
        const job = ledger.orders[order.id];
        post([{ id: 'WARRANTY:' + order.deliveryId, kind: 'warranty-replacement-delivered', orderId: order.id,
          originalOrderId: order.replacementOf, returnId: order.returnId, proofId: order.deliveryId, day,
          amount: job.production.totalCents + (job.additionalCostCents ?? 0) }]);
      }
      for (const row of receivableCases.values()) {
        const { orderId, invoiceId } = row;
        if (row.remainingPaymentDay === day) {
          const order = ops.orders.find(item => item.id === orderId);
          const proofId = 'BANK-REST-' + row.id;
          post([{ id: 'customer-part-payment:' + proofId, kind: 'customer-part-payment',
            orderId, invoiceId, proofId, day, amount: order.invoice.gross - row.amount }]);
          order.status = 'defaulted';
        }
        if (row.recoveryDay === day) {
          const proofId = 'BANK-NACH-' + row.id;
          post([{ id: 'customer-recovery:' + proofId, kind: 'customer-recovery', orderId, invoiceId,
            writeOffId: 'customer-write-off:' + row.id, proofId, day, amount: Math.ceil(row.amount * 0.4) }]);
        }
      }
      const installment = machineInstallmentDue(machineLoan, day, ledger.balances.bank);
      if (installment) {
        if (installment.effect) post([installment.effect]);
        machineLoan = installment.loan;
      }
      settleLeaseRates();
      if (garage) post(ops.orders.filter(order => order.kind === 'kauf' && !order.exportSwiss && !order.replacementOf && order.shipment?.day === day)
        .map(order => taxablePerformance(order, day)));
      if (liveMarket) {
        const currentMarket = effectiveMarket(market, economy);
        const demand = {
          demandIndex: Math.round(currentMarket.demandIndex * (ops.premises.demandFactor ?? 1)),
          foreignDemand: currentMarket.foreignDemand, publicDemand: currentMarket.publicDemand,
          reputation, customerRelations,
        };
        const uplift = inviteBoost(marketing, 'order-request-' + inquiryKind(day), day);
        const inquiry = nextInquiry(day, { ...demand, campaignUplift: uplift });
        // Compare the same daily market inputs and draw, removing only the direct campaign.
        const direct = uplift && marketing.active?.startDay !== undefined;
        const comparison = direct ? nextInquiry(day, demand) : inquiry;
        if (inquiryGoalStart !== null && comparison?.kind === 'kauf') {
          comparisonInquiries.push({ day, date: isoDay(day) });
        }
        if (inquiry) {
          const actionId = 'order-request-' + inquiry.kind;
          ops.market = { ...currentMarket, campaignUplift: marketing.active?.startDay !== undefined ? 0 : uplift };
          applyOperation(ops, actionId, day, inquiry);
          if (businessTransfer) ops.orders.at(-1).entityId = formation.id;
          if (inquiryGoalStart !== null && inquiry.kind === 'kauf') {
            purchaseInquiries.push({ id: ops.orders.at(-1).id, day, date: isoDay(day) });
          }
          if (direct && !comparison) marketing.active.additionalIds.push(ops.orders.at(-1).id);
          if (uplift) linkCampaign(marketing, ops.orders.at(-1));
        }
      }
    } else if (liveMarket && domain === 'swiss-export' && action === 'request') {
      if (day < 3 || ops.orders.some(order => order.exportSwiss)) throw new RangeError('Die Schweizer Anfrage ist derzeit nicht verfügbar.');
      ops.market = { ...effectiveMarket(market, economy), demandIndex: 100, campaignUplift: 0 };
      applyOperation(ops, 'order-request-kauf', day, { kind: 'kauf', exportSwiss: true, units: 4, budgetFactor: 110,
        size: 'Kleinserie · Schweiz', endsOn: day + 4, responseDays: 2,
        customer: { id: 'K-CH-01', name: 'Alpen Industrie AG (Basel)', relation: 90, paymentMoral: 96, lateDays: 0 } });
    } else if (liveMarket && domain === 'property-purchase' &&
        ['request-loan', 'issue-loan-offer', 'accept-loan-offer'].includes(action)) {
      const result = applyPropertyPurchase(propertyPurchase, action, day);
      if (result.error) throw new RangeError('Kreditanfrage, Angebot und Annahme müssen in dieser Reihenfolge vorliegen.');
      propertyPurchase = result.state;
    } else if (liveMarket && domain === 'property-purchase' && action === 'complete-purchase') {
      const { facilityId, loanId, collateralCents, purchasePriceCents } = garchingPurchaseTerms;
      const proof = kind => ({ id: 'MODELL-GARCHING:' + kind, facilityId, day });
      const security = { loanId, amountCents: collateralCents };
      const result = applyPropertyPurchase(propertyPurchase, action, day, {
        bankCents: ownBankCents(), accounting: propertyFunding,
        proofs: {
          notarial: { ...proof('KAUFVERTRAG'), purchasePriceCents },
          priorityNotice: proof('VORMERKUNG'),
          collateralAuthorization: { ...proof('BEWILLIGUNG'), ...security },
          collateral: { ...proof('GRUNDSCHULD'), ...security },
          handover: proof('UEBERGABE'),
        },
      });
      if (result.error) throw new RangeError({
        property_loan_not_accepted: 'Für die Übergabe fehlt das angenommene Darlehensangebot.',
        property_handover_period_invalid: 'Die Werkstattübergabe ist nur am ersten Kalendertag eines Monats möglich.',
        property_funds_insufficient: 'Das eigene Bankguthaben deckt den Kauf und die reservierten Modellnebenkosten nicht.',
      }[result.error] ?? 'Die Modellbelege für die Werkstattübergabe sind unvollständig.');
      const target = propertyTarget(ops, facilityId, day);
      post([{ ...result.effect, ...propertyFunding.purchaseAllocation, amount: purchasePriceCents, orderId: null }]);
      ops.premises = target;
      delete ops.trainingSiteReview;
      propertyPurchase = result.state;
    } else if (liveMarket && domain === 'property-purchase' && typeof action === 'string' && action.startsWith('record-charge:')) {
      const charge = propertyFunding.charges.find(row => row.id === action.slice('record-charge:'.length));
      if (!charge || !propertyPurchase.purchase ||
          (charge.id === 'purchase-registry' && !propertyPurchase.ownership)) {
        throw new RangeError('Der Modellnebenkostenbeleg ist noch nicht verfügbar.');
      }
      post([{ id: charge.modelReference, kind: 'property-charge-invoice', orderId: garchingPurchaseTerms.id,
        chargeId: charge.id, amount: charge.grossCents, day }]);
    } else if (liveMarket && domain === 'property-purchase' && action === 'record-title') {
      const paidDay = ledger.overhead['V13-MODELL-GARCHING-TRANSFER-TAX']?.paidDay;
      if (paidDay == null || paidDay >= day) throw new RangeError('Die Modellumschreibung ist frühestens am Tag nach der Steuerzahlung möglich.');
      const proof = kind => ({ id: 'MODELL-GARCHING:' + kind, facilityId: garchingPurchaseTerms.facilityId, day });
      const result = applyPropertyPurchase(propertyPurchase, action, day, {
        proofs: { conveyance: proof('AUFLASSUNG'), taxClearance: proof('UNBEDENKLICH'), title: proof('GRUNDBUCH') },
      });
      if (result.error) throw new RangeError('Die Modellumschreibung benötigt einen übernommenen und noch nicht umgeschriebenen Standort.');
      propertyPurchase = result.state;
    } else if (liveMarket && domain === 'property-purchase' && action === 'pay-installment') {
      const result = applyPropertyPurchase(propertyPurchase, action, day, { bankCents: ledger.balances.bank });
      if (result.error) throw new RangeError('Für die Werkstattrate muss eine fällige Rate vollständig gedeckt sein.');
      post([{ ...result.effect, orderId: null }]);
      propertyPurchase = result.state;
    } else if (liveMarket && domain === 'training-case') {
      projectQualityTraining([...trainingDecisions, action]);
      trainingDecisions.push(action);
    } else if (liveMarket && domain === 'project-case-start') {
      if (projectCase || !projectOrders().some(order => order.id === action)) {
        throw new RangeError('Das Projekt benötigt einen offenen Fertigungsauftrag ohne ausgelöste Arbeit.');
      }
      projectCase = { orderId: action, startedDay: day, decisions: [], actionDays: [], workId: null };
    } else if (liveMarket && domain === 'project-case') {
      if (!projectCase) throw new RangeError('Wähle zuerst einen Fertigungsauftrag für die Projektmoderation.');
      const current = projectTeamCase(projectCase.decisions);
      if (!current.views.project.actions.some(row => row.id === action)) {
        throw new RangeError('Dieser Projektschritt ist im aktuellen Stand nicht verfügbar.');
      }
      const next = projectTeamCase([...projectCase.decisions, action]);
      const minutes = next.metrics.minutesCommitted - current.metrics.minutesCommitted;
      if (minutes) {
        if (!projectOrders().some(order => order.id === projectCase.orderId)) {
          throw new RangeError('Für die Projektarbeit muss der verknüpfte Fertigungsauftrag noch offen und unbegonnen sein.');
        }
        projectCase.workId = recordProjectWork(ops, projectCase.orderId, day, minutes);
      }
      projectCase.decisions.push(action);
      projectCase.actionDays.push(day);
    } else if (liveMarket && domain === 'manufacturing-license-grant') {
      if (action === 'receive-payment') {
        const grantAccount = ledger.orders[grantOrderId];
        const receipt = grantPaymentEffect(grantAccount?.customerInvoice, day);
        if (!receipt || grantAccount.customerPayment) throw new RangeError('Es gibt keine offene Lizenzrechnung.');
        post([receipt]);
      } else {
        ownRightOffer = changeOwnRightOffer(ownRightOffer, action, day);
      }
    } else if (liveMarket && domain === 'manufacturing-license' && action === 'accept') {
      const quote = licenseOffer();
      if (!quote) throw new RangeError('Die einmalige Fertigungslizenz benötigt sieben Tage innerhalb einer offenen Monatsperiode.');
      const invoice = { id: 'LIZ-RE:' + quote.id, kind: 'license-invoice', orderId: null, day, amount: quote.feeCents,
        invoiceId: quote.feeProofId, licenseId: quote.id, validThroughDay: quote.lastDay };
      post([invoice]);
      ops.manufacturingLicense = acceptManufacturingLicense(null, day, {
        id: invoice.invoiceId, licenseId: invoice.licenseId, day: invoice.day, amount: invoice.amount,
      });
    } else if (liveMarket && domain === 'stock' && action && typeof action === 'object' && !Array.isArray(action)) {
      if (['order-from-offer', 'order-from-offer-v2'].includes(action.kind) && Object.keys(action).length === 5) {
        const quote = previewStockQuotes({
          day, market: { ...market, ...effectiveMarket(market, economy) },
          operations: operationViews(ops, day), stockPurchasing,
        }, action.material, action.units).find(row => row.id === action.supplierId);
        const confirmed = action.offer;
        if (!quote || quote.unavailable || !confirmed || Object.keys(confirmed).length !== 4 ||
            !['unitCents', 'freightCents', 'totalCents', 'arrivalDay'].every(key => confirmed[key] === quote[key])) {
          throw new RangeError(quote?.unavailable ?? 'Das bestätigte Lieferangebot ist nicht mehr verfügbar.');
        }
        const tracksDelay = action.kind === 'order-from-offer-v2';
        const arrivalDay = tracksDelay ? stockDeliveryDay(quote, day, stockPurchasing.purchases.length + 1) : quote.arrivalDay;
        stockPurchasing = orderStock(stockPurchasing, {
          day, material: action.material, units: action.units, quote, arrivalDay,
          plannedDay: tracksDelay ? quote.arrivalDay : undefined, modeled: true,
        });
      } else if (action.kind === 'order' && Object.keys(action).length === 4) {
        const quote = getV3SupplierScenarioQuotes(action.material, action.units)
          .find(row => row.supplierId === action.supplierId);
        if (!quote) throw new RangeError('Für diese Vorratsbestellung fehlt ein gültiges Lieferangebot.');
        stockPurchasing = orderStock(stockPurchasing, { day, material: action.material, units: action.units,
          quote: { id: quote.supplierId, minUnits: quote.minimumQuantity,
            unitCents: quote.unitPriceCents, freightCents: quote.freightCents,
            totalCents: quote.totalNetAmountCents }, arrivalDay: day + quote.deliveryDays });
      } else if (action.kind === 'receive' && Object.keys(action).length === 2) {
        const inventory = operationViews(ops, day).inventory;
        stockPurchasing = receiveStock(stockPurchasing, { day, id: action.id,
          freeSlots: inventory.capacity - inventory.occupied });
        ops.freeStockUnits = freeStockUnits();
      } else if (action.kind === 'invoice-evidence' && Object.keys(action).length === 6) {
        const { id, receiptId, invoiceId, netCents, sourceRef } = action;
        const purchase = stockPurchasing.purchases.find(row => row.id === id);
        if (!purchase?.receipt || purchase.receipt.id !== receiptId || typeof sourceRef !== 'string') {
          throw new RangeError('Der Rechnungsnachweis benötigt den zugehörigen Wareneingang und eine Belegreferenz.');
        }
        stockPurchasing = recordStockInvoice(stockPurchasing, { day, id, invoiceId, netCents, sourceRef });
      } else if (action.kind === 'post-invoice' && Object.keys(action).length === 2) {
        const purchase = stockPurchasing.purchases.find(row => row.id === action.id);
        const nextLedger = postStockInvoice(ledger, purchase, day);
        const proof = nextLedger.stockInvoices[purchase.id];
        const nextStock = recordStockInvoice(stockPurchasing, { day, id: purchase.id,
          invoiceId: proof.invoiceId, netCents: proof.netCents, sourceRef: proof.documentId });
        ledger = nextLedger;
        stockPurchasing = nextStock;
      } else if (action.kind === 'reserve' && Object.keys(action).length === 2) {
        const order = ops.orders.find(row => row.id === action.orderId);
        const nextStock = reserveStock(stockPurchasing, { day, allocationId: 'STOCK-' + action.orderId,
          order, verifiedInvoices: Object.values(ledger.stockInvoices ?? {}) });
        const allocation = nextStock.reservations.at(-1);
        const nextLedger = registerStockAllocation(ledger, allocation, day);
        bindStockAllocation(ops, allocation, day, freeStockUnits());
        ledger = nextLedger;
        stockPurchasing = nextStock;
        ops.freeStockUnits = freeStockUnits();
      } else if (action.kind === 'pay-invoice' && Object.keys(action).length === 2) {
        ledger = payStockInvoice(ledger, action.invoiceId, day);
      } else throw new RangeError('Unbekannter Vorratsvorgang.');
    } else if (domain === 'operations' && typeof action === 'string') {
      if (action.startsWith('machine-rent-site-') &&
          propertySaleBlock(propertyPurchase, ops.premises?.id)) {
        throw new RangeError('Der Standortwechsel ist erst nach Eigentumsumschreibung und vollständiger Tilgung möglich.');
      }
      if (millLease?.status === 'option' && ['machine-buy-mill', 'machine-rent-mill'].includes(action)) {
        throw new RangeError('Entscheide zuerst über Kaufoption oder Rückgabe der CNC.');
      }
      if (liveMarket && action.startsWith('order-request-')) throw new RangeError('Kundenanfragen treffen im Postfach ein.');
      const campaign = inviteBoost(marketing, action);
      const currentMarket = effectiveMarket(market, economy);
      ops.market = { ...currentMarket, demandIndex: currentMarket.demandIndex + reputation - 50, campaignUplift: campaign };
      const orderId = /^order-(O\d+)-/.exec(action)?.[1];
      const order = orderId ? ops.orders.find(row => row.id === orderId) : null;
      if (liveMarket && order && action === 'order-' + order.id + '-record-customer-dunning' &&
          receivableStatus(ledger, order.id, day)?.outstandingCents !== order.invoice?.gross) {
        throw new RangeError('Der Modellmahnfall benötigt die vollständig offene Kundenrechnung.');
      }
      const previousPurchase = order?.procurement;
      const previousShipment = order?.shipment;
      const effects = applyOperation(ops, action, day);
      if (campaign) linkCampaign(marketing, ops.orders.at(-1));
      if (order?.procurement && !previousPurchase) {
        if (purchaseReview?.event === event && !purchaseReview.decision.allowed) {
          throw new RangeError(purchaseReview.decision.feedback);
        }
        applyPurchaseControl(management, order.procurement, order, day, delegatedBuyerAvailable());
      }
      post(effects);
      if (garage && (action === 'order-' + orderId + '-customer-acceptance' ||
          order?.kind === 'kauf' && !order.exportSwiss && !order.replacementOf && !previousShipment && order.shipment?.day === day)) {
        post([taxablePerformance(order, day)]);
      }
    } else if (liveMarket && domain === 'customer-follow-up' && typeof action === 'string') {
      const order = ops.orders.find(row => row.id === action);
      const customer = order?.inquiry?.customer;
      if (!customer || order.customerReturn?.withdrawal || order.status !== 'paid' && order.customerReturn?.status !== 'handed-back' ||
          customerFollowUps.some(row => row.orderId === action)) {
        throw new RangeError('Kundenkontakt benötigt einen bezahlten Auftrag oder eine abgeschlossene Nacharbeit.');
      }
      const previous = customerRelations.get(customer.id) ?? customer.relation;
      const relation = Math.min(100, previous + 1);
      customerRelations.set(customer.id, relation);
      customerFollowUps.push({ orderId: order.id, day, customer: customer.name, previous, relation });
    } else if (liveMarket && domain === 'receivable-case' && action && typeof action === 'object') {
      const { orderId, variant } = action;
      const order = ops.orders.find(row => row.id === orderId);
      if (Object.keys(action).length !== 2 || order?.exportSwiss || !['partial', 'full', 'late'].includes(variant) ||
          order?.status !== 'invoice' || order.invoice.paymentDay <= day || receivableCases.has(orderId)) {
        throw new RangeError('Ausfallfall benötigt vor dem erwarteten Geldeingang genau eine offene Rechnung.');
      }
      // The selected scenario simulates an external collection report, separately from payment delay.
      const effectiveDay = order.invoice.paymentDay + 4;
      const period = isoDay(effectiveDay).slice(0, 7);
      let deliveryDay = effectiveDay;
      if (variant === 'late') while (isoDay(deliveryDay).startsWith(period)) deliveryDay++;
      receivableCases.set(orderId, { id: 'NACHWEIS-' + order.invoice.id, invoiceId: order.invoice.id, orderId, variant,
        effectiveDay, deliveryDay, period, amount: variant === 'full' ? order.invoice.gross : Math.ceil(order.invoice.gross / 2) });
    } else if (liveMarket && domain === 'confirm-receivable-case' && typeof action === 'string') {
      const row = [...receivableCases.values()].find(item => item.id === action);
      if (!row || row.deliveryDay > day || row.bookedDay !== undefined || closedPeriod(row.period)) {
        throw new RangeError('Der Ausfallnachweis fehlt, ist bereits gebucht oder gehört zu einer abgeschlossenen Periode.');
      }
      post([{ id: 'customer-write-off:' + row.id, kind: 'customer-write-off', orderId: row.orderId, invoiceId: row.invoiceId,
        proofId: row.id, day, effectiveDay: row.effectiveDay, amount: row.amount, reason: 'documented-uncollectible' }]);
      row.bookedDay = day;
      const order = ops.orders.find(item => item.id === row.orderId);
      order.defaultDay = day;
      if (row.amount === order.invoice.gross) order.status = 'defaulted';
      else {
        row.remainingPaymentDay = day + 5;
        while (!isWorkday(row.remainingPaymentDay)) row.remainingPaymentDay++;
      }
      row.recoveryDay = day + 14;
      while (!isWorkday(row.recoveryDay)) row.recoveryDay++;
    } else if (domain === 'mail' && liveMarket) {
      if (!reports.some(report => report.id === action) &&
          ![...receivableCases.values()].some(row => row.id === action && row.deliveryDay <= day) &&
          !ops.orders.some(order => order.inquiry && 'ANFRAGE-' + order.id === action) &&
          !supplierNotices(ops.orders, day).some(row => row.id === action)) throw new RangeError('Nachricht fehlt.');
      readMail.add(action);
    } else if (liveMarket && domain === 'measure-selection' && action && typeof action === 'object') {
      const { orderId, profileId, measureId, sourcePeriod } = action;
      const periodLinked = Object.hasOwn(action, 'sourcePeriod');
      if (Object.keys(action).length !== (periodLinked ? 4 : 3) || measureDecisions.some(row => row.orderId === orderId)) {
        throw new RangeError('Eine Engpassmaßnahme pro Auftrag kann freigegeben werden.');
      }
      const sourcePlan = periodLinked ? monthlyPlans.get(sourcePeriod) : null;
      const sourceClose = sourcePlan ? closes.find(row => row.period === sourcePeriod) : null;
      const actual = sourcePlan ? operatingPlanActual(sourcePlan, sourceClose) : null;
      if (periodLinked && (!actual || actual.bankVarianceCents >= 0 && actual.grossProfitVarianceCents >= 0)) {
        throw new RangeError('Die Folgemaßnahme benötigt eine negative Abweichung aus einem abgestimmten Monatsplan.');
      }
      const plan = measureSelectionPlans(ops, operationActions(ops, day)).find(row => row.orderId === orderId);
      const { decision, effects } = releaseMeasure(plan, { profileId, measureId }, day,
        operationId => applyOperation(ops, operationId, day));
      post(effects);
      measureDecisions.push({ ...decision, ...(actual ? { source: { period: sourcePeriod,
        id: 'MONATSABSCHLUSS-' + sourcePeriod, ...actual } } : {}) });
    } else if (liveMarket && domain === 'tax-preparation' && action && typeof action === 'object') {
      const plan = availableTaxPreparations(closes, effectHistory, taxPreparations)
        .find(row => row.caseId === action.caseId && row.period === action.period);
      if (!plan || Object.keys(action).length !== 3) throw new RangeError('Für diese Steueranforderung fehlt ein offener Betriebsbeleg.');
      taxPreparations.push(recordTaxPreparation(plan, action.choice));
    } else if (liveMarket && domain === 'monthly-operating-plan' && action && typeof action === 'object') {
      const { bankReserveCents, grossProfitCents } = action;
      const period = isoDay(day).slice(0, 7);
      if (Object.keys(action).length !== 2 || !Number.isSafeInteger(bankReserveCents) || bankReserveCents < 0 ||
          !Number.isSafeInteger(grossProfitCents) || Math.max(bankReserveCents, Math.abs(grossProfitCents)) > 1_000_000_000 ||
          monthlyPlans.has(period)) {
        throw new RangeError('Monatsplan benötigt zwei gültige Zielwerte und kann nur einmal pro Monat festgelegt werden.');
      }
      monthlyPlans.set(period, { period, day, bankReserveCents, grossProfitCents, openingBankCents: ledger.balances.bank });
    } else if (domain === 'management') {
      changeManagement(management, action, day, delegatedBuyerAvailable());
    } else if (liveMarket && domain === 'cnc-lease' && typeof action === 'string') {
      if (action === 'start') {
        if (millLease || ops.premises.area < 70 || ops.devices.mill || machineLoan) {
          throw new RangeError('CNC-Leasing benötigt einen freien geeigneten Maschinenplatz.');
        }
        if (!isoDay(day).endsWith('-01')) throw new RangeError('CNC-Leasing beginnt am Monatsersten.');
        post([{ id: 'CNC-LEASING-INSTALLATION', kind: 'operating-cost', category: 'lease-installation',
          amount: compactMillLease.installationNetCents, day, orderId: null }]);
        const periods = leasePeriods(day);
        const last = periods.at(-1);
        millLease = { startDay: day, status: 'active', billed: 0, periods,
          optionDay: Math.max(last.day + 1, last.dueDay) };
        ops.devices.mill = true;
      } else if (action === 'request-credit' && millLease?.status === 'active') {
        const quote = optionFinanceQuote();
        if (!quote || millLease.approvedPrincipalCents) throw new RangeError('Investitionskredit benötigt eine Finanzierungslücke innerhalb des freien Rahmens.');
        millLease.requestedDay = day;
        millLease.offeredPrincipalCents = quote.principalCents;
      } else if (action === 'accept-credit' && millLease?.status === 'active' && millLease.offeredPrincipalCents &&
          !millLease.approvedPrincipalCents) {
        const quote = optionFinanceQuote();
        if (!quote || quote.principalCents > millLease.offeredPrincipalCents) {
          throw new RangeError('Der angebotene Investitionskredit deckt die aktuelle Finanzierungslücke nicht mehr.');
        }
        millLease.approvedPrincipalCents = millLease.offeredPrincipalCents;
        millLease.approvedDay = day;
      } else if (action === 'exercise' && millLease?.status === 'option') {
        if (ops.premises.area < 70) throw new RangeError('Der Optionskauf benötigt am aktuellen Standort Platz für die CNC.');
        const profile = compactMillLease.optionAsset;
        const shortfall = Math.max(0, profile.grossCents - ledger.balances.bank);
        if (shortfall) {
          const quote = optionFinanceQuote();
          if (!quote || quote.principalCents > (millLease.approvedPrincipalCents ?? 0)) {
            throw new RangeError('Der Optionskauf benötigt am Optionstag Bankdeckung oder eine passende Kreditzusage.');
          }
          machineLoan = quote;
        }
        const finance = shortfall ? [{ id: 'AUSZAHLUNG-CNC-OPTION', kind: 'machine-option-credit-draw',
          amount: shortfall, day, orderId: null, invoiceId: profile.invoiceId, assetId: profile.id }] : [];
        post([...finance, { id: profile.invoiceId, day, kind: 'machine-purchase', amount: profile.netCents,
          assetId: profile.id, orderId: null }]);
        ops.millPurchase = { ...profile, day };
        ops.devices.mill = true;
        millLease.status = 'purchased';
        millLease.exerciseDay = day;
      } else if (action === 'return' && millLease?.status === 'option') {
        millLease.status = 'returned';
        millLease.returnedDay = day;
      } else throw new RangeError('Dieser Leasingvorgang ist im aktuellen Vertragsstatus nicht verfügbar.');
    } else if (domain === 'machine-financing' && action === 'accept-installments') {
      const offer = machineInstallmentQuote(ledger.balances.bank, credit.limitCents, credit.principalCents, day);
      if (!offer || machineLoan || millLease?.status === 'option') throw new RangeError('Für den Ratenkauf fehlt ein Fehlbetrag innerhalb des freien Verschuldungsrahmens.');
      const [purchase] = applyOperation(ops, 'machine-buy-mill', day);
      post([{ ...purchase, financedCents: offer.principalCents }]);
      machineLoan = offer;
    } else if (domain === 'machine-financing' && action === 'pay-off') {
      if (!machineLoan?.principalCents) throw new RangeError('Es gibt keine offene CNC-Ratenschuld.');
      post([{ id: 'ABLOESUNG-CNC', kind: 'machine-early-payoff', day,
        amount: machineLoan.principalCents, assetId: compactMill.id }]);
      machineLoan = null;
    } else if (domain === 'credit-default' && typeof action === 'string') {
      const order = ops.orders.find(row => row.id === action);
      if (garage || !order || !['contract', 'manufactured', 'inspected', 'shipped', 'delivered', 'accepted-work'].includes(order.status) ||
          defaultPlans.has(action)) throw new RangeError('Der Ausfalltest kann nur einmal vor Rechnungsstellung festgelegt werden.');
      defaultPlans.add(action);
    } else if (liveMarket && domain === 'supplier-payment-mode' && action && typeof action === 'object') {
      const { invoiceId, enabled } = action;
      const purchase = ops.orders.find(row => row.procurement?.invoiceId === invoiceId)?.procurement;
      if (typeof invoiceId !== 'string' || typeof enabled !== 'boolean' || Object.keys(action).length !== 2 ||
          !purchase?.invoiceId || purchase.paidDay !== null || enabled === (purchase.automaticPayment === true)) {
        throw new RangeError('Zahlungsfreigabe benötigt eine offene Rechnung und eine Änderung des Zahlungsmodus.');
      }
      if (enabled) purchase.automaticPayment = true;
      else delete purchase.automaticPayment;
    } else if (domain === 'credit' && typeof action === 'string') {
      const order = ops.orders.find(row => row.id === action);
      const purchase = order?.procurement;
      if (!purchase?.invoiceId || purchase.paidDay !== null) throw new RangeError('Eine offene Lieferantenrechnung fehlt.');
      const gross = purchase.amount + taxCents(purchase.amount);
      const draw = drawCredit(credit, { id: 'DISPO:' + purchase.invoiceId, day, bankCents: ledger.balances.bank,
        orderId: order.id, invoiceId: purchase.invoiceId, invoiceGrossCents: gross, dueDay: purchase.due,
        requestedCents: gross - ledger.balances.bank, otherDebtCents: machineLoan?.principalCents ?? 0 });
      const payment = applyOperation(ops, 'order-' + order.id + '-pay-supplier', day);
      credit = draw.credit;
      post([draw.effect, ...payment]);
    } else if (liveMarket && domain === 'finance' &&
        (action === 'withdraw-owner-funds' || action?.type === 'withdraw-owner-funds')) {
      const legacy = typeof action === 'string';
      const selectionCents = legacy ? undefined : action.amountCents;
      if (!legacy && (!Number.isSafeInteger(selectionCents) || selectionCents < 0)) {
        throw new RangeError('Die Privatentnahme benötigt einen gültigen Centbetrag.');
      }
      if (selectionCents !== 0) {
        const withdrawal = ownerDrawEffect(ledger, day, selectionCents);
        if (!withdrawal) throw new RangeError('Für diesen Monat ist keine weitere Privatentnahme in dieser Höhe verfügbar.');
        post([withdrawal]);
      }
    } else if (garage && domain === 'finance' && typeof action === 'string' && action.startsWith('allocate-cost:')) {
      const close = closes.find(row => row.period === action.slice('allocate-cost:'.length));
      const corrections = costCorrections(close, ledger, day);
      if (!corrections.length) throw new RangeError('Keine offenen Herstellkosten aus belegten Fertigungsminuten.');
      post(corrections);
    } else if (garage && domain === 'finance' && typeof action === 'string' && action.startsWith('pay-cost:')) {
      const id = action.slice(9);
      const row = Object.hasOwn(ledger.overhead, id) ? ledger.overhead[id] : null;
      if (!row || row.paidDay !== null) throw new RangeError('Es gibt keinen offenen Betriebskostenbeleg für diese Zahlung.');
      post([{ id: 'ZAHLUNG:' + id, kind: 'operating-payment', amount: row.amount, invoiceId: id, orderId: null, day }]);
    } else if (garage && domain === 'finance' && typeof action === 'string' && /^(approve|receive)-vat-refund:/.test(action)) {
      const [activity, period] = action.split(':');
      const row = vatReturns(ledger).find(item => item.period === period);
      if (!row || row.paidDate || row.payableCents >= 0) throw new RangeError('Es gibt keinen offenen Vorsteuerüberschuss.');
      const kind = activity === 'approve-vat-refund' ? 'vat-refund-approval' : 'vat-refund';
      post([{ id: kind + ':' + period, kind, amount: -row.payableCents, period, orderId: null, day }]);
    } else if (garage && domain === 'finance' && typeof action === 'string' && action.startsWith('pay-vat-')) {
      const row = vatReturns(ledger).find(item => 'pay-vat-' + item.period === action);
      if (!row || row.paidDate || row.payableCents <= 0) throw new RangeError('Es gibt keine offene positive Umsatzsteuerzahllast für diese Periode.');
      post([{ id: 'VAT:' + row.period, kind: 'vat-payment', amount: row.payableCents, period: row.period, orderId: null, day }]);
    } else if (!garage && domain === 'finance' && action === 'pay-simtax') {
      const amount = -ledger.balances.outputSimTax - ledger.balances.inputSimTax;
      if (amount <= 0) throw new RangeError('Es gibt keine offene positive SimTAX-Zahllast.');
      post([{ id: 'SIMTAX:' + day + ':' + ledger.journal.length, kind: 'tax-payment', amount, orderId: null, day }]);
    } else if (liveMarket && domain === 'marketing' && action?.type === 'cancel-direct-approach') {
      if (!directApproachPlan || Object.keys(action).length !== 1) throw new RangeError('Keine offene Planung.');
      directApproachPlan = null;
    } else if (liveMarket && domain === 'marketing' && action?.type === 'adjust-direct-approach') {
      if (!directApproachPlan || Object.keys(action).sort().join(',') !== 'budgetCents,type') {
        throw new RangeError('Keine gültige Planung zur Anpassung.');
      }
      const preview = previewDirectApproach(ops, operatingGoals.operational, day,
        directApproachPlan.assignment.employeeId, action.budgetCents, marketing.active);
      if (preview.blocked) throw new RangeError(preview.blocked);
      directApproachPlan = { ...directApproachPlan, ...preview };
    } else if (liveMarket && domain === 'marketing' && action?.type === 'plan-direct-approach') {
      if (Object.keys(action).sort().join(',') !== 'budgetCents,employeeId,type' || directApproachPlan) {
        throw new RangeError('Ungültige oder bereits bestätigte Direktansprache.');
      }
      const preview = previewDirectApproach(ops, operatingGoals.operational, day, action.employeeId,
        action.budgetCents, marketing.active);
      if (preview.blocked) throw new RangeError(preview.blocked);
      directApproachPlan = { ...preview, id: 'DIREKT-' + day, goalStartDay: inquiryGoalStart };
    } else if (liveMarket && domain === 'marketing' && (action?.type === 'execute-direct-approach' || event === campaignTrial)) {
      if (event === campaignTrial) {
        const preview = previewDirectApproach(ops, operatingGoals.operational, day, action.employeeId,
          campaignCostCents(action.kind), marketing.active, action.kind);
        directApproachPlan = { ...preview, id: 'DIREKT-' + day, goalStartDay: inquiryGoalStart };
      } else if (Object.keys(action).length !== 1) throw new RangeError('Ungültige Kampagnenfreigabe.');
      const { work, expense, assignment } = prepareDirectApproach(ops, directApproachPlan, operatingGoals.operational,
        day, marketing.active, ledger.balances.bank);
      post([expense]);
      ops.work.push({ id: work.id, employeeId: work.employeeId, day, minutes: work.minutes, kind: 'marketing' });
      const campaign = { ...directApproachPlan, assignment: assignment, title: directApproachPlan.name, amount: expense.amount,
        date: isoDay(day), appliedOrderId: null, workId: work.id, expenseId: expense.id, additionalIds: [] };
      marketing.history.push(campaign);
      marketing.active = campaign;
      directApproachPlan = null;
    } else if (liveMarket && domain === 'marketing' && action?.type === 'answer-direct-approach') {
      const campaign = marketing.history.find(row => row.id === action.campaignId && row.workId);
      if (!campaign || day <= campaign.endDay || campaign.reviewAnswer !== undefined ||
          Object.keys(action).length !== 3 || !Number.isInteger(action.option) || action.option < 0 ||
          action.option >= directApproachReview(campaign, ops.orders, day).options.length) {
        throw new RangeError('Der Lernrückblick ist noch nicht verfügbar, bereits beantwortet oder ungültig.');
      }
      campaign.reviewAnswer = action.option;
    } else if (domain === 'marketing' && typeof action === 'string') {
      if (directApproachPlan) throw new RangeError('Eine Direktansprache ist bereits geplant.');
      post([startCampaign(marketing, action, day)]);
    } else if (domain === 'market' && typeof action === 'string') {
      market = changeMarket(market, action, day);
    } else if (liveMarket && domain === 'formation-record' && action?.type === 'transfer') {
      if (stockPurchasing.purchases.length || ownRightOffer || projectCase || directApproachPlan ||
          monthlyPlans.size || machineLoan || millLease || propertyPurchase.status !== 'available' || marketing.active) {
        throw new RangeError('Weitere offene Vorgänge müssen vor der Übernahme geklärt werden.');
      }
      const next = transferOperation({ ops, formation, day, action, transfer: businessTransfer, ledger });
      const { seller, buyer } = transferFinance(ledger, formation, day, next.transfer.id);
      const closing = closeLedgerMonth(seller, isoDay(day).slice(0, 7)).months.at(-1);
      businessTransfer = { ...next.transfer, seller: { balances: seller.balances, journal: seller.journal,
        closing, finance: ledgerView(seller) } };
      ops = next.ops;
      ledger = buyer;
    } else if (liveMarket && domain === 'formation-record') {
      if (businessTransfer) throw new RangeError('Die Gründungsakte ist nach dem Übergang abgeschlossen.');
      formation = recordFormation(formation, action, day);
    } else if (liveMarket && domain === 'operating-goals') {
      const previousMetric = operatingGoals.operational?.metric;
      operatingGoals = applyOperatingGoal(operatingGoals, action, isoDay(day));
      if (action.level === 'operational') {
        if (operatingGoals.operational?.metric !== 'new-purchase-inquiries') inquiryGoalStart = null;
        else if (previousMetric !== 'new-purchase-inquiries') inquiryGoalStart = day;
        directApproachPlan = null;
      }
    } else if (domain === 'legal-form') {
      legalChoices.push(action);
    } else if (domain === 'exam') {
      exam.push(action);
    } else if (domain === 'study') {
      study.push(action);
    } else if (domain === 'daily-learning') {
      const question = nextDailyQuestion(day, dailyAnswers);
      if (!question || action?.id !== question.id || !Number.isInteger(action.option) ||
          action.option < 0 || action.option >= question.options.length) {
        throw new RangeError('Diese Tagesfrage ist nicht verfügbar oder das Tageslimit ist erreicht.');
      }
      const correct = action.option === question.correct;
      const previous = reputation;
      reputation = Math.min(100, Math.max(0, Math.round((reputation + (correct ? 0.1 : -0.1)) * 10) / 10));
      dailyAnswers.push({ id: question.id, day, correct, delta: Math.round((reputation - previous) * 10) / 10,
        explanation: question.explanation });
    } else if (domain === 'learning' && action?.type === 'stop-answer' && pending?.id === action.id) {
      if (!Number.isInteger(action.option) || action.option < 0 || action.option >= learningItem.options.length) {
        throw new RangeError('Ungültige Lernantwort.');
      }
      const correct = action.option === learningItem.correct;
      const delta = correct ? 0.1 : -0.1;
      reputation = Math.round((reputation + delta) * 10) / 10;
      answered.push({ ...pending, kind: 'stop', day, correct, delta, explanation: learningItem.explanation });
      pending = null;
    } else if (domain === 'guided-learning') {
      const current = guidedCases({ orders: ops.orders, effects: effectHistory, work: ops.work, closes })
        .find(item => item.id === action?.caseId && item.sourceId === action.sourceId);
      const question = current?.tasks.find(item => item.id === action.id);
      if (!question || guidedAnswers.some(row => row.id === action.id) || ![0, 1, 2].includes(action.option)) {
        throw new RangeError('Diese beleggebundene Lernaufgabe ist nicht verfügbar oder bereits beantwortet.');
      }
      guidedAnswers.push({ caseId: current.id, sourceId: current.sourceId, id: question.id, area: question.area,
        day, correct: action.option === 0, feedback: question.feedback });
    } else if (domain === 'learning' && action?.type === 'proof-answer') {
      const row = [...effectHistory, ...orderProofs(ops.orders)].find(item => item.id === action.id);
      if (!row || !liveProof[row.kind] || usedProofs.has(row.id) || ![0, 1, 2].includes(action.option)) {
        throw new RangeError('Dieser Lernbeleg ist nicht als offene Aufgabe verfügbar.');
      }
      usedProofs.add(row.id);
      answered.push({ id: row.id, kind: 'proof', day, orderId: row.orderId, correct: action.option === 0,
        explanation: liveProof[row.kind][2] });
    } else throw new RangeError('Dieser Betriebsvorgang ist im aktuellen Stand nicht verfügbar.');
  }

  if (stockIssuePreview) {
    if (!liveMarket) throw new RangeError('Die Entnahmevorschau ist nur im laufenden Garagenbetrieb verfügbar.');
    return stockIssueView(stockPurchasing, ops.orders.find(row => row.id === stockIssuePreview.orderId), day);
  }

  const proofs = [...effectHistory, ...orderProofs(ops.orders)].filter(row => liveProof[row.kind]).map(row => {
    const [title, question, ...options] = liveProof[row.kind];
    return { id: row.id, orderId: row.orderId, title, question, options,
      context: isoDay(row.day) + ' · ' + (row.orderId ?? 'Betrieb') + (row.amount === null ? '' : ' · ' + asCurrency(row.amount, row.currency)),
      answered: usedProofs.has(row.id) };
  });
  if (credit.principalCents !== -(ledger.balances.creditPrincipal ?? 0)) throw new Error('Dispo und Hauptbuch stimmen nicht ab.');
  const availableCredit = creditView(credit);
  const equipmentDebtCents = machineLoan?.principalCents ?? 0;
  if (equipmentDebtCents !== -ledger.balances.machineDebt) throw new Error('CNC-Ratenkauf stimmt nicht mit dem Hauptbuch ab.');
  availableCredit.availableCents = Math.max(0, availableCredit.availableCents - equipmentDebtCents);
  const operationOptions = operationActions(ops, day).filter(action => !liveMarket || !action.id.startsWith('order-request-'));
  const pendingMeasures = liveMarket ? measureSelectionPlans(ops, operationOptions)
    .filter(plan => !measureDecisions.some(row => row.orderId === plan.orderId)) : [];
  const machineFinancing = operationOptions.some(action => action.id === 'machine-buy-mill')
    ? machineInstallmentQuote(ledger.balances.bank, credit.limitCents, credit.principalCents + equipmentDebtCents, day)
    : null;
  const drawable = ops.orders.filter(order => {
    const bill = order.procurement;
    if (!bill?.invoiceId || bill.paidDay !== null || bill.due !== day) return false;
    const shortfall = bill.amount + taxCents(bill.amount) - ledger.balances.bank;
    return shortfall > 0 && shortfall <= availableCredit.availableCents;
  }).map(order => ({ id: order.id, label: order.procurement.invoiceId + ' · Fehlbetrag per Dispo decken und Rechnung zahlen' }));

  const currentMarket = effectiveMarket(market, economy);
  ops.market = { ...currentMarket, demandIndex: currentMarket.demandIndex + reputation - 50 };
  const vat = vatReturns(ledger).map(row => ({ ...row, dueDate: vatDueDate(row.period) }));
  const nextDaily = nextDailyQuestion(day, dailyAnswers);
  const daily = { limit: dailyQuestionLimit, answered: dailyAnswers.filter(answer => answer.day === day).length,
    latest: dailyAnswers.at(-1)?.day === day ? dailyAnswers.at(-1) : null,
    next: nextDaily ? { id: nextDaily.id, question: nextDaily.question, context: nextDaily.context, options: nextDaily.options } : null };
  const { periods: leaseSchedule, ...leaseView } = millLease ?? {};
  const taxPreparationActions = liveMarket ? availableTaxPreparations(closes, effectHistory, taxPreparations) : [];
  const managementPeriods = [...monthlyPlans.values()].map(plan => ({ ...plan,
    actual: operatingPlanActual(plan, closes.find(row => row.period === plan.period)) }));
  const ownerPeriod = isoDay(day).slice(0, 7);
  const ownerDocument = 'PRIVATENTNAHME:' + ownerPeriod;
  const ownerEntry = liveMarket && Object.hasOwn(ledger.sourceIds, ownerDocument) ?
    ledger.journal.find(entry => entry.id === ownerDocument) : null;
  const result = {
    ...(inquiryGoalStart !== null ? {
      purchaseInquiryGoal: purchaseInquiryProgress(operatingGoals.operational, inquiryGoalStart,
        purchaseInquiries, comparisonInquiries, marketing.history, ops.orders, day),
      directApproach: {
        plan: directApproachPlan,
        ...(directApproachPlan ? { current: previewDirectApproach(ops, operatingGoals.operational, day,
          directApproachPlan.assignment.employeeId, directApproachPlan.budgetCents, marketing.active) } : {}),
        previews: ops.people.map(person => previewDirectApproach(ops, operatingGoals.operational, day,
          person.id, campaignCostCents('targeted'), marketing.active)),
      },
    } : {}),
    ...(Object.keys(operatingGoals).length ? { operatingGoals } : {}),
    ...(liveMarket && !businessTransfer ? { ownerWithdrawal: { period: ownerPeriod, targetCents: OWNER_DRAW_TARGET_CENTS,
      availableCents: ownerDrawEffect(ledger, day)?.amount ?? 0,
      ...(ownerEntry ? { id: ownerDocument, day: ownerEntry.day,
        paidCents: ownerEntry.lines.find(line => line.account === 'bank').creditCents } : {}) } } : {}),
    profile: garage ? 'garage' : 'test',
    ...(liveMarket && stockPurchasing.purchases.length ? { stockPurchasing: stockPurchaseView(stockPurchasing, ledger) } : {}),
    daily,
    mail: [...reports, ...(liveMarket ? supplierNotices(ops.orders, day) : []),
      ...[...receivableCases.values()].filter(row => row.deliveryDay <= day).map(receivableCaseMessage), ...ops.orders.filter(order => order.inquiry).map(order => ({
      id: 'ANFRAGE-' + order.id, day: order.requestedDay, title: order.customer + ' · ' + order.inquiry.size,
      orderId: order.id, deadline: isoDay(order.inquiry.endsOn),
    }))].sort((a, b) => b.day - a.day).map(message => ({ ...message, read: readMail.has(message.id) })),
    vat,
    operatingPayables: Object.values(ledger.overhead),
    ...(liveMarket ? { propertyPurchase: { ...propertyPurchase, terms: garchingPurchaseTerms,
      fundingPlan: propertyFunding, availableEquityCents: ownBankCents(),
      moveBlocked: Boolean(propertySaleBlock(propertyPurchase, ops.premises?.id)),
      recordedCharges: propertyFunding.charges.filter(row => ledger.overhead[row.modelReference]).map(row => row.id),
      canRecordTitle: !propertyPurchase.ownership &&
        ledger.overhead['V13-MODELL-GARCHING-TRANSFER-TAX']?.paidDay != null &&
        ledger.overhead['V13-MODELL-GARCHING-TRANSFER-TAX'].paidDay < day,
      installmentDue: propertyInstallmentDue(propertyPurchase, day) } } : {}),
    ...(liveMarket ? { trainingCase: projectQualityTraining(trainingDecisions),
      projectCase: projectCase ? projectCaseView(projectCase) : null,
      projectCandidates: projectCase ? [] : projectOrders().map(order => order.id),
      ownRightOffer: { ...projectOwnRightOffer(ownRightOffer, day),
        invoice: ledger.orders[grantOrderId]?.customerInvoice ?? null,
        payment: ledger.orders[grantOrderId]?.customerPayment ?? null }, manufacturingLicense: ops.manufacturingLicense ? {
      ...ops.manufacturingLicense,
      remainingUnits: remainingManufacturingLicenseUnits(ops.manufacturingLicense),
      payableId: 'LIZ-RE:' + ops.manufacturingLicense.contract.id,
      completedUnits: ops.manufacturingLicense.lots.reduce((units, lot) =>
        units + (lot.status === 'completed' ? lot.units : 0), 0),
      licenseExpenseCents: ledger.balances.licenseExpense ?? 0,
    } : { quote: licenseOffer() } } : {}),
    machineFinancing,
    machineLoan: machineLoan?.principalCents ? machineLoan : null,
    costActions: closes.filter(row => costCorrections(row, ledger, day).length)
      .map(row => ({ id: 'allocate-cost:' + row.period, label: 'Belegte Herstellkosten aus ' + row.period + ' umbuchen' })),
    credit: { ...availableCredit, shownBankCents: ledger.balances.bank - availableCredit.principalCents, actions: drawable },
    defaultScenario: {
      orders: [...defaultPlans], actions: (garage ? [] : ops.orders)
        .filter(row => ['contract', 'manufactured', 'inspected', 'shipped', 'delivered', 'accepted-work'].includes(row.status) &&
          !defaultPlans.has(row.id))
        .map(row => ({ id: row.id, label: row.id + ' · Vollausfall als Testfall festlegen' })),
    },
    marketing: { ...marketing, actions: campaignActions(marketing),
      ...(marketing.history.some(row => row.workId) ? {
        reviews: marketing.history.filter(row => row.workId).map(row => directApproachReview(row, ops.orders, day)),
      } : {}),
    },
    ...(managementPeriods.length ? { managementPeriods } : {}),
    ...(taxPreparationActions.length || taxPreparations.length ? {
      taxPreparation: { actions: taxPreparationActions, records: taxPreparations },
    } : {}),
    ...(liveMarket && day >= 3 && !ops.orders.some(order => order.exportSwiss) ? { swissExportAvailable: true } : {}),
    day, date: isoDay(day), market: { ...market, ...currentMarket }, economy, reputation, operations: operationViews(ops, day, { forSave }), finance: ledgerView(ledger), balances: { ...ledger.balances },
    actions: { operations: operationOptions, market: marketActions(market), clock: !pending,
      finance: garage ? vat.filter(row => row.payableCents > 0 && !row.paidDate)
        .map(row => ({ id: 'pay-vat-' + row.period, label: 'Umsatzsteuer ' + row.period + ' simuliert abführen' })) : -ledger.balances.outputSimTax > ledger.balances.inputSimTax ? [{ id: 'pay-simtax', label: 'Offenen SimTAX-Saldo simuliert begleichen' }] : [] },
    management: { ...management, metrics: managementMetrics(ops, ledger.balances),
      ...(liveMarket ? { weeks: managementWeeks(ops, day) } : {}), actions: managementActions(management, delegatedBuyerAvailable()) },
    ...(formation?.transfer ? formationFundingView(formation) : {}),
    ...(businessTransfer ? { businessTransfer } : {}),
    ...(formation ? { formation } : {}),
    ...(receivableCases.size ? { receivableCases: [...receivableCases.keys()] } : {}),
    ...(customerFollowUps.length ? { customerFollowUps } : {}),
    ...(pendingMeasures.length || measureDecisions.length ? {
      measures: { pending: pendingMeasures, decisions: measureDecisions },
    } : {}),
    ...(leaseSchedule ? { millLease: { ...leaseView,
      creditQuote: millLease.status === 'active' ? optionFinanceQuote() : null } } : {}),
    ...(guidedAnswers.length ? { guidedAnswers } : {}),
    closes, effects: effectHistory, exam: projectExam(exam), study: projectStudy(study), legalForms: projectLegalForms(legalChoices),
    learning: { pending: pending ? { ...pending, question: learningItem.question, context: 'Auftrag ' + pending.orderId + ' · Rechnung ' + pending.proofId + ' · Netto ' + asCurrency(pending.amount),
      options: learningItem.options } : null, proofs, answered },
  };
  if (businessTransfer) {
    result.companyAccount.bankCents = ledger.balances.bank;
    result.companyAccount.journal = ledger.journal;
    result.companyAccount.machineAssetsCents = ledger.balances.machineAssets;
    result.actions.operations = result.actions.operations.filter(row => !row.id.startsWith('order-O002-'));
  }
  return result;
}

export function comparePurchaseRepresentation(events, action, caseId) {
  const standardAction = typeof action === 'string' ? action.replace(/-(extended|prepaid)$/, '') : '';
  const match = /^order-(O\d+)-buy(?:-[a-z]+)?$/.exec(standardAction);
  const scenario = LEGAL_FORM_QUALITY_CASES.find(row => row.id === caseId && row.comparison === 'materialbestellung');
  if (!match || !scenario) throw new RangeError('Für diesen Vorgang gibt es keinen Vertretungsvergleich.');
  const baseline = projectRun(events);
  if (!baseline.actions.operations.some(row => row.id === standardAction)) throw new RangeError('Diese Bestellung ist derzeit nicht verfügbar.');

  const event = { domain: 'operations', action };
  const outcomes = scenario.options.map(option => {
    const decision = evaluateLegalFormChoice(caseId, option.id);
    try {
      const trial = replayRun([...events, event], { event, decision });
      const purchase = trial.operations.orders.find(order => order.id === match[1]).procurement;
      const financeEffects = trial.effects.slice(baseline.effects.length).map(effect => effect.kind);
      return { label: option.label, accepted: true, reason: decision.feedback, amountCents: purchase.amount, financeEffects };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return { label: option.label, accepted: false, reason: error.message, amountCents: null, financeEffects: [] };
    }
  });
  return { orderId: match[1], outcomes };
}

export function compareMarketingCampaigns(events, employeeId) {
  const before = projectRun(events);
  if (!before.directApproach || before.directApproach.plan || before.marketing.active || !before.actions.clock) {
    throw new RangeError('Für den Vergleich brauchst du ein Kaufanfragenziel und einen freien Betriebstag ohne laufende Kampagne.');
  }
  const preview = before.directApproach.previews.find(row => row.assignment.employeeId === employeeId);
  if (!preview || preview.blocked) throw new RangeError(preview?.blocked ?? 'Wähle eine Person aus dem Betrieb.');
  const days = preview.startDay - before.day + 27;
  const ticks = Array.from({ length: days }, () => ({ domain: 'clock', action: 'next-day' }));
  const counts = run => {
    const inquiries = run.operations.orders.filter(order => order.requestDeadline !== undefined && order.requestedDay >= preview.startDay);
    return { purchase: inquiries.filter(order => order.kind === 'kauf').length,
      work: inquiries.filter(order => order.kind === 'werk').length };
  };
  const control = projectRun([...events, ...ticks]);
  const baseline = counts(control);
  const variants = ['targeted', 'fair'].map(kind => {
    // The marker is private to this replay and cannot be submitted as a saved decision.
    const campaignTrial = { domain: 'marketing', action: { type: 'compare-campaign', kind, employeeId } };
    const run = replayRun([...events, campaignTrial, ...ticks], undefined, { campaignTrial });
    const campaign = run.marketing.history.at(-1);
    const expense = run.effects.find(row => row.id === campaign.expenseId);
    const work = run.operations.work.find(row => row.id === campaign.workId);
    const inquiries = counts(run);
    return { kind, title: campaign.name, costCents: expense.amount, minutes: work.minutes,
      employeeId: work.employeeId, start: isoDay(campaign.startDay), end: isoDay(campaign.endDay),
      bankCents: run.balances.bank, inquiries,
      additional: inquiries.purchase + inquiries.work - baseline.purchase - baseline.work };
  });
  return { start: isoDay(preview.startDay), end: control.date, baseline, variants };
}

export function compareMachineRent(events) {
  const before = projectRun(events);
  if (!before.actions.operations.some(action => action.id === 'machine-rent-mill')) {
    throw new RangeError('Eine CNC-Miete steht für den aktuellen Standort nicht zur Verfügung.');
  }
  if (!before.actions.clock) throw new RangeError('Beantworte zuerst das offene Lernereignis.');
  const period = before.date.slice(0, 7);
  const ticks = [];
  for (let day = before.day; isoDay(day).startsWith(period); day++) {
    ticks.push({ domain: 'clock', action: 'next-day' });
  }
  const scenarios = [[], [{ domain: 'operations', action: 'machine-rent-mill' }]];
  const [withoutRent, withRent] = scenarios.map(actions => {
    const trial = projectRun([...events, ...actions, ...ticks]);
    const rent = trial.effects.find(row => row.id === 'CNC-MIETE:' + period);
    const rentOpen = rent && trial.operatingPayables.some(row => row.id === rent.id && row.paidDay === null);
    return { closingBankCents: trial.balances.bank, availableMill: trial.operations.inventory.devices.mill,
      rent: rent ? { id: rent.id, amountCents: rent.amount, paid: !rentOpen } : null };
  });
  return { period, startingBankCents: before.balances.bank, withoutRent, withRent };
}

export function compareMachineFinancing(events) {
  const { balances, date } = projectRun(events);
  const openCostsCents = -balances.payable - balances.overheadPayable;
  const bankAfterOpenCostsCents = balances.bank - openCostsCents;
  const options = compareFinancingPayments({ machine: 'compact' }).map(row => {
    const [initialCents, firstMonthlyCents] = row.paymentsCents;
    return {
      id: row.id, label: row.label, initialCents, firstMonthlyCents, totalCents: row.totalCents,
      monthlyPaymentsCents: row.paymentsCents.slice(1),
      presentValueCents: row.presentValueCents, effectiveAnnualRateBp: row.effectiveAnnualRateBp,
      initialGapCents: Math.max(0, initialCents - balances.bank), cashAfterEntryCents: balances.bank - initialCents,
      gapAfterOpenCostsCents: Math.max(0, initialCents - bankAfterOpenCostsCents),
    };
  });
  return { date, bankCents: balances.bank, openCostsCents, bankAfterOpenCostsCents, options };
}

const contract = { caseId, rulesVersion, proofs: runProofs, project: events => replayRun(events, undefined, { forSave: true }) };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export const importRun = text => decodeV5CaseSave(text, contract);
