import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger, ownerDrawEffect, OWNER_DRAW_TARGET_CENTS, vatReturns } from './ledger.mjs';

const januaryLast = 30;
const februaryLast = 58;
const fullDraw = { id: 'PRIVATENTNAHME:2027-01', kind: 'owner-draw', day: januaryLast,
  orderId: null, amount: OWNER_DRAW_TARGET_CENTS };

function reject(ledger, event, pattern) {
  const snapshot = structuredClone(ledger);
  assert.throws(() => applyFinancialEffects(ledger, [event]), pattern);
  assert.deepEqual(ledger, snapshot);
}

test('V13-I02: Privatentnahme mindert Bank und Eigenkapital am Monatsletzten', () => {
  const opening = createLedger({ regularVat: true });
  assert.equal(OWNER_DRAW_TARGET_CENTS, 169500);
  assert.deepEqual(ownerDrawEffect(opening, januaryLast), fullDraw);
  const booked = applyFinancialEffects(opening, [fullDraw]);
  assert.deepEqual(booked.journal.at(-1).lines, [
    { account: 'ownerDrawings', debitCents: 169500, creditCents: 0 },
    { account: 'bank', debitCents: 0, creditCents: 169500 },
  ]);
  assert.equal(booked.balances.bank, 830500);
  assert.equal(-booked.balances.equity - booked.balances.ownerDrawings, 830500);
  assert.equal(ownerDrawEffect(booked, januaryLast), null);
  const january = closeLedgerMonth(booked, '2027-01');
  const control = closeLedgerMonth(opening, '2027-01');
  for (const field of ['revenueCents', 'cogsCents', 'premisesRentCents', 'inventoryCents',
    'creditPrincipalCents', 'receivableCents', 'payableCents', 'overheadPayableCents']) {
    assert.equal(january.months[0][field], control.months[0][field], field);
  }
  assert.deepEqual(vatReturns(january), vatReturns(control));
  assert.equal(january.months[0].ownerDrawingsCents, 169500);
  assert.equal(january.months[0].balanceSheetCents, control.months[0].balanceSheetCents - 169500);
  assert.equal(january.months[0].bankMovementCents, -169500);
  assert.equal(january.months[0].reconciliation, 'PASS');
});

test('V13-I02: Unterdeckung mindert die Entnahme ohne Dispozins, Kreditor oder Privatgutschrift', () => {
  const opening = createLedger({ regularVat: true, openingBankCents: 50000 });
  const partial = { ...fullDraw, amount: 50000 };
  assert.deepEqual(ownerDrawEffect(opening, januaryLast), partial);
  const january = closeLedgerMonth(applyFinancialEffects(opening, [partial]), '2027-01');
  assert.equal(january.balances.bank, 0);
  assert.equal(january.balances.ownerDrawings, 50000);
  assert.equal(january.balances.creditPrincipal, 0);
  assert.equal(january.balances.creditInterestExpense, 0);
  assert.deepEqual(january.overhead, {});
  assert.equal(january.privateAccount, undefined);
  assert.equal(ownerDrawEffect(january, februaryLast), null);
  assert.equal(closeLedgerMonth(january, '2027-02').months[1].ownerDrawingsCents, 0);
  const withDrawnCredit = { ...opening, balances: { ...opening.balances, creditPrincipal: -50000 } };
  assert.equal(ownerDrawEffect(withDrawnCredit, januaryLast), null);
});

test('V13-I02: Kein Entnahmebeleg für Kapitalgesellschaft, Fremdtag oder manipulierbaren Buchungsbetrag', () => {
  const opening = createLedger({ regularVat: true });
  const company = createLedger({ regularVat: true, entityId: 'GESELLSCHAFT-01' });
  assert.equal(ownerDrawEffect(company, januaryLast), null);
  assert.equal(ownerDrawEffect(opening, januaryLast - 1).amount, OWNER_DRAW_TARGET_CENTS);
  reject(company, fullDraw, /Einzelunternehmens/);
  reject(createLedger(), fullDraw, /Einzelunternehmens/);
  reject(closeLedgerMonth(opening, '2027-01'), fullDraw, /bereits abgeschlossen/);
  reject(opening, { ...fullDraw, amount: 169501 }, /gedeckte Guthaben/);
  reject(opening, { ...fullDraw, amount: 1 }, /gedeckte Guthaben/);
  const booked = applyFinancialEffects(opening, [fullDraw]);
  reject(booked, fullDraw, /bereits gebucht/);
  const tampered = structuredClone(booked);
  tampered.journal.at(-1).lines[0].account = 'marketingExpense';
  assert.throws(() => closeLedgerMonth(tampered, '2027-01'), /Eigenkapital/);
});
