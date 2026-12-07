import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOperation, createOperations, advanceOperations, operationActions, operationViews } from './operations.mjs';
import { dueDay, taxCents } from './profile.mjs';

function buildOrder(ops, id, kind, day) {
  applyOperation(ops, 'order-request-' + kind, day);
  for (const action of ['offer', 'accept', 'buy']) applyOperation(ops, 'order-' + id + '-' + action, day);
  return ops.orders.at(-1);
}

test('Kaufauftrag belegt eine unveränderte Preisfassung, Wareneingang, Erzeugniskosten, Lieferung, Rechnung und Zahlung', () => {
  const ops = createOperations();
  const order = buildOrder(ops, 'O001', 'kauf', 0);
  assert.equal(order.offer.netCents, 80000);
  assert.equal(order.procurement.units, 12);
  for (const day of [1, 2]) assert.deepEqual(advanceOperations(ops, day), []);
  const effects = advanceOperations(ops, 3);
  assert.deepEqual(effects.map(row => row.kind), ['purchase-receipt', 'supplier-invoice', 'production-cost']);
  assert.equal(effects[2].amount, effects[2].materialAmount + effects[2].laborAmount);
  assert.equal(ops.moves.reduce((sum, move) => sum + move.quantity, 0), 0);
  assert.deepEqual(advanceOperations(ops, 3), []);
  applyOperation(ops, 'order-O001-inspect', 3);
  applyOperation(ops, 'order-O001-ship', 3);
  assert.throws(() => applyOperation(ops, 'order-O001-invoice', 3), /aktuellen Auftragsstatus/);
  advanceOperations(ops, 4);
  const [invoice] = applyOperation(ops, 'order-O001-invoice', 4);
  assert.equal(invoice.amount, order.offer.netCents);
  assert.equal(order.invoice.due, dueDay(4));
  const [paid] = advanceOperations(ops, dueDay(4));
  assert.equal(paid.amount, invoice.amount + taxCents(invoice.amount));
  assert.equal(order.status, 'paid');
  assert.deepEqual(advanceOperations(ops, dueDay(4)), []);
});

test('Werk blockiert fehlendes Material, Herstellungsrecht, Gerät und Personal. Nur Bestellerabnahme gibt Werkrechnung frei.', () => {
  const ops = createOperations();
  const order = buildOrder(ops, 'O001', 'werk', 0);
  assert.match(order.offer.serviceScope, /beigestellte Kundenvorrichtungen instand setzen und zurücksenden/);
  assert.match(operationViews(ops, 0).orders[0].currentBlocker, /Herstellungsfreigabe/);
  assert.throws(() => applyOperation(ops, 'order-O001-assign-E01-60', 0), /Herstellungsfreigabe/);
  assert.equal(order.workMinutes, 0);
  applyOperation(ops, 'order-O001-rights', 0);
  assert.match(operationViews(ops, 0).orders[0].currentBlocker, /Arbeitsmittel/);
  assert.throws(() => applyOperation(ops, 'order-O001-assign-E01-60', 0), /Geräte/);
  assert.equal(order.workMinutes, 0);
  applyOperation(ops, 'machine-restore-mill', 0);
  assert.match(operationViews(ops, 0).orders[0].currentBlocker, /Material/);
  applyOperation(ops, 'employee-train-E02', 0);
  assert.throws(() => applyOperation(ops, 'employee-certify-E02', 0), /Praxisnachweis/);
  advanceOperations(ops, 3);
  assert.equal(order.workMinutes, 0);
  assert.match(order.blockers[0].detail, /unterwiesene/);
  applyOperation(ops, 'employee-certify-E02', 3);
  assert.ok(ops.people[1].training.proofId);
  advanceOperations(ops, 4);
  assert.equal(order.status, 'manufactured');
  applyOperation(ops, 'order-O001-inspect', 4);
  applyOperation(ops, 'order-O001-ship', 4);
  advanceOperations(ops, 5);
  assert.throws(() => applyOperation(ops, 'order-O001-invoice', 5), /Bestellerabnahme/);
  applyOperation(ops, 'order-O001-customer-acceptance', 5);
  assert.equal(order.workAcceptance.issuer, order.customer);
  const [invoice] = applyOperation(ops, 'order-O001-invoice', 5);
  assert.equal(invoice.amount, 150000);
  const [payment] = advanceOperations(ops, dueDay(5));
  assert.equal(payment.amount, 178500);
});

test('Priorität verschiebt bei Personalausfall die tatsächlich fertiggestellte Auftragsreihenfolge', () => {
  function prepare(priority) {
    const ops = createOperations();
    applyOperation(ops, 'employee-absence-E01', 0);
    buildOrder(ops, 'O001', 'kauf', 0);
    buildOrder(ops, 'O002', 'kauf', 0);
    if (priority) applyOperation(ops, 'order-O002-prioritize', 0);
    const effects = advanceOperations(ops, 3);
    return { ops, effects };
  }
  const ordinary = prepare(false);
  const expedited = prepare(true);
  assert.deepEqual(ordinary.effects.filter(row => row.kind === 'production-cost').map(row => row.orderId), ['O001']);
  assert.deepEqual(expedited.effects.filter(row => row.kind === 'production-cost').map(row => row.orderId), ['O002']);
  assert.ok(expedited.ops.work.every(row => row.employeeId === 'E02'));
  assert.ok(advanceOperations(expedited.ops, 4).some(row => row.orderId === 'O001' && row.kind === 'production-cost'));
});

test('Produktrevision wirkt auf mindestens zwei Folgemesswerte und verändert gebundene Aufträge nicht', () => {
  const ops = createOperations();
  const earlier = buildOrder(ops, 'O001', 'kauf', 0);
  const minutesBefore = operationViews(ops).employees[1].usableMinutes;
  applyOperation(ops, 'employee-coach-E02', 0);
  assert.ok(operationViews(ops).employees[1].usableMinutes > minutesBefore);
  applyOperation(ops, 'product-revise-plate', 0);
  const later = buildOrder(ops, 'O002', 'kauf', 0);
  assert.equal(earlier.spec.revision, 1);
  assert.equal(later.spec.revision, 2);
  assert.equal(earlier.procurement.units - later.procurement.units, 4);
  assert.equal(earlier.spec.minutesPerUnit - later.spec.minutesPerUnit, 20);
  assert.equal(earlier.offer.netCents, later.offer.netCents);
  assert.ok(!operationActions(ops, 0).some(option => option.id === 'product-revise-plate'));
});

test('Nachfrage und Materialpreis werden bei neuen Vorgängen angewendet; Lieferantenzahlung erfolgt manuell', () => {
  const ops = createOperations();
  const earlier = buildOrder(ops, 'O001', 'kauf', 0);
  ops.market = { demandIndex: 150, materialIndex: 110 };
  const later = buildOrder(ops, 'O002', 'kauf', 0);
  assert.equal(earlier.offer.units, 4);
  assert.equal(later.offer.units, 6);
  assert.equal(earlier.procurement.amount, 19200);
  assert.equal(later.procurement.amount, 31680);
  advanceOperations(ops, 3);
  const due = dueDay(3);
  assert.deepEqual(advanceOperations(ops, due), []);
  assert.equal(earlier.procurement.paidDay, null);
  const after = advanceOperations(ops, due + 1);
  assert.ok(after.every(row => row.kind !== 'supplier-payment'));
  const [paid] = applyOperation(ops, 'order-O001-pay-supplier', due + 1);
  assert.equal(paid.kind, 'supplier-payment');
  assert.equal(paid.amount, earlier.procurement.amount + taxCents(earlier.procurement.amount));
  assert.equal(paid.day, due + 1);
  assert.throws(() => applyOperation(ops, 'order-O001-pay-supplier', due + 1), /belegte offene Rechnung/);
  const other = createOperations();
  buildOrder(other, 'O001', 'kauf', 0);
  assert.throws(() => applyOperation(other, 'order-O001-pay-supplier', 0), /belegte offene Rechnung/);
});
test('Kundengegenangebot entsteht erst nach Entscheidung und bindet nur durch unveränderte fristgerechte Annahme', () => {
  const ops = createOperations();
  applyOperation(ops, 'order-request-kauf', 0);
  applyOperation(ops, 'order-O001-offer-negotiation', 0);
  const order = ops.orders[0];
  assert.equal(order.offer.netCents, 84000);
  assert.throws(() => applyOperation(ops, 'order-O001-accept', 0), /aktuellen Auftragsstatus/);
  assert.throws(() => applyOperation(ops, 'order-O001-buy', 0), /aktuellen Auftragsstatus/);
  assert.deepEqual(advanceOperations(ops, 1), []);
  assert.equal(order.status, 'counteroffered');
  assert.equal(order.offer.netCents, 80000);
  assert.equal(order.offer.replaces, order.offers[0].id);
  assert.equal(order.offer.validityEnd, 4);
  assert.equal(order.offer.units, order.offers[0].units);
  assert.equal(order.contractId, undefined);
  for (const day of [2, 3, 4]) assert.deepEqual(advanceOperations(ops, day), []);
  assert.ok(operationActions(ops, 4).some(action => action.id === 'order-O001-accept-counter'));
  assert.deepEqual(applyOperation(ops, 'order-O001-accept-counter', 4), []);
  assert.equal(order.acceptedDay, 4);
  assert.equal(order.status, 'contract');
  assert.throws(() => applyOperation(ops, 'order-O001-offer-negotiation', 4), /aktuellen Auftragsstatus/);
  assert.equal(order.offer.netCents, 80000);
});

test('Nicht beantwortete Angebote verfallen ohne Vertrag, Beschaffung oder überschreibbare Angebotsfassung', () => {
  const ops = createOperations();
  applyOperation(ops, 'order-request-kauf', 0);
  applyOperation(ops, 'order-O001-offer-negotiation', 0);
  applyOperation(ops, 'order-request-werk', 0);
  applyOperation(ops, 'order-O002-offer', 0);
  for (const day of [1, 2, 3, 4, 5, 6]) assert.deepEqual(advanceOperations(ops, day), []);
  assert.equal(ops.orders[0].expiredDay, 5);
  assert.equal(ops.orders[1].expiredDay, 6);
  assert.ok(ops.orders.every(order => order.status === 'expired' && !order.contractId && !order.procurement));
  assert.ok(!operationActions(ops, 6).some(action => /^order-O\d+-/.test(action.id)));
  assert.throws(() => applyOperation(ops, 'order-O001-accept-counter', 6), /Ablauf der Frist/);
  assert.throws(() => applyOperation(ops, 'order-O002-accept', 6), /Ablauf der Frist/);
});

test('Materialquarantäne trennt physischen Wareneingang, Freigabe und Herstellkosten ohne fiktiven Ausgleich', () => {
  const ops = createOperations();
  const order = buildOrder(ops, 'O001', 'kauf', 0);
  assert.deepEqual(applyOperation(ops, 'order-O001-hold-material', 0), []);
  const effects = advanceOperations(ops, 3);
  assert.deepEqual(effects.map(row => row.kind), ['purchase-receipt', 'supplier-invoice']);
  assert.equal(effects[0].movementId, ops.moves[0].id);
  assert.equal(order.procurement.quarantineStatus, 'held');
  assert.equal(operationViews(ops, 3).orders[0].reservedUnits, 12);
  assert.equal(operationViews(ops, 3).orders[0].availableUnits, 0);
  assert.match(operationViews(ops, 3).orders[0].currentBlocker, /Quarantäne/);
  assert.equal(order.workMinutes, 0);
  assert.deepEqual(applyOperation(ops, 'order-O001-release-material', 3), []);
  assert.equal(operationViews(ops, 3).orders[0].availableUnits, 12);
  assert.equal(ops.moves[1].id, order.procurement.releaseId);
  assert.equal(ops.moves[1].amount, 0);
  assert.throws(() => applyOperation(ops, 'order-O001-release-material', 3), /aktuellen Auftragsstatus/);
  const completed = advanceOperations(ops, 4);
  assert.deepEqual(completed.map(row => row.kind), ['production-cost']);
  assert.equal(completed[0].materialAmount, effects[0].amount);
  assert.equal(ops.moves.reduce((sum, move) => sum + move.quantity, 0), 0);
});

test('Mehrere manuelle Tagesblöcke führen dieselbe Person zu unterschiedlichen Aufträgen und nutzen genau ihre Restkapazität', () => {
  const ops = createOperations();
  buildOrder(ops, 'O001', 'kauf', 0);
  buildOrder(ops, 'O002', 'kauf', 0);
  for (const id of ['order-O002-assign-E01-120', 'order-O001-assign-E01-120',
    'order-O002-assign-E01-120', 'order-O001-assign-E01-60']) {
    assert.ok(operationActions(ops, 0).some(action => action.id === id));
    applyOperation(ops, id, 0);
  }
  assert.throws(() => applyOperation(ops, 'order-O002-assign-E01-60', 0), /Tageskapazität/);
  const effects = advanceOperations(ops, 3);
  assert.deepEqual(effects.filter(row => row.kind === 'production-cost').map(row => row.orderId), ['O001', 'O002']);
  const view = operationViews(ops, 3);
  assert.deepEqual(view.assignments.map(row => [row.orderId, row.employeeId, row.status, row.completedMinutes]), [
    ['O002', 'E01', 'completed', 120], ['O001', 'E01', 'completed', 120],
    ['O002', 'E01', 'completed', 120], ['O001', 'E01', 'completed', 60],
  ]);
  assert.equal(new Set(ops.work.map(row => row.id)).size, ops.work.length);
  assert.equal(ops.work.filter(row => row.employeeId === 'E01').reduce((total, row) => total + row.minutes, 0), view.employees[0].usableMinutes);
});

test('Personal- und Geräteprüfung erfolgen bei Zuweisung und erneut bei der tatsächlichen Einplanung', () => {
  const ops = createOperations();
  buildOrder(ops, 'O001', 'kauf', 0);
  buildOrder(ops, 'O002', 'werk', 0);
  assert.throws(() => applyOperation(ops, 'order-O002-assign-E01-60', 0), /Geräte- und Herstellungsfreigabe/);
  applyOperation(ops, 'order-O001-assign-E01-120', 0);
  applyOperation(ops, 'employee-absence-E01', 0);
  assert.throws(() => applyOperation(ops, 'order-O001-assign-E01-60', 0), /abwesend/);
  advanceOperations(ops, 3);
  assert.equal(ops.assignments[0].status, 'blocked');
  assert.match(ops.assignments[0].reason, /anwesende/);
  assert.equal(ops.work.find(row => row.orderId === 'O001').employeeId, 'E02');
});

test('Baumarktabholung und Onlinebestellung unterscheiden Preis, Verfügbarkeit und gebuchte Arbeitszeit', () => {
  function prepare(choice) {
    const ops = createOperations();
    applyOperation(ops, 'order-request-kauf', 0);
    applyOperation(ops, 'order-O001-offer', 0);
    applyOperation(ops, 'order-O001-accept', 0);
    const effects = applyOperation(ops, 'order-O001-buy-' + choice, 0);
    return { ops, effects, order: ops.orders[0] };
  }
  const local = prepare('local');
  const online = prepare('online');
  assert.equal(local.order.receiptDay, 0);
  assert.equal(local.order.procurement.amount, 23040);
  assert.deepEqual(local.effects.map(row => row.kind), ['purchase-receipt', 'supplier-invoice']);
  assert.equal(local.ops.work.find(row => row.kind === 'procurement').minutes, 120);
  assert.equal(online.order.procurement.amount, 18990);
  assert.equal(online.order.procurement.arrival, 7);
  assert.equal(online.order.receiptDay, null);
  assert.equal(online.effects.length, 0);
  for (const day of [1, 2, 3, 4, 5, 6]) assert.deepEqual(advanceOperations(online.ops, day), []);
  const received = advanceOperations(online.ops, 7);
  assert.equal(online.order.receiptDay, 7);
  assert.equal(received[0].amount, online.order.procurement.amount);
  assert.equal(online.ops.work.find(row => row.kind === 'receiving').minutes, 30);
});

test('Baumarktabholung ohne verfügbare Einkaufskapazität wird sichtbar verschoben', () => {
  const ops = createOperations();
  for (let index = 1; index <= 7; index++) {
    applyOperation(ops, 'order-request-kauf', 0);
    const id = 'O00' + index;
    applyOperation(ops, 'order-' + id + '-offer', 0);
    applyOperation(ops, 'order-' + id + '-accept', 0);
    applyOperation(ops, 'order-' + id + '-buy-local', 0);
  }
  assert.equal(ops.orders[6].receiptDay, null);
  assert.equal(ops.orders[6].procurement.arrival, 3);
  assert.ok(ops.notes.some(row => row.id === 'EK-O007-pending-0'));
  assert.ok(advanceOperations(ops, 3).some(row => row.orderId === 'O007' && row.kind === 'purchase-receipt'));
});

test('Wareneingang wartet ohne Rechnung, solange Roh- und Fertigware die Lagerkapazität belegen', () => {
  const ops = createOperations({ solo: true });
  ops.products.plate.materialPerUnit = 18;
  const first = buildOrder(ops, 'O001', 'kauf', 0);
  ops.products.plate.materialPerUnit = 3;
  const second = buildOrder(ops, 'O002', 'kauf', 0);
  for (let day = 1; day <= 3; day++) advanceOperations(ops, day);
  assert.equal(first.receiptDay, 3);
  assert.equal(second.receiptDay, null);
  assert.equal(second.procurement.invoiceId, null);
  assert.equal(second.procurement.receiptBlockedBy, 'Lagerkapazität');
  assert.equal(second.procurement.arrival, 4);
  assert.equal(second.workMinutes, 0);
  const blocked = operationViews(ops, 3).orders.find(order => order.id === 'O002');
  assert.match(blocked.currentBlocker, /Lagerkapazität/);
  assert.equal(operationViews(ops).inventory.occupied, 4);
  const resumed = advanceOperations(ops, 4);
  assert.equal(second.receiptDay, 4);
  assert.equal(second.procurement.receiptBlockedBy, null);
  assert.deepEqual(resumed.filter(event => event.orderId === 'O002').slice(0, 2).map(event => event.kind),
    ['purchase-receipt', 'supplier-invoice']);
});

test('Standortwechsel und Tagesfolgen werden auch bei Wiederholung und Rückdatierung nur einmal wirksam', () => {
  const ops = createOperations({ solo: true });
  applyOperation(ops, 'machine-move-sendling', 0);
  const queued = structuredClone(ops);
  assert.deepEqual(advanceOperations(ops, 0), []);
  assert.deepEqual(ops, queued);
  assert.throws(() => advanceOperations(ops, -1), RangeError);
  assert.deepEqual(ops, queued);
  advanceOperations(ops, 31);
  assert.equal(ops.premises.name, 'Werkstatt Sendling');
  const moved = structuredClone(ops);
  assert.deepEqual(advanceOperations(ops, 31), []);
  assert.throws(() => advanceOperations(ops, 0), /abgeschlossener Betriebstag/);
  assert.deepEqual(ops, moved);
});

test('Prüfrücknahme braucht freien Lagerplatz, bevor ein Beleg entsteht', () => {
  const ops = createOperations({ solo: true });
  const order = buildOrder(ops, 'O001', 'kauf', 0);
  advanceOperations(ops, 3);
  applyOperation(ops, 'order-O001-inspect', 3);
  applyOperation(ops, 'order-O001-ship', 3);
  advanceOperations(ops, 4);
  applyOperation(ops, 'order-O001-agree-return', 4);
  ops.materialLots.push({ id: 'TEST-BESTAND', units: ops.premises.storageSlots, status: 'released' });
  assert.equal(order.status, 'delivered');
  assert.ok(!operationActions(ops, 4).some(row => row.id === 'order-O001-receive-return'));
  const before = structuredClone(ops);
  assert.throws(() => applyOperation(ops, 'order-O001-receive-return', 4), /Lagerplatz/);
  assert.deepEqual(ops, before);
});

test('Lieferantenaustausch wartet bei fehlender Warenannahme ohne Teilmutation', () => {
  const ops = createOperations();
  buildOrder(ops, 'O001', 'kauf', 0);
  const action = (name, day) => applyOperation(ops, 'order-O001-' + name, day);
  action('hold-material', 0);
  advanceOperations(ops, 3);
  action('report-defect', 3);
  action('confirm-replacement', 3);
  const day = ops.orders[0].procurement.defect.expectedDay;
  for (const person of ops.people) person.absentOn = day;
  const before = structuredClone(ops);
  assert.equal(operationActions(ops, day).some(row => row.id === 'order-O001-receive-replacement'), false);
  assert.throws(() => action('receive-replacement', day), /35 Minuten Warenannahme/);
  assert.deepEqual(ops, before);
  assert.deepEqual(action('receive-replacement', day + 1), []);
  assert.equal(ops.orders[0].procurement.defect.receivedDay, day + 1);
});
