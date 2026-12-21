import assert from 'node:assert/strict';
import { projectV5VatCase } from './vat-case.mjs';

const profile = {
  establishedBusiness: true, location: 'München', priorYear: 2026, priorYearVatCents: 1200000,
  priorYearEvidenceRef: 'UST-2026-01', extendedFilingDeadline: false, taxMethod: 'agreed-consideration', vatPct: 19,
};
const invoice = (id, type, partyRef, performanceDate, invoiceDate, netCents, taxCents, extra = {}) => ({
  id, type, invoiceNumber: id, partyRef, performanceRef: `BELEG:${id}`, performanceDate, invoiceDate,
  netCents, taxCents, domesticTaxableB2B: true, fullInvoiceEvidence: true, advancePayment: false, ...extra,
});
const invoices = [
  invoice('AR-501', 'output', 'K-1', '2027-01-18', '2027-01-19', 12000, 2280),
  invoice('ER-501', 'input', 'L-1', '2027-01-20', '2027-01-21', 4000, 760, { receivedOn: '2027-01-22', fullyDeductible: true }),
  invoice('AR-502', 'output', 'K-2', '2027-02-08', '2027-02-08', 20000, 3800),
  invoice('ER-502', 'input', 'L-2', '2027-02-09', '2027-02-09', 6000, 1140, { receivedOn: '2027-02-09', fullyDeductible: true }),
];
const adjustments = [{
  id: 'KR-501', invoiceId: 'AR-501', sourceRef: 'ENTGELTMINDERUNG-501', effectiveDate: '2027-02-12', netReductionCents: 2000,
}];
const approvals = [
  { period: '2027-01', date: '2027-02-08', authorizationRef: 'FREIGABE-501', amountCents: 1520, evidenceIds: ['AR-501', 'ER-501'] },
  { period: '2027-02', date: '2027-03-08', authorizationRef: 'FREIGABE-502', amountCents: 2280, evidenceIds: ['AR-502', 'ER-502', 'KR-501'] },
];
const payments = [
  { period: '2027-01', id: 'ZA-501', date: '2027-02-10', authorizationRef: 'ZA-FREI-501', amountCents: 1520 },
  { period: '2027-02', id: 'ZA-502', date: '2027-03-10', authorizationRef: 'ZA-FREI-502', amountCents: 2280 },
];
const input = { profile, invoices, adjustments, openingBankCents: 1000000 };
const snapshot = structuredClone(input);
const unapproved = projectV5VatCase(input);
assert.equal(unapproved.bankCents, input.openingBankCents);
assert.deepEqual(unapproved.periods.map(row => [row.period, row.end, row.due, row.assessedCents, row.outstandingCents]), [
  ['2027-01', '2027-01-31', '2027-02-10', 1520, null],
  ['2027-02', '2027-02-28', '2027-03-10', 2280, null],
]);
assert.deepEqual(unapproved.periods.map(row => row.entries.map(entry => [entry.id, entry.taxMovementCents, entry.effectiveDate])), [
  [['AR-501', 2280, '2027-01-18'], ['ER-501', -760, '2027-01-22']],
  [['AR-502', 3800, '2027-02-08'], ['ER-502', -1140, '2027-02-09'], ['KR-501', -380, '2027-02-12']],
]);
assert.equal(unapproved.periods[1].entries.at(-1).invoiceId, 'AR-501');
assert.deepEqual(projectV5VatCase({ ...input, adjustments: [] }).periods[0], unapproved.periods[0]);
assert.equal(projectV5VatCase({ ...input, adjustments: [] }).periods[1].assessedCents, 2660);
assert.equal(projectV5VatCase({ ...input, approvals }).bankCents, 1000000);
assert.deepEqual(projectV5VatCase({ ...input, approvals }).periods.map(row => row.outstandingCents), [1520, 2280]);
const settled = projectV5VatCase({ ...input, approvals, payments });
assert.equal(settled.bankCents, 996200);
assert.deepEqual(settled.periods.map(row => row.outstandingCents), [0, 0]);
assert.deepEqual(projectV5VatCase({ ...input, approvals, payments: [...payments, { ...payments[0] }] }), settled);
assert.deepEqual(input, snapshot);

const [sale, purchase, ...otherInvoices] = invoices;
const shifted = projectV5VatCase({
  ...input, adjustments: [],
  invoices: [
    { ...sale, invoiceDate: '2027-02-03' }, { ...purchase, receivedOn: '2027-02-01' }, ...otherInvoices,
  ],
});
assert.deepEqual(shifted.periods.map(row => row.assessedCents), [2280, 1900]);
const sameBusinessWithoutAdjustment = projectV5VatCase({ ...input, adjustments: [] });
const laterReceiptOnly = projectV5VatCase({
  ...input, adjustments: [],
  invoices: [sale, { ...purchase, receivedOn: '2027-02-01' }, ...otherInvoices],
});
assert.deepEqual(sameBusinessWithoutAdjustment.periods.map(row => row.assessedCents), [1520, 2660]);
assert.deepEqual(laterReceiptOnly.periods.map(row => row.assessedCents), [2280, 1900]);
assert.equal(laterReceiptOnly.bankCents, sameBusinessWithoutAdjustment.bankCents);
assert.equal(laterReceiptOnly.periods.flatMap(row => row.entries).find(row => row.id === purchase.id).netCents, purchase.netCents);
assert.throws(() => projectV5VatCase({ ...input, invoices: [...invoices, { ...purchase, id: 'COPY', invoiceNumber: '' }] }), /Rechnungsbeleg/);
assert.throws(() => projectV5VatCase({ ...input, invoices: [...invoices, { ...purchase, id: 'COPY' }] }), /Rechnungsnummer/);
assert.throws(() => projectV5VatCase({ ...input, invoices: [{ ...sale, taxCents: 2279 }, ...invoices.slice(1)] }), /Rechnungsbeleg/);
assert.throws(() => projectV5VatCase({ ...input, adjustments: [{ ...adjustments[0], invoiceId: 'UNKNOWN' }] }), /Entgeltminderung/);
assert.throws(() => projectV5VatCase({ ...input, approvals, adjustments: [] }), /Freigabe/);
assert.throws(() => projectV5VatCase({ ...input, payments }), /Steuer-OP/);
assert.throws(() => projectV5VatCase({ ...input, approvals, payments: [{ ...payments[0], amountCents: 1519 }] }), /Steuer-OP/);
assert.throws(() => projectV5VatCase({ ...input, approvals, payments: [payments[0], { ...payments[0], id: 'ZA-VERSUCH' }] }), /Steuer-OP/);
assert.throws(() => projectV5VatCase({ ...input, approvals, payments: [payments[0], { ...payments[0], date: '2027-02-11' }] }), /Zahlungs-ID/);
assert.throws(() => projectV5VatCase({ ...input, openingBankCents: 1519, approvals, payments }), /Steuer-OP/);
assert.throws(() => projectV5VatCase({ ...input, profile: { ...profile, priorYearVatCents: 900000 } }), /Sollbesteuerungsprofil/);
console.log('V5 M5: four invoices, correction in effective month, two statutory fixture dates, separate settlement and rejection vectors PASS');
