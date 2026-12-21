import assert from 'node:assert/strict';
import { runYear, scenarios } from './v4-o1-annual-macro-smoke.mjs';
import { projectV4AccountDrilldown } from './v4-o2-account-drilldown.js';

for (const scenario of scenarios) {
  const { monthCloses } = await runYear(scenario, 'o2-account-drilldown-v1');
  for (const close of monthCloses) {
    const original = structuredClone(close);
    const allEntries = new Set();
    for (const account of Object.keys(close.reconciled.opening)) {
      const result = projectV4AccountDrilldown(close, account);
      assert.equal(result.openingCents + result.movementCents, result.closingCents);
      assert.equal(result.entries.reduce((sum, entry) => sum + entry.deltaCents, 0), result.movementCents);
      for (const entry of result.entries) {
        allEntries.add(JSON.stringify([entry.source, entry.sourceEventId]));
        const original = close.monthPostings.find(posting =>
          posting.source === entry.source && posting.sourceEventId === entry.sourceEventId);
        assert.ok(original);
        const { lines, ...reference } = original;
        const { lines: accountLines, deltaCents, ...actual } = entry;
        assert.deepEqual(actual, reference);
        assert.deepEqual(accountLines, lines.filter(line => line.account === account));
      }
    }
    assert.equal(allEntries.size, close.monthPostings.length);
    assert.deepEqual(close, original);
  }

  const january = monthCloses[0];
  const february = monthCloses[1];
  const invoiceMonth = monthCloses.find(close => close.reconciled.movements.Forderungen === scenario.grossCents);
  assert.ok(invoiceMonth);
  const receivable = projectV4AccountDrilldown(invoiceMonth, 'Forderungen');
  assert.deepEqual(receivable.entries.map(entry => [entry.sourceRef, entry.deltaCents]), [['LS-AUF-1', scenario.grossCents]]);
  const cogsMonth = monthCloses.find(close => close.reconciled.movements['Herstellkosten des Umsatzes'] === 3200);
  const cogs = projectV4AccountDrilldown(cogsMonth, 'Herstellkosten des Umsatzes');
  assert.deepEqual(cogs.entries.map(entry => [entry.sourceEventId, entry.deltaCents]), [['warenausgang:LS-AUF-1', 3200]]);
  assert.equal(projectV4AccountDrilldown(january, 'Eigenkapital').openingCents, -1000000);
  assert.equal(projectV4AccountDrilldown(february, 'Eigenkapital').entries.length, 0);

  const withPostings = monthCloses.find(close => close.monthPostings.length);
  const [posting] = withPostings.monthPostings;
  assert.throws(() => projectV4AccountDrilldown({
    ...withPostings, monthPostings: [...withPostings.monthPostings, posting],
  }, 'Bank'), /mehrfach/);
  assert.throws(() => projectV4AccountDrilldown({
    ...withPostings, monthPostings: withPostings.monthPostings.slice(1),
  }, 'Bank'), /stimmen nicht/);
  assert.throws(() => projectV4AccountDrilldown({
    ...withPostings, monthPostings: [{ ...posting, sourceRef: 'MANIPULIERT' }, ...withPostings.monthPostings.slice(1)],
  }, 'Bank'), /stimmen nicht/);
  assert.throws(() => projectV4AccountDrilldown(withPostings, 'Unbekannt'), /Konto/);
}
console.log('V4 O2: all accounts across 36 actual month closes, trace completeness and fail-closed proof PASS');
