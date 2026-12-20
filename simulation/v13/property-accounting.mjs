import { nextMunichTaxBusinessDate } from './profile.mjs';

const periodPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const bookLifeMonths = 30 * 12;

export function propertyTransferTaxDueDate(noticeDate) {
  const date = new Date(noticeDate + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== noticeDate) {
    throw new RangeError('Ungültiges Datum des Modellsteuerbescheids.');
  }
  const wantedDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 2, 0);
  date.setUTCDate(Math.min(wantedDay, date.getUTCDate()));
  return nextMunichTaxBusinessDate(date.toISOString().slice(0, 10));
}
export const garchingProperty = Object.freeze({
  modelId: 'V13-D0267-GARCHING-20261206',
  decisionId: 'D-0267',
  facilityId: 'site-12',
  purchaseId: 'SITE-12-BUY',
  loanId: 'DAR-GARCHING-01',
  purchasePriceCents: 8_000_000,
  loanPrincipalCents: 5_000_000,
  annualRateBps: 650,
  termMonths: 180,
  landSharePercent: 30,
  bookLifeMonths: bookLifeMonths,
  taxDepreciationPercent: 3,
  modelOnly: true,
  assumptions: Object.freeze([
    'Ausschließlich betriebliche Werkstatt, keine weitere Gegenleistung und keine Umsatzsteueroption.',
    'Erwerbsnebenkosten und Grundschuldleistungen werden anhand der tatsächlichen Modellbelege getrennt erfasst.',
    'Synthetische Vergleichswerte: Boden 24.000 €, Gebäude 56.000 €. Wirtschaftliche Restnutzung des Gebäudes: 30 Jahre.',
    'Nur für den gesonderten Steuer-AfA-Ausweis unterstellt die Modellakte einen Bauantrag nach dem 31.03.1985.',
  ]),
  sources: Object.freeze({
    sale: 'https://www.gesetze-im-internet.de/bgb/__311b.html',
    priorityAndTitle: 'https://www.gesetze-im-internet.de/gnotkg/anlage_1.html',
    feeTable: 'https://www.gesetze-im-internet.de/gnotkg/anlage_2.html',
    transferTaxRate: 'https://www.bayernportal.de/dokumente/leistung/6500106954248',
    transferTaxDue: 'https://www.gesetze-im-internet.de/grestg_1983/__15.html',
    acquisitionCost: 'https://www.gesetze-im-internet.de/hgb/__255.html',
    purchaseAllocation: 'https://www.bundesfinanzministerium.de/Content/DE/Downloads/Steuern/Berechnung-Aufteilung-Grundstueckskaufpreis.html',
    bookDepreciation: 'https://www.gesetze-im-internet.de/hgb/__253.html',
    taxDepreciation: 'https://www.gesetze-im-internet.de/estg/__7.html',
    vatExemption: 'https://www.gesetze-im-internet.de/ustg_1980/__4.html',
    inputVat: 'https://www.gesetze-im-internet.de/ustg_1980/__15.html',
  }),
});

function partitionAcquisitionCost(amount) {
  const landCents = Math.round(amount * garchingProperty.landSharePercent / 100);
  return { landCents, buildingCents: amount - landCents };
}

function charge(id, label, category, items, vat = false) {
  const netCents = items.reduce((total, [, , amount]) => total + amount, 0);
  const vatCents = vat ? Math.round(netCents * 19 / 100) : 0;
  return Object.freeze({
    id, label, category, modelOnly: true,
    // These are synthetic portfolio references, not official documents.
    modelReference: 'V13-MODELL-GARCHING-' + id.toUpperCase(),
    netCents, vatCents, grossCents: netCents + vatCents,
    ...(category === 'acquisition' ? partitionAcquisitionCost(netCents) : {}),
    items: Object.freeze(items.map(([rule, name, amountCents]) => Object.freeze({ rule, name, amountCents }))),
  });
}

const { purchasePriceCents, loanPrincipalCents, facilityId } = garchingProperty;
const charges = Object.freeze([
  charge('transfer-tax', 'Grunderwerbsteuer', 'acquisition', [
    ['GrEStG §§ 8, 9, 11; Bayern 3,5 %', 'Erwerb ohne weitere Gegenleistung', Math.floor(purchasePriceCents * 35 / 100_000) * 100],
  ]),
  charge('purchase-notary', 'Kaufnotar', 'acquisition', [
    ['KV 21100', 'Kaufvertragsurkunde', 43_800],
    ['KV 22110', 'Belegter Vollzug', 10_950],
    ['KV 22200', 'Belegte Betreuung', 10_950],
    ['KV 7002', 'Auslagenpauschale im Modell', 2_000],
  ], true),
  charge('purchase-registry', 'Grundbuch zum Erwerb', 'acquisition', [
    ['KV 14110', 'Eigentumsumschreibung', 21_900],
    ['KV 14150', 'Auflassungsvormerkung', 10_950],
  ]),
  charge('security-notary', 'Notar zur Buchgrundschuld', 'financing', [
    ['KV 21200', 'Eigene Grundschuldurkunde', 16_500],
    ['KV 7002', 'Auslagenpauschale im Modell', 2_000],
  ], true),
  charge('security-registry', 'Grundbuch zur Buchgrundschuld', 'financing', [
    ['KV 14121', 'Eintragung der Buchgrundschuld', 16_500],
  ]),
]);

export function propertyCharge(chargeId) {
  return charges.find(candidate => candidate.id === chargeId) ?? null;
}

function totals(rows, field) {
  return rows.reduce((total, row) => total + row[field], 0);
}

const acquisition = charges.filter(row => row.category === 'acquisition');
const financing = charges.filter(row => row.category === 'financing');
const acquisitionCostsCents = totals(acquisition, 'netCents');
const capitalizedTotalCents = purchasePriceCents + acquisitionCostsCents;
const allocation = Object.freeze(partitionAcquisitionCost(capitalizedTotalCents));
const purchaseAllocation = Object.freeze(partitionAcquisitionCost(purchasePriceCents));
const grossFundingCents = purchasePriceCents + totals(charges, 'grossCents');

export function propertyPurchaseAccounting(payableChargeIds = []) {
  if (!Array.isArray(payableChargeIds)) throw new TypeError('Fällige Modellbelege müssen als Liste vorliegen.');
  const payableIds = new Set(payableChargeIds);
  if (payableIds.size !== payableChargeIds.length || payableChargeIds.some(id => !propertyCharge(id))) {
    throw new RangeError('Fällige Modellbelege müssen eindeutig und bekannt sein.');
  }
  const payableCharges = charges.filter(row => payableIds.has(row.id));
  const laterCharges = charges.filter(row => !payableIds.has(row.id));
  const chargesDueNowCents = totals(payableCharges, 'grossCents');
  return {
    facilityId, purchasePriceCents, loanPrincipalCents, modelOnly: true,
    charges, payableCharges, laterCharges, chargesDueNowCents,
    acquisitionDueNowCents: chargesDueNowCents,
    settlementGrossCents: purchasePriceCents + chargesDueNowCents,
    cashRequiredCents: purchasePriceCents + chargesDueNowCents - loanPrincipalCents,
    futureChargesCents: totals(laterCharges, 'grossCents'),
    grossFundingCents, minimumEquityCents: grossFundingCents - loanPrincipalCents,
    acquisitionCostsCents, capitalizedTotalCents, purchaseAllocation,
    acquisitionFeesNetCents: totals(acquisition, 'netCents'),
    financingCostsNetCents: totals(financing, 'netCents'),
    potentialInputVatCents: totals(charges, 'vatCents'),
    taxDepreciationFullYearCents: Math.round(allocation.buildingCents * garchingProperty.taxDepreciationPercent / 100),
    ...allocation,
  };
}

function monthIndex(month) {
  if (typeof month !== 'string' || !periodPattern.test(month)) throw new RangeError('Ungültiger AfA-Monat.');
  return Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
}

// Purchase month counts when the building is in service. The basis is the documented,
// in-service capitalized building value; only the full, evidenced model file uses the default.
export function propertyDepreciationCents(inServiceMonth, month, capitalizedBuildingCents = allocation.buildingCents,
    recognitionMonth = inServiceMonth) {
  if (!Number.isSafeInteger(capitalizedBuildingCents) || capitalizedBuildingCents < 0 ||
      capitalizedBuildingCents > allocation.buildingCents) throw new RangeError('Ungültige AfA-Basis.');
  const serviceStart = monthIndex(inServiceMonth);
  const recognition = Math.max(serviceStart, monthIndex(recognitionMonth));
  const remaining = serviceStart + bookLifeMonths - recognition;
  const elapsedMonths = monthIndex(month) - recognition + 1;
  if (elapsedMonths < 1 || elapsedMonths > remaining) return 0;
  const cumulative = months => Math.round(capitalizedBuildingCents * months / remaining);
  return cumulative(elapsedMonths) - cumulative(elapsedMonths - 1);
}
