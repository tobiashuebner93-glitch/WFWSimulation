import test from 'node:test';
import assert from 'node:assert/strict';
import { projectQualityLogistics } from './quality-logistics.mjs';

const six = Array(6).fill('close-period');
export const qualityPath = [
  'stress-damage', 'supply-buffered', 'warehouse-dynamic', 'ship-partial', 'measure-kanban',
  'reason-service', ...six.slice(0, 3), 'count-stock', ...six.slice(3),
];
const complete = (...options) => projectQualityLogistics([...options, 'reason-service', ...six]);

test('O1 · Fünf Anbieter × drei Bedarfslagen; zwei Kosten-Service-Strategien', () => {
  const snapshot = projectQualityLogistics([]);
  assert.equal(snapshot.profiles.length, 5);
  for (const p of snapshot.profiles) {
    assert.equal(p.needs.length, 3);
    for (const n of p.needs) {
      assert.ok(n.batch >= n.units && n.batch >= p.minimum);
      assert.equal(n.cents, n.batch * n.price + p.freight);
      assert.equal(n.tiedCents, (n.batch - n.units) * n.price);
      assert.equal(n.shortageRiskPct, 100 - p.reliability);
    }
  }
  assert.ok(snapshot.profiles.some(p => p.needs.some(n => n.rebateBp > 0)));
  assert.equal(snapshot.strategies.lean.shippedUnits, snapshot.strategies.buffered.shippedUnits);
  assert.notEqual(snapshot.strategies.lean.logisticsCostCents, snapshot.strategies.buffered.logisticsCostCents);
  assert.notEqual(snapshot.strategies.lean.onTime, snapshot.strategies.buffered.onTime);
  assert.ok(complete('stress-delay').periods.some(p => p.order && p.order.arrival > p.order.due));
});

test('O2 · Drei Zonen, aktuelle Meldeschwellen und Inventurkorrektur bei erhaltenem Warenwert', () => {
  const snapshot = projectQualityLogistics(qualityPath);
  const fixed = complete('supply-buffered');
  const dynamic = complete('supply-buffered', 'warehouse-dynamic');
  assert.equal(snapshot.periods.length, 6);
  assert.equal(snapshot.inventory.stockAdjust, 1);
  assert.equal(snapshot.inventory.inventoryValueCents, 43200 + snapshot.inventory.receivedValueCents -
    snapshot.inventory.consumedValueCents - snapshot.inventory.inventoryLossCents);
  assert.equal(snapshot.inventory.steel, 6 + snapshot.inventory.orderedIn - snapshot.inventory.materialsOut - 1);
  assert.ok(snapshot.periods.some(p => p.reorderSignal));
  assert.ok(snapshot.periods.every(p => p.reorderSignal === (p.projectedAfterDemand <= p.reorderLevel)));
  assert.ok(snapshot.periods.every(p => p.rawInside <= 24 && p.finishedInside <= 14 && p.quarantinedInside <= 4));
  assert.ok(fixed.periods.some((p, i) => p.additionalRacks > dynamic.periods[i].additionalRacks));
  assert.equal(new Set(snapshot.classification.map(p => p.abc)).size, 3);
  assert.equal(new Set(snapshot.classification.map(p => p.xyz)).size, 3);
  assert.ok(snapshot.views.inventory.evidence.some(p => p.id === 'Q-INVENTUR'));
});

test('O3 · Sechs deterministische Arbeitsketten und zwei Engpasswechsel, Zeit und Umlauf messbar', () => {
  const run = complete('stress-delay');
  assert.equal(run.orders.length, 6);
  for (const p of run.periods) {
    assert.equal(p.work.steps.length, 3);
    for (let i = 1; i < p.work.steps.length; i++) assert.ok(p.work.steps[i - 1].end < p.work.steps[i].begin);
    if (p.order) assert.ok(p.order.arrivalDate <= p.work.steps[0].begin);
    if (p.period > 1) assert.ok(run.periods[p.period - 2].receipt < p.work.steps[0].begin);
  }
  assert.deepEqual(run.periods.map(p => p.work.bottleneck), ['Zuschnitt','Zuschnitt','Montage','Montage','Prüfung','Prüfung']);
  assert.ok(run.metrics.wipUnitDays > 0);
  assert.notEqual(run.strategies.lean.idleDays, run.strategies.buffered.idleDays);
});

test('O4 · Drei Frachtwege, Teilsendung, Rückfluss und vollständige Zustellung', () => {
  const run = projectQualityLogistics(qualityPath);
  assert.equal(Object.keys(run.shipping).length, 3);
  const p = run.periods[2];
  assert.equal(p.ship.shipments.length, 2);
  assert.equal(p.units, p.ship.allDelivered);
  assert.equal(p.ship.freightDamage.quarantinedUnits, 1);
  assert.ok(p.ship.freightDamage.replacementDeliveryDate >= p.ship.freightDamage.returnedDate);
  assert.equal(run.metrics.returns, 1);
  assert.equal(run.metrics.unitFreightCents, Math.round(run.metrics.freightCents / run.metrics.shippedUnits));
  assert.equal(run.day, run.periods.at(-1).receipt);
});

test('O6 · Neun kontrollierte Maßnahmenpaare, jeweils sechs Folgemessungen', () => {
  const run = projectQualityLogistics(qualityPath);
  assert.equal(run.comparisonMatrix.length, 9);
  assert.ok(run.comparisonMatrix.every(row => row.periods.length === 6 && row.before.shippedUnits === row.after.shippedUnits));
  for (const row of run.comparisonMatrix) {
    if (row.measure === 'kanban') assert.ok(row.after.productionMinutes < row.before.productionMinutes);
    else assert.ok(row.after.logisticsCostCents < row.before.logisticsCostCents);
  }
  assert.equal(run.views.improvement.evidence.filter(p => p.id.startsWith('Q-FOLGE-')).length, 2);
});

test('O8 · Ereignisverlauf deterministisch, Einstellungen und geschlossene Perioden gesperrt', () => {
  const run = projectQualityLogistics(qualityPath);
  assert.deepEqual(projectQualityLogistics(JSON.parse(JSON.stringify(qualityPath))), run);
  assert.throws(() => projectQualityLogistics([...qualityPath, 'close-period']), /Periode/);
  assert.throws(() => projectQualityLogistics([...qualityPath, 'ship-priority']), /Vorgang/);
  assert.throws(() => projectQualityLogistics(['count-stock']), /Inventur/);
});
