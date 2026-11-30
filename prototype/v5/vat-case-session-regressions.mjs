import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getVatCaseDocuments, projectVatCaseEvents, restoreVatCase, saveVatCase } from './vat-case-session.mjs';

const action = (type, id) => ({ type, id });
const initial = projectVatCaseEvents([]);
const caseDocs = getVatCaseDocuments();
assert.equal(caseDocs.length, 6);
assert.throws(() => projectVatCaseEvents([action('approve', '2027-01')]), /alle Rechnungen/);
assert.throws(() => projectVatCaseEvents([action('pay', '2027-01')]), /zuerst frei/);
assert.throws(() => projectVatCaseEvents([action('verify', 'KR-501')]), /Entgeltminderung/);
assert.throws(() => projectVatCaseEvents([action('verify', 'ER-502-KOPIE')]), /Rechnungsbeleg/);
assert.deepEqual(projectVatCaseEvents([]), initial);

const january = ['AR-501', 'ER-501'].map(id => action('verify', id));
const february = ['AR-502', 'ER-502', 'KR-501'].map(id => action('verify', id));
const checked = [...january, ...february];
const authorized = [...checked, action('approve', '2027-01'), action('approve', '2027-02')];
const paid = [...authorized, action('pay', '2027-01'), action('pay', '2027-02')];
assert.equal(projectVatCaseEvents(authorized).bankCents, 1000000);
assert.deepEqual(projectVatCaseEvents(authorized).periods.map(period => period.outstandingCents), [1520, 2280]);
assert.equal(projectVatCaseEvents(paid.slice(0, -1)).bankCents, 998480);
assert.throws(() => projectVatCaseEvents([...authorized, action('pay', '2027-02')]), /früheren/);
const expected = projectVatCaseEvents(paid);
assert.equal(expected.bankCents, 996200);
assert.deepEqual(expected.periods.map(period => period.outstandingCents), [0, 0]);
const repeated = projectVatCaseEvents([...paid, action('pay', '2027-02')]);
assert.deepEqual(repeated, expected);
const save = await saveVatCase(paid);
const restored = await restoreVatCase(save);
assert.deepEqual(restored.events, paid);
assert.deepEqual(restored.projection, expected);
const tampered = JSON.parse(save);
tampered.events.pop();
await assert.rejects(() => restoreVatCase(JSON.stringify(tampered)), /Integritätsprüfung/);
assert.deepEqual(projectVatCaseEvents(paid), expected);
const page = await readFile(new URL('./vat-case.html', import.meta.url), 'utf8');
assert.match(page, /vat-case-ui\.mjs/);
for (const id of ['vatDocuments', 'vatBank', 'vatMonths', 'vatSave', 'vatLoad', 'vatStatus']) {
  assert.ok(page.includes(`id="${id}"`));
}
console.log('V5 VAT browser case: ordered source checks, separate payments, JSON replay and tamper rejection PASS');
