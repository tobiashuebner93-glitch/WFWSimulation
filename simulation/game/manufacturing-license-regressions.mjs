import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptManufacturingLicense, finishManufacturingLot, manufacturingLicenseQuote,
  manufacturingLotPermission, remainingManufacturingLicenseUnits, releaseUnstartedManufacturingLot,
  reserveManufacturingLot, startManufacturingLot,
} from './manufacturing-license.mjs';

const quote = manufacturingLicenseQuote(10);
const fee = { id: quote.feeProofId, licenseId: quote.id, day: 10, amount: 16000 };
const job = { orderId: 'O101', day: 10, item: 'V7-KL-21', area: 'Deutschland', units: 8,
  competent: true, equipped: true };

test('V13-I16: Erwerb, Gebiet, Fähigkeit und Gerät bleiben getrennte Lizenzprüfungen', () => {
  assert.deepEqual([quote.sourceId, quote.item, quote.area, quote.feeCents, quote.maxUnits, quote.firstDay, quote.lastDay],
    ['V7-LIZ-ERWERB-01', 'V7-KL-21', 'Deutschland', 16000, 12, 10, 16]);
  assert.throws(() => acceptManufacturingLicense(null, 10), /Gebührenbeleg/);
  assert.throws(() => acceptManufacturingLicense(null, 10, { ...fee, amount: 15999 }), /Gebührenbeleg/);
  assert.throws(() => acceptManufacturingLicense(null, 11, fee), /Gebührenbeleg/);
  assert.equal(manufacturingLotPermission(null, job).reason, 'Lizenz fehlt');

  const license = acceptManufacturingLicense(null, 10, fee);
  assert.throws(() => acceptManufacturingLicense(license, 10, fee), /bereits angenommen/);
  assert.equal(remainingManufacturingLicenseUnits(license), 12);
  for (const [change, reason] of [[{ area: 'Österreich' }, /Vertragsumfang/], [{ item: 'V7-OTHER' }, /Vertragsumfang/],
    [{ day: 9 }, /Lizenzzeitraum/], [{ day: 17 }, /Lizenzzeitraum/], [{ competent: false }, /Qualifizierte Zuweisung/],
    [{ equipped: false }, /Geeignetes Gerät/]]) {
    const permission = manufacturingLotPermission(license, { ...job, ...change });
    assert.equal(permission.allowed, false);
    assert.match(permission.reason, reason);
  }
  assert.equal(manufacturingLotPermission(license, { ...job, competent: false }).licensed, true);
  assert.equal(manufacturingLotPermission(license, job).allowed, true);
});

test('V13-I16: Reservierung verhindert Überbuchung und Ablauf stoppt begonnene Lizenzfertigung', () => {
  const opening = acceptManufacturingLicense(null, 10, fee);
  const eight = reserveManufacturingLot(opening, job);
  assert.equal(remainingManufacturingLicenseUnits(eight), 4);
  assert.equal(remainingManufacturingLicenseUnits(opening), 12);
  assert.throws(() => reserveManufacturingLot(eight, { ...job, orderId: 'O102', units: 5 }), /Stückgrenze/);
  assert.throws(() => reserveManufacturingLot(eight, job), /bereits reserviert/);
  assert.throws(() => startManufacturingLot(eight, { ...job, units: 4 }), /reservierten Lizenzlos/);
  assert.throws(() => startManufacturingLot(eight, { ...job, day: 17 }), /Lizenzzeitraum/);
  const started = startManufacturingLot(eight, { ...job, day: 16 });
  const historical = structuredClone(started);
  assert.throws(() => finishManufacturingLot(started, { ...job, day: 17 }), /Lizenzzeitraum/);
  assert.throws(() => releaseUnstartedManufacturingLot(started, job.orderId), /nicht begonnenes/);
  assert.deepEqual(started, historical);

  const first = finishManufacturingLot(started, { ...job, day: 16 });
  assert.equal(first.lots[0].completedDay, 16);
  assert.throws(() => finishManufacturingLot(first, { ...job, day: 16 }), /bereits abgeschlossen/);
  const second = { ...job, orderId: 'O102', units: 4, day: 16 };
  const full = reserveManufacturingLot(first, second);
  assert.equal(remainingManufacturingLicenseUnits(full), 0);
  assert.equal(manufacturingLotPermission(full, second).allowed, true);
  assert.deepEqual(releaseUnstartedManufacturingLot(full, second.orderId), first);
  const all = finishManufacturingLot(startManufacturingLot(full, second), second);
  assert.equal(all.lots.filter(row => row.status === 'completed').reduce((n, row) => n + row.units, 0), 12);
  assert.equal(remainingManufacturingLicenseUnits(all), 0);
  assert.deepEqual(JSON.parse(JSON.stringify(all)), all);
});
