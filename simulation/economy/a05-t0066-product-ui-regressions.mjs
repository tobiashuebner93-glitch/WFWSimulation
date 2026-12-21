import assert from 'node:assert/strict';
import { renderOwnProducts, renderPersonnelPanel, renderV3ProductTeamProposalPreview, calculateV3ProductSaleOfferPreview, parseV3ProductJsonInput, buildV3ProductCostLines, readV3ProductCostLines, calculateV3ProductPlanLineCents } from './run.js';
import { createV3ProductState, createV3Product, defineV3ProductSteps, estimateV3Product, estimateV3ProductWithBab, planV3ProductStep, completeV3ProductStep, recordV3ProductLotCost, getV3ProductCostSourceRefs, validateV3ProductWorkdayAssignments, cancelV3ProductStep, submitV3ProductSaleOffer, decideV3ProductSaleOffer, dispatchV3ProductSale } from '../operations/v3-product-lifecycle.js';
import { createDocumentedMarketFixture, advanceMarketDate } from './market.js';
import { getV3MarketPlayerView, createV3MarketState } from './v3-market-simulation.js';
import { createV3Run, validateV3RunState } from '../game/v3-run-orchestrator.js';
import { planV3EquipmentInstruction, recordV3EquipmentInstruction, advanceV3ProductDate } from '../operations/v3-product-lifecycle.js';

const syntheticCostLines = lines => lines.map(line => ({ ...line, unit: 'EUR', sourceRef: `synthetic:a05-product-ui:${line.id}`, roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: line.amountCents }));

let product = createV3ProductState({
  runId: 'ui-product-run', currentDate: '2027-01-01',
  people: [{ id: 'P1', hoursPerDay: 8, skills: ['turning', 'manual_fabrication'] }],
  equipment: [{ id: 'M1', hoursPerDay: 8, capabilities: ['turning', 'bench-tools'] }],
  materials: [{ id: 'steel', quantity: 10 }], finishedGoodsCapacity: 10, finishedGoodsUsed: 0, commitments: [],
});
const initialInstructionId = 'ui-product-instruction-P1-M1';
product = planV3EquipmentInstruction(product, { instructionId: initialInstructionId, personId: 'P1', equipmentId: 'M1', plannedDate: '2027-01-01', sourceRef: `instruction:${initialInstructionId}` });
product = recordV3EquipmentInstruction(product, { instructionId: initialInstructionId });
product = advanceV3ProductDate(product, '2027-01-04');
product = createV3Product(product, { productId: 'PROD-PLUS', name: 'Positives Produkt', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [] });
product = createV3Product(product, { productId: 'PROD-MINUS', name: 'Unwirtschaftliches Produkt', targetSegment: 'medium', marketCapabilities: ['turning'], unitStorage: 1, recipe: [] });
for (const productId of ['PROD-PLUS', 'PROD-MINUS']) {
  product = defineV3ProductSteps(product, productId, [{ stepId: 'make', kind: 'production', hours: 2, requiredSkills: ['turning'], requiredEquipment: ['turning'], predecessors: [] }]);
}
const planOptions = productId => ({ directCosts: syntheticCostLines([{ id: 'steel', amountCents: productId === 'PROD-PLUS' ? 5000 : 11000, variable: true }]), costVersion: 'COST-1' });
product = estimateV3Product(product, 'PROD-PLUS', { ...planOptions('PROD-PLUS'), netPriceCents: 10000 });
product = estimateV3Product(product, 'PROD-MINUS', { ...planOptions('PROD-MINUS'), netPriceCents: 10000 });

const market = createDocumentedMarketFixture().state;
const planned = renderOwnProducts(product, market, false);
assert.match(planned, /Positives Produkt/);
assert.match(planned, /Unwirtschaftliches Produkt/);
assert.match(planned, /DB I 50,00 €/);
assert.match(planned, /DB I −10,00 €/);
assert.match(planned, /Nettoerlös .*variable direkte Kosten .* = DB I/);
assert.match(planned, /keine Buchung oder automatische Kundenannahme/i);
assert.match(planned, /button class="primary wide" type="submit" disabled/);

const available = renderOwnProducts(product, market, true);
assert.match(available, /product-create-form/);
assert.match(available, /product-cost-form/);
assert.match(available, /product-step-plan-form/);
assert.doesNotMatch(available, /BAB-Quellkostenpools|Produkt-Treiber je Kostenstelle/);
assert.doesNotMatch(available, /BAB-Anteil in Cent/);
assert.match(available, /DB-I-Plan kalkulieren \(Vollkosten\/BAB später\)/);
assert.match(available, /Nettoerlös .*variable direkte Kosten .* = DB I/);
assert.match(available, /Nettoerlös − alle direkten Kosten/);
assert.match(available, /data-team-proposal/);
assert.match(available, /name="confirmTeamProposal" required/);
assert.match(available, /Ich habe den Teamvorschlag geprüft/);
assert.match(available, /Du kannst die Zielvorgaben vor der Beauftragung ändern/);
assert.match(available, /Planzeit:[\s\S]*?2 h Konzeptblock/);
assert.match(available, /tatsächliche Dauer kann abweichen/);
assert.match(available, /Vereinfachtes Spiel-Prognoseband/);
assert.doesNotMatch(available, /<button[^>]*disabled/);
let incompleteProduct = planV3ProductStep(product, { productId: 'PROD-MINUS', stepId: 'make', date: '2027-01-04', personId: 'P1', equipmentId: 'M1', outputQuantity: 0, materialQuantities: {} });
const incompleteUi = renderOwnProducts(incompleteProduct, market, true);
assert.match(incompleteUi, /Noch keine Dauer erfasst: Schritt nicht abgeschlossen/);
assert.match(incompleteUi, new RegExp(`geplante Zeit ${product.assignments[0]?.hours ?? incompleteProduct.assignments[0].hours} h`));
assert.doesNotMatch(incompleteUi, /Modellierte Simulationsdauer|simulated_actual|\d+ min/, 'an incomplete step displays no simulated actual duration');
incompleteProduct = cancelV3ProductStep(incompleteProduct, incompleteProduct.assignments[0].assignmentId);
const cancelledUi = renderOwnProducts(incompleteProduct, market, true);
assert.match(cancelledUi, /Keine Dauer erfasst: Schritt abgebrochen/);
assert.doesNotMatch(cancelledUi, /Modellierte Simulationsdauer|simulated_actual|\d+ min/, 'a cancelled step displays no simulated actual duration');
let saleReady = structuredClone(product);
saleReady = planV3ProductStep(saleReady, { productId: 'PROD-PLUS', stepId: 'make', date: '2027-01-04', personId: 'P1', equipmentId: 'M1', outputQuantity: 5, materialQuantities: { steel: 5 } });
saleReady = completeV3ProductStep(saleReady, saleReady.assignments[0].assignmentId);
const completedUi = renderOwnProducts(saleReady, market, true);
assert.match(completedUi, /Modellierte Simulationsdauer/);
assert.doesNotMatch(completedUi, /product-actual-cost-form/, 'V3 does not expose a premature full COGS valuation form before the later BAB basis exists');
assert.match(completedUi, /Fertigwarenwert und vollständiges COGS bleiben in V3 ausstehend/);
assert.ok(completedUi.includes(`${saleReady.assignments[0].timeEvidence.minutes} min`));
assert.match(completedUi, /Quelle \/ Zuweisung[\s\S]*?ui-product-run:assignment:1/);
assert.match(completedUi, /Datum \/ Periode[\s\S]*?2027-01-04 · 2027-01/);
assert.match(completedUi, /Kosten[\s\S]*?Ausstehend/);
assert.match(completedUi, /Modellierte Spieldauer; keine extern gemessene Echtzeit/);
assert.ok(completedUi.includes(`geplante Zeit ${saleReady.assignments[0].hours} h`));
assert.doesNotMatch(completedUi, /Ergebnis nach BAB|BAB-Quellkostenpools|Produkt-Treiber je Kostenstelle/);
const saleMarket = createDocumentedMarketFixture('competition', 'catalog_order'); let saleView = getV3MarketPlayerView(saleMarket.state);
for (let tries = 0; tries < 8 && !saleView.inquiries.some(row => row.status === 'open'); tries += 1) { advanceMarketDate(saleMarket); saleView = getV3MarketPlayerView(saleMarket.state); }
const matchingInquiry = saleView.inquiries.find(row => row.status === 'open' && row.segmentId === saleReady.products[0].targetSegment && row.requiredCapacity <= saleReady.products[0].outputQuantity && row.requiredCapabilities.every(skill => saleReady.products[0].marketCapabilities.includes(skill)));
assert.ok(matchingInquiry, 'market fixture provides an open product buyer opportunity');
assert.equal(matchingInquiry.orderType, 'catalog_order', 'player view exposes the customer order type needed for product offers');
const saleUi = renderOwnProducts(saleReady, saleMarket.state, true);
assert.match(saleUi, /product-sale-form/);
assert.match(saleUi, /buyerPartyId/);
assert.match(saleUi, /Netto-Angebotspreis in €/);
assert.match(saleUi, /Eine Annahme reserviert die Menge/);
assert.match(saleUi, /Planrechnung \(nicht Ist, Planpreis 100,00 €/);
assert.match(saleUi, /Vollkosten\/BAB ausstehend/);
assert.match(saleUi, /data-product-sale-estimate/);
const saleFormMarkup = saleUi.match(/<form class="form-grid product-sale-form">([\s\S]*?)<\/form>/)?.[1] ?? '';
for (const field of ['quantity', 'netPrice']) assert.match(saleFormMarkup, new RegExp(`name="${field}"[^>]*required`), `${field} must be browser-required before an offer is sent`);
assert.doesNotMatch(saleFormMarkup, /name="decisionDate"|Annehmen|Ablehnen/, 'D-0230 buyer decision is automatic and has no player-controlled date or outcome');
assert.match(saleFormMarkup, /automatisch nach 1–3 Kalendertagen anhand des Angebotspreises und der Marktpassung/);
const costFormMarkup = available.match(/<form class="form-grid product-cost-form">([\s\S]*?)<\/form>/)?.[1] ?? '';
for (const field of ['productId', 'netPrice', 'costLineCategory', 'costLineQuantity', 'costLineRateEuro', 'costLineVariable']) assert.match(costFormMarkup, new RegExp(`name="${field}"[^>]*required`), `${field} must be browser-required before a product plan can be calculated`);
assert.match(costFormMarkup, /name="costVersion" value="PLAN-PROD-PLUS-2027-01-04" required/, 'plan version is generated from product and plan date');
assert.doesNotMatch(costFormMarkup, /name="costLineId"|name="costLineSourceRef"|name="costVersion"[^>]*type="text"/, 'internal IDs, source references, and version are not user-entered');
assert.match(costFormMarkup, /Arbeitszeit/);
assert.match(costFormMarkup, /Material/);
assert.match(costFormMarkup, /Sonstiges/);
assert.match(costFormMarkup, /Eigener Planungssatz \(€\/Einheit\)/);
assert.match(costFormMarkup,/kein beobachteter Lohn- oder Marktpreis/,'own-product rate is visibly identified as a player scenario assumption'); assert.match(costFormMarkup,/Ändern sich mit der Angebotsmenge/,'variable direct costs are explained as output-linked'); assert.match(costFormMarkup,/Nettoerlös minus variable direkte Kosten/,'DB I formula is defined'); assert.match(costFormMarkup,/fixe Gemeinkosten und BAB sind noch nicht abgezogen/,'DB I is placed before fixed overhead/BAB'); assert.match(costFormMarkup,/Ein Vergleich mit Produktionskosten erfolgt hier nicht/,'development budget is kept separate without an unsupported cost comparison');
assert.match(costFormMarkup, /Menge × dein ausdrücklich eingegebener Planungssatz/);
assert.match(costFormMarkup, /Rezeptmengeneinheiten ohne automatische Umrechnung in kg/);
assert.match(costFormMarkup, /sie setzt keinen Satz voraus/);
assert.match(costFormMarkup, /Kaufmännische Rundung auf Cent \(halbe Cent werden aufgerundet\)/);
assert.match(costFormMarkup, /Menge, Einheit, Satz, Rundungsregel und Centbetrag werden als Planbeleg gespeichert und bleiben nach erneutem Öffnen bearbeitbar/);
assert.match(costFormMarkup, /50,00 € gespeichert/);
assert.match(costFormMarkup, /Vorschau des Gesamtbetrags/);
assert.doesNotMatch(costFormMarkup, /Gespeichertes Ergebnis/);
assert.match(costFormMarkup, /data-rounding-result/);
assert.match(costFormMarkup, /product-cost-line-add/);
assert.match(costFormMarkup, /product-cost-line-remove/);
assert.doesNotMatch(costFormMarkup, /directCostsJson|Direkte Kosten als JSON/);
assert.doesNotMatch(costFormMarkup, /babVersion|sourcePoolsJson|offerDriversJson|period/);
assert.deepEqual(buildV3ProductCostLines([{ id: 'material-1', amountEuro: '12,34', variable: 'true', sourceRef: 'synthetic:quote:material-1' }]), [{ id: 'material-1', amountCents: 1234, variable: true, unit: 'EUR', sourceRef: 'synthetic:quote:material-1', roundingPolicy: 'already_integer_cents_no_rounding', roundingResultCents: 1234 }]);
const formValues = { costLineCategory: 'material', costLineQuantity: '0,29', costLineRateEuro: '0,50', costLineVariable: 'false' };
const fakeCostForm = {
  querySelector: selector => ({ value: selector.includes('productId') ? 'PROD-PLUS' : '2027-01-04' }),
  querySelectorAll: () => [{ querySelector: selector => ({ value: formValues[selector.match(/name="([^"]+)/)?.[1]] }) }],
};
const adaptedCostLine = readV3ProductCostLines(fakeCostForm)[0];
assert.equal(adaptedCostLine.roundingResultCents, 15, 'form adapter stores quantity × explicit rate to cents');
assert.deepEqual(adaptedCostLine.planBasis, { quantityMilli: 290, unitLabel: 'Rezeptmengeneinheiten', rateCents: 50, amountCents: 15, roundingPolicy: 'half_up_to_cent', scenarioOnly: true, financialEffect: 'none' });
assert.deepEqual(calculateV3ProductPlanLineCents('1,5', '4,70'), { quantity: 1.5, quantityMilli: 1500, rateCents: 470, totalCents: 705, roundingPolicy: 'half_up_to_cent' });
assert.equal(calculateV3ProductPlanLineCents('0,29', '0,50').totalCents, 15, '0.29 × 0.50 = 0.145 EUR rounds half-up to 0.15 EUR without binary float');
assert.equal(calculateV3ProductPlanLineCents('0,28', '0,50').totalCents, 14, 'value below half-cent stays down');
assert.equal(calculateV3ProductPlanLineCents('0,30', '0,50').totalCents, 15, 'value above half-cent rounds up');
assert.equal(calculateV3ProductPlanLineCents('0,01', '0,50').totalCents, 1, 'exact half-cent rounds up');
assert.throws(() => calculateV3ProductPlanLineCents('0', '4,70'), /größer als 0/);
assert.throws(() => calculateV3ProductPlanLineCents('1,5', ''), /Betrag bitte/);
assert.equal(adaptedCostLine.id, 'plan-material-1', 'internal cost ID is generated from the selected plan category');
assert.equal(adaptedCostLine.sourceRef, 'synthetic:product-plan:PROD-PLUS:2027-01-04:position-1', 'internal plan reference is generated without asking the player for a code');
let persistenceProduct = createV3ProductState({ runId: 'ui-product-run', currentDate: '2027-01-04', people: [], equipment: [], materials: [], finishedGoodsCapacity: 10, finishedGoodsUsed: 0, commitments: [] });
persistenceProduct = createV3Product(persistenceProduct, { productId: 'PROD-ROUND', name: 'Rundungstest', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [] });
const persistedPlan = estimateV3Product(persistenceProduct, 'PROD-ROUND', { netPriceCents: 10000, directCosts: [adaptedCostLine], costVersion: 'PLAN-ROUND-1' });
const restoredPlan = JSON.parse(JSON.stringify(persistedPlan));
const marketForPlanRun = createV3MarketState({ runId: restoredPlan.runId, scenarioId: 'ui-product-scenario', seed: 'seed-a', parameterSetId: 'ui-product-market-v1', startDate: restoredPlan.currentDate, parameters: market.parameters, segments: market.segments, firms: market.firms });
const planRun = createV3Run({ runId: restoredPlan.runId, scenarioId: 'ui-product-scenario', seed: 'seed-a', startDate: restoredPlan.currentDate, marketState: marketForPlanRun, productState: restoredPlan });
const restoredRun = JSON.parse(JSON.stringify(planRun));
validateV3RunState(restoredRun);
const restoredPlanUi = renderOwnProducts(restoredRun.modules.product, restoredRun.modules.market, true);
assert.equal(restoredRun.modules.product.products.find(row => row.productId === 'PROD-ROUND').costEstimate.calculation.directCosts[0].amountCents, 15);
assert.deepEqual(restoredRun.modules.product.products.find(row => row.productId === 'PROD-ROUND').costEstimate.costLineEvidence[0].planBasis, adaptedCostLine.planBasis);
assert.match(restoredPlanUi, /name="costLineQuantity"[^>]*value="0,29"/);
assert.match(restoredPlanUi, /name="costLineRateEuro"[^>]*value="0,50"/);
assert.match(restoredPlanUi, /0,15 € gespeichert/);
assert.equal(calculateV3ProductPlanLineCents('0,29', '0,50').totalCents, restoredRun.modules.product.products.find(row => row.productId === 'PROD-ROUND').costEstimate.costLineEvidence[0].planBasis.amountCents, 'restored inputs reproduce the persisted cents exactly');
const tamperedPlan = structuredClone(restoredRun); tamperedPlan.modules.product.products.find(row => row.productId === 'PROD-ROUND').costEstimate.costLineEvidence[0].planBasis.rateCents = 49;
assert.throws(() => validateV3RunState(tamperedPlan), /plan basis does not reconcile/, 'restored plan basis cannot be changed independently of its saved cent amount');
assert.throws(() => buildV3ProductCostLines([]), /Mindestens eine belegte direkte Kostenposition ist erforderlich/,
  'removing the last row cannot submit a silent zero-cost estimate');
assert.throws(() => buildV3ProductCostLines([{ id: '', amountEuro: '', variable: 'true', sourceRef: '' }]), /Mindestens eine belegte direkte Kostenposition ist erforderlich/,
  'an untouched empty form row is rejected');
assert.throws(() => buildV3ProductCostLines([{ id: 'zero', amountEuro: '0,00', variable: 'false', sourceRef: 'synthetic:zero' }]), /Betrag muss größer als 0,00/,
  'an explicit zero amount is not treated as an ordinary sourced cost line');
assert.throws(() => buildV3ProductCostLines([{ id: 'material-1', amountEuro: '12,34', variable: 'true', sourceRef: '' }]), /Quellreferenz fehlt/);
assert.throws(() => buildV3ProductCostLines([{ id: 'a', amountEuro: '1,00', variable: 'true', sourceRef: 'same' }, { id: 'b', amountEuro: '2,00', variable: 'false', sourceRef: 'same' }]), /Quellreferenz same ist doppelt/);
assert.throws(() => buildV3ProductCostLines([{ id: 'material-1', amountEuro: '12,345', variable: 'true', sourceRef: 'source-1' }]), /Betrag bitte als nichtnegative Eurozahl mit höchstens zwei Nachkommastellen/);
const preview = calculateV3ProductSaleOfferPreview(saleReady, 'PROD-PLUS', '125,00');
assert.equal(preview.netPriceCents, 12500);
assert.equal(preview.calculation.dbICents, 7500, 'offer DB I preview must use the actual entered offer price');
assert.equal(preview.calculation.resultAfterBabCents, undefined, 'V3 offer preview does not infer a result after BAB');
assert.throws(() => calculateV3ProductSaleOfferPreview(saleReady, 'PROD-PLUS', ''), /Betrag bitte/);
assert.throws(() => calculateV3ProductSaleOfferPreview(saleReady, 'PROD-PLUS', '125,000'), /Betrag bitte/);
assert.throws(() => parseV3ProductJsonInput('', 'Direkte Kosten'), /darf nicht leer sein/);
assert.throws(() => parseV3ProductJsonInput('[{', 'Direkte Kosten'), /gültiges JSON/);
assert.deepEqual(parseV3ProductJsonInput('[1]', 'Direkte Kosten'), [1]);
const offerInput = { saleId: 'ui-sale-snapshot', productId: 'PROD-PLUS', sellerPartyId: 'player-firm', buyerPartyId: matchingInquiry.customerId, inquiryId: matchingInquiry.inquiryId, quantity: 1, offerDate: '2027-01-04', decisionDate: '2027-01-05', automaticDecision: { buyerPartyId: matchingInquiry.customerId, decisionDate: '2027-01-05', accepted: true, decisionRef: 'ui-auto|ui-sale-snapshot' }, netPriceCents: preview.netPriceCents, offerSnapshotId: 'ui-plan-snapshot' };
const savedOffer = submitV3ProductSaleOffer(saleReady, offerInput);
assert.equal(savedOffer.productSales[0].offerSnapshot.calculation.dbICents, 7500);
const revisedPlan = estimateV3Product(savedOffer, 'PROD-PLUS', { netPriceCents: 20000, directCosts: syntheticCostLines([{ id: 'steel', amountCents: 5000, variable: true }]), costVersion: 'COST-2' });
const replayedOffer = submitV3ProductSaleOffer(revisedPlan, offerInput);
assert.equal(replayedOffer.productSales[0].offerSnapshot.offerPriceCents, 12500, 'exact offer replay keeps its submitted price snapshot after a plan revision');
assert.equal(replayedOffer.productSales[0].offerSnapshot.calculation.dbICents, 7500, 'exact offer replay keeps its submitted-price calculation');
const refreshedOfferUi = renderOwnProducts(JSON.parse(JSON.stringify(replayedOffer)), saleMarket.state, true);
assert.match(refreshedOfferUi, /Planrechnung \(ungebucht\): Nettoerlös 200,00 € − variable direkte Kosten 50,00 € = DB I 150,00 €/);
assert.match(refreshedOfferUi, /Angebotsrechnung \(Snapshot, Plan – nicht Ist\): Preis 125,00 € · Planpreis damals 100,00 €; DB I 75,00 €; Ergebnis nach direkten Kosten 75,00 €; Vollkosten\/BAB ausstehend/);
let acceptedProduct = structuredClone(replayedOffer);
acceptedProduct.currentDate = '2027-01-05';
acceptedProduct = decideV3ProductSaleOffer(acceptedProduct, { saleId: 'ui-sale-snapshot', simulationDate: '2027-01-05' });
const acceptedUi = renderOwnProducts(acceptedProduct, saleMarket.state, true);
assert.match(acceptedUi, /Angenommen · reserviert · noch nicht versandt/);
assert.match(acceptedUi, /Fertigwaren verfügbar: 4 Stück · reserviert: 1 · physisch vorhanden: 5/);
assert.match(acceptedUi, /class="secondary product-sale-dispatch"[^>]*>Versand erfassen/);
assert.doesNotMatch(acceptedUi, /bucht bei Annahme/);
let dispatchedProduct = dispatchV3ProductSale(acceptedProduct, { saleId: 'ui-sale-snapshot', dispatchId: 'ui-dispatch-1', date: '2027-01-05', sourceRef: 'ui-dispatch-source-1' });
const dispatchedUi = renderOwnProducts(dispatchedProduct, saleMarket.state, true);
assert.match(dispatchedUi, /Angenommen · versandt am 2027-01-05/);
assert.doesNotMatch(dispatchedUi, /product-sale-dispatch/);
assert.match(dispatchedUi, /Fertigwaren verfügbar: 4 Stück · reserviert: 0 · physisch vorhanden: 4/);
assert.equal(dispatchedProduct.productSales[0].cogsStatus, 'pending_deferred_bab', 'dispatch keeps full COGS deferred');
assert.equal(dispatchedProduct.productSales[0].cogsCents, undefined, 'dispatch does not infer COGS from a test fixture');
const soldOut = structuredClone(saleReady); soldOut.products[0].outputQuantity = 0; soldOut.finishedGoodsUsed = 0;
const soldOutUi = renderOwnProducts(soldOut, saleMarket.state, true);
assert.match(soldOutUi, /Fertigwaren verfügbar: 0 Stück/);
assert.match(soldOutUi, /Keine passende offene Anfrage/);
assert.doesNotMatch(soldOutUi, /product-sale-form/);
const briefState = createV3Product(product, { productId: 'PROD-BRIEF', name: 'Managementkonzept', targetSegment: 'small', marketCapabilities: ['turning'], unitStorage: 1, recipe: [{ materialId: 'steel', quantityPerUnit: 0.5 }], managementBrief: { assignedPersonId: 'P1', customerBenefit: 'Verringert Montagezeit beim Kunden', targetPriceCents: 12500, qualityTarget: 'premium', targetSegment: 'small' } });
assert.equal(briefState.products.at(-1).managementBrief.targetPriceCents, 12500);
assert.deepEqual(briefState.events.at(-1).managementBrief, briefState.products.at(-1).managementBrief, 'management goals are source-event bound');
assert.equal(validateV3ProductWorkdayAssignments(briefState), true);
const briefUi = renderOwnProducts(briefState, market, true);
for (const field of ['assignedPersonId', 'customerBenefit', 'targetPrice', 'qualityTarget']) assert.match(briefUi, new RegExp(`name=\"${field}\"`), `${field} is a management-level input`);
assert.match(briefUi, /Management-Briefing/);
assert.match(briefUi, /Verringert Montagezeit beim Kunden/);
assert.match(briefUi, /Zielpreis netto: 125,00 €/);
assert.match(briefUi, /Teamkonzept weist unten die Arbeitsschritte, Planstunden sowie Personal- und Maschinenanforderungen aus/);
assert.match(briefUi, /Herstellkosten und Qualitätsprognose bleiben mangels abgestimmter Zeit-, Prozess- und Kostensätze offen/);
const tamperedBrief = structuredClone(briefState);
tamperedBrief.products.at(-1).managementBrief.targetPriceCents = 1;
assert.throws(() => validateV3ProductWorkdayAssignments(tamperedBrief), /management brief does not match its source event/);
console.log('A05 T-0066 product UI regressions: PASS (offer snapshot, reserved stock, explicit product dispatch, plan/actual labels)');

const personnelUi = renderPersonnelPanel({ currentDate: '2027-01-10', people: [{ id: 'P1', displayName: 'Teammitglied', hoursPerDay: 8, skillLevels: {} }], personnelAbsences: [
  { absenceId: 'ABS-1', personId: 'P1', date: '2027-01-04', absenceType: 'vacation', status: 'completed' },
  { absenceId: 'ABS-2', personId: 'P1', date: '2027-01-11', absenceType: 'illness', status: 'planned' },
  { absenceId: 'ABS-3', personId: 'P1', date: '2027-01-12', absenceType: 'other', status: 'cancelled' },
] }, false);
assert.match(personnelUi, /Urlaub · vergangener Planungstag/);
assert.match(personnelUi, /Krankheit · geplant/);
assert.match(personnelUi, /Sonstige Abwesenheit · abgesagt/);
assert.doesNotMatch(personnelUi, /Urlaub · abgeschlossen|Krankheit · abgeschlossen/);
assert.match(personnelUi, /berechnen weder Urlaubsverbrauch noch Urlaubsanspruch, Krankheitsnachweis oder Meldepflicht, Entgeltfortzahlung oder Lohnlauf/);
assert.match(available, /Personal- und Maschinenstunden je Stück als serielle Bearbeitung addiert/);
assert.match(available, /gleichzeitig laufende Maschinenzeit wird nicht abgebildet/);

const teamProposal = renderV3ProductTeamProposalPreview({ archetypeId: 'bench-bracket', targetQuantity: 25, materialId: 'steel', qualityTarget: 'premium', assignedPersonId: 'P1', productState: product });
assert.match(teamProposal, /15,00 Stahl \(Rezeptmengeneinheiten\)/, 'proposal multiplies the existing recipe by target quantity and labels its synthetic unit');
assert.match(teamProposal, /2 h Konzeptblock \+ 3 h Produktionsblock = 5 h/);
assert.match(teamProposal, /synthetische Planannahme, keine kalibrierte Dauerprognose/);
assert.match(teamProposal, /Manuelle Metallbearbeitung Stufe 2/);
assert.match(teamProposal, /Hohe Qualitätsanforderung/);
assert.match(teamProposal, /keine gemessene Fehlerquote oder Qualitätsgarantie/);
