import test from 'node:test';
import assert from 'node:assert/strict';
import { reserveStock } from './stock-purchasing.mjs';
import { applyFinancialEffects, registerStockAllocation, createLedger, postStockInvoice, payStockInvoice, isPostedStockInvoice, closeLedgerMonth, vatReturns } from './ledger.mjs';
import { isoDay } from './profile.mjs';

const start = (openingBankCents = 4000) => createLedger({ regularVat: true, openingBankCents });
function purchase(sequence, supplierId, units, unitCents, freightCents, arrivalDay) {
  const id = 'VORRAT-' + sequence;
  const netCents = units * unitCents + freightCents;
  return { id, day: 0, supplierId, material: 'steel', units, unitCents, freightCents, arrivalDay, netCents,
    receipt: { id: id + ':WE', day: arrivalDay, units, remainingUnits: units, netCents, sequence } };
}
const local = purchase(1, 'local', 9, 196, 0, 0);
const online = purchase(2, 'online', 4, 155, 750, 5);
const period = day => isoDay(day).slice(0, 7);

test('T-0209: unabhängige Inlandsbelege, keine künstlichen Aufträge, beweisgebundene Identität', () => {
  const original = start();
  const first = postStockInvoice(original, local, 0);
  const ledger = postStockInvoice(first, online, 5);
  assert.equal(Object.hasOwn(original, 'stockInvoices'), false);
  assert.equal(original.journal.length, 1);
  assert.equal(first.balances.material, 1764);
  assert.deepEqual(ledger.orders, {});
  const proof = ledger.stockInvoices[local.id];
  assert.ok(Object.isFrozen(proof) && isPostedStockInvoice(proof));
  assert.equal(isPostedStockInvoice({ ...proof }), false);
  assert.equal(isPostedStockInvoice(structuredClone(proof)), false);
  assert.equal(ledger.balances.material, 3134);
  assert.equal(ledger.balances.receivedNotInvoiced, 0);
  assert.equal(ledger.balances.inputVat, 595);
  assert.equal(ledger.balances.payable, -3729);
  assert.equal(ledger.balances.bank, 4000);
  assert.equal(ledger.journal.length, 5);
  for (const entry of ledger.journal) {
    assert.equal(entry.lines.reduce((sum, line) => sum + line.debitCents - line.creditCents, 0), 0);
  }
  const closed = closeLedgerMonth(ledger, period(0));
  assert.equal(closed.months[0].payableCents, 3729);
  assert.equal(vatReturns(closed)[0].inputCents, 595);
  assert.throws(() => payStockInvoice(closed, proof.invoiceId, 6), /offenen Tag/);
  const paid = payStockInvoice(closed, proof.invoiceId, 32);
  assert.equal(paid.balances.bank, 1901);
  assert.equal(paid.balances.payable, -1630);
  assert.equal(closeLedgerMonth(paid, period(32)).months[1].payableCents, 1630);
  assert.equal(ledger.balances.bank, 4000);
  assert.throws(() => payStockInvoice(paid, proof.invoiceId, 32), /offene/);
  assert.throws(() => postStockInvoice(ledger, local, 5), /bereits/);
  assert.deepEqual(postStockInvoice(postStockInvoice(start(), local, 0), online, 5), ledger);
});

test('T-0209: keine Aufwertung freier Eingaben, kein Fremdbeleg oder rückdatierter Beleg', () => {
  const ledger = start();
  const snapshot = structuredClone(ledger);
  for (const changes of [{ supplierId: 'online' }, { material: 'wood' }, { units: 10 }, { netCents: 1763 },
    { invoice: { sourceRef: 'M1-BELEG-M1-LR-1', status: 'VERIFIED', netCents: 1764 } },
    { receipt: undefined }, { receipt: online.receipt }, { receipt: { ...local.receipt, day: 6 } }]) {
    assert.throws(() => postStockInvoice(ledger, { ...local, ...changes }, 5), /Modellbeleg/);
  }
  assert.throws(() => postStockInvoice(ledger, online, 4), /Modellbeleg/);
  assert.throws(() => postStockInvoice(ledger, { ...online, receipt: { ...online.receipt, day: 4 } }, 6), /Modellbeleg/);
  assert.throws(() => postStockInvoice(ledger, { ...online, arrivalDay: 4 }, 6), /Modellbeleg/);
  assert.throws(() => postStockInvoice(createLedger(), local, 0), /Regelbesteuerung/);
  assert.deepEqual(ledger, snapshot);
});

test('T-0209: keine Teilzahlung, kein automatischer Dispo und keine kopierte Freigabe', () => {
  const ledger = postStockInvoice(start(2098), local, 0);
  const snapshot = structuredClone(ledger);
  assert.throws(() => payStockInvoice(ledger, 'M1-LR-1', 1), /Bankguthaben/);
  assert.deepEqual(ledger, snapshot);
  assert.throws(() => payStockInvoice(snapshot, 'M1-LR-1', 1), /offene/);
  const paid = payStockInvoice(postStockInvoice(start(2099), local, 0), 'M1-LR-1', 0);
  assert.equal(paid.balances.bank, 0);
  assert.equal(paid.balances.payable, 0);
  paid.journal.at(-1).documentId = 'M1-LR-2';
  assert.throws(() => closeLedgerMonth(paid, period(0)), /Modellbeleg/);
});

test('T-0197: Lieferung am 7. Januar statt am 6. bestimmt Rechnung und Fälligkeit einmalig', () => {
  const delayed = { ...online, receipt: { ...online.receipt, day: 6 } };
  const replay = () => postStockInvoice(start(), delayed, 8);
  const ledger = replay();
  const proof = ledger.stockInvoices[online.id];
  assert.equal(isoDay(proof.deliveryDay), '2027-01-07');
  assert.equal(proof.invoiceDay, 6);
  assert.equal(proof.receivedDay, 8);
  assert.equal(isoDay(proof.dueDay), '2027-01-20');
  assert.equal(proof.invoiceId, 'M1-LR-2');
  assert.deepEqual([proof.netCents, proof.taxCents, proof.grossCents], [1370, 260, 1630]);
  assert.deepEqual(replay(), ledger);
  assert.throws(() => postStockInvoice(start(), delayed, 5), /Modellbeleg/);
  assert.throws(() => postStockInvoice(ledger, delayed, 9), /bereits/);
  assert.throws(() => postStockInvoice(ledger, local, 7), /offenen Tag/);
});

test('T-0197: Januar-Lieferung mit Rechnungszugang im Februar lässt Januar unverändert', () => {
  const delayed = { ...online, receipt: { ...online.receipt, day: 30 } };
  const january = closeLedgerMonth(start(), period(0));
  assert.throws(() => postStockInvoice(january, delayed, 30), /offenen Tag/);
  const ledger = postStockInvoice(january, delayed, 31);
  const closed = closeLedgerMonth(ledger, period(31));
  assert.equal(ledger.stockInvoices[online.id].invoiceDay, 30);
  assert.deepEqual(ledger.journal.slice(1).map(row => row.date), ['2027-02-01', '2027-02-01']);
  assert.deepEqual(closed.months.map(row => row.payableCents), [0, 1630]);
  assert.deepEqual(vatReturns(closed).map(row => row.inputCents), [0, 260]);
});

function stockCase(first = local, second = online) {
  const ledger = postStockInvoice(postStockInvoice(start(), first, first.receipt.day), second, second.receipt.day);
  const purchases = [first, second].map(row => {
    const proof = ledger.stockInvoices[row.id];
    return { ...row, invoice: { id: proof.invoiceId, day: proof.day, receiptId: proof.receiptId,
      netCents: proof.netCents, sourceRef: proof.documentId } };
  });
  const reserve = (id = 'O001') => reserveStock({ purchases, issues: [], lastDay: 5 }, {
    day: 6, allocationId: 'STOCK-' + id, verifiedInvoices: Object.values(ledger.stockInvoices),
    order: { id, status: 'contract', acceptedDay: 6, procurement: null,
      receiptDay: null, workMinutes: 0, spec: { material: 'steel', materialPerUnit: 2 }, offer: { units: 6 } },
  }).reservations[0];
  return { ledger, reserve };
}

test('T-0197: taggleiche Eingänge folgen der Lagersequenz trotz umgekehrter Rechnungsfolge', () => {
  const { ledger, reserve } = stockCase({ ...local, receipt: { ...local.receipt, day: 5, sequence: 2 } },
    { ...online, receipt: { ...online.receipt, sequence: 1 } });
  const allocation = reserve();
  assert.deepEqual(allocation.lots.map(row => [row.purchaseId, row.units]), [[online.id, 4], [local.id, 8]]);
  assert.equal(registerStockAllocation(ledger, allocation, 6).stockAllocations[0].netCents, 2893);
});

const cost = { id: 'FG-O001', kind: 'production-cost', day: 7, orderId: 'O001', movementId: 'L-O001-consume',
  stockAllocationId: 'STOCK-O001', materialAmount: 2893, laborAmount: 100, amount: 2993, units: 6 };

test('T-0209: Bindung ohne Buchung und Verbrauch zum gebundenen Wert genau einmal', () => {
  const { ledger, reserve } = stockCase();
  const allocation = reserve();
  const bound = registerStockAllocation(ledger, allocation, 6);
  assert.deepEqual(bound.journal, ledger.journal);
  assert.deepEqual(bound.balances, ledger.balances);
  const finished = applyFinancialEffects(bound, [cost]);
  assert.equal(finished.journal.length, ledger.journal.length + 1);
  assert.equal(finished.orders.O001.receipt, undefined);
  assert.equal(finished.orders.O001.production.stockAllocationId, allocation.id);
  assert.equal(finished.balances.material, 241);
  assert.equal(finished.balances.finished, 2993);
  assert.equal(finished.balances.wip, 0);
  assert.equal(finished.balances.payable, -3729);
  assert.equal(closeLedgerMonth(finished, period(0)).months[0].payableCents, 3729);
  assert.throws(() => applyFinancialEffects(finished, [{ ...cost, id: 'FG-DUP' }]), /Lagerbewegung/);
  const prior = closeLedgerMonth(bound, period(0));
  const later = applyFinancialEffects(prior, [{ ...cost, day: 32 }]);
  assert.equal(closeLedgerMonth(later, period(32)).months[1].inventoryCents, 3234);
  finished.orders.O001.production.stockAllocationId = 'FALSCH';
  assert.throws(() => closeLedgerMonth(finished, period(0)), /Vorratszuordnung/);
});

test('T-0209: fremde, kopierte, doppelte oder überbuchte Reservierung und zweiter Beschaffungsweg gesperrt', () => {
  const { ledger, reserve } = stockCase();
  const allocation = reserve();
  assert.throws(() => registerStockAllocation(ledger, { ...allocation }, 6), /Originalreservierung/);
  assert.throws(() => registerStockAllocation(stockCase().ledger, allocation, 6), /Originalreservierung/);
  assert.throws(() => applyFinancialEffects(ledger, [cost]), /Vorratszuordnung/);
  const bound = registerStockAllocation(ledger, allocation, 6);
  assert.throws(() => registerStockAllocation(bound, allocation, 6), /gebunden/);
  assert.throws(() => registerStockAllocation(bound, reserve('O002'), 6), /Durchschnittswert/);
  assert.throws(() => applyFinancialEffects(bound, [
    { id: 'WE', orderId: 'O001', kind: 'purchase-receipt', day: 6, amount: 10 },
  ]), /Vorratsmaterial/);
  for (const fields of [{ stockAllocationId: undefined }, { stockAllocationId: 'FALSCH' },
    { materialAmount: 2892, amount: 2992 }, { orderId: 'O002', movementId: 'L-O002-consume' }]) {
    assert.throws(() => applyFinancialEffects(bound, [{ ...cost, ...fields }]), /Vorratszuordnung/);
  }
  assert.equal(bound.balances.material, 3134);
  assert.deepEqual(bound.orders, {});
});
