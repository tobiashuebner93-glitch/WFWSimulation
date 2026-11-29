import assert from 'node:assert/strict';
import {
  advanceV4InvoiceSource,
  assertV4InvoiceSource,
  calculateV4InvoiceDueDate,
  createV4InvoiceSource,
  issueV4InvoiceSource,
} from './v4-run-invoice-source.js';

const addDay = date => new Date(Date.parse(`${date}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
const isWorkday = date => ![0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
const nextWorkdayAfter = date => {
  let result = addDay(date);
  while (!isWorkday(result)) result = addDay(result);
  return result;
};
const advanceTo = (state, targetDate) => {
  let nextDate = nextWorkdayAfter(state.lastProcessedThroughDate);
  while (nextDate <= targetDate) {
    state = advanceV4InvoiceSource(state, nextDate);
    nextDate = nextWorkdayAfter(nextDate);
  }
  return state;
};
const newRun = (scenarioId, startDate, profiles) => createV4InvoiceSource({
  runId: `V4|${scenarioId}|seed-ignored|${startDate}`,
  startDate,
  customerProfilesById: profiles,
});
const invoiceInput = (invoiceId, customerId, invoiceDate) => ({
  invoiceId,
  orderId: `order-${invoiceId}`,
  sourceRef: `source-${invoiceId}`,
  customerId,
  invoiceDate,
  netCents: 10_000,
  originalRoundedSimTaxCents: 1_900,
  grossCents: 11_900,
  roundingRuleId: 'D-0166-position-cent-half-up',
});
const issueToday = (state, invoiceId, customerId, drawUint32 = () => 0) => issueV4InvoiceSource(state, invoiceInput(invoiceId, customerId, state.lastProcessedThroughDate), { drawUint32 });
const assertThrows = fn => assert.throws(fn, TypeError);

assert.equal(calculateV4InvoiceDueDate('2027-01-01'), '2027-01-14', 'invoice day is day one of 14 calendar days');
assert.equal(calculateV4InvoiceDueDate('2027-01-18'), '2027-02-01', 'weekend due date shifts to next workday');

let punctual = newRun('punctual', '2027-01-01', { c1: 'on_time' });
punctual = advanceV4InvoiceSource(punctual, '2027-01-01');
punctual = issueToday(punctual, 'I-PUNCTUAL', 'c1');
assert.equal(punctual.invoices[0].paymentDate, '2027-01-14');
punctual = advanceTo(punctual, '2027-01-14');
assert.equal(punctual.events.filter(event => event.type === 'customer_full_payment_received').length, 1);
assert.equal(punctual.events.filter(event => event.type === 'receivable_final_default').length, 0);
assert.equal(assertV4InvoiceSource(punctual), true);

let occasionalMin = newRun('occasional-min', '2027-01-01', { c1: 'occasionally_late' });
occasionalMin = advanceV4InvoiceSource(occasionalMin, '2027-01-01');
occasionalMin = issueToday(occasionalMin, 'I-OCC-MIN', 'c1', () => 0);
assert.equal(occasionalMin.invoices[0].paymentDelayDays, 12);
assert.equal(occasionalMin.invoices[0].paymentDate, '2027-01-26');

let occasionalMax = newRun('occasional-max', '2027-01-01', { c1: 'occasionally_late' });
occasionalMax = advanceV4InvoiceSource(occasionalMax, '2027-01-01');
occasionalMax = issueToday(occasionalMax, 'I-OCC-MAX', 'c1', () => 8);
assert.equal(occasionalMax.invoices[0].paymentDelayDays, 20);

let frequentMin = newRun('frequent-min', '2027-01-01', { c1: 'frequently_late' });
frequentMin = advanceV4InvoiceSource(frequentMin, '2027-01-01');
frequentMin = issueToday(frequentMin, 'I-FREQ-MIN', 'c1', () => 0);
assert.equal(frequentMin.invoices[0].paymentDelayDays, 14);

let frequentMax = newRun('frequent-max', '2027-01-01', { c1: 'frequently_late' });
frequentMax = advanceV4InvoiceSource(frequentMax, '2027-01-01');
frequentMax = issueToday(frequentMax, 'I-FREQ-MAX', 'c1', () => 16);
assert.equal(frequentMax.invoices[0].paymentDelayDays, 30);

let weekendPayment = newRun('weekend-payment', '2027-01-18', { c1: 'occasionally_late' });
weekendPayment = advanceV4InvoiceSource(weekendPayment, '2027-01-18');
weekendPayment = issueToday(weekendPayment, 'I-WEEKEND', 'c1', () => 0);
assert.equal(weekendPayment.invoices[0].dueDate, '2027-02-01');
assert.equal(weekendPayment.invoices[0].paymentDate, '2027-02-13', 'actual profile payment date remains calendar-based');
weekendPayment = advanceTo(weekendPayment, '2027-02-15');
const weekendReceipt = weekendPayment.events.find(event => event.type === 'customer_full_payment_received');
assert.equal(weekendReceipt.effectiveDate, '2027-02-13');
assert.equal(weekendReceipt.processedOnDate, '2027-02-15');
assert.equal(weekendReceipt.period, '2027-02');

let quotaRun = newRun('quota-1000', '2027-01-01', {
  frequent: 'frequently_late',
  occasional: 'occasionally_late',
  punctual: 'on_time',
});
quotaRun = advanceV4InvoiceSource(quotaRun, '2027-01-01');
for (let index = 0; index < 1000; index++) {
  const profile = ['frequent', 'occasional', 'punctual'][index % 3];
  quotaRun = issueToday(quotaRun, `I-${String(index + 1).padStart(4, '0')}`, profile, () => 0);
}
assert.deepEqual(quotaRun.targetDefaultCountByCategory, { on_time: 2, occasionally_late: 6, frequently_late: 12 });
assert.deepEqual(quotaRun.placedDefaultCountByCategory, { on_time: 1, occasionally_late: 5, frequently_late: 12 });
assert.deepEqual(quotaRun.unplacedDefaultCountByCategory, { on_time: 1, occasionally_late: 1, frequently_late: 0 });
for (let index = 1000; index < 1003; index++) {
  const profile = ['frequent', 'occasional', 'punctual'][index % 3];
  quotaRun = issueToday(quotaRun, `I-${String(index + 1).padStart(4, '0')}`, profile, () => 0);
}
assert.deepEqual(quotaRun.placedDefaultCountByCategory, { on_time: 2, occasionally_late: 6, frequently_late: 12 });
assert.deepEqual(quotaRun.unplacedDefaultCountByCategory, { on_time: 0, occasionally_late: 0, frequently_late: 0 });
quotaRun = advanceTo(quotaRun, '2027-02-15');
assert.equal(quotaRun.events.filter(event => event.type === 'receivable_final_default').length, 20);
assert.equal(quotaRun.events.filter(event => event.type === 'simtax_default_correction').length, 20);
assert.equal(quotaRun.events.filter(event => event.type === 'customer_full_payment_received').length, 983);
for (const invoice of quotaRun.invoices) {
  const terminal = quotaRun.events.filter(event => event.invoiceId === invoice.invoiceId
    && ['customer_full_payment_received', 'receivable_final_default'].includes(event.type));
  assert.equal(terminal.length, 1, `exactly one terminal event for ${invoice.invoiceId}`);
  assert.equal(terminal[0].effectiveDate, invoice.paymentDate);
  assert.equal(terminal[0].amountCents, invoice.grossCents);
}
assert.equal(assertV4InvoiceSource(quotaRun), true);

const mutatedDay = structuredClone(quotaRun);
mutatedDay.invoices[0].paymentDate = '2027-03-01';
assertThrows(() => assertV4InvoiceSource(mutatedDay));
const mutatedInvoiceEvidence = structuredClone(quotaRun);
mutatedInvoiceEvidence.events.find(event => event.type === 'invoice_issued').netCents += 1;
assertThrows(() => assertV4InvoiceSource(mutatedInvoiceEvidence));
const mutatedOutcome = structuredClone(quotaRun);
mutatedOutcome.events.push({ ...mutatedOutcome.events.find(event => event.type === 'customer_full_payment_received'),
  eventId: 'tampered', idempotencyKey: 'tampered', sequence: mutatedOutcome.nextEventSequence });
mutatedOutcome.nextEventSequence += 1;
assertThrows(() => assertV4InvoiceSource(mutatedOutcome));
let missingProfile = newRun('missing-profile', '2027-01-01', {});
missingProfile = advanceV4InvoiceSource(missingProfile, '2027-01-01');
assertThrows(() => issueToday(missingProfile, 'I-NO-PROFILE', 'missing'));
const skippedDay = newRun('skip-day', '2027-01-01', {});
assertThrows(() => advanceV4InvoiceSource(skippedDay, '2027-01-04'));

console.log('V4 invoice source regressions: PASS');

