import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildWeeklyTemplates, renderV3ProductTeamProposalPreview, validateV3CatalogSaleInquiry } from '../economy/run.js';

const source = await readFile(new URL('../economy/run.js', import.meta.url), 'utf8');
assert.match(source, /name="targetQuantity"/);
assert.match(source, /name="developmentBudget"/);
assert.match(source, /name="targetCustomer"/);
assert.match(source, /supplierMaterialChoices/);
assert.doesNotMatch(source, /name="(?:recipe|steps|productionSteps|materialQuantities)Json"/i, 'player UI does not require JSON recipe/step entry');
assert.match(source, /Teamkonzept entwickeln/);
assert.match(source, /Produktionsserie umsetzen/);
assert.match(source, /marketPriceCorridor/);
assert.doesNotMatch(source, /name="decisionDate"/, 'buyer decision date is system-managed, not a player input');
assert.doesNotMatch(source, /decisionDate:\s*v\./, 'catalog offer does not submit a player-selected decision date');
assert.match(source, /Der Käufer entscheidet automatisch am gespeicherten Entscheidungstag/);
assert.match(source, /name="costLineCategory"/);
assert.match(source, /Nettoerlös .*variable direkte Kosten .*DB I/);
assert.match(source, /Menge, Einheit, Satz, Rundungsregel und Centbetrag bleiben als Planbeleg gespeichert und editierbar/);
assert.match(source, /name="confirmTeamProposal" required/);
assert.match(source, /updateProductTeamProposal/);
assert.match(source, /confirmation\.checked = false/);
assert.match(source, /const conceptHours = 2/);
assert.match(source, /Math\.ceil\(quantity \/ 10\)/);
assert.match(source, /Vereinfachtes Spiel-Prognoseband/);
assert.match(source, /Rezeptmengeneinheiten/);
assert.doesNotMatch(source, /name="(?:costLineId|costLineSourceRef)"/, 'player does not enter technical cost IDs or source references');
assert.match(source, /const variable = typeof line\.variable === 'boolean' \? String\(line\.variable\) : ''/);
assert.match(source, /Bitte einordnen/);
assert.match(source, /getV3CompetencyLabel\(method\.requiredSkill\)/);
assert.match(source, /map\(value => escapeHtml\(marketCapabilityName\(value\)\)\)/);
const templates = buildWeeklyTemplates('2027-01-04', 'guided-product-test', { runId:'test', scenarioId:'test', macroSnapshotPeriod:'2027-01', activitySourceType:'synthetic_fixture', activitySourceRef:'fixture', exposure:0, segments:[], effectiveMacroEvents:[], priorWeeks:[] });
assert.ok(templates.every(row => ['catalog_order','custom_request'].includes(row.orderType)));
assert.ok(templates.some(row => row.orderType === 'catalog_order'));
assert.ok(templates.some(row => row.orderType === 'custom_request'));
console.log('T-0131 guided input, no-JSON UI and customer order types: PASS');

const productState = { people: [{ id: 'P1', displayName: 'Mitarbeiterin', skills: ['manual_fabrication'], skillLevels: { manual_fabrication: 2 } }], equipment: [{ id: 'bench', name: 'Werkbank', capabilities: ['bench-tools'] }] };
const proposal = renderV3ProductTeamProposalPreview({ archetypeId: 'bench-bracket', targetQuantity: 25, materialId: 'aluminium', qualityTarget: 'premium', assignedPersonId: 'P1', productState });
assert.match(proposal, /Rezeptur offen: Das Team muss den Bedarf für Aluminium erst entwickeln; die vorhandene Menge gilt nur für Stahl\./, 'alternative material is shown without inventing an unverified recipe conversion');
assert.doesNotMatch(proposal, /15,00 Aluminium/, 'alternative material must not inherit the steel quantity');
assert.match(source, /proposeV3SyntheticAlternativeRecipe[\s\S]*confirmV3SyntheticAlternativeRecipe/, 'an alternative material requires a versioned proposal and explicit player confirmation');
assert.match(source, /recipe:isSyntheticAlternative\?\[\]:/, 'an uncalibrated alternative does not enter the physical recipe');
assert.match(source, /data-unsupported-label/, 'alternative materials are explained in the selector');
assert.match(source, /data-synthetic-recipe-proposal[\s\S]*value="1\.00"/, 'alternative material UI proposes an editable 1.00 abstract recipe anchor');
assert.match(source, /option.disabled = false/, 'alternative materials are selectable');
assert.match(source, /event\.target\.name === 'archetypeId'[\s\S]*supportedMaterials = new Set/, 'selectable materials update for the chosen product concept');
assert.match(proposal, /2 h Konzeptblock \+ 3 h Produktionsblock = 5 h/);
assert.match(proposal, /verlässliche Unsicherheitsspanne ist nicht belegt/);
assert.match(proposal, /Mitarbeiterin erfüllt laut Spielprofil die ausgewiesenen Kompetenzstufen/);
assert.match(proposal, /Manuelle Metallbearbeitung Stufe 2/);
assert.match(proposal, /Vereinfachtes Spiel-Prognoseband: Einfach und wirtschaftlich bis Solide Marktqualität/);
assert.match(proposal, /mit dem aktuellen Skillprofil nicht abgesichert/);
assert.match(proposal, /keine gemessene Fehlerquote oder Qualitätsgarantie/);
assert.match(proposal, /Keine automatische Lohn-, Materialkosten- oder Herstellkostenprognose/i);
console.log('T-0131 generated team proposal, skill fit, synthetic material/time bounds: PASS');

const catalogProduct = { products: [{ productId:'P1', stage:'finished_goods', targetSegment:'small', marketCapabilities:['turning'], outputQuantity:8 }] };
const catalogMarket = { inquiries: [{ inquiryId:'I1', customerId:'C1', status:'open', orderType:'catalog_order', segmentId:'small', requiredCapabilities:['turning'], requiredCapacity:5, expiresAt:'2027-01-08' }] };
assert.equal(validateV3CatalogSaleInquiry(catalogProduct, catalogMarket, {productId:'P1',inquiryId:'I1',buyerPartyId:'C1',quantity:5,decisionDate:'2027-01-06'}).inquiryId, 'I1');
for (const [label, product, market, values] of [
  ['wrong buyer',catalogProduct,catalogMarket,{buyerPartyId:'C2'}],
  ['custom request',catalogProduct,{inquiries:[{...catalogMarket.inquiries[0],orderType:'custom_request'}]},{}],
  ['closed inquiry',catalogProduct,{inquiries:[{...catalogMarket.inquiries[0],status:'expired'}]},{}],
  ['segment mismatch',{products:[{...catalogProduct.products[0],targetSegment:'large'}]},catalogMarket,{}],
  ['missing capability',{products:[{...catalogProduct.products[0],marketCapabilities:[]}]},catalogMarket,{}],
  ['too much quantity',catalogProduct,catalogMarket,{quantity:6}],
]) {
  assert.throws(() => validateV3CatalogSaleInquiry(product, market, {productId:'P1',inquiryId:'I1',buyerPartyId:'C1',quantity:1,decisionDate:'2027-01-06',...values}), TypeError, label);
}
console.log('T-0131 catalog offers bind to an open matching inquiry, segment, capability, stock, quantity and decision window: PASS');
