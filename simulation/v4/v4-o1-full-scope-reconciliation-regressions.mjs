import assert from 'node:assert/strict';
import { runYear, scenarios } from './v4-o1-annual-macro-smoke.mjs';

for (const scenario of scenarios) {
  const { monthCloses } = await runYear(scenario);
  assert.equal(monthCloses.length, 12);
  const seen = new Set();
  for (const { period, coveredStatus, status, monthPostings, reconciled } of monthCloses) {
    assert.equal(coveredStatus, 'PASS');
    assert.equal(status, 'PENDING');
    const movements = new Map(Object.keys(reconciled.opening).map(account => [account, 0]));
    let debit = 0;
    let credit = 0;
    for (const posting of monthPostings) {
      assert.ok(posting.sourceRef);
      assert.equal(posting.date.slice(0, 7), period);
      assert.ok(!seen.has(posting.sourceEventId), posting.sourceEventId);
      seen.add(posting.sourceEventId);
      for (const line of posting.lines) {
        assert.ok(movements.has(line.account));
        movements.set(line.account, movements.get(line.account) + line.debitCents - line.creditCents);
        debit += line.debitCents;
        credit += line.creditCents;
      }
    }
    assert.equal(debit, credit);
    assert.equal(reconciled.debitCents, debit);
    assert.equal(reconciled.creditCents, credit);
    assert.deepEqual(reconciled.evidence.map(entry => entry.sourceEventId).sort(),
      monthPostings.map(entry => entry.sourceEventId).sort());
    for (const [account, amount] of movements) {
      assert.equal(reconciled.movements[account], amount);
      assert.equal(reconciled.closing[account], reconciled.opening[account] + amount);
    }
    assert.equal(reconciled.bankChangeCents, movements.get('Bank'));
    const results = ['Umsatz', 'Herstellkosten des Umsatzes', 'Übrige Gemeinkosten', 'Forderungsausfall'];
    assert.equal(reconciled.resultCents, 0 - results.reduce((sum, account) => sum + movements.get(account), 0));
    const assetAccounts = ['Bank', 'Forderungen', 'Rohmaterial', 'Unfertige Erzeugnisse', 'Fertigware'];
    assert.equal(reconciled.assetsCents, assetAccounts.reduce((sum, account) => sum + reconciled.closing[account], 0));
    assert.equal(reconciled.assetsCents, reconciled.capitalAndLiabilitiesCents);
  }
  console.log(`${scenario.id}: 12 Monate mit Belegmenge, Soll/Haben, Vorträgen, Ergebnis und Cash PASS`);
}
