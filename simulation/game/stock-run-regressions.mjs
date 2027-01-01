import test from 'node:test';
import assert from 'node:assert/strict';
import { previewStockQuotes } from './operations.mjs';
import { exportRun, garageStart, importRun, previewStockIssue, projectRun } from './run.mjs';

const order = { domain: 'stock', action: { kind: 'order', material: 'steel', units: 3, supplierId: 'online' } };
const receive = { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-1' } };
const nextDay = { domain: 'clock', action: 'next-day' };

test('0.15: offene Bewertung bleibt am Stichtag sichtbar, auch nach Rechnung und Replay', async () => {
  const { unitCents, freightCents, totalCents, arrivalDay } =
    previewStockQuotes(projectRun([garageStart]), 'steel', 4).find(row => row.id === 'online');
  const purchase = { domain: 'stock', action: { kind: 'order-from-offer-v2', material: 'steel',
    units: 4, supplierId: 'online', offer: { unitCents, freightCents, totalCents, arrivalDay } } };
  const events = [garageStart, purchase, ...Array(30).fill(nextDay), receive];
  const invoice = { domain: 'stock', action: { kind: 'post-invoice', id: 'VORRAT-1' } };
  const onTime = projectRun([...events, invoice, nextDay]);
  assert.equal(onTime.closes[0].valuationStatus, undefined);
  const february = projectRun([...events, nextDay]);
  const january = february.closes[0];
  assert.equal(january.valuationStatus, 'PENDING');
  assert.equal(january.reconciliation, 'PASS');
  assert.deepEqual(january.pendingStockReceipts, [{
    purchaseId: 'VORRAT-1', receiptId: 'VORRAT-1:WE', day: 30, units: 4,
    material: 'steel', materialLabel: 'Stahl', unit: 'kg',
  }]);
  assert.equal(february.balances.material, 0);
  assert.equal(february.balances.inputVat, 0);
  const booked = projectRun([...events, nextDay, invoice]);
  assert.deepEqual(booked.closes[0], january);
  assert.equal(booked.balances.material, totalCents);
  assert.equal(booked.balances.inputVat, 1286);
  assert.equal(booked.balances.payable, -8056);
  assert.throws(() => projectRun([...events, nextDay, invoice, invoice]), /Rechnung|Beleg|Wareneingang/);
  const later = [...events, ...Array(29).fill(nextDay), invoice, ...Array(31).fill(nextDay)];
  const marchClose = projectRun(later);
  assert.deepEqual(marchClose.closes.map(close => close.valuationStatus), ['PENDING', 'PENDING', undefined]);
  assert.deepEqual(marchClose.closes[1].pendingStockReceipts, january.pendingStockReceipts);
  assert.equal(marchClose.finance.summary.filter(line => line.includes('Wertabschluss offen')).length, 2);
  const restored = (await importRun(await exportRun(later))).projection;
  assert.deepEqual(restored.closes, marchClose.closes);
  assert.deepEqual(restored.balances, marchClose.balances);
  assert.deepEqual(restored.finance, marchClose.finance);
});

test('0.15 M1: auftragsfreie Bestellung und späterer Eingang im gemeinsamen Betrieb', () => {
  const opening = projectRun([garageStart]);
  const ordered = projectRun([garageStart, order]);
  assert.equal(ordered.stockPurchasing.purchases.length, 1);
  assert.deepEqual(ordered.stockPurchasing.purchases[0], {
    id: 'VORRAT-1', day: 0, material: 'steel', units: 3, supplierId: 'online',
    quotedUnitCents: 155, quotedFreightCents: 750, quotedNetCents: 1215, arrivalDay: 5,
    valuationStatus: 'PENDING',
  });
  assert.equal(ordered.stockPurchasing.purchases[0].receipt, undefined);
  assert.equal(ordered.balances.bank, opening.balances.bank);
  assert.deepEqual(ordered.finance, opening.finance);

  const beforeArrival = [garageStart, order, nextDay, nextDay, nextDay, nextDay];
  assert.throws(() => projectRun([...beforeArrival, receive]), /Wareneingang/);
  const arrived = [...beforeArrival, nextDay];
  const received = projectRun([...arrived, receive]);
  assert.equal(received.stockPurchasing.purchases[0].receipt.day, 5);
  assert.equal(received.stockPurchasing.purchases[0].receipt.units, 3);
  assert.equal(received.stockPurchasing.purchases[0].receipt.remainingUnits, 3);
  assert.equal(received.stockPurchasing.purchases[0].receipt.netCents, undefined);
  assert.equal(received.stockPurchasing.purchases[0].valuationStatus, 'PENDING');
  assert.equal(received.balances.bank, projectRun(arrived).balances.bank);
  assert.deepEqual(received.finance, projectRun(arrived).finance);
  assert.throws(() => projectRun([...arrived, receive, receive]), /Wareneingang/);
});

test('0.15 M1: Mindestmenge und gemeinsamer Lagerraum sperren ungültige Eingänge', () => {
  assert.throws(() => projectRun([garageStart, {
    domain: 'stock', action: { kind: 'order', material: 'steel', units: 3, supplierId: 'wholesale' },
  }]), /Lieferangebot/);
  const orders = [garageStart,
    { domain: 'stock', action: { kind: 'order', material: 'steel', units: 60, supplierId: 'local' } },
    { domain: 'stock', action: { kind: 'order', material: 'steel', units: 30, supplierId: 'local' } },
    receive];
  assert.equal(projectRun(orders).stockPurchasing.purchases[0].receipt.units, 60);
  assert.throws(() => projectRun([...orders, {
    domain: 'stock', action: { kind: 'receive', id: 'VORRAT-2' },
  }]), /freie Plätze/);
});

test('0.15 M1: Bestellung und Eingang werden aus dem Spielstand ohne Doppelzugang rekonstruiert', async () => {
  const events = [garageStart, order, nextDay, nextDay, nextDay, nextDay, nextDay, receive];
  const saved = await exportRun(events);
  const restored = await importRun(saved);
  assert.deepEqual(restored.events, events);
  assert.deepEqual(restored.projection.stockPurchasing, projectRun(events).stockPurchasing);
  assert.equal(restored.projection.stockPurchasing.purchases[0].receipt.remainingUnits, 3);
  assert.throws(() => projectRun([...restored.events, receive]), /Wareneingang/);
});

const stockOrder = (units, supplierId) => ({ domain: 'stock', action: { kind: 'order', material: 'steel', units, supplierId } });
const receivingSecond = { domain: 'stock', action: { kind: 'receive', id: 'VORRAT-2' } };
const invoice = (number, netCents) => ({ domain: 'stock', action: {
  kind: 'invoice-evidence', id: 'VORRAT-' + number, receiptId: 'VORRAT-' + number + ':WE',
  invoiceId: 'LR-' + number, netCents, sourceRef: 'Szenariobeleg-' + number,
} });
const firstInvoice = invoice(1, 1764);
const secondInvoice = invoice(2, 1370);
const offer = { domain: 'operations', action: 'order-O001-offer-value' };
const afterArrival = [garageStart, stockOrder(9, 'local'), receive, stockOrder(4, 'online'),
  nextDay, nextDay, nextDay, offer, nextDay, nextDay, receivingSecond];

test('0.15 M1: unverifizierte Entnahmevorschau bindet den tatsächlichen Fertigungsauftrag ohne Bestandsänderung', async () => {
  const events = [...afterArrival, firstInvoice, secondInvoice, nextDay];
  const baseline = projectRun([...afterArrival, nextDay]);
  const projected = projectRun(events);
  assert.equal(projected.operations.orders[0].status, 'contract');
  assert.equal(projected.stockPurchasing.purchases[1].valuationStatus, 'PENDING');
  assert.deepEqual(projected.stockPurchasing.purchases[1].invoiceEvidence, {
    id: 'LR-2', day: 5, receiptId: 'VORRAT-2:WE', netCents: 1370,
    sourceRef: 'Szenariobeleg-2', status: 'UNVERIFIED',
  });
  assert.deepEqual(projected.finance, baseline.finance);
  assert.deepEqual(projected.balances, baseline.balances);
  assert.deepEqual(projected.operations, baseline.operations);
  assert.deepEqual(projected.stockPurchasing.purchases.map(row => row.receipt.remainingUnits), [9, 4]);
  const expected = {
    status: 'UNVERIFIED_PREVIEW', posted: false, day: 6, orderId: 'O001', material: 'steel', units: 12,
    estimatedNetCents: 2893,
    lots: [
      { purchaseId: 'VORRAT-1', receiptId: 'VORRAT-1:WE', invoiceId: 'LR-1', units: 9 },
      { purchaseId: 'VORRAT-2', receiptId: 'VORRAT-2:WE', invoiceId: 'LR-2', units: 3 },
    ],
    remaining: { units: 1, estimatedNetCents: 241 },
  };
  assert.deepEqual(previewStockIssue(events, 'O001'), expected);
  assert.deepEqual(previewStockIssue(events, 'O001'), expected);
  assert.deepEqual(projectRun(events), projected);
  const restored = await importRun(await exportRun(events));
  assert.deepEqual(restored.projection.stockPurchasing, projected.stockPurchasing);
  assert.deepEqual(previewStockIssue(restored.events, 'O001'), expected);
});

test('0.15 M1: wiederverwendete fiktive Belegreferenz verifiziert keinen Vorratswert', () => {
  const fictitiousSource = 'FREMD-FREI-ERFUNDEN';
  const submitted = [firstInvoice, secondInvoice].map(event => ({
    ...event, action: { ...event.action, sourceRef: fictitiousSource },
  }));
  const events = [...afterArrival, ...submitted, nextDay];
  const baseline = projectRun([...afterArrival, nextDay]);
  const projection = projectRun(events);
  for (const purchase of projection.stockPurchasing.purchases) {
    assert.equal(purchase.invoiceEvidence.sourceRef, fictitiousSource);
    assert.equal(purchase.invoiceEvidence.status, 'UNVERIFIED');
    assert.equal(purchase.valuationStatus, 'PENDING');
  }
  const preview = previewStockIssue(events, 'O001');
  assert.equal(preview.status, 'UNVERIFIED_PREVIEW');
  assert.equal(preview.posted, false);
  assert.equal(preview.netCents, undefined);
  assert.deepEqual(projection.finance, baseline.finance);
  assert.deepEqual(projection.balances, baseline.balances);
  assert.deepEqual(projection.operations, baseline.operations);
  assert.deepEqual(projection.stockPurchasing.purchases.map(row => row.receipt),
    baseline.stockPurchasing.purchases.map(row => row.receipt));
});

test('0.15 M1: Fremdbeleg, Doppelbeleg und kollidierender Materialbezug sperren die Vorschau', () => {
  const revise = fields => ({ ...secondInvoice, action: { ...secondInvoice.action, ...fields } });
  assert.throws(() => projectRun([...afterArrival.slice(0, -1), secondInvoice]), /Wareneingang/);
  assert.throws(() => projectRun([...afterArrival, revise({ receiptId: 'VORRAT-1:WE' })]), /Wareneingang/);
  assert.throws(() => projectRun([...afterArrival, revise({ netCents: 1369 })]), /Rechnung/);
  assert.throws(() => projectRun([...afterArrival, revise({ sourceRef: ' ' })]), /Rechnung/);
  assert.throws(() => projectRun([...afterArrival, firstInvoice, revise({ invoiceId: 'LR-1' })]), /Rechnung/);
  const evidence = [...afterArrival, firstInvoice, secondInvoice];
  assert.throws(() => projectRun([...evidence, secondInvoice]), /Rechnung/);
  assert.throws(() => previewStockIssue(evidence, 'O001'), /Fertigungsauftrag/);
  assert.throws(() => previewStockIssue([...afterArrival, firstInvoice, nextDay], 'O001'), /belegt/);
  assert.throws(() => previewStockIssue([...evidence, nextDay], 'O999'), /Fertigungsauftrag/);
  const ordered = [...evidence, nextDay, { domain: 'operations', action: 'order-O001-buy' }];
  assert.throws(() => previewStockIssue(ordered, 'O001'), /Materialbezug/);
});

test('0.15 M1: belegter freier Vorrat wird einmal reserviert und getrennt bezahlt', async () => {
  const postInvoice = id => ({ domain: 'stock', action: { kind: 'post-invoice', id } });
  const reserve = { domain: 'stock', action: { kind: 'reserve', orderId: 'O001' } };
  const pay = { domain: 'stock', action: { kind: 'pay-invoice', invoiceId: 'M1-LR-1' } };
  const events = [garageStart, stockOrder(9, 'local'), receive, postInvoice('VORRAT-1'),
    stockOrder(4, 'online'), nextDay, nextDay, nextDay, offer, nextDay, nextDay,
    receivingSecond, postInvoice('VORRAT-2'), nextDay, reserve];
  const result = projectRun(events);
  assert.equal(result.operations.orders[0].stockAllocationId, 'STOCK-O001');
  assert.equal(result.stockPurchasing.reservations[0].units, 12);
  assert.equal(result.stockPurchasing.reservations[0].netCents, 2893);
  assert.equal(result.stockPurchasing.purchases[1].receipt.remainingUnits, 1);
  assert.equal(result.balances.material, 3134);
  assert.equal(result.balances.payable, -3729);
  assert.equal(result.operations.inventory.occupied, 13);
  assert.throws(() => projectRun([...events, reserve]), /Reservierung|Materialbezug|belegt/);
  const restored = await importRun(await exportRun(events));
  assert.deepEqual(restored.projection.balances, result.balances);
  const settled = projectRun([...events, pay]);
  assert.equal(settled.balances.bank, result.balances.bank - 2099);
  assert.equal(settled.balances.payable, -1630);
  assert.equal(settled.balances.material, 3134);
  const production = [...events];
  let manufactured;
  for (let steps = 0; steps < 80; steps++) {
    const state = projectRun(production);
    if (state.operations.orders[0].status === 'manufactured') {
      manufactured = state;
      break;
    }
    if (state.learning.pending) production.push({ domain: 'learning', action: {
      type: 'stop-answer', id: state.learning.pending.id, option: 0,
    } });
    else production.push(nextDay);
  }
  assert.ok(manufactured, 'Der reservierte Auftrag muss ohne zweiten Einkauf fertig werden.');
  assert.equal(manufactured.effects.filter(row => row.kind === 'production-cost' && row.orderId === 'O001').length, 1);
  assert.equal(manufactured.operations.orders[0].materialCents, 2893);
  assert.equal(manufactured.balances.material, 241);
  assert.equal(manufactured.balances.payable, -3729);
  assert.deepEqual((await importRun(await exportRun(production))).projection.balances, manufactured.balances);
  let closed;
  for (let steps = 0; steps < 80; steps++) {
    const state = projectRun(production);
    if (state.closes.length > 0) {
      closed = state;
      break;
    }
    if (state.learning.pending) production.push({ domain: 'learning', action: {
      type: 'stop-answer', id: state.learning.pending.id, option: 0,
    } });
    else production.push(nextDay);
  }
  assert.ok(closed, 'Der Monatsabschluss muss nach dem Materialverbrauch erreichbar bleiben.');
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  assert.equal(closed.balances.material, 241);
  assert.equal(closed.balances.payable, -3729);
  assert.deepEqual((await importRun(await exportRun(production))).projection.balances, closed.balances);
});

test('0.15 M1: verspäteter Wareneingang verschiebt den einmaligen Modellbeleg und sein Zahlungsziel', async () => {
  const postInvoice = id => ({ domain: 'stock', action: { kind: 'post-invoice', id } });
  const events = [garageStart, stockOrder(9, 'local'), receive, postInvoice('VORRAT-1'),
    stockOrder(4, 'online'), nextDay, nextDay, nextDay, nextDay, nextDay, nextDay,
    receivingSecond, postInvoice('VORRAT-2')];
  const result = projectRun(events);
  const later = result.stockPurchasing.purchases[1];
  assert.equal(later.receipt.day, 6);
  assert.equal(later.invoiceEvidence.invoiceDay, 6);
  assert.equal(later.invoiceEvidence.dueDay, 19);
  assert.equal(later.invoiceEvidence.netCents, 1370);
  assert.equal(later.invoiceEvidence.taxCents, 260);
  assert.equal(later.invoiceEvidence.grossCents, 1630);
  assert.equal(result.balances.payable, -3729);
  assert.deepEqual((await importRun(await exportRun(events))).projection.balances, result.balances);
  assert.throws(() => projectRun([...events, postInvoice('VORRAT-2')]), /Rechnung|Beleg|Wareneingang/);
});
