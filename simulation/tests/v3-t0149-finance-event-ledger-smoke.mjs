import assert from 'node:assert/strict';
import { createV3FinanceState, recordV3ScenarioInvoiceFromCustomerEvidence, processV3ScenarioCustomerReceiptsDue, recordV3SupplierInvoiceFromRunEvidence, recordV3SupplierPayment, reconcileV3Finance } from '../finance/v3-finance-runtime.js';
import { createV3MarketState, createV3MarketOfferId, V3_COMMERCIAL_TERMS_VERSION, V3_METAL_GOODS_CONTRACT_CLASSIFICATION, V3_D0157_F3_CONDITION } from '../economy/v3-market-simulation.js';
import { createV3ProductState } from '../operations/v3-product-lifecycle.js';
import { createV3Run, advanceV3RunDay, openV3RunDay, closeV3RunDay, planV3RunEquipmentInstruction, completeV3RunEquipmentInstruction, planV3RunWorkOrder, completeV3RunWorkOrderOperation, deliverV3RunCustomerWorkOrder, recordV3RunCustomerAcceptanceDecision, placeV3RunInternationalMaterialOrder, receiveV3RunInternationalMaterialShipment, validateV3RunState } from '../game/v3-run-orchestrator.js';

const runId = 'T0149-FINANCE-EVENT-LEDGER-1';
const parameters = { weekdayWeights: { mon: .2, tue: .2, wed: .2, thu: .2, fri: .2 }, invitationWeights: { capacity: .25, reputation: .35, segmentFit: .4 }, minimumInvitationScore: .2, maximumInvitations: 4, offerWindowCalendarDays: { min: 3, max: 5 }, customerDecisionDelayCalendarDays: { min: 2, max: 2 }, minimumMonthlyCompetitorSample: 3 };
const segments = [{ segmentId: 'small', decisionWeights: { price: .6, reputation: .2, segmentFit: .2 } }];
const firms = [
 { firmId: 'player', role: 'player', reputation: .65, capacityUnits: 12, capabilities: ['turning'], segmentFit: { small: .75 } },
 { firmId: 'competitor-a', role: 'competitor', reputation: .7, capacityUnits: 15, capabilities: ['turning'], segmentFit: { small: .8 }, offerPriceCentsBySizeClass: { small: 1000000 } },
 { firmId: 'competitor-b', role: 'competitor', reputation: .55, capacityUnits: 8, capabilities: ['turning'], segmentFit: { small: .6 }, offerPriceCentsBySizeClass: { small: 1200000 } },
 { firmId: 'competitor-c', role: 'competitor', reputation: .6, capacityUnits: 9, capabilities: ['turning'], segmentFit: { small: .7 }, offerPriceCentsBySizeClass: { small: 1150000 } },
];
const marketState = createV3MarketState({ runId, scenarioId: 'T0149-short-finance-fixture', seed: 't0149-fixed-seed', parameterSetId: 't0149-market-v1', startDate: '2027-01-04', parameters, segments, firms });
const productState = createV3ProductState({ runId, currentDate: '2027-01-04', people: [{ id: 'worker-1', hoursPerDay: 8, skills: ['turning'] }], equipment: [{ id: 'machine-1', hoursPerDay: 8, capabilities: ['turning'] }], materials: [{ id: 'steel', quantity: 10 }], finishedGoodsCapacity: 2, finishedGoodsUsed: 0, commitments: [] });
let run = createV3Run({ runId, scenarioId: 'T0149-short-finance-fixture', seed: 't0149-fixed-seed', startDate: '2027-01-04', endDate: '2027-02-28', marketState, productState });
const templates = Array.from({ length: 5 }, (_, i) => ({ templateId: `inquiry-${i+1}`, customerId: `customer-${i+1}`, segmentId: 'small', sizeClass: 'small', requiredCapabilities: ['turning'], requiredCapacity: 2, referencePriceCents: 110000, macroPeriod: '2027-01' }));
const submissionEventId = 'offer-submission-t0149';
const offerId = createV3MarketOfferId(run.modules.market, submissionEventId);
const calc = { modelVersion: 'V3-FINANCIAL-CALCULATION-1', offerId, submittedAt: '2027-01-04', netPriceCents: 90000, costVersion: 't0149-cost-fixture-v1', babVersion: 't0149-bab-fixture-v1', calculation: { netPriceCents: 90000, dbICents: 3000 } };
const terms = { version: V3_COMMERCIAL_TERMS_VERSION, scope: 'Drehteil nach Kundenvorgabe', quantity: 2, unit: 'pieces', qualityTarget: 'standard', acceptanceCriteria: 'Maße gemäß Zeichnung', deliveryDate: '2027-01-12', contractClassification: structuredClone(V3_METAL_GOODS_CONTRACT_CLASSIFICATION), acceptanceScenario: structuredClone(V3_D0157_F3_CONDITION) };
run = advanceV3RunDay(run, { date: '2027-01-04', marketWeekTemplates: templates, offers: [{ eventId: submissionEventId, templateId: 'inquiry-1', firmId: 'player', submittedAt: '2027-01-04', calculationSnapshot: calc, commercialTerms: terms }] }).state;
for (const date of ['2027-01-05', '2027-01-06']) run = advanceV3RunDay(run, { date }).state;
let active = openV3RunDay(run, { date: '2027-01-07' }).state;
const order = active.customerWorkOrders[0]; assert.ok(order, 'fixture produces accepted work order');
const instructionId = `T0149-instruction:${runId}`;
let instruction = planV3RunEquipmentInstruction(active, { instructionId, personId: 'worker-1', equipmentId: 'machine-1', plannedDate: '2027-01-07', sourceRef: `instruction:${instructionId}` }); assert.equal(instruction.ok, true);
instruction = completeV3RunEquipmentInstruction(instruction.state, { instructionId }); assert.equal(instruction.ok, true); active = instruction.state;
const contract = { contractRef: `contract:${runId}`, inquiryId: order.inquiryId, offerId: order.offerId, decisionId: order.decisionId, contractType: V3_METAL_GOODS_CONTRACT_CLASSIFICATION.contractType, commercialTermsSnapshot: structuredClone(order.contractTermsSnapshot), customerPartyId: order.customerPartyId, buyerPartyId: 'buyer-1', acceptancePartyId: order.customerPartyId, performanceCriterionRef: 'performance:1', acceptanceCriterionRef: 'acceptance:1', orderQuantity: 2, orderUnit: 'pieces' };
active = planV3RunWorkOrder(active, { workOrderId: order.workOrderId, contractSnapshot: contract, operations: [
 { operationId: 'cut', date: '2027-01-07', personId: 'worker-1', equipmentId: 'machine-1', hours: 3, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: [], materials: { steel: 1 } },
 { operationId: 'finish', date: '2027-01-07', personId: 'worker-1', equipmentId: 'machine-1', hours: 2, requiredSkills: ['turning'], requiredEquipmentCapabilities: ['turning'], predecessors: ['cut'], materials: { steel: 1 } },
] }).state;
active = completeV3RunWorkOrderOperation(active, { workOrderId: order.workOrderId, operationId: 'cut' }).state;
active = completeV3RunWorkOrderOperation(active, { workOrderId: order.workOrderId, operationId: 'finish' }).state;
active = closeV3RunDay(active, { date: '2027-01-07' }).state;
active = openV3RunDay(active, { date: '2027-01-08' }).state;
const delivery = { deliveryId: `delivery:${runId}`, sourceRef: `delivery-source:${runId}`, workOrderId: order.workOrderId, deliveryDate: '2027-01-08', recipientPartyId: order.customerPartyId, deliveryCriterionRef: 'performance:1', acceptanceCriterionRef: 'acceptance:1', quantity: 2, unit: 'pieces' };
active = deliverV3RunCustomerWorkOrder(active, delivery).state;
active = recordV3RunCustomerAcceptanceDecision(active, { decisionId: `decision:${runId}`, sourceRef: `decision-source:${runId}`, workOrderId: order.workOrderId, deliveryId: delivery.deliveryId, decisionDate: '2027-01-08', decision: 'accept', actorRole: 'customer', actorPartyId: order.customerPartyId, customerRef: order.customerPartyId, authorizedForRef: null, partyAuthorityRef: null, acceptanceCriterionRef: 'acceptance:1' }).state;
assert.equal(validateV3RunState(structuredClone(active)), true);

let finance = createV3FinanceState({ runId, opening: { date: '2027-01-01', sourceRef: 'D-0180:opening-profile-v3-2027', bankCents: 1000000, equityCents: 1000000, receivablesCents: 0, receivableSourceRefs: [] } });
const rows = []; let recognizedRevenueCents = 0;
let balances = { bankCents: 1000000, receivablesCents: 0, supplierAccountsPayableCents: 0, simTaxPayableCents: 0 };
const opening = { sourceRef: finance.opening.sourceRef, effectiveDate: finance.opening.date, period: finance.opening.date.slice(0,7), currency: 'EUR', balances: structuredClone(balances) };
const pushRow = (e,b,a,x={}) => rows.push({ eventType:e.eventType, financeType:e.financeType, currency:e.currency??'EUR', eventId:e.eventId, sourceRef:e.sourceRef, effectiveDate:e.effectiveDate??e.paymentDate, period:(e.effectiveDate??e.paymentDate).slice(0,7), amountCents:e.amountCents, balancesBefore:b, balancesAfter:a, ...x });
const beforeCustomer = finance; finance = recordV3ScenarioInvoiceFromCustomerEvidence(finance, { runState: active, workOrderId: order.workOrderId });
const customerEvents = finance.events.filter(e => !beforeCustomer.events.some(p => p.eventId===e.eventId)); assert.equal(customerEvents.length,2);
for (const e of customerEvents) { const before=structuredClone(balances); const revenueBefore=recognizedRevenueCents;
 if(e.financeType==='recognized-performance'){ recognizedRevenueCents+=e.amountCents; balances.receivablesCents+=e.amountCents; }
 else if(e.financeType==='scenario-invoice-issued'){ balances.receivablesCents+=e.receivableEffectCents; balances.simTaxPayableCents+=e.simTaxPayableEffectCents; assert.equal(e.cashEffectCents,0); assert.equal(recognizedRevenueCents,revenueBefore,'invoice does not recognize revenue twice'); }
 else assert.fail(`unexpected event ${e.financeType}`);
 pushRow(e,before,structuredClone(balances),{recognizedRevenueBeforeCents:revenueBefore,recognizedRevenueAfterCents:recognizedRevenueCents}); }
const supplierDate=active.activeDay.date;
let supplierRun=placeV3RunInternationalMaterialOrder(active,{orderId:'T0149-STEEL-ORDER-1',shipmentId:'T0149-STEEL-SHIPMENT-1',materialId:'steel',quantity:2,supplierId:'local',sourceRef:'synthetic:D-0173:T0149-steel-order',fixtureId:'synthetic:D-0173:supplier-profile-v1',baselineEtaDate:supplierDate,etaDate:supplierDate,lagDays:0}).state;
supplierRun=receiveV3RunInternationalMaterialShipment(supplierRun,'T0149-STEEL-SHIPMENT-1').state;
const sourceInvoice=supplierRun.modules.product.supplierInvoiceEvidence.find(x=>x.orderId==='T0149-STEEL-ORDER-1'); assert.ok(sourceInvoice);
const beforeAP=finance; finance=recordV3SupplierInvoiceFromRunEvidence(finance,{runState:supplierRun,invoiceId:sourceInvoice.invoiceId});
const apEvent=finance.events.find(e=>e.financeType==='supplier-invoice-ap'&&!beforeAP.events.some(p=>p.eventId===e.eventId)); assert.ok(apEvent);
{const before=structuredClone(balances);balances.supplierAccountsPayableCents+=apEvent.accountsPayableEffectCents;assert.equal(apEvent.cashEffectCents,0);pushRow(apEvent,before,structuredClone(balances),{amountBasis:sourceInvoice.amountBasis,taxStatus:sourceInvoice.taxStatus});}
const beforeReceipt=finance;finance=processV3ScenarioCustomerReceiptsDue(finance,finance.invoices[0].dueDate);
const receipt=finance.events.find(e=>e.financeType==='customer-payment'&&!beforeReceipt.events.some(p=>p.eventId===e.eventId));assert.ok(receipt);
{const before=structuredClone(balances);balances.bankCents+=receipt.cashEffectCents;balances.receivablesCents+=receipt.receivableEffectCents;pushRow(receipt,before,structuredClone(balances));}
const due=sourceInvoice.dueDate;const paymentId=`D-0174:SUPPLIER-PAYMENT:${encodeURIComponent(runId)}:${encodeURIComponent(sourceInvoice.invoiceId)}:${due}`;const beforePayment=finance;
finance=recordV3SupplierPayment(finance,{eventId:`D-0174:SUPPLIER-PAYMENT-EVENT:${encodeURIComponent(runId)}:${encodeURIComponent(sourceInvoice.invoiceId)}:${due}`,eventType:'supplierPaymentExecuted',runId,sourceRef:paymentId,paymentId,invoiceId:sourceInvoice.invoiceId,supplierId:sourceInvoice.supplierId,paymentDate:due,effectiveDate:due,amountCents:sourceInvoice.amountCents,currency:'EUR',bankAccountRef:'company-bank',bankTransactionRef:paymentId,execution:{status:'executed',actorRole:'player',actorRef:'player'},authorization:{owner:'A03',status:'authorized',decisionRef:'D-0174',sourceRef:'A03-D-0174-SUPPLIER-PAYMENT'}});
const payment=finance.events.find(e=>e.financeType==='supplier-payment-executed'&&!beforePayment.events.some(p=>p.eventId===e.eventId));assert.ok(payment);
{const before=structuredClone(balances);balances.bankCents+=payment.cashEffectCents;balances.supplierAccountsPayableCents+=payment.accountsPayableEffectCents;pushRow(payment,before,structuredClone(balances));}
const asOf=[finance.invoices[0].dueDate,due].sort().at(-1);const rec=reconcileV3Finance(finance,asOf);
for(const k of ['bankCents','receivablesCents','supplierAccountsPayableCents','simTaxPayableCents'])assert.equal(rec.stocks[k],balances[k],`runtime ${k} reconciles to event roll-forward`);
assert.equal(rec.flows.recognizedRevenueCents,recognizedRevenueCents);
assert.equal(rec.flows.customerReceiptsCents,receipt.amountCents);
assert.equal(rec.flows.supplierInvoicesCents,sourceInvoice.amountCents);
assert.equal(rec.flows.supplierPaymentsCents,sourceInvoice.amountCents);
const january = rec.monthlyFlows['2027-01'];
assert.ok(january, 'January contains the source-bound event period');
assert.equal(january.recognizedRevenueCents, recognizedRevenueCents);
assert.equal(january.customerReceiptsCents, receipt.amountCents);
assert.equal(january.supplierInvoicesCents, sourceInvoice.amountCents);
assert.equal(january.supplierPaymentsCents, sourceInvoice.amountCents);
assert.equal(january.simTaxAccruedCents, finance.invoices[0].simTaxCents);
for (const key of ['bankCents','receivablesCents','supplierAccountsPayableCents','dispoPrincipalCents']) assert.equal(january.closingStocks[key], rec.stocks[key]);
assert.equal(rec.flows.dispoDrawsCents,0,'this fixture emitted no draw; not a general zero claim');assert.equal(rec.flows.dispoRepaymentsCents,0,'this fixture emitted no repayment; not a general zero claim');assert.equal(rec.stocks.dispoPrincipalCents,0);assert.equal(rows.length,5);
console.log(JSON.stringify({status:'PASS',scope:'T-0149 short synthetic fixture; existing V3 runtime; no GL claim',runId,opening,rows,reconciliation:{asOf,flows:rec.flows,stocks:rec.stocks,monthly:january},pending:['Dispo not triggered in this fixture','Payroll/payroll cash','statutory tax remittance','operational BAB/COGS','full GL/year close']},null,2));
