const machine = (id, label, purchaseCents, installationCents, capacityUnits, variableUnitCents, annualFixedCents, shopUnitCents, residualCents) =>
  ({ id, label, purchaseCents, installationCents, capacityUnits, variableUnitCents, annualFixedCents, shopUnitCents, residualCents });
export const caseProfile = Object.freeze({
  openingBankCents: 1000000, minimumBankCents: 200000, quantity: 120, years: 5, discountBp: 800, unitPriceCents: 60000,
  machines: Object.freeze({
    current: machine('current', 'Bestehende Werkbank', 0, 0, 125, 39000, 270000, 2250, 0),
    compact: machine('compact', 'Kompaktmaschine', 1360000, 40000, 180, 26000, 360000, 3000, 200000),
    cnc: machine('cnc', 'CNC-Zelle', 2240000, 60000, 250, 21000, 480000, 4000, 350000),
  }),
});
const yearsRange = (length, fn) => Array.from({ length }, (_, i) => fn(i + 1));
const date = (month, day) => new Date(Date.UTC(2027, month - 1, day)).toISOString().slice(0, 10);
const close = month => date(month + 1, 0);
const spread = (annual, month) => Math.floor(annual / 12) + (month <= annual % 12 ? 1 : 0);
const sum = list => list.reduce((total, value) => total + value, 0);

export function compareInvestment({ quantity, years, discountBp }) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000 ||
      !Number.isSafeInteger(years) || years < 1 || years > 25 ||
      !Number.isSafeInteger(discountBp) || discountBp < 0 || discountBp > 10000) {
    throw new RangeError('Ungültige Investitionsannahmen.');
  }
  const rate = discountBp / 10000;
  const alternatives = Object.values(caseProfile.machines).map(option => {
    const cost = option.purchaseCents + option.installationCents;
    const annualCashCost = (option.variableUnitCents + option.shopUnitCents) * quantity + option.annualFixedCents;
    const annualNetCents = caseProfile.unitPriceCents * quantity - annualCashCost;
    const paymentSeries = [0 - cost, ...yearsRange(years, year => annualNetCents + (year === years ? option.residualCents : 0))];
    const annualCostCents = Math.round(annualCashCost + (cost - option.residualCents) / years +
      (cost + option.residualCents) / 2 * rate);
    const capitalValueCents = Math.round(sum(paymentSeries.map((amount, year) => amount / (1 + rate) ** year)));
    return { ...option, annualCostCents, annualNetCents, capitalValueCents, paymentSeries };
  });
  return { quantity, years, discountBp, alternatives };
}

function offerFor(financing, asset, cost) {
  const principalCents = financing === 'loan' ? Math.round(cost * .85) : 0;
  const termMonths = financing === 'cash' ? 0 : 24;
  const annualRateBp = financing === 'loan' ? 660 : 0;
  const rate = annualRateBp / 120000;
  const payment = principalCents ? Math.round(principalCents * rate / (1 - (1 + rate) ** -termMonths)) : 0;
  let balanceCents = principalCents;
  const schedule = principalCents ? yearsRange(termMonths, month => {
    const interestCents = Math.round(balanceCents * rate);
    const principalCents = month === termMonths ? balanceCents : Math.min(balanceCents, payment - interestCents);
    balanceCents -= principalCents;
    return { month, date: close(month), paymentCents: principalCents + interestCents, interestCents, principalCents, balanceCents };
  }) : [];
  const initialPaymentCents = financing === 'lease' ? asset.installationCents : cost - principalCents;
  const leaseMonthlyCents = financing === 'lease' ? Math.round(asset.purchaseCents / termMonths * 1.12) : 0;
  return { id: financing, principalCents, termMonths, annualRateBp, schedule, initialPaymentCents, leaseMonthlyCents,
    totalPaymentCents: initialPaymentCents + termMonths * leaseMonthlyCents + sum(schedule.map(row => row.paymentCents)),
    security: financing === 'loan' ? 'Vertraglich vereinbarte Maschinensicherheit im Übungsfall' : '–' };
}

export function financePlan({ machine: machineId, financing, scenario, quantity = caseProfile.quantity,
  years = caseProfile.years, discountBp = caseProfile.discountBp }) {
  compareInvestment({ quantity, years, discountBp });
  if (!Object.hasOwn(caseProfile.machines, machineId) || !['cash', 'loan', 'lease'].includes(financing) ||
      !['base', 'stress'].includes(scenario)) throw new TypeError('Unbekannte Finanzplanung.');
  const asset = caseProfile.machines[machineId];
  const acquisition = asset.purchaseCents + asset.installationCents;
  const offer = offerFor(financing, asset, acquisition);
  const transactions = [];
  if (offer.principalCents) transactions.push({ id: 'KREDIT-01', date: date(1, 2), kind: 'loan-draw', amountCents: offer.principalCents });
  const entryCost = financing === 'lease' ? offer.initialPaymentCents : acquisition;
  if (entryCost) transactions.push({ id: 'ANLAGE-01', date: date(1, 2), kind: financing === 'lease' ? 'lease-setup' : 'asset-pay', amountCents: entryCost });
  let bank = caseProfile.openingBankCents;
  let trough = bank;
  let troughDate = date(1, 1);
  let operatingTrough = 0;
  let operatingCash = 0;
  const periods = yearsRange(6, month => {
    const openingBankCents = bank;
    let lowestBankCents = bank;
    let lowestBankDate = date(month, 1);
    const monthlyDemand = spread(quantity, month);
    const capacityUnits = spread(asset.capacityUnits, month);
    const volume = Math.min(monthlyDemand, capacityUnits);
    const orders = ['Winkel', 'Grundplatten'].map((article, i) => {
      const units = i === 0 ? Math.ceil(volume / 2) : Math.floor(volume / 2);
      const id = 'AU-' + month + '-' + (i + 1);
      const invoiceDate = date(month, 12 + i);
      const dueDate = date(month, 26 + i);
      const paymentDate = scenario === 'stress' && month <= 2 ? date(month + 2, 26 + i) : dueDate;
      const unitMaterialCents = Math.round(asset.variableUnitCents * .6);
      const unitLabourCents = asset.variableUnitCents - unitMaterialCents;
      const revenueCents = units * caseProfile.unitPriceCents;
      const push = (suffix, date, kind, amountCents) => {
        if (amountCents) transactions.push({ id: id + '-' + suffix, date, kind, amountCents, orderId: id });
      };
      push('K', date(month, 8), 'order-cost', units * asset.variableUnitCents);
      push('Z', paymentDate, 'customer-pay', revenueCents);
      return { id, article, quantity: units, invoiceDate, dueDate, paymentDate, revenueCents, unitPriceCents: caseProfile.unitPriceCents,
        unitMaterialCents, unitLabourCents, machineMinutes: units * (machineId === 'current' ? 48 : machineId === 'compact' ? 30 : 22),
        areaUnits: units };
    });
        const fixedShopCents = Math.round(asset.annualFixedCents / 12);
    const variableShopCents = volume * asset.shopUnitCents;
    const operatingCostsCents = fixedShopCents + variableShopCents;
    transactions.push({ id: 'WERK-' + month, date: date(month, 10), kind: 'overhead', amountCents: operatingCostsCents });
    const installment = offer.schedule[month - 1];
    if (installment) transactions.push({ id: 'RATE-' + month, date: installment.date, kind: 'loan-service', amountCents: installment.paymentCents });
    if (offer.leaseMonthlyCents) transactions.push({ id: 'LEASE-' + month, date: close(month), kind: 'lease-pay', amountCents: offer.leaseMonthlyCents });
    const isReceipt = item => ['customer-pay', 'loan-draw'].includes(item.kind);
    const active = transactions.filter(t => t.date >= date(month, 1) && t.date <= close(month))
      .sort((a, b) => a.date.localeCompare(b.date) || Number(isReceipt(b)) - Number(isReceipt(a)));
    for (const t of active) {
      const signed = isReceipt(t) ? t.amountCents : -t.amountCents;
      bank += signed;
      if (bank < lowestBankCents) { lowestBankCents = bank; lowestBankDate = t.date; }
      if (bank < trough) { trough = bank; troughDate = t.date; }
      if (['order-cost', 'overhead', 'customer-pay'].includes(t.kind)) {
        operatingCash += signed;
        operatingTrough = Math.min(operatingCash, operatingTrough);
      }
    }
    const assetDepreciationCents = financing === 'lease' ? 0 :
      Math.round(acquisition * month / (years * 12)) - Math.round(acquisition * (month - 1) / (years * 12));
    const resultCents = sum(orders.map(order => order.revenueCents - order.quantity * asset.variableUnitCents)) -
      operatingCostsCents - assetDepreciationCents - (installment?.interestCents ?? 0) - offer.leaseMonthlyCents;
    return { month, closeDate: close(month), openingBankCents,
      receiptsCents: sum(active.filter(isReceipt).map(item => item.amountCents)),
      paymentsCents: sum(active.filter(item => !isReceipt(item)).map(item => item.amountCents)),
      endingBankCents: bank, lowestBankCents, lowestBankDate, resultCents, orders, fixedShopCents, variableShopCents, operatingCostsCents, assetDepreciationCents, transactions: active,
      capacityUnits, utilizationPct: Math.round(volume / capacityUnits * 100) };
  });
  const capacityOkay = quantity <= asset.capacityUnits;
  const eligible = capacityOkay && trough >= caseProfile.minimumBankCents;
  const reason = !capacityOkay ? 'Die Monatskapazität deckt die geplante Stückzahl nicht.' :
    eligible ? 'Die Liquiditätsreserve bleibt gewahrt.' :
    'Liquiditätslücke zur Reserve: ' + ((caseProfile.minimumBankCents - trough) / 100).toFixed(2).replace('.', ',') + ' €. Keine Kaufverpflichtung.';
  return { capital: { purchaseCents: asset.purchaseCents, installationCents: asset.installationCents,
    workingCapitalCents: 0 - operatingTrough, totalCents: acquisition - operatingTrough },
  openingBankCents: caseProfile.openingBankCents, minimumBankCents: caseProfile.minimumBankCents,
  lowestBankCents: trough, lowestBankDate: troughDate, eligible, reason, offer, periods };
}
