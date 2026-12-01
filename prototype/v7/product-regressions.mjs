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

import { projectProductQuality, projectLicensesQuality } from './product-quality.mjs';

function runImprovement(strategy) {
  const events = [];
  let projection = projectProductQuality(events);
  while (projection.actions.length) {
    events.push((projection.actions.find(row => row.id.startsWith('review-')) ??
      projection.actions.find(row => row.id.startsWith('release-')) ??
      projection.actions.find(row => row.id.startsWith(strategy))).id);
    projection = projectProductQuality(events);
  }
  return { events, projection };
}

test('O6 zwei Projekte und Kundenaufträge verbrauchen dieselbe endliche Kapazität', () => {
  const orders = runImprovement('orders');
  const projects = runImprovement('projects');
  assert.deepEqual(orders.projection.weeks[0].completed.map(item => item.id),
    ['Q-AU-01', 'halterwinkel-control']);
  assert.ok(orders.projection.weeks[0].deferred.some(item => item.id === 'halterwinkel-lehre'));
  assert.ok(projects.projection.weeks[0].deferred.some(item => item.id === 'Q-AU-01'));
  assert.ok(projects.projection.weeks.some(row => row.week > 1 && row.completed.some(job => job.id === 'Q-AU-01')));
  for (const { events, projection } of [orders, projects]) {
    assert.equal(projection.completed.length, 9);
    assert.deepEqual(projectProductQuality(events), projection);
    assert.ok(projection.weeks.every(row => row.completed.reduce((sum, item) => sum + item.minutes, 0) <= row.capacityMinutes));
  }
});

test('O6 je Projekt liegt ein Kontrolllos vor, eine Pilotvariante wird eingeführt und eine verworfen', () => {
  const { events, projection } = runImprovement('orders');
  assert.throws(() => projectProductQuality(['review-halterwinkel']), /unzulässige/);
  assert.throws(() => projectProductQuality(['release-halterwinkel']), /unzulässige/);
  assert.throws(() => projectProductQuality([...events, 'review-grundplatte']), /Doppelte/);
  assert.equal(projection.decisions.length, 2);
  const retained = projectProductQuality(events.map(id => id === 'release-halterwinkel' ? 'retain-halterwinkel' : id));
  assert.equal(retained.decisions.find(row => row.projectId === 'halterwinkel').disposition, 'Zurückgestellt');
  assert.equal(retained.decisions.find(row => row.projectId === 'halterwinkel').variants[0].introductionWeek, null);
  for (const result of projection.decisions) {
    const [passing, rejected] = result.variants;
    assert.ok(result.control.week <= passing.pilotWeek && result.control.week <= rejected.pilotWeek);
    assert.equal(result.disposition, 'Freigegeben');
    assert.equal(passing.passes, true);
    assert.equal(rejected.passes, false);
    assert.equal(passing.introductionWeek, result.reviewedWeek + 1);
    assert.equal(rejected.introductionWeek, null);
    assert.notEqual(passing.expectedCostCents, passing.costCents);
    assert.notEqual(result.oldRevision, result.newRevision);
  }
});

const negotiation = model => ['compare-fees', 'accept-' + model, 'record-first-usage', 'close-first-license-period',
  'try-after-license-expiry', 'make-renewal-counteroffer', 'receive-renewal-acceptance', 'record-second-usage'];

test('O7 Gegenangebot lässt Sperre bestehen, fristgerechte Annahme gibt Woche 2 frei', () => {
  const events = negotiation('piece');
  const expired = projectLicensesQuality(events.slice(0, 5));
  assert.equal(expired.permitted, false);
  assert.equal(expired.contracts.length, 1);
  assert.ok(expired.evidence.some(row => row.id === 'V7-O7-SPERRE'));
  const proposal = projectLicensesQuality(events.slice(0, 6));
  assert.equal(proposal.permitted, false);
  assert.equal(proposal.counteroffer.feeCents, 700);
  assert.throws(() => projectLicensesQuality([...events.slice(0, 6), events[7]]), /unzulässige/);
  const resumed = projectLicensesQuality(events.slice(0, 7));
  assert.equal(resumed.permitted, true);
  assert.equal(resumed.contracts[1].firstWeek, 2);
  assert.equal(resumed.contracts[1].lastWeek, 2);
  assert.throws(() => projectLicensesQuality([...events, events[7]]), /Doppelte/);
});

test('O7 identische Mengenpfade und vertragsgebundene Belege in beiden Perioden', () => {
  const flat = projectLicensesQuality(negotiation('flat'));
  const piece = projectLicensesQuality(negotiation('piece'));
  assert.deepEqual(flat.comparison, piece.comparison);
  assert.deepEqual(flat.records.map(row => [row.units, row.feeCents]), [[8, 6500], [10, 6700]]);
  assert.deepEqual(piece.records.map(row => [row.units, row.feeCents]), [[8, 6400], [10, 7000]]);
  for (const result of [flat, piece]) for (const [index, row] of result.records.entries()) {
    assert.equal(row.week, index + 1);
    assert.equal(row.contractId, result.contracts[index].id);
    assert.ok(result.evidence.some(item => item.id === row.usageId && item.detail.includes(row.contractId)));
    assert.ok(result.evidence.some(item => item.id === row.feeId && item.detail.includes(row.contractId) && item.detail.includes(row.usageId)));
  }
});
