import assert from 'node:assert/strict';
import {
  createV4D0225Ledger,
  postV4Invoice,
  postV4CustomerReceipt,
  postV4FinalFullDefault,
  replayV4D0225Ledger,
  closeV4D0225Month,
  createV4D0225Save,
  restoreV4D0225Save,
} from './v4-d0225-receivable-ledger.js';

const runId = 'V4|d0225-fixture|seed-01|2027-01-01';
const defaultEventId = `${runId}|default|DEF-001`;
const invoice = { invoiceId: 'INV-001', sourceRef: 'fixture:invoice:001', invoiceDate: '2027-01-29', dueDate: '2027-02-12', netCents: 10001, simTaxCents: 1900, grossCents: 11901 };
let ledger = createV4D0225Ledger({ runId });
ledger = postV4Invoice(ledger, invoice);
assert.deepEqual(ledger.balances, { receivableCents: 11901, revenueCents: 10001, receivableLossCents: 0, simTaxCents: 1900 });
assert.equal(ledger.events[0].statutoryVatCents, null, 'SimTAX does not create statutory VAT');

const receiptRun = postV4Invoice(createV4D0225Ledger({ runId }), invoice);
const received = postV4CustomerReceipt(receiptRun, { receiptId: 'R-001', sourceRef: 'fixture:receipt:001', invoiceId: 'INV-001', amountCents: 11901, receiptDate: '2027-02-10' });
assert.equal(received.balances.receivableCents, 0);
assert.equal(received.balances.revenueCents, 10001, 'receipt does not recognize revenue a second time');
assert.equal(received.balances.simTaxCents, 1900);
assert.throws(() => postV4FinalFullDefault(received, { defaultEventId, sourceRef: 'fixture:default:001', invoiceId: 'INV-001', effectiveDate: '2027-02-12' }), /endgültig ausgefallene|Vollausfall/);
const partial = postV4CustomerReceipt(receiptRun, { receiptId: 'R-PART', sourceRef: 'fixture:receipt:partial', invoiceId: 'INV-001', amountCents: 1, receiptDate: '2027-02-10' });
assert.throws(() => postV4FinalFullDefault(partial, { defaultEventId: `${runId}|default|DEF-PART`, sourceRef: 'fixture:default:partial', invoiceId: 'INV-001', effectiveDate: '2027-02-12' }), /Teil- oder Restforderungsausfälle/);

let janClosed = await closeV4D0225Month(ledger, '2027-01');
assert.equal(janClosed.periodCloseBalances['2027-01'].receivableCents, 11901, 'January close preserves open AR before February default');
ledger = janClosed;
ledger = postV4FinalFullDefault(ledger, { defaultEventId, sourceRef: 'fixture:default:001', invoiceId: 'INV-001', effectiveDate: '2027-02-12' });
assert.equal(ledger.events.length, 3);
assert.equal(ledger.events[1].type, 'final_full_receivable_writeoff');
assert.equal(ledger.events[1].amountCents, 11901);
assert.equal(ledger.events[1].effectiveDate, '2027-02-12');
assert.equal(ledger.events[2].type, 'simtax_default_correction');
assert.equal(ledger.events[2].amountCents, -1900, 'reverses full originally rounded SimTAX amount');
assert.equal(ledger.events[2].period, '2027-02', 'correction uses the saved default event period');
assert.equal(ledger.events[2].statutoryVatEffect, 'none');
assert.deepEqual(ledger.balances, { receivableCents: 0, revenueCents: 10001, receivableLossCents: 11901, simTaxCents: 0 });
assert.equal(replayV4D0225Ledger(ledger).balances.receivableCents, 0);
assert.throws(() => postV4FinalFullDefault(ledger, { defaultEventId, sourceRef: 'fixture:default:001', invoiceId: 'INV-001', effectiveDate: '2027-02-12' }), /bereits angewendet/);

assert.ok(ledger.closedPeriods.includes('2027-01'));
let febClosed = await closeV4D0225Month(ledger, '2027-02');
assert.ok(febClosed.periodCloseFingerprints['2027-02']);
const saved = await createV4D0225Save(febClosed);
const restored = await restoreV4D0225Save(saved);
assert.deepEqual(restored.balances, febClosed.balances, 'save/restore preserves AR/result/SimTAX balances');
assert.deepEqual(replayV4D0225Ledger(restored).balances, restored.balances, 'replay reproduces saved balances');
const tampered = structuredClone(saved);
tampered.body.events[2].amountCents = -1899;
await assert.rejects(() => restoreV4D0225Save(tampered), /ungültig oder manipuliert/);

console.log('V4 D-0225 receivable ledger regressions: PASS (invoice snapshot, receipt non-duplication, full default, full SimTAX correction, period, idempotency, save/restore/replay, month-close fingerprints, tamper rejection)');
