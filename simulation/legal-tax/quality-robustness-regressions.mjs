import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyContractCaseEvent as apply, contractCaseFixtures as fx, createContractCase } from './contract-case.mjs';
import { getVatCaseDocuments, projectVatCaseEvents, saveVatCase, restoreVatCase } from './vat-case-session.mjs';
import { projectV5VatCase } from './vat-case.mjs';
import { fingerprintV4Json } from '../accounting/v4-run-save.js';

const purchaseOffer = () => apply(createContractCase('R01-01'), fx.R01_ISSUE);
const preparedWork = () => [fx.R02_ISSUE, fx.R02_ACCEPT_OFFER, fx.R02_COMPLETE].reduce(apply, createContractCase('R02-01'));
const verify = id => ({ type: 'verify', id });
const january = [verify('AR-501'), verify('ER-501')];

function ensureRejected(state, applyInvalid, expected) {
  const original = structuredClone(state);
  assert.throws(() => applyInvalid(state), expected);
  assert.deepEqual(state, original);
}

test('G01 · Annahme nach Angebotsfrist', () =>
  ensureRejected(purchaseOffer(), state => apply(state, { ...fx.R01_ACCEPT, date: '2027-01-21' }), /abgelaufen/));
test('G02 · Ablaufereignis vor Fristende', () =>
  ensureRejected(purchaseOffer(), state => apply(state, {
    type: 'OfferExpired', actor: 'system', date: '2027-01-19', eventId: 'G02', payload: {},
  }), /noch nicht abgelaufen/));
test('G03 · Rechnung vor Bestellerabnahme', () =>
  ensureRejected(preparedWork(), state => apply(state, fx.R02_INVOICE), /Lieferungs-\/Abnahmebelege/));
test('G04 · Auftragnehmer versucht Werkabnahme', () =>
  ensureRejected(preparedWork(), state => apply(state, { ...fx.R02_ACCEPT, actor: 'company' }), /Besteller/));
test('G05 · Falscher Angebotsempfänger nimmt an', () =>
  ensureRejected(purchaseOffer(), state => apply(state, { ...fx.R01_ACCEPT, actor: 'customer' }), /Empfänger/));
test('G06 · Bestehende Belegkennung mit fremdem Funktionstest', () =>
  ensureRejected(preparedWork(), state => apply(state, { ...fx.R02_ACCEPT,
    payload: { ...fx.R02_ACCEPT.payload, testEvidenceId: 'FREMD' } }), /Funktionstestbeleg/));
test('G07 · Ausgangssteuer weicht um einen Cent ab', () => {
  const [sale] = getVatCaseDocuments();
  const profile = { establishedBusiness: true, location: 'München', priorYear: 2026, priorYearVatCents: 1200000,
    priorYearEvidenceRef: 'UST-2026-01', extendedFilingDeadline: false, taxMethod: 'agreed-consideration', vatPct: 19 };
  const input = { profile, openingBankCents: 1000000, invoices: [sale] };
  assert.equal(projectV5VatCase(input).periods[0].assessedCents, 2280);
  ensureRejected(input, state => projectV5VatCase({ ...state, invoices: [{ ...sale, taxCents: 2279 }] }), /Rechnungsbeleg/);
});
test('G08 · Eingangsbeleg ohne Rechnungsnummer', () =>
  ensureRejected(january, state => projectVatCaseEvents([...state, verify('ER-502-KOPIE')]), /Rechnungsbeleg/));
test('G09 · Steuerzahlung ohne vorherige Freigabe', () =>
  ensureRejected(january, state => projectVatCaseEvents([...state, { type: 'pay', id: '2027-01' }]), /zuerst frei/));

async function rejectModifiedSave(change, expected, recalculate = false) {
  const safe = await saveVatCase(january);
  const modified = JSON.parse(safe);
  change(modified);
  if (recalculate) {
    const { integrityFingerprint: ignored, ...payload } = modified;
    modified.integrityFingerprint = await fingerprintV4Json(payload);
  }
  await assert.rejects(restoreVatCase(JSON.stringify(modified)), expected);
  assert.deepEqual((await restoreVatCase(safe)).projection, projectVatCaseEvents(january));
}

test('G10 · Geänderter Ereignisstrom mit alter Prüfsumme', () =>
  rejectModifiedSave(save => save.events.pop(), /Integritätsprüfung/));
test('G11 · Neu gehashter unzulässiger Beleg im Spielstand', () =>
  rejectModifiedSave(save => save.events.push(verify('ER-502-KOPIE')), /Rechnungsbeleg/, true));
test('G12 · Spielstand mit abweichender Regelversion', () =>
  rejectModifiedSave(save => { save.rulesVersion += '-FREMD'; }, /anderen Fall|Regelversion/, true));
