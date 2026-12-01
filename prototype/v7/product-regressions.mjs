import assert from 'node:assert/strict';
import test from 'node:test';
import { projectProduct, projectLicenses, manufacturingPermission } from './product.mjs';

const chooseQuality = ['set-quality-target', 'delegate-development', 'compare-concepts'];
const fixturePilot = [...chooseQuality, 'select-fixture', 'run-pilot'];

test('M6 Halterwinkel: Ziel, Delegation, zwei Alternativen, Pilot, Freigabe und Revisionsrand', () => {
  const compared = projectProduct(chooseQuality);
  assert.match(compared.evidence.at(-1).detail, /Anschlaglehre.*Zuschnitt/);
  const measured = projectProduct(fixturePilot);
  assert.deepEqual(measured.baseline, { inspected: 20, rejected: 4, minutes: 240, costCents: 32000 });
  assert.deepEqual(measured.pilot.measures, { defectPercent: 5, minutesPerUnit: 10.5, costCentsPerUnit: 1490 });
  assert.equal(measured.activeRevision, 'REV-V7-HA-01');
  assert.equal(measured.pilot.revision, 'REV-V7-HA-02');
  assert.equal(measured.pilot.passes, true);
  const events = [...fixturePilot, 'release-revision'];
  const released = projectProduct(events);
  assert.equal(released.activeRevision, 'REV-V7-HA-02');
  assert.equal(released.released, true);
  assert.equal(released.evidence.at(-1).id, 'V7-PROD-FREIGABE-01');
  assert.deepEqual(projectProduct(JSON.parse(JSON.stringify(events))), released);
  assert.throws(() => projectProduct([...events, 'release-revision']), /Doppelte/);
});

test('M6 ein Konzept kann das Qualitätsziel verfehlen und ist ohne Pilot nicht freigabefähig', () => {
  const alternate = [...chooseQuality, 'select-sequence', 'run-pilot'];
  assert.equal(projectProduct(alternate).pilot.passes, false);
  assert.deepEqual(projectProduct(alternate).actions.map(option => option.id), ['retain-original']);
  assert.throws(() => projectProduct([...alternate, 'release-revision']), /unzulässige/);
  assert.throws(() => projectProduct([...fixturePilot.slice(0, -1), 'release-revision']), /unzulässige/);
  assert.equal(projectProduct([...alternate, 'retain-original']).activeRevision, 'REV-V7-HA-01');
  const throughput = ['set-throughput-target', ...alternate.slice(1)];
  assert.equal(projectProduct(throughput).pilot.passes, true);
});

const acquisition = ['acquire-license', 'assign-qualified-worker', 'reserve-machine'];
test('M7 Erwerb für acht Stück und Sperre ab Woche 2 ohne rückwirkende Änderung', () => {
  assert.equal(projectLicenses([]).permission.allowed, false);
  const ready = projectLicenses(acquisition);
  assert.equal(ready.acquisition.feeCents, 16000);
  assert.equal(ready.permission.allowed, true);
  assert.equal(manufacturingPermission(ready, { units: 13 }).allowed, false);
  assert.equal(manufacturingPermission(ready, { units: 0 }).allowed, false);
  assert.equal(manufacturingPermission(ready, { area: 'Österreich' }).reason, 'Anfrage liegt außerhalb des Vertragsumfangs');
  const played = [...acquisition, 'attempt-out-of-scope', 'produce-licensed-batch',
    'advance-license-week', 'attempt-expired-production'];
  const expired = projectLicenses(played);
  assert.equal(expired.week, 2);
  assert.equal(expired.producedUnits, 8);
  assert.deepEqual(expired.permission, { licensed: false, competent: true, equipped: true, allowed: false, reason: 'Lizenzzeitraum abgelaufen' });
  assert.equal(expired.evidence.at(-1).id, 'V7-LIZ-SPERRE-01');
  assert.deepEqual(projectLicenses(JSON.parse(JSON.stringify(played))), expired);
  assert.throws(() => projectLicenses([...played, 'attempt-expired-production']), /Doppelte/);
  assert.throws(() => projectLicenses([...acquisition, 'advance-license-week', 'produce-licensed-batch']), /unzulässige/);
});

test('M7 Lizenz, Kompetenz und Gerät sind jeweils überprüfbare Sperren', () => {
  const attempts = ['attempt-unlicensed-production', 'acquire-license', 'attempt-unqualified-production',
    'assign-qualified-worker', 'attempt-unequipped-production'];
  const stalled = projectLicenses(attempts);
  assert.equal(stalled.producedUnits, 0);
  assert.deepEqual(stalled.evidence.filter(item => item.title === 'Herstellung gesperrt').map(item => item.detail.split('.')[0]),
    ['Lizenz fehlt', 'Qualifizierte Zuweisung fehlt', 'Geeignetes Gerät fehlt']);
  assert.throws(() => projectLicenses([...attempts, 'produce-licensed-batch']), /unzulässige/);
});

test('M7 eigene Rechte: Angebot und Annahme separat, keine Fremdlizenz-Unterlizenz', () => {
  const offer = projectLicenses(['offer-own-rights']);
  assert.equal(offer.grant, null);
  const granted = projectLicenses(['offer-own-rights', 'accept-own-rights-offer']);
  assert.equal(granted.acquisition, null);
  assert.equal(granted.grant.item, 'V7-WL-04');
  assert.equal(granted.grant.feeCents, 24000);
  assert.equal(granted.grant.lastWeek, 2);
  assert.equal(granted.permission.allowed, false);
  assert.throws(() => projectLicenses(['accept-own-rights-offer']), /unzulässige/);
  const ended = projectLicenses(['offer-own-rights', 'advance-license-week']);
  assert.equal(ended.acquisition, null);
  assert.equal(ended.grant, null);
  assert.equal(ended.evidence.at(-1).id, 'V7-LIZ-ANGEBOTSFRIST-01');
  assert.throws(() => projectLicenses(['offer-own-rights', 'advance-license-week', 'accept-own-rights-offer']), /unzulässige/);
});
