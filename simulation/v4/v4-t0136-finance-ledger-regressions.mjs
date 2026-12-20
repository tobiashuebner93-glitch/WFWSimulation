import assert from 'node:assert/strict';
import { createV4InvoiceSource, issueV4InvoiceSource, advanceV4InvoiceSource } from './v4-run-invoice-source.js';
import {
  createV4T0136FinanceLedger,
  applyV4InvoiceSourceEvents,
  buildV4T0136FinancePeriodRollforward,
  replayV4T0136FinanceLedger,
} from './v4-t0136-finance-ledger.js';

const RUN = 'V4|t0136-finance-regression|seed-01|2027-01-01';
const nextWorkday = date => {
  let next = new Date(`${date}T12:00:00Z`);
  do { next.setUTCDate(next.getUTCDate() + 1); } while ([0, 6].includes(next.getUTCDay()));
  return next.toISOString().slice(0, 10);
};
const deepClone = value => structuredClone(value);

function createIssuedSource({ count, runId = RUN, profile = 'frequently_late' }) {
  let source = createV4InvoiceSource({ runId, startDate: '2027-01-01', customerProfilesById: { C1: profile } });
  source = advanceV4InvoiceSource(source, '2027-01-01');
  for (let index = 1; index <= count; index++) {
    const netCents = index === count ? 10001 : 1000 + index;
    const taxCents = Math.round(netCents * 0.19);
    source = issueV4InvoiceSource(source, {
      invoiceId: `INV-${String(index).padStart(3, '0')}`,
      orderId: `ORD-${String(index).padStart(3, '0')}`,
      sourceRef: `invoice-source:${index}`,
      customerId: 'C1',
      invoiceDate: '2027-01-01',
      netCents,
      originalRoundedSimTaxCents: taxCents,
      grossCents: netCents + taxCents,
      roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
    }, { drawUint32: () => 5 });
  }
  return source;
}

function advanceThrough(source, throughDate) {
  while (source.lastProcessedThroughDate < throughDate) {
    source = advanceV4InvoiceSource(source, nextWorkday(source.lastProcessedThroughDate));
  }
  return source;
}

// One invoice verifies the full-gross payment path and cents precision.
let paidSource = createIssuedSource({ count: 1, runId: `${RUN}|paid` });
const paidInvoice = paidSource.invoices[0];
paidSource = advanceThrough(paidSource, paidInvoice.paymentDate);
assert.equal(paidSource.events.filter(row => row.type === 'customer_full_payment_received').length, 1);
assert.equal(paidSource.events.filter(row => row.type === 'receivable_final_default').length, 0);
let paidLedger = createV4T0136FinanceLedger({ runId: paidSource.runId, openingFingerprint: 'sha256:opening-fixture-paid',
  openingBalances: { bankCents: 250099, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 } });
const paidSourceBefore = deepClone(paidSource);
paidLedger = applyV4InvoiceSourceEvents(paidLedger, paidSource);
assert.deepEqual(paidSource, paidSourceBefore, 'finance application never mutates A02 source');
assert.deepEqual(paidLedger.balances, {
  bankCents: 250099 + paidInvoice.grossCents,
  receivableCents: 0,
  revenueCents: paidInvoice.netCents,
  receivableLossCents: 0,
  simTaxCents: paidInvoice.originalRoundedSimTaxCents,
});
assert.equal(paidLedger.journalEvents.filter(row => row.type === 'customer_full_payment_received').length, 1);
assert.equal(paidLedger.journalEvents.find(row => row.type === 'customer_invoice').statutoryVatCents, null);
assert.equal(paidLedger.journalEvents.some(row => row.statutoryVatEffect !== 'none'), false, 'no statutory VAT is asserted');
const paidLedgerBeforeReplay = deepClone(paidLedger);
assert.deepEqual(applyV4InvoiceSourceEvents(paidLedger, paidSource), paidLedgerBeforeReplay, 'reapplying identical source is idempotent');
assert.deepEqual(replayV4T0136FinanceLedger(paidLedger).balances, paidLedger.balances);

// The first proportional frequent-late default is invoice 84 (12/1000); other invoices in the same run pay fully.
let defaultSource = createIssuedSource({ count: 84, runId: `${RUN}|default` });
const defaultInvoice = defaultSource.invoices[83];
assert.equal(defaultInvoice.terminalOutcome, 'final_full_default');
assert.equal(defaultInvoice.paymentDelayDays, 19);
defaultSource = advanceThrough(defaultSource, defaultInvoice.paymentDate);
assert.equal(defaultSource.events.filter(row => row.type === 'customer_full_payment_received').length, 83);
assert.equal(defaultSource.events.filter(row => row.type === 'receivable_final_default').length, 1);
assert.equal(defaultSource.events.filter(row => row.type === 'simtax_default_correction').length, 1);
const defaultBankBefore = 73105;
let defaultLedger = createV4T0136FinanceLedger({ runId: defaultSource.runId, openingFingerprint: 'sha256:opening-fixture-default',
  openingBalances: { bankCents: defaultBankBefore, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 } });
defaultLedger = applyV4InvoiceSourceEvents(defaultLedger, defaultSource);
const expectedBankReceipts = defaultSource.invoices.filter(row => row.terminalOutcome === 'full_payment').reduce((sum, row) => sum + row.grossCents, 0);
const totalNet = defaultSource.invoices.reduce((sum, row) => sum + row.netCents, 0);
const totalTax = defaultSource.invoices.reduce((sum, row) => sum + row.originalRoundedSimTaxCents, 0);
assert.equal(defaultLedger.balances.bankCents, defaultBankBefore + expectedBankReceipts,
  'final default has zero bank effect; only 83 payment events increase bank');
assert.equal(defaultLedger.balances.receivableCents, 0, 'all invoices terminate and clear their gross AR');
assert.equal(defaultLedger.balances.revenueCents, totalNet, 'invoice revenue is recognized once');
assert.equal(defaultLedger.balances.receivableLossCents, defaultInvoice.grossCents, 'default loss equals the written-off gross AR');
assert.equal(defaultLedger.balances.simTaxCents, totalTax - defaultInvoice.originalRoundedSimTaxCents);
const defaultJournal = defaultLedger.journalEvents.filter(row => row.invoiceId === defaultInvoice.invoiceId);
assert.deepEqual(defaultJournal.map(row => row.type), ['customer_invoice', 'receivable_final_default', 'simtax_default_correction']);
const correction = defaultJournal.find(row => row.type === 'simtax_default_correction');
assert.equal(correction.simTaxEffectCents, -defaultInvoice.originalRoundedSimTaxCents);
assert.equal(correction.bankEffectCents, 0);
assert.equal(correction.receivableEffectCents, 0, 'SimTAX correction does not change AR a second time');
assert.equal(correction.statutoryVatEffect, 'none');
assert.equal(defaultJournal.filter(row => row.type === 'simtax_default_correction').length, 1);
assert.deepEqual(replayV4T0136FinanceLedger(defaultLedger).balances, defaultLedger.balances);
const closedThroughSource = advanceThrough(defaultSource, '2027-02-26');
const periodLedger = applyV4InvoiceSourceEvents(defaultLedger, closedThroughSource);
const rollforward = buildV4T0136FinancePeriodRollforward(periodLedger, {
  openingPeriod: '2027-01', invoiceSource: closedThroughSource,
});
assert.equal(rollforward.completeGeneralLedger, false, 'period rollforward is not a complete GL close');
assert.equal(rollforward.periods.length, 2);
assert.equal(rollforward.periods[0].period, '2027-01');
assert.equal(rollforward.periods[1].period, '2027-02');
assert.equal(rollforward.periods[1].simTaxDefaultCorrectionCents, -defaultInvoice.originalRoundedSimTaxCents,
  'D-0225 correction is in the saved default-date month');
assert.deepEqual(rollforward.closingBalances, periodLedger.balances,
  'period closing balances roll forward to replay-validated ledger balances');
assert.throws(() => buildV4T0136FinancePeriodRollforward(periodLedger, {
  openingPeriod: '2027-01', invoiceSource: { ...closedThroughSource, lastProcessedThroughDate: '2027-02-25' },
}), /letzten Arbeitstag/);
assert.throws(() => buildV4T0136FinancePeriodRollforward(periodLedger, {
  openingPeriod: '2027-01', invoiceSource: createV4InvoiceSource({
    runId: `${RUN}|other`, startDate: '2027-01-01', customerProfilesById: { C1: 'frequently_late' },
  }),
}), /andere Läufe|angewendete Rechnungsquelle/);

// Fail-closed cases and no-mutation assertions.
const beforeRejected = deepClone(defaultLedger);
const alteredSource = deepClone(defaultSource);
alteredSource.events.find(row => row.type === 'receivable_final_default').amountCents += 1;
assert.throws(() => applyV4InvoiceSourceEvents(defaultLedger, alteredSource), /ungültig|verändert|Brutto|Vollausfall/i);
assert.deepEqual(defaultLedger, beforeRejected, 'rejected source does not mutate existing finance state');
const duplicateSource = deepClone(defaultSource);
duplicateSource.events.push(deepClone(duplicateSource.events.at(-1)));
assert.throws(() => applyV4InvoiceSourceEvents(defaultLedger, duplicateSource), /Zähler|doppelt|Sequenz|ungültig/i);
assert.deepEqual(defaultLedger, beforeRejected, 'duplicate source event has no partial effect');
assert.throws(() => applyV4InvoiceSourceEvents(defaultLedger, paidSource), /verschiedenen Läufen/);

console.log('V4 T-0136 Finance Ledger PASS: D-0225 period rollforward, cents, full payment/default, one SimTAX reversal, idempotency, replay, and fail-closed no-mutation.');

