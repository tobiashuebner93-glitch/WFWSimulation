import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getVarianceCase } from './v4-accounting-variance.js';
import { projectTwoMonthVariance } from './v4-accounting-multi-period-variance.js';

const result = projectTwoMonthVariance();
assert.deepEqual(result.months.map(row =>
  [row.period, row.planCents, row.actualCents, row.deltaCents, row.quantity, row.costObjectId]), [
  ['2027-01', 3000, 3600, 600, 1, 'A-01'],
  ['2027-02', 3000, 2400, -600, 1, 'A-01'],
]);
for (const [index, id] of ['higher', 'lower'].entries()) {
  const row = result.months[index];
  const source = getVarianceCase(id);
  assert.equal(row.actualCents, source.actualCents);
  assert.equal(row.planCents, source.planCents);
  assert.equal(row.cause, 'Werkstattkostenpool');
  assert.deepEqual(row.sourceRefs, ['ME-01', 'WK-01', 'FE-01']);
}
assert.deepEqual(result.measure, {
  period: '2027-02', action: 'Werkstattkostenpool senken',
  referenceCents: 3600, withMeasureCents: 2400, effectCents: -1200,
  referencePoolCents: 3200, withMeasurePoolCents: 800,
  sourceRefs: ['ME-01', 'WK-01', 'FE-01'],
});
assert.deepEqual(result, projectTwoMonthVariance());
const html = await readFile(new URL('./accounting-case.html', import.meta.url), 'utf8');
assert.match(html, /id="multiPeriodVariance"/);
assert.match(html, /Zwei Übungsmonate/);
assert.match(html, /v4-accounting-multi-period-variance-ui\.js/);
assert.match(html, /v4-accounting-learning-ui\.js/);
console.log('V4 O5: two period case projections, source evidence and distinct measure effect PASS');
