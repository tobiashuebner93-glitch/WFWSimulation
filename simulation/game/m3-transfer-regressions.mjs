import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, garageStart, exportRun, importRun } from './run.mjs';
import { transferEvidence } from './m3-transfer.mjs';

const clock = { domain: 'clock', action: 'next-day' };
const op = action => ({ domain: 'operations', action });
const formation = (type, fields) => ({ domain: 'formation-record', action: { type, ...fields } });
const history = [
  garageStart, formation('prepare', { form: 'ug', capitalEuros: 12500, name: 'Testwerkstatt',
    seat: 'München', businessPurpose: 'Metallverarbeitung' }),
  formation('notarize', { reference: 'NOTAR-SPIEL-01' }), formation('fund-contribution', { paidCents: 1250000 }),
  formation('submit-register', { reference: 'ANMELDUNG' }), clock, clock, clock, op('order-O001-offer-value'),
  clock, clock, clock, formation('record-register', { court: 'Amtsgericht München', number: 'HRB-SPIEL-01' }),
];
const opening = projectRun(history);
const transfer = formation('transfer', { evidence: transferEvidence(opening.formation) });

test('T-0200: Wechsel auf die UG mit getrennten Belegen und fortgeführtem Vertrag', async () => {
  const events = [...history, transfer];
  const state = projectRun(events);
  const { seller, id } = state.businessTransfer;
  assert.equal(state.balances.bank, 1199000);
  assert.equal(state.companyAccount.bankCents, 1199000);
  assert.equal(state.privateAccount.balanceCents, 250000);
  assert.equal(state.balances.equity, -1250000);
  assert.equal(state.balances.workplaceExpense, 51000);
  assert.equal(state.balances.inputVat, 0);
  assert.equal(seller.balances.bank, 1051000);
  assert.equal(seller.balances.businessSaleProceeds, -51000);
  assert.equal(seller.closing.reconciliation, 'PASS');
  assert.equal(seller.closing.businessSaleProceedsCents, 51000);
  assert.equal(seller.journal.length, 2);
  assert.equal(state.companyAccount.journal.length, 2);
  assert.equal(seller.journal[1].documentId, id);
  assert.equal(state.companyAccount.journal[1].documentId, id);
  assert.deepEqual(state.operations.inventory.workplaceTools.map(row => row.netCents), [42000, 9000]);
  assert.equal(state.operations.orders[0].entityId, state.formation.id);
  assert.equal(state.operations.orders[1].entityId, 'E01');
  assert.deepEqual(state.operations.orders[0].offer, opening.operations.orders[0].offer);
  assert.deepEqual((await importRun(await exportRun(events))).projection, state);
  assert.throws(() => projectRun([...events, transfer]), RangeError);
  assert.throws(() => projectRun([...events, op('order-O002-offer-value')]), /O002/);
  const next = [...events, op('order-O001-buy-local'), clock];
  const after = projectRun(next);
  assert.equal(after.operations.orders[0].status, 'manufactured');
  assert.equal(after.operations.orders[0].entityId, state.formation.id);
  assert.equal(after.balances.payable, -27418);
  assert.deepEqual(after.businessTransfer.seller, seller);
  assert.deepEqual((await importRun(await exportRun(next))).projection, after);
  next.push(op('order-O001-inspect'), op('order-O001-ship'));
  for (let step = 0; step < 35; step++) {
    const current = projectRun(next);
    if (current.closes.length) break;
    if (current.operations.orders[0].status === 'delivered') {
      next.push(op('order-O001-pay-supplier'), op('order-O001-invoice'));
    } else if (current.learning.pending) {
      next.push({ domain: 'learning', action: { type: 'stop-answer', id: current.learning.pending.id, option: 0 } });
    } else next.push(clock);
  }
  const closed = projectRun(next);
  assert.equal(closed.operations.orders[0].status, 'paid');
  assert.equal(closed.operations.orders[0].invoice.gross, 85680);
  assert.equal(closed.closes[0].reconciliation, 'PASS');
  assert.equal(closed.closes[0].workplaceExpenseCents, 51000);
  assert.equal(closed.balances.bank, 1193462);
  assert.deepEqual(closed.businessTransfer.seller, seller);
  assert.equal(closed.companyAccount.journal.filter(row => row.kind === 'business-transfer-purchase').length, 1);
  assert.deepEqual((await importRun(await exportRun(next))).projection, closed);
});

test('T-0200: Ablehnungen lassen den jeweiligen Ausgangsstand unverändert', async () => {
  const cases = [
    [history.slice(0, -1), transfer],
    [[...history, clock], transfer],
    [[...history, op('order-O001-buy-local')], transfer],
    [[...history, { domain: 'stock', action: { kind: 'order', material: 'steel', units: 9, supplierId: 'local' } }], transfer],
    [history, formation('transfer', {})],
    [history, formation('transfer', { evidence: { ...transfer.action.evidence,
      purchase: { ...transfer.action.evidence.purchase, priceCents: 51001 } } })],
    [history, formation('transfer', { evidence: { ...transfer.action.evidence,
      representation: { ...transfer.action.evidence.representation, exemption: 'unbekannt' } } })],
    ...Object.keys(transfer.action.evidence).map(key => {
      const evidence = structuredClone(transfer.action.evidence);
      delete evidence[key];
      return [history, formation('transfer', { evidence })];
    }),
  ];
  for (const [events, invalid] of cases) {
    const before = projectRun(events);
    const input = structuredClone(events);
    assert.throws(() => projectRun([...events, invalid]), RangeError);
    assert.deepEqual(events, input);
    assert.deepEqual(projectRun(events), before);
    assert.deepEqual((await importRun(await exportRun(events))).projection, before);
  }
});
