import assert from 'node:assert/strict';
import { advanceOrderRun, createOrderRun, operations, projectOrderRun } from './v4-accounting-order-run.js';
import { buildAccountingOrderSave2Check } from './v4-accounting-order-save2-check.js';
import { projectV4OrderEvidence } from './v4-t0136-order-evidence.js';
import { projectV4MonthlyCustomerPostings, reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';

for (const scenario of ['payment', 'default']) {
  const order = operations.reduce(advanceOrderRun, createOrderRun(scenario));
  const view = projectOrderRun(order);
  const { save2 } = await buildAccountingOrderSave2Check(order, { live: true });
  const ledger = save2.financeLedger;
  const { runId } = ledger;
  const workshop = view.entries.filter(entry => ['ER-01', 'ZA-01', 'ME-01', 'WK-01', 'FE-01', 'LS-01'].includes(entry.id))
    .map(entry => ({
      runId, source: 'workshop', sourceEventId: entry.id, sourceRef: entry.id, date: entry.date,
      lines: entry.lines.filter(([, cents]) => cents !== 0)
        .map(([account, cents]) => ({ account, debitCents: Math.max(cents, 0), creditCents: Math.max(-cents, 0) })),
    }));
  let invoiceIds = ['AR-01'];
  if (scenario === 'payment') {
    const lot = view.entries.find(entry => entry.id === 'FE-01');
    const delivery = view.entries.find(entry => entry.id === 'LS-01');
    const evidence = projectV4OrderEvidence({ invoiceSource: save2.invoiceSource, finishedEvents: [
      { runId, date: lot.date, type: 'finished_lot', id: lot.id, sku: 'A-01', quantity: 1,
        sequence: 1, costCents: view.bab.finishedCostCents, costRefs: ['ME-01', 'WK-01'] },
      { runId, date: delivery.date, type: 'shipment', id: delivery.id, orderId: 'A-01', sku: 'A-01', quantity: 1 },
    ] });
    invoiceIds = evidence.sales.map(sale => sale.invoiceId);
    assert.deepEqual(invoiceIds, ['AR-01']);
    assert.equal(evidence.sales[0].costOfSalesCents, view.bab.finishedCostCents);
  }
  const projectCustomer = period => projectV4MonthlyCustomerPostings({ ledger, period, invoiceIds });
  const januaryCustomers = projectCustomer('2027-01');
  assert.equal(januaryCustomers.length, scenario === 'payment' ? 2 : 1);
  assert.ok(januaryCustomers.every(entry => entry.sourceRef === 'LS-01'));
  const januaryInput = {
    runId, period: '2027-01', opening: { Bank: 1000000, Eigenkapital: -1000000 },
    postings: [...workshop, ...januaryCustomers],
    expectedClosing: { bankCents: view.january.bank, receivableCents: view.january.receivable, payableCents: 0, simTaxCents: 1900 },
  };
  const january = reconcileV4MonthlyJournal(januaryInput);
  assert.equal(january.status, 'PASS');
  assert.equal(january.resultCents, 6000);
  assert.equal(january.assetsCents, 1007900);
  assert.equal(january.capitalAndLiabilitiesCents, january.assetsCents);
  assert.equal(january.bankChangeCents, scenario === 'payment' ? 5900 : -6000);
  assert.equal(january.debitCents, january.creditCents);
  const closing = reconcileV4MonthlyJournal({
    runId, period: '2027-02', opening: january.closing, postings: projectCustomer('2027-02'),
    expectedClosing: { bankCents: view.bank, receivableCents: 0, payableCents: 0, simTaxCents: scenario === 'payment' ? 1900 : 0 },
  });
  assert.equal(closing.status, 'PASS');
  assert.equal(closing.bankChangeCents, 0);
  assert.equal(closing.resultCents, scenario === 'payment' ? 0 : -10000);
  assert.equal(closing.evidence.length, scenario === 'payment' ? 0 : 2);
  assert.equal(closing.assetsCents, view.assets);
  assert.deepEqual(closing.closing, { ...view.balance, Werkstattverbindlichkeiten: 0 });

  assert.equal(reconcileV4MonthlyJournal({ ...januaryInput, expectedClosing: {} }).status, 'PENDING');
  assert.equal(reconcileV4MonthlyJournal({ ...januaryInput, expectedClosing: { bankCents: 1 } }).status, 'NONPASS');
  const first = januaryInput.postings[0];
  const verifyPosting = entry => reconcileV4MonthlyJournal({ ...januaryInput, postings: [entry, ...januaryInput.postings] });
  assert.throws(() => verifyPosting(first), /mehrfach/);
  assert.throws(() => verifyPosting({ ...first, runId: 'other' }), /Lauf und Periode/);
  assert.throws(() => verifyPosting({ ...first, date: '2027-02-01' }), /Lauf und Periode/);
  const wrong = structuredClone(first);
  wrong.lines[0].debitCents += 1;
  assert.throws(() => verifyPosting(wrong), /Soll und Haben/);
  assert.throws(() => projectV4MonthlyCustomerPostings({ ledger, period: '2027-01', invoiceIds: ['unknown'] }), /unbelegt/);
}
console.log('V4 monthly reconciliation: payment and loss, rollover, source checks, context exclusion and fail-closed validation PASS');
