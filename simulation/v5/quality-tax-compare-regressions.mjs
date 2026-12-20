import assert from 'node:assert/strict';
import { compareTaxCases, comparisonCases } from './quality-tax-compare.mjs';

const amounts = side => side.rows.map(row => [
  row.taxBasisCents, row.vatAssessedCents, row.profitCents, row.commercialCashCents, row.vatPaidCents, row.closingBankCents,
]);
const baseline = [
  [12000, 1520, 8000, -4760, 0, 995240],
  [20000, 2660, 14000, 30940, 1520, 1024660],
  [0, null, 0, 0, 2660, 1022000],
];
const [early, late] = compareTaxCases('receipt');
assert.deepEqual(amounts(early), baseline);
assert.deepEqual(amounts(late), [
  [12000, 2280, 8000, -4760, 0, 995240],
  [20000, 1900, 14000, 30940, 2280, 1023900],
  [0, null, 0, 0, 1900, 1022000],
]);
const [january, february] = compareTaxCases('output');
assert.deepEqual(amounts(january), baseline);
assert.deepEqual(amounts(february), baseline);
assert.notEqual(january.invoices[0].invoiceDate, february.invoices[0].invoiceDate);
const [januaryReduction, februaryReduction] = compareTaxCases('reduction');
assert.deepEqual(amounts(januaryReduction), [
  [10000, 1140, 6000, -4760, 0, 995240],
  [20000, 2660, 14000, 28560, 1140, 1022660],
  [0, null, 0, 0, 2660, 1020000],
]);
assert.deepEqual(amounts(februaryReduction), [
  [12000, 1520, 8000, -4760, 0, 995240],
  [18000, 2280, 12000, 28560, 1520, 1022280],
  [0, null, 0, 0, 2280, 1020000],
]);
for (const id of Object.keys(comparisonCases)) {
  const [first, second] = compareTaxCases(id);
  assert.deepEqual(first.invoices.map(row => row.netCents), second.invoices.map(row => row.netCents));
  assert.equal(first.closingBankCents, second.closingBankCents);
  assert.equal(first.rows.reduce((sum, row) => sum + row.profitCents, 0), second.rows.reduce((sum, row) => sum + row.profitCents, 0));
  for (const side of [first, second]) {
    assert.equal(side.rows.reduce((total, row) => total + row.commercialCashCents - row.vatPaidCents, 1000000), side.closingBankCents);
    assert.equal(side.rows.reduce((sum, row) => sum + (row.vatAssessedCents ?? 0) - row.vatPaidCents, 0), 0);
    assert.ok(side.rows.every(row => row.refs.length > 0));
  }
}
assert.throws(() => compareTaxCases('__proto__'), /Unbekannter Steuervergleich/);
console.log('V5 O6: drei quellengebundene Vergleichspaare, Bemessung, Ergebnis, Steuerzahlung und Bank centgenau PASS');
