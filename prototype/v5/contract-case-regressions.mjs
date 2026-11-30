import assert from 'node:assert/strict';
import {
  applyContractCaseEvent,
  contractCaseFixtures as fx,
  createContractCase,
  getContractCaseSummary,
  listContractCases,
} from './contract-case.mjs';

function run(state, ...events) {
  return events.reduce((current, event) => applyContractCaseEvent(current, event), state);
}

function rejected(state, event, pattern) {
  assert.throws(() => applyContractCaseEvent(state, event), pattern);
}

assert.equal(listContractCases().length, 2);

// R01: unchanged acceptance binds the exact terms; delivery and invoice evidence remain separate.
const r01Base = createContractCase('R01-01');
const r01Offered = run(r01Base, fx.R01_ISSUE);
const r01Contracted = run(r01Offered, fx.R01_ACCEPT);
assert.equal(r01Contracted.status, 'CONTRACTED');
assert.equal(r01Contracted.contract.snapshot.totalNetCents, 12000);
assert.equal(r01Contracted.contract.snapshot.quantity, 10);
assert.equal(r01Base.status, 'READY', 'Pure transition must not mutate prior state.');
const r01Delivered = run(r01Contracted, fx.R01_DELIVER);
assert.equal(r01Delivered.status, 'DELIVERED');
assert.equal(r01Delivered.acceptance, null, 'Purchase delivery is not a work acceptance.');
const r01Invoiced = run(r01Delivered, fx.R01_INVOICE);
assert.equal(r01Invoiced.status, 'INVOICE_EVIDENCE');
assert.equal(r01Invoiced.invoiceEvidence.postingStatus, 'NONPOSTING_EVIDENCE');
assert.equal(getContractCaseSummary(r01Invoiced).postingStatus, 'NONPOSTING_EVIDENCE');

// Duplicate delivery event is idempotent; conflicting reuse of the same eventId is rejected.
assert.equal(applyContractCaseEvent(r01Delivered, fx.R01_DELIVER), r01Delivered);
rejected(r01Delivered, { ...fx.R01_DELIVER, payload: { deliveryNoteId: 'LS-DIFFERENT' } }, /wiederverwendet/);

// R01: changed quantity is a counteroffer, never a contract; no price is inferred.
const r01Changed = applyContractCaseEvent(r01Offered, {
  eventId: 'R01-N01', type: 'OfferChanged', actor: 'company', date: '2027-01-19', payload: { quantity: 8 },
});
assert.equal(r01Changed.status, 'COUNTEROFFER_INCOMPLETE');
assert.equal(r01Changed.contract, null);
assert.equal(r01Changed.order, null);
assert.deepEqual(r01Changed.counteroffer.proposedTerms, { quantity: 8 });
assert.equal(Object.hasOwn(r01Changed.counteroffer.proposedTerms, 'totalNetCents'), false);
rejected(r01Changed, {
  eventId: 'R01-N01-A', type: 'CounterofferAccepted', actor: 'customer', date: '2027-01-19', payload: {},
}, /kein vollständiges Gegenangebot/);

const counterTerms = { ...fx.R01_ACCEPT.payload.acceptedSnapshot, description: 'Acht vorhandene Winkel', quantity: 8, totalNetCents: 10150 };
const counter = run(r01Changed, { eventId: 'R01-N01-C', type: 'CounterofferIssued', actor: 'company', date: '2027-01-19',
  payload: { offerId: 'A-001-G', validThrough: '2027-01-20', snapshot: counterTerms } });
assert.equal(counter.contract, null);
const counterAccept = { eventId: 'R01-N01-OK', type: 'CounterofferAccepted', actor: 'customer', date: '2027-01-20',
  payload: { acceptedSnapshot: counterTerms } };
rejected(counter, { ...counterAccept, date: '2027-01-21' }, /abgelaufen/);
const agreedCounter = run(counter, counterAccept);
assert.deepEqual(agreedCounter.contract.snapshot, counterTerms);
rejected(agreedCounter, { ...fx.R01_ACCEPT, eventId: 'R01-C-EDIT' }, /offenes Angebot/);
const shippedCounter = run(agreedCounter, fx.R01_DELIVER);
rejected(shippedCounter, fx.R01_INVOICE, /vereinbarten Nettobetrag/);
assert.equal(run(shippedCounter, { ...fx.R01_INVOICE, payload: { ...fx.R01_INVOICE.payload, totalNetCents: 10150 } })
  .invoiceEvidence.totalNetCents, 10150);

// R01: expiry blocks acceptance and wrong actor cannot bind the contract.
rejected(r01Offered, {
  ...fx.R01_ACCEPT, eventId: 'R01-N02', date: '2027-01-21',
}, /abgelaufen/);
rejected(r01Offered, { ...fx.R01_ACCEPT, eventId: 'R01-N03', actor: 'customer' }, /Empfänger/);
rejected(r01Offered, {
  ...fx.R01_ACCEPT, eventId: 'R01-N04', payload: { acceptedSnapshot: { ...fx.R01_ACCEPT.payload.acceptedSnapshot, quantity: 8 } },
}, /Gegenangebot/);
const r01Expired = applyContractCaseEvent(r01Offered, {
  eventId: 'R01-N05', type: 'OfferExpired', actor: 'system', date: '2027-01-21', payload: {},
});
assert.equal(r01Expired.status, 'EXPIRED');
rejected(r01Expired, fx.R01_ACCEPT, /kein offenes Angebot/);

// The bound contract and event log own their copies of caller-provided data.
const mutableAccept = {
  ...fx.R01_ACCEPT,
  eventId: 'R01-IMMUTABLE',
  payload: { acceptedSnapshot: { ...fx.R01_ACCEPT.payload.acceptedSnapshot } },
};
const immutableRun = run(r01Offered, mutableAccept);
mutableAccept.payload.acceptedSnapshot.quantity = 999;
assert.equal(immutableRun.contract.snapshot.quantity, 10);
assert.equal(immutableRun.events.at(-1).payload.acceptedSnapshot.quantity, 10);

// R02: the customer accepts, the company presents work, and only the customer can accept it.
const r02Offered = run(createContractCase('R02-01'), fx.R02_ISSUE);
const r02Contracted = run(r02Offered, fx.R02_ACCEPT_OFFER);
assert.equal(r02Contracted.status, 'CONTRACTED');
const r02Presented = run(r02Contracted, fx.R02_COMPLETE);
assert.equal(r02Presented.status, 'WORK_PRESENTED');
rejected(r02Presented, { ...fx.R02_ACCEPT, eventId: 'R02-N01', actor: 'company' }, /Besteller/);
rejected(r02Presented, {
  ...fx.R02_ACCEPT, eventId: 'R02-N02', payload: { ...fx.R02_ACCEPT.payload, testEvidenceId: 'MISSING' },
}, /Funktionstestbeleg/);
const r02Accepted = run(r02Presented, fx.R02_ACCEPT);
assert.equal(r02Accepted.status, 'ACCEPTED');
assert.equal(r02Accepted.acceptance.actor, 'customer');
const r02Invoiced = run(r02Accepted, fx.R02_INVOICE);
assert.equal(r02Invoiced.invoiceEvidence.acceptanceEvidenceId, 'AB-R02-01');
assert.equal(r02Invoiced.invoiceEvidence.totalNetCents, 30000);
assert.equal(r02Invoiced.invoiceEvidence.postingStatus, 'NONPOSTING_EVIDENCE');

// No invoice evidence before delivery/acceptance; no unsupported event types.
rejected(r01Contracted, fx.R01_INVOICE, /fehlen die erforderlichen/);
rejected(r02Contracted, fx.R02_INVOICE, /fehlen die erforderlichen/);
rejected(r02Accepted, {
  eventId: 'R02-N03', type: 'AcceptanceRecorded', actor: 'company', date: '2027-01-22', payload: {},
}, /kein R02-Werk/);

console.log('V5 R01/R02 contract case core: PASS (acceptance, counteroffer, expiry, role, evidence, nonposting, immutability, replay)');
