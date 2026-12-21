import test from 'node:test';
import assert from 'node:assert/strict';
import { exportRun, garageStart, importRun, projectRun } from './run.mjs';

const nextDay = { domain: 'clock', action: 'next-day' };
const request = { domain: 'swiss-export', action: 'request' };
const op = action => ({ domain: 'operations', action });
const swiss = state => state.operations.orders.find(order => order.exportSwiss);

function advanceUntil(events, ready) {
  for (let steps = 0; steps < 48; steps++) {
    const state = projectRun(events);
    if (ready(state)) return state;
    const pending = state.learning.pending;
    events.push(pending ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } } : nextDay);
  }
  assert.fail('Schweizer Auftrag erreichte den erwarteten Spielzustand nicht.');
}

test('D-0264: Schweizer Auftrag hält CHF-Preis fest und bucht EUR-Zahlung mit Kursdifferenz', async () => {
  const events = [garageStart, nextDay, nextDay, nextDay, request];
  const inquiry = swiss(projectRun(events));
  const orderOp = verb => op('order-' + inquiry.id + '-' + verb);
  assert.throws(() => projectRun([...events, request]), /nicht verfügbar/);
  assert.throws(() => projectRun([...events, orderOp('offer-value-prepaid')]), /auf Rechnung/);
  events.push(orderOp('offer-value'));
  const contracted = advanceUntil(events, state => swiss(state).status === 'contract');
  const accepted = swiss(contracted);
  assert.match(contracted.learning.proofs.find(row => row.id === accepted.contractId).context, /792,00\sCHF/);
  assert.equal(accepted.offer.currency, 'CHF');
  assert.equal(accepted.offer.netCents, 79200);
  events.push(orderOp('buy-local'));
  advanceUntil(events, state => swiss(state).status === 'manufactured');
  events.push(orderOp('inspect'), orderOp('ship'));
  assert.throws(() => projectRun([...events, orderOp('document-export')]), /zugestellte Schweizer Lieferung/);
  advanceUntil(events, state => swiss(state).status === 'delivered');
  assert.throws(() => projectRun([...events, orderOp('invoice')]), /Ausgangsvermerk/);
  const close = [...events];
  const beforeClose = advanceUntil(close, state => state.date === '2027-01-31');
  assert.throws(() => projectRun([...close, nextDay]), /Monatsabschluss wartet auf Ausfuhrnachweis und CHF-Rechnung/);
  assert.deepEqual(projectRun(close), beforeClose);
  close.push(orderOp('document-export'), orderOp('invoice'));
  const ready = advanceUntil(close, state => state.date === '2027-02-01');
  assert.equal(ready.closes[0].reconciliation, 'PASS');
  assert.equal(ready.closes[0].exportRevenueCents, 83160);

  events.push(orderOp('document-export'), orderOp('pay-supplier'), orderOp('invoice'));
  const invoiced = projectRun(events);
  const localInvoice = swiss(invoiced).invoice;
  assert.equal(localInvoice.chfCents, accepted.offer.netCents);
  assert.equal(localInvoice.gross, 83160);
  assert.equal(invoiced.balances.receivable, 83160);
  assert.equal(invoiced.balances.exportRevenue, -83160);
  assert.equal(invoiced.balances.outputVat, 0);
  assert.ok(invoiced.balances.inputVat > 0);
  assert.equal(invoiced.effects.some(row => row.kind === 'taxable-performance' && row.orderId === inquiry.id), false);
  assert.equal(invoiced.effects.find(row => row.kind === 'export-invoice').proofId, swiss(invoiced).exportProof.id);
  const paid = advanceUntil(events, state => swiss(state).status === 'paid');
  const payment = swiss(paid).exportPayment;
  assert.ok([79200, 87120].includes(payment.eurCents));
  assert.equal(paid.balances.bank - invoiced.balances.bank, payment.eurCents);
  assert.equal(paid.balances.receivable, 0);
  assert.equal((paid.balances.fxGain ?? 0) + (paid.balances.fxLoss ?? 0), 83160 - payment.eurCents);
  assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
});
