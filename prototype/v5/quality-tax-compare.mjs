import { projectV5VatCase } from './vat-case.mjs';

const profile = Object.freeze({
  establishedBusiness: true, location: 'München', priorYear: 2026, priorYearVatCents: 1200000,
  priorYearEvidenceRef: 'O6-VJ-01', extendedFilingDeadline: false, taxMethod: 'agreed-consideration', vatPct: 19,
});
const openingBankCents = 1000000;
const months = ['2027-01', '2027-02', '2027-03'];

function invoice(id, type, partyRef, performanceDate, invoiceDate, netCents, taxCents, extra = {}) {
  return {
    id, type, partyRef, invoiceNumber: id, performanceRef: 'L-' + id, performanceDate, invoiceDate, netCents, taxCents,
    domesticTaxableB2B: true, fullInvoiceEvidence: true, advancePayment: false, ...extra,
  };
}
const commercialBasis = [
  invoice('AR-601', 'output', 'K-06', '2027-01-18', '2027-01-19', 12000, 2280),
  invoice('ER-601', 'input', 'L-06', '2027-01-20', '2027-01-21', 4000, 760,
    { receivedOn: '2027-01-22', fullyDeductible: true }),
  invoice('AR-602', 'output', 'K-07', '2027-02-08', '2027-02-08', 20000, 3800),
  invoice('ER-602', 'input', 'L-07', '2027-02-09', '2027-02-09', 6000, 1140,
    { receivedOn: '2027-02-09', fullyDeductible: true }),
];

export const comparisonCases = Object.freeze({
  receipt: Object.freeze({
    title: 'Eingangsrechnung: rechtzeitig oder im Folgemonat',
    task: 'Ein Einkauf ist ausgeführt. Entscheide, in welchem Monat der fehlende Beleg die Vorsteuer verschiebt.',
    choices: Object.freeze(['Die Vorsteuer verschiebt sich im zweiten Verlauf in den Februar.', 'Der Einkauf erzeugt die Vorsteuer in beiden Verläufen im Januar.']),
    correct: 0,
    explanation: '§ 15 UStG: Die ausgeführte Eingangsleistung und die vorliegende ordnungsgemäße Rechnung müssen zusammen vorliegen.',
    variants: Object.freeze(['ER-601 liegt am 22.01.2027 vor', 'ER-601 liegt am 01.02.2027 vor']),
    source: 'https://www.gesetze-im-internet.de/ustg_1980/__15.html',
  }),
  output: Object.freeze({
    title: 'Ausgangsrechnung: Leistung im Januar, Rechnung im Januar oder Februar',
    task: 'Die Januar-Leistung ist vollständig ausgeführt. Entscheide, ob das spätere Rechnungsdatum die Soll-Umsatzsteuer verschiebt.',
    choices: Object.freeze(['Die Soll-Umsatzsteuer wandert mit der Rechnung in den Februar.', 'Die Soll-Umsatzsteuer bleibt in beiden Verläufen im Januar.']),
    correct: 1,
    explanation: '§ 13 UStG: In diesem Sollbesteuerungsfall bestimmt die ausgeführte Leistung die Periode. Die Zahlung erfolgt in beiden Verläufen nach der Leistung.',
    variants: Object.freeze(['AR-601 ausgestellt am 19.01.2027', 'AR-601 ausgestellt am 03.02.2027']),
    source: 'https://www.gesetze-im-internet.de/ustg_1980/__13.html',
  }),
  reduction: Object.freeze({
    title: 'Entgeltminderung: im Januar oder Februar wirksam',
    task: 'Beide Verläufe gewähren dieselbe nachträgliche Minderung. Entscheide, wann der Umsatzsteuerbetrag berichtigt wird.',
    choices: Object.freeze(['Die Berichtigung gehört in die Periode, in der die Minderung wirksam wird.', 'Die Berichtigung gehört in beiden Verläufen in den ursprünglichen Januar.']),
    correct: 0,
    explanation: '§ 17 UStG: Die wirksame Entgeltänderung löst die Berichtigung in ihrer eigenen Periode aus. Der Brutto-Zahlbetrag ist in beiden Verläufen gleich.',
    variants: Object.freeze(['KR-601 wird am 30.01.2027 wirksam', 'KR-601 wird am 12.02.2027 wirksam']),
    source: 'https://www.gesetze-im-internet.de/ustg_1980/__17.html',
  }),
});

function projectComparison(caseId, side) {
  const invoices = commercialBasis.map(row => ({ ...row }));
  const late = side === 1;
  if (caseId === 'receipt' && late) invoices[1].receivedOn = '2027-02-01';
  if (caseId === 'output' && late) invoices[0].invoiceDate = '2027-02-03';
  const adjustments = caseId === 'reduction' ? [{
    id: 'KR-601', invoiceId: 'AR-601', sourceRef: 'NACHLASS-601', netReductionCents: 2000,
    effectiveDate: late ? '2027-02-12' : '2027-01-30',
  }] : [];
  const input = { profile, openingBankCents, invoices, adjustments };
  const unapproved = projectV5VatCase(input);
  const approvals = unapproved.periods.map(month => ({
    period: month.period, date: month.due, amountCents: month.assessedCents,
    authorizationRef: 'F-' + month.period, evidenceIds: month.entries.map(entry => entry.id),
  }));
  const payments = unapproved.periods.map(month => ({
    period: month.period, date: month.due, amountCents: month.assessedCents,
    authorizationRef: 'ZA-F-' + month.period, id: 'ZA-' + month.period,
  }));
  const vat = projectV5VatCase({ ...input, approvals, payments });
  const adjustmentGrossCents = vat.periods.flatMap(row => row.entries)
    .filter(entry => entry.type === 'adjustment' && entry.invoiceId === invoices[0].id)
    .reduce((sum, entry) => sum - entry.netCents - entry.taxMovementCents, 0);
  const commercialCash = [
    { ref: 'ZA-ER-601', date: '2027-01-28', cents: -(invoices[1].netCents + invoices[1].taxCents) },
    { ref: 'ZA-AR-601', date: '2027-02-16', cents: invoices[0].netCents + invoices[0].taxCents - adjustmentGrossCents },
    { ref: 'ZA-ER-602', date: '2027-02-19', cents: -(invoices[3].netCents + invoices[3].taxCents) },
    { ref: 'ZA-AR-602', date: '2027-02-25', cents: invoices[2].netCents + invoices[2].taxCents },
  ];
  let cash = openingBankCents;
  const rows = months.map(period => {
    const taxMonth = vat.periods.find(row => row.period === period);
    const commercialMovements = commercialCash.filter(row => row.date.startsWith(period));
    const taxPayments = payments.filter(row => row.date.startsWith(period));
    const commercialCashCents = commercialMovements.reduce((sum, row) => sum + row.cents, 0);
    const vatPaidCents = taxPayments.reduce((sum, row) => sum + row.amountCents, 0);
    const performance = invoices.filter(row => row.performanceDate.startsWith(period));
    const corrections = adjustments.filter(row => row.effectiveDate.startsWith(period));
    const salesNetCents = performance.filter(row => row.type === 'output').reduce((sum, row) => sum + row.netCents, 0);
    const expenseNetCents = performance.filter(row => row.type === 'input').reduce((sum, row) => sum + row.netCents, 0);
    const reductionCents = corrections.reduce((sum, row) => sum + row.netReductionCents, 0);
    const taxBasisCents = (taxMonth?.entries ?? []).filter(row => row.type !== 'input').reduce((sum, row) => sum + row.netCents, 0);
    cash += commercialCashCents - vatPaidCents;
    return {
      period, taxBasisCents, vatAssessedCents: taxMonth?.assessedCents ?? null,
      profitCents: salesNetCents - reductionCents - expenseNetCents,
      salesNetCents, expenseNetCents, reductionCents, commercialCashCents, vatPaidCents, closingBankCents: cash,
      refs: [...new Set([
        ...(taxMonth?.entries ?? []).map(row => row.id), ...performance.map(row => row.id),
        ...commercialMovements.map(row => row.ref), ...taxPayments.map(row => row.id),
      ])],
    };
  });
  return { invoices, adjustments, rows, closingBankCents: cash };
}

export function compareTaxCases(caseId) {
  if (!Object.hasOwn(comparisonCases, caseId)) throw new Error('Unbekannter Steuervergleich.');
  return [projectComparison(caseId, 0), projectComparison(caseId, 1)];
}
