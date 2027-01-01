import test from 'node:test';
import assert from 'node:assert/strict';
import * as stockPurchasing from './stock-purchasing.mjs';
import { createLedger, postStockInvoice } from './ledger.mjs';
import {
  createStockPurchasing, issueStock, orderStock, receiveStock, recordStockInvoice, previewStockReservation,
  reserveStock, isReservedStockAllocation, stockMaterialBalance,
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

const reservableOrder = { id: 'O001', status: 'contract', acceptedDay: 6, procurement: null,
  receiptDay: null, workMinutes: 0, spec: { material: steel, materialPerUnit: 2 }, offer: { units: 2 } };
const stockForReservation = () => {
  let state = orderStock(getFirst(), { day: 3, material: steel, units: 2, quote: quote(2, 201), arrivalDay: 5 });
  state = receiveStock(state, { day: 5, id: 'VORRAT-2', freeSlots: 2 });
  state = recordStockInvoice(state, { day: 5, id: 'VORRAT-1', invoiceId: 'LR-1', netCents: 304, sourceRef: 'Beleg-1' });
  return recordStockInvoice(state, { day: 5, id: 'VORRAT-2', invoiceId: 'LR-2', netCents: 403, sourceRef: 'Beleg-2' });
};
const request = { day: 6, order: reservableOrder };

test('T-0208: Vorschau rechnet 566 Cent für vier Einheiten und belässt den gesamten Vorrat', () => {
  const state = stockForReservation();
  const expected = {
    status: 'UNVERIFIED_PREVIEW', posted: false, day: 6, orderId: 'O001', material: steel, units: 4,
    estimatedNetCents: 566,
    lots: [
      { purchaseId: 'VORRAT-1', receiptId: 'VORRAT-1:WE', invoiceId: 'LR-1', units: 3 },
      { purchaseId: 'VORRAT-2', receiptId: 'VORRAT-2:WE', invoiceId: 'LR-2', units: 1 },
    ],
    remaining: { units: 1, estimatedNetCents: 141 },
  };
  assert.deepEqual(previewStockReservation(state, request), expected);
  assert.deepEqual(previewStockReservation(state, request), expected);
  assert.deepEqual(stockMaterialBalance(state, steel), { units: 5, netCents: 707 });
  assert.deepEqual(state, stockForReservation());
});

test('T-0208: kopierte und selbst als geprüft markierte Rechnungsdaten ermöglichen keine Reservierung', () => {
  const state = stockForReservation();
  const original = structuredClone(state);
  const invoiceEvidence = state.purchases.map(purchase => ({
    ...purchase.invoice, sourceRef: 'erfunden', supplierId: purchase.supplierId, status: 'UNVERIFIED',
  }));
  const claimedVerified = invoiceEvidence.map(invoice => ({ ...invoice, status: 'VERIFIED' }));
  for (const verifiedInvoices of [undefined, invoiceEvidence, claimedVerified]) {
    const proposal = previewStockReservation(state, { ...request, verifiedInvoices });
    assert.equal(proposal.status, 'UNVERIFIED_PREVIEW');
    assert.equal(proposal.posted, false);
    assert.deepEqual(state, original);
  }
  assert.throws(() => reserveStock(state, { day: 6, allocationId: 'RES-UNVERIFIED',
    order: reservableOrder, verifiedInvoices: claimedVerified }), /geprüfte Vorratsrechnungen/);
  assert.deepEqual(state.issues, []);
});

test('T-0208: nur originale gebuchte Modellbelege erlauben die echte 2893-Cent-Reservierung', () => {
  let stock = orderStock(createStockPurchasing(), { day: 0, material: steel, units: 9,
    quote: { id: 'local', minUnits: 0, unitCents: 196, freightCents: 0, totalCents: 1764 }, arrivalDay: 0 });
  stock = receiveStock(stock, { day: 0, id: 'VORRAT-1', freeSlots: 80 });
  let ledger = postStockInvoice(createLedger({ regularVat: true }), stock.purchases[0], 0);
  const firstProof = ledger.stockInvoices['VORRAT-1'];
  stock = recordStockInvoice(stock, { day: 0, id: 'VORRAT-1', invoiceId: firstProof.invoiceId,
    netCents: firstProof.netCents, sourceRef: firstProof.documentId });
  stock = orderStock(stock, { day: 0, material: steel, units: 4,
    quote: { id: 'online', minUnits: 0, unitCents: 155, freightCents: 750, totalCents: 1370 }, arrivalDay: 5 });
  stock = receiveStock(stock, { day: 5, id: 'VORRAT-2', freeSlots: 71 });
  ledger = postStockInvoice(ledger, stock.purchases[1], 5);
  const secondProof = ledger.stockInvoices['VORRAT-2'];
  stock = recordStockInvoice(stock, { day: 5, id: 'VORRAT-2', invoiceId: secondProof.invoiceId,
    netCents: secondProof.netCents, sourceRef: secondProof.documentId });
  const order = { id: 'O001', status: 'contract', acceptedDay: 6, procurement: null,
    receiptDay: null, workMinutes: 0, spec: { material: steel, materialPerUnit: 2 }, offer: { units: 6 } };
  const request = { day: 6, allocationId: 'STOCK-O001', order, verifiedInvoices: Object.values(ledger.stockInvoices) };
  assert.throws(() => reserveStock(stock, { ...request,
    verifiedInvoices: request.verifiedInvoices.map(proof => ({ ...proof })) }), /geprüfte Vorratsrechnungen/);
  const reserved = reserveStock(stock, request);
  assert.deepEqual(stockMaterialBalance(reserved, steel), { units: 1, netCents: 241 });
  assert.equal(reserved.reservations[0].netCents, 2893);
  assert.equal(isReservedStockAllocation(reserved.reservations[0]), true);
  assert.equal(isReservedStockAllocation({ ...reserved.reservations[0] }), false);
  assert.equal(stockMaterialBalance(stock, steel).netCents, 3134);
  assert.equal(ledger.balances.material, 3134);
  assert.throws(() => issueStock(reserved, { day: 6, issueId: 'DOPPEL', orderId: 'O001',
    material: steel, units: 1 }), /Zielauftrag/);
});

test('T-0208: Vorschau sperrt fehlenden Beleg, falschen Bedarf und konkurrierende Beschaffung', () => {
  const state = stockForReservation();
  assert.throws(() => previewStockReservation(getFirst(), request), /Vorrat/);
  const withoutInvoice = { ...state, purchases: state.purchases.map((row, index) =>
    index === 0 ? { ...row, invoice: undefined } : row) };
  assert.throws(() => previewStockReservation(withoutInvoice, request), /belegt/);
  assert.throws(() => previewStockReservation(state, {
    ...request, order: { ...reservableOrder, spec: { material: 'aluminium', materialPerUnit: 1 } },
  }), /Vorrat/);
  assert.throws(() => previewStockReservation(state, {
    ...request, order: { ...reservableOrder, offer: { units: 3 } },
  }), /Vorrat/);
  assert.throws(() => previewStockReservation(state, {
    ...request, order: { ...reservableOrder, procurement: { id: 'B-O001' } },
  }), /Beschaffung/);
  assert.throws(() => previewStockReservation(state, {
    ...request, order: { ...reservableOrder, status: 'request' },
  }), /angenommenen Fertigungsauftrag/);
  assert.deepEqual(state, stockForReservation());
});
