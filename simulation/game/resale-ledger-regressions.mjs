import assert from 'node:assert/strict';
import test from 'node:test';
import { applyFinancialEffects, closeLedgerMonth, createLedger, vatReturns } from './ledger.mjs';
const orderId = 'O001';
const resaleSource = {
  supplierOrderId: orderId,
  receiptId: 'goods-receipt:PO-RESALE-1',
  supplierInvoiceId: 'SUP-RESALE-1',
};
const effect = (id, kind, amount, day, extra = {}) => ({ id, kind, amount, orderId, day, ...extra });
const receipt = effect(resaleSource.receiptId, 'purchase-receipt', 200000, 3,
  { inventoryKind: 'resale-goods', movementId: 'L-O001-receipt' });
const supplierInvoice = effect('supplier-invoice:RESALE-1', 'supplier-invoice', 200000, 3,
  { invoiceId: resaleSource.supplierInvoiceId });
const supplierPayment = effect('supplier-payment:RESALE-1', 'supplier-payment', 238000, 4,
  { invoiceId: resaleSource.supplierInvoiceId });
const shipment = effect('taxable-performance:RESALE-1', 'taxable-performance', 300000, 8,
  { performanceId: 'DELIVERY-RESALE-1', resaleSource });
const customerInvoice = effect('customer-invoice:RESALE-1', 'customer-invoice', 300000, 8,
  { invoiceId: 'INV-RESALE-1', paymentTermDays: 14, resaleSource });
const customerPayment = effect('customer-payment:RESALE-1', 'customer-payment', 357000, 22,
  { invoiceId: 'INV-RESALE-1' });

function assertRejectedUnchanged(ledger, effects, pattern) {
  const before = structuredClone(ledger);
  assert.throws(() => applyFinancialEffects(ledger, effects), pattern);
  assert.deepEqual(ledger, before);
}

test('I08: zugekaufte Fertigware wird zum gelandeten Nettowert als Bestand geführt und erst beim Verkauf COGS', () => {
  const opening = createLedger({ regularVat: true });
  const received = applyFinancialEffects(opening, [receipt]);
  assert.equal(received.balances.finished, 200000);
  assert.equal(received.balances.material, 0);
  assert.equal(received.balances.receivedNotInvoiced, -200000);

  const invoiced = applyFinancialEffects(received, [supplierInvoice]);
  assert.equal(invoiced.balances.inputVat, 38000);
  assert.equal(invoiced.balances.payable, -238000);
  assert.equal(invoiced.balances.finished, 200000);
  const paid = applyFinancialEffects(invoiced, [supplierPayment]);
  assert.equal(paid.balances.bank, 762000);
  assert.equal(paid.balances.finished, 200000);
  assert.equal(paid.balances.cogs, 0);

  const shipped = applyFinancialEffects(paid, [shipment]);
  assert.equal(shipped.balances.outputVat, -57000);
  assert.equal(shipped.balances.unbilledVat, 57000);
  assert.equal(shipped.orders[orderId].receipt.reservedForOrder, orderId);
  assert.equal(shipped.balances.cogs, 0);

  const sold = applyFinancialEffects(shipped, [customerInvoice]);
  assert.equal(sold.balances.finished, 0);
  assert.equal(sold.balances.cogs, 200000);
  assert.equal(sold.balances.revenue, -300000);
  assert.equal(sold.balances.receivable, 357000);
  assert.equal(sold.balances.unbilledVat, 0);
  assert.equal(sold.orders[orderId].customerInvoice.cogsCents, 200000);
  assert.equal(sold.orders[orderId].receipt.soldByInvoiceId, 'INV-RESALE-1');

  const settled = applyFinancialEffects(sold, [customerPayment]);
  const closed = closeLedgerMonth(settled, '2027-01');
  const january = closed.months[0];
  assert.equal(january.reconciliation, 'PASS');
  assert.equal(january.totalDebitCents, january.totalCreditCents);
  assert.equal(january.bankClosingCents, 1119000);
  assert.equal(january.payableCents, 0);
  assert.equal(january.receivableCents, 0);
  assert.equal(january.finishedCents, 0);
  assert.equal(january.cogsCents, 200000);
  assert.equal(vatReturns(closed).find(row => row.period === '2027-01').payableCents, 19000);
  assert.deepEqual(settled, applyFinancialEffects(opening,
    [receipt, supplierInvoice, supplierPayment, shipment, customerInvoice, customerPayment]));
  assert.equal(opening.journal.length, 1);
});

test('I08: Verkauf benötigt den versandgebundenen vollständigen Wareneingang und kann nicht doppelt verbrauchen', () => {
  const regular = createLedger({ regularVat: true });
  const receivedOnly = applyFinancialEffects(regular, [receipt]);
  assertRejectedUnchanged(receivedOnly, [shipment], /Lieferantenrechnung/);
  const received = applyFinancialEffects(regular, [receipt, supplierInvoice]);
  assertRejectedUnchanged(received, [customerInvoice], /zuvor belegten Versand/);

  const shipped = applyFinancialEffects(received, [shipment]);
  const wrongSource = { ...customerInvoice, resaleSource: { ...resaleSource, receiptId: 'other-receipt' } };
  assertRejectedUnchanged(shipped, [wrongSource], /Netto-Wareneingang/);
  const sold = applyFinancialEffects(shipped, [customerInvoice]);
  const secondShipment = { ...effect('taxable-performance:RESALE-2', 'taxable-performance', 300000, 9,
    { performanceId: 'DELIVERY-RESALE-2', resaleSource }), orderId: 'O002' };
  assertRejectedUnchanged(sold, [secondShipment], /bereits verkauft|reserviert/);
  assertRejectedUnchanged(received, [effect('production:RESALE-1', 'production-cost', 200000, 5,
    { materialAmount: 100000, laborAmount: 100000 })], /nicht als Eigenfertigung/);
});
