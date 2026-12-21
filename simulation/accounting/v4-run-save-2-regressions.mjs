import assert from 'node:assert/strict';
import { projectV4CustomerJournal } from './v4-t0136-journal.js';
import {
  createV4InvoiceSource,
  issueV4InvoiceSource,
  advanceV4InvoiceSource,
  V4_INVOICE_SOURCE_ONLINE_VERSION,
} from './v4-run-invoice-source.js';
import {
  createV4MacroRun,
  openV4MacroDay,
  closeV4MacroDay,
  createV4MacroSaveInput,
} from './v4-run-kernel.js';
import {
  createV4T0136FinanceLedger,
  applyV4InvoiceSourceEvents,
} from './v4-t0136-finance-ledger.js';
import {
  fingerprintV4Json,
} from './v4-run-save.js';
import {
  createV4T0136OpeningEvidence,
  createV4T0136RunSave2Envelope,
  restoreV4T0136RunSave2,
} from './v4-run-save-2.js';

const RUN = 'V4|save2-regression|seed-01|2027-01-01';
const clone = value => structuredClone(value);
const nextWorkday = date => {
  let result = new Date(`${date}T12:00:00Z`);
  do { result.setUTCDate(result.getUTCDate() + 1); } while ([0, 6].includes(result.getUTCDay()));
  return result.toISOString().slice(0, 10);
};
const advanceTo = (source, date) => {
  while (source.lastProcessedThroughDate < date) source = advanceV4InvoiceSource(source, nextWorkday(source.lastProcessedThroughDate));
  return source;
};

// Generate a deterministic default case: the 84th frequently-late invoice
// reaches the fixed 12/1000 default quota. Every invoice has the same payment
// date so the case isolates SAVE-2 binding and terminal exclusivity.
let source = createV4InvoiceSource({ runId: RUN, startDate: '2027-01-01', customerProfilesById: { C1: 'frequently_late' } });
source = advanceV4InvoiceSource(source, '2027-01-01');
for (let index = 1; index <= 84; index++) {
  const netCents = 10000 + index;
  const taxCents = Math.round(netCents * 0.19);
  source = issueV4InvoiceSource(source, {
    invoiceId: `INV-${String(index).padStart(3, '0')}`,
    orderId: `ORD-${String(index).padStart(3, '0')}`,
    sourceRef: `fixture:invoice:${index}`,
    customerId: 'C1',
    invoiceDate: '2027-01-01',
    netCents,
    originalRoundedSimTaxCents: taxCents,
    grossCents: netCents + taxCents,
    roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
  }, { drawUint32: () => 0 });
}
const terminalDate = source.invoices.at(-1).paymentDate;
source = advanceTo(source, terminalDate);
assert.equal(source.invoices.at(-1).terminalOutcome, 'final_full_default');
assert.equal(source.events.filter(event => event.type === 'simtax_default_correction').length, 1);

let macro = createV4MacroRun({ scenarioId: 'save2-regression', seed: 'seed-01' });
while (macro.runState.currentDate <= source.lastProcessedThroughDate) {
  macro = await openV4MacroDay(macro);
  macro = await closeV4MacroDay(macro);
}
assert.equal(macro.runState.lastClosedDate, source.lastProcessedThroughDate);

// D-0233 adopts D-0180 as the V4 monetary opening: €10,000 bank. Equity is
// part of the approved scenario opening but remains outside this subledger.
const balances = { bankCents: 1000000, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 };
const financeOpening = await createV4T0136OpeningEvidence({
  runId: RUN,
  effectiveDate: '2027-01-01',
  balances,
  sourceRefsByBalance: { bankCents: 'decision-log:D-0233' },
});
assert.equal(financeOpening.balances.bankCents, 1000000);
assert.equal(financeOpening.sourceRefsByBalance.bankCents, 'decision-log:D-0233');
let financeLedger = createV4T0136FinanceLedger({
  runId: RUN,
  openingFingerprint: financeOpening.fingerprint,
  openingBalances: balances,
});
financeLedger = applyV4InvoiceSourceEvents(financeLedger, source);

const input = () => ({
  macroRunInput: createV4MacroSaveInput(macro),
  invoiceSource: clone(source),
  financeOpening: clone(financeOpening),
  financeLedger: clone(financeLedger),
});
const envelope = await createV4T0136RunSave2Envelope(input());
const serialized = JSON.stringify(envelope);
const restored = await restoreV4T0136RunSave2(serialized);
assert.equal(restored.invoiceSource.events.length, source.events.length);
assert.equal(restored.financeLedger.lastAppliedSourceSequence, source.events.length);
assert.deepEqual(restored.financeLedger.balances, financeLedger.balances);
const customerJournal = projectV4CustomerJournal(financeLedger);
assert.deepEqual(projectV4CustomerJournal(restored.financeLedger), customerJournal);
assert.equal(new Set(customerJournal.map(row => row.sourceEventId)).size, customerJournal.length);
assert.ok(customerJournal.every(row => row.debitCents === row.creditCents && row.period === row.date.slice(0, 7)));
const correction = customerJournal.find(row => row.type === 'simtax_default_correction');
assert.deepEqual(correction.lines, [
  { account: 'SimTAX', debitCents: 1916, creditCents: 0 },
  { account: 'Forderungsausfall', debitCents: 0, creditCents: 1916 },
]);
assert.equal(restored.financeLedger.invoices.at(-1).terminalOutcome, 'final_default');
assert.equal(restored.financeLedger.invoices.at(-1).simTaxCorrectionEventId, `${RUN}|simtax_default_correction|INV-084`);
assert.deepEqual(await restoreV4T0136RunSave2(serialized), restored, 'repeat restore/replay is deterministic and idempotent');

async function resign(candidate) {
  const integrity = candidate.integrity;
  integrity.macroEnvelopeFingerprint = await fingerprintV4Json(candidate.macroEnvelope);
  integrity.invoiceSourceFingerprint = await fingerprintV4Json(candidate.invoiceSource);
  integrity.financeOpeningFingerprint = await fingerprintV4Json(candidate.financeOpening);
  integrity.financeLedgerFingerprint = await fingerprintV4Json(candidate.financeLedger);
  integrity.financeSnapshotMetaFingerprint = await fingerprintV4Json(candidate.financeSnapshotMeta);
  integrity.eventIndexFingerprint = await fingerprintV4Json(candidate.eventIndex);
  const hashEnvelope = { ...candidate, integrity: { ...integrity } };
  delete hashEnvelope.integrity.envelopeFingerprint;
  integrity.envelopeFingerprint = await fingerprintV4Json(hashEnvelope);
  return candidate;
}
async function rejectSemanticMutation(mutator, pattern) {
  const candidate = clone(envelope);
  mutator(candidate);
  await resign(candidate);
  const before = clone(candidate);
  await assert.rejects(restoreV4T0136RunSave2(candidate), pattern);
  assert.deepEqual(candidate, before, 'failed restore leaves caller-provided save untouched');
}
async function rejectResignedOpeningMutation(mutator) {
  const candidate = clone(envelope);
  const priorBalances = clone(candidate.financeOpening.balances);
  mutator(candidate.financeOpening);
  const opening = candidate.financeOpening;
  const openingBody = {
    runId: opening.runId,
    financeModelVersion: opening.financeModelVersion,
    effectiveDate: opening.effectiveDate,
    balances: opening.balances,
    sourceRefsByBalance: opening.sourceRefsByBalance,
  };
  opening.fingerprint = await fingerprintV4Json(openingBody);
  candidate.financeLedger.openingFingerprint = opening.fingerprint;
  candidate.financeLedger.openingBalances = clone(opening.balances);
  for (const key of Object.keys(opening.balances)) {
    candidate.financeLedger.balances[key] += opening.balances[key] - priorBalances[key];
  }
  candidate.financeSnapshotMeta.openingFingerprint = opening.fingerprint;
  candidate.financeSnapshotMeta.balancesFingerprint = await fingerprintV4Json(candidate.financeLedger.balances);
  await resign(candidate);
  const before = clone(candidate);
  await assert.rejects(restoreV4T0136RunSave2(candidate), /D-0233/);
  assert.deepEqual(candidate, before, 'D-0233 mismatch fails closed without mutating a re-signed candidate');
}

// Hash-only tampering is rejected before a candidate state is exposed.
const tampered = clone(envelope);
tampered.financeLedger.balances.bankCents += 1;
const tamperedBefore = clone(tampered);
await assert.rejects(restoreV4T0136RunSave2(tampered), /Integritätsprüfung|Finanzsalden/);
assert.deepEqual(tampered, tamperedBefore);

await rejectSemanticMutation(candidate => { candidate.invoiceSource.events[0].sequence += 1; }, /Quellereignis|Sequenz|Reihenfolge|ungültig/);
await rejectSemanticMutation(candidate => { candidate.invoiceSource.events.push(clone(candidate.invoiceSource.events.at(-1))); }, /Zähler|Tagescursor|doppelt|Quellereignis|Sequenz|ungültig/);
await rejectSemanticMutation(candidate => { candidate.invoiceSource.events.reverse(); }, /Quellereignis|Sequenz|Reihenfolge|Rechnung|ungültig/);
await rejectSemanticMutation(candidate => { candidate.invoiceSource.events.find(event => event.type === 'customer_full_payment_received').effectiveDate = '2027-01-01'; }, /Quellereignisse|Zahlung|Datum|ungültig|terminalen Ausgang/);
await rejectSemanticMutation(candidate => { candidate.invoiceSource.events.find(event => event.type === 'receivable_final_default').amountCents += 1; }, /Quellereignisse|Cent|Brutto|Ausfall|SimTAX|ungültig/);
await rejectSemanticMutation(candidate => { candidate.invoiceSource.runId = 'V4|other|seed|2027-01-01'; }, /Run|Lauf|Identität|ungültig/);
await rejectSemanticMutation(candidate => { candidate.financeLedger.sourceEvents.pop(); }, /Cursor|Quellquelle|übernommen|Replay|ungültig|Quellereignis|Rechnungsquellen-Eventcursor/);
await rejectSemanticMutation(candidate => { candidate.financeOpening.balances.bankCents += 1; }, /Opening|Eröffnung|Fingerprint|Finanzledger/);
await rejectResignedOpeningMutation(opening => { opening.effectiveDate = '2026-12-31'; });
await rejectResignedOpeningMutation(opening => { opening.balances.bankCents += 1; });
await rejectResignedOpeningMutation(opening => {
  opening.balances.receivableCents = 1;
  opening.sourceRefsByBalance.receivableCents = 'decision-log:D-0233';
});
await rejectResignedOpeningMutation(opening => { opening.sourceRefsByBalance.bankCents = 'decision-log:D-0180'; });

// The whole commercial/source/finance envelope is immutable on a failed
// partial restore, including after a valid envelope was already restored.
const partial = clone(envelope);
partial.financeLedger.sourceEvents = partial.financeLedger.sourceEvents.slice(0, -1);
partial.financeLedger.lastAppliedSourceSequence -= 1;
partial.financeLedger.journalEvents.pop();
partial.financeLedger.invoices.at(-1).simTaxCorrectionEventId = null;
await resign(partial);
const partialBefore = clone(partial);
await assert.rejects(restoreV4T0136RunSave2(partial), /Cursor|Quelle|Replay|Finanzsalden|Opening|Rechnungsquellen-Eventcursor/);
assert.deepEqual(partial, partialBefore, 'partial finance prefix cannot partially restore or mutate input');

// The accepted caller snapshots also remain byte-equivalent after both
// successful and failed restore attempts.
assert.deepEqual(await restoreV4T0136RunSave2(envelope), restored);

// An imbalance accumulates frequent-category quota debt. V2 places one
// default and keeps neighboring invoices payable. V1 retains both defaults.
for (const version of [source.version, V4_INVOICE_SOURCE_ONLINE_VERSION]) {
  let imbalanced = createV4InvoiceSource({ runId: RUN, version,
    customerProfilesById: { timely: 'on_time', late: 'frequently_late' } });
  imbalanced = advanceV4InvoiceSource(imbalanced, '2027-01-01');
  for (let rank = 1; rank <= 170; rank++) {
    imbalanced = issueV4InvoiceSource(imbalanced, {
      invoiceId: `MIX-${rank}`, orderId: `ORD-MIX-${rank}`, sourceRef: `fixture:mix:${rank}`,
      customerId: rank <= 167 ? 'timely' : 'late', invoiceDate: '2027-01-01',
      netCents: 10000, originalRoundedSimTaxCents: 1900, grossCents: 11900,
      roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
    }, { drawUint32: () => 0 });
  }
  const online = version === V4_INVOICE_SOURCE_ONLINE_VERSION;
  assert.deepEqual(imbalanced.invoices.filter(row => row.terminalOutcome === 'final_full_default').map(row => row.sequence),
    online ? [168] : [168, 169]);
  assert.equal(imbalanced.unplacedDefaultCountByCategory.frequently_late, online ? 1 : 0);
  imbalanced = advanceTo(imbalanced, source.lastProcessedThroughDate);
  const paid = imbalanced.events.find(event => event.invoiceId === 'MIX-170' && event.type === 'customer_full_payment_received');
  assert.equal(paid.effectiveDate, imbalanced.invoices.at(-1).paymentDate);
  const mixedEnvelope = await createV4T0136RunSave2Envelope({
    ...input(), invoiceSource: imbalanced, financeLedger: applyV4InvoiceSourceEvents(
      createV4T0136FinanceLedger({ runId: RUN, openingFingerprint: financeOpening.fingerprint, openingBalances: balances }), imbalanced),
  });
  const mixedRestored = await restoreV4T0136RunSave2(JSON.stringify(mixedEnvelope));
  assert.equal(mixedEnvelope.versions.invoiceSource, version);
  assert.deepEqual(mixedRestored.invoiceSource, imbalanced);
  if (online) {
    const wronglyVersioned = clone(mixedEnvelope);
    wronglyVersioned.versions.invoiceSource = source.version;
    await assert.rejects(restoreV4T0136RunSave2(wronglyVersioned), /Subvertragversion/);
    wronglyVersioned.invoiceSource.version = source.version;
    await resign(wronglyVersioned);
    await assert.rejects(restoreV4T0136RunSave2(wronglyVersioned), /gespeicherten Regelversion/);

    let resumed = mixedRestored.invoiceSource;
    for (let rank = 171; rank <= 251; rank++) {
      resumed = issueV4InvoiceSource(resumed, {
        invoiceId: `MIX-${rank}`, orderId: `ORD-MIX-${rank}`, sourceRef: `fixture:mix:${rank}`,
        customerId: rank === 251 ? 'late' : 'timely', invoiceDate: resumed.lastProcessedThroughDate,
        netCents: 10000, originalRoundedSimTaxCents: 1900, grossCents: 11900,
        roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
      }, { drawUint32: () => 0 });
    }
    assert.deepEqual(resumed.invoices.filter(row => row.terminalOutcome === 'final_full_default').map(row => row.sequence), [168, 251]);
    assert.deepEqual(resumed.events.find(event => event.eventId === paid.eventId), paid);
  }
}
console.log('V4 RUN SAVE 2 regression PASS: source and opening bindings, save/restore replay, duplicate/out-of-order/gap/date/cents/cross-run mutations, hash tamper, terminal exclusivity, and no-mutation partial restore.');
