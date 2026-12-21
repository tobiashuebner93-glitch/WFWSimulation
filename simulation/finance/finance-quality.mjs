import { caseProfile, compareInvestment, financePlan } from './finance.mjs';

const assumptions = { quantity: caseProfile.quantity, years: caseProfile.years, discountBp: caseProfile.discountBp };
const sum = list => list.reduce((total, entry) => total + entry, 0);
const periods = (count, make) => Array.from({ length: count }, (_, index) => make(index + 1));
const date = (month, day) => new Date(Date.UTC(2027, month - 1, day)).toISOString().slice(0, 10);
const closeDate = month => date(month + 1, 0);
const spread = (annual, month) => Math.floor(annual / 12) + ((month - 1) % 12 < annual % 12 ? 1 : 0);
const isReceipt = ({ kind }) => kind === 'loan-draw' || kind === 'customer-pay';
const byDateAndPriority = (a, b) => a.date.localeCompare(b.date) || Number(isReceipt(b)) - Number(isReceipt(a));
const rates = { standard: 660, flex: 790 };
const minutesPerUnit = { current: 48, compact: 30, cnc: 22, automation: 16 };
const volumeVariation = [0, -2, 2, 0, -1, 1];
const machines = {
  ...caseProfile.machines,
  automation: { id: 'automation', label: 'Automatisierte Fertigungszelle', purchaseCents: 3450000,
    installationCents: 150000, capacityUnits: 360, variableUnitCents: 18000, annualFixedCents: 660000,
    shopUnitCents: 4500, residualCents: 520000 },
};

function annuityFactor(rate, count) {
  return rate ? rate / (1 - (1 + rate) ** -count) : 1 / count;
}

function investmentRow(asset, input, variation = {}) {
  const { quantity, years, discountBp } = { ...input, ...variation };
  const rate = discountBp / 10000;
  const investmentCents = asset.purchaseCents + asset.installationCents;
  const serviceYears = years + (asset.id === 'automation' ? 2 : 0);
  const residualCents = Math.round(asset.residualCents * (variation.residualFactor ?? 1));
  const annualCashCostCents = (asset.variableUnitCents + asset.shopUnitCents) * quantity + asset.annualFixedCents;
  const annualNetCents = caseProfile.unitPriceCents * quantity - annualCashCostCents;
  const annualCostCents = Math.round(annualCashCostCents + (investmentCents - residualCents) / serviceYears +
    (investmentCents + residualCents) / 2 * rate);
  const paymentSeries = [0 - investmentCents, ...periods(serviceYears, year =>
    annualNetCents + (year === serviceYears ? residualCents : 0))];
  const capitalValue = sum(paymentSeries.map((amount, year) => amount / (1 + rate) ** year));
  let cumulative = 0 - investmentCents;
  let amortizationYears = investmentCents === 0 ? 0 : null;
  let previousBalance = cumulative;
  for (let year = 1; year < paymentSeries.length && amortizationYears === null; year++) {
    cumulative += paymentSeries[year];
    if (cumulative >= 0) amortizationYears = Math.round(100 * (year - 1 - previousBalance / paymentSeries[year])) / 100;
    previousBalance = cumulative;
  }
  return { ...asset, comparable: asset.capacityUnits >= quantity, residualCents, serviceYears, investmentCents,
    annualNetCents, annualCostCents, paymentSeries, capitalValueCents: Math.round(capitalValue),
    annualEquivalentCents: Math.round(capitalValue * annuityFactor(rate, serviceYears)), amortizationYears };
}

function rankInvestment(input, variation) {
  return Object.values(machines).map(asset => investmentRow(asset, input, variation))
    .sort((a, b) => Number(b.comparable) - Number(a.comparable) || b.annualEquivalentCents - a.annualEquivalentCents);
}

export function compareInvestmentQuality(input = assumptions) {
  const baseline = { ...assumptions, ...input };
  compareInvestment(baseline);
  const alternatives = rankInvestment(baseline);
  const capacityBoundary = Math.min(...Object.values(machines).map(asset => asset.capacityUnits));
  let previous = rankInvestment(baseline, { quantity: 1 })[0];
  let threshold = null;
  for (let quantity = 2; quantity <= capacityBoundary; quantity++) {
    const rows = rankInvestment(baseline, { quantity });
    if (rows[0].id !== previous.id) {
      threshold = { previousQuantity: quantity - 1, quantity, previousId: previous.id, nextId: rows[0].id,
        previousEquivalentCents: previous.annualEquivalentCents,
        displacedEquivalentCents: rows.find(row => row.id === previous.id).annualEquivalentCents,
        nextEquivalentCents: rows[0].annualEquivalentCents };
      break;
    }
    previous = rows[0];
  }
  const sensitivity = [
    { type: 'quantity', label: 'Menge +10 %', assumptions: { quantity: Math.ceil(baseline.quantity * 1.1) } },
    { type: 'discount', label: 'Kalkulationszins +2 Prozentpunkte', assumptions: { discountBp: baseline.discountBp + 200 } },
    { type: 'residual', label: 'Restwerte −25 %', assumptions: { residualFactor: .75 } },
  ].map(row => ({ ...row, ranking: rankInvestment(baseline, row.assumptions).map(asset =>
    ({ id: asset.id, label: asset.label, comparable: asset.comparable, annualEquivalentCents: asset.annualEquivalentCents })) }));
  return { ...baseline, alternatives, sensitivity, threshold,
    recommendedId: alternatives.find(row => row.comparable)?.id ?? null,
    assumptions: 'Gleiche Ausbringungsmenge und Verkaufserlöse. Die Annuität des Kapitalwerts vergleicht unterschiedliche Nutzungsdauern unter gleicher Leistungsbasis und konstanten Wiederholungsmöglichkeiten.' };
}

function loan(terms, variant, adjustment) {
  if (!terms.principalCents) return { ...terms, contractId: 'FIN-' + terms.id.toUpperCase() };
  const termMonths = terms.termMonths;
  let balance = terms.principalCents;
  let annualRateBp = rates[variant];
  let payment = Math.round(balance * annuityFactor(annualRateBp / 120000, termMonths));
  const schedule = periods(termMonths, month => {
    if (month === 4 && adjustment?.rateChangeBp) {
      annualRateBp += adjustment.rateChangeBp;
      payment = Math.round(balance * annuityFactor(annualRateBp / 120000, termMonths - month + 1));
    }
    const interestCents = Math.round(balance * annualRateBp / 120000);
    const ordinary = month === termMonths ? balance : Math.min(balance, payment - interestCents);
    const extraPrincipalCents = month === 4 ? Math.min(balance - ordinary, adjustment?.extraPrincipalCents ?? 0) : 0;
    const principalCents = ordinary + extraPrincipalCents;
    balance -= principalCents;
    if (extraPrincipalCents) payment = Math.round(balance * annuityFactor(annualRateBp / 120000, termMonths - month));
    return { month, date: closeDate(month), paymentCents: principalCents + interestCents, interestCents, principalCents,
      balanceCents: balance, annualRateBp, extraPrincipalCents };
  });
  const monthlyRate = rates[variant] / 120000;
  return { ...terms, contractId: 'FIN-' + variant.toUpperCase(), annualRateBp: rates[variant], schedule,
    totalPaymentCents: terms.initialPaymentCents + sum(schedule.map(row => row.paymentCents)),
    effectiveAnnualRateBp: adjustment ? null : Math.round(((1 + monthlyRate) ** 12 - 1) * 10000) };
}

function financingSource({ machine, financing, scenario, quantity, years, discountBp }) {
  if (!Object.hasOwn(machines, machine) || !['cash', 'loan', 'lease'].includes(financing)) {
    throw new TypeError('Unbekannte Investitions- oder Finanzierungsart.');
  }
  if (machine !== 'automation') {
    const plan = financePlan({ machine, financing, scenario: scenario === 'chance' ? 'base' : scenario, quantity, years, discountBp });
    return { offer: plan.offer, capital: plan.capital, openingBankCents: plan.openingBankCents,
      minimumBankCents: plan.minimumBankCents, entries: plan.periods[0].transactions
        .filter(t => ['loan-draw', 'asset-pay', 'lease-setup'].includes(t.kind)) };
  }
  compareInvestment({ quantity, years, discountBp });
  const asset = machines.automation;
  const acquisition = asset.purchaseCents + asset.installationCents;
  const principalCents = financing === 'loan' ? Math.round(acquisition * .85) : 0;
  const initialPaymentCents = financing === 'lease' ? asset.installationCents : acquisition - principalCents;
  const termMonths = financing === 'cash' ? 0 : 24;
  const leaseMonthlyCents = financing === 'lease' ? Math.round(asset.purchaseCents / termMonths * 1.12) : 0;
  const entries = [];
  if (principalCents) entries.push({ id: 'KREDIT-01', date: date(1, 2), kind: 'loan-draw', amountCents: principalCents });
  entries.push({ id: 'ANLAGE-01', date: date(1, 2), kind: financing === 'lease' ? 'lease-setup' : 'asset-pay',
    amountCents: financing === 'lease' ? initialPaymentCents : acquisition });
  return { offer: { id: financing, principalCents, termMonths, annualRateBp: 0, initialPaymentCents, leaseMonthlyCents,
    totalPaymentCents: initialPaymentCents + termMonths * leaseMonthlyCents, schedule: [],
    security: financing === 'loan' ? 'Vertraglich vereinbarte Maschinensicherheit im Übungsfall' : '–' },
  capital: { purchaseCents: asset.purchaseCents, installationCents: asset.installationCents },
  openingBankCents: caseProfile.openingBankCents, minimumBankCents: caseProfile.minimumBankCents, entries };
}
function monthsFor(options) {
  const { machine, financing, scenario, quantity, years, discountBp, startMonth, delayedReceipts, extraCosts,
    measure, effectiveMonth, contractVariant } = options;
  const asset = machines[machine];
  const { entries, ...source } = financingSource({ machine, financing, scenario, quantity, years, discountBp });
  const offer = loan(source.offer, contractVariant);
  const horizon = startMonth + 11;
  const acquisition = asset.purchaseCents + asset.installationCents;
  const transactions = [...entries];
  const baseQuantity = scenario === 'chance' ? Math.ceil(quantity * 1.15) : quantity;
  const data = periods(horizon, month => {
    const activeMeasure = month >= effectiveMonth ? measure : 'none';
    const capacityUnits = spread(asset.capacityUnits, month);
    const normalVolume = Math.min(spread(quantity, month), capacityUnits);
    const requestedUnits = Math.max(0, spread(baseQuantity, month) + volumeVariation[(month - 1) % volumeVariation.length] +
      (activeMeasure === 'volume' ? 2 : 0));
    const volume = Math.min(requestedUnits, capacityUnits);
    const orders = ['Winkel', 'Grundplatten'].map((article, index) => {
      const units = index === 0 ? Math.ceil(volume / 2) : Math.floor(volume / 2);
      const id = 'AU-' + month + '-' + (index + 1);
      const unitPriceCents = activeMeasure === 'discount' ? Math.round(caseProfile.unitPriceCents * .98) : caseProfile.unitPriceCents;
      const unitLabourCents = asset.variableUnitCents - Math.round(asset.variableUnitCents * .6);
      const unitMaterialCents = Math.round(Math.round(asset.variableUnitCents * .6) * (extraCosts ? 1.15 : 1));
      const invoiceDate = date(month, 12 + index);
      const dueDay = (activeMeasure === 'discount' ? 19 : 26) + index;
      const dueDate = date(month, dueDay);
      const paymentDate = delayedReceipts ? date(month, dueDay + 60) :
        scenario === 'stress' && month <= 2 ? date(month + 2, dueDay) : dueDate;
      const revenueCents = units * unitPriceCents;
      if (units) {
        transactions.push({ id: id + '-K', date: date(month, 8), kind: 'order-cost',
          amountCents: units * (unitMaterialCents + unitLabourCents), orderId: id });
        transactions.push({ id: id + '-Z', date: paymentDate, kind: 'customer-pay', amountCents: revenueCents, orderId: id });
      }
      return { id, article, quantity: units, invoiceDate, dueDate, paymentDate, revenueCents, unitPriceCents,
        unitMaterialCents, unitLabourCents, machineMinutes: units * minutesPerUnit[machine],
        areaUnits: units };
    });
    const fixedShopCents = spread(asset.annualFixedCents, month);
    const baseShop = volume * asset.shopUnitCents;
    const shopBeforeEnergy = Math.round(baseShop * (extraCosts ? 1.1 : 1));
    const variableShopCents = shopBeforeEnergy - (activeMeasure === 'energy' ? Math.round(shopBeforeEnergy / 5) : 0);
    const operatingCostsCents = fixedShopCents + variableShopCents;
    transactions.push({ id: 'WERK-' + month, date: date(month, 10), kind: 'overhead', amountCents: operatingCostsCents });
    const installment = offer.schedule[month - 1];
    if (installment) transactions.push({ id: 'RATE-' + month, date: installment.date,
      kind: 'loan-service', amountCents: installment.paymentCents });
    if (offer.leaseMonthlyCents && month <= offer.termMonths) transactions.push({ id: 'LEASE-' + month, date: closeDate(month),
      kind: 'lease-pay', amountCents: offer.leaseMonthlyCents });
    const depreciationMonths = (years + (machine === 'automation' ? 2 : 0)) * 12;
    const depreciationThrough = index => Math.round(acquisition * Math.min(index, depreciationMonths) / depreciationMonths);
    const assetDepreciationCents = financing === 'lease' ? 0 : depreciationThrough(month) - depreciationThrough(month - 1);
    const variableCostCents = sum(orders.map(order => order.quantity * (order.unitMaterialCents + order.unitLabourCents))) + variableShopCents;
    const fixedCostCents = fixedShopCents + assetDepreciationCents + (installment?.interestCents ?? 0) + offer.leaseMonthlyCents;
    const revenueCents = sum(orders.map(order => order.revenueCents));
    return { month, closeDate: closeDate(month), orders, fixedShopCents, variableShopCents, operatingCostsCents,
      assetDepreciationCents, capacityUnits, normalVolume, normalVariableShopCents: normalVolume * asset.shopUnitCents,
      quantity: volume, requestedUnits, utilizationPct: Math.round(volume / capacityUnits * 100),
      averagePriceCents: orders[0].unitPriceCents, revenueCents, variableCostCents, fixedCostCents,
      resultCents: revenueCents - variableCostCents - fixedCostCents, activeMeasure };
  });
  let bank = source.openingBankCents;
  let operatingCash = 0;
  let operatingTrough = 0;
  const allMonths = data.map(period => {
    const monthStart = date(period.month, 1);
    const active = transactions.filter(t => t.date >= monthStart && t.date <= period.closeDate).sort(byDateAndPriority);
    const openingBankCents = bank;
    let lowestBankCents = bank;
    let lowestBankDate = monthStart;
    let receiptsCents = 0;
    let paymentsCents = 0;
    for (const t of active) {
      const receipt = isReceipt(t);
      const signed = receipt ? t.amountCents : 0 - t.amountCents;
      if (receipt) receiptsCents += t.amountCents;
      else paymentsCents += t.amountCents;
      bank += signed;
      if (bank < lowestBankCents) {
        lowestBankCents = bank;
        lowestBankDate = t.date;
      }
      if (['order-cost', 'overhead', 'customer-pay'].includes(t.kind)) {
        operatingCash += signed;
        operatingTrough = Math.min(operatingCash, operatingTrough);
      }
    }
    return { ...period, openingBankCents, receiptsCents, paymentsCents, endingBankCents: bank,
      lowestBankCents, lowestBankDate, transactions: active };
  });
  const window = allMonths.slice(startMonth - 1);
  const trough = window.reduce((low, row) => row.lowestBankCents < low.lowestBankCents ? row : low);
  const financingGapCents = Math.max(0, source.minimumBankCents - trough.lowestBankCents);
  const capacityOkay = baseQuantity <= asset.capacityUnits;
  return { ...source, offer, periods: window, lowestBankCents: trough.lowestBankCents,
    lowestBankDate: trough.lowestBankDate, openingBankCents: window[0].openingBankCents, financingGapCents,
    capital: { ...source.capital, workingCapitalCents: 0 - operatingTrough, totalCents: acquisition - operatingTrough },
    eligible: capacityOkay && !financingGapCents,
    reason: !capacityOkay ? 'Die geplante Menge übersteigt die Kapazität.' :
      financingGapCents ? 'Die geplante Finanzierung wahrt die Liquiditätsreserve nicht.' : 'Kapazität und Liquiditätsreserve reichen aus.' };
}

export function rollingFinancePlan(input = {}) {
  const options = { ...assumptions, machine: 'compact', financing: 'loan', scenario: 'base', startMonth: 1,
    delayedReceipts: false, extraCosts: false, measure: 'none', effectiveMonth: 2, contractVariant: 'standard', ...input };
  if (!['base', 'chance', 'stress'].includes(options.scenario) ||
      !['none', 'energy', 'discount', 'volume'].includes(options.measure) ||
      !Object.hasOwn(rates, options.contractVariant) ||
      !Number.isSafeInteger(options.startMonth) || options.startMonth < 1 || options.startMonth > 13 ||
      !Number.isSafeInteger(options.effectiveMonth) || options.effectiveMonth < 2 || options.effectiveMonth > 24 ||
      typeof options.delayedReceipts !== 'boolean' || typeof options.extraCosts !== 'boolean') {
    throw new TypeError('Ungültiger rollierender Finanzplan.');
  }
  // The optimistic demand uplift is modeled on the same base contract and dates.
  const snapshot = monthsFor(options);
  const baseline = options.measure === 'none' ? snapshot : monthsFor({ ...options, measure: 'none' });
  return { ...snapshot, comparison: snapshot.periods.map((row, i) => ({
    month: row.month, baselineBankCents: baseline.periods[i].endingBankCents, endingBankCents: row.endingBankCents,
    baselineReceiptsCents: baseline.periods[i].receiptsCents, receiptsCents: row.receiptsCents,
    baselinePaymentsCents: baseline.periods[i].paymentsCents, paymentsCents: row.paymentsCents,
    baselineResultCents: baseline.periods[i].resultCents, resultCents: row.resultCents,
    deltaBankCents: row.endingBankCents - baseline.periods[i].endingBankCents,
    deltaResultCents: row.resultCents - baseline.periods[i].resultCents,
  })), options };
}

function twoYearPlan(options) {
  const first = rollingFinancePlan(options);
  return { ...first, periods: [...first.periods, ...rollingFinancePlan({ ...options, startMonth: 13 }).periods] };
}

function retainedPlan(input, cost, monthlyDiscount) {
  const existing = twoYearPlan({ ...input, machine: 'current', financing: 'cash' });
  const upgraded = twoYearPlan({ ...input, financing: 'cash' });
  const orderMonth = t => Number(t.orderId.split('-')[1]);
  let approved = null;
  let gap = Infinity;
  for (const candidate of existing.periods.slice(0, -1)) {
    const waiting = candidate.month;
    let bank = existing.openingBankCents;
    let lowestBankCents = bank;
    const endBanksCents = existing.periods.map((row, i) => {
      const purchase = { date: row.closeDate, kind: 'asset-pay', amountCents: cost };
      const entries = row.month > waiting ? [
        ...row.transactions.filter(t => t.kind === 'customer-pay' && orderMonth(t) <= waiting),
        ...upgraded.periods[i].transactions.filter(t => !t.orderId || orderMonth(t) > waiting),
      ].sort(byDateAndPriority) : [...row.transactions, ...(row.month === waiting ? [purchase] : [])];
      for (const entry of entries) {
        bank += isReceipt(entry) ? entry.amountCents : 0 - entry.amountCents;
        lowestBankCents = Math.min(lowestBankCents, bank);
      }
      return bank;
    });
    const shortfall = Math.max(0, caseProfile.minimumBankCents - lowestBankCents);
    gap = Math.min(gap, shortfall);
    if (!shortfall) {
      approved = { waiting, lowestBankCents, endBanksCents };
      break;
    }
  }
  const waiting = approved?.waiting ?? null;
  return { id: 'retained', label: 'Einbehaltene Betriebsüberschüsse vor Anschaffung', contractId: null,
    paymentHorizonMonths: 24, paymentsCents: [0, ...periods(24, month => month === waiting ? cost : 0)],
    totalCents: approved ? cost : null,
    presentValueCents: approved ? Math.round(cost / (1 + monthlyDiscount) ** waiting) : null,
    effectiveAnnualRateBp: null, security: 'Keine Fremdfinanzierung', eligible: Boolean(approved),
    reason: approved ? 'Kauf nach Abschluss von Monat ' + waiting + '; bis dahin fehlt die zusätzliche Maschinenleistung.' :
      'Ansparziel mit Mindestreserve in 24 Monaten nicht erreicht. Investition bleibt offen.',
    lowestBankCents: approved?.lowestBankCents ?? Math.min(...existing.periods.map(row => row.lowestBankCents)),
    financingGapCents: approved ? 0 : gap, endBanksCents: approved?.endBanksCents ?? existing.periods.map(row => row.endingBankCents),
    waitingMonth: waiting };
}

const financingOptions = [
  { id: 'cash', label: 'Vorhandene Eigenmittel' },
  { id: 'loan', label: 'Annuitätendarlehen' },
  { id: 'lease', label: 'Leasingangebot' },
];

function financingPayments(option, offer, monthlyDiscount) {
  const paymentsCents = [offer.initialPaymentCents, ...periods(24, month =>
    offer.schedule[month - 1]?.paymentCents ?? offer.leaseMonthlyCents)];
  return { ...option, contractId: offer.contractId, paymentHorizonMonths: 24, paymentsCents,
    totalCents: sum(paymentsCents), presentValueCents: Math.round(sum(paymentsCents.map((amount, index) => amount / (1 + monthlyDiscount) ** index))),
    effectiveAnnualRateBp: offer.effectiveAnnualRateBp ?? null, security: offer.security };
}

export function compareFinancingPayments({ machine = 'compact', quantity = assumptions.quantity,
  years = assumptions.years, discountBp = assumptions.discountBp } = {}) {
  const monthlyDiscount = (1 + discountBp / 10000) ** (1 / 12) - 1;
  return financingOptions.map(option => {
    const { offer } = financingSource({ machine, financing: option.id, scenario: 'base', quantity, years, discountBp });
    return financingPayments(option, loan(offer, 'standard'), monthlyDiscount);
  });
}

export function compareFinancingQuality({ machine = 'compact', scenario = 'base', rateChangeBp = 150,
  extraPrincipalCents = 100000, quantity = assumptions.quantity, years = assumptions.years,
  discountBp = assumptions.discountBp } = {}) {
  if (!['compact', 'cnc', 'automation'].includes(machine) || !Number.isSafeInteger(rateChangeBp) || rateChangeBp < 0 ||
      rateChangeBp > 500 || !Number.isSafeInteger(extraPrincipalCents) || extraPrincipalCents < 0 ||
      extraPrincipalCents > 500000) throw new RangeError('Ungültige Variante der Finanzierung.');
  const input = { machine, scenario, quantity, years, discountBp };
  const monthlyDiscount = (1 + discountBp / 10000) ** (1 / 12) - 1;
  const choose = financingOptions.map(option => {
    const plan = twoYearPlan({ ...input, financing: option.id });
    const lowestBankCents = Math.min(...plan.periods.map(row => row.lowestBankCents));
    const financingGapCents = Math.max(0, plan.minimumBankCents - lowestBankCents);
    return { ...financingPayments(option, plan.offer, monthlyDiscount), eligible: plan.eligible && !financingGapCents,
      reason: financingGapCents ? 'Die Liquiditätsreserve wird im Vergleichszeitraum unterschritten.' : plan.reason, lowestBankCents, financingGapCents,
      endBanksCents: plan.periods.map(row => row.endingBankCents) };
  });
  const asset = machines[machine];
  choose.push(retainedPlan(input, asset.purchaseCents + asset.installationCents, monthlyDiscount));
  const borrower = financingSource({ ...input, financing: 'loan' }).offer;
  const initial = loan(borrower, 'flex');
  const decisions = ['base', 'stress'].map(profile => {
    const plan = rollingFinancePlan({ ...input, scenario: profile, financing: 'loan', contractVariant: 'flex' });
    const first = plan.periods[0];
    const capitalServiceCents = sum(plan.offer.schedule.slice(0, 12).map(row => row.paymentCents));
    const initialReserveCents = plan.openingBankCents - plan.offer.initialPaymentCents;
    return { scenario: profile, allowed: plan.eligible, reason: plan.reason, capitalServiceCents, initialReserveCents,
      security: plan.offer.security, firstResultCents: first.resultCents, lowestBankCents: plan.lowestBankCents,
      financingGapCents: plan.financingGapCents };
  });
  const adjustments = [
    ['rate', 'Zinsänderung ab Monat 4', { rateChangeBp }],
    ['extra', 'Sondertilgung in Monat 4', { extraPrincipalCents }],
  ].map(([id, label, values]) => {
    const alternate = loan(borrower, 'flex', values);
    let cumulativeCashDeltaCents = 0;
    return { id, label, schedule: alternate.schedule.map((payment, index) => {
      const base = initial.schedule[index];
      const cashDeltaCents = base.paymentCents - payment.paymentCents;
      const resultDeltaCents = base.interestCents - payment.interestCents;
      cumulativeCashDeltaCents += cashDeltaCents;
      return { ...payment, baseBalanceCents: base.balanceCents, basePaymentCents: base.paymentCents,
        baseInterestCents: base.interestCents, cashDeltaCents, cumulativeCashDeltaCents, resultDeltaCents,
        balanceDeltaCents: payment.balanceCents - base.balanceCents };
    }) };
  });
  return { options: choose, decisions, adjustments, baseSchedule: initial.schedule,
    note: 'Barwerte verwenden einen gemeinsamen Kalkulationszins und 24 Zahlungsmonate. Leasing gewährt Nutzung und keinen Eigentumserwerb, Ansparen verschiebt die Kapazität. Vertragsbedingungen sind fiktive Sensitivitäten.' };
}
