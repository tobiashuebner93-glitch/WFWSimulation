// V3 measurement: identical workload and canonical SHA256 bytes; bounded hash buffering.
import { canonicalSha256 } from './v3-t0127-canonical-hash.mjs';
// Generated bounded T-0127 workload; original workload SHA256 cf01d1acccd550cb207879fc34792a8b5d1094cef2f5fa5035b4c4bfec3e7a1e
import { writeFileSync } from 'node:fs';
import { serialize, writeHeapSnapshot } from 'node:v8';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createV3MarketState, createV3MarketOfferId, V3_COMMERCIAL_TERMS_VERSION, V3_METAL_GOODS_CONTRACT_CLASSIFICATION, V3_D0157_F3_CONDITION } from '../economy/v3-market-simulation.js';
import { createV3ManagementContractSnapshot } from '../management/v3-management-order-planner.js';
import {
  createV3Run, openV3RunDay, closeV3RunDay, submitV3RunOffer,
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
import { reconcileV3Finance } from '../finance/v3-finance-runtime.js';
import { assessV3T0074EconomicScenario } from '../game/v3-t0074-economic-viability-scenario.js';
const syntheticCostLines = lines => lines.map(line => ({ ...line, unit: 'EUR', sourceRef: `synthetic:t0069-flow:${line.id}`, roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: line.amountCents }));

// T-0074 positive annual comparison: 60 accepted customer jobs/month at the existing
// 8,000-cent test anchor, plus the same monthly own-product path. This remains a
// synthetic scenario; costs are the D-0187 non-posting overlay, not actual postings.
const START = '2027-01-04'; // Monday; subsequent monthly starts are Mondays too.
const days = Number(process.argv.find(x => x.startsWith('--days='))?.split('=')[1] ?? 30);
if (![30, 90].includes(days)) throw new Error('Only 30/90-day benchmark windows allowed');
const END = new Date(Date.parse(START + 'T12:00:00Z') + (days - 1) * 86400000).toISOString().slice(0, 10);
const started = process.hrtime.bigint();
const cpuStart = process.cpuUsage();
const dailyMemory = [];
const RUN_ID = 'T0074-G3-POSITIVE-ANNUAL-60-ORDERS';
const SEED = 'fixed-positive-annual-60-orders-per-month';
const CUSTOMER_ORDERS_PER_MONTH = 60;
const CUSTOMER_ORDERS_PER_WAVE = 20;
const CUSTOMER_OPERATION_HOURS = 2;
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
const hash = canonicalSha256;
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
const marketState = createV3MarketState({ runId: RUN_ID, scenarioId: 'T0074-G3-POSITIVE-ANNUAL', seed: SEED, parameterSetId: 'synthetic-positive-annual-60-per-month-v1', startDate: START, parameters, segments, firms });
const productState = createV3ProductState({ runId: RUN_ID, currentDate: START, people: [{ id: 'worker-1', hoursPerDay: 8, skills: ['turning'] }], equipment: [{ id: 'machine-1', hoursPerDay: 8, capabilities: ['turning'] }], materials: [{ id: 'steel', quantity: 100 }], finishedGoodsCapacity: 30, finishedGoodsUsed: 0, commitments: [] });
let run = createV3Run({ runId: RUN_ID, scenarioId: 'T0074-G3-POSITIVE-ANNUAL', seed: SEED, startDate: START, endDate: END, marketState, productState });
let financeState = createFinanceStateForRun(run);
const createdInvoiceIds = [];
const receivedCustomerPaymentIds = [];
const monthlyFinanceChecks = [];
const receivedMaterialShipmentIds = [];

const mondayIndexInMonth = date => Math.floor((Number(date.slice(8, 10)) - 1) / 7);
const isMonday = date => new Date(`${date}T12:00:00Z`).getUTCDay() === 1;
const templatesFor = (period, date) => {
  const waveIndex = mondayIndexInMonth(date);
  const templates = waveIndex < 3
    ? Array.from({ length: CUSTOMER_ORDERS_PER_WAVE }, (_, index) => {
      const sequence = waveIndex * CUSTOMER_ORDERS_PER_WAVE + index + 1;
      return { templateId: `customer-order-${period}-${String(sequence).padStart(2, '0')}`, customerId: `customer-${period}-${String(sequence).padStart(2, '0')}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['turning'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period };
    })
    : [];
  if (date === startByPeriod.get(period)) templates.push(
    { templateId: `product-buyer-${period}`, customerId: `buyer-${period}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['turning'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period },
    { templateId: `expire-${period}`, customerId: `expiry-${period}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['laser'], requiredCapacity: 1, referencePriceCents: 12000, macroPeriod: period },
  );
  return templates;
};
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
  dailyMemory.push({ date, ...process.memoryUsage() });
  const period = date.slice(0, 7);
  const openInput = { date };
  if (isMonday(date) && mondayIndexInMonth(date) < 3) openInput.marketWeekTemplates = templatesFor(period, date);
  const opened = openV3RunDay(run, openInput);
  assert.equal(opened.ok, true, `open ${date}`);
  run = opened.state;
  const receiptRun = processRunDayCustomerReceipts(financeState, date);
  financeState = receiptRun.financeState;
  receivedCustomerPaymentIds.push(...receiptRun.receipts.map(event => event.eventId));
  const dueMaterialShipments = run.modules.product.materialShipments.filter(shipment => shipment.status === 'in_transit' && shipment.etaDate === date);
  for (const shipment of dueMaterialShipments) {
    const receipt = receiveV3RunInternationalMaterialShipment(run, shipment.shipmentId);
    assert.equal(receipt.ok, true, `${shipment.shipmentId} is received on its contractual ETA`);
    run = receipt.state;
    receivedMaterialShipmentIds.push(shipment.shipmentId);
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
    const steelOrder = placeV3RunInternationalMaterialOrder(run, {
      orderId: 'T0074-POSITIVE-WHOLESALE-STEEL-632', shipmentId: 'T0074-POSITIVE-STEEL-SHIPMENT-632',
      materialId: 'steel', quantity: 632, supplierId: 'wholesale', sourceRef: 'synthetic:D-0173:T0074-positive-steel-632',
      fixtureId: 'synthetic:D-0173:supplier-profile-v1', baselineEtaDate: addDays(date, 8), etaDate: addDays(date, 8), lagDays: 0,
    });
    assert.equal(steelOrder.ok, true, 'bulk material restock uses the existing wholesale profile and eight-day lead time');
    run = steelOrder.state;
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
    if (inquiry.customerId.startsWith(`customer-${period}-`) && !submittedOffers.has(inquiry.inquiryId)) {
      const eventId = `customer-offer-${inquiry.customerId}`;
      const netPriceCents = 8000;
      const offer = { eventId, inquiryId: inquiry.inquiryId, firmId: 'player', submittedAt: date, commercialTerms: { version: V3_COMMERCIAL_TERMS_VERSION, scope: 'Fertigung eines Präzisionsdrehteils nach Kundenvorgabe', quantity: 1, unit: 'pieces', qualityTarget: 'standard', acceptanceCriteria: 'Maße gemäß vereinbarter Zeichnung und Sichtprüfung', deliveryDate: addDays(date, 14), contractClassification: structuredClone(V3_METAL_GOODS_CONTRACT_CLASSIFICATION), acceptanceScenario: structuredClone(V3_D0157_F3_CONDITION) }, calculationSnapshot: { modelVersion: 'V3-FINANCIAL-CALCULATION-1', offerId: createV3MarketOfferId(run.modules.market, eventId), submittedAt: date, netPriceCents, costVersion: `direct-cost-${period}`, babVersion: 'pending_deferred_bab', calculation: { netPriceCents, dbICents: 2000 } } };
      const submitted = submitV3RunOffer(run, offer);
      assert.equal(submitted.ok, true);
      run = submitted.state;
      submittedOffers.set(inquiry.inquiryId, { offer, period, inquiryId: inquiry.inquiryId, customerId: inquiry.customerId });

      if (period === '2027-01' && !blocker) {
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

  // One employee and one machine can each execute four two-hour customer jobs
  // per workday. The January conflict fixture intentionally removes one day.
  const readyOrders = run.customerWorkOrders
    .filter(order => order.status === 'awaiting_operational_plan' && !completedCustomerOrders.has(order.workOrderId))
    .sort((a, b) => a.workOrderId.localeCompare(b.workOrderId));
  const isWorkday = ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
  if (readyOrders.length && isWorkday && blocker && date === blocker.date && !resourceConflictChecked) {
    const order = readyOrders[0];
    const contractSnapshot = createV3ManagementContractSnapshot(order);
    run.modules.product = completeV3ProductStep(run.modules.product, blocker.assignmentId);
    const before = structuredClone(run);
    const operationId = `customer-op-${hash(order.workOrderId).slice(0, 16)}`;
    assert.throws(() => planV3RunWorkOrder(run, { workOrderId: order.workOrderId, contractSnapshot, operations: [{ operationId, date, personId: 'worker-1', equipmentId: 'machine-1', hours: CUSTOMER_OPERATION_HOURS, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: [], materials: { steel: 1 } }] }), /daily capacity exceeded/, 'shared employee/machine overload is rejected without partial work order mutation');
    assert.deepEqual(run, before, 'failed capacity conflict preserves the shared run and order status');
    resourceConflictChecked = true;
  } else if (readyOrders.length && isWorkday) {
    for (const order of readyOrders.slice(0, 4)) {
      const contractSnapshot = createV3ManagementContractSnapshot(order);
      const suffix = hash(order.workOrderId).slice(0, 16);
      const operationId = `customer-op-${suffix}`;
      const operations = [{ operationId, date, personId: 'worker-1', equipmentId: 'machine-1', hours: CUSTOMER_OPERATION_HOURS, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: [], materials: { steel: 1 } }];
      run = planV3RunWorkOrder(run, { workOrderId: order.workOrderId, contractSnapshot, operations }).state;
      run = completeV3RunWorkOrderOperation(run, { workOrderId: order.workOrderId, operationId }).state;
      const deliveryId = `delivery-${suffix}`;
      run = deliverV3RunCustomerWorkOrder(run, { deliveryId, sourceRef: `delivery-source-${suffix}`, workOrderId: order.workOrderId, deliveryDate: date, recipientPartyId: order.customerPartyId, deliveryCriterionRef: contractSnapshot.performanceCriterionRef, acceptanceCriterionRef: contractSnapshot.acceptanceCriterionRef, quantity: 1, unit: 'pieces' }).state;
      run = recordV3RunCustomerAcceptanceDecision(run, { decisionId: `customer-acceptance-${suffix}`, sourceRef: `customer-acceptance-source-${suffix}`, workOrderId: order.workOrderId, deliveryId, decisionDate: date, decision: 'accept', actorRole: 'customer', actorPartyId: order.customerPartyId, customerRef: order.customerPartyId, authorizedForRef: null, partyAuthorityRef: null, acceptanceCriterionRef: contractSnapshot.acceptanceCriterionRef }).state;
      const evidence = getV3RunCustomerEvidence(run, order.workOrderId);
      assert.equal(evidence.evidenceStatus, 'customer_decision_recorded');
      assert.equal(evidence.customerDecision.decision, 'accept');
      assert.equal(evidence.financeStatus, 'pending_non_posting');
      const cohortPeriod = order.customerPartyId.slice('customer-'.length, 'customer-'.length + 7);
      assert.match(cohortPeriod, /^2027-(0[1-9]|1[0-2])$/);
      completedCustomerOrders.set(order.workOrderId, { period: cohortPeriod, deliveredPeriod: date.slice(0, 7), order, evidence });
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
    assert.equal(monthOrders.length, CUSTOMER_ORDERS_PER_MONTH, `${period} has sixty accepted, delivered customer orders`);
    assert.equal(monthProductOffers.length, 1, `${period} has one own-product buyer decision`);
    assert.equal(typeof monthProductOffers[0].decision?.accepted, 'boolean', `sale=${JSON.stringify(run.modules.product.productSales)} offer=${JSON.stringify(monthProductOffers[0])}`);
    assert.equal(monthProductOffers[0].dispatched, monthProductOffers[0].decision.accepted);
    assert.equal(run.modules.product.finishedGoodsUsed >= 0, true);
    assert.equal(run.financeHandoffs.filter(handoff => monthOrders.some(row => row.order.workOrderId === handoff.workOrderId)).every(handoff => handoff.status === 'pending_non_posting'), true);
    const monthFinance = reconcileV3Finance(financeState, date);
    const sourceRevenue = financeState.orders.filter(order => order.recognitionDate.slice(0, 7) === period).reduce((sum, order) => sum + order.amountCents, 0);
    const sourceReceipts = financeState.events.filter(event => event.financeType === 'customer-payment' && event.paymentDate.slice(0, 7) === period).reduce((sum, event) => sum + event.amountCents, 0);
    const sourceSimTax = financeState.invoices.filter(invoice => invoice.invoiceDate.slice(0, 7) === period).reduce((sum, invoice) => sum + invoice.simTaxCents, 0);
    assert.equal(sourceRevenue, CUSTOMER_ORDERS_PER_MONTH * 8000, `${period} net sales come from sixty accepted customer orders at 8,000 cents each`);
    assert.equal(monthFinance.monthlyFlows[period]?.recognizedRevenueCents ?? 0, sourceRevenue, `${period} finance revenue reconciles to stored performance source events`);
    assert.equal(monthFinance.monthlyFlows[period]?.customerReceiptsCents ?? 0, sourceReceipts, `${period} finance receipts reconcile to stored payment source events`);
    assert.equal(monthFinance.monthlyFlows[period]?.simTaxAccruedCents ?? 0, sourceSimTax, `${period} SimTAX reconciles to stored D-0166 invoice positions`);
    assert.equal(monthFinance.monthlyFlows[period]?.supplierInvoicesCents ?? 0, 0, `${period} had no supplier invoice source event`);
    assert.equal(monthFinance.monthlyFlows[period]?.supplierPaymentsCents ?? 0, 0, `${period} had no supplier payment source event`);
    monthlyFinanceChecks.push({ period, revenueCents: sourceRevenue, receiptsCents: sourceReceipts, simTaxCents: sourceSimTax, closingBankCents: monthFinance.monthlyFlows[period].closingStocks.bankCents, closingReceivablesCents: monthFinance.monthlyFlows[period].closingStocks.receivablesCents });
    console.error(`[T-0074 positive annual] ${period} reconciled: revenue=${sourceRevenue}c; orders=${monthOrders.length}`);
    // This test harness retains the complete shared run for replay validation.
    // Reclaim temporary state clones between month checkpoints when Node is
    // started with --expose-gc; this does not change the simulated state.
    globalThis.gc?.();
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
assert.equal(validateV3RunState(run), true);
const reconciliation = reconcileV3Finance(financeState, END);
const sourceNet = financeState.orders.reduce((sum, order) => sum + order.amountCents, 0);
assert.equal(reconciliation.flows.recognizedRevenueCents, sourceNet);
assert.equal(new Set(receivedCustomerPaymentIds).size, receivedCustomerPaymentIds.length);
const envelope = createRunSaveEnvelope(run, financeState);
const restored = restoreRunSaveEnvelope(JSON.parse(JSON.stringify(envelope)));
const stateHash = hash({ run, financeState });
assert.equal(hash({ run: restored.runState, financeState: restored.financeState }), stateHash);
globalThis.gc?.();
const afterGc = process.memoryUsage();
const profilePath = process.argv.find(x => x.startsWith('--profile-output='))?.slice('--profile-output='.length);
function writeProfile() {
  const sections = Object.entries(run).map(([key, value]) => ({ path: 'run.' + key, serializedBytes: serialize(value).byteLength }));
  for (const [key, value] of Object.entries(run.modules)) sections.push({ path: 'run.modules.' + key, serializedBytes: serialize(value).byteLength });
  for (const phase of new Set(run.dayEvents.map(event => event.phase))) sections.push({ path: 'run.dayEvents.phase:' + phase, serializedBytes: serialize(run.dayEvents.filter(event => event.phase === phase)).byteLength });
  const dailyResults = run.dayEvents.filter(event => event.phase === 'day_result');
  const inquiryViews = dailyResults.flatMap(event => event.result?.playerInquiries ?? []);
  const profile = { sections: sections.sort((a,b) => b.serializedBytes-a.serializedBytes), inquiryViewRows: inquiryViews.length, uniqueInquiryViewObjects: new Set(inquiryViews).size, afterGc, note: 'serialized sizes are not retained heap bytes; overlapping sections must not be summed' };
  writeFileSync(profilePath, JSON.stringify(profile, null, 2));
}
if (profilePath) {
  writeProfile(); // Diagnostic arrays leave the stack before GC/snapshot.
  globalThis.gc?.();
  if (process.memoryUsage().heapUsed < 256 * 1024 * 1024) writeHeapSnapshot(profilePath + '.heapsnapshot');
}
const usage = process.resourceUsage();
console.log(JSON.stringify({ status: 'PASS', runnerVersion: 'T0127-BOUNDED-3', originalWorkloadSha256: 'cf01d1acccd550cb207879fc34792a8b5d1094cef2f5fa5035b4c4bfec3e7a1e', days, startDate: START, endDate: END, seed: SEED, runId: RUN_ID,
  stateHash, orders: completedCustomerOrders.size, invoices: createdInvoiceIds.length, receipts: receivedCustomerPaymentIds.length, runEvents: run.dayEvents.length,
  marketInquiries: run.modules.market.inquiries.length, monthlyFinanceChecks, annualSmokeExecuted: false, pendingFinance: true,
  wallMs: Number(process.hrtime.bigint()-started)/1e6, cpu: process.cpuUsage(cpuStart), nativeMaxRssBytes: usage.maxRSS*1024, afterGc, dailyMemory }));
