import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import {
  closeV4MacroDay,
  createV4MacroRun,
  openV4MacroDay,
  verifyV4MacroReplay,
} from './v4-run-kernel.js';
import { createV4T0136OpeningEvidence } from './v4-run-save-2.js';
import { advanceV4InvoiceSource, createV4InvoiceSource, V4_INVOICE_SOURCE_ONLINE_VERSION } from './v4-run-invoice-source.js';
import { applyV4LiveOrderAction, createV4LiveOrders, issueV4LiveOrderInvoice } from './v4-t0136-live-orders.js';
import { applyV4InvoiceSourceEvents, createV4T0136FinanceLedger } from './v4-t0136-finance-ledger.js';
import { projectV4LiveMonthClose } from './v4-t0136-live-month-close.js';
import { applyV4PhysicalProcurementAction, createV4PhysicalProcurement } from './v4-t0136-physical-procurement.js';
import { projectV4SupplierInvoiceEvidence } from './v4-t0136-supplier-invoice-evidence.js';
import { projectV4MaterialValuation } from './v4-t0136-material-valuation.js';
import { projectV4ProductionBooking } from './v4-t0136-production-booking.js';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';
import { projectV4WorkshopPayments } from './v4-t0136-workshop-payments.js';

const periods = Array.from({ length: 12 }, (_, month) => `2027-${String(month + 1).padStart(2, '0')}`);
export const scenarios = [
  { id: 'stable-prices', openingIndex: 100, monthlyChange: 0, netCents: 12000, grossCents: 14280, resultCents: 8400, settlementDate: '2027-02-12', closingBankCents: 1008280 },
  { id: 'rising-prices', openingIndex: 101, monthlyChange: 0.25, netCents: 20000, grossCents: 23800, resultCents: 16400, settlementDate: '2027-09-01', closingBankCents: 1017800,
    dates: ['2027-07-20', '2027-07-21', '2027-07-22', '2027-07-26', '2027-07-27', '2027-07-28', '2027-07-29', '2027-07-30', '2027-08-02'] },
  { id: 'falling-prices', openingIndex: 99, monthlyChange: -0.25, netCents: 3000, grossCents: 3570, resultCents: -600, settlementDate: null, closingBankCents: 999570,
    dates: ['2027-11-19', '2027-11-22', '2027-11-23', '2027-11-24', '2027-11-25', '2027-11-26', '2027-11-29', '2027-11-30', '2027-12-01'] },
];

export async function runYear({ id, openingIndex, monthlyChange, netCents, grossCents, resultCents, settlementDate, closingBankCents, dates = ['2027-01-20', '2027-01-21', '2027-01-22', '2027-01-25', '2027-01-26', '2027-01-27', '2027-01-28', '2027-01-29', '2027-02-01'] }, seed = 'v4-o1-v1', { workshopCents = 2000 } = {}) {
  assert.ok(Number.isSafeInteger(workshopCents) && workshopCents > 0 && workshopCents <= 100000,
    'the comparison needs an explicit positive workshop amount in cents');
  const productionShareCents = Math.round(workshopCents * 4 / 5);
  const finishedCostCents = 1600 + productionShareCents;
  const macroInputsByPeriod = Object.fromEntries(periods.slice(1).map((period, index) => [
    period,
    { spi: {
      basketVersion: 'spi-basket-v4-synthetic-1',
      inputPeriod: periods[index],
      inputIndex: openingIndex + monthlyChange * index,
      comparisonPeriod: periods[index].replace('2027', '2026'),
      comparisonIndex: 100,
      sourceType: 'synthetic_scenario',
      sourceRef: `fixture:v4-o1:v1:${id}:${periods[index]}`,
      dataVintage: 'fixture-v1',
    } },
  ]));
  let state = createV4MacroRun({ scenarioId: id, seed, macroInputsByPeriod });
  const { runId, startDate } = state.identity;
  const openingBalances = { bankCents: 1000000, receivableCents: 0, revenueCents: 0, simTaxCents: 0, receivableLossCents: 0 };
  const financeOpening = await createV4T0136OpeningEvidence({
    runId, effectiveDate: startDate, balances: openingBalances,
    sourceRefsByBalance: { bankCents: 'decision-log:D-0233' },
  });
  let financeLedger = createV4T0136FinanceLedger({ runId, openingBalances, openingFingerprint: financeOpening.fingerprint });
  let invoiceSource = createV4InvoiceSource({
    runId, startDate, customerProfilesById: { buyer: 'on_time' }, version: V4_INVOICE_SOURCE_ONLINE_VERSION,
  });
  let orders = createV4LiveOrders(runId);
  const [purchaseDate, receiptDate, supplierInvoiceDate, orderDate, productionDate,
    shippingDate, customerInvoiceDate, bookingDate, supplierPaymentDate] = dates;
  const salesPeriod = customerInvoiceDate.slice(0, 7);
  const material = { materialId: 'Stahl', unit: 'kg', quantity: 4 };
  const orderActions = {
    [orderDate]: { type: 'create', name: 'Halterung', quantity: 2, netCents, customerId: 'buyer', material },
    [productionDate]: { type: 'produce', orderId: 'AUF-1' },
    [shippingDate]: { type: 'ship', orderId: 'AUF-1' },
  };
  let procurement = createV4PhysicalProcurement(runId);
  const invoices = [];
  const movements = [];
  const workshopPayments = [];
  const bookingDates = [];
  const babRecords = [];
  const babRecordedDates = [];
  const project = period => {
    const supplierEvidence = projectV4SupplierInvoiceEvidence({
      procurement, liveOrders: orders, runId, startDate,
      throughDate: invoiceSource.lastProcessedThroughDate, invoices,
    });
    const throughDate = invoiceSource.lastProcessedThroughDate;
    const valuation = projectV4MaterialValuation({
      procurement, liveOrders: orders, runId, startDate, throughDate, invoices,
    });
    const { postings } = projectV4ProductionBooking({
      liveOrders: orders, procurement, invoices, babRecords, babRecordedDates, bookingDates, startDate, throughDate,
    });
    const workshopJournal = projectV4WorkshopJournal({ runId, throughDate, babRecords, babRecordedDates });
    const workshopSettlement = projectV4WorkshopPayments({
      runId, startDate, throughDate, workshopJournal, workshopPayments,
      openingBankCents: openingBalances.bankCents, customerJournal: financeLedger.journalEvents,
      supplierPaymentEvents: movements,
    });
    return projectV4LiveMonthClose({
      orders, invoiceSource, financeLedger, financeOpening, period,
      supplierEvidenceEvents: [...supplierEvidence.events, ...movements, ...valuation.events.filter(event => event.type === 'material_issue')].sort((left, right) => left.date.localeCompare(right.date)),
      pendingConsumptionDates: valuation.pendingConsumptions.map(entry => entry.date),
      workshopJournal: { ...workshopJournal, postings: [...workshopJournal.postings, ...workshopSettlement.postings] },
      productionPostings: postings,
    });
  };
  const monthCloses = [];
  while (state.runState.currentDate < '2028-01-01') {
    const date = state.runState.currentDate;
    state = await closeV4MacroDay(await openV4MacroDay(state));
    assert.ok(state.runState.currentDate > date, 'the workday cursor must advance');
    invoiceSource = advanceV4InvoiceSource(invoiceSource, date);
    if (orderActions[date]) orders = applyV4LiveOrderAction(orders, { date, ...orderActions[date] });
    if (date === customerInvoiceDate) {
      ({ orders, invoiceSource } = issueV4LiveOrderInvoice(orders, invoiceSource, 'AUF-1'));
    }
    financeLedger = applyV4InvoiceSourceEvents(financeLedger, invoiceSource);
    if (date === purchaseDate) {
      procurement = applyV4PhysicalProcurementAction(procurement, {
        type: 'order', date, supplier: 'Metallhandel', materialId: 'Stahl', unit: 'kg',
        quantity: 10, expectedDate: receiptDate,
      });
    }
    if (date === receiptDate) {
      procurement = applyV4PhysicalProcurementAction(procurement, {
        type: 'receive', date, orderLineId: 'BEST-1',
      });
    }
    if (date === supplierInvoiceDate) {
      invoices.push({
        runId, id: 'ER-1', date, supplier: 'Metallhandel', receiptId: 'WE-1',
        orderLineId: 'BEST-1', quantity: 10, amountBasis: 'net', amountCents: 4000,
        valuationStatus: 'documented_inventory_cost', inventoryCostCents: 4000, valuationRef: 'invoice:ER-1:line-1',
      });
    }
    if (date === supplierPaymentDate) {
      movements.push({
        runId, id: 'ZA-ER-1', date, type: 'supplier_payment', invoiceId: 'ER-1',
        amountCents: 4000, authorizationRef: 'payment:ER-1',
      });
    }
    if (date === settlementDate) workshopPayments.push({ sourceRef: 'WK-1', date });
    if (date === productionDate) {
      procurement = applyV4PhysicalProcurementAction(procurement, {
        type: 'consume', date, orderId: 'AUF-1', ...material,
      }, orders);
    }
    if (date === bookingDate) {
      babRecords.push(
        { type: 'cost', fields: { sourceRef: 'WK-1', date, amountCents: workshopCents } },
        { type: 'area', fields: { sourceRef: 'FL-1', date, units: { admin: 2, support: 0, production: 8 } } },
        { type: 'usage', fields: { sourceRef: 'ZEIT-1', lotId: 'FE-AUF-1', minutes: 40 } },
      );
      babRecordedDates.push(date, date, date);
      bookingDates.push(date);
    }
    const period = date.slice(0, 7);
    if (state.runState.currentDate.slice(0, 7) !== period) monthCloses.push(project(period));
  }
  assert.deepEqual(state.runState.pendingMacroPeriods, []);
  assert.deepEqual(state.runState.macroPeriods.map(row => row.period), periods);
  assert.equal(state.runState.lastClosedDate, '2027-12-31');
  assert.equal(await verifyV4MacroReplay(state), true);
  assert.deepEqual(state.financeState.dispoRateRefs.map(row => row.mroPeriod), periods);
  for (const [index, rate] of state.financeState.dispoRateRefs.entries()) {
    const macro = state.runState.macroPeriods[index];
    assert.equal(rate.appliedDecisionId, 'D-0191');
    assert.equal(rate.effectiveDate, macro.effectiveFrom);
    assert.equal(rate.macroOutputFingerprint, macro.outputFingerprint);
    assert.equal(rate.annualDispoRatePctPA, macro.mroPctPA + 5.5);
    assert.equal(macro.financeEffect, 'none');
  }
  assert.deepEqual(monthCloses.map(close => close.period), periods);
  for (const [index, close] of monthCloses.entries()) {
    const { reconciled } = close;
    const salesMonth = close.period === salesPeriod;
    const afterSales = close.period > salesPeriod;
    const transactionStarted = salesMonth || afterSales;
    const settledThisMonth = close.period === settlementDate?.slice(0, 7);
    const settled = settlementDate !== null && close.period >= settlementDate.slice(0, 7);
    assert.deepEqual(project(close.period), close, 'later transactions must not rewrite the close');
    assert.equal(close.customerStatus, 'PASS');
    assert.equal(close.supplierStatus, 'PASS');
    assert.equal(close.coveredStatus, 'PASS');
    assert.equal(close.status, 'PENDING');
    assert.equal(reconciled.closing.Fertigware, 0);
    assert.equal(reconciled.closing['Herstellkosten des Umsatzes'], transactionStarted ? finishedCostCents : 0);
    assert.equal(close.workshopPayableCents, !transactionStarted || settled ? 0 : workshopCents);
    assert.equal(reconciled.opening.Werkstattverbindlichkeiten,
      !afterSales || (settled && !settledThisMonth) ? 0 : -workshopCents);
    assert.equal(reconciled.checks.payableCents.actualCents, salesMonth ? 4000 : 0);
    assert.equal(reconciled.closing.Rohmaterial, transactionStarted ? 2400 : 0);
    assert.equal(reconciled.closing['Unfertige Erzeugnisse'], 0);
    assert.equal(reconciled.debitCents, reconciled.creditCents);
    assert.equal(reconciled.assetsCents, reconciled.capitalAndLiabilitiesCents);
    assert.equal(reconciled.checks.bankCents.actualCents, !afterSales ? 1000000 : settled ? closingBankCents + (2000 - workshopCents) : 996000 + grossCents);
    assert.equal(reconciled.checks.receivableCents.actualCents, salesMonth ? grossCents : 0);
    assert.equal(reconciled.checks.simTaxCents.actualCents, transactionStarted ? grossCents - netCents : 0);
    assert.equal(reconciled.movements.SimTAX + 0, salesMonth ? netCents - grossCents : 0);
    assert.equal(reconciled.resultCents, salesMonth ? resultCents + (2000 - workshopCents) : 0);
    if (salesMonth) {
      assert.equal(close.orders.unvaluedShipmentIds.length, 0);
      const costs = close.monthPostings.filter(row => row.source === 'production');
      assert.deepEqual(costs.map(row => [row.sourceEventId, row.lines[0].debitCents]), [
        ['umlage:FE-AUF-1', productionShareCents],
        ['fertigstellung:FE-AUF-1', finishedCostCents],
        ['warenausgang:LS-AUF-1', finishedCostCents],
      ]);
    }
    const settlements = close.monthPostings.filter(row => row.sourceEventId.startsWith('werkstattzahlung:'));
    assert.deepEqual(settlements.map(row => [row.sourceRef, row.date, row.lines[0].debitCents]),
      settledThisMonth ? [['WK-1', settlementDate, workshopCents]] : []);
    if (index > 0) {
      const previousClosing = monthCloses[index - 1].reconciled.closing;
      for (const [account, cents] of Object.entries(reconciled.opening)) {
        assert.equal(cents + 0, previousClosing[account] + 0, `${close.period}: opening ${account}`);
      }
    }
  }
  return { state, monthCloses };
}

export async function runBenchmark({ seed }) {
  const { monthCloses } = await runYear(scenarios[0], seed);
  const financeDigest = createHash('sha256').update(JSON.stringify(monthCloses)).digest('hex');
  return { months: monthCloses.length, financeDigest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = [];
  for (const scenario of scenarios) {
    const first = await runYear(scenario);
    assert.deepEqual(await runYear(scenario), first, `${scenario.id} must replay identically`);
    paths.push(JSON.stringify(first.state.runState.macroPeriods.map(row => row.spiInputSnapshot.inputIndex)));
    console.log(`${scenario.id}: 12 Makroperioden, 12 Kunden- und Lieferantenabgleiche und Wiederholung PASS`);
  }
  assert.equal(new Set(paths).size, scenarios.length, 'the three input paths must be distinct');
  console.log('O1: Makro-Teilgate PASS. Kunden- und Lieferantenabgleich PASS. Gesamtabschluss PENDING.');
}
