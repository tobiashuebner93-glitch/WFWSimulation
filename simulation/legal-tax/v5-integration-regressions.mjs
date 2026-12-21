import assert from 'node:assert/strict';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';
import { contractCaseFixtures as contractFixtures } from './contract-case.mjs';
import { projectContractVat } from './contract-vat-session.mjs';
import { projectVatCaseEvents, restoreVatCase, saveVatCase } from './vat-case-session.mjs';
import { projectLegalCaseEvents, restoreLegalCase, saveLegalCase } from './legal-case-session.mjs';

const openingBankCents = 1_000_000;
async function exportCase(options, events) {
  return encodeV5CaseSave({ caseId: options.caseId, rulesVersion: options.rulesVersion, events }, options);
}

async function resign(text, change) {
  const { integrityFingerprint: _, ...payload } = JSON.parse(text);
  change(payload);
  return JSON.stringify({ ...payload, integrityFingerprint: await fingerprintV4Json(payload) });
}

const workEventStream = events => projectContractVat('R02-01', events);

const workOptions = { caseId: 'E2E-01', rulesVersion: 'V5-E2E-01-fixture-1', project: workEventStream };
const workBeforeAcceptance = [contractFixtures.R02_ISSUE, contractFixtures.R02_ACCEPT_OFFER];
const savedWorkBeforeAcceptance = await exportCase(workOptions, workBeforeAcceptance);
const restoredWork = await decodeV5CaseSave(savedWorkBeforeAcceptance, workOptions);
assert.equal(restoredWork.projection.contract.status, 'CONTRACTED');
assert.deepEqual(restoredWork.projection.vat.periods[0].entries, []);
const workCompletion = [...restoredWork.events, contractFixtures.R02_COMPLETE];
assert.throws(() => workEventStream([...workCompletion, contractFixtures.R02_INVOICE]), /Lieferungs-\/Abnahmebelege/);
assert.throws(() => workEventStream([...workCompletion, { ...contractFixtures.R02_ACCEPT, actor: 'company' }]), /Besteller/);
const datedInvoice = { ...contractFixtures.R02_INVOICE, date: '2027-01-22' }; // date supplied by this E2E fixture
const invoicedWork = [...workCompletion, contractFixtures.R02_ACCEPT, datedInvoice];
const verified = { type: 'VatInvoiceVerified', invoiceEvidenceId: 'AR-R02-01' };
assert.deepEqual(workEventStream(invoicedWork).vat.periods[0].entries, []);
assert.throws(() => workEventStream([...workCompletion, verified]), /Bestellerabnahme/);
assert.throws(() => workEventStream([...invoicedWork, { ...verified, invoiceEvidenceId: 'UNBELEGT' }]), /Bestellerabnahme/);
const workEvents = [...invoicedWork, verified];
assert.throws(() => workEventStream([...workEvents, verified]), /bereits/);
const work = workEventStream(workEvents);
assert.deepEqual(work.contract.contract.snapshot, contractFixtures.R02_ISSUE.payload.snapshot);
assert.deepEqual(work.contract.events.map(event => [event.eventId, event.date]), [
  ['R02-E01', null], ['R02-E02', null], ['R02-E03', '2027-01-22'],
  ['R02-E04', '2027-01-22'], ['R02-E05', '2027-01-22'],
]);
assert.equal(work.contract.acceptance.actor, 'customer');
assert.equal(work.contract.invoiceEvidence.acceptanceEvidenceId, work.contract.acceptance.acceptanceEvidenceId);
assert.equal(work.contract.invoiceEvidence.contractId, work.contract.contract.contractId);
assert.equal(work.contract.invoiceEvidence.postingStatus, 'NONPOSTING_EVIDENCE');
assert.deepEqual(work.vat.periods[0].entries.map(row => [row.id, row.performanceRef, row.effectiveDate, row.netCents, row.taxMovementCents]), [
  ['AR-R02-01', 'AB-R02-01', '2027-01-22', 30000, 5700],
]);
assert.equal(work.vat.periods[0].assessedCents, 5700);
assert.equal(work.vat.bankCents, openingBankCents);
assert.deepEqual(workEventStream([...workEvents, datedInvoice]), work);
assert.throws(() => workEventStream([...workEvents, { ...contractFixtures.R02_INVOICE, eventId: 'R02-DUP' }]),
  /Lieferungs-\/Abnahmebelege|bereits/);
const completeWork = await exportCase(workOptions, workEvents);
assert.deepEqual((await decodeV5CaseSave(completeWork, workOptions)).projection, work);
await assert.rejects(decodeV5CaseSave(await resign(completeWork, row => {
  row.events[3].actor = 'company';
}), workOptions), /Besteller/);
console.log('E2E-01 PASS: Werkvertrag, Bestellerabnahme, datierte Rechnung, explizite Steuerprüfung und Restore.');

const verifiedVat = id => ({ type: 'verify', id });
const januaryEvents = ['AR-501', 'ER-501'].map(verifiedVat);
const january = await restoreVatCase(await saveVatCase(januaryEvents));
assert.equal(january.projection.periods[0].assessedCents, 1520);
assert.equal(january.projection.bankCents, openingBankCents);
const februaryEvents = [...january.events, ...['AR-502', 'ER-502', 'KR-501'].map(verifiedVat)];
const correctedVat = projectVatCaseEvents(februaryEvents);
assert.deepEqual(correctedVat.periods[0].entries, january.projection.periods[0].entries);
assert.deepEqual(correctedVat.periods.map(month => month.assessedCents), [1520, 2280]);
assert.deepEqual(correctedVat.periods[1].entries.filter(row => row.id === 'KR-501').map(row =>
  [row.invoiceId, row.effectiveDate, row.taxMovementCents]), [['AR-501', '2027-02-12', -380]]);
assert.throws(() => projectVatCaseEvents([...februaryEvents, verifiedVat('ER-502-KOPIE')]), /vollständig/);
assert.throws(() => projectVatCaseEvents([...februaryEvents, verifiedVat('KR-501')]), /bereits/);
assert.throws(() => projectVatCaseEvents([...februaryEvents, { type: 'pay', id: '2027-01' }]), /Gib den/);
const settledVat = [...februaryEvents];
for (const id of ['2027-01', '2027-02']) settledVat.push({ type: 'approve', id }, { type: 'pay', id });
const vatSave = await saveVatCase(settledVat);
const restoredVat = await restoreVatCase(vatSave);
assert.equal(restoredVat.projection.bankCents, 996200);
assert.deepEqual(restoredVat.projection.periods.map(row => row.outstandingCents), [0, 0]);
assert.deepEqual(restoredVat.projection, projectVatCaseEvents(settledVat));
assert.equal(vatSave, await saveVatCase(settledVat));
await assert.rejects(restoreVatCase(await resign(vatSave, row => {
  row.events.splice(5, 0, verifiedVat('KR-501'));
})), /bereits/);
console.log('E2E-02 PASS: produktiver Umsatzsteuerfall mit wirksamer Februarkorrektur, zwei Zahlungen, Restore und Dublettenschutz.');

const controls = [...januaryEvents, { type: 'approve', id: '2027-01' }]
  .map(event => ({ type: 'tax', action: event.type, id: event.id }));
const initialLegalText = await saveLegalCase(controls);
const initialLegal = await restoreLegalCase(initialLegalText);
assert.equal(initialLegal.projection.vat.periods[0].outstandingCents, 1520);
const release = { type: 'release-contract', id: 'VERTRAG-501' };
const firstSigner = { type: 'legal', id: 'R05-01', signatureRef: 'SIG-A/501' };
assert.throws(() => projectLegalCaseEvents([...initialLegal.events, release]), /zweite Unterschrift/);
assert.throws(() => projectLegalCaseEvents([...initialLegal.events, firstSigner, release]), /zweiten Unterschrift/);
assert.deepEqual((await restoreLegalCase(initialLegalText)).projection, initialLegal.projection);
const allowedEvents = [...initialLegal.events, { ...firstSigner, signatureRef: 'SIG-B/501' }, release];
const allowedSave = await saveLegalCase(allowedEvents);
const allowed = await restoreLegalCase(allowedSave);
assert.deepEqual(allowed.projection.contractRelease,
  { id: 'VERTRAG-501', authorityRef: 'FREI-501', counterparty: 'GmbH' });
assert.deepEqual(allowed.projection.vat, initialLegal.projection.vat);
assert.throws(() => projectLegalCaseEvents([...allowed.events, release]), /bereits freigegeben/);
await assert.rejects(restoreLegalCase(await resign(allowedSave, row => {
  row.events[3].signatureRef = 'SIG-A/501';
})), /zweiten Unterschrift/);
await assert.rejects(restoreLegalCase(vatSave), /anderen Fall/);
console.log('E2E-03 PASS: echte Vertragssperre und genau eine Freigabe, unveränderte fremde Belege und Bank nach Restore.');