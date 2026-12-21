import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareMachineFinancing, compareMachineRent, comparePurchaseRepresentation, projectRun, exportRun, importRun, garageFixture as garageStart, garageStart as liveGarage } from './run.mjs';
import { dueDay, isoDay, isWorkday, taxCents, vatDueDate } from './profile.mjs';
import { catalog, catalogAreas } from '../learning/catalog.mjs';
import { projectCostReport } from './cost-report.mjs';

const op = action => ({ domain: 'operations', action });
const clock = { domain: 'clock', action: 'next-day' };
const market = action => ({ domain: 'market', action });

function to(history, ready) {
  for (let steps = 0; steps < 80; steps++) {
    const state = projectRun(history);
    if (ready(state)) return state;
    if (state.learning.pending) {
      history.push({ domain: 'learning', action: { type: 'stop-answer', id: state.learning.pending.id, option: 0 } });
    } else history.push(clock);
  }
  assert.fail('Laufziel nach 80 Schritten nicht erreicht.');
}
const getOrder = (state, id = 'O001') => state.operations.orders.find(row => row.id === id);
const hasStatus = status => state => getOrder(state).status === status;
function order(kind = 'kauf') {
  return ['order-request-' + kind, 'order-O001-offer', 'order-O001-accept', 'order-O001-buy'].map(op);
}
function toDelivery(history) {
  to(history, hasStatus('manufactured'));
  history.push(op('order-O001-inspect'), op('order-O001-ship'));
  return to(history, hasStatus('delivered'));
}

test('Kaufauftrag verbindet Vertrag, Lager, Arbeitszeit, Rechnung, Zahlung, Lernstopp und Abschluss', async () => {
  const history = order();
  const delivered = toDelivery(history);
  assert.ok(getOrder(delivered).deliveryId);
  history.push(op('order-O001-pay-supplier'), op('order-O001-invoice'));
  const stopped = projectRun(history);
  assert.equal(stopped.learning.pending.orderId, 'O001');
  assert.equal(stopped.actions.clock, false);
  assert.throws(() => projectRun([...history, clock]), /Lernereignis/);
  const loaded = await importRun(await exportRun(history));
  assert.deepEqual(loaded.projection, stopped);
  const closed = to(loaded.events, s => s.day >= 31);
  assert.equal(getOrder(closed).status, 'paid');
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  assert.equal(closed.closes[0].bankClosingCents, closed.balances.bank);
  assert.equal(closed.closes[0].receivableCents, 0);
  assert.equal(closed.closes[0].payableCents, 0);
  assert.ok(closed.operations.inventory.moves.some(row => row.orderId === 'O001'));
  assert.ok(closed.operations.work.some(row => row.orderId === 'O001'));
  assert.ok(closed.effects.every(row => row.orderId === 'O001'));
  assert.ok(closed.learning.proofs.length >= 8);
  const receipt = closed.effects.find(row => row.kind === 'purchase-receipt');
  assert.ok(closed.operations.inventory.moves.some(row => row.id === receipt.movementId));
  const resolve = loaded.events.find(row => row.domain === 'learning' && row.action.type === 'stop-answer');
  assert.equal(closed.reputation, 50.1);
  assert.throws(() => projectRun([...loaded.events, resolve]), /nicht verfügbar/);
  assert.equal(new Set(closed.effects.map(row => row.id)).size, closed.effects.length);
});

test('Werkauftrag sperrt Produktion für fehlendes Gerät, Befugnis und Material, dann Rechnung bis Bestellerabnahme', () => {
  const history = order('werk');
  history.push(clock, clock, clock);
  const blocked = projectRun(history);
  assert.equal(getOrder(blocked).workMinutes, 0);
  assert.ok(getOrder(blocked).blockers.length);
  history.push(op('order-O001-rights'), op('machine-restore-mill'), op('employee-train-E02'), op('employee-absence-E01'));
  to(history, s => s.actions.operations.some(row => row.id === 'employee-certify-E02'));
  assert.ok(!projectRun(history).operations.employees.find(row => row.id === 'E02').skills.includes('mill'));
  history.push(op('employee-certify-E02'));
  toDelivery(history);
  assert.throws(() => projectRun([...history, op('order-O001-invoice')]), /Bestellerabnahme/);
  history.push(op('order-O001-customer-acceptance'), op('order-O001-invoice'));
  const paid = to(history, hasStatus('paid'));
  assert.equal(getOrder(paid).workAcceptance.issuer, getOrder(paid).customer);
  assert.ok(paid.operations.work.some(row => row.kind === 'training'));
  assert.equal(paid.effects.filter(row => row.kind === 'customer-payment').length, 1);
});

test('Marktprofile ändern reale Nachfrage und Beschaffungspreise, die Produktrevision wirkt nur auf späteres Angebot', () => {
  const initial = order();
  const history = [...initial, op('product-revise-plate'), market('capacity'), op('order-request-kauf'),
    op('order-O002-offer'), op('order-O002-accept'), market('material'), op('order-O002-buy')];
  const s = projectRun(history);
  const first = getOrder(s, 'O001');
  const second = getOrder(s, 'O002');
  assert.equal(first.spec.revision, 1);
  assert.equal(second.spec.revision, 2);
  assert.ok(second.offer.units > first.offer.units);
  assert.ok(second.spec.minutesPerUnit < first.spec.minutesPerUnit);
  assert.ok(second.spec.materialPerUnit < first.spec.materialPerUnit);
  assert.ok(second.procurement.amount / second.procurement.units > first.procurement.amount / first.procurement.units);
  assert.throws(() => projectRun([...history, op('order-O001-offer')]), /nicht verfügbar/);
});

test('Reservierung, Weiterbildung und offene Forderung sind in demselben Spielstand wiederherstellbar', async () => {
  const history = order();
  toDelivery(history);
  history.push(op('machine-restore-mill'), op('employee-train-E02'),
    op('order-request-werk'), op('order-O002-offer'), op('order-O002-accept'), op('order-O002-buy'), clock);
  history.push(op('order-O001-invoice'));
  const s = projectRun(history);
  assert.ok(s.learning.pending);
  assert.equal(s.actions.clock, false);
  const save = await exportRun(history);
  const restored = await importRun(save);
  assert.deepEqual(restored.projection, s);
  assert.throws(() => projectRun([...restored.events, clock]), /Lernereignis/);
  const answer = { domain: 'learning', action: { type: 'stop-answer', id: s.learning.pending.id, option: 0 } };
  const advanced = projectRun([...restored.events, answer, clock]);
  assert.equal(advanced.day, s.day + 1);
  assert.equal(advanced.learning.answered.filter(row => row.kind === 'stop').length, 1);
  assert.throws(() => projectRun([...restored.events, answer, answer]), /nicht verfügbar/);
  const invalid = JSON.parse(save);
  invalid.events[0].action = 'order-request-werk';
  await assert.rejects(() => importRun(JSON.stringify(invalid)), /Integritätsprüfung/);
  assert.deepEqual(projectRun(history), s);
  assert.ok(s.balances.receivable > 0);
  assert.ok(s.operations.employees.find(row => row.id === 'E02').training);
  assert.ok(getOrder(s, 'O002').reservedUnits > 0);
});

test('Fälligkeitsanker zählt als Tag eins und Wochenende rollt auf Montag', () => {
  assert.equal(isoDay(dueDay(1)), '2027-01-15');
  assert.equal(isoDay(dueDay(2)), '2027-01-18');
});

test('SimTAX-Saldo kann nur durch eine eigene Vollzahlung beglichen werden', () => {
  const history = order();
  toDelivery(history);
  history.push(op('order-O001-invoice'));
  const current = projectRun(history);
  const total = -current.balances.outputSimTax - current.balances.inputSimTax;
  assert.ok(total > 0);
  const settle = { domain: 'finance', action: 'pay-simtax' };
  const settled = projectRun([...history, settle]);
  assert.equal(settled.balances.bank, current.balances.bank - total);
  assert.equal(settled.balances.outputSimTax, 0);
  assert.equal(settled.balances.inputSimTax, 0);
  assert.throws(() => projectRun([...history, settle, settle]), /keine offene positive/);
});

test('V13 erkennt ein Fremdformat ohne Änderung des aktuellen Zustands', async () => {
  const history = order();
  const current = projectRun(history);
  const data = JSON.parse(await exportRun(history));
  data.caseId = 'V12-WERKSTATT-TRANSFER';
  await assert.rejects(() => importRun(JSON.stringify(data)), /anderen Fall/);
  assert.deepEqual(projectRun(history), current);
});

test('Intern delegierter Einkauf prüft den realen Bruttobetrag und bewahrt den bisherigen Stand', async () => {
  const org = action => ({ domain: 'management', action });
  const base = [...order('werk').slice(0, -1), org('delegate-250'), org('buy-as-staff'), market('material')];
  const before = projectRun(base);
  assert.throws(() => projectRun([...base, op('order-O001-buy')]), /internes Limit/);
  assert.deepEqual(projectRun(base), before);
  const approved = [...base, org('buy-as-owner'), op('order-O001-buy')];
  const view = projectRun(approved);
  assert.ok(getOrder(view).procurement);
  assert.ok(view.management.evidence.some(row => row.orderId === 'O001' && row.detail.includes('Inhaber')));
  assert.deepEqual((await importRun(await exportRun(approved))).projection, view);
});

test('V13-I14: Abwesenheit sperrt delegierten Einkauf bis zur dokumentierten Übergabe', async () => {
  const org = action => ({ domain: 'management', action });
  const events = [liveGarage, op('machine-move-sendling'), clock, clock, clock, op('order-O001-offer-value')];
  to(events, state => state.date === '2027-02-01');
  events.push(op('employee-hire-jonas'), clock, org('delegate-500'), org('buy-as-staff'), op('employee-leave-jonas'));
  events.push(clock);
  const before = projectRun(events);
  assert.equal(before.operations.employees.find(person => person.id === 'E02').available, false);
  assert.equal(before.management.activeBuyer, 'staff');
  const purchase = op('order-O001-buy-local');
  assert.throws(() => projectRun([...events, purchase]), /abwesend/);
  assert.equal(projectRun(events).effects.length, before.effects.length);
  events.push(org('buy-as-owner'), purchase);
  const approved = projectRun(events);
  assert.ok(approved.management.evidence.some(row => row.detail.includes('Übergabe wegen Abwesenheit')));
  assert.ok(approved.management.evidence.some(row => row.orderId === 'O001' && row.detail.includes('Inhaber')));
  assert.deepEqual((await importRun(await exportRun(events))).projection, approved);
});

test('Gemeinsamer Dispo deckt nur eine fällige Unterdeckung und führt Kundeneingänge zuerst zurück', async () => {
  const events = [];
  for (let n = 1; n <= 44; n++) {
    const id = 'O' + String(n).padStart(3, '0');
    events.push(op('order-request-kauf'), ...['offer', 'accept', 'buy'].map(step => op('order-' + id + '-' + step)));
  }
  to(events, view => view.operations.orders[43].procurement.invoiceId);
  for (let n = 1; n < 44; n++) events.push(op('order-O' + String(n).padStart(3, '0') + '-pay-supplier'));
  assert.throws(() => projectRun([...events, { domain: 'credit', action: 'O044' }]), /fällige/);
  const due = projectRun(events).operations.orders[43].procurement.due;
  to(events, view => view.day === due);
  const before = projectRun(events);
  assert.throws(() => projectRun([...events, op('order-O044-pay-supplier')]), /Bankguthaben/);
  assert.ok(before.credit.actions.some(row => row.id === 'O044'));
  const creditAction = { domain: 'credit', action: 'O044' };
  events.push(creditAction);
  const drawn = projectRun(events);
  assert.equal(drawn.balances.bank, 0);
  assert.equal(drawn.credit.shownBankCents, -drawn.credit.principalCents);
  assert.equal(drawn.credit.principalCents, 5312);
  assert.throws(() => projectRun([...events, creditAction]), /offene Lieferantenrechnung/);
  events.push(op('order-O001-inspect'), op('order-O001-ship'));
  to(events, hasStatus('delivered'));
  events.push(op('order-O001-invoice'));
  const paid = to(events, hasStatus('paid'));
  assert.equal(paid.credit.principalCents, 0);
  const paymentIndex = paid.effects.findIndex(row => row.kind === 'customer-payment');
  assert.equal(paid.effects[paymentIndex + 1].kind, 'credit-repayment');
  assert.equal(paid.effects[paymentIndex + 1].amount, 5312);
  assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
});

test('Betrieb setzt Disporahmen am ersten Tag des Folgequartals aus dem abgestimmten Abschluss', () => {
  const events = Array.from({ length: 90 }, () => clock);
  const state = projectRun(events);
  assert.equal(state.date, '2027-04-01');
  assert.equal(state.closes.length, 3);
  assert.equal(state.credit.limitEvidence.length, 2);
  assert.equal(state.credit.limitEvidence[1].basisPeriod, '2027-03');
  assert.equal(state.credit.limitCents, 100000);
});

test('Baumarkt und Onlinehandel teilen Einkaufsfreigabe und buchen ihre eigenen Konditionen', () => {
  const org = action => ({ domain: 'management', action });
  const base = order().slice(0, -1);
  assert.throws(() => projectRun([...base, org('delegate-250'), org('buy-as-staff'), op('order-O001-buy-local')]),
    /internes Limit/);
  const local = [...base, op('order-O001-buy-local')];
  const online = [...base, op('order-O001-buy-online')];
  const localOrder = getOrder(projectRun(local));
  const onlineOrder = getOrder(projectRun(online));
  assert.ok(localOrder.procurement.amount > onlineOrder.procurement.amount);
  assert.ok(localOrder.procurement.arrival < onlineOrder.procurement.arrival);
  const localState = to(local, view => getOrder(view).receiptDay !== null);
  const onlineState = to(online, view => getOrder(view).receiptDay !== null);
  for (const [view, amount] of [[localState, localOrder.procurement.amount], [onlineState, onlineOrder.procurement.amount]]) {
    assert.equal(view.effects.find(effect => effect.kind === 'purchase-receipt').amount, amount);
    assert.ok(view.management.evidence.some(row => row.orderId === 'O001'));
  }
});

test('Belegter Vollausfall mindert Forderung und SimTAX am Terminaltag ohne Bankbewegung', () => {
  const events = order();
  events.push({ domain: 'credit-default', action: 'O001' });
  toDelivery(events);
  events.push(op('order-O001-invoice'));
  const due = getOrder(projectRun(events)).invoice.due;
  const before = to(events, view => view.day === due - 1);
  to(events, view => view.day === due);
  const closed = projectRun(events);
  const row = getOrder(closed);
  assert.equal(row.status, 'defaulted');
  assert.equal(row.defaultDay, due);
  assert.equal(row.paidDay, null);
  assert.equal(closed.balances.bank, before.balances.bank);
  assert.equal(closed.balances.receivable, 0);
  assert.equal(closed.balances.outputSimTax, 0);
  assert.equal(closed.effects.filter(effect => effect.kind === 'customer-final-default').length, 1);
  const month = to(events, view => view.day === 31).closes[0];
  assert.equal(month.receivableLossCents, row.invoice.net);
  assert.equal(month.simTaxDefaultCorrectionCents, -row.invoice.tax);
});

test('Kampagnenkosten buchen einmal und verändern nur die nächste passende Anfrage', async () => {
  const camp = { domain: 'marketing', action: 'targeted' };
  const events = [camp, op('order-request-werk'), op('order-request-kauf'), op('order-request-kauf')];
  const s = projectRun(events);
  assert.equal(s.balances.marketingExpense, 65000);
  assert.equal(s.balances.bank, 935000);
  assert.equal(getOrder(s, 'O002').campaignId, s.marketing.history[0].id);
  assert.equal(getOrder(s, 'O002').requestUnits, getOrder(s, 'O003').requestUnits + 1);
  assert.equal(s.marketing.history[0].appliedOrderId, 'O002');
  assert.throws(() => projectRun([camp, camp]), /Kampagne/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, s);
});

test('Das reguläre Eröffnungsprofil startet allein in der Mietgarage mit leerem Lager', async () => {
  const { projectGarageOpening } = await import('./run.mjs');
  const opening = projectGarageOpening();
  assert.equal(opening.date, '2027-01-01');
  assert.deepEqual(opening.premises, { kind: 'garage', tenure: 'rented' });
  assert.equal(opening.balances.bank, 1_000_000);
  assert.equal(opening.balances.equity, -1_000_000);
  assert.deepEqual(opening.operations.employees.map(person => person.name), ['Inhaber']);
  assert.deepEqual(opening.operations.inventory.lots, []);
  assert.deepEqual(opening.operations.inventory.devices, { bench: true, mill: false });
  assert.deepEqual(opening.taxProfile, { regime: 'regular', basis: 'accrual', domesticStandardRateBps: 1900 });
});

test('Garagenstart: Januarleistung, Februarrechnung und gesonderte Umsatzsteuerzahlung mit Replay', async () => {
  const history = [garageStart, ...order()];
  const started = projectRun(history);
  assert.equal(started.profile, 'garage');
  assert.equal(started.operations.employees.length, 1);
  assert.equal(started.management.actions.length, 0);
  assert.throws(() => projectRun([...history, garageStart]), /nicht verfügbar/);
  const delivered = toDelivery(history);
  assert.equal(delivered.balances.outputVat, -15200);
  assert.equal(delivered.balances.unbilledVat, 15200);
  assert.equal(delivered.balances.receivable, 0);
  assert.equal(delivered.balances.outputSimTax, 0);
  const closed = to(history, state => state.date === '2027-02-01');
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  const january = closed.vat.find(row => row.period === '2027-01');
  assert.equal(january.outputCents, 15200);
  assert.ok(january.inputCents > 0);
  assert.equal(january.dueDate, '2027-02-10');
  history.push(op('order-O001-invoice'));
  const billed = projectRun(history);
  assert.equal(billed.balances.unbilledVat, 0);
  assert.equal(billed.balances.outputVat, closed.balances.outputVat);
  assert.equal(billed.balances.bank, closed.balances.bank);
  const pay = { domain: 'finance', action: 'pay-vat-2027-01' };
  history.push(pay);
  const paid = projectRun(history);
  assert.equal(paid.balances.bank, billed.balances.bank - january.payableCents);
  assert.equal(paid.vat[0].paidDate, '2027-02-01');
  assert.equal(paid.balances.outputVat, 0);
  assert.equal(paid.balances.inputVat, 0);
  assert.deepEqual((await importRun(await exportRun(history))).projection, paid);
  assert.throws(() => projectRun([...history, pay]), /keine offene/);
  assert.throws(() => projectRun([...history, {domain: 'finance', action: 'pay-simtax'}]), /nicht verfügbar/);
});

test('V13-I12: zwei Steuerperioden gleichen Lieferbelege, Vorsteuer und separate Bankzahlungen ab', async () => {
  const annual = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const payFor = period => ({ domain: 'finance', action: 'pay-vat-' + period });
  const expected = [
    { period: '2027-01', output: 92477, input: 21888, paid: 70589, date: '2027-02-01' },
    { period: '2027-02', output: 119974, input: 25536, paid: 94438, date: '2027-03-01' },
  ];
  for (const [index, check] of expected.entries()) {
    const pay = payFor(check.period);
    const cut = annual.findIndex(event => event.domain === pay.domain && event.action === pay.action);
    assert.ok(cut > 0);
    const history = annual.slice(0, cut);
    const before = projectRun(history);
    const period = before.vat.find(row => row.period === check.period);
    assert.equal(before.date, check.date);
    const source = kind => before.effects.filter(row => row.kind === kind && isoDay(row.day).startsWith(check.period));
    const revenue = source('taxable-performance');
    const expenses = source('supplier-invoice');
    assert.ok(revenue.length >= 2 && expenses.length >= 2);
    for (const row of revenue) {
      const completed = getOrder(before, row.orderId);
      const proof = completed.kind === 'werk' ? completed.workAcceptance : completed.shipment;
      assert.ok(proof?.id);
      assert.equal(row.performanceId, proof.id);
    }
    assert.ok(expenses.every(row => getOrder(before, row.orderId).procurement.invoiceId === row.invoiceId));
    assert.equal(revenue.reduce((total, row) => total + taxCents(row.amount), 0), check.output);
    assert.equal(expenses.reduce((total, row) => total + taxCents(row.amount), 0), check.input);
    assert.deepEqual([period.outputCents, period.inputCents, period.payableCents], [check.output, check.input, check.paid]);
    assert.throws(() => projectRun([...history, payFor(index === 0 ? '2027-02' : '2027-01')]), /keine offene positive/);
    const paidHistory = [...history, pay];
    const after = projectRun(paidHistory);
    assert.equal(after.balances.bank, before.balances.bank - check.paid);
    assert.equal(after.vat[index].paidDate, check.date);
    assert.deepEqual(after.closes, before.closes);
    assert.equal(after.effects.filter(row => row.kind === 'vat-payment' && row.period === check.period).length, 1);
    assert.throws(() => projectRun([...paidHistory, pay]), /keine offene positive/);
    assert.deepEqual((await importRun(await exportRun(paidHistory))).projection, after);
  }
});

test('Voranmeldungsfrist verschiebt Wochenenden und Münchner bewegliche Feiertage', () => {
  assert.equal(vatDueDate('2027-03'), '2027-04-12');
  assert.equal(vatDueDate('2029-04'), '2029-05-11'); // Christi Himmelfahrt liegt auf dem 10. Mai.
});

test('Einzelbetrieb: Standort, belegte Qualifikation und Maschinenmiete ermöglichen Werk bis Zahlung', () => {
  const history = [garageStart, ...order('werk')];
  const initial = projectRun(history);
  assert.throws(() => projectRun([...history, op('machine-rent-mill')]), /Maschinenplatz/);
  history.push(op('order-O001-rights'), op('machine-move-sendling'), op('employee-train-E01'));
  assert.equal(projectRun(history).balances.bank, initial.balances.bank - 138000);
  assert.throws(() => projectRun([...history, op('employee-certify-E01')]), /Kursabschluss/);
  const moved = to(history, state => state.date === '2027-02-01');
  assert.equal(moved.closes[0].premisesRentCents, 63800);
  assert.equal(moved.operations.premises.name, 'Werkstatt Sendling');
  assert.equal(moved.operations.work.filter(row => row.kind === 'training').length, 8);
  history.push(op('machine-rent-mill'), op('employee-certify-E01'));
  toDelivery(history);
  assert.throws(() => projectRun([...history, op('order-O001-invoice')]), /Bestellerabnahme/);
  history.push(op('order-O001-customer-acceptance'), op('order-O001-invoice'));
  const paid = to(history, hasStatus('paid'));
  assert.equal(paid.balances.receivable, 0);
  assert.ok(paid.balances.outputVat < 0);
  assert.ok(paid.effects.some(row => row.kind === 'taxable-performance' && row.performanceId === 'AB-O001'));
  const march = to(history, state => state.date === '2027-03-01');
  assert.equal(march.closes[1].machineRentCents, 42000);
  assert.equal(march.closes[1].premisesRentCents, 113700);
});

test('Kundenanfrage erscheint automatisch, Angebote bleiben bis zur Käuferentscheidung unverbindlich', () => {
  const opening = [liveGarage, clock, clock, clock];
  const initial = projectRun(opening);
  assert.equal(initial.mail[0].orderId, 'O001');
  assert.equal(initial.mail[0].read, false);
  assert.equal(initial.mail[0].deadline, '2027-01-08');
  assert.throws(() => projectRun([...opening, op('order-request-kauf')]), /Postfach/);

  const firstOffer = op('order-O001-offer');
  const pending = projectRun([...opening, firstOffer, clock, clock]);
  assert.equal(getOrder(pending).status, 'market-review');
  assert.equal(getOrder(pending).contractId, undefined);
  assert.throws(() => projectRun([...opening, firstOffer, op('order-O001-accept')]), /nicht verfügbar/);
  const lost = projectRun([...opening, firstOffer, clock, clock, clock]);
  assert.equal(getOrder(lost).status, 'rejected');
  assert.equal(lost.effects.length, 0);
  assert.equal(lost.balances.bank, 1_000_000);
  assert.equal(getOrder(lost).comparison, undefined);

  const counter = projectRun([...opening, op('order-O001-offer-negotiation'), clock, clock, clock]);
  assert.equal(getOrder(counter).status, 'counteroffered');
  const won = projectRun([...opening, op('order-O001-offer-value'), clock, clock, clock]);
  assert.equal(getOrder(won).status, 'contract');
  assert.equal(getOrder(won).offer.netCents, 72000);
  assert.throws(() => projectRun([...opening, op('order-O001-offer-value'), clock, clock, clock, firstOffer]), /nicht verfügbar/);

  const expired = projectRun([...opening, clock, clock, clock, clock, clock, clock]);
  assert.equal(getOrder(expired).status, 'expired');
  assert.equal(getOrder(expired).contractId, undefined);
});

test('V13-D0254: Zahlungsziele bleiben an der angenommenen Fassung und am jeweiligen Beleg', async () => {
  const opening = [liveGarage, clock, clock, clock];
  const snapshot = [];
  for (const [customerDays, supplierDays] of [[14, 14], [30, 30], [14, 30], [30, 14]]) {
    const offerAction = op('order-O001-offer-value' + (customerDays === 30 ? '-extended' : ''));
    const purchaseAction = op('order-O001-buy-local' + (supplierDays === 30 ? '-extended' : ''));
    const events = [...opening, offerAction, clock, clock, clock];
    const accepted = projectRun(events);
    const order = getOrder(accepted);
    assert.ok(order.contractId);
    assert.equal(order.offer.paymentTermDays ?? 14, customerDays);
    assert.throws(() => projectRun([...events, op('order-O001-offer-value-extended')]), /Auftragsstatus/);
    events.push(purchaseAction);
    const received = projectRun(events);
    const bill = getOrder(received).procurement;
    assert.equal(bill.paymentTermDays ?? 14, supplierDays);
    assert.equal(bill.due, dueDay(received.day, supplierDays));
    assert.throws(() => projectRun([...events, op('order-O001-buy-local-extended')]), /Auftragsstatus/);
    toDelivery(events);
    events.push(op('order-O001-invoice'));
    const invoice = getOrder(projectRun(events)).invoice;
    assert.equal(invoice.due, dueDay(invoice.day, customerDays));
    assert.ok(invoice.paymentDay > invoice.due);
    const paid = to(events, hasStatus('paid'));
    assert.equal(paid.effects.find(row => row.kind === 'customer-payment').day, invoice.paymentDay);
    assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
    snapshot.push({ supplier: isoDay(bill.due), customer: isoDay(invoice.due) });
  }
  assert.notEqual(snapshot[0].customer, snapshot[1].customer);
  assert.deepEqual(snapshot.map(row => row.supplier), ['2027-01-20', '2027-02-05', '2027-02-05', '2027-01-20']);
  assert.equal(snapshot[0].customer, snapshot[2].customer);
  assert.equal(snapshot[1].customer, snapshot[3].customer);

  const counter = projectRun([...opening, op('order-O001-offer-negotiation-extended'), clock, clock, clock]);
  assert.equal(getOrder(counter).status, 'counteroffered');
  assert.deepEqual(getOrder(counter).offers.map(row => row.paymentTermDays), [30, 30]);
  const acceptedCounter = projectRun([...opening, op('order-O001-offer-negotiation-extended'), clock, clock, clock,
    op('order-O001-accept-counter')]);
  assert.equal(getOrder(acceptedCounter).offer.paymentTermDays, 30);
});

test('V13-D0259/D0260: Postfachbeleg erfordert Bestätigung und sperrt geschlossene Perioden', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local')];
  toDelivery(opening);
  opening.push(op('order-O001-invoice'));
  const baseline = projectRun(opening);
  const proofId = 'NACHWEIS-R-O001';
  const confirm = { domain: 'confirm-receivable-case', action: proofId };
  const read = { domain: 'mail', action: proofId };
  for (const variant of ['partial', 'full', 'late']) {
    const plan = { domain: 'receivable-case', action: { orderId: 'O001', variant } };
    const events = [...opening, plan];
    assert.throws(() => projectRun([...events, confirm]), /Ausfallnachweis fehlt/);
    assert.throws(() => projectRun([...events, plan]), /genau eine offene Rechnung/);
    const delivered = to(events, state => state.mail.some(row => row.id === proofId));
    const proof = delivered.mail.find(row => row.id === proofId);
    assert.equal(proof.invoiceId, getOrder(baseline).invoice.id);
    assert.equal(proof.read, false);
    assert.ok(!delivered.effects.some(row => row.kind === 'customer-write-off' || row.kind === 'customer-payment'));
    events.push(read);
    const readState = projectRun(events);
    assert.equal(readState.mail.find(row => row.id === proofId).read, true);
    assert.deepEqual(readState.balances, delivered.balances);
    if (variant === 'late') {
      assert.equal(proof.correctionPending, true);
      assert.throws(() => projectRun([...events, confirm]), /abgeschlossenen Periode/);
      const after = projectRun([...events, clock]);
      assert.deepEqual(after.closes.slice(0, delivered.closes.length), delivered.closes);
      assert.equal(after.balances.receivable, baseline.balances.receivable);
    } else {
      events.push(confirm);
      const booked = projectRun(events);
      assert.equal(booked.balances.bank, delivered.balances.bank);
      assert.equal(booked.balances.receivable, baseline.balances.receivable - proof.amount);
      assert.equal(booked.effects.filter(row => row.kind === 'customer-write-off').length, 1);
      const message = booked.mail.find(row => row.id === proofId);
      assert.equal(message.bookedDay, booked.day);
      assert.equal(message.receivable.outstandingCents, booked.balances.receivable);
      assert.equal(getOrder(booked).status, variant === 'full' ? 'defaulted' : 'invoice');
      assert.throws(() => projectRun([...events, confirm]), /bereits gebucht/);
      const withRecovery = to(events, state => state.effects.some(row => row.kind === 'customer-recovery'));
      const linked = withRecovery.mail.find(row => row.id === proofId).receivable;
      assert.equal(linked.outstandingCents, 0);
      assert.equal(linked.paidCents, baseline.balances.receivable - proof.amount);
      assert.equal(linked.recoveredCents, Math.ceil(proof.amount * 0.4));
      assert.equal(withRecovery.effects.filter(row => row.kind === 'customer-recovery').length, 1);
    }
    const beforeSave = projectRun(events);
    assert.deepEqual((await importRun(await exportRun(events))).projection, beforeSave);
  }
  const ordinary = [...opening];
  const paid = to(ordinary, hasStatus('paid'));
  assert.ok(paid.effects.some(row => row.kind === 'customer-payment'));
  assert.ok(paid.mail.every(row => row.id !== proofId));
});

test('V13-D0258: Vorkasse steuert Einkauf und Verkauf bis zum Monatsabschluss und erlaubt ausdrückliches Storno', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value-prepaid'), clock, clock, clock];
  const accepted = projectRun(opening);
  assert.equal(getOrder(accepted).offer.paymentMode, 'prepaid');
  assert.equal(accepted.balances.receivable, 0);
  assert.throws(() => projectRun([...opening, op('order-O001-buy-local')]), /Kundenvorauszahlung/);
  const history = [...opening];
  const withDeposit = to(history, state => Boolean(getOrder(state).customerPrepayment.paidDay));
  const order = getOrder(withDeposit);
  const customerAdvance = withDeposit.effects.find(row => row.kind === 'customer-prepayment');
  assert.equal(customerAdvance.invoiceId, order.customerPrepayment.id);
  assert.equal(withDeposit.balances.bank - accepted.balances.bank, customerAdvance.amount);
  assert.equal(withDeposit.balances.outputVat, -taxCents(order.offer.netCents));
  assert.equal(withDeposit.balances.revenue, 0);
  assert.equal(withDeposit.balances.cogs, 0);
  assert.equal(withDeposit.balances.receivable, 0);

  to(history, state => state.date === '2027-01-29');
  const buy = op('order-O001-buy-local-prepaid');
  const pay = op('order-O001-pay-supplier-advance');
  const cancel = op('order-O001-cancel-supplier-advance');
  history.push(buy);
  const ordered = projectRun(history);
  const purchase = getOrder(ordered).procurement;
  assert.equal(purchase.paidDay, null);
  assert.equal(ordered.balances.material, 0);
  assert.equal(ordered.balances.payable, 0);
  assert.throws(() => projectRun([...history, cancel]), /Auftragsstatus/);
  const withoutPayment = [...history];
  const elapsed = to(withoutPayment, state => state.day === purchase.prepayment.deadline + 1);
  assert.equal(getOrder(elapsed).receiptDay, null);
  assert.throws(() => projectRun([...withoutPayment, pay]), /Auftragsstatus/);
  withoutPayment.push(cancel);
  const cancelled = projectRun(withoutPayment);
  assert.equal(getOrder(cancelled).procurement, null);
  assert.equal(getOrder(cancelled).cancelledProcurements[0].cancelledDay, cancelled.day);
  assert.deepEqual(cancelled.effects, elapsed.effects);
  assert.deepEqual(cancelled.balances, elapsed.balances);

  history.push(pay);
  const prepaid = projectRun(history);
  assert.equal(prepaid.balances.bank, ordered.balances.bank - purchase.amount - taxCents(purchase.amount));
  assert.equal(prepaid.balances.supplierAdvance, purchase.amount);
  assert.equal(prepaid.balances.material, 0);
  assert.equal(prepaid.balances.inputVat, taxCents(purchase.amount));
  assert.throws(() => projectRun([...history, pay]), /Auftragsstatus/);
  const delivered = toDelivery(history);
  assert.equal(isoDay(getOrder(delivered).receiptDay), '2027-02-01');
  assert.equal(delivered.balances.supplierAdvance, 0);
  assert.equal(delivered.balances.payable, 0);
  assert.equal(delivered.balances.outputVat, prepaid.balances.outputVat);
  const january = delivered.closes[0];
  assert.equal(january.reconciliation, 'PASS');
  assert.equal(january.supplierAdvanceCents, purchase.amount);
  assert.equal(january.customerAdvanceCents, order.offer.netCents);
  history.push(op('order-O001-invoice'));
  const settled = projectRun(history);
  assert.equal(getOrder(settled).status, 'paid');
  assert.equal(getOrder(settled).invoice.outstandingCents, 0);
  assert.equal(settled.balances.customerAdvance, 0);
  assert.equal(settled.balances.receivable, 0);
  assert.equal(settled.balances.bank, delivered.balances.bank);
  assert.equal(settled.balances.revenue, -order.offer.netCents);
  assert.equal(settled.balances.cogs, purchase.amount);
  assert.deepEqual(settled.closes[0], january);
  const march = to(history, state => state.date === '2027-03-01');
  assert.deepEqual(march.vat.map(row => [row.period, row.outputCents, row.inputCents]), [
    ['2027-01', taxCents(order.offer.netCents), taxCents(purchase.amount)], ['2027-02', 0, 0],
  ]);
  assert.equal(march.closes[1].reconciliation, 'PASS');
  assert.equal(march.effects.filter(row => row.kind === 'customer-prepayment').length, 1);
  assert.ok(!march.effects.some(row => row.kind === 'customer-payment'));
  assert.deepEqual((await importRun(await exportRun(history))).projection, march);

  const lowMoral = [liveGarage, ...Array(17).fill(clock), op('order-O007-offer-value-prepaid'), clock, clock, clock];
  const waiting = projectRun(lowMoral);
  const unpaid = getOrder(waiting, 'O007');
  assert.equal(unpaid.customerPrepayment.expectedDay, null);
  const cancelContract = op('order-O007-cancel-customer-advance');
  assert.throws(() => projectRun([...lowMoral, cancelContract]), /Kundenvorauszahlung/);
  const overdue = to(lowMoral, state => state.day === unpaid.customerPrepayment.deadline + 1);
  assert.equal(getOrder(overdue, 'O007').status, 'contract');
  const terminated = projectRun([...lowMoral, cancelContract]);
  assert.equal(getOrder(terminated, 'O007').status, 'cancelled');
  assert.deepEqual(terminated.effects, overdue.effects);
  assert.deepEqual(terminated.balances, overdue.balances);
});

test('V13-I05: Werkbank und Handwerkzeug verändern Fertigungszeit, verschleißen und bleiben im Anlagenbeleg nachvollziehbar', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local')];
  const standard = [...opening];
  assert.equal(getOrder(to(standard, hasStatus('manufactured'))).workMinutes, 320);

  const first = [...opening, op('buy-workshop-tool-workbench-1'), op('buy-workshop-tool-hand-tools-1')];
  const equipped = to(first, hasStatus('manufactured'));
  const used = equipped.operations.inventory.workplaceTools;
  assert.equal(used.length, 2);
  assert.deepEqual(getOrder(equipped).toolPlan.toolIds, ['WA-1', 'WA-2']);
  assert.ok(getOrder(equipped).workMinutes < 320);
  assert.ok(used.every(row => row.usedMinutes === getOrder(equipped).workMinutes && row.condition < 100));
  assert.equal(equipped.balances.workplaceExpense, 51000);
  assert.equal(equipped.balances.inputVat - projectRun(standard).balances.inputVat, 9690);

  const replacement = [...first, op('buy-workshop-tool-workbench-10'), op('buy-workshop-tool-hand-tools-10')];
  const replaced = projectRun(replacement);
  const items = replaced.operations.inventory.workplaceTools;
  assert.ok(items.slice(0, 2).every(row => row.replacedDay === replaced.day && row.condition < 100));
  assert.ok(items.slice(2).every(row => row.replacedDay === undefined && row.condition === 100));
  assert.equal(replaced.balances.workplaceAssets, 223400);
  const next = op('order-O002-offer-value');
  to(replacement, state => state.actions.operations.some(row => row.id === next.action));
  replacement.push(next);
  to(replacement, state => getOrder(state, 'O002').status === 'contract');
  replacement.push(op('order-O002-buy-local'));
  const second = to(replacement, state => getOrder(state, 'O002').status === 'manufactured');
  const changed = getOrder(second, 'O002').toolPlan;
  assert.deepEqual(changed.toolIds, ['WA-3', 'WA-4']);
  assert.ok(changed.targetMinutes / changed.standardMinutes < getOrder(equipped).workMinutes / 320);
  const closed = to(replacement, state => state.date === '2027-02-01');
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  assert.equal(closed.balances.workplaceDepreciation, 1330);
  assert.equal(closed.balances.workplaceAssets, 222070);
  assert.deepEqual((await importRun(await exportRun(replacement))).projection, closed);

  const rent = op('order-O001-rent-tool-three');
  assert.throws(() => projectRun([liveGarage, clock, clock, clock, rent]), /Auftragsstatus/);
  const hired = [...opening, rent];
  const agreed = projectRun(hired);
  const rental = getOrder(agreed).toolRental;
  assert.equal(rental.workdays, 3);
  assert.equal(agreed.balances.toolRentalExpense, 3600);
  assert.equal(projectRun(opening).balances.bank - agreed.balances.bank, 4284);
  const rented = to(hired, hasStatus('manufactured'));
  assert.equal(getOrder(rented).toolPlan.rentalId, rental.id);
  assert.equal(getOrder(rented).toolPlan.setupSavingMinutes, 3);
  assert.equal(getOrder(rented).workMinutes, 317);
});

test('V13-I08: die geführte Montageplattenrevision benötigt einen produzierten und geprüften Pilotauftrag', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  const before = projectRun(opening);
  const oldOrder = getOrder(before);
  assert.equal(oldOrder.spec.revision, 1);
  const release = op('product-release-plate');
  const events = [...opening, op('product-plan-plate')];
  assert.throws(() => projectRun([...events, release]), /Pilotlos/);
  assert.throws(() => projectRun([...events, op('product-revise-plate')]), /Pilotbeleg/);
  events.push(op('product-concept-plate'));
  const pilotOffer = op('order-O002-offer-pilot');
  to(events, state => state.actions.operations.some(row => row.id === pilotOffer.action));
  events.push(pilotOffer);
  const accepted = to(events, state => getOrder(state, 'O002').status === 'contract');
  assert.equal(accepted.operations.products.find(row => row.id === 'plate').revision, 1);
  assert.equal(getOrder(accepted, 'O002').spec.revision, 2);
  assert.throws(() => projectRun([...events, release]), /Pilotlos/);
  events.push(op('order-O002-buy-local'));
  const manufactured = to(events, state => getOrder(state, 'O002').status === 'manufactured');
  const pilot = getOrder(manufactured, 'O002');
  assert.equal(pilot.procurement.units, pilot.offer.units * 2);
  assert.equal(pilot.workMinutes, pilot.offer.units * 60);
  assert.throws(() => projectRun([...events, release]), /Pilotlos/);
  events.push(op('order-O002-inspect'), release);
  const updated = projectRun(events);
  assert.deepEqual(updated.operations.plateProject.proof, {
    inspectionId: 'QP-O002', workMinutes: pilot.workMinutes, materialCents: pilot.materialCents,
  });
  assert.equal(updated.operations.plateProject.stage, 'released');
  assert.equal(updated.operations.products.find(row => row.id === 'plate').revision, 2);
  assert.deepEqual(getOrder(updated).offer, oldOrder.offer);
  assert.equal(getOrder(updated).spec.revision, 1);
  assert.equal(updated.balances.bank, manufactured.balances.bank);
  assert.throws(() => projectRun([...events, release]), /Pilotlos/);
  const isNew = row => row.id !== 'O001' && row.id !== 'O002' && row.productId === 'plate' && row.status === 'request';
  const after = to(events, state => state.operations.orders.some(isNew));
  const nextId = after.operations.orders.find(isNew).id;
  events.push(op('order-' + nextId + '-offer-value'));
  const offered = projectRun(events);
  assert.equal(getOrder(offered, nextId).spec.revision, 2);
  assert.equal(getOrder(offered).spec.revision, 1);

  events.push(op('order-O001-buy-local'));
  to(events, hasStatus('manufactured'));
  events.push(op('order-O001-inspect'), op('order-O001-ship'), op('order-O002-ship'));
  to(events, state => ['O001', 'O002'].every(id => getOrder(state, id).status === 'delivered'));
  for (const id of ['O001', 'O002']) {
    events.push(op('order-' + id + '-pay-supplier'), op('order-' + id + '-invoice'));
    const pending = projectRun(events).learning.pending;
    if (pending) events.push({ domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } });
  }
  const paid = to(events, state => ['O001', 'O002'].every(id => getOrder(state, id).status === 'paid'));
  assert.deepEqual(getOrder(paid).offer, oldOrder.offer);
  assert.equal(paid.balances.receivable, 0);
  assert.equal(paid.balances.payable, 0);
  for (const id of ['O001', 'O002']) {
    const order = getOrder(paid, id);
    assert.equal(paid.effects.find(row => row.orderId === id && row.kind === 'customer-payment').amount, order.invoice.gross);
    assert.equal(order.procurement.units, order.offer.units * order.spec.materialPerUnit);
    assert.equal(order.workMinutes, order.offer.units * order.spec.minutesPerUnit);
  }
  const next = opName => op('order-' + nextId + '-' + opName);
  assert.equal(getOrder(paid, nextId).status, 'contract');
  events.push(next('buy-local'));
  to(events, state => getOrder(state, nextId).status === 'manufactured');
  events.push(next('inspect'), next('ship'));
  to(events, state => getOrder(state, nextId).status === 'delivered');
  events.push(next('pay-supplier'), next('invoice'));
  const settled = to(events, state => getOrder(state, nextId).status === 'paid');
  const nextOrder = getOrder(settled, nextId);
  assert.equal(nextOrder.spec.revision, 2);
  assert.equal(nextOrder.workMinutes, nextOrder.offer.units * 60);
  assert.equal(nextOrder.procurement.units, nextOrder.offer.units * 2);
  assert.equal(settled.balances.receivable, 0);
  assert.equal(settled.balances.payable, 0);
  assert.deepEqual((await importRun(await exportRun(events))).projection, settled);
});

test('V13-I08: Eigenfertigung und Fertigwarenbezug liefern denselben Auftrag mit getrennten Bestandskosten', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value')];
  const contracted = to(opening, hasStatus('contract'));
  const purchase = op('order-O001-buy-finished');
  const quote = getOrder(contracted).resaleQuote;
  assert.equal(quote.handling, 30);
  assert.equal(quote.amount, 56700);
  const ownProduction = [...opening, op('order-O001-buy-local')];
  const made = to(ownProduction, hasStatus('manufactured'));
  assert.equal(getOrder(made).workMinutes, 320);
  assert.ok(made.effects.some(row => row.kind === 'production-cost' && row.orderId === 'O001'));

  const resale = [...opening, purchase];
  assert.throws(() => projectRun([...resale, purchase]), /konkurrierende Bestellung/);
  assert.throws(() => projectRun([...resale, op('order-O001-inspect')]), /nicht verfügbar/);
  const received = to(resale, hasStatus('finished-goods-received'));
  const lot = received.operations.inventory.finishedLots.find(row => row.orderId === 'O001');
  assert.equal(lot.amount, quote.amount);
  assert.equal(received.balances.finished, quote.amount);
  assert.equal(received.balances.material, 0);
  assert.equal(received.balances.cogs, 0);
  assert.equal(received.balances.bank, contracted.balances.bank);
  assert.equal(received.balances.payable, -(quote.amount + taxCents(quote.amount)));
  assert.equal(received.operations.work.find(row => row.orderId === 'O001').minutes, quote.handling);
  assert.ok(!received.operations.work.some(row => row.kind === 'manufacturing' && row.orderId === 'O001'));
  resale.push(op('order-O001-inspect'), op('order-O001-ship'));
  const delivered = to(resale, hasStatus('delivered'));
  assert.equal(delivered.balances.cogs, 0);
  assert.ok(!delivered.operations.inventory.finishedLots.some(row => row.orderId === 'O001'));
  resale.push(op('order-O001-pay-supplier'), op('order-O001-invoice'));
  const billed = projectRun(resale);
  assert.deepEqual(getOrder(billed).offer, getOrder(made).offer);
  assert.equal(billed.balances.finished, 0);
  assert.equal(billed.balances.cogs, quote.amount);
  assert.equal(billed.balances.payable, 0);
  assert.ok(!billed.effects.some(row => row.kind === 'production-cost' && row.orderId === 'O001'));
  const paid = to(resale, hasStatus('paid'));
  assert.equal(paid.balances.receivable, 0);
  assert.deepEqual((await importRun(await exportRun(resale))).projection, paid);
});

test('V13-I20: Förderplan und Rollenvereinbarung wirken auf echte Kapazität und Arbeitsprobe', async () => {
  const opening = [liveGarage, op('machine-move-sendling'), clock, clock, clock, op('order-O001-offer-value')];
  const secondOffer = op('order-O002-offer-value');
  to(opening, state => state.actions.operations.some(row => row.id === secondOffer.action));
  opening.push(secondOffer);
  to(opening, state => state.date === '2027-02-01');
  const plan = op('order-O002-plan-jonas-development');
  const moderate = op('order-O002-moderate-jonas-development');
  const report = op('order-O002-report-jonas-development');
  assert.throws(() => projectRun([...opening, plan]), /Förderplan/);
  opening.push(op('employee-hire-jonas'), clock);
  opening.push(op('order-O001-buy-local'), op('order-O002-buy-local'));
  assert.ok(projectRun(opening).actions.operations.some(row => row.id === plan.action));
  const baseline = projectRun([...opening, clock]);
  const events = [...opening, plan];
  assert.throws(() => projectRun([...events, report]), /Auswertung benötigt/);
  events.push(moderate);
  const scheduled = projectRun(events);
  assert.equal(scheduled.operations.priorities[0], 'O002');
  assert.equal(scheduled.operations.jonasDevelopment.competingOrderId, 'O001');
  assert.throws(() => projectRun([...events, moderate]), /Rollenvereinbarung/);
  events.push(clock);
  const day = projectRun(events);
  const coaching = day.operations.work.filter(row => row.kind === 'coaching');
  assert.deepEqual(coaching.map(row => [row.employeeId, row.minutes]), [['E01', 30], ['E02', 30]]);
  const sample = day.operations.work.find(row => row.blockId === scheduled.operations.jonasDevelopment.assignmentId);
  assert.equal(sample.orderId, 'O002');
  assert.equal(sample.employeeId, 'E02');
  assert.equal(sample.minutes, 60);
  assert.ok(!baseline.operations.work.some(row => row.kind === 'coaching'));
  assert.notDeepEqual(day.operations.work.filter(row => row.kind === 'manufacturing'),
    baseline.operations.work.filter(row => row.kind === 'manufacturing'));
  assert.throws(() => projectRun([...events, report]), /Auswertung benötigt/);
  to(events, state => getOrder(state, 'O002').status === 'manufactured');
  events.push(op('order-O002-inspect'), report);
  const reviewed = projectRun(events);
  const proof = reviewed.operations.jonasDevelopment.proof;
  assert.equal(proof.workId, sample.id);
  assert.equal(proof.inspectionId, 'QP-O002');
  assert.equal(proof.actualMinutes, 60);
  assert.equal(reviewed.operations.jonasDevelopment.stage, 'reported');
  assert.deepEqual((await importRun(await exportRun(events))).projection, reviewed);
});

test('V13-I01: pünktliche und verspätete Kunden begleichen ihre eigenen Rechnungen im selben Betrieb', () => {
  const annual = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  let elapsed = 0;
  const cut = annual.findIndex(event => event.domain === 'clock' && ++elapsed === 72);
  assert.ok(cut > 0);
  const state = projectRun(annual.slice(0, cut));
  assert.equal(state.profile, 'garage');
  const cases = [
    { id: 'O001', customer: 'Roth & Söhne Maschinenbau', due: '2027-02-01', paid: '2027-02-03' },
    { id: 'O015', customer: 'Bergmann Fördertechnik', due: '2027-03-10', paid: '2027-03-10' },
  ];
  for (const sample of cases) {
    const order = getOrder(state, sample.id);
    assert.equal(order.customer, sample.customer);
    assert.equal(order.status, 'paid');
    assert.equal(isoDay(order.invoice.due), sample.due);
    const payments = state.effects.filter(row => row.orderId === order.id && row.kind === 'customer-payment');
    assert.equal(payments.length, 1);
    assert.equal(payments[0].invoiceId, order.invoice.id);
    assert.equal(payments[0].amount, order.invoice.gross);
    assert.equal(isoDay(payments[0].day), sample.paid);
  }
  for (const id of ['O010', 'O031']) {
    assert.ok(getOrder(state, id));
    assert.equal(getOrder(state, id).contractId, undefined);
    assert.ok(!state.effects.some(row => row.orderId === id && row.kind === 'customer-payment'));
  }
});

test('V13-I01/I19: der einmalige Kundenkontakt nach Zahlung beeinflusst spätere Anfragen', async () => {
  const annual = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  let elapsed = 0;
  const cut = annual.findIndex(event => event.domain === 'clock' && ++elapsed === 72);
  assert.ok(cut > 0);
  const opening = annual.slice(0, cut);
  const followUp = { domain: 'customer-follow-up', action: 'O015' };
  const withoutContact = projectRun(opening);
  assert.equal(getOrder(withoutContact, 'O015').status, 'paid');
  assert.throws(() => projectRun([...opening, { ...followUp, action: 'O031' }]), /bezahlten Auftrag/);
  const withContact = projectRun([...opening, followUp]);
  assert.deepEqual(withContact.customerFollowUps, [{
    orderId: 'O015', day: withContact.day, customer: 'Bergmann Fördertechnik', previous: 58, relation: 59,
  }]);
  assert.deepEqual(getOrder(withContact, 'O015'), getOrder(withoutContact, 'O015'));
  assert.deepEqual(withContact.balances, withoutContact.balances);
  assert.throws(() => projectRun([...opening, followUp, followUp]), /bezahlten Auftrag/);
  const continuation = [clock, clock, clock];
  const baseline = projectRun([...opening, ...continuation]);
  const events = [...opening, followUp, ...continuation];
  const later = projectRun(events);
  assert.equal(getOrder(later, 'O036').customerRelation, 59);
  assert.equal(getOrder(baseline, 'O036').customerRelation, undefined);
  const { nextInquiry } = await import('./environment.mjs');
  const scenario = { demandIndex: 85, reputation: 50 };
  assert.equal(nextInquiry(109, scenario), null);
  const influenced = nextInquiry(109, { ...scenario, customerRelations: new Map([['K-04', 59]]) });
  assert.equal(influenced.customer.name, 'Bergmann Fördertechnik');
  assert.equal(influenced.units, 8);
  assert.deepEqual((await importRun(await exportRun(events))).projection, later);
});

test('Postfach, Monatsbericht und verspäteter Kundeneingang werden gemeinsam wiederhergestellt', async () => {
  const history = [liveGarage, clock, clock, clock, { domain: 'mail', action: 'ANFRAGE-O001' },
    op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy')];
  toDelivery(history);
  history.push(op('order-O001-pay-supplier'), op('order-O001-invoice'));
  const billed = projectRun(history);
  const invoice = getOrder(billed).invoice;
  assert.ok(invoice.paymentDay > invoice.due);
  const onDue = to(history, state => state.day === invoice.due);
  assert.equal(getOrder(onDue).status, 'invoice');
  const paid = to(history, state => state.day === invoice.paymentDay);
  assert.equal(getOrder(paid).status, 'paid');
  assert.ok(paid.balances.bank > onDue.balances.bank);

  const feb = to(history, state => state.date === '2027-02-01');
  assert.ok(feb.mail.find(message => message.id === 'ANFRAGE-O001').read);
  const report = feb.mail.find(message => message.id === 'MARKT-2027-01');
  assert.deepEqual(report.rows.map(row => row.size), ['Kleinserie', 'Mittlere Serie', 'Großserie']);
  assert.ok(report.rows.some(row => row.count >= 2 && row.averageCents > 0));
  assert.ok(report.rows.every(row => Object.keys(row).sort().join(',') === 'averageCents,count,size'));
  assert.ok(new Set(feb.operations.orders.map(row => isoDay(row.requestedDay).slice(-2))).size >= 5);
  assert.ok(history.some((event, index) => event === clock &&
    projectRun(history.slice(0, index + 1)).operations.orders.some(row =>
      row.estimate?.quotes.some(quote => quote.afterOwnerTimeCents < 0))));
  assert.deepEqual((await importRun(await exportRun(history))).projection, feb);
});

test('Lieferantenwahl fixiert Konditionen und verändert Beziehung erst nach ausgeführter Zahlung', async () => {
  const history = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  const before = projectRun(history);
  const candidates = getOrder(before).supplierOptions;
  const west = candidates.find(row => row.id === 'west');
  assert.equal(west.minimum, 12);
  assert.equal(west.units, 12);
  assert.equal(west.freight, 950);
  assert.equal(west.relation, 55);
  assert.match(candidates.find(row => row.id === 'nord').unavailable, /Mindestmenge/);
  assert.throws(() => projectRun([...history, op('order-O001-buy-nord')]), /Mindestmenge/);
  history.push(op('order-O001-buy-west'), market('material'));
  const ordered = projectRun(history);
  assert.equal(ordered.balances.bank, before.balances.bank);
  assert.equal(getOrder(ordered).procurement.amount, west.amount);
  assert.equal(ordered.balances.payable, 0);
  const received = to(history, state => getOrder(state).receiptDay !== null);
  const lot = received.operations.inventory.lots.find(row => row.orderId === 'O001');
  assert.equal(lot.materialLabel, 'Stahl');
  assert.ok(received.balances.payable < 0);
  assert.equal(received.operations.suppliers.find(row => row.id === 'west').relation, 55);
  history.push(op('order-O001-pay-supplier'));
  const paid = projectRun(history);
  assert.equal(paid.balances.bank, received.balances.bank + received.balances.payable);
  assert.equal(paid.balances.payable, 0);
  assert.equal(paid.operations.suppliers.find(row => row.id === 'west').relation, 59);
  assert.deepEqual((await importRun(await exportRun(history))).projection, paid);
});

test('Fertigware belegt das Lager bis zum Versand und wird dann physisch ausgebucht', () => {
  const history = [garageStart, ...order()];
  const made = to(history, hasStatus('manufactured'));
  assert.equal(made.operations.inventory.capacity, 80);
  assert.equal(made.operations.inventory.finishedLots[0].units, 4);
  assert.equal(made.operations.inventory.occupied, 4);
  history.push(op('order-O001-inspect'), op('order-O001-ship'));
  const shipped = projectRun(history);
  assert.equal(shipped.operations.inventory.occupied, 0);
  assert.deepEqual(shipped.operations.inventory.finishedLots, []);
  assert.ok(shipped.balances.finished > 0);
});

test('Versandblock belastet Personal und räumt Lager erst am Ausführungstag', () => {
  const history = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy')];
  to(history, hasStatus('manufactured'));
  history.push(op('order-O001-inspect'), op('order-O001-ship'));
  const scheduled = projectRun(history);
  assert.equal(getOrder(scheduled).status, 'shipping-planned');
  assert.equal(scheduled.operations.inventory.finishedLots[0].units, 4);
  assert.equal(scheduled.operations.work.filter(row => row.kind === 'shipping').length, 0);
  const shipped = to(history, hasStatus('shipped'));
  assert.equal(shipped.operations.inventory.finishedLots.length, 0);
  assert.equal(shipped.operations.work.find(row => row.kind === 'shipping').minutes, 30);
  assert.equal(shipped.operations.work.find(row => row.kind === 'shipping').day, shipped.day);
  assert.throws(() => projectRun([...history, op('order-O001-ship')]), /nicht verfügbar/);
});

test('Einstellung benötigt einen Arbeitsplatz; Freistellung und monatliche Personalkosten wirken ab Eintritt', async () => {
  const hire = op('employee-hire-jonas');
  const history = [liveGarage];
  assert.throws(() => projectRun([...history, hire]), /freier Arbeitsplatz/);
  history.push(op('machine-move-sendling'));
  to(history, state => state.date === '2027-02-01');
  history.push(hire);
  const employee = state => state.operations.employees.find(row => row.id === 'E02');
  const hired = projectRun(history);
  assert.equal(employee(hired).available, false);
  assert.throws(() => projectRun([...history, hire]), /freier Arbeitsplatz/);
  assert.throws(() => projectRun([...history, op('employee-leave-jonas')]), /noch nicht aufgenommen/);

  history.push(clock);
  const started = projectRun(history);
  assert.ok(employee(started).available);
  assert.ok(employee(started).remainingMinutes > 0);
  history.push(op('employee-review-jonas'));
  assert.ok(employee(projectRun(history)).remainingMinutes > employee(started).remainingMinutes);
  history.push(op('employee-leave-jonas'));
  assert.deepEqual(employee(projectRun(history)).leaveTaken, []);
  assert.throws(() => projectRun([...history, op('employee-leave-jonas')]), /keine weitere Freistellung/);
  history.push(clock);
  const leave = projectRun(history);
  assert.equal(employee(leave).available, false);
  assert.equal(employee(leave).remainingMinutes, 0);
  assert.deepEqual(employee(leave).leaveTaken, [leave.day]);

  const closed = to(history, state => state.date === '2027-03-01');
  assert.equal(closed.closes[0].personnelExpenseCents, 0);
  assert.equal(closed.closes[1].personnelExpenseCents, Math.round(375100 * 27 / 28));
  assert.equal(closed.balances.personnelExpense, closed.closes[1].personnelExpenseCents);
  assert.equal(closed.closes[1].reconciliation, 'PASS');
  assert.deepEqual((await importRun(await exportRun(history))).projection, closed);
});

test('Krankheit blockiert Kapazität und verbraucht einen vorgemerkten freien Tag nicht', () => {
  const history = [liveGarage, op('machine-move-sendling')];
  to(history, state => state.date === '2027-02-01');
  history.push(op('employee-hire-jonas'));
  to(history, state => state.date === '2027-03-18');
  history.push(op('employee-leave-jonas'), clock);
  const state = projectRun(history);
  const employee = state.operations.employees.find(row => row.id === 'E02');
  assert.equal(state.date, '2027-03-19');
  assert.ok(employee.leaveDays.includes(state.day));
  assert.ok(employee.sickness.some(row => row.first === state.day));
  assert.equal(employee.remainingMinutes, 0);
  assert.ok(!employee.leaveTaken.includes(state.day));
  assert.throws(() => projectRun([...history, op('employee-review-jonas')]), /verfügbaren Mitarbeiter/);
  const recovered = to(history, run => run.date === '2027-03-22');
  assert.ok(recovered.operations.employees.find(row => row.id === 'E02').available);
});

test('Betriebsabrechnungsbogen verteilt gebuchte Fixkosten centgenau auf zwei Aufträge und Leerkosten', async () => {
  const history = [garageStart, ...order(), op('order-request-kauf'), op('order-O002-offer'),
    op('order-O002-accept'), op('order-O002-buy')];
  const closed = to(history, state => state.date === '2027-02-01');
  const january = closed.closes[0];
  const bab = january.costReport;
  assert.equal(january.reconciliation, 'PASS');
  assert.equal(bab.fixedCents, 63800);
  assert.equal(bab.materialCents, 38400);
  assert.deepEqual(bab.materialSources.map(row => [row.id, row.journalId]), [
    ['L-O001-consume', 'O001:production-cost'], ['L-O002-consume', 'O002:production-cost'],
  ]);
  assert.ok(bab.idleCents > 0);
  assert.deepEqual(bab.jobs.map(row => row.id), ['O001', 'O002']);
  assert.ok(bab.jobs.every(row => row.cents > 0));
  assert.deepEqual(bab.manufacturingPreview.map(row => row.stage), ['finished', 'finished']);
  assert.ok(bab.manufacturingPreview.every(row => !row.reviewRequired && row.sourceId === 'MIETE:2027-01'));
  assert.equal(bab.fixedCents, bab.idleCents + bab.nonProductionSpaceCents + bab.jobs.reduce((sum, row) => sum + row.cents, 0));
  assert.equal(bab.centers[0].capacityMinutes, 21 * 480);
  assert.equal(january.bankMovementCents, -63800);
  assert.deepEqual((await importRun(await exportRun(history))).projection, closed);
  const empty = projectRun([garageStart, ...Array(31).fill(clock)]);
  const emptyReport = empty.closes[0].costReport;
  assert.equal(emptyReport.idleCents, 25865);
  assert.equal(emptyReport.idleCents + emptyReport.nonProductionSpaceCents, 63800);
  assert.equal(emptyReport.spaceShares.find(row => row.id === 'production').squareMeters, 30);
});

test('BAB weist eine fremde Monatsperiode und einen Abschluss vor Monatsende zurück', () => {
  assert.throws(() => projectCostReport({}, { period: '2027-02' }, 30), /Monatsletzten/);
  assert.throws(() => projectCostReport({}, { period: '2027-01' }, 29), /Monatsletzten/);
});

test('BAB trennt Einkauf, Versand und Schulung von belegter Fertigung und weist fehlende Belege ab', () => {
  const ops = {
    people: [{ id: 'E02', monthlyCostCents: 375100, hiredDay: 0, dailyMinutes: 480 }],
    work: [
      { id: 'EINKAUF-1', employeeId: 'E02', orderId: 'O001', day: 3, kind: 'procurement', minutes: 120 },
      { id: 'VERSAND-1', employeeId: 'E01', orderId: 'O002', day: 4, kind: 'shipping', minutes: 120 },
      { id: 'KURS-1', employeeId: 'E02', orderId: null, day: 5, kind: 'training', minutes: 480 },
    ],
    moves: [], orders: [],
  };
  const close = { period: '2027-01', premisesRentCents: 63800, personnelExpenseCents: 375100,
    machineRentCents: 0, trainingExpenseCents: 138000 };
  const journal = [
    { id: 'MIETE:2027-01', kind: 'operating-cost', date: '2027-01-31', lines: [{ account: 'premisesRent', debitCents: 63800 }] },
    { id: 'PERSONAL:E02:2027-01', kind: 'operating-cost', date: '2027-01-31', lines: [{ account: 'personnelExpense', debitCents: 375100 }] },
  ];
  const report = projectCostReport(ops, close, 30, journal);
  assert.equal(report.trainingCents, 138000);
  assert.ok(report.centers.every(center => center.manufacturingCents === 0));
  assert.deepEqual(report.manufacturingPreview, []);
  assert.ok(report.centers[0].nonManufacturingCents > 0);
  assert.ok(report.centers[0].idleCents > 0);
  assert.deepEqual(report.centers[0].allocations.map(row => [row.kind, row.sourceId, row.timeBelegIds[0]]), [
    ['procurement', 'MIETE:2027-01', 'EINKAUF-1'],
    ['shipping', 'MIETE:2027-01', 'VERSAND-1'],
  ]);
  assert.throws(() => projectCostReport(ops, close, 30, journal.slice(1)), /Kostenbelegen/);
  const duplicate = { ...ops, work: [...ops.work, ops.work[0]] };
  assert.throws(() => projectCostReport(duplicate, close, 30, journal), /Zeitbeleg.*doppelt/);
});

test('BAB-Vorschau unterscheidet unfertige, fertige und verkaufte Erzeugnisse ohne Buchungsmutation', () => {
  const ops = {
    people: [], moves: [],
    orders: [{ id: 'WIP' }, { id: 'FG', manufacturedDay: 3 }, { id: 'SOLD', manufacturedDay: 3, invoice: { id: 'R-3' } }],
    work: ['WIP', 'FG', 'SOLD'].map((orderId, index) => ({
      id: 'ZE-' + index, orderId, employeeId: 'E01', minutes: index ? 100 : 10200, kind: 'manufacturing', day: 3,
    })),
  };
  const journal = [{ id: 'MIETE:2027-01', kind: 'operating-cost', date: '2027-01-31',
    lines: [{ account: 'premisesRent', debitCents: 63800 }, { account: 'bank', creditCents: 63800 }] }];
  const original = structuredClone(journal);
  const close = { period: '2027-01', premisesRentCents: 63800, personnelExpenseCents: 0,
    machineRentCents: 0, trainingExpenseCents: 0 };
  const report = projectCostReport(ops, close, 30, journal);
  assert.deepEqual(report.manufacturingPreview.map(row => row.stage), ['finished', 'sold', 'work-in-progress']);
  assert.ok(report.manufacturingPreview.every(row => row.reviewRequired));
  assert.equal(report.centers[0].overCapacityMinutes, 320);
  assert.deepEqual(journal, original);
});

test('BAB-Personalkosten bleiben beim jeweiligen Beschäftigten und dessen Auftragsminuten', () => {
  const close = { period: '2027-01', premisesRentCents: 0, personnelExpenseCents: 63000,
    machineRentCents: 0, trainingExpenseCents: 0 };
  const ops = {
    people: ['E02', 'E03', 'E04'].map(id => ({ id, hiredDay: 0, dailyMinutes: 480, monthlyCostCents: 21000 })),
    orders: [{ id: 'A' }, { id: 'B' }], moves: [],
    work: [
      { id: 'ZE-02', orderId: 'A', employeeId: 'E02', kind: 'manufacturing', minutes: 480, day: 3 },
      { id: 'ZE-03', orderId: 'B', employeeId: 'E03', kind: 'manufacturing', minutes: 240, day: 3 },
    ],
  };
  const journal = ops.people.map(({ id }) => ({
    id: 'PERSONAL:' + id + ':2027-01', kind: 'operating-cost', date: '2027-01-31',
    lines: [{ account: 'personnelExpense', debitCents: 21000 }],
  }));
  const before = structuredClone(journal);
  const report = projectCostReport(ops, close, 30, journal);
  const staff = report.centers.find(center => center.account === 'personnelExpense');
  assert.deepEqual(staff.allocations.map(row => [row.employeeId, row.orderId, row.timeBelegIds, row.cents]), [
    ['E02', 'A', ['ZE-02'], 1000],
    ['E03', 'B', ['ZE-03'], 500],
  ]);
  assert.equal(staff.idleCents, 61500);
  assert.equal(staff.manufacturingCents + staff.idleCents, 63000);
  assert.deepEqual(journal, before);
  const wrongPerson = [{ ...journal[0], id: 'PERSONAL:E99:2027-01' }, ...journal.slice(1)];
  assert.throws(() => projectCostReport(ops, close, 30, wrongPerson), /eindeutige Person/);
  const wrongPeriod = [{ ...journal[0], id: 'PERSONAL:E02:2027-02' }, ...journal.slice(1)];
  assert.throws(() => projectCostReport(ops, close, 30, wrongPeriod), /derselben Periode/);
});

test('BAB verweigert fehlende, doppelte und wertmäßig abweichende Materialentnahmen', () => {
  const close = { period: '2027-01', premisesRentCents: 0, personnelExpenseCents: 0,
    machineRentCents: 0, trainingExpenseCents: 0 };
  const entry = { id: 'O001:production-cost', kind: 'production-cost', documentId: 'L-O001-consume',
    orderId: 'O001', date: '2027-01-05', day: 4, lines: [{ account: 'material', creditCents: 500 }] };
  const move = { id: entry.documentId, orderId: entry.orderId, day: 4, quantity: -1, amount: -500 };
  const ops = { people: [], work: [], orders: [], moves: [move] };
  assert.equal(projectCostReport(ops, close, 30, [entry]).materialCents, 500);
  assert.throws(() => projectCostReport(ops, close, 30, []), /Lagerentnahme stimmt nicht/);
  assert.throws(() => projectCostReport(ops, close, 30, [entry, entry]), /eindeutige Materialentnahme/);
  assert.throws(() => projectCostReport({ ...ops, moves: [move, move] }, close, 30, [entry]), /Lagerentnahme stimmt nicht/);
  assert.throws(() => projectCostReport({ ...ops, moves: [{ ...move, amount: -499 }] }, close, 30, [entry]), /Lagerentnahme stimmt nicht/);
  assert.throws(() => projectCostReport({ ...ops, moves: [] }, close, 30, [entry]), /passende Lagerentnahme/);
});

test('BAB bindet Januar an die Garage und Februar an die Werkstatt und hält Nebenflächen separat', () => {
  const started = [garageStart, op('machine-move-sendling')];
  const closed = projectRun([...started, ...Array(59).fill(clock)]);
  const [jan, feb] = closed.closes.map(close => close.costReport);
  assert.deepEqual(jan.spaceShares.map(row => [row.id, row.squareMeters]), [
    ['office', 12], ['production', 30], ['staff', 12], ['storage', 20],
  ]);
  assert.equal(feb.spaceShares.find(row => row.id === 'production').squareMeters, 78);
  assert.ok(jan.spaceShares.every(row => row.layoutId === 'SITE-1-LAYOUT-1'));
  assert.ok(feb.spaceShares.every(row => row.layoutId === 'SITE-2-LAYOUT-1'));
  for (const report of [jan, feb]) {
    assert.equal(report.spaceShares.reduce((sum, row) => sum + row.cents, 0), report.fixedCents);
    assert.equal(report.idleCents + report.nonProductionSpaceCents, report.fixedCents);
  }
  const ops = { premises: { layout: { id: 'SITE-2-LAYOUT-1', production: 78, storage: 38, office: 24, staff: 24 } },
    people: [], work: [], orders: [], moves: [] };
  const rent = { id: 'MIETE:2027-01', kind: 'operating-cost', date: '2027-01-31', documentId: 'SITE-1-LAYOUT-1',
    lines: [{ account: 'premisesRent', debitCents: 63800 }] };
  assert.throws(() => projectCostReport(ops, closed.closes[0], 30, [rent]), /gehören nicht zusammen/);
});

test('Belegte Herstellkosten werden im offenen Monat einmalig in Fertigwaren oder COGS umgebucht', async () => {
  const opening = [garageStart, ...order()];
  toDelivery(opening);
  const completed = [...opening];
  const closed = to(completed, state => state.date === '2027-02-01');
  const adjustment = { domain: 'finance', action: 'allocate-cost:2027-01' };
  const expected = closed.closes[0].costReport.manufacturingPreview[0].cents;
  assert.ok(expected > 0);
  assert.throws(() => projectRun([...opening, adjustment]), /Keine offenen Herstellkosten/);
  const adjusted = projectRun([...completed, adjustment]);
  assert.equal(adjusted.balances.finished, closed.balances.finished + expected);
  assert.equal(adjusted.balances.bank, closed.balances.bank);
  assert.equal(adjusted.balances.receivable, closed.balances.receivable);
  assert.throws(() => projectRun([...completed, adjustment, adjustment]), /Keine offenen Herstellkosten/);
  const invoiced = projectRun([...completed, adjustment, op('order-O001-invoice')]);
  assert.equal(invoiced.balances.finished, 0);
  assert.equal(invoiced.balances.cogs, closed.balances.finished + expected);
  const sold = [...opening, op('order-O001-invoice')];
  const soldClosed = to(sold, state => state.date === '2027-02-01');
  sold.push(adjustment);
  const soldAdjusted = projectRun(sold);
  assert.equal(soldAdjusted.balances.cogs, soldClosed.balances.cogs + expected);
  assert.equal(soldAdjusted.balances.bank, soldClosed.balances.bank);
  const march = to(sold, state => state.date === '2027-03-01');
  assert.equal(march.closes[1].reconciliation, 'PASS');
  assert.equal(march.closes[1].costReport.fixedCents, 63800);
  assert.deepEqual((await importRun(await exportRun(sold))).projection, march);
});

test('Monatsübergreifende Fertigung überträgt BAB-Anteile einmal von WIP zu Fertigware und COGS', async () => {
  const beginning = [garageStart, ...Array(27).fill(clock), ...order(),
    op('order-request-kauf'), op('order-O002-offer'), op('order-O002-accept'), op('order-O002-buy')];
  to(beginning, state => state.date === '2027-01-29');
  beginning.push(op('employee-train-E01'));
  const closed = to(beginning, state => state.date === '2027-02-01');
  const monthly = closed.closes[0].costReport;
  const wip = monthly.manufacturingPreview.find(row => row.orderId === 'O002');
  assert.equal(wip.stage, 'work-in-progress');
  assert.ok(wip.cents > 0);
  assert.equal(closed.balances.wip, 0);
  const correction = { domain: 'finance', action: 'allocate-cost:2027-01' };
  beginning.push(correction);
  const booked = projectRun(beginning);
  const recoveredWip = await importRun(await exportRun(beginning));
  assert.deepEqual(recoveredWip.projection, booked);
  assert.throws(() => projectRun([...recoveredWip.events, correction]), /Keine offenen Herstellkosten/);
  assert.equal(booked.balances.wip, wip.cents);
  assert.equal(booked.balances.bank, closed.balances.bank);
  assert.deepEqual(booked.closes[0], closed.closes[0]);
  assert.throws(() => projectRun([...beginning, correction]), /Keine offenen Herstellkosten/);

  const finished = to(beginning, state => getOrder(state, 'O002').status === 'manufactured');
  assert.equal(finished.balances.wip, 0);
  const secondMaterial = getOrder(finished, 'O002').materialCents;
  beginning.push(op('order-O002-inspect'), op('order-O002-ship'));
  to(beginning, state => getOrder(state, 'O002').status === 'delivered');
  beginning.push(op('order-O002-invoice'));
  const sold = projectRun(beginning);
  assert.equal(sold.balances.cogs, secondMaterial + wip.cents);
  assert.deepEqual((await importRun(await exportRun(beginning))).projection, sold);
  const march = to(beginning, state => state.date === '2027-03-01');
  assert.equal(march.closes[1].reconciliation, 'PASS');
  assert.equal(march.closes[1].wipCents, 0);
  assert.equal(march.closes[1].cogsCents, sold.balances.cogs);
});

test('Vorsteuerüberschuss wird erst nach Zustimmung als Bankeingang gebucht', async () => {
  const history = [garageStart, ...order()];
  const closed = to(history, state => state.date === '2027-02-01');
  const january = closed.vat.find(row => row.period === '2027-01');
  assert.ok(january.payableCents < 0);
  const approve = { domain: 'finance', action: 'approve-vat-refund:2027-01' };
  const receive = { domain: 'finance', action: 'receive-vat-refund:2027-01' };
  assert.throws(() => projectRun([...history, receive]), /Zustimmung zur Erstattung fehlt/);
  history.push(approve);
  const consent = projectRun(history);
  assert.equal(consent.balances.bank, closed.balances.bank);
  assert.equal(consent.vat[0].approvedDate, '2027-02-01');
  history.push(clock, receive);
  const paid = projectRun(history);
  assert.equal(paid.balances.bank, closed.balances.bank - january.payableCents);
  assert.equal(paid.vat[0].paidDate, '2027-02-02');
  assert.deepEqual(paid.closes[0], closed.closes[0]);
  assert.equal(paid.balances.inputVat, 0);
  assert.throws(() => projectRun([...history, receive]), /keinen offenen Vorsteuerüberschuss/);
  const march = to(history, state => state.date === '2027-03-01');
  assert.equal(march.closes[1].reconciliation, 'PASS');
  assert.deepEqual((await importRun(await exportRun(history))).projection, march);
});

test('Konjunktur wechselt im gemeinsamen Kalender und wirkt nur auf neue Beschaffungsangebote', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  const jan = projectRun(opening);
  assert.equal(jan.economy.phase, 'Aufschwung');
  assert.equal(jan.economy.spi.monthOverMonthInflation, null);
  const untilApril = Array(84).fill(clock);
  const apr = projectRun([...opening, ...untilApril]);
  assert.equal(apr.date, '2027-04-01');
  assert.equal(apr.economy.phase, 'Hochkonjunktur');
  assert.ok(apr.economy.spi.monthOverMonthInflation > 0);
  assert.equal(apr.economy.spi.yearOverYearInflation, null);
  assert.ok(apr.market.demandIndex > jan.market.demandIndex);
  assert.ok(apr.market.foreignDemand > jan.market.foreignDemand);
  const quote = (state, supplier) => getOrder(state).supplierOptions.find(row => row.id === supplier);
  assert.ok(quote(apr, 'online').amount > quote(jan, 'online').amount);
  assert.equal(apr.market.supplyDays, 1);
  assert.equal(jan.credit.annualRateBps, 815);
  assert.equal(apr.credit.annualRateBps, 840);
  assert.equal(projectRun([...opening, op('order-O001-buy-online'), ...untilApril])
    .operations.orders[0].procurement.amount, quote(jan, 'online').amount);

  const fullYear = [liveGarage, ...Array(365).fill(clock)];
  const end = projectRun(fullYear);
  assert.equal(projectRun(fullYear.slice(0, 183)).economy.phase, 'Abschwung');
  assert.equal(projectRun(fullYear.slice(0, 275)).economy.phase, 'Tiefstand');
  assert.equal(end.economy.phase, 'Aufschwung');
  assert.ok(Number.isFinite(end.economy.spi.yearOverYearInflation));
  assert.deepEqual((await importRun(await exportRun(fullYear))).projection, end);
});

test('Wirtschaftspolitik wirkt zeitversetzt und neue Personalbedingungen bleiben vertraglich gebunden', async () => {
  const opening = [liveGarage, op('machine-move-sendling')];
  const at = date => [...opening, ...Array((Date.parse(date) - Date.parse('2027-01-01')) / 86400000).fill(clock)];
  const apr = projectRun(at('2027-04-01'));
  assert.ok(apr.economy.policies.some(row => row.id === 'fiscal' && !row.active));
  assert.equal(apr.market.publicDemand, undefined);
  assert.equal(projectRun(at('2027-05-01')).market.publicDemand, 10);
  const fiscal = projectRun(at('2027-06-01'));
  const { nextInquiry } = await import('./environment.mjs');
  const baseline = { demandIndex: 114, foreignDemand: 106, reputation: 50 };
  const expected = fiscal.operations.orders.filter(order => order.requestedDay >= 120 && order.requestedDay < 151)
    .filter(order => ['Hanseatische Anlagenbau GmbH', 'Bergmann Fördertechnik'].includes(order.customer));
  assert.ok(expected.length > 0);
  for (const order of expected) {
    const unchanged = nextInquiry(order.requestedDay, baseline);
    if (unchanged) assert.equal(order.requestUnits, Math.round((unchanged.units + 1) * 1.14));
  }
  const june = at('2027-06-01');
  assert.equal(projectRun(june).market.trainingDays, 7);
  const trained = projectRun([...june, op('employee-train-E01'), ...Array(14).fill(clock)]);
  assert.equal(trained.operations.work.filter(row => row.kind === 'training').length, 7);
  const hired = [...at('2027-07-01'), op('employee-hire-jonas')];
  const jonas = state => state.operations.employees.find(row => row.id === 'E02');
  assert.equal(jonas(projectRun(hired)).monthlyCostCents, 386353);
  const august = at('2027-08-01');
  const aug = projectRun(august);
  assert.equal(aug.economy.supplyDays, 1);
  assert.equal(aug.market.supplyDays, 0);
  assert.equal(aug.market.hiringDays, 3);
  assert.equal(isoDay(jonas(projectRun([...august, op('employee-hire-jonas')])).hiredDay), '2027-08-04');
  assert.equal(jonas(projectRun([...hired, ...Array(31).fill(clock)])).monthlyCostCents, 386353);
  assert.equal(projectRun(at('2027-09-01')).market.steelCostFactor, 104);
  const october = at('2027-10-01');
  const oct = projectRun(october);
  assert.equal(oct.market.demandIndex, oct.economy.demand + 5);
  const contract = [liveGarage, clock, clock, clock, op('order-O001-offer-value')];
  const quoteAt = (date, id) => {
    const day = (Date.parse(date) - Date.parse('2027-01-01')) / 86400000;
    const projected = projectRun([...contract, ...Array(day - 3).fill(clock)]);
    const quote = getOrder(projected).supplierOptions.find(item => item.id === id);
    return { day, quote, market: projected.market };
  };
  const julyOnline = quoteAt('2027-07-08', 'online');
  const augustOnline = quoteAt('2027-08-05', 'online');
  assert.deepEqual([julyOnline, augustOnline].map(row => row.quote.plannedDay - row.day), [8, 7]);
  const augustSteel = quoteAt('2027-08-05', 'regular');
  const septemberSteel = quoteAt('2027-09-02', 'regular');
  assert.equal(augustSteel.market.materialIndex, septemberSteel.market.materialIndex);
  assert.deepEqual([augustSteel.quote.amount, septemberSteel.quote.amount], [19776, 20568]);
  const octoberDemand = projectRun(at('2027-10-09'));
  const actual = getOrder(octoberDemand, 'O158');
  assert.equal(actual.customer, 'Präzisionstechnik Albrecht');
  assert.equal(actual.requestUnits, 4);
  const neutral = { demandIndex: octoberDemand.economy.demand, foreignDemand: octoberDemand.market.foreignDemand,
    publicDemand: octoberDemand.market.publicDemand, reputation: octoberDemand.reputation };
  assert.equal(nextInquiry(octoberDemand.day, neutral), null);
  assert.deepEqual((await importRun(await exportRun(october))).projection, oct);
});

test('V13-M4: Ein Kaufauftrag stimmt in Januar bis zur Steuerperiode und ihrer Abführung centgenau ab', async () => {
  const history = [garageStart, ...order()];
  toDelivery(history);
  history.push(op('order-O001-pay-supplier'), op('order-O001-invoice'));
  const closeState = to(history, state => state.date === '2027-02-01');
  const january = closeState.closes[0];
  const vat = closeState.vat.find(row => row.period === '2027-01');
  assert.equal(january.reconciliation, 'PASS');
  assert.equal(january.totalDebitCents, january.totalCreditCents);
  assert.deepEqual([january.bankOpeningCents, january.bankMovementCents, january.bankClosingCents], [1000000, 8552, 1008552]);
  assert.deepEqual([january.receivableCents, january.payableCents, january.inventoryCents], [0, 0, 0]);
  assert.equal(january.revenueCents, 80000);
  assert.equal(january.cogsCents, 19200);
  assert.deepEqual([vat.outputCents, vat.inputCents, vat.payableCents, vat.dueDate], [15200, 3648, 11552, '2027-02-10']);
  const orderEffects = closeState.effects.filter(row => row.orderId === 'O001');
  const byKind = kind => orderEffects.find(row => row.kind === kind);
  assert.equal(new Set(orderEffects.map(row => row.id)).size, orderEffects.length);
  assert.equal(byKind('purchase-receipt').movementId, 'L-O001-receipt');
  assert.equal(byKind('production-cost').movementId, 'L-O001-consume');
  assert.equal(byKind('supplier-payment').invoiceId, byKind('supplier-invoice').invoiceId);
  assert.equal(byKind('customer-payment').invoiceId, byKind('customer-invoice').invoiceId);
  assert.ok(orderEffects.every(row => isoDay(row.day).startsWith('2027-01')));
  history.push({ domain: 'finance', action: 'pay-vat-2027-01' });
  const settled = projectRun(history);
  assert.equal(settled.balances.bank, 997000);
  assert.deepEqual(settled.closes[0], january);
  assert.deepEqual((await importRun(await exportRun(history))).projection, settled);
});

test('V13-M4: Nachfrage verändert echte Anfragen und Materialpreise verändern echte Bestellungen', () => {
  const days = Array(30).fill(clock);
  const strong = projectRun([liveGarage, market('capacity'), ...days]);
  const weak = projectRun([liveGarage, market('slump'), ...days]);
  assert.ok(strong.operations.orders.length > weak.operations.orders.length);

  const base = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  const standard = projectRun([...base, op('order-O001-buy')]);
  const higher = projectRun([...base, market('material'), op('order-O001-buy')]);
  const unchanged = projectRun([...base, op('order-O001-buy'), market('material')]);
  assert.ok(getOrder(higher).procurement.amount > getOrder(standard).procurement.amount);
  assert.equal(getOrder(higher).offer.netCents, getOrder(standard).offer.netCents);
  assert.equal(getOrder(unchanged).procurement.amount, getOrder(standard).procurement.amount);
  assert.equal(higher.balances.bank, standard.balances.bank);
});

test('V13-M4: Versand im Januar und Zustellung im Februar bleiben steuerlich im Januar', () => {
  const history = [garageStart, ...order()];
  to(history, hasStatus('manufactured'));
  history.push(op('order-O001-inspect'));
  to(history, state => state.date === '2027-01-29');
  history.push(op('order-O001-ship'));
  const dispatched = projectRun(history);
  const event = dispatched.effects.find(row => row.kind === 'taxable-performance');
  assert.equal(isoDay(event.day), '2027-01-29');
  assert.equal(event.performanceId, getOrder(dispatched).shipment.id);
  assert.equal(dispatched.finance.evidence.find(row => row.id === event.id).documentId, event.performanceId);
  assert.equal(dispatched.balances.receivable, 0);
  const arrived = to(history, hasStatus('delivered'));
  assert.equal(arrived.date, '2027-02-01');
  assert.equal(arrived.vat[0].period, '2027-01');
  assert.equal(arrived.vat[0].outputCents, 15200);
  assert.equal(arrived.effects.filter(row => row.kind === 'taxable-performance').length, 1);
  history.push(op('order-O001-invoice'));
  const invoiced = projectRun(history);
  assert.equal(invoiced.balances.outputVat, -15200);
  assert.equal(invoiced.balances.receivable, 95200);
});

test('M3: Ein verspäteter Lieferant verschiebt die Fertigung im regulären Spiel', () => {
  const history = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-west')];
  const waiting = to(history, state => state.date === '2027-01-11');
  const order = getOrder(waiting);
  assert.equal(isoDay(order.procurement.plannedDay), '2027-01-11');
  assert.equal(isoDay(order.procurement.arrival), '2027-01-13');
  assert.equal(order.receiptDay, null);
  assert.match(order.currentBlocker, /Material/);
  assert.equal(order.workMinutes, 0);

  const resumed = to(history, state => state.date === '2027-01-13');
  assert.equal(getOrder(resumed).receiptDay, resumed.day);
  assert.equal(getOrder(resumed).status, 'manufactured');
  assert.ok(resumed.operations.work.some(block => block.orderId === 'O001' && block.kind === 'manufacturing'
    && block.day === resumed.day && block.minutes === 320));
});

test('M3: Eine Erkrankung blockiert die manuelle Zuweisung und der Inhaber übernimmt den Auftrag', () => {
  const history = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('machine-move-sendling')];
  to(history, state => state.date === '2027-02-01');
  history.push(op('employee-hire-jonas'));
  to(history, state => state.date === '2027-03-18');
  history.push(op('order-O001-buy-local'), op('order-O001-assign-E02-120'));
  const scheduled = projectRun(history);
  const assignment = scheduled.operations.assignments.find(block => block.employeeId === 'E02');
  assert.equal(isoDay(assignment.day), '2027-03-19');
  assert.equal(assignment.status, 'planned');

  history.push(clock);
  const rescheduled = projectRun(history);
  assert.equal(rescheduled.operations.employees.find(person => person.id === 'E02').available, false);
  const blocked = rescheduled.operations.assignments.find(block => block.id === assignment.id);
  assert.equal(blocked.status, 'blocked');
  assert.match(blocked.reason, /anwesende/);
  assert.ok(rescheduled.operations.work.some(block => block.orderId === 'O001' && block.kind === 'manufacturing'
    && block.employeeId === 'E01' && block.day === rescheduled.day && block.minutes === 320));
  assert.equal(getOrder(rescheduled).status, 'manufactured');
});

test('Personalgespräch und interne Einkaufsdelegation ändern Kapazität und Bestellfreigabe getrennt', async () => {
  const org = action => ({ domain: 'management', action });
  const history = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('machine-move-sendling')];
  assert.throws(() => projectRun([...history, org('delegate-250')]), /Freigabe/);
  to(history, state => state.date === '2027-02-01');
  history.push(op('employee-hire-jonas'));
  assert.throws(() => projectRun([...history, org('delegate-250')]), /Freigabe/);
  history.push(clock);
  const before = projectRun(history);
  const employee = state => state.operations.employees.find(row => row.id === 'E02');
  assert.match(before.management.actions.find(action => action.id === 'delegate-250').label, /Jonas Weber/);
  history.push(op('employee-review-jonas'));
  const coached = projectRun(history);
  assert.equal(employee(coached).motivation - employee(before).motivation, 8);
  assert.equal(employee(coached).usableMinutes - employee(before).usableMinutes, 5);
  assert.deepEqual(coached.balances, before.balances);
  history.push(org('delegate-250'), org('buy-as-staff'));
  assert.throws(() => projectRun([...history, op('order-O001-buy-local')]), /internes Limit/);
  assert.equal(getOrder(projectRun(history)).procurement, null);
  history.push(org('delegate-500'), op('order-O001-buy-local'));
  const purchase = projectRun(history);
  assert.equal(purchase.management.activeBuyer, 'staff');
  assert.match(purchase.management.evidence.at(-1).detail, /Jonas Weber, intern delegiert/);
  assert.ok(getOrder(purchase).procurement);
});

test('Die Rechtsformübung bleibt im gemeinsamen V13-Spielstand und bucht nichts', async () => {
  const opening = projectRun([liveGarage]);
  const decision = { domain: 'legal-form', action: { caseId: 'ag', optionId: 'kapital-korrigieren' } };
  const history = [liveGarage, decision, clock];
  const result = projectRun(history);
  assert.equal(result.legalForms.entries[0].allowed, true);
  assert.deepEqual(result.balances, opening.balances);
  assert.equal(result.day, opening.day + 1);
  assert.deepEqual((await importRun(await exportRun(history))).projection, result);
  assert.throws(() => projectRun([...history, decision]), /bereits belegt/);
  assert.throws(() => projectRun([liveGarage, { ...decision, action: { ...decision.action, capitalCents: 5000000 } }]), /genau eine/);
});

test('Der gemeinsame Betrieb erreicht alle Lernfächer und Lernstufen', () => {
  for (const { id: subject } of catalogAreas) {
    for (const tier of ['basic', 'applied', 'transfer']) {
      const mode = tier === 'transfer' ? 'transfer' : 'rotation';
      const history = [liveGarage, { domain: 'study', action: { type: 'draw', subject, tier, mode } }];
      const state = projectRun(history);
      const item = catalog.regular.find(row => row.id === state.study.active.questionId);
      assert.equal(item.areaId, subject);
      assert.equal(item.difficulty, tier);
    }
  }
});

test('Schwächentraining greift Fehler im selben Spielstand auf und lässt Betrieb und Uhr unverändert', async () => {
  const opening = projectRun([liveGarage]);
  const draw = mode => ({ domain: 'study', action: { type: 'draw', subject: 'logistik', tier: 'applied', mode } });
  const history = [liveGarage, draw('rotation')];
  const first = catalog.regular.find(row => row.id === projectRun(history).study.active.questionId);
  history.push({ domain: 'study', action: { type: 'answer', id: first.id, option: (first.correct + 1) % first.options.length } });
  history.push(draw('weakness'));
  const trained = projectRun(history);
  const next = catalog.regular.find(row => row.id === trained.study.active.questionId);
  assert.notEqual(next.id, first.id);
  assert.equal(next.competenceId, first.competenceId);
  assert.equal(trained.study.stats[first.competenceId].wrong, 1);
  assert.deepEqual(trained.balances, opening.balances);
  assert.equal(trained.day, opening.day);
  assert.deepEqual((await importRun(await exportRun(history))).projection, trained);
});

test('WBQ und HQ laufen bis zum Fachgespräch im selben Betrieb und bleiben nach dem Laden erhalten', async () => {
  const section = answers => [{ type: 'start' }, ...answers.map(([id, value]) => ({ type: 'answer', id, value })), { type: 'submit' }];
  const assess = id => ({ type: 'written-assessment', id, value: 100 });
  const assessment = [
    { type: 'select-variant', variant: 'a' },
    ...section([['VWL-1', 20], ['VWL-2', 'W-A1']]),
    ...section([['RW-1', 25], ['RW-2', 'W-B1']]),
    ...section([['RE-1', 'W-C2'], ['RE-2', 'Neuer Antrag, erneut entscheiden.']]),
    ...section([['UF-1', 30], ['UF-2', 'Schichtleitung, Kontrolle in zwei Wochen.']]),
    ...section([['HQ-1-N', 260], ['HQ-1-T', 'Zehn Teile und 60 Minuten fehlen.'],
      ['HQ-2-B', 'HQ-C'], ['HQ-2-T', 'Versand bestätigt morgen die Übergabe.']]),
    assess('wbq-recht'), assess('wbq-uf'), assess('hq-written'), { type: 'release-oral' },
    ...section([]),
    ...section([['M-P', 'Ausgangslage, Zuständigkeit und Kontrolle.'],
      ['M-G', 'Rollen und Kapazitätslücke lösen.'], ['M-G2', 'Versandbeleg prüfen und nächsten Pilot messen.']]),
  ].map(action => ({ domain: 'exam', action }));
  const events = [liveGarage, clock, clock, clock];
  const before = projectRun(events);
  assert.ok(getOrder(before));
  assert.throws(() => projectRun([...events, { domain: 'exam', action: { type: 'start', id: 'hq-written' } }]),
    /nicht verfügbar/);
  const history = [...events, ...assessment];
  const after = projectRun(history);
  assert.equal(after.exam.complete, true);
  assert.deepEqual(after.exam.debrief.map(row => row.id), ['wbq-vwl', 'wbq-rw', 'wbq-recht', 'wbq-uf', 'hq-written', 'oral']);
  assert.deepEqual(after.operations.orders, before.operations.orders);
  assert.deepEqual(after.balances, before.balances);
  assert.equal(after.day, before.day);
  assert.deepEqual((await importRun(await exportRun(history))).projection, after);
});

test('Vier Vertretungsprofile prüfen dieselbe Bestellung ohne Änderung des laufenden Betriebs', async () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  const action = 'order-O001-buy-local';
  const before = projectRun(events);
  const saved = await exportRun(events);
  const expected = projectRun([...events, op(action)]);
  for (const caseId of ['ag-aussen', 'eg-aussen', 'kgaa-aussen', 'gckgaa-aussen']) {
    const comparison = comparePurchaseRepresentation(events, action, caseId);
    assert.equal(comparison.orderId, 'O001');
    const permitted = comparison.outcomes.find(row => row.accepted);
    const rejected = comparison.outcomes.find(row => !row.accepted);
    assert.equal(permitted.amountCents, getOrder(expected).procurement.amount);
    assert.deepEqual(permitted.financeEffects, ['purchase-receipt', 'supplier-invoice']);
    assert.deepEqual(rejected.financeEffects, []);
    assert.equal(rejected.amountCents, null);
  }
  assert.deepEqual(projectRun(events), before);
  assert.equal(await exportRun(events), saved);
  const org = action => ({ domain: 'management', action });
  const limited = [...order('werk').slice(0, -1), org('delegate-250'), org('buy-as-staff'), market('material')];
  const internal = comparePurchaseRepresentation(limited, 'order-O001-buy', 'ag-aussen');
  assert.equal(internal.outcomes.every(row => !row.accepted && !row.financeEffects.length), true);
  assert.ok(internal.outcomes.some(row => /internes Limit/.test(row.reason)));
  assert.throws(() => comparePurchaseRepresentation(events, 'order-O001-inspect', 'ag-aussen'), /keinen Vertretungsvergleich/);
});

test('Prüfrücknahme sperrt Kundenware, belegt Platz und bewahrt Rechnung und Zahlung', async () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy-local')];
  const receive = op('order-O001-receive-return');
  const handBack = op('order-O001-return-to-customer');
  assert.throws(() => projectRun([...events, receive]), /Auftragsstatus/);
  const delivered = toDelivery(events);
  events.push(op('order-O001-invoice'));
  const stopped = projectRun(events);
  events.push({ domain: 'learning', action: { type: 'stop-answer', id: stopped.learning.pending.id, option: 0 } });
  const billed = projectRun(events);
  assert.throws(() => projectRun([...events, receive]), /Kundenvereinbarung/);
  const agree = op('order-O001-agree-return');
  assert.throws(() => projectRun([...events, agree, agree]), /Auftragsstatus/);
  const trial = [...events, agree, receive];
  const held = projectRun(trial);
  const receipt = getOrder(held).customerReturn;
  assert.equal(receipt.deliveryId, getOrder(delivered).deliveryId);
  assert.equal(receipt.agreementId, getOrder(held).returnAgreement.id);
  assert.equal(getOrder(held).returnAgreement.customer, getOrder(held).customer);
  assert.equal(receipt.shipmentId, getOrder(delivered).shipment.id);
  assert.equal(receipt.units, 1);
  assert.equal(receipt.status, 'held');
  assert.equal(held.operations.inventory.occupied, billed.operations.inventory.occupied + 1);
  assert.equal(held.management.metrics.heldCustomerUnits, 1);
  assert.equal(held.management.metrics.returnedCustomerUnits, 0);
  assert.deepEqual(held.operations.inventory.lots, billed.operations.inventory.lots);
  assert.deepEqual(held.operations.inventory.finishedLots, billed.operations.inventory.finishedLots);
  assert.deepEqual(held.effects, billed.effects);
  assert.deepEqual(held.balances, billed.balances);
  assert.deepEqual(held.vat, billed.vat);
  assert.deepEqual(getOrder(held).invoice, getOrder(billed).invoice);
  assert.throws(() => projectRun([...trial, receive]), /Auftragsstatus/);
  assert.deepEqual((await importRun(await exportRun(trial))).projection, held);

  const paidWithoutReturn = to(events, hasStatus('paid'));
  const paidWithReturn = to(trial, hasStatus('paid'));
  assert.deepEqual(paidWithReturn.effects, paidWithoutReturn.effects);
  assert.deepEqual(paidWithReturn.balances, paidWithoutReturn.balances);
  assert.throws(() => projectRun([...trial, handBack]), /dokumentierte Prüfung/);
  const inspection = op('order-O001-inspect-return');
  const checked = projectRun([...trial, inspection]);
  assert.equal(checked.operations.inventory.occupied, paidWithReturn.operations.inventory.occupied);
  assert.equal(getOrder(checked).customerReturn.inspection.id, receipt.id + '-PRUEFUNG');
  const returned = projectRun([...trial, inspection, handBack]);
  assert.equal(getOrder(returned).customerReturn.status, 'handed-back');
  assert.equal(getOrder(returned).customerReturn.handoff.id, receipt.id + '-ABGANG');
  assert.equal(returned.operations.inventory.occupied, paidWithoutReturn.operations.inventory.occupied);
  assert.equal(returned.management.metrics.heldCustomerUnits, 0);
  assert.equal(returned.management.metrics.returnedCustomerUnits, 1);
  assert.deepEqual(returned.balances, paidWithoutReturn.balances);
  assert.throws(() => projectRun([...trial, inspection, handBack, handBack]), /Auftragsstatus/);
});

test('CNC-Mietvergleich rechnet den offenen Monat mit der Bank des aktiven Betriebs', async () => {
  const events = [liveGarage, op('machine-move-sendling')];
  assert.throws(() => compareMachineRent(events), /Standort/);
  const start = to(events, state => state.date === '2027-02-01');
  const save = await exportRun(events);
  const result = compareMachineRent(events);
  assert.equal(result.period, '2027-02');
  assert.equal(result.startingBankCents, start.balances.bank);
  assert.equal(result.withoutRent.closingBankCents, 822500);
  assert.equal(result.withRent.closingBankCents, 780500);
  assert.equal(result.withoutRent.availableMill, false);
  assert.equal(result.withRent.availableMill, true);
  assert.deepEqual(result.withRent.rent, { id: 'CNC-MIETE:2027-02', amountCents: 42000, paid: true });
  assert.equal(await exportRun(events), save);

  to(events, state => state.date === '2027-02-15');
  const midMonth = compareMachineRent(events);
  assert.equal(midMonth.withRent.rent.amountCents, 21000);
  assert.equal(midMonth.withoutRent.closingBankCents - midMonth.withRent.closingBankCents, 21000);

  const shortOnCash = [liveGarage, op('machine-move-sendling')];
  for (let day = 0; isoDay(day) < '2027-10-01'; day++) shortOnCash.push(clock);
  const lowBalance = compareMachineRent(shortOnCash);
  assert.equal(lowBalance.startingBankCents, 26600);
  assert.equal(lowBalance.withRent.closingBankCents, lowBalance.withoutRent.closingBankCents);
  assert.deepEqual(lowBalance.withRent.rent, { id: 'CNC-MIETE:2027-10', amountCents: 42000, paid: false });
});

test('Kundeneingang deckt die manuelle Lieferantenzahlung am tatsächlichen Tag im Folgemonat', async () => {
  const events = [];
  for (let n = 1; n <= 44; n++) {
    const id = 'O' + String(n).padStart(3, '0');
    events.push(op('order-request-kauf'), ...['offer', 'accept', 'buy'].map(step => op('order-' + id + '-' + step)));
  }
  to(events, state => state.operations.orders[43].procurement.invoiceId);
  for (let n = 1; n < 44; n++) events.push(op('order-O' + String(n).padStart(3, '0') + '-pay-supplier'));
  const delivered = toDelivery(events);
  events.push(...Array(28 - delivered.day).fill(clock));
  assert.equal(isoDay(28), '2027-01-29');
  events.push(op('order-O001-invoice'));
  const billed = projectRun(events);
  const invoice = getOrder(billed).invoice;
  assert.equal(isoDay(invoice.due), '2027-02-11');
  assert.equal(invoice.paymentDay, invoice.due);

  const manual = op('order-O044-pay-supplier');
  events.push({ domain: 'learning', action: { type: 'stop-answer', id: billed.learning.pending.id, option: 0 } });
  events.push(...Array(invoice.paymentDay - 1 - billed.day).fill(clock));
  const before = projectRun(events);
  assert.throws(() => projectRun([...events, manual]), /Bankguthaben/);
  const january = before.closes.find(close => close.period === '2027-01');
  assert.equal(january.reconciliation, 'PASS');
  assert.equal(january.receivableCents, invoice.gross);
  assert.ok(january.payableCents > 0);
  assert.equal(january.payableCents, -before.balances.payable);
  assert.deepEqual(projectRun(events), before);

  events.push(clock);
  const credited = projectRun(events);
  assert.equal(credited.day, invoice.paymentDay);
  assert.equal(getOrder(credited, 'O044').procurement.paidDay, null);
  assert.equal(credited.balances.bank - before.balances.bank, invoice.gross);
  events.push(manual);
  const settled = projectRun(events);
  const last = settled.effects.slice(-2);
  assert.deepEqual(last.map(row => [row.kind, row.day]), [
    ['customer-payment', invoice.paymentDay], ['supplier-payment', invoice.paymentDay],
  ]);
  assert.equal(settled.balances.bank, credited.balances.bank - last[1].amount);
  assert.equal(settled.balances.payable, 0);
  assert.equal(settled.credit.principalCents, 0);
  assert.throws(() => projectRun([...events, manual]), /offene Rechnung/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, settled);
});

test('V13-D0255: Lieferantenvollzahlung benötigt die widerrufbare Freigabe der offenen Rechnung', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local')];
  const initial = projectRun(opening);
  const bill = getOrder(initial).procurement;
  const mode = enabled => ({ domain: 'supplier-payment-mode', action: { invoiceId: bill.invoiceId, enabled } });
  assert.throws(() => projectRun([...opening, { ...mode(true), action: { invoiceId: 'LR-O999', enabled: true } }]),
    /offene Rechnung/);
  assert.throws(() => projectRun([...opening, mode(true), mode(true)]), /Änderung des Zahlungsmodus/);
  const authorised = [...opening, mode(true), ...Array(bill.due - initial.day).fill(clock)];
  const before = projectRun(authorised);
  assert.equal(isoDay(bill.due), '2027-01-20');
  assert.equal(getOrder(before).procurement.paidDay, null);
  const cancelled = projectRun([...authorised, mode(false), clock]);
  assert.equal(getOrder(cancelled).procurement.paidDay, null);
  assert.equal(cancelled.balances.bank, before.balances.bank);
  const events = [...authorised, clock];
  const paid = projectRun(events);
  const payment = paid.effects.find(row => row.kind === 'supplier-payment');
  assert.deepEqual([payment.invoiceId, payment.day, payment.amount], [bill.invoiceId, bill.due, bill.amount + taxCents(bill.amount)]);
  assert.equal(paid.balances.bank, before.balances.bank - payment.amount);
  assert.equal(paid.balances.payable, 0);
  assert.equal(paid.credit.principalCents, 0);
  assert.equal(getOrder(paid).procurement.paidDay, bill.due);
  assert.throws(() => projectRun([...events, mode(false)]), /offene Rechnung/);
  assert.throws(() => projectRun([...events, op('order-O001-pay-supplier')]), /offene Rechnung/);
  assert.equal(projectRun([...events, clock, clock]).effects.filter(row => row.id === payment.id).length, 1);
  assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
});

test('V13-D0255: unterdeckte Automatik wartet auf den Kundeneingang und bucht dessen Arbeitstag', () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local'), { domain: 'marketing', action: 'fair' },
    ...Array(40).fill(clock), { domain: 'marketing', action: 'fair' }, ...Array(319).fill(clock)];
  const low = projectRun(events);
  assert.equal(low.date, '2028-01-01');
  const bill = getOrder(low).procurement;
  assert.ok(low.balances.bank < bill.amount + taxCents(bill.amount));
  events.push({ domain: 'supplier-payment-mode', action: { invoiceId: bill.invoiceId, enabled: true } });
  toDelivery(events);
  events.push(op('order-O001-invoice'));
  const billed = projectRun(events);
  const paymentDay = getOrder(billed).invoice.paymentDay;
  const before = to(events, state => state.day === paymentDay);
  assert.equal(getOrder(before).procurement.paidDay, null);
  assert.ok(!before.effects.some(row => row.kind === 'supplier-payment'));
  assert.ok(!before.effects.some(row => row.kind === 'overdraft-draw'));
  assert.equal(before.effects.at(-1).kind, 'customer-payment');
  events.push(clock);
  const after = projectRun(events);
  assert.equal(getOrder(after).procurement.paidDay, paymentDay);
  assert.deepEqual(after.effects.slice(-2).map(row => [row.kind, row.day]),
    [['customer-payment', paymentDay], ['supplier-payment', paymentDay]]);
  assert.equal(after.balances.bank, before.balances.bank - bill.amount - taxCents(bill.amount));
  assert.deepEqual(after.closes, before.closes);
  assert.equal(after.credit.principalCents, 0);
});

test('V13-D0262/D0263: CNC-Leasing bucht 36 Monatsbelege und die separate Kreditzusage bucht erst beim Kauf', async () => {
  const lease = action => ({ domain: 'cnc-lease', action });
  const opening = [liveGarage, op('machine-move-sendling'), ...Array(31).fill(clock)];
  const before = projectRun(opening);
  assert.throws(() => projectRun([liveGarage, lease('start')]), /Maschinenplatz/);
  assert.throws(() => projectRun([...opening, clock, lease('start')]), /Monatsersten/);
  const started = [...opening, lease('start')];
  const installed = projectRun(started);
  assert.equal(installed.balances.bank, before.balances.bank - 47600);
  assert.equal(installed.balances.inputVat, 7600);
  assert.equal(installed.balances.machineAssets, 0);
  assert.equal(installed.operations.inventory.devices.mill, true);
  assert.throws(() => projectRun([...started, lease('exercise')]), /Vertragsstatus/);
  assert.throws(() => projectRun([...started, lease('accept-credit')]), /Vertragsstatus/);

  started.push(lease('request-credit'));
  const offered = projectRun(started);
  assert.equal(offered.millLease.offeredPrincipalCents, 63400);
  assert.deepEqual(offered.balances, installed.balances);
  started.push(lease('accept-credit'));
  const approved = projectRun(started);
  assert.equal(approved.millLease.approvedPrincipalCents, offered.millLease.offeredPrincipalCents);
  assert.deepEqual(approved.balances, installed.balances);
  assert.equal(approved.machineLoan, null);
  const firstRate = projectRun([...started, ...Array(28).fill(clock)]);
  const firstBill = firstRate.effects.find(row => row.id === 'CNC-LEASING:2027-02');
  const firstPayment = firstRate.effects.find(row => row.invoiceId === firstBill.id);
  assert.equal(isoDay(firstBill.day), '2027-02-28');
  assert.equal(isoDay(firstPayment.day), '2027-03-01');
  assert.equal(firstPayment.amount, 20732);
  assert.equal(firstRate.closes.at(-1).machineRentCents, 17422);

  const full = [...started, ...Array(installed.millLease.optionDay - installed.day).fill(clock)];
  const decision = projectRun(full);
  assert.equal(decision.millLease.status, 'option');
  assert.equal(decision.millLease.billed, 36);
  assert.equal(decision.operations.inventory.devices.mill, false);
  assert.ok(decision.closes.every(row => row.reconciliation === 'PASS'));
  assert.equal(decision.balances.machineAssets, 0);
  assert.equal(decision.balances.machineDebt, 0);
  assert.equal(decision.effects.filter(row => row.id.startsWith('CNC-LEASING:')).length, 36);
  assert.throws(() => projectRun([...full, lease('exercise')]), /Bankdeckung oder eine passende Kreditzusage/);
  const returned = projectRun([...full, lease('return'), ...Array(32).fill(clock)]);
  assert.equal(returned.millLease.status, 'returned');
  assert.equal(returned.effects.filter(row => row.id.startsWith('CNC-LEASING:')).length, 36);
  assert.deepEqual((await importRun(await exportRun(full))).projection, decision);
});

test('V13-D0263: CNC-Optionskauf aus regulärem Betrieb mit Bankdeckung und separatem Kredit', async () => {
  const lease = action => ({ domain: 'cnc-lease', action });
  const operatingYear = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const rental = operatingYear.findIndex(event => event.action === 'machine-rent-mill');
  assert.ok(rental > 0);
  operatingYear[rental] = lease('start');
  const endOfTerm = (events, daysBeforeOption) => {
    const state = projectRun(events);
    return [...events, ...Array(state.millLease.optionDay - state.day - daysBeforeOption).fill(clock)];
  };

  const cash = endOfTerm(operatingYear, 0);
  const cashBefore = projectRun(cash);
  cash.push(lease('exercise'));
  const paidInCash = projectRun(cash);
  assert.equal(paidInCash.balances.bank, cashBefore.balances.bank - 952000);
  assert.equal(paidInCash.balances.machineAssets, 800000);
  assert.equal(paidInCash.machineLoan, null);

  const firstTradePhase = operatingYear.slice(0, operatingYear.findIndex(event => event.action === 'order-O099-invoice') + 1);
  firstTradePhase.push({ domain: 'marketing', action: 'targeted' });
  const financed = endOfTerm(firstTradePhase, 1);
  const before = projectRun(financed);
  assert.ok(before.balances.bank > 952000);
  financed.push(lease('request-credit'), lease('accept-credit'));
  const commitment = projectRun(financed);
  assert.deepEqual(commitment.balances, before.balances);
  financed.push(clock);
  const beforePurchase = projectRun(financed);
  const shortfall = 952000 - beforePurchase.balances.bank;
  assert.ok(shortfall > 0);
  assert.equal(commitment.millLease.approvedPrincipalCents, shortfall);
  financed.push(lease('exercise'));
  const purchase = projectRun(financed);
  assert.equal(purchase.millLease.status, 'purchased');
  assert.equal(purchase.operations.inventory.devices.mill, true);
  assert.equal(purchase.balances.bank, 0);
  assert.equal(purchase.balances.machineAssets, 800000);
  assert.equal(purchase.balances.machineDebt, -shortfall);
  assert.equal(purchase.machineLoan.principalCents, shortfall);
  assert.deepEqual(purchase.effects.slice(-2).map(row => row.kind), ['machine-option-credit-draw', 'machine-purchase']);
  assert.deepEqual((await importRun(await exportRun(financed))).projection, purchase);
});

test('Regulärer Dispozins startet bei 8,15 Prozent und folgt dem wirksamen V13-Modellsatz', () => {
  const events = [liveGarage];
  const opening = projectRun(events);
  assert.equal(opening.economy.mroBps, 265);
  assert.equal(opening.credit.annualRateBps, 815);
  const marchClose = projectRun([...events, ...Array(89).fill(clock)]);
  assert.equal(marchClose.date, '2027-03-31');
  assert.equal(marchClose.credit.annualRateBps, 815);
  const april = projectRun([...events, ...Array(90).fill(clock)]);
  assert.equal(april.date, '2027-04-01');
  assert.equal(april.economy.mroBps, 290);
  assert.equal(april.credit.annualRateBps, 840);
});

test('Drei V8-Rechenangebote vergleichen den Kapitalbedarf mit der tatsächlichen V13-Bank', async () => {
  const history = [liveGarage];
  const opening = compareMachineFinancing(history);
  assert.deepEqual(opening.options.map(row => row.id), ['cash', 'loan', 'lease']);
  assert.equal(opening.options.find(row => row.id === 'cash').initialGapCents, 400000);

  const withSupplierInvoice = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local')];
  const open = compareMachineFinancing(withSupplierInvoice);
  assert.equal(open.bankCents, opening.bankCents);
  assert.ok(open.openCostsCents > 0);
  assert.equal(open.bankAfterOpenCostsCents, open.bankCents - open.openCostsCents);
  const uncovered = open.options.find(row => row.id === 'cash');
  assert.equal(uncovered.initialGapCents, 400000);
  assert.equal(uncovered.gapAfterOpenCostsCents, uncovered.initialGapCents + open.openCostsCents);

  to(history, state => state.date === '2027-02-01');
  const before = projectRun(history);
  const exported = await exportRun(history);
  const after = compareMachineFinancing(history);
  assert.equal(after.bankCents, before.balances.bank);
  const cash = after.options.find(row => row.id === 'cash');
  assert.equal(cash.initialCents, 1400000);
  assert.equal(cash.initialGapCents, 463800);
  const loan = after.options.find(row => row.id === 'loan');
  const lease = after.options.find(row => row.id === 'lease');
  assert.ok(loan.firstMonthlyCents > 0 && lease.firstMonthlyCents > 0);
  for (const offer of [loan, lease]) {
    assert.equal(offer.monthlyPaymentsCents.length, 24);
    assert.equal(offer.monthlyPaymentsCents[0], offer.firstMonthlyCents);
    assert.equal(offer.initialCents + offer.monthlyPaymentsCents.reduce((total, cents) => total + cents, 0), offer.totalCents);
  }
  assert.ok(loan.presentValueCents < loan.totalCents && lease.presentValueCents < lease.totalCents);
  assert.deepEqual(projectRun(history), before);
  assert.equal(await exportRun(history), exported);
});

test('CNC-Barkauf bucht Anlage, Vorsteuer und Monats-AfA einmalig im selben Betrieb', async () => {
  const purchase = op('machine-buy-mill');
  const history = [garageStart];
  assert.throws(() => projectRun([...history, purchase]), /Maschinenplatz/);
  const lowBank = [liveGarage, op('machine-move-sendling'), ...Array(31).fill(clock)];
  const beforeDenial = projectRun(lowBank);
  assert.throws(() => projectRun([...lowBank, purchase]), /Bankguthaben/);
  assert.deepEqual(projectRun(lowBank), beforeDenial);
  history.push(op('machine-move-sendling'));
  for (let n = 1; n <= 10; n++) {
    const id = 'O' + String(n).padStart(3, '0');
    history.push(op('order-request-kauf'), ...['offer', 'accept', 'buy'].map(step => op('order-' + id + '-' + step)));
  }
  for (let step = 0; step < 100; step++) {
    const state = projectRun(history);
    if (state.date >= '2027-02-01' && state.balances.bank >= 1666000) break;
    const pending = state.learning.pending;
    const action = state.actions.operations.find(row => /-(inspect|ship|invoice)$/.test(row.id));
    history.push(pending ? { domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } } :
      action ? op(action.id) : clock);
  }
  const funded = projectRun(history);
  assert.ok(funded.balances.bank >= 1666000);
  history.push(purchase);
  const bought = projectRun(history);
  assert.equal(bought.balances.bank, funded.balances.bank - 1666000);
  assert.equal(bought.balances.inputVat, funded.balances.inputVat + 266000);
  assert.equal(bought.balances.machineAssets, 1400000);
  assert.equal(bought.operations.inventory.millPurchase.invoiceId, 'RE-ANL-CNC-01');
  assert.equal(bought.operations.inventory.devices.mill, true);
  assert.ok(!bought.operations.employees[0].skills.includes('mill'));
  assert.throws(() => projectRun([...history, purchase]), /Maschinenplatz/);

  const close = to(history, state => state.closes.length > bought.closes.length);
  const month = close.closes.at(-1);
  assert.equal(month.reconciliation, 'PASS');
  assert.equal(month.machineDepreciationCents, 16667);
  assert.equal(month.machineAssetCents, 1383333);
  assert.equal(month.machineRentCents, 0);
  assert.equal(close.effects.filter(row => row.kind === 'machine-depreciation').length, 1);
  assert.ok(month.costReport.centers.some(row => row.account === 'machineDepreciation' && row.cents === 16667));
  assert.deepEqual((await importRun(await exportRun(history))).projection, close);
});

test('CNC-Ratenkauf nutzt den gemeinsamen Kreditrahmen und bucht die erste Vollrate nach Guthabeneingang', async () => {
  const accept = { domain: 'machine-financing', action: 'accept-installments' };
  const events = [garageStart, op('machine-move-sendling')];
  for (let n = 1; n <= 8; n++) {
    const id = 'O' + String(n).padStart(3, '0');
    events.push(op('order-request-kauf'), ...['offer', 'accept', 'buy'].map(step => op('order-' + id + '-' + step)));
  }
  for (let step = 0; step < 70; step++) {
    const view = projectRun(events);
    if (view.date >= '2027-02-01' && view.operations.orders.every(row => row.status === 'delivered')) break;
    const action = view.actions.operations.find(row => /-(inspect|ship)$/.test(row.id));
    events.push(action ? op(action.id) : clock);
  }
  const poor = projectRun(events);
  assert.equal(poor.date, '2027-02-01');
  assert.equal(poor.balances.bank, 936200);
  assert.equal(poor.machineFinancing, null);
  assert.throws(() => projectRun([...events, accept]), /Verschuldungsrahmens/);

  for (let n = 1; n <= 7; n++) events.push(op('order-O00' + n + '-invoice'));
  const ready = to(events, view => view.machineFinancing !== null);
  const quote = ready.machineFinancing;
  assert.equal(quote.principalCents, 63400);
  assert.equal(isoDay(quote.nextDueDay), '2027-03-31');
  events.push(accept);
  const acquired = projectRun(events);
  assert.equal(acquired.balances.bank, 0);
  assert.equal(acquired.balances.machineAssets, 1400000);
  assert.equal(acquired.balances.inputVat - ready.balances.inputVat, 266000);
  assert.equal(acquired.balances.payable, ready.balances.payable);
  assert.equal(acquired.balances.machineDebt, -63400);
  assert.equal(acquired.credit.availableCents, ready.credit.availableCents - 63400);
  assert.equal(acquired.credit.principalCents, 0);
  assert.throws(() => projectRun([...events, accept]), /Verschuldungsrahmens/);

  to(events, view => view.date === '2027-03-22');
  events.push(op('order-O008-invoice'));
  const failed = to(events, view => view.day === quote.nextDueDay);
  assert.equal(failed.balances.bank, 0);
  assert.equal(failed.machineLoan.principalCents, quote.principalCents);
  assert.equal(failed.machineLoan.nextDueDay, quote.nextDueDay + 7);
  assert.equal(failed.machineLoan.overdueSince, quote.nextDueDay);
  assert.equal(failed.effects.filter(row => row.kind === 'machine-installment').length, 0);

  const paid = to(events, view => view.day === quote.nextDueDay + 7);
  const rates = paid.effects.filter(row => row.kind === 'machine-installment');
  assert.equal(rates.length, 1);
  assert.equal(rates[0].amount, quote.monthlyCents);
  assert.equal(paid.machineLoan.principalCents, quote.principalCents - rates[0].principalCents);
  assert.equal(paid.machineLoan.overdueSince, null);
  assert.equal(paid.balances.machineInterest, rates[0].amount - rates[0].principalCents);
  assert.equal(paid.balances.bank, getOrder(paid, 'O008').invoice.gross - rates[0].amount);
  assert.equal(paid.credit.principalCents, 0);
  assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
  const payOff = { domain: 'machine-financing', action: 'pay-off' };
  const failedPayOff = [...events.slice(0, events.indexOf(accept) + 1), payOff];
  assert.throws(() => projectRun(failedPayOff), /Bankguthaben/);
  events.push(payOff);
  const closed = projectRun(events);
  assert.equal(closed.machineLoan, null);
  assert.equal(closed.balances.machineDebt, 0);
  assert.equal(closed.balances.bank, paid.balances.bank - paid.machineLoan.principalCents);
  assert.equal(closed.balances.machineInterest, paid.balances.machineInterest);
  assert.equal(closed.credit.availableCents, paid.credit.availableCents + paid.machineLoan.principalCents);
  assert.throws(() => projectRun([...events, payOff]), /keine offene CNC-Ratenschuld/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, closed);
  const later = to(events, view => view.date === '2027-05-01');
  assert.equal(later.effects.filter(row => row.kind === 'machine-installment').length, 1);
});

test('Dashboard-Tagesfragen: fünf gemischte Antworten, begrenzte Rufwirkung und Fortsetzung nach Laden', async () => {
  const events = [liveGarage];
  const opening = projectRun(events);
  const items = [];
  for (let index = 0; index < 5; index++) {
    const current = projectRun(events);
    const question = catalog.regular.find(row => row.id === current.daily.next.id);
    items.push(question);
    const option = index === 0 ? (question.correct + 1) % question.options.length : question.correct;
    events.push({ domain: 'daily-learning', action: { id: question.id, option } });
    const updated = projectRun(events);
    assert.equal(updated.daily.answered, index + 1);
    assert.equal(updated.daily.latest.delta, index === 0 ? -0.1 : 0.1);
  }
  assert.equal(new Set(items.map(item => item.id)).size, 5);
  assert.equal(new Set(items.map(item => item.areaId)).size, 5);
  assert.equal(new Set(items.map(item => item.difficulty)).size, 3);
  const complete = projectRun(events);
  assert.equal(complete.daily.next, null);
  assert.equal(complete.reputation, 50.3);
  assert.deepEqual(complete.balances, opening.balances);
  assert.equal(complete.day, opening.day);
  assert.throws(() => projectRun([...events, { domain: 'daily-learning', action: { id: items[0].id, option: 0 } }]),
    /Tageslimit/);
  const restored = await importRun(await exportRun(events));
  assert.deepEqual(restored.projection, complete);
  const following = projectRun([...restored.events, clock]);
  assert.equal(following.daily.answered, 0);
  assert.equal(following.daily.next.id, items[0].id);
});

test('Betriebliche Zeitarbeit belegt einen realen Platz, übernimmt Logistik und endet bei Rückgabe', async () => {
  const book = op('employee-agency-book-balanced');
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock];
  assert.throws(() => projectRun([...events, book]), /Arbeitsplatz/);
  events.push(op('machine-move-sendling'));
  to(events, state => state.date === '2027-02-01');
  events.push(book);
  const booked = projectRun(events);
  const person = booked.operations.employees.find(row => row.agency);
  assert.equal(person.name, 'Sara Neumann');
  assert.equal(person.available, false);
  assert.throws(() => projectRun([...events, op('employee-hire-jonas')]), /Arbeitsplatz/);
  assert.throws(() => projectRun([...events, op('employee-agency-book-flex')]), /Arbeitsplatz/);

  events.push(clock, op('order-O001-buy-local'));
  const worked = projectRun(events);
  assert.ok(worked.operations.work.some(row => row.employeeId === person.id && row.kind === 'procurement'));
  assert.ok(!person.skills.includes('bench') && !person.skills.includes('mill'));
  const returned = op('employee-agency-return-' + person.id);
  events.push(returned);
  const ended = projectRun(events);
  assert.equal(ended.operations.employees.find(row => row.id === person.id).available, false);
  assert.ok(ended.actions.operations.some(row => row.id === 'employee-hire-jonas'));
  assert.throws(() => projectRun([...events, returned]), /nicht mehr aktiv/);

  events.push(op('order-O001-assign-E01-120'), op('order-O001-assign-E01-60'));
  const delivered = toDelivery(events);
  const production = delivered.operations.work.filter(row => row.orderId === 'O001' && row.kind === 'manufacturing');
  assert.deepEqual(production.map(row => [row.employeeId, row.minutes, Boolean(row.blockId)]),
    [['E01', 120, true], ['E01', 60, true], ['E01', 140, false]]);
  assert.ok(delivered.operations.work.some(row => row.orderId === 'O001' && row.kind === 'shipping' && row.employeeId === 'E01'));
  assert.ok(delivered.operations.work.filter(row => row.employeeId === person.id).every(row => row.kind === 'procurement'));

  const close = to(events, state => state.date === '2027-03-01');
  assert.equal(close.closes[1].agencyExpenseCents, 46400);
  assert.equal(close.closes[1].personnelExpenseCents, 0);
  assert.equal(close.effects.filter(row => row.id === 'AGENTUR:' + person.id + ':2027-02').length, 1);
  assert.ok(close.finance.evidence.some(row => row.id === 'AGENTUR:' + person.id + ':2027-02' && /Vorsteuer/.test(row.detail)));
  assert.equal(close.closes[1].reconciliation, 'PASS');
  assert.deepEqual((await importRun(await exportRun(events))).projection, close);
});

test('Lieferantenaustausch bindet Sperrlos, Kapazität und ursprünglichen Rechnungsbeleg', async () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-west'), op('order-O001-hold-material')];
  const report = op('order-O001-report-defect');
  const confirm = op('order-O001-confirm-replacement');
  const receive = op('order-O001-receive-replacement');
  const release = op('order-O001-release-material');
  assert.throws(() => projectRun([...events, report]), /Auftragsstatus/);
  const original = to(events, state => getOrder(state).receiptDay !== null);
  const order = getOrder(original);
  const lot = original.operations.inventory.lots.find(row => row.orderId === order.id);
  assert.equal(lot.status, 'held');
  assert.ok(lot.units > 0);
  assert.throws(() => projectRun([...events, confirm]), /Prüfstatus/);
  events.push(report);
  const reported = projectRun(events);
  assert.equal(getOrder(reported).procurement.defect.lotId, lot.id);
  assert.equal(reported.actions.operations.some(row => row.id === release.action), false);
  assert.throws(() => projectRun([...events, report]), /Prüfstatus/);
  assert.throws(() => projectRun([...events, release]), /bis zum Ersatz gesperrt/);
  events.push(confirm);
  const waiting = projectRun(events);
  const expectedDay = getOrder(waiting).procurement.defect.expectedDay;
  assert.ok(expectedDay >= waiting.day + 2);
  assert.throws(() => projectRun([...events, receive]), /Prüfstatus/);
  const before = to(events, state => state.day === expectedDay);
  assert.equal(getOrder(before).workMinutes, 0);
  assert.equal(getOrder(before).availableUnits, 0);
  assert.ok(before.actions.operations.some(row => row.id === receive.action));
  events.push(receive);
  const exchanged = projectRun(events);
  assert.equal(getOrder(exchanged).availableUnits, 0);
  assert.equal(getOrder(exchanged).procurement.invoiceId, order.procurement.invoiceId);
  assert.deepEqual(exchanged.operations.inventory, before.operations.inventory);
  assert.deepEqual(exchanged.balances, before.balances);
  assert.deepEqual(exchanged.vat, before.vat);
  assert.deepEqual(exchanged.effects, before.effects);
  assert.equal(exchanged.effects.filter(row => row.orderId === order.id && row.kind === 'supplier-invoice').length, 1);
  const exchangeId = getOrder(exchanged).procurement.defect.exchangeId;
  assert.equal(exchanged.operations.work.find(row => row.id === exchangeId).minutes, 35);
  assert.throws(() => projectRun([...events, receive]), /Prüfstatus/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, exchanged);
  events.push(release);
  const released = projectRun(events);
  assert.equal(getOrder(released).availableUnits, lot.units);
  const manufactured = to(events, hasStatus('manufactured'));
  assert.equal(manufactured.operations.inventory.moves.filter(row => row.id === 'L-O001-consume').length, 1);
  assert.equal(getOrder(manufactured).materialCents, lot.amount);
  assert.deepEqual((await importRun(await exportRun(events))).projection, manufactured);
});

test('Kundenretoure: vereinbarte Nacharbeit und Wiederversand behalten Originalvertrag und Buchungen', async () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy-local')];
  const action = name => op('order-O001-' + name);
  toDelivery(events);
  events.push(action('invoice'));
  const pending = projectRun(events).learning.pending;
  events.push({ domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } });
  events.push(action('agree-return'), action('receive-return'), action('inspect-return'));
  const inspected = projectRun(events);
  const may = name => state => state.actions.operations.some(row => row.id === action(name).action);
  assert.throws(() => projectRun([...events, action('rework-return')]), /Auftragsstatus/);
  events.push(action('agree-rework'));
  const agreed = projectRun(events);
  assert.equal(getOrder(agreed).customerReturn.inspection.id, getOrder(agreed).customerReturn.reworkAgreement.inspectionId);
  assert.throws(() => projectRun([...events, action('return-to-customer')]), /bereits Nacharbeit/);
  assert.throws(() => projectRun([...events, action('resend-return')]), /Auftragsstatus/);
  to(events, may('rework-return'));
  events.push(action('rework-return'));
  assert.throws(() => projectRun([...events, action('rework-return')]), /Auftragsstatus/);
  assert.throws(() => projectRun([...events, action('resend-return')]), /Auftragsstatus/);
  to(events, may('release-rework'));
  events.push(action('release-rework'));
  const before = to(events, may('resend-return'));
  const ready = getOrder(before).customerReturn;
  assert.equal(ready.rework.id, ready.release.reworkId);
  assert.equal(before.operations.inventory.occupied, inspected.operations.inventory.occupied);
  const control = [...events];
  events.push(action('resend-return'));
  const inTransit = projectRun(events);
  const shipment = getOrder(inTransit).customerReturn.reshipment;
  assert.equal(shipment.releaseId, ready.release.id);
  assert.equal(inTransit.operations.inventory.occupied, before.operations.inventory.occupied - 1);
  assert.equal(inTransit.management.metrics.returnedCustomerUnits, 0);
  assert.throws(() => projectRun([...events, action('resend-return')]), /Auftragsstatus/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, inTransit);
  const delivered = to(events, state => Boolean(getOrder(state).customerReturn.handoff));
  const baseline = to(control, state => state.day === delivered.day);
  assert.equal(delivered.day, shipment.arrival);
  assert.ok(isWorkday(delivered.day));
  assert.equal(delivered.management.metrics.returnedCustomerUnits, 1);
  assert.equal(getOrder(delivered).customerReturn.handoff.shipmentId, shipment.id);
  assert.equal(getOrder(delivered).deliveryId, getOrder(inspected).deliveryId);
  assert.equal(getOrder(delivered).contractId, getOrder(inspected).contractId);
  assert.ok(getOrder(inspected).invoice.gross > 0);
  assert.deepEqual(getOrder(delivered).invoice, getOrder(inspected).invoice);
  assert.deepEqual(delivered.operations.work.filter(row => row.id.startsWith('RT-O001-')).map(row => row.minutes), [35, 15, 30]);
  for (const key of ['balances', 'effects', 'vat']) assert.deepEqual(delivered[key], baseline[key]);
  assert.deepEqual((await importRun(await exportRun(events))).projection, delivered);
  const contact = { domain: 'customer-follow-up', action: 'O001' };
  assert.notEqual(getOrder(before).status, 'paid');
  assert.throws(() => projectRun([...control, contact]), /abgeschlossene Nacharbeit/);
  const called = projectRun([...events, contact]);
  assert.equal(called.customerFollowUps[0].relation, 68);
  assert.deepEqual(called.balances, delivered.balances);
});

test('V13-M8 Produktrevision bis Zahlung: zwei Fassungen behalten eigene Zeiten, Mengen und Kosten', async () => {
  const events = [garageStart, ...order(), op('product-revise-plate'),
    ...order().map(event => op(event.action.replace('O001', 'O002')))];
  const statusOfBoth = status => state => ['O001', 'O002'].every(id => getOrder(state, id).status === status);
  const manufactured = to(events, statusOfBoth('manufactured'));
  assert.deepEqual(manufactured.operations.orders.map(o =>
    [o.spec.revision, o.offer.units, o.workMinutes, o.procurement.units, o.materialCents]),
    [[1, 4, 320, 12, 19200], [2, 4, 240, 8, 12800]]);
  for (const id of ['O001', 'O002']) events.push(op('order-' + id + '-inspect'), op('order-' + id + '-ship'));
  to(events, statusOfBoth('delivered'));
  for (const id of ['O001', 'O002']) {
    events.push(op('order-' + id + '-pay-supplier'), op('order-' + id + '-invoice'));
    const pending = projectRun(events).learning.pending;
    if (pending) events.push({ domain: 'learning', action: { type: 'stop-answer', id: pending.id, option: 0 } });
  }
  const paid = to(events, statusOfBoth('paid'));
  assert.equal(paid.balances.receivable, 0);
  assert.equal(paid.balances.payable, 0);
  assert.deepEqual((await importRun(await exportRun(events))).projection, paid);
});

test('V13-I16: Produktrevision und gesperrter Werkauftrag behalten getrennte Fertigungsbelege', async () => {
  const operation = (id, name) => op('order-' + id + '-' + name);
  const numberedOrder = (kind, id) => order(kind).map(event => op(event.action.replace('O001', id)));
  const history = [garageStart, ...order(), op('product-revise-plate'), ...numberedOrder('kauf', 'O002'),
    ...numberedOrder('werk', 'O003')];
  const work = state => getOrder(state, 'O003');
  const held = projectRun(history);
  assert.match(work(held).currentBlocker, /Herstellungsfreigabe/);
  assert.equal(work(held).workMinutes, 0);
  assert.throws(() => projectRun([...history, operation('O003', 'inspect')]), /Auftragsstatus/);
  history.push(operation('O003', 'rights'));
  const withRights = projectRun(history);
  assert.match(work(withRights).currentBlocker, /Arbeitsmittel/);
  assert.equal(work(withRights).rightsId, 'HZ-O003');
  history.push(op('machine-move-sendling'), op('employee-train-E01'));
  to(history, state => state.date === '2027-02-01');
  history.push(op('machine-rent-mill'));
  to(history, state => state.actions.operations.some(row => row.id === 'employee-certify-E01'));
  history.push(op('employee-certify-E01'));
  const manufactured = to(history, state => state.operations.orders.every(row => row.status === 'manufactured'));
  assert.deepEqual(manufactured.operations.orders.map(row =>
    [row.spec.revision, row.spec.device, row.workMinutes]),
  [[1, 'bench', 320], [2, 'bench', 240], [1, 'mill', 315]]);
  const qualification = manufactured.operations.notes.find(row => row.id === 'PE-E01-cnc-PROOF');
  assert.ok(qualification);
  const blocks = manufactured.operations.work.filter(row => row.orderId === 'O003' && row.kind === 'manufacturing');
  assert.ok(blocks.length > 0);
  assert.ok(blocks.every(row => row.employeeId === 'E01' && row.device === 'mill' && row.day > qualification.day));
  for (const id of ['O001', 'O002', 'O003']) history.push(operation(id, 'inspect'), operation(id, 'ship'));
  const delivered = to(history, state => state.operations.orders.every(row => row.status === 'delivered'));
  assert.deepEqual(delivered.operations.orders.map(row => row.inspection.target), [90, 93, 94]);
  assert.throws(() => projectRun([...history, operation('O003', 'invoice')]), /Bestellerabnahme/);
  history.push(operation('O003', 'customer-acceptance'), operation('O003', 'invoice'));
  const invoiced = projectRun(history);
  assert.equal(work(invoiced).workAcceptance.issuer, work(invoiced).customer);
  assert.equal(work(invoiced).rightsId, work(withRights).rightsId);
  assert.equal(invoiced.effects.filter(row => row.kind === 'production-cost').length, 3);
  assert.deepEqual((await importRun(await exportRun(history))).projection, invoiced);
});

test('Separate Gründungsakte lässt Einzelunternehmensverträge, Bank und Steuerbelege unverändert', async () => {
  const events = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy-local')];
  const baseline = projectRun(events);
  assert.ok(getOrder(baseline).contractId);
  assert.equal(baseline.formation, undefined);
  const event = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
  const register = event('record-register', { court: 'Amtsgericht München', number: 'HRB-SPIEL-01' });
  assert.throws(() => projectRun([...events, register]), /noch nicht verfügbar/);
  const draft = event('prepare', { form: 'gmbh', name: 'Testwerkstatt', seat: 'München',
    businessPurpose: 'Metallverarbeitung', capitalEuros: 25000 });
  events.push(draft);
  assert.equal(projectRun(events).formation.stage, 'prepared');
  assert.throws(() => projectRun([...events, draft]), /bereits erfasst/);
  events.push(event('notarize', { reference: 'NOTAR-SPIEL-01' }));
  assert.throws(() => projectRun([...events, event('document-contribution', { reference: 'BANK-SPIEL-01', paidCents: 1249999 })]),
    /reicht für die Anmeldung nicht aus/);
  events.push(event('document-contribution', { reference: 'BANK-SPIEL-01', paidCents: 1250000 }));
  assert.throws(() => projectRun([...events, register]), /noch nicht verfügbar/);
  events.push(event('submit-register', { reference: 'ANMELDUNG-SPIEL-01' }), register);
  const result = projectRun(events);
  assert.equal(result.formation.stage, 'registration-recorded');
  assert.equal(result.formation.firm, 'Testwerkstatt GmbH');
  assert.equal(result.formation.contribution.outstandingCents, 1250000);
  for (const key of ['day', 'operations', 'finance', 'effects', 'balances', 'vat']) assert.deepEqual(result[key], baseline[key]);
  assert.throws(() => projectRun([...events, register]), /bereits erfasst/);
  assert.deepEqual((await importRun(await exportRun(events))).projection, result);
});

test('Gründungseinlage belastet das Privatkonto einmal und eröffnet ausschließlich die Gesellschaftsbank', async () => {
  const foundation = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
  const start = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy-local')];
  const baseline = projectRun(start);
  assert.equal(baseline.privateAccount, undefined);
  assert.equal(baseline.companyAccount, undefined);
  const draft = (form, capitalEuros) => foundation('prepare', { form, capitalEuros, name: 'Testwerkstatt',
    seat: 'München', businessPurpose: 'Metallverarbeitung' });
  const notary = foundation('notarize', { reference: 'NOTAR-SPIEL-01' });
  const payment = paidCents => foundation('fund-contribution', { paidCents });
  const gmbh = [...start, draft('gmbh', 25000)];
  assert.throws(() => projectRun([...gmbh, payment(1250000)]), /noch nicht verfügbar/);
  gmbh.push(notary);
  const unfunded = projectRun(gmbh);
  assert.equal(unfunded.companyAccount, undefined);
  assert.throws(() => projectRun([...gmbh, payment(1249999)]), /reicht für die Anmeldung nicht aus/);
  assert.throws(() => projectRun([...gmbh, payment(1500001)]), /Privatkonto reicht/);
  const transfer = payment(1250000);
  gmbh.push(transfer);
  const funded = projectRun(gmbh);
  assert.equal(funded.privateAccount.balanceCents, 250000);
  assert.equal(funded.companyAccount.bankCents, 1250000);
  assert.equal(funded.companyAccount.paidCapitalCents, 1250000);
  assert.equal(funded.companyAccount.nominalCapitalCents, 2500000);
  assert.equal(funded.companyAccount.outstandingCapitalCents, 1250000);
  assert.equal(funded.privateAccount.balanceCents + funded.companyAccount.bankCents, funded.privateAccount.openingCents);
  const posting = funded.companyAccount.journal[0];
  assert.equal(posting.documentId, funded.formation.transfer.id);
  assert.equal(posting.date, funded.date);
  assert.deepEqual(posting.lines, [{ account: 'bank', debitCents: 1250000, creditCents: 0 },
    { account: 'equity', debitCents: 0, creditCents: 1250000 }]);
  for (const key of ['day', 'operations', 'finance', 'effects', 'balances', 'vat']) assert.deepEqual(funded[key], baseline[key]);
  const restored = await importRun(await exportRun(gmbh));
  assert.deepEqual(restored.projection, funded);
  assert.throws(() => projectRun([...restored.events, transfer]), /bereits erfasst/);
  const ug = [...start, draft('ug', 15000), notary];
  assert.throws(() => projectRun([...ug, payment(1499999)]), /reicht für die Anmeldung nicht aus/);
  const ugFunded = projectRun([...ug, payment(1500000)]);
  assert.equal(ugFunded.privateAccount.balanceCents, 0);
  assert.equal(ugFunded.companyAccount.bankCents, 1500000);
  assert.equal(ugFunded.companyAccount.outstandingCapitalCents, 0);
});

test('Ältere Gründungsakte bleibt ohne simulierte Einzahlung im Gesellschaftskonto leer', async () => {
  const event = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
  const documentary = [liveGarage, event('prepare', { form: 'ug', name: 'Testwerkstatt', seat: 'München',
    businessPurpose: 'Metallverarbeitung', capitalEuros: 1000 }), event('notarize', { reference: 'N-01' }),
    event('document-contribution', { reference: 'E-01', paidCents: 100000 }),
    event('submit-register', { reference: 'A-01' }),
    event('record-register', { court: 'Amtsgericht München', number: 'HRB-SPIEL-01' })];
  const older = (await importRun(await exportRun(documentary))).projection;
  assert.equal(older.privateAccount, undefined);
  assert.equal(older.companyAccount, undefined);
  const amended = projectRun([...documentary, event('fund-contribution', { paidCents: 100000 })]);
  assert.deepEqual(amended.formation.registration, older.formation.registration);
  assert.equal(amended.companyAccount.bankCents, 100000);
  assert.equal(amended.privateAccount.balanceCents, 1400000);
});

test('Gesellschaftseinkauf prüft Register, Vertretung und Deckung und bucht ausschließlich in der Gesellschaft', async () => {
  const event = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
  const register = event('record-register', { court: 'Amtsgericht München', number: 'HRB-SPIEL-01' });
  const request = event('request-private-offer', { actorId: 'E01' });
  const start = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock, op('order-O001-buy-local')];
  const baseline = projectRun(start);
  const draft = capitalEuros => event('prepare', { form: 'ug', name: 'Testwerkstatt', seat: 'München',
    businessPurpose: 'Metallverarbeitung', capitalEuros });
  const docs = [event('notarize', { reference: 'NOTAR-SPIEL-01' })];
  const funding = paidCents => event('fund-contribution', { paidCents });
  const submit = event('submit-register', { reference: 'ANMELDUNG-SPIEL-01' });
  const events = [...start, draft(1000), ...docs, funding(100000), submit];
  assert.throws(() => projectRun([...events, request]), /Registerbeleg/);
  const legacyOnly = [...start, draft(1000), ...docs, event('document-contribution', { reference: 'E-01', paidCents: 100000 }),
    submit, register];
  assert.throws(() => projectRun([...legacyOnly, request]), /gebuchte Einlage/);
  events.push(register);
  assert.throws(() => projectRun([...events, event('request-private-offer', { actorId: 'E02' })]), /Vertretungsbefugnis/);
  events.push(request);
  const offered = projectRun(events);
  assert.equal(offered.companyAccount.bankCents, 100000);
  assert.equal(offered.companyAccount.journal.length, 1);
  const offerId = offered.formation.purchaseOffer.id;
  const buy = (actorId, id = offerId) => event('accept-private-offer', { actorId, offerId: id });
  assert.throws(() => projectRun([...events, buy('E02')]), /Vertretungsbefugnis/);
  assert.throws(() => projectRun([...events, buy('E01', 'UNBEKANNT')]), /nicht verfügbar/);
  assert.throws(() => projectRun([...start, draft(100), ...docs, funding(10000), submit, register, request, buy('E01')]),
    /Gesellschaftsbank reicht/);
  events.push(buy('E01'));
  const paid = projectRun(events);
  assert.equal(paid.formation.purchase.companyId, paid.companyAccount.entityId);
  assert.equal(paid.formation.purchase.offerId, offerId);
  assert.equal(paid.formation.purchase.buyerRepresentativeId, 'E01');
  assert.deepEqual([paid.formation.purchase.acceptedDay, paid.formation.purchase.handoverDay, paid.formation.purchase.paidDay],
    [paid.day, paid.day, paid.day]);
  assert.equal(paid.companyAccount.bankCents, 20000);
  assert.equal(paid.companyAccount.machineAssetsCents, 80000);
  assert.equal(paid.companyAccount.paidCapitalCents, 100000);
  assert.deepEqual(paid.privateAccount, offered.privateAccount);
  const posting = paid.companyAccount.journal.at(-1);
  assert.equal(posting.documentId, paid.formation.purchase.assetId);
  assert.equal(posting.date, paid.date);
  assert.deepEqual(posting.lines, [{ account: 'machineAssets', debitCents: 80000, creditCents: 0 },
    { account: 'bank', debitCents: 0, creditCents: 80000 }]);
  for (const key of ['operations', 'finance', 'effects', 'balances', 'vat']) assert.deepEqual(paid[key], baseline[key]);
  const recovered = await importRun(await exportRun(events));
  assert.deepEqual(recovered.projection, paid);
  assert.throws(() => projectRun([...recovered.events, buy('E01')]), /bereits ausgeführt/);
});

test('V13-I15: Arbeitsanweisung sperrt die Fertigung und Soll-Ist-Entscheidung ändert den Fertigstellungstag', async () => {
  const events = [garageStart, ...order(), ...['O002', 'O003'].flatMap(id =>
    order().map(event => op(event.action.replace('O001', id))))];
  const operation = name => op('order-O002-' + name);
  const reuse = op('order-O003-reuse-instruction');
  assert.throws(() => projectRun([...events, reuse]), /keine freigegebene Vorlage/);
  const reusedHistory = [...events, operation('plan-instruction'), operation('release-instruction'), reuse];
  const reused = projectRun(reusedHistory);
  const followup = getOrder(reused, 'O003').workInstruction;
  assert.equal(followup.sourceInstructionId, 'AA-O002-R1');
  assert.equal(followup.releasedDay, undefined);
  assert.throws(() => projectRun([...reusedHistory, op('order-O003-assign-E01-60')]), /Arbeitsanweisung/);
  assert.deepEqual((await importRun(await exportRun(reusedHistory))).projection, reused);
  events.push(op('order-O003-prioritize'), operation('plan-instruction'));
  assert.throws(() => projectRun([...events, operation('assign-E01-60')]), /Arbeitsanweisung/);
  assert.throws(() => projectRun([...events, operation('review-plan')]), /Auftragsstatus/);
  events.push(clock, clock, clock);
  const blocked = projectRun(events);
  const held = getOrder(blocked, 'O002');
  assert.match(held.currentBlocker, /Arbeitsanweisung/);
  assert.equal(held.workMinutes, 0);
  assert.equal(held.availableUnits, 12);
  assert.equal(held.planDelay, 1);
  assert.equal(held.workInstruction.revision, held.spec.revision);
  events.push(operation('release-instruction'));
  const regular = projectRun([...events, clock]);
  const decision = operation('review-plan');
  const planned = [...events, decision, clock];
  const changed = projectRun(planned);
  assert.equal(getOrder(regular, 'O002').status, 'contract');
  assert.equal(getOrder(regular, 'O002').workMinutes, 262);
  assert.equal(getOrder(changed, 'O002').status, 'manufactured');
  assert.equal(getOrder(changed, 'O002').workMinutes, 320);
  assert.equal(getOrder(regular).status, 'manufactured');
  assert.equal(getOrder(changed).status, 'contract');
  const record = getOrder(changed, 'O002').planReview;
  assert.deepEqual([record.instructionId, record.plannedMinutes, record.actualMinutes, record.blockedDays],
    ['AA-O002-R1', 320, 0, 1]);
  assert.equal(getOrder(changed, 'O002').workInstruction.employeeId, 'E01');
  assert.equal(changed.effects.filter(row => row.kind === 'production-cost' && row.orderId === 'O002').length, 1);
  assert.throws(() => projectRun([...events, decision, decision]), /Auftragsstatus/);
  assert.equal(getOrder(projectRun([...events, clock, clock]), 'O002').manufacturedDay, changed.day + 1);
  assert.deepEqual((await importRun(await exportRun(planned))).projection, changed);
});

test('V13-I15: drei abgeschlossene Betriebswochen grenzen Istminuten und Fertigstellungen ab', async () => {
  const { events } = JSON.parse(readFileSync(new URL('./benchmark-regular-workload.json', import.meta.url), 'utf8'));
  const state = projectRun(events);
  const { weeks } = state.management;
  assert.equal(weeks.length, 3);
  assert.ok(weeks.at(-1).endDay < state.day);
  assert.ok(weeks.some(week => week.manufacturingMinutes > 0));
  assert.ok(weeks.some(week => week.finishedOrders > 0));
  for (const [index, week] of weeks.entries()) {
    if (index) assert.equal(week.startDay, weeks[index - 1].endDay + 1);
    const within = day => day >= week.startDay && day <= week.endDay;
    for (const [field, kind] of [['manufacturingMinutes', 'manufacturing'], ['trainingMinutes', 'training']]) {
      assert.equal(week[field], state.operations.work.filter(row => row.kind === kind && within(row.day))
        .reduce((sum, row) => sum + row.minutes, 0));
    }
    assert.equal(week.finishedOrders, state.operations.orders.filter(order => within(order.manufacturedDay)).length);
  }
  assert.deepEqual((await importRun(await exportRun(events))).projection.management.weeks, weeks);
});

test('V13-I03: Lieferantenmahnstufen sind einmalige Postfachbelege ohne Geldwirkung', async () => {
  const opening = [liveGarage, clock, clock, clock, op('order-O001-offer-value'), clock, clock, clock,
    op('order-O001-buy-local')];
  const due = getOrder(projectRun(opening)).procurement.due;
  const notices = state => state.mail.filter(row => row.supplierNotice && row.orderId === 'O001');
  const events = [...opening];
  to(events, state => state.day === due + 9);
  assert.deepEqual(notices(projectRun(events)), []);
  const reminder = to(events, state => state.day === due + 10);
  assert.deepEqual(notices(reminder).map(row => [row.invoiceId, row.day]), [['LR-O001', due + 10]]);
  events.push({ domain: 'mail', action: notices(reminder)[0].id });
  const escalated = to(events, state => state.day === due + 24);
  assert.deepEqual(notices(escalated).map(row => [row.id, row.read]), [
    ['LIEFERANT-24-LR-O001', false], ['LIEFERANT-10-LR-O001', true],
  ]);
  assert.ok(!escalated.effects.some(row => row.kind.includes('notice') || row.kind === 'supplier-payment'));
  const paidEarly = [...opening, op('order-O001-pay-supplier')];
  assert.deepEqual(notices(to(paidEarly, state => state.day === due + 24)), []);
  assert.deepEqual((await importRun(await exportRun(events))).projection, escalated);
});

test('V13-I11: Zugang der Kundenmahnung bindet den noch offenen Rechnungsbeleg', async () => {
  const annual = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const firstInvoice = annual.findIndex(event => event.action === 'order-O001-invoice');
  assert.ok(firstInvoice > 0);
  const history = annual.slice(0, firstInvoice + 1);
  const due = getOrder(projectRun(history)).invoice.due;
  const notice = op('order-O001-record-customer-dunning');
  to(history, state => state.day === due);
  assert.throws(() => projectRun([...history, notice]), /Auftragsstatus/);
  const before = to(history, state => state.day === due + 1);
  history.push(notice);
  const after = projectRun(history);
  assert.equal(getOrder(after).customerDunning.invoiceId, getOrder(before).invoice.id);
  assert.equal(getOrder(after).customerDunning.accessDay, due + 1);
  assert.deepEqual(after.effects, before.effects);
  assert.throws(() => projectRun([...history, notice]), /Auftragsstatus/);
  assert.deepEqual((await importRun(await exportRun(history))).projection, after);
});
