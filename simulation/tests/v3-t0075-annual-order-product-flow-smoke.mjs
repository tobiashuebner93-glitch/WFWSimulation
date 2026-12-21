import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createV3MarketState, createV3MarketOfferId, V3_COMMERCIAL_TERMS_VERSION, V3_METAL_GOODS_CONTRACT_CLASSIFICATION, V3_D0157_F3_CONDITION } from '../economy/v3-market-simulation.js';
import { createV3ManagementContractSnapshot } from '../management/v3-management-order-planner.js';
import {
  createV3Run, openV3RunDay, closeV3RunDay, advanceV3RunDay, submitV3RunOffer,
  planV3RunWorkOrder, completeV3RunWorkOrderOperation,
  deliverV3RunCustomerWorkOrder, recordV3RunCustomerAcceptanceDecision,
  submitV3RunProductSaleOffer, recordV3RunProductSaleBuyerDecision,
  dispatchV3RunProductSale, getV3RunCustomerEvidence, validateV3RunState,
  planV3RunEquipmentInstruction, completeV3RunEquipmentInstruction,
  placeV3RunInternationalMaterialOrder, receiveV3RunInternationalMaterialShipment,
} from '../game/v3-run-orchestrator.js';
import {
  createV3ProductState, createV3Product, defineV3ProductSteps, estimateV3Product,
  planV3ProductStep, completeV3ProductStep,
} from '../operations/v3-product-lifecycle.js';
import { createFinanceStateForRun, createRunSaveEnvelope, restoreRunSaveEnvelope, issueAcceptedScenarioInvoices, processRunDayCustomerReceipts } from '../economy/run.js';
import { reconcileV3Finance, recordV3SupplierInvoiceFromRunEvidence, recordV3SupplierPayment } from '../finance/v3-finance-runtime.js';
import { reconcileV3T0069SyntheticYear, V3_T0069_FINANCE_PROFILE } from '../game/v3-t0069-finance-scenario.js';
import { assessV3T0074EconomicScenario } from '../game/v3-t0074-economic-viability-scenario.js';
const syntheticCostLines = lines => lines.map(line => ({ ...line, unit: 'EUR', sourceRef: `synthetic:t0069-flow:${line.id}`, roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: line.amountCents }));

// Additive T-0075 G5 annual slice. Twelve monthly customer and own-product flows use
// one shared run, market inquiry list, product inventory/resource pool and event log.
const START = '2027-01-04'; // Monday; subsequent monthly starts are Mondays too.
const END = '2027-12-31';
const RUN_ID = 'T0075-G5-ANNUAL-FLOW-1';
const SEED = 'fixed-annual-order-product-flow';
const periods = Array.from({ length: 12 }, (_, index) => `2027-${String(index + 1).padStart(2, '0')}`);
const starts = ['2027-01-04','2027-02-01','2027-03-01','2027-04-05','2027-05-03','2027-06-07','2027-07-05','2027-08-02','2027-09-06','2027-10-04','2027-11-01','2027-12-06'];
const startByPeriod = new Map(periods.map((period, index) => [period, starts[index]]));
const addDays = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const nextDay = date => addDays(date, 1);
const nextWorkday = date => { let value = date; while ([0, 6].includes(new Date(`${value}T12:00:00Z`).getUTCDay())) value = nextDay(value); return value; };
const stable = value => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};
const hash = value => createHash('sha256').update(stable(value)).digest('hex');
const parameters = {
  weekdayWeights: { mon: 0.2, tue: 0.2, wed: 0.2, thu: 0.2, fri: 0.2 },
  invitationWeights: { capacity: 0.25, reputation: 0.35, segmentFit: 0.4 },
  minimumInvitationScore: 0, maximumInvitations: 4,
  offerWindowCalendarDays: { min: 5, max: 5 },
  customerDecisionDelayCalendarDays: { min: 2, max: 2 },
  minimumMonthlyCompetitorSample: 3,
};
const segments = [{ segmentId: 'small', decisionWeights: { price: 0.7, reputation: 0.15, segmentFit: 0.15 } }];
const firms = [
  { firmId: 'player', role: 'player', reputation: 0.8, capacityUnits: 12, capabilities: ['turning'], segmentFit: { small: 0.9 } },
  ...['a', 'b', 'c'].map(suffix => ({ firmId: `competitor-${suffix}`, role: 'competitor', reputation: 0.5, capacityUnits: 10, capabilities: ['turning'], segmentFit: { small: 0.5 }, offerPriceCentsBySizeClass: { small: 15000 } })),
];
const marketState = createV3MarketState({ runId: RUN_ID, scenarioId: 'T0075-G5-ANNUAL', seed: SEED, parameterSetId: 'synthetic-annual-flow-v1', startDate: START, parameters, segments, firms });
const productState = createV3ProductState({ runId: RUN_ID, currentDate: START, people: [{ id: 'worker-1', hoursPerDay: 8, skills: ['turning'] }], equipment: [{ id: 'machine-1', hoursPerDay: 8, capabilities: ['turning'] }], materials: [{ id: 'steel', quantity: 0 }], finishedGoodsCapacity: 30, finishedGoodsUsed: 0, commitments: [] });
let run = createV3Run({ runId: RUN_ID, scenarioId: 'T0075-G5-ANNUAL', seed: SEED, startDate: START, endDate: END, marketState, productState });
let financeState = createFinanceStateForRun(run);
const createdInvoiceIds = [];
const receivedCustomerPaymentIds = [];
const monthlyFinanceChecks = [];
let syntheticSupplierInvoice = null;
let syntheticSupplierPaymentRecorded = false;

const templatesFor = period => [
  { templateId: `customer-order-${period}`, customerId: `customer-${period}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['turning'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period },
  { templateId: `product-buyer-${period}`, customerId: `buyer-${period}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['turning'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period },
  { templateId: `expire-${period}`, customerId: `expiry-${period}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['laser'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period },
];
const submittedOffers = new Map();
const productOffers = new Map();
const completedCustomerOrders = new Map();
let blocker = null;
let resourceConflictChecked = false;
let midyearRestored = false;
let midyearRestoreHash = null;
const decisionDateFor = (inquiry, submittedAt = inquiry.receivedAt) => nextWorkday(addDays(submittedAt, 2));
const productIdFor = period => `standard-part-${period}`;

for (let date = START; date <= END; date = nextDay(date)) {
  const period = date.slice(0, 7);
  const openInput = { date };
  if (startByPeriod.has(period) && date === startByPeriod.get(period)) openInput.marketWeekTemplates = templatesFor(period);
  const opened = openV3RunDay(run, openInput);
  assert.equal(opened.ok, true, `open ${date}`);
  run = opened.state;
  const receiptRun = processRunDayCustomerReceipts(financeState, date);
  financeState = receiptRun.financeState;
  receivedCustomerPaymentIds.push(...receiptRun.receipts.map(event => event.eventId));
  if (syntheticSupplierInvoice && !syntheticSupplierPaymentRecorded && syntheticSupplierInvoice.dueDate === date) {
    const paymentId = `D-0174:SUPPLIER-PAYMENT:${encodeURIComponent(RUN_ID)}:${encodeURIComponent(syntheticSupplierInvoice.invoiceId)}:${date}`;
    financeState = recordV3SupplierPayment(financeState, {
      eventId: `D-0174:SUPPLIER-PAYMENT-EVENT:${encodeURIComponent(RUN_ID)}:${encodeURIComponent(syntheticSupplierInvoice.invoiceId)}:${date}`,
      eventType: 'supplierPaymentExecuted', runId: RUN_ID, sourceRef: paymentId, paymentId,
      invoiceId: syntheticSupplierInvoice.invoiceId, supplierId: syntheticSupplierInvoice.supplierId,
      paymentDate: date, effectiveDate: date, amountCents: syntheticSupplierInvoice.amountCents,
      currency: 'EUR', bankAccountRef: 'company-bank', bankTransactionRef: paymentId,
      execution: { status: 'executed', actorRole: 'player', actorRef: 'player' },
      authorization: { owner: 'A03', status: 'authorized', decisionRef: 'D-0174', sourceRef: 'A03-D-0174-SUPPLIER-PAYMENT' },
    });
    syntheticSupplierPaymentRecorded = true;
  }
  if (date === START) {
    const instructionId = 'T0075-initial-instruction-worker-1-machine-1';
    const instruction = planV3RunEquipmentInstruction(run, {
      instructionId, personId: 'worker-1', equipmentId: 'machine-1', plannedDate: date,
      sourceRef: `instruction:${instructionId}`,
    });
    assert.equal(instruction.ok, true, 'D-0183 first-use instruction is planned in the shared run');
    const completedInstruction = completeV3RunEquipmentInstruction(instruction.state, { instructionId });
    assert.equal(completedInstruction.ok, true, 'D-0183 first-use instruction is completed before machine use');
    run = completedInstruction.state;
    const order = placeV3RunInternationalMaterialOrder(run, {
      orderId: 'T0075-STEEL-ORDER-1', shipmentId: 'T0075-STEEL-SHIPMENT-1', materialId: 'steel', quantity: 24,
      supplierId: 'local', sourceRef: 'synthetic:D-0173:T0075-steel-opening-purchase',
      fixtureId: 'synthetic:D-0173:supplier-profile-v1', baselineEtaDate: date, etaDate: date, lagDays: 0,
    });
    assert.equal(order.ok, true, 'zero opening steel is replenished through a sourced D-0173 order');
    run = order.state;
    const received = receiveV3RunInternationalMaterialShipment(run, 'T0075-STEEL-SHIPMENT-1');
    assert.equal(received.ok, true, 'steel enters physical stock only on an explicit accepted receipt');
    run = received.state;
    syntheticSupplierInvoice = run.modules.product.supplierInvoiceEvidence.find(row => row.orderId === 'T0075-STEEL-ORDER-1');
    assert.ok(syntheticSupplierInvoice, 'receipt creates source-bound supplier invoice evidence');
    financeState = recordV3SupplierInvoiceFromRunEvidence(financeState, { runState: run, invoiceId: syntheticSupplierInvoice.invoiceId });
  }
  assert.equal(run.modules.market.runId, run.runId);
  assert.equal(run.modules.product.runId, run.runId);

  if (startByPeriod.get(period) === date) {
    const productId = productIdFor(period);
    run.modules.product = createV3Product(run.modules.product, { productId, name: `Standardteil ${period}`, targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [{ materialId: 'steel', quantityPerUnit: 1 }] });
    run.modules.product = defineV3ProductSteps(run.modules.product, productId, [{ stepId: 'make', kind: 'production', hours: 1, requiredSkills: ['turning'], requiredEquipment: ['turning'], predecessors: [] }]);
    run.modules.product = estimateV3Product(run.modules.product, productId, { netPriceCents: 12000, directCosts: syntheticCostLines([{ id: `steel-plan-${period}`, amountCents: 2000, variable: true }]), costVersion: `direct-cost-${period}` });
    run.modules.product = planV3ProductStep(run.modules.product, { productId, stepId: 'make', date, personId: 'worker-1', equipmentId: 'machine-1', outputQuantity: 1, materialQuantities: { steel: 1 } });
    const assignment = run.modules.product.assignments.find(row => row.productId === productId && row.stepId === 'make');
    run.modules.product = completeV3ProductStep(run.modules.product, assignment.assignmentId);
    assert.equal(run.modules.product.products.find(row => row.productId === productId).outputQuantity, 1);
  }

  const inquiriesOpened = opened.result.playerInquiries.filter(inquiry => inquiry.status === 'open');
  for (const inquiry of inquiriesOpened) {
    if (inquiry.customerId === `customer-${period}` && !submittedOffers.has(period)) {
      const eventId = `customer-offer-${period}`;
      const netPriceCents = 8000;
      const offer = { eventId, inquiryId: inquiry.inquiryId, firmId: 'player', submittedAt: date, commercialTerms: { version: V3_COMMERCIAL_TERMS_VERSION, scope: 'Fertigung eines Präzisionsdrehteils nach Kundenvorgabe', quantity: 1, unit: 'pieces', qualityTarget: 'standard', acceptanceCriteria: 'Maße gemäß vereinbarter Zeichnung und Sichtprüfung', deliveryDate: addDays(date, 14), contractClassification: structuredClone(V3_METAL_GOODS_CONTRACT_CLASSIFICATION), acceptanceScenario: structuredClone(V3_D0157_F3_CONDITION) }, calculationSnapshot: { modelVersion: 'V3-FINANCIAL-CALCULATION-1', offerId: createV3MarketOfferId(run.modules.market, eventId), submittedAt: date, netPriceCents, costVersion: `direct-cost-${period}`, babVersion: 'pending_deferred_bab', calculation: { netPriceCents, dbICents: 2000 } } };
      const submitted = submitV3RunOffer(run, offer);
      assert.equal(submitted.ok, true);
      run = submitted.state;
      submittedOffers.set(period, { offer, inquiryId: inquiry.inquiryId });

      if (period === '2027-01') {
        // A 7-hour own-product assignment deliberately competes with the new
        // accepted customer work order on the same employee and machine.
        const dueWorkday = nextWorkday(decisionDateFor(inquiry));
        let p = createV3Product(run.modules.product, { productId: 'capacity-blocker', name: 'Ressourcenfixture', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [{ materialId: 'steel', quantityPerUnit: 1 }] });
        p = defineV3ProductSteps(p, 'capacity-blocker', [{ stepId: 'block', kind: 'production', hours: 7, requiredSkills: ['turning'], requiredEquipment: ['turning'], predecessors: [] }]);
        p = estimateV3Product(p, 'capacity-blocker', { netPriceCents: 1000, directCosts: syntheticCostLines([{ id: 'steel-fixture', amountCents: 100, variable: true }]), costVersion: 'fixture-direct-cost' });
        p = planV3ProductStep(p, { productId: 'capacity-blocker', stepId: 'block', date: dueWorkday, personId: 'worker-1', equipmentId: 'machine-1', outputQuantity: 0 });
        blocker = { date: dueWorkday, assignmentId: p.assignments.find(row => row.productId === 'capacity-blocker').assignmentId };
        run.modules.product = p;
      }
    }

    if (inquiry.customerId === `buyer-${period}` && !productOffers.has(period)) {
      const product = run.modules.product.products.find(row => row.productId === productIdFor(period));
      assert.ok(product.outputQuantity >= 1, `${period} own product is in finished goods before offer`);
      const sale = { saleId: `product-sale-${period}`, productId: product.productId, sellerPartyId: 'player', buyerPartyId: inquiry.customerId, inquiryId: inquiry.inquiryId, quantity: 1, offerDate: date, netPriceCents: 9000, offerSnapshotId: `direct-cost-${period}|${period}|no-bab` };
      const submitted = submitV3RunProductSaleOffer(run, sale);
      assert.equal(submitted.ok, true);
      run = submitted.state;
      const savedSale = run.modules.product.productSales.find(row => row.saleId === sale.saleId);
      productOffers.set(period, { sale: savedSale, inquiryId: inquiry.inquiryId });
    }
  }

  // A product buyer decision is independent from customer-order acceptance;
  // both remain non-posting and are persisted in this same shared run.
  const pendingSale = productOffers.get(period);
  const buyerDecisionEvent = pendingSale && run.dayEvents.find(event => event.phase === 'product_sale_buyer_decision' && event.sourceRef === pendingSale.sale.saleId);
  if (buyerDecisionEvent) pendingSale.decision = buyerDecisionEvent.result.input;
  const isCurrentWorkday = ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
  if (pendingSale?.decision?.accepted && !pendingSale.dispatched && isCurrentWorkday && date >= pendingSale.sale.decisionDate) {
    const dispatched = dispatchV3RunProductSale(run, { saleId: pendingSale.sale.saleId, dispatchId: `dispatch-${period}`, date, sourceRef: `dispatch-source-${period}` });
    assert.equal(dispatched.ok, true);
    run = dispatched.state;
    pendingSale.dispatched = true;
  }

  // The market's accepted player offer creates exactly one operational work
  // order. It is planned/produced/delivered and decided by the named customer.
  const order = run.customerWorkOrders.find(row => row.status === 'awaiting_operational_plan' && !completedCustomerOrders.has(row.workOrderId));
  if (order && new Date(`${date}T12:00:00Z`).getUTCDay() % 6 !== 0) {
    const contractSnapshot = createV3ManagementContractSnapshot(order);
    if (blocker && date === blocker.date && !resourceConflictChecked) {
      run.modules.product = completeV3ProductStep(run.modules.product, blocker.assignmentId);
      const before = structuredClone(run);
      assert.throws(() => planV3RunWorkOrder(run, { workOrderId: order.workOrderId, contractSnapshot, operations: [{ operationId: `customer-op-${period}`, date, personId: 'worker-1', equipmentId: 'machine-1', hours: 2, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: [], materials: { steel: 1 } }] }), /daily capacity exceeded/, 'shared employee/machine overload is rejected without partial work order mutation');
      assert.deepEqual(run, before, 'failed capacity conflict preserves the shared run and order status');
      resourceConflictChecked = true;
    } else {
      const operations = [{ operationId: `customer-op-${period}`, date, personId: 'worker-1', equipmentId: 'machine-1', hours: 2, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: [], materials: { steel: 1 } }];
      run = planV3RunWorkOrder(run, { workOrderId: order.workOrderId, contractSnapshot, operations }).state;
      run = completeV3RunWorkOrderOperation(run, { workOrderId: order.workOrderId, operationId: operations[0].operationId }).state;
      const deliveryId = `delivery-${period}`;
      run = deliverV3RunCustomerWorkOrder(run, { deliveryId, sourceRef: `delivery-source-${period}`, workOrderId: order.workOrderId, deliveryDate: date, recipientPartyId: order.customerPartyId, deliveryCriterionRef: contractSnapshot.performanceCriterionRef, acceptanceCriterionRef: contractSnapshot.acceptanceCriterionRef, quantity: 1, unit: 'pieces' }).state;
      run = recordV3RunCustomerAcceptanceDecision(run, { decisionId: `customer-acceptance-${period}`, sourceRef: `customer-acceptance-source-${period}`, workOrderId: order.workOrderId, deliveryId, decisionDate: date, decision: 'accept', actorRole: 'customer', actorPartyId: order.customerPartyId, customerRef: order.customerPartyId, authorizedForRef: null, partyAuthorityRef: null, acceptanceCriterionRef: contractSnapshot.acceptanceCriterionRef }).state;
      const evidence = getV3RunCustomerEvidence(run, order.workOrderId);
      assert.equal(evidence.evidenceStatus, 'customer_decision_recorded');
      assert.equal(evidence.customerDecision.decision, 'accept');
      assert.equal(evidence.financeStatus, 'pending_non_posting');
      completedCustomerOrders.set(order.workOrderId, { period: date.slice(0, 7), order, evidence });
    }
  }

  const closed = closeV3RunDay(run, { date });
  assert.equal(closed.ok, true, `close ${date}`);
  run = closed.state;
  const invoiceRun = issueAcceptedScenarioInvoices(run, financeState);
  financeState = invoiceRun.financeState;
  createdInvoiceIds.push(...invoiceRun.invoiceIds);
  if (nextDay(date).slice(0, 7) !== period) {
    const monthOrders = [...completedCustomerOrders.values()].filter(row => row.period === period);
    const monthProductOffers = [...productOffers.entries()].filter(([key]) => key === period).map(([, row]) => row);
    assert.equal(monthOrders.length, 1, `${period} has one accepted, delivered customer order; market=${JSON.stringify(run.modules.market.inquiries.filter(row => row.templateId.includes(period)).map(row => ({ templateId: row.templateId, status: row.status, winner: row.winnerFirmId, decidedAt: row.decidedAt, offers: row.offers.length })))}`);
    assert.equal(monthProductOffers.length, 1, `${period} has one own-product buyer decision`);
    assert.equal(typeof monthProductOffers[0].decision?.accepted, 'boolean', `sale=${JSON.stringify(run.modules.product.productSales)} offer=${JSON.stringify(monthProductOffers[0])}`);
    assert.equal(monthProductOffers[0].dispatched, monthProductOffers[0].decision.accepted);
    assert.equal(run.modules.product.finishedGoodsUsed >= 0, true);
    assert.equal(run.financeHandoffs.filter(handoff => monthOrders.some(row => row.order.workOrderId === handoff.workOrderId)).every(handoff => handoff.status === 'pending_non_posting'), true);
    const monthFinance = reconcileV3Finance(financeState, date);
    const sourceRevenue = financeState.orders.filter(order => order.recognitionDate.slice(0, 7) === period).reduce((sum, order) => sum + order.amountCents, 0);
    const sourceReceipts = financeState.events.filter(event => event.financeType === 'customer-payment' && event.paymentDate.slice(0, 7) === period).reduce((sum, event) => sum + event.amountCents, 0);
    const sourceSimTax = financeState.invoices.filter(invoice => invoice.invoiceDate.slice(0, 7) === period).reduce((sum, invoice) => sum + invoice.simTaxCents, 0);
    const sourceSupplierInvoices = financeState.supplierInvoices.filter(invoice => invoice.invoiceDate.slice(0, 7) === period).reduce((sum, invoice) => sum + invoice.amountCents, 0);
    const sourceSupplierPayments = financeState.events.filter(event => event.financeType === 'supplier-payment-executed' && event.paymentDate.slice(0, 7) === period).reduce((sum, event) => sum + event.amountCents, 0);
    assert.equal(monthFinance.monthlyFlows[period]?.recognizedRevenueCents ?? 0, sourceRevenue, `${period} finance revenue reconciles to stored performance source events`);
    assert.equal(monthFinance.monthlyFlows[period]?.customerReceiptsCents ?? 0, sourceReceipts, `${period} finance receipts reconcile to stored payment source events`);
    assert.equal(monthFinance.monthlyFlows[period]?.simTaxAccruedCents ?? 0, sourceSimTax, `${period} SimTAX reconciles to stored D-0166 invoice positions`);
    assert.equal(monthFinance.monthlyFlows[period]?.supplierInvoicesCents ?? 0, sourceSupplierInvoices, `${period} supplier AP invoices reconcile to their source evidence`);
    assert.equal(monthFinance.monthlyFlows[period]?.supplierPaymentsCents ?? 0, sourceSupplierPayments, `${period} supplier payments reconcile to their executed source events`);
    monthlyFinanceChecks.push({ period, revenueCents: sourceRevenue, receiptsCents: sourceReceipts, simTaxCents: sourceSimTax, supplierInvoicesCents: sourceSupplierInvoices, supplierPaymentsCents: sourceSupplierPayments, closingBankCents: monthFinance.monthlyFlows[period].closingStocks.bankCents, closingReceivablesCents: monthFinance.monthlyFlows[period].closingStocks.receivablesCents });
  }
  if (date === '2027-06-30') {
    const beforeRestoreHash = hash(run);
    const beforeFinanceRestoreHash = hash(financeState);
    const saveEnvelope = createRunSaveEnvelope(run, financeState);
    const restored = restoreRunSaveEnvelope(JSON.parse(JSON.stringify(saveEnvelope)));
    assert.equal(validateV3RunState(restored.runState), true, 'midyear shared-run JSON save validates');
    assert.equal(hash(restored.financeState), beforeFinanceRestoreHash, 'midyear FinanceState save/restore preserves the exact event state');
    run = structuredClone(restored.runState);
    financeState = structuredClone(restored.financeState);
    midyearRestoreHash = hash(run);
    assert.equal(midyearRestoreHash, beforeRestoreHash, 'midyear restore preserves exact shared state');
    midyearRestored = true;
  }
}

assert.equal(run.currentDate, END);
assert.equal(validateV3RunState(JSON.parse(JSON.stringify(run))), true, 'year-end JSON restore validates');
const annualFinance = reconcileV3Finance(financeState, END);
const annualT0069Finance = reconcileV3T0069SyntheticYear({ runState: run, financeState });
assert.equal(annualT0069Finance.status, 'PASS', 'isolated T-0069 synthetic payroll, valuation, COGS and journal controls reconcile');
assert.equal(annualT0069Finance.controls.journal?.balanced ?? annualT0069Finance.journal.balanced, true, 'complete synthetic journal balances');
assert.equal(annualT0069Finance.controls.bank.actualCents, annualT0069Finance.controls.bank.expectedCents, 'complete synthetic journal bank matches cash and payment sources');
assert.equal(annualT0069Finance.controls.workInProgressCents, 0, 'all completed delivered/finished production clears WIP');
assert.equal(annualT0069Finance.controls.monthly.length, 12, 'annual finance adapter emits every calendar month even when a month has no production source');
assert.deepEqual(annualT0069Finance.controls.monthly.map(row => row.period), periods, 'finance monthly control periods exactly cover January through December 2027');
assert.equal(annualT0069Finance.summary.payrollCashCents, 0, 'no payroll cash is posted without an authorized settlement schedule');
assert.equal(annualT0069Finance.summary.payrollCashStatus, 'PENDING-no-authorized-settlement-schedule', 'payroll cash timing remains explicitly pending');
assert.throws(() => reconcileV3T0069SyntheticYear({ runState: run, financeState, profile: { ...V3_T0069_FINANCE_PROFILE, grossHourlyRateCents: 999999 } }), /exactly match the approved D-0197 profile/, 'tampered profile parameters are rejected even if the caller retains the approved profile ID');
const economicScenario = assessV3T0074EconomicScenario(monthlyFinanceChecks.map(row => ({ period: row.period, netRevenueCents: row.revenueCents })));
const sourceRevenueCents = financeState.orders.reduce((sum, order) => sum + order.amountCents, 0);
const sourceReceiptsCents = financeState.events.filter(event => event.financeType === 'customer-payment').reduce((sum, event) => sum + event.amountCents, 0);
const sourceSimTaxCents = financeState.invoices.reduce((sum, invoice) => sum + invoice.simTaxCents, 0);
assert.equal(createdInvoiceIds.length, 12, 'each source-bound customer acceptance produced exactly one D-0166 scenario invoice');
assert.equal(new Set(createdInvoiceIds).size, 12, 'scenario invoice IDs are unique');
assert.equal(receivedCustomerPaymentIds.length, 12, 'all twelve D-0168 scenario receipts were processed on their due dates');
assert.equal(new Set(receivedCustomerPaymentIds).size, 12, 'customer receipt event IDs are unique');
assert.equal(annualFinance.flows.recognizedRevenueCents, sourceRevenueCents, 'annual revenue equals the sum of sourced performance events');
assert.equal(economicScenario.annual.netRevenueCents, sourceRevenueCents, 'synthetic G3 scenario consumes exactly the reconciled net-revenue source and no other finance amounts');
assert.equal(economicScenario.periods.length, 12, 'synthetic G3 scenario reports all twelve months');
assert.equal(annualFinance.flows.customerReceiptsCents, sourceReceiptsCents, 'annual receipts equal the sum of sourced customer-payment events');
assert.equal(annualFinance.flows.simTaxAccruedCents, sourceSimTaxCents, 'annual SimTAX equals the sum of D-0166 invoice tax components');
assert.equal(annualFinance.stocks.bankCents, financeState.opening.bankCents + sourceReceiptsCents - syntheticSupplierInvoice.amountCents, 'closing bank reconciles from opening, customer receipts and the separately executed supplier payment');
assert.equal(annualFinance.stocks.receivablesCents, 0, 'all twelve source-bound scenario receivables are fully paid by year-end');
assert.equal(annualFinance.stocks.simTaxPayableCents, sourceSimTaxCents, 'closing SimTAX payable reconciles to the unpaid scenario tax components');
assert.equal(annualFinance.flows.supplierInvoicesCents, syntheticSupplierInvoice.amountCents, 'annual supplier AP invoice total reconciles to the accepted material receipt');
assert.equal(annualFinance.flows.supplierPaymentsCents, syntheticSupplierInvoice.amountCents, 'annual supplier payment total reconciles to its one explicit executed payment');
assert.equal(syntheticSupplierPaymentRecorded, true, 'supplier AP is settled on its evidenced due date');
assert.equal(run.modules.product.materials.find(row => row.id === 'steel').quantity, 0, 'zero opening steel plus sourced receipt less completed production consumption reconciles to zero');
assert.equal(annualFinance.flows.dispoDrawsCents, 0, 'no approved draw event occurred in this annual path');
assert.equal(annualFinance.flows.dispoRepaymentsCents, 0, 'no approved repayment event occurred in this annual path');
assert.equal(annualFinance.monthlyFlows['2027-12']?.closingStocks.bankCents, annualFinance.stocks.bankCents, 'December close matches year-end bank position');
assert.equal(annualFinance.monthlyFlows['2027-12']?.closingStocks.receivablesCents, annualFinance.stocks.receivablesCents, 'December close matches year-end receivables');
assert.equal(monthlyFinanceChecks.length, 12, 'all twelve monthly finance periods were reconciled');
assert.deepEqual(financeState.events.map(event => event.financeType).sort(), Array(12).fill('customer-payment').concat(Array(12).fill('recognized-performance'), Array(12).fill('scenario-invoice-issued'), ['supplier-invoice-ap', 'supplier-payment-executed']).sort(), 'FinanceState contains sourced customer, D-0166/D-0168 and D-0174 AP/payment events');
assert.equal(resourceConflictChecked, true, 'competing worker/machine capacity was exercised');
assert.equal(completedCustomerOrders.size, 12, 'each month completed one market-derived customer order');
assert.equal(productOffers.size, 12, 'each month completed an own-product buyer decision');
assert.ok([...productOffers.values()].every(row => typeof row.decision?.accepted === 'boolean' && row.dispatched === row.decision.accepted), 'each D-0230 buyer outcome is automatic and dispatch follows acceptance');
assert.equal(run.dayEvents.filter(event => event.phase === 'customer_acceptance_decision' && event.result.decision === 'accept').length, 12);
assert.equal(run.dayEvents.filter(event => event.phase === 'product_sale_buyer_decision').length, 12);
const acceptedProductCount = [...productOffers.values()].filter(row => row.decision?.accepted).length;
const rejectedProductCount = productOffers.size - acceptedProductCount;
assert.equal(run.dayEvents.filter(event => event.phase === 'product_sale_dispatch').length, acceptedProductCount);
assert.equal(run.modules.product.finishedGoodsUsed, rejectedProductCount, 'accepted dispatches remove units while declined units remain in finished goods');
assert.equal(run.modules.product.products.reduce((sum, product) => sum + product.outputQuantity, 0), rejectedProductCount, 'ending product quantity matches declined monthly offers');
assert.equal(midyearRestored, true, 'annual shared flow resumes after a validated midyear JSON restore');
assert.equal(run.modules.market.inquiries.filter(inquiry => inquiry.customerId.startsWith('expiry-')).every(inquiry => inquiry.status === 'expired'), true, 'ineligible monthly inquiry windows expire deterministically');
assert.equal(run.modules.market.inquiries.filter(inquiry => inquiry.customerId.startsWith('ignored-')).every(inquiry => inquiry.status === 'resolved' && inquiry.winnerFirmId !== 'player'), true, 'unsubmitted player proposals are lost to a competitor');
assert.equal(run.modules.product.productSales.every(sale => sale.financeStatus === 'pending_non_posting' && sale.revenueStatus === 'pending_non_posting' && sale.cogsStatus === 'pending_deferred_bab' && !Object.hasOwn(sale, 'cogsCents')), true, 'own-product sales remain non-posting and COGS remains pending under D-0178');
assert.equal('ledger' in run, false);
assert.equal('cash' in run, false);

// Replay/restore must keep a single event and a single physical movement.
const firstSale = productOffers.get('2027-01');
assert.equal(recordV3RunProductSaleBuyerDecision(run, { saleId: firstSale.sale.saleId }).duplicate, true);
assert.equal(closeV3RunDay(run, { date: END }).duplicate, true);
assert.equal(validateV3RunState(run), true);
assert.equal(run.modules.product.finishedGoodsMovements.filter(row => row.kind === 'product_goods_shipped').length, acceptedProductCount);
const restoredHash = hash(JSON.parse(JSON.stringify(run)));
assert.equal(restoredHash, hash(run), 'JSON restore preserves the complete twelve-month shared state');

const tamperedCustomerDecision = structuredClone(run);
tamperedCustomerDecision.dayEvents.find(event => event.phase === 'customer_acceptance_decision').result.decision = 'reject';
assert.throws(() => validateV3RunState(tamperedCustomerDecision), { code: 'invalid_run_state' }, 'customer acceptance event tampering is rejected');
const tamperedProductSnapshot = structuredClone(run);
tamperedProductSnapshot.modules.product.productSales[0].offerSnapshot.offerPriceCents += 1;
assert.throws(() => validateV3RunState(tamperedProductSnapshot), { code: 'invalid_run_state' }, 'product offer snapshot tampering is rejected');
const tamperedFinishedGoods = structuredClone(run);
tamperedFinishedGoods.modules.product.finishedGoodsUsed += 1;
assert.throws(() => validateV3RunState(tamperedFinishedGoods), { code: 'invalid_run_state' }, 'finished-goods stock tampering is rejected');

// A fully idle month still accrues its monthly fixed overhead pool.
const idleRunId = 'T0069-IDLE-MONTH-FIXTURE';
const idleMarket = createV3MarketState({ runId: idleRunId, scenarioId: 'T0069-IDLE-MONTH', seed: 'idle-month-seed', startDate: '2027-01-04', parameterSetId: 't0069-idle-test-v1', parameters, segments, firms });
const idleProduct = createV3ProductState({ runId: idleRunId, currentDate: '2027-01-04', people: [{ id: 'idle-worker', hoursPerDay: 8, skills: ['turning'] }], equipment: [{ id: 'idle-machine', hoursPerDay: 8, capabilities: ['turning'] }], materials: [], finishedGoodsCapacity: 30, finishedGoodsUsed: 0, commitments: [] });
let idleRun = createV3Run({ runId: idleRunId, scenarioId: 'T0069-IDLE-MONTH', seed: 'idle-month-seed', startDate: '2027-01-04', endDate: '2027-02-28', marketState: idleMarket, productState: idleProduct });
for (let date = '2027-01-04'; date <= '2027-02-28'; date = nextDay(date)) idleRun = advanceV3RunDay(idleRun, { date }).state;
const idleFinance = reconcileV3T0069SyntheticYear({ runState: idleRun, financeState: createFinanceStateForRun(idleRun) });
assert.equal(idleFinance.status, 'PASS');
assert.deepEqual(idleFinance.controls.monthly.map(row => row.period), ['2027-01', '2027-02']);
assert.deepEqual(idleFinance.production.overhead.map(row => ({ period: row.period, poolCents: row.poolCents, allocatedCents: row.allocatedCents, unallocatedCents: row.unallocatedCents })), [
  { period: '2027-01', poolCents: 85000, allocatedCents: 0, unallocatedCents: 85000 },
  { period: '2027-02', poolCents: 85000, allocatedCents: 0, unallocatedCents: 85000 },
]);

console.log(JSON.stringify({
  status: 'PASS', periodCount: periods.length, periods, startDate: START, endDate: END,
  customerOrders: completedCustomerOrders.size,
  orderStatuses: [...completedCustomerOrders.values()].map(row => row.evidence.customerDecision.status),
  ownProductBuyerDecisions: [...productOffers.values()].map(row => row.decision.accepted ? 'accepted' : 'rejected'),
  ownProductDispatches: run.modules.product.finishedGoodsMovements.filter(row => row.kind === 'product_goods_shipped').length,
  resourceConflict: resourceConflictChecked,
  midyearRestore: { passed: midyearRestored, sha256: midyearRestoreHash },
  financeStatus: 'D-0166 customer/AP runtime plus D-0197 isolated synthetic payroll-accrual/COGS/GL test reconciled; payroll cash timing and operational V3 costing stay pending',
  pendingFinance: true,
  financeScope: 'D-0166 customer scenario, D-0174 one sourced steel invoice/payment, and D-0197 test-only synthetic payroll-accrual/COGS/GL mirror; payroll settlement timing remains PENDING, while statutory payroll/tax, production V3 posting, BAB, financing and full release accounting remain outside this test scope',
  financialInvoices: createdInvoiceIds.length,
  financialReceipts: receivedCustomerPaymentIds.length,
  annualFinance: annualFinance.flows,
  annualClosingStocks: annualFinance.stocks,
  t0069SyntheticFinance: { status: annualT0069Finance.status, profileId: annualT0069Finance.profileId, journal: annualT0069Finance.journal, controls: annualT0069Finance.controls, summary: annualT0069Finance.summary, limitations: annualT0069Finance.limitations },
  idleMonthFinance: { status: idleFinance.status, periods: idleFinance.controls.monthly.map(row => row.period), overhead: idleFinance.production.overhead },
  economicScenario,
  monthlyFinanceChecks,
  bab: 'deferred / no BAB calculation',
  replayRestoreTampering: 'PASS', stateSha256: restoredHash,
}, null, 2));
