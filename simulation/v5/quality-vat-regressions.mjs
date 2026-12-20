import assert from 'node:assert/strict';
import { getQualityVatCase, listQualityVatCases, projectQualityVat, restoreQualityVatCase, saveQualityVatCase } from './quality-vat.mjs';

const expected = {
  BR: { assessments: [1140, 1330, 1995], correction: -190, original: 'BR-AR-1', correctionPeriod: '2027-02' },
  RE: { assessments: [1900, 1900, 1520], correction: -380, original: 'RE-AR-2', correctionPeriod: '2027-03' },
  EM: { assessments: [1900, 1330, 1615], correction: -475, original: 'EM-AR-1', correctionPeriod: '2027-03' },
  CR: { assessments: [10, 28, 39], correction: -1, original: 'CR-AR-1', correctionPeriod: '2027-02' },
};
const execute = (id, events, type, ref) => {
  const candidate = [...events, { type, id: ref }];
  const result = projectQualityVat(id, candidate);
  events.push(candidate.at(-1));
  return result;
};
const verify = id => ({ type: 'verify', id });
const amounts = result => result.periods.map(period => period.assessedCents);

assert.deepEqual(listQualityVatCases().map(row => row.id), Object.keys(expected));
for (const [id, target] of Object.entries(expected)) {
  const fixture = getQualityVatCase(id);
  const events = [];
  const start = projectQualityVat(id, events);
  assert.equal(start.bankCents, 1000000);
  assert.equal(start.openCents, 0);
  const incomplete = fixture.documents.find(document => document.id === id + '-KOPIE');
  assert.equal(incomplete.invoiceDate, null);
  assert.ok(incomplete.invoiceNumber);
  assert.throws(() => projectQualityVat(id, [verify(incomplete.id)]), /Ausstellungsdatum/);
  assert.throws(() => projectQualityVat(id, [verify('UNBEKANNT')]), /Rechnungsbeleg/);
  assert.throws(() => projectQualityVat(id, [verify(id + '-KR')]), /Ausgangsrechnung/);
  assert.throws(() => projectQualityVat(id, [{ type: 'approve', id: '2027-01' }]), /alle gültigen Belege/);
  assert.throws(() => projectQualityVat(id, [{ type: 'pay', id: '2027-01' }]), /zuerst|vor der Zahlung/);
  assert.deepEqual(projectQualityVat(id, events), start);

  const periods = ['2027-01', '2027-02', '2027-03'];
  for (const [index, period] of periods.entries()) {
    const documents = fixture.documents.filter(document => document.valid !== false && document.period === period);
    for (const doc of documents) execute(id, events, 'verify', doc.id);
    const closed = execute(id, events, 'approve', period);
    const toDate = target.assessments.slice(0, index + 1).reduce((total, cents) => total + cents, 0);
    assert.equal(closed.periods[index].approved.assessedCents, target.assessments[index]);
    assert.equal(closed.periods[index].approved.carriedInCents, toDate - target.assessments[index]);
    assert.equal(closed.periods[index].approved.liabilityCents, toDate);
    assert.deepEqual(closed.periods[index].approved.evidenceIds, documents.map(document => document.id));
    assert.equal(closed.openCents, toDate);
    assert.equal(closed.bankCents, start.bankCents);
  }

  const open = projectQualityVat(id, events);
  const adjustmentPeriod = open.periods.find(period => period.id === target.correctionPeriod);
  const adjustment = adjustmentPeriod.entries.find(entry => entry.type === 'adjustment');
  assert.deepEqual([adjustment.invoiceRef, adjustment.taxMovementCents], [target.original, target.correction]);
  assert.deepEqual(amounts(open), target.assessments);
  assert.equal(open.periods[2].dueDate, '2027-04-12');
  assert.deepEqual((await restoreQualityVatCase(id, await saveQualityVatCase(id, events))).projection, open);

  let totalPaid = 0;
  for (const [index, period] of periods.entries()) {
    const paid = execute(id, events, 'pay', period);
    totalPaid += target.assessments[index];
    assert.equal(paid.periods[index].payment.amountCents, target.assessments[index]);
    assert.equal(paid.periods[index].outstandingCents, 0);
    assert.equal(paid.bankCents, 1000000 - totalPaid);
    assert.equal(paid.bankCents - 1000000, paid.openCents - open.openCents);
    assert.throws(() => projectQualityVat(id, [...events, { type: 'pay', id: period }]), /bereits gezahlt/);
    assert.deepEqual(projectQualityVat(id, events), paid);
  }
  const settled = projectQualityVat(id, events);
  assert.equal(settled.periods[0].payment.date, '2027-04-09');
  assert.equal(settled.periods[1].payment.date, '2027-04-09');
  assert.equal(settled.periods[2].payment.date, '2027-04-12');
  assert.equal(settled.openCents, 0);
  const saved = await saveQualityVatCase(id, events);
  assert.deepEqual((await restoreQualityVatCase(id, saved)).projection, settled);
  assert.equal(await saveQualityVatCase(id, events), saved);
  await assert.rejects(restoreQualityVatCase(id, saved.replace('"approve"', '"pay"')), /Integritätsprüfung/);
  assert.throws(() => projectQualityVat(id, [...events, verify(fixture.documents[0].id)]), /bereits übernommen/);
  console.log(id + ' PASS: ' + amounts(settled).join('/') + ' ct, Korrektur ' + target.correction +
    ' ct, Bank ' + settled.bankCents + ' ct, Vortrag/Restore/Negativfälle geprüft.');
}

const shifted = getQualityVatCase('RE').documents.find(row => row.id === 'RE-ER-1');
assert.deepEqual([shifted.performanceDate, shifted.invoiceDate, shifted.receivedOn, shifted.period],
  ['2027-01-18', '2027-01-20', '2027-02-03', '2027-02']);
const round = getQualityVatCase('CR').documents.find(row => row.id === 'CR-KR');
assert.equal(Math.round(round.netCents * 0.19), 0);
const differentProfile = await saveQualityVatCase('BR', []);
await assert.rejects(restoreQualityVatCase('RE', differentProfile), /anderen Fall/);
