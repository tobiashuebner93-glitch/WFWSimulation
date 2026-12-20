import assert from 'node:assert/strict';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';
import { projectV4WorkshopPayments } from './v4-t0136-workshop-payments.js';

const runId = 'V4|workshop-payments';
const startDate = '2027-01-01';
const throughDate = '2027-02-05';
const workshopJournal = projectV4WorkshopJournal({ runId, throughDate,
  babRecords: [{ type: 'cost', fields: { sourceRef: 'WK-20', date: '2027-01-29', amountCents: 2000 } }],
  babRecordedDates: ['2027-02-01'],
});
const supplierPayment = { runId, id: 'ZA-ER-1', invoiceId: 'ER-1', type: 'supplier_payment',
  date: '2027-02-01', amountCents: 4000 };
const receipt = { runId, journalEventId: 'CUSTOMER-1', type: 'customer_full_payment_received',
  effectiveDate: '2027-02-01', processedOnDate: '2027-02-01', bankEffectCents: 1000 };
const payment = { sourceRef: 'WK-20', date: '2027-02-01' };
const input = { runId, startDate, throughDate, openingBankCents: 5000,
  customerJournal: [receipt], supplierPaymentEvents: [supplierPayment], workshopJournal, workshopPayments: [payment] };

const projection = projectV4WorkshopPayments(input);
assert.deepEqual(projection, {
  bankCents: 0,
  postings: [{ runId, source: 'workshop', sourceEventId: 'werkstattzahlung:WK-20', sourceRef: 'WK-20',
    date: '2027-02-01', lines: [
      { account: 'Werkstattverbindlichkeiten', debitCents: 2000, creditCents: 0 },
      { account: 'Bank', debitCents: 0, creditCents: 2000 },
    ] }],
});
assert.deepEqual(projectV4WorkshopPayments(structuredClone(input)), projection);
assert.throws(() => projectV4WorkshopPayments({ ...input, customerJournal: [{ ...receipt, processedOnDate: '2027-02-02' }] }),
  /Guthaben/i);
assert.throws(() => projectV4WorkshopPayments({ ...input, workshopPayments: [payment, payment] }), /eindeutigen Beleg/);
assert.throws(() => projectV4WorkshopPayments({ ...input, workshopPayments: [{ ...payment, date: '2027-01-29' }] }),
  /offenen Beleg/);
assert.throws(() => projectV4WorkshopPayments({ ...input, workshopPayments: [{ ...payment, amountCents: 1 }] }),
  /offenen Beleg/);
assert.throws(() => projectV4WorkshopPayments({ ...input, customerJournal: [receipt, receipt] }), /eindeutigen Beleg/);
assert.throws(() => projectV4WorkshopPayments({ ...input,
  supplierPaymentEvents: [supplierPayment, { ...supplierPayment, date: '2027-02-02' }] }), /eindeutigen Beleg/);
assert.throws(() => projectV4WorkshopPayments({ ...input, openingBankCents: 3999,
  supplierPaymentEvents: [{ ...supplierPayment, date: '2027-01-29' }],
  customerJournal: [{ ...receipt, bankEffectCents: 2001 }] }), /Guthaben/i);
assert.equal(projectV4WorkshopPayments({ ...input, workshopPayments: [] }).bankCents, 2000);
console.log('V4 workshop payments: shared liquidity, dated settlement, replay and rejection checks PASS');
