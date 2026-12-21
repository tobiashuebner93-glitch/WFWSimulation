import { compactMill, compactMillLease, leasePeriods, machineDepreciation, machineInstallmentDue, machineInstallmentQuote } from './machine-asset.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFinancialEffects, closeLedgerMonth, createLedger, ledgerView, receivableStatus } from './ledger.mjs';

const order = 'ORDER-42';
const effect = (id, kind, amount, day, extra = {}) => ({ id, kind, amount, orderId: order, day, ...extra });
const receipt = effect('goods-42', 'purchase-receipt', 10100, 3);
const invoiceIn = effect('ap-42', 'supplier-invoice', 10100, 3, { invoiceId: 'SUP-42' });
const production = effect('job-42', 'production-cost', 10000, 5, { materialAmount: 8000, laborAmount: 2000 });
const invoiceOut = effect('ar-42', 'customer-invoice', 17777, 7, { invoiceId: 'INV-42' });
const paymentIn = effect('out-42', 'supplier-payment', 12019, 17, { invoiceId: 'SUP-42' });
const paymentOut = effect('in-42', 'customer-payment', 21155, 20, { invoiceId: 'INV-42' });
const january = [receipt, invoiceIn, production, invoiceOut, paymentIn, paymentOut];

test('M4: Belegfluss trennt Wareneingang, Rechnung, WIP/Fertigware, COGS, Forderung und beide Zahlungen', () => {
  const opening = createLedger();
  const afterReceipt = applyFinancialEffects(opening, [receipt]);
  assert.equal(afterReceipt.balances.material, 10100);
  assert.equal(afterReceipt.balances.receivedNotInvoiced, -10100);
  assert.equal(afterReceipt.balances.payable, 0);
  const afterProduction = applyFinancialEffects(afterReceipt, [invoiceIn, production]);
  assert.equal(afterProduction.balances.material, 2100);
  assert.equal(afterProduction.balances.wip, 0);
  assert.equal(afterProduction.balances.finished, 10000);
  assert.equal(afterProduction.balances.laborAccrual, -2000);
  assert.equal(afterProduction.balances.bank, opening.balances.bank);
  assert.equal(afterProduction.balances.payable, -12019);
  const manufacturing = afterProduction.journal.at(-1);
  assert.equal(manufacturing.lines.filter(line => line.account === 'wip' && line.debitCents).length, 2);
  assert.equal(manufacturing.lines.find(line => line.account === 'wip' && line.creditCents).creditCents, 10000);
  const afterInvoice = applyFinancialEffects(afterProduction, [invoiceOut]);
  assert.equal(afterInvoice.balances.receivable, 21155);
  assert.equal(afterInvoice.balances.revenue, -17777);
  assert.equal(afterInvoice.balances.cogs, 10000);
  assert.equal(afterInvoice.balances.finished, 0);
  const end = applyFinancialEffects(afterInvoice, [paymentIn, paymentOut]);
  assert.equal(end.balances.receivable, 0);
  assert.equal(end.balances.payable, 0);
  assert.equal(end.balances.bank, 1009136);
  assert.equal(end.balances.inputSimTax, 1919);
  assert.equal(end.balances.outputSimTax, -3378);
  assert.equal(end.journal.find(row => row.id === 'in-42').documentId, 'INV-42');
  assert.deepEqual(end, applyFinancialEffects(createLedger(), january));
  assert.equal(opening.journal.length, 1);
  assert.equal(ledgerView(end).evidence.find(row => row.id === 'ar-42').title.includes(order), true);
});

test('M4: Januar und Februar stimmen Bank, Soll/Haben, offene Rechnungen und simulierten Steuerabfluss ab', () => {
  const all = applyFinancialEffects(createLedger(), january.slice(0, 4));
  const janClosed = closeLedgerMonth(all, '2027-01');
  const jan = janClosed.months[0];
  assert.deepEqual([jan.bankOpeningCents, jan.bankMovementCents, jan.bankClosingCents], [1000000, 0, 1000000]);
  assert.equal(jan.reconciliation, 'PASS');
  assert.equal(jan.totalDebitCents, jan.totalCreditCents);
  assert.equal(jan.inventoryCents, 2100);
  assert.equal(jan.receivableCents, 21155);
  assert.equal(jan.payableCents, 12019);
  assert.equal(jan.revenueCents, 17777);
  assert.equal(jan.cogsCents, 10000);
  assert.equal(jan.simTaxCents, 1459);
  const feb = closeLedgerMonth(applyFinancialEffects(janClosed, [
    { ...paymentIn, day: 34 }, { ...paymentOut, day: 36 },
    { id: 'tax-jan', kind: 'tax-payment', amount: 1459, day: 40 },
  ]), '2027-02').months[1];
  assert.equal(feb.reconciliation, 'PASS');
  assert.equal(feb.totalDebitCents, feb.totalCreditCents);
  assert.deepEqual([feb.bankOpeningCents, feb.bankMovementCents, feb.bankClosingCents], [1000000, 7677, 1007677]);
  assert.equal(feb.simTaxCents, 0);
  assert.equal(feb.revenueCents, 0);
  assert.equal(feb.cogsCents, 0);
  assert.equal(feb.payableCents, 0);
  assert.equal(feb.receivableCents, 0);
  assert.equal(janClosed.months.length, 1);
});

test('M4: Teilzahlung, Belegdublette, fehlende Fertigung, Überziehung und Rückdatierung scheitern atomar', () => {
  const noFunds = createLedger({ openingBankCents: 500 });
  const ready = applyFinancialEffects(noFunds, january.slice(0, 2));
  assert.throws(() => applyFinancialEffects(ready, [paymentIn]), /Bankguthaben reicht/);
  const open = createLedger();
  assert.throws(() => applyFinancialEffects(open, [receipt, { ...invoiceIn, amount: 10101 }]), /passenden offenen Wareneingang/);
  assert.equal(open.journal.length, 1);
  assert.deepEqual(open.orders, {});
  const received = applyFinancialEffects(open, [receipt, invoiceIn]);
  assert.throws(() => applyFinancialEffects(received, [receipt]), /bereits gebucht/);
  assert.throws(() => applyFinancialEffects(received, [invoiceOut]), /belegte Fertigung/);
  assert.throws(() => applyFinancialEffects(received, [{ ...paymentIn, amount: 10000 }]), /offenen Bruttorechnungsbetrag/);
  assert.throws(() => applyFinancialEffects(received, [{ ...receipt, id: 'late', day: 2 }]), /nicht rückdatiert/);
  assert.throws(() => applyFinancialEffects(received, [{ ...paymentIn, invoiceId: 'SUP-99' }]), /offenen Bruttorechnungsbetrag/);
  const closed = closeLedgerMonth(received, '2027-01');
  assert.throws(() => closeLedgerMonth(closed, '2027-01'), /einmalig und lückenlos/);
  assert.throws(() => closeLedgerMonth(closed, '2027-03'), /einmalig und lückenlos/);
  assert.throws(() => applyFinancialEffects(closed, [production]), /Buchungsmonat ist bereits abgeschlossen/);
});

test('M4: Nebenbuch wird mit Journal verbunden und ein manipulierter Beleg erkannt', () => {
  const ledger = applyFinancialEffects(createLedger(), [receipt, invoiceIn, production, invoiceOut]);
  const malformed = structuredClone(ledger);
  malformed.orders[order].customerInvoice.grossCents -= 1;
  assert.throws(() => closeLedgerMonth(malformed, '2027-01'), /Nebenbuch nicht ab/);
  const bankDifference = structuredClone(ledger);
  bankDifference.balances.bank += 1;
  assert.throws(() => closeLedgerMonth(bankDifference, '2027-01'), /Bank oder Nebenbuch nicht ab/);
});

const separateOrder = 'ORDER-43';
const secondReceipt = effect('goods-43', 'purchase-receipt', 5000, 3, { orderId: separateOrder });
const secondSupplier = effect('ap-43', 'supplier-invoice', 5000, 3, { orderId: separateOrder, invoiceId: 'SUP-43' });
const secondProduction = effect('job-43', 'production-cost', 6000, 5,
  { orderId: separateOrder, materialAmount: 5000, laborAmount: 1000 });
const secondCustomer = effect('ar-43', 'customer-invoice', 15000, 7,
  { orderId: separateOrder, invoiceId: 'INV-43' });

function assertRejectedUnchanged(ledger, effects, message) {
  const snapshot = structuredClone(ledger);
  assert.throws(() => applyFinancialEffects(ledger, effects), message);
  assert.deepEqual(ledger, snapshot);
}

test('Materialwert ist auf den eigenen Wareneingang und eine Fertigung je Auftrag begrenzt', () => {
  const prior = applyFinancialEffects(createLedger(), [receipt]);
  assertRejectedUnchanged(prior, [secondProduction], /Materialwert aus eigenem Wareneingang/);
  const twoLots = applyFinancialEffects(prior, [secondReceipt]);
  assertRejectedUnchanged(twoLots, [{ ...secondProduction, materialAmount: 5001, amount: 6001 }],
    /Materialwert aus eigenem Wareneingang/);
  const finished = applyFinancialEffects(twoLots, [secondProduction]);
  assertRejectedUnchanged(finished, [{ ...secondProduction, id: 'job-43-new' }], /bereits gebucht/);
});

test('Vollzahlungen brauchen die ausdrückliche Rechnungskennung des zugehörigen Postens', () => {
  const prior = applyFinancialEffects(createLedger(), january.slice(0, 4));
  for (const payment of [paymentIn, paymentOut]) {
    const { invoiceId, ...missingReference } = payment;
    assertRejectedUnchanged(prior, [missingReference], /benötigt eine ausdrückliche Rechnungskennung/);
    assertRejectedUnchanged(prior, [{ ...payment, invoiceId: 'OTHER-' + invoiceId }], /offenen Bruttorechnungsbetrag/);
  }
  assert.equal(applyFinancialEffects(prior, [paymentIn, paymentOut]).balances.receivable, 0);
});

test('Rechnungskennungen bleiben pro Rechnungsart auch über Monatsgrenzen eindeutig', () => {
  const prior = closeLedgerMonth(applyFinancialEffects(createLedger(), january.slice(0, 4)), '2027-01');
  const febReceipt = applyFinancialEffects(prior, [{ ...secondReceipt, day: 34 }]);
  assertRejectedUnchanged(febReceipt, [{ ...secondSupplier, day: 34, invoiceId: 'SUP-42' }], /Rechnungskennung.*bereits verwendet/);
  const febFinished = applyFinancialEffects(febReceipt, [{ ...secondSupplier, day: 34 }, { ...secondProduction, day: 35 }]);
  assertRejectedUnchanged(febFinished, [{ ...secondCustomer, day: 36, invoiceId: 'INV-42' }], /Rechnungskennung.*bereits verwendet/);
  assert.doesNotThrow(() => applyFinancialEffects(febFinished, [{ ...secondCustomer, day: 36, invoiceId: 'SUP-42' }]));
});

test('V13-I12: Vorsteuer sperrt einen fremden Rechnungsbeleg über die Monatsgrenze', () => {
  const opening = createLedger({ regularVat: true });
  const januaryClosed = closeLedgerMonth(applyFinancialEffects(opening, [receipt, invoiceIn]), '2027-01');
  const febReceipt = applyFinancialEffects(januaryClosed, [{ ...secondReceipt, day: 34 }]);
  assertRejectedUnchanged(febReceipt, [{ ...secondSupplier, day: 34, invoiceId: invoiceIn.invoiceId }],
    /Rechnungskennung.*bereits verwendet/);
  const febInvoiced = applyFinancialEffects(febReceipt, [{ ...secondSupplier, day: 34 }]);
  assert.equal(febInvoiced.balances.inputVat - febReceipt.balances.inputVat, 950);
  assert.equal(febInvoiced.balances.bank, febReceipt.balances.bank);
  assert.deepEqual(febInvoiced.months[0], januaryClosed.months[0]);
});

test('Monatsabschluss erkennt doppelte Dokumentkennungen selbst bei übereinstimmenden Beträgen', () => {
  const ledger = applyFinancialEffects(createLedger(), [receipt, invoiceIn, secondReceipt, secondSupplier,
    production, secondProduction, invoiceOut, secondCustomer]);
  assert.equal(closeLedgerMonth(ledger, '2027-01').months[0].reconciliation, 'PASS');
  const shadow = structuredClone(ledger);
  shadow.orders[separateOrder].customerInvoice.documentId = 'INV-42';
  shadow.journal.find(entry => entry.id === secondCustomer.id).documentId = 'INV-42';
  assert.throws(() => closeLedgerMonth(shadow, '2027-01'), /doppelte Rechnungskennung/);
});

test('Wareneingang bewahrt die operative Bewegungskennung und sperrt falsche oder doppelte Verknüpfungen', () => {
  const opening = createLedger();
  const linked = { ...receipt, movementId: 'L-' + order + '-receipt' };
  const received = applyFinancialEffects(opening, [linked]);
  const evidence = ledgerView(received).evidence.find(row => row.id === receipt.id);
  assert.equal(evidence.kind, 'purchase-receipt');
  assert.equal(evidence.documentId, linked.movementId);
  assert.equal(received.orders[order].receipt.movementId, linked.movementId);
  assertRejectedUnchanged(received, [{ ...secondReceipt, movementId: linked.movementId }], /bereits mit einem Finanzbeleg verknüpft/);
  assertRejectedUnchanged(opening, [{ ...secondReceipt, movementId: linked.movementId }], /nicht zum Wareneingang dieses Auftrags/);
  assert.equal(closeLedgerMonth(received, '2027-01').months[0].reconciliation, 'PASS');
  const shadow = structuredClone(received);
  shadow.journal.at(-1).documentId = 'L-OTHER-receipt';
  assert.throws(() => closeLedgerMonth(shadow, '2027-01'), /Wareneingang und Lagerbewegung stimmen im Finanzjournal nicht ab/);
});

const fullDefault = effect('default-42', 'customer-final-default', 21155, 36, { invoiceId: 'INV-42' });

test('Endgültiger Vollausfall und originale SimTAX-Korrektur werden im gespeicherten Folgemonat gebucht', () => {
  const opening = applyFinancialEffects(createLedger(), [receipt, invoiceIn, production, { ...invoiceOut, paymentDay: 36 }]);
  assert.equal(receivableStatus(opening, order, 7).status, 'open');
  assert.equal(receivableStatus(opening, order, 20).status, 'due');
  assert.equal(receivableStatus(opening, order, 21).status, 'overdue');

  // The invoice's January tax balance was already paid. Its February correction remains a tax asset.
  const settled = applyFinancialEffects(opening, [
    { id: 'tax-jan-before-default', kind: 'tax-payment', amount: 1459, day: 25, orderId: null },
  ]);
  const janClosed = closeLedgerMonth(settled, '2027-01');
  assert.equal(janClosed.months[0].receivableCents, 21155);
  assert.equal(janClosed.months[0].simTaxDefaultCorrectionCents, 0);
  assert.equal(janClosed.months[0].receivableLossCents, 0);

  const defaulted = applyFinancialEffects(janClosed, [fullDefault]);
  assert.equal(defaulted.balances.receivable, 0);
  assert.equal(defaulted.balances.receivableLoss, 17777);
  assert.equal(defaulted.balances.bank, janClosed.balances.bank);
  assert.deepEqual(defaulted.orders[order].customerDefault, {
    id: 'default-42', day: 36, invoiceId: 'ar-42', grossCents: 21155, lossNetCents: 17777, simTaxCorrectionCents: -3378,
  });
  assert.equal(receivableStatus(defaulted, order, 35).status, 'overdue');
  assert.equal(receivableStatus(defaulted, order, 36).status, 'defaulted');
  assert.equal(receivableStatus(defaulted, order, 36).outstandingCents, 0);
  const feb = closeLedgerMonth(defaulted, '2027-02').months[1];
  assert.equal(feb.reconciliation, 'PASS');
  assert.equal(feb.bankMovementCents, 0);
  assert.equal(feb.receivableCents, 0);
  assert.equal(feb.receivableLossCents, 17777);
  assert.equal(feb.simTaxDefaultCorrectionCents, -3378);
  assert.equal(feb.simTaxCents, -3378);
  assert.equal(feb.balanceSheetCents, defaulted.balances.bank + defaulted.balances.material + 3378);
});

test('Vollausfall und Vollzahlung schließen einander aus und werden bei Fehleingaben atomar abgewiesen', () => {
  const prior = applyFinancialEffects(createLedger(), [receipt, invoiceIn, production, { ...invoiceOut, paymentDay: 36 }]);
  assertRejectedUnchanged(prior, [{ ...fullDefault, day: 35 }], /gespeicherten Zahlungstag/);
  assertRejectedUnchanged(prior, [{ ...fullDefault, amount: 21154 }], /passende vollständig offene Kundenrechnung/);
  assertRejectedUnchanged(prior, [{ ...fullDefault, invoiceId: 'INV-99' }], /passende vollständig offene Kundenrechnung/);
  const defaulted = applyFinancialEffects(prior, [fullDefault]);
  assertRejectedUnchanged(defaulted, [{ ...fullDefault, id: 'alternate-default-42' }], /passende vollständig offene Kundenrechnung/);
  assertRejectedUnchanged(defaulted, [{ ...paymentOut, day: 36 }], /offenen Bruttorechnungsbetrag/);
  const paid = applyFinancialEffects(prior, [{ ...paymentOut, day: 36 }]);
  assert.equal(receivableStatus(paid, order, 36).status, 'paid');
  assertRejectedUnchanged(paid, [fullDefault], /passende vollständig offene Kundenrechnung/);
  const badTax = structuredClone(defaulted);
  badTax.orders[order].customerDefault.simTaxCorrectionCents += 1;
  assert.throws(() => closeLedgerMonth(closeLedgerMonth(badTax, '2027-01'), '2027-02'), /ursprünglicher SimTAX-Beleg/);
});

test('Betriebliche Kampagne belastet Bank und Marketingaufwand mit demselben Centbetrag', () => {
  const opening = createLedger({ openingBankCents: 70000 });
  const campaign = { id: 'MARKETING-01', kind: 'marketing-expense', amount: 65000, day: 2, campaignId: 'CAMPAIGN-01' };
  const posted = applyFinancialEffects(opening, [campaign]);
  assert.equal(posted.balances.bank, 5000);
  assert.equal(posted.balances.marketingExpense, 65000);
  assert.equal(posted.journal.at(-1).documentId, 'CAMPAIGN-01');
  assert.equal(posted.journal.at(-1).orderId, null);
  const close = closeLedgerMonth(posted, '2027-01').months[0];
  assert.equal(close.marketingExpenseCents, 65000);
  assert.equal(close.bankMovementCents, -65000);
  assertRejectedUnchanged(posted, [{ ...campaign, id: 'MARKETING-02', amount: 110000 }], /Bankguthaben reicht/);
  assertRejectedUnchanged(opening, [{ ...campaign, orderId: 'ORDER-42' }], /ohne Auftragszuordnung/);
});

test('Betriebskosten unter Deckungsschwelle bleiben offen und sind später genau einmal zahlbar', () => {
  const opening = createLedger({ regularVat: true, openingBankCents: 15000 });
  const rent = { id: 'rent-jan', kind: 'operating-cost', category: 'premises', day: 1, amount: 18000 };
  const costs = applyFinancialEffects(opening, [rent]);
  assert.equal(costs.balances.bank, 15000);
  assert.equal(costs.balances.overheadPayable, -18000);
  const payment = { id: 'rent-payment', kind: 'operating-payment', invoiceId: rent.id, amount: rent.amount, day: 25 };
  assert.throws(() => applyFinancialEffects(costs, [payment]), /Bankguthaben/);

  const taxable = effect('delivery-42', 'taxable-performance', invoiceOut.amount, invoiceOut.day,
    { performanceId: 'delivery-42' });
  const received = applyFinancialEffects(costs, [receipt, invoiceIn, production, taxable, invoiceOut, paymentOut]);
  const paid = applyFinancialEffects(received, [payment]);
  assert.equal(paid.balances.bank, received.balances.bank - rent.amount);
  assert.equal(paid.balances.premisesRent, rent.amount);
  assert.equal(paid.balances.overheadPayable, 0);
  assert.equal(paid.overhead[rent.id].paidDay, 25);
  const tampered = structuredClone(paid);
  tampered.overhead[rent.id].paidDay = 24;
  assert.throws(() => closeLedgerMonth(tampered, '2027-01'), /Betriebskostenzahlung/);
  assert.equal(paid.journal.at(-1).documentId, rent.id);
  assert.equal(closeLedgerMonth(paid, '2027-01').months[0].reconciliation, 'PASS');
  assert.throws(() => applyFinancialEffects(paid, [{ ...payment, id: 'second-payment' }]), /offenen Betriebskostenbeleg/);
});

test('Herstellkosten führen den Beleg der eigenen Entnahme genau einmal im Monatsjournal', () => {
  const movementId = 'L-' + order + '-consume';
  const received = applyFinancialEffects(createLedger(), [receipt]);
  assertRejectedUnchanged(received, [{ ...production, movementId: 'L-ORDER-43-consume' }], /Materialentnahme dieses Auftrags/);
  const completed = applyFinancialEffects(received, [{ ...production, movementId }]);
  assert.equal(completed.journal.at(-1).documentId, movementId);
  assert.equal(closeLedgerMonth(completed, '2027-01').months[0].reconciliation, 'PASS');
  assertRejectedUnchanged(completed, [{ ...production, id: 'repeat-production', movementId }], /bereits mit einem Finanzbeleg/);
  const tampered = structuredClone(completed);
  tampered.orders[order].production.materialCents++;
  assert.throws(() => closeLedgerMonth(tampered, '2027-01'), /Materialentnahme und Herstellkosten/);
});

test('Hauptbuch lehnt Umbuchungen ohne exakt passenden Fertigungsanteil ab', () => {
  const rent = { id: 'rent-1', kind: 'operating-cost', category: 'premises', day: 30, amount: 19000 };
  const january = closeLedgerMonth(applyFinancialEffects(createLedger({ regularVat: true }), [receipt, rent]), '2027-01');
  const adjustment = effect('HK:rent-1:' + order, 'manufacturing-adjustment', 17000, 31, { sourceId: rent.id });
  assertRejectedUnchanged(january, [adjustment], /exakten belegten Anteil/);
  const approved = { ...january, months: [{ ...january.months[0], costReport: { manufacturingPreview: [
    { orderId: order, sourceId: rent.id, kind: 'manufacturing', reviewRequired: false, cents: 1000 },
  ] } }] };
  assertRejectedUnchanged(approved, [adjustment], /exakten belegten Anteil/);
  const booked = applyFinancialEffects(approved, [{ ...adjustment, amount: 1000 }]);
  assert.equal(booked.balances.wip, 1000);
  assert.equal(booked.balances.bank, approved.balances.bank);
});

test('CNC-Abschreibung verteilt den gesamten Nettowert centgenau über 84 Monate', () => {
  const opening = createLedger({ regularVat: true, openingBankCents: 2_000_000 });
  const purchase = { id: compactMill.invoiceId, kind: 'machine-purchase', day: 14, amount: compactMill.netCents, assetId: compactMill.id };
  assert.throws(() => applyFinancialEffects(opening, [{ ...purchase, assetId: 'FALSCH' }]), /Anlagenbeleg/);
  let ledger = applyFinancialEffects(opening, [purchase]);
  const start = Date.UTC(2027, 0, 1);
  const dayCount = date => (date - start) / 86_400_000;
  let accumulated = 0;
  for (let month = 1; month <= 84; month++) {
    const day = dayCount(Date.UTC(2027, month, 0));
    const depreciation = machineDepreciation(purchase, day);
    if (month === 1) {
      assert.throws(() => applyFinancialEffects(ledger, [{ ...depreciation, day: day - 1 }]), /Monatsabschluss/);
      assert.throws(() => applyFinancialEffects(ledger, [{ ...depreciation, amount: depreciation.amount + 1 }]), /Planbetrag/);
    }
    ledger = applyFinancialEffects(ledger, [depreciation]);
    accumulated += depreciation.amount;
    assert.equal(ledger.balances.machineAssets, compactMill.netCents - accumulated);
  }
  assert.equal(ledger.balances.bank, 2_000_000 - compactMill.grossCents);
  assert.equal(accumulated, compactMill.netCents);
  assert.equal(ledger.balances.machineAssets, 0);
  assert.equal(machineDepreciation(purchase, dayCount(Date.UTC(2027, 85, 0))), null);
});

test('CNC-Ratenplan tilgt den exakten Fehlbetrag innerhalb von zwölf Monatsraten', () => {
  const openingBank = compactMill.grossCents - 70000;
  assert.equal(machineInstallmentQuote(openingBank, 100000, 30001, 31), null);
  const quote = machineInstallmentQuote(openingBank, 100000, 30000, 31);
  assert.equal(quote.principalCents, 70000);
  let loan = quote;
  let principalCents = 0;
  let interestCents = 0;
  for (let month = 1; month <= 12; month++) {
    assert.equal(machineInstallmentDue(loan, loan.nextDueDay - 1, 100000), null);
    const paid = machineInstallmentDue(loan, loan.nextDueDay, 100000);
    assert.equal(paid.effect.id, 'RATE-CNC:' + month);
    principalCents += paid.effect.principalCents;
    interestCents += paid.effect.amount - paid.effect.principalCents;
    loan = paid.loan;
  }
  assert.equal(principalCents, quote.principalCents);
  assert.ok(interestCents > 0);
  assert.equal(loan.principalCents, 0);
  assert.equal(machineInstallmentDue(loan, loan.nextDueDay, 100000), null);
});

test('V13-D0258: die Lieferantenvorauszahlung sperrt Unterdeckung und ein vorzeitiges Enddokument', () => {
  const deposit = { id: 'supplier-prepayment:VL-42', kind: 'supplier-prepayment', day: 1,
    orderId: order, invoiceId: 'VL-42', amount: 12019, netCents: 10100 };
  const lowerBank = createLedger({ regularVat: true, openingBankCents: deposit.amount - 1 });
  assertRejectedUnchanged(lowerBank, [deposit], /Bankguthaben/);
  const money = applyFinancialEffects(createLedger({ regularVat: true, openingBankCents: deposit.amount }), [deposit]);
  assert.equal(money.balances.bank, 0);
  assert.equal(money.balances.inputVat, 1919);
  assert.equal(money.balances.supplierAdvance, 10100);
  assertRejectedUnchanged(money, [invoiceIn], /Wareneingang/);
  const received = applyFinancialEffects(money, [receipt]);
  assertRejectedUnchanged(received, [{ ...invoiceIn, advanceId: 'VL-FREMD' }], /unveränderte Vorauszahlungsrechnung/);
  const settled = applyFinancialEffects(received, [{ ...invoiceIn, advanceId: deposit.invoiceId }]);
  assert.equal(settled.balances.supplierAdvance, 0);
  assert.equal(settled.balances.payable, 0);
  assert.equal(settled.balances.inputVat, 1919);
  assertRejectedUnchanged(settled, [paymentIn], /offenen Bruttorechnungsbetrag/);
});


test('V13-D0263: CNC option loan draw and purchase balance atomically', () => {
  const opening = createLedger({ regularVat: true, openingBankCents: 1_700_000 });
  const start = { id: 'CNC-LEASING-INSTALLATION', kind: 'operating-cost',
    category: 'lease-installation', day: 31, amount: 40_000 };
  const periods = leasePeriods(start.day);
  const last = periods.at(-1);
  const day = Math.max(last.day + 1, last.dueDay);
  const option = compactMillLease.optionAsset;
  const purchase = { id: option.invoiceId, kind: 'machine-purchase', assetId: option.id,
    amount: option.netCents, day };
  const fakeRate = { id: 'CNC-LEASING:2027-02', kind: 'operating-cost', category: 'lease-rate',
    day: periods[0].day - 1, amount: 17422 };
  assertRejectedUnchanged(opening, [fakeRate], /Monatsendbeleg/);
  assertRejectedUnchanged(opening, [{ ...start, day: 32 }], /Monatsersten/);
  const active = applyFinancialEffects(opening, [start]);
  assertRejectedUnchanged(active, [fakeRate], /Monatsendbeleg/);
  assertRejectedUnchanged(active, [purchase], /Grundmietzeit/);
  const paid = applyFinancialEffects(active, periods.flatMap(period => {
    const id = 'CNC-LEASING:' + period.period;
    return [
      { id, kind: 'operating-cost', category: 'lease-rate', day: period.day, amount: 17422 },
      { id: 'ZAHLUNG:' + id, kind: 'operating-payment', invoiceId: id, day: period.dueDay, amount: 20732 },
    ];
  }));
  assertRejectedUnchanged(paid, [{ ...purchase, day: day + 1 }], /Grundmietzeit/);
  assert.equal(paid.balances.bank, 906048);
  assert.equal(paid.balances.machineAssets, 0);
  assert.equal(paid.balances.machineDebt, 0);
  const draw = { id: 'AUSZAHLUNG-CNC-OPTION', kind: 'machine-option-credit-draw',
    invoiceId: option.invoiceId, assetId: option.id, day, amount: 45952 };
  assertRejectedUnchanged(paid, [draw], /nachfolgenden Optionskauf/);
  assertRejectedUnchanged(paid, [{ ...draw, amount: 45953 }, purchase], /exakten Fehlbetrag/);
  const bought = applyFinancialEffects(paid, [draw, purchase]);
  assert.equal(bought.balances.bank, 0);
  assert.equal(bought.balances.machineAssets, 800000);
  assert.equal(bought.balances.machineDebt, -45952);
  assert.equal(bought.balances.inputVat - paid.balances.inputVat, 152000);
  assert.deepEqual(bought.journal.slice(-2).map(entry => entry.id), [draw.id, purchase.id]);
  const depreciation = machineDepreciation(bought.journal.at(-1), day + 27);
  assert.equal(depreciation.amount, 16667);
  assert.equal(applyFinancialEffects(bought, [depreciation]).balances.machineAssets, 783333);
});
