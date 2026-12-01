import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, qualityView, importRun, exportRun } from './run.mjs';
import { compareInvestmentQuality, rollingFinancePlan } from './finance-quality.mjs';

const quote = (scenario = 'base', contractVariant = 'standard', overrides = {}) =>
  ({ type: 'quality-quote', machine: 'compact', scenario, contractVariant, delayedReceipts: false, extraCosts: false, ...overrides });
const accept = { type: 'quality-accept' };
const months = Array.from({ length: 12 }, (_, i) => ({ type: 'quality-close', month: i + 1 }));
const purchase = [quote(), accept];
const planning = [{ type: 'quality-window', month: 7 }, { type: 'quality-compare', scenario: 'chance' }];
const q = events => qualityView(projectRun(events));

async function replay(events, interval) {
  const saved = await exportRun(events.slice(0, interval));
  const recovered = await importRun(saved);
  assert.equal(await exportRun(recovered.events), saved);
  const completed = [...recovered.events, ...events.slice(interval)];
  assert.deepEqual(projectRun(completed), projectRun(events));
  return q(completed);
}
function reconcile(plan) {
  assert.equal(plan.periods.length, 12);
  for (const [i, row] of plan.periods.entries()) {
    assert.equal(row.endingBankCents, row.openingBankCents + row.receiptsCents - row.paymentsCents);
    if (i) assert.equal(row.openingBankCents, plan.periods[i - 1].endingBankCents);
  }
}

test('O8 E2E 1 · Zusage, Zwölfmonatsabschluss, Nachbeleg und Anlagenabgang nach Restore', async () => {
  const events = [...purchase, ...months.slice(0, 3), { type: 'quality-correction', month: 4, serviceMonth: 1 },
    ...months.slice(3, 11), { type: 'quality-release' }, { type: 'quality-dispose', month: 12 }, months[11]];
  const result = await replay(events, 7);
  reconcile(result.plan);
  assert.equal(result.books.months.length, 12);
  assert.equal(result.books.months[11].assetCents, 0);
  assert.ok(result.books.months[11].disposal.writtenOffCents > 0);
  assert.equal(result.books.months[3].correctionCents, 2500);
  assert.ok(result.books.months.every(m => Object.values(m.checks).every(Boolean)));
});

test('O8 E2E 2 · Abgelehnter Stresskauf über zwölf Planperioden bleibt ohne Verpflichtung', async () => {
  const result = await replay([quote('stress'), { type: 'quality-decline' }, ...planning], 2);
  assert.equal(result.plan.eligible, false);
  assert.equal(result.books, null);
  assert.ok(result.choices.some(item => item.includes('ungedeckt')));
  reconcile(result.plan);
  reconcile(result.window);
  reconcile(result.alternative);
});

test('O8 E2E 3 · Flexvertrag und wirksame Gegenmaßnahme über zwölf Monate', async () => {
  const events = [quote('chance', 'flex'), accept, months[0],
    { type: 'quality-measure', measure: 'energy', month: 2 }, ...months.slice(1), ...planning];
  const result = await replay(events, 4);
  assert.equal(result.books.months.length, 12);
  assert.notEqual(result.books.contractId, q([...purchase, months[0]]).books.contractId);
  assert.equal(result.control[0].resultDeltaCents, 0);
  assert.ok(result.control[1].resultDeltaCents > 0);
  assert.ok(result.control.every(row => row.resultDeltaCents === row.priceCents + row.quantityCents + row.costCents));
  reconcile(result.plan);
});

test('O8-01 · Nullmenge der Investition ist ungültig', () => assert.throws(() => compareInvestmentQuality({ quantity: 0 }), /Investitionsannahmen/));
test('O8-02 · Angebot mit fehlender Eingabe bleibt ungültig', () =>
  assert.throws(() => q([{ type: 'quality-quote', machine: 'compact' }]), /Felder/));
test('O8-03 · Abgelehnte Finanzierung kann nicht angenommen werden', () =>
  assert.throws(() => q([quote('stress'), accept]), /lässt den Kauf nicht zu/));
test('O8-04 · Rückdatierter Nachbeleg wird gesperrt', () =>
  assert.throws(() => q([...purchase, months[0], { type: 'quality-correction', month: 1, serviceMonth: 1 }]), /offenen Folgemonat/));
test('O8-05 · Eincent-Rest wird zugeteilt und der BAB stimmt ab', () => {
  const state = q([{ type: 'drivers', machine: [1, 2], area: [8, 9] }, ...purchase, ...months.slice(0, 3)]);
  const bab = state.books.months[0].bab;
  assert.ok(bab.pools.some(row => row.remainder > 0));
  assert.equal(bab.allocatedCents + bab.unallocatedCents, bab.poolTotalCents);
});
test('O8-06 · Manipulierte Qualitätsevents werden beim Import abgewiesen', async () => {
  const saved = JSON.parse(await exportRun(purchase));
  saved.events[0].contractVariant = 'flex';
  await assert.rejects(importRun(JSON.stringify(saved)), /Integritätsprüfung/);
});
test('O8-07 · Derselbe Abschluss lässt sich nicht doppelt ausführen', () =>
  assert.throws(() => q([...purchase, months[0], months[0]]), /offene Monat/));
test('O8-08 · Anlagenabgang ohne Bankfreigabe bleibt gesperrt', () =>
  assert.throws(() => q([...purchase, ...months.slice(0, 11), { type: 'quality-dispose', month: 12 }]), /freigegeben/));
test('O8-09 · Maßnahme kann nicht rückwirkend zum geschlossenen Monat beginnen', () =>
  assert.throws(() => q([...purchase, months[0], { type: 'quality-measure', measure: 'energy', month: 1 }]), /offenen Folgemonat/));
test('O8-10 · Angebote und Ausgangswerte können nach Kauf nicht umgeschrieben werden', () =>
  assert.throws(() => q([...purchase, quote('chance', 'flex')]), /vor der Beauftragung/));
test('O8-11 · Rollierender Plan behält dieselben Bankwerte in überlappenden Monaten', () => {
  const full = rollingFinancePlan();
  const roll = rollingFinancePlan({ startMonth: 6 });
  assert.equal(roll.periods.length, 12);
  assert.deepEqual(full.periods.slice(5), roll.periods.slice(0, 7));
});
test('O8-12 · Zahlungs- und Kostenstörung bleiben unabhängig', () => {
  const regular = rollingFinancePlan().periods[0];
  const delayed = rollingFinancePlan({ delayedReceipts: true }).periods[0];
  const costs = rollingFinancePlan({ extraCosts: true }).periods[0];
  assert.equal(regular.resultCents, delayed.resultCents);
  assert.ok(delayed.receiptsCents < regular.receiptsCents);
  assert.equal(regular.receiptsCents, costs.receiptsCents);
  assert.ok(costs.resultCents < regular.resultCents);
});
