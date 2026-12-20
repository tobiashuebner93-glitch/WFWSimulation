import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger } from './ledger.mjs';

const original = 'O001';
const child = 'O002';
const event = (orderId, kind, day, amount, extra = {}) => ({ id: orderId + ':' + kind, kind, orderId, day, amount, ...extra });

function manufacture(orderId, day, cost, units) {
  return [
    event(orderId, 'purchase-receipt', day, cost, { movementId: 'L-' + orderId + '-receipt' }),
    event(orderId, 'supplier-invoice', day, cost, { invoiceId: 'LR-' + orderId }),
    event(orderId, 'production-cost', day + 1, cost, { movementId: 'L-' + orderId + '-consume',
      units, materialAmount: cost, laborAmount: 0 }),
  ];
}

const originalEvents = [...manufacture(original, 1, 20000, 4),
  event(original, 'taxable-performance', 7, 50000, { performanceId: 'LE-' + original }),
  event(original, 'customer-invoice', 7, 50000, { invoiceId: 'R-' + original, paymentDay: 22 })];
const originalPayment = event(original, 'customer-payment', 22, 59500, { invoiceId: 'R-' + original });
const replacement = event(child, 'warranty-replacement-delivered', 37, 6000, {
  id: 'WARRANTY:LE-' + child, originalOrderId: original, returnId: 'RT-' + original, proofId: 'LE-' + child,
});
const rent = { id: 'MIETE:2027-02', kind: 'operating-cost', category: 'premises', day: 58, amount: 10000 };
const costSource = { id: 'HK:' + rent.id + ':' + child, kind: 'manufacturing-adjustment', sourceId: rent.id,
  day: 59, orderId: child, amount: 1500 };

function fixture(pay = true) {
  const opening = createLedger({ regularVat: true });
  const billed = applyFinancialEffects(opening, pay ? [...originalEvents, originalPayment] : originalEvents);
  return applyFinancialEffects(closeLedgerMonth(billed, '2027-01'), manufacture(child, 33, 6000, 1));
}

function attachFebruaryCostReport(ledger) {
  const closed = closeLedgerMonth(ledger, '2027-02');
  const february = closed.months.at(-1);
  return { ...closed, months: [...closed.months.slice(0, -1), { ...february,
    costReport: { manufacturingPreview: [{ sourceId: rent.id, orderId: child, kind: 'manufacturing',
      cents: costSource.amount, reviewRequired: false }] } }] };
}

test('V13-I11: Tatsächliche Ersatzlieferung verbraucht Fertigwarenwert einmal ohne neuen Umsatz', () => {
  const ready = fixture();
  const delivered = applyFinancialEffects(ready, [replacement]);
  for (const account of ['bank', 'receivable', 'payable', 'revenue', 'cogs', 'inputVat', 'outputVat']) {
    assert.equal(delivered.balances[account], ready.balances[account], account);
  }
  assert.equal(ready.balances.finished, 6000);
  assert.equal(delivered.balances.finished, 0);
  assert.equal(delivered.balances.warrantyExpense, 6000);
  assert.equal(delivered.journal.at(-1).documentId, 'LE-O002');
  assert.equal(delivered.orders[child].warrantyReplacement.originalOrderId, original);
  assert.equal(delivered.orders[child].customerInvoice, undefined);
  const closed = attachFebruaryCostReport(applyFinancialEffects(delivered, [rent]));
  assert.equal(closed.months[1].warrantyExpenseCents, 6000);
  assert.equal(closed.months[1].revenueCents, 0);
  assert.equal(closed.months[1].cogsCents, 0);
  assert.equal(closed.months[1].reconciliation, 'PASS');

  const adjusted = applyFinancialEffects(closed, [costSource]);
  assert.equal(adjusted.balances.warrantyExpense, 7500);
  assert.equal(adjusted.balances.finished, 0);
  assert.equal(adjusted.balances.receivable, 0);
  assert.equal(adjusted.balances.cogs, closed.balances.cogs);
  assert.equal(adjusted.balances.bank, closed.balances.bank);
  const march = closeLedgerMonth(adjusted, '2027-03');
  assert.deepEqual(march.months.slice(0, 2), closed.months);
  assert.equal(march.months[2].warrantyExpenseCents, 1500);
  assert.equal(march.months[2].reconciliation, 'PASS');
});

test('V13-I11: Vor Lieferung qualifiziert zugeordnete Gemeinkosten gehören zum belegten Loswert', () => {
  const ready = attachFebruaryCostReport(applyFinancialEffects(fixture(), [rent]));
  const adjusted = applyFinancialEffects(ready, [costSource]);
  assert.equal(adjusted.balances.finished, 7500);
  assert.throws(() => applyFinancialEffects(adjusted, [{ ...replacement, day: 61 }]), /Herstellwert/);
  const delivered = applyFinancialEffects(adjusted, [{ ...replacement, day: 61, amount: 7500 }]);
  assert.equal(delivered.balances.warrantyExpense, 7500);
  assert.equal(delivered.balances.finished, 0);
  assert.equal(closeLedgerMonth(delivered, '2027-03').months[2].reconciliation, 'PASS');
});

test('V13-I11: Unbezahlter Ursprung, fremder Beleg und Doppelverbrauch werden atomar gesperrt', () => {
  const ready = fixture();
  function reject(ledger, effect, expected) {
    const before = structuredClone(ledger);
    assert.throws(() => applyFinancialEffects(ledger, [effect]), expected);
    assert.deepEqual(ledger, before);
  }
  reject(fixture(false), replacement, /bezahlten Inlandsauftrag/);
  reject(ready, { ...replacement, proofId: 'LE-O999' }, /Lieferbeleg/);
  reject(ready, { ...replacement, returnId: 'RT-O999' }, /Rücknahme-/);
  reject(ready, { ...replacement, orderId: original, proofId: 'LE-O001' }, /Inlandsauftrag/);
  reject(ready, { ...replacement, amount: 1 }, /Herstellwert/);
  const successful = applyFinancialEffects(ready, [replacement]);
  reject(successful, replacement, /bereits gebucht/);
  reject(successful, event(child, 'taxable-performance', 37, 6000, { performanceId: 'LE-' + child }), /Leistungsbeleg/);
  reject(successful, event(child, 'customer-invoice', 37, 6000, { invoiceId: 'R-' + child }), /offenen Auftrag/);
  const moreStock = applyFinancialEffects(successful, manufacture('O003', 39, 6000, 1));
  reject(moreStock, { ...replacement, orderId: 'O003', proofId: 'LE-O003', id: 'WARRANTY:LE-O003', day: 45 },
    /eindeutigen Rücknahme-/);
  const tampered = structuredClone(successful);
  tampered.journal.at(-1).lines[0].account = 'cogs';
  assert.throws(() => closeLedgerMonth(tampered, '2027-02'), /Ersatzaufwand/);
});
