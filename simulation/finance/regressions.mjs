import assert from 'node:assert/strict';
import test from 'node:test';
import { financePlan, compareInvestment } from './finance.mjs';
import { learningTasks } from './learning.mjs';
import { defaults, projectRun, exportRun, importRun } from './run.mjs';

const assumptions = { type: 'assumptions', quantity: 120, years: 5, discountBp: 800 };
const offer = { type: 'offer', machine: 'compact', financing: 'loan', scenario: 'base' };
const invest = [assumptions, offer, { type: 'commit' }];
const close = month => ({ type: 'close', month });
const yearHalf = Array.from({ length: 6 }, (_, index) => close(index + 1));
const project = events => projectRun(events);
async function saved(events) {
  const encoded = await exportRun(events);
  const loaded = await importRun(encoded);
  assert.deepEqual(loaded.projection, project(events));
  assert.equal(await exportRun(loaded.events), encoded);
  return loaded;
}

test('M1 · Gleiche 120 Stück, drei Varianten, abgezinster Restwert und Kapazitätswirkung', () => {
  const { alternatives } = compareInvestment(defaults);
  assert.equal(alternatives.length, 3);
  assert.equal(alternatives[1].paymentSeries[0], -1400000);
  assert.equal(alternatives[1].paymentSeries.at(-1), alternatives[1].annualNetCents + 200000);
  assert.equal(alternatives[1].capitalValueCents, Math.round(alternatives[1].paymentSeries
    .reduce((sum, amount, year) => sum + amount / 1.08 ** year, 0)));
  const current = financePlan({ ...offer, machine: 'current', financing: 'cash' });
  assert.equal(project(invest).quote.periods[0].capacityUnits - current.periods[0].capacityUnits, 4);
  assert.throws(() => project([{ ...assumptions, quantity: 0 }]), /Menge/);
});
test('M2/M3/M8 · Tragfähiger Kauf und positives Ergebnis trotz abgelehntem Stresskauf', async () => {
  const funded = await saved(invest);
  assert.equal(funded.projection.quote.periods.length, 6);
  assert.ok(funded.projection.quote.eligible);
  const stress = [assumptions, { ...offer, scenario: 'stress' }];
  const denied = await saved(stress);
  assert.equal(denied.projection.quote.eligible, false);
  assert.ok(denied.projection.quote.periods[0].resultCents > 0);
  assert.ok(denied.projection.quote.lowestBankCents < 0);
  assert.throws(() => project([...stress, { type: 'commit' }]), /Kapitalbedarf/);
  const q = funded.projection.quote;
  assert.equal(q.capital.totalCents, q.capital.purchaseCents + q.capital.installationCents + q.capital.workingCapitalCents);
  for (const row of q.periods) assert.equal(row.endingBankCents, row.openingBankCents + row.receiptsCents - row.paymentsCents);
  assert.equal(q.offer.schedule.at(-1).balanceCents, 0);
  const principal = q.offer.schedule.reduce((sum, row) => sum + row.principalCents, 0);
  assert.equal(principal, q.offer.principalCents);
  const leasing = financePlan({ ...offer, financing: 'lease' });
  const cash = financePlan({ ...offer, financing: 'cash' });
  assert.ok(leasing.offer.leaseMonthlyCents > 0);
  assert.equal(cash.offer.initialPaymentCents, 1400000);
});
test('M4/M8 · Sechs reconciliierte Monate, Restore und Doppelausführung blockiert', async () => {
  const loaded = await saved([...invest, ...yearHalf.slice(0, 3)]);
  const result = project([...loaded.events, ...yearHalf.slice(3)]);
  assert.deepEqual(result, project([...invest, ...yearHalf]));
  const { months, ledger } = result.books;
  assert.equal(months.length, 6);
  assert.ok(months.every(m => Object.values(m.checks).every(Boolean)));
  assert.equal(new Set(ledger.map(e => e.id)).size, ledger.length);
  assert.ok(ledger.some(e => e.id === 'KREDIT-01' && e.credit === 'Darlehen'));
  assert.ok(ledger.some(e => e.id === 'AFA-6' && e.credit === 'Maschinen'));
  assert.equal(months[0].bankCents, 1016936);
  assert.equal(months[5].bankCents, 2151616);
  assert.throws(() => project([...loaded.events, close(3)]), /genau einmal/);
});
test('M5 · BAB fix/variabel, drei Pools und zwei Kostenträger über drei Monate', () => {
  const drivers = { type: 'drivers', machine: [5, 17], area: [1, 2] };
  const { months } = project([drivers, ...invest, ...yearHalf.slice(0, 3)]).books;
  for (const m of months) {
    assert.equal(m.bab.pools.length, 3);
    assert.equal(m.bab.jobs.length, 2);
    assert.equal(m.bab.allocatedCents, m.bab.poolTotalCents);
    assert.equal(m.bab.pools[0].nature, 'Fix');
    assert.equal(m.bab.pools[1].nature, 'Variabel');
    assert.ok(m.bab.pools.every(pool => Number.isFinite(pool.planRate) && Number.isFinite(pool.actualRate)));
  }
  assert.notDeepEqual(months[0].bab.pools[1].cuts, project([...invest, close(1)]).books.months[0].bab.pools[1].cuts);
});
test('M6/M8 · Maßnahme mit identischem Vergleich über drei Monate erst ab Ausführung', async () => {
  const planned = [...invest, close(1), { type: 'measure', month: 2 }];
  const { events, projection } = await saved(planned);
  assert.equal(projection.books.months[0].reduction, 0);
  const applied = project([...events, close(2), close(3)]);
  assert.equal(applied.books.months[1].reduction, 6000);
  assert.equal(applied.books.months[2].bankCents - applied.baseline.months[2].bankCents, 12000);
  assert.equal(applied.books.months[2].resultCents - applied.baseline.months[2].resultCents, 6000);
  assert.equal(applied.books.months[2].bab.contributionCents - applied.baseline.months[2].bab.contributionCents, 6000);
});
test('M7 · Zehn Aufgaben, fünf Bereiche, Fälle und Rückmeldung', async () => {
  assert.equal(learningTasks.length, 10);
  for (const area of new Set(learningTasks.map(item => item.area))) assert.equal(learningTasks.filter(item => item.area === area).length, 2);
  assert.equal(new Set(learningTasks.map(item => item.area)).size, 5);
  assert.ok(learningTasks.filter(item => item.level === 'Transferwissen').length >= 3);
  const selected = ['start', 'reject-0', 'approve-0', 'approve-1', 'approve-2'].map(action => ({ type: 'learn', action }));
  const loaded = await saved(selected);
  assert.ok(loaded.projection.learning.complete);
  assert.equal(loaded.projection.learning.evidence[0].proof, 'investment');
});
test('M8 · manipulierte oder unvollständige Spielstände werden abgewiesen', async () => {
  const encoded = await exportRun(invest);
  await assert.rejects(importRun(encoded.slice(0, -20)));
  const changed = JSON.parse(encoded);
  changed.events[0].quantity++;
  await assert.rejects(importRun(JSON.stringify(changed)), /Integritätsprüfung/);
});

test('Retest · Nullmengen belasten keinen Auftrag, Kapazitätsgrenze sperrt Überplanung und Tiefstand hat Datum', () => {
  const low = project([{ ...assumptions, quantity: 1 }, ...invest.slice(1), close(1), close(2)]);
  const bab = low.books.months[1].bab;
  assert.equal(bab.allocatedCents, 0);
  assert.equal(bab.unallocatedCents, bab.poolTotalCents);
  const over = [{ ...assumptions, quantity: 181 }, offer];
  assert.match(project(over).quote.reason, /Monatskapazität/);
  assert.throws(() => project([...over, { type: 'commit' }]), /Kapitalbedarf/);
  const safe = financePlan({ ...offer, quantity: 180 });
  assert.equal(safe.periods[0].capacityUnits, 15);
  assert.ok(safe.periods.every(row => row.lowestBankDate <= row.closeDate && row.lowestBankCents <= row.endingBankCents));
});
