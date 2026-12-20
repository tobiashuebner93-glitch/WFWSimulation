import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStockPurchasing, issueStock, orderStock, receiveStock, recordStockInvoice, stockMaterialBalance,
} from './stock-purchasing.mjs';

const steel = 'steel';
const quote = (units, unitCents, freightCents = 1) => ({
  id: 'regional', minUnits: 1, unitCents, freightCents, totalCents: unitCents * units + freightCents,
});
const first = () => orderStock(createStockPurchasing(), { day: 1, material: steel, units: 3,
  quote: quote(3, 101), arrivalDay: 2 });
const getFirst = () => receiveStock(first(), { day: 2, id: 'VORRAT-1', freeSlots: 5 });

test('T-0197: Belegter Vorrat aus zwei Bestellungen wird centgenau für spätere Aufträge verbraucht', () => {
  let state = recordStockInvoice(getFirst(), { day: 2, id: 'VORRAT-1', invoiceId: 'LR-1', netCents: 304 });
  state = orderStock(state, { day: 3, material: steel, units: 2, quote: quote(2, 201), arrivalDay: 5 });
  state = receiveStock(state, { day: 5, id: 'VORRAT-2', freeSlots: 2 });
  state = recordStockInvoice(state, { day: 5, id: 'VORRAT-2', invoiceId: 'LR-2', netCents: 403 });
  assert.deepEqual(stockMaterialBalance(state, steel), { units: 5, netCents: 707 });
  const partial = issueStock(state, { day: 7, issueId: 'AUF-E1', orderId: 'AUF-1', material: steel, units: 4 });
  assert.deepEqual(partial.issues[0], { id: 'AUF-E1', orderId: 'AUF-1', day: 7, material: steel, units: 4, netCents: 566,
    lots: [
      { purchaseId: 'VORRAT-1', receiptId: 'VORRAT-1:WE', invoiceId: 'LR-1', units: 3 },
      { purchaseId: 'VORRAT-2', receiptId: 'VORRAT-2:WE', invoiceId: 'LR-2', units: 1 },
    ] });
  assert.deepEqual(stockMaterialBalance(state, steel), { units: 5, netCents: 707 });
  assert.deepEqual(stockMaterialBalance(partial, steel), { units: 1, netCents: 141 });
  const final = issueStock(partial, { day: 7, issueId: 'AUF-E2', orderId: 'AUF-2', material: steel, units: 1 });
  assert.deepEqual(stockMaterialBalance(final, steel), { units: 0, netCents: 0 });
  assert.equal(final.issues[1].netCents, 141);
});

test('T-0197: Verfrühte, unbelegte, doppelte und nicht gedeckte Bewegungen werden abgelehnt', () => {
  const state = first();
  const receipt = { day: 2, id: 'VORRAT-1', freeSlots: 3 };
  assert.throws(() => receiveStock(state, { ...receipt, day: 1 }), /Wareneingang/);
  assert.throws(() => receiveStock(state, { ...receipt, freeSlots: 2 }), /freie Plätze/);
  const received = getFirst();
  assert.throws(() => receiveStock(received, receipt), /Wareneingang/);
  const issue = { day: 3, issueId: 'AUF-E1', orderId: 'AUF-1', material: steel, units: 1 };
  assert.throws(() => issueStock(received, issue), /belegt/);
  const invoice = { day: 3, id: 'VORRAT-1', invoiceId: 'LR-1', netCents: 304 };
  assert.throws(() => recordStockInvoice(received, { ...invoice, netCents: 1 }), /Rechnung/);
  const available = recordStockInvoice(received, invoice);
  assert.throws(() => recordStockInvoice(available, invoice), /Rechnung/);
  assert.throws(() => issueStock(available, { ...issue, units: 4 }), /Vorrat/);
  assert.throws(() => issueStock(issueStock(available, issue), issue), /eindeutige Kennung/);
});

test('T-0197: Derselbe Zielauftrag kann auch mit neuer Kennung nur einmal Material entnehmen', () => {
  const available = recordStockInvoice(getFirst(), { day: 2, id: 'VORRAT-1', invoiceId: 'LR-1', netCents: 304 });
  const issue = { day: 3, issueId: 'AUF-E1', orderId: 'AUF-1', material: steel, units: 1 };
  const issued = issueStock(available, issue);
  const before = structuredClone(issued);

  assert.throws(() => issueStock(issued, { ...issue, day: 4, issueId: 'AUF-E2' }), /Zielauftrag wurde bereits Material entnommen/);
  assert.deepEqual(issued, before);

  const otherOrder = issueStock(issued, { ...issue, day: 4, issueId: 'AUF-E2', orderId: 'AUF-2' });
  assert.deepEqual(stockMaterialBalance(otherOrder, steel), { units: 1, netCents: 101 });
});

test('T-0197: FIFO folgt am selben Tag der Reihenfolge der Wareneingänge', () => {
  let state = orderStock(first(), { day: 1, material: steel, units: 2, quote: quote(2, 201), arrivalDay: 2 });
  state = receiveStock(state, { day: 2, id: 'VORRAT-2', freeSlots: 5 });
  state = receiveStock(state, { day: 2, id: 'VORRAT-1', freeSlots: 3 });
  state = recordStockInvoice(state, { day: 2, id: 'VORRAT-1', invoiceId: 'LR-1', netCents: 304 });
  state = recordStockInvoice(state, { day: 2, id: 'VORRAT-2', invoiceId: 'LR-2', netCents: 403 });

  const issued = issueStock(state, { day: 2, issueId: 'AUF-E1', orderId: 'AUF-1', material: steel, units: 3 });
  assert.deepEqual(issued.issues[0].lots, [
    { purchaseId: 'VORRAT-2', receiptId: 'VORRAT-2:WE', invoiceId: 'LR-2', units: 2 },
    { purchaseId: 'VORRAT-1', receiptId: 'VORRAT-1:WE', invoiceId: 'LR-1', units: 1 },
  ]);
  assert.deepEqual(stockMaterialBalance(issued, steel), { units: 2, netCents: 283 });
});

test('T-0197: Angebot muss die ausgewählte Menge und Deckung abbilden', () => {
  const state = createStockPurchasing();
  const draft = { day: 0, material: steel, units: 3, quote: quote(3, 101), arrivalDay: 1 };
  assert.throws(() => orderStock(state, { ...draft, quote: { ...draft.quote, minUnits: 4 } }), /Lieferangebot/);
  assert.throws(() => orderStock(state, { ...draft, quote: { ...draft.quote, unavailable: 'Tageslimit' } }), /Lieferangebot/);
  assert.throws(() => orderStock(state, { ...draft, quote: quote(2, 101) }), /Lieferangebot/);
  assert.deepEqual(state, createStockPurchasing());
});
