import assert from 'node:assert/strict';
import { createV4InvoiceSource, advanceV4InvoiceSource, issueV4InvoiceSource,
  V4_INVOICE_SOURCE_ONLINE_VERSION } from './v4-run-invoice-source.js';
import { createV4T0136FinanceLedger, applyV4InvoiceSourceEvents,
  buildV4T0136FinancePeriodRollforward } from './v4-t0136-finance-ledger.js';
import { projectV4MonthlyCustomerPostings, reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';

const runId = 'V4|o1-default|2027';
const startDate = '2027-01-01';
const openingBalances = {
  bankCents: 1000000, receivableCents: 0, revenueCents: 0,
  receivableLossCents: 0, simTaxCents: 0,
};
const expectedClosing = { bankCents: 1009877, receivableCents: 0, revenueCents: 8400,
  receivableLossCents: 119, simTaxCents: 1577 };

function runDefaultYear() {
  let source = createV4InvoiceSource({ runId, startDate, version: V4_INVOICE_SOURCE_ONLINE_VERSION,
    customerProfilesById: { buyer: 'frequently_late' } });
  const invoiceIds = [];
  for (const day = new Date(startDate); day.toISOString().slice(0, 10) <= '2027-12-31';
    day.setUTCDate(day.getUTCDate() + 1)) {
    if ([0, 6].includes(day.getUTCDay())) continue;
    const date = day.toISOString().slice(0, 10);
    source = advanceV4InvoiceSource(source, date);
    if (date !== '2027-01-15') continue;
    for (let rank = 1; rank <= 84; rank++) {
      const invoiceId = `INV-${rank}`;
      invoiceIds.push(invoiceId);
      source = issueV4InvoiceSource(source, {
        invoiceId, orderId: `ORD-${rank}`, sourceRef: `fixture:shipment:${rank}`, customerId: 'buyer',
        invoiceDate: date, netCents: 100, originalRoundedSimTaxCents: 19,
        grossCents: 119, roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
      }, { drawUint32: () => 5 });
    }
  }
  const ledger = applyV4InvoiceSourceEvents(createV4T0136FinanceLedger({
    runId, openingBalances, openingFingerprint: 'fixture:o1-default-opening',
  }), source);
  const rollforward = buildV4T0136FinancePeriodRollforward(ledger, { openingPeriod: '2027-01', invoiceSource: source });
  assert.equal(rollforward.periods.length, 12);
  assert.deepEqual(rollforward.closingBalances, expectedClosing);

  let opening = { Bank: 1000000, Eigenkapital: -1000000 };
  const closes = rollforward.periods.map(row => {
    const { bankCents, receivableCents, simTaxCents } = row.closingBalances;
    const closed = reconcileV4MonthlyJournal({
      runId, period: row.period, opening,
      postings: projectV4MonthlyCustomerPostings({ ledger, period: row.period, invoiceIds }),
      expectedClosing: { bankCents, receivableCents, simTaxCents, payableCents: 0 },
    });
    opening = closed.closing;
    assert.equal(closed.status, 'PASS');
    assert.equal(closed.debitCents, closed.creditCents);
    assert.equal(closed.assetsCents, closed.capitalAndLiabilitiesCents);
    return closed;
  });
  const [january, february, ...rest] = closes;
  assert.equal(january.closing.Forderungen, 9996);
  assert.equal(january.resultCents, 8400);
  assert.equal(february.bankChangeCents, 9877);
  assert.equal(february.resultCents, -100);
  assert.equal(february.movements.SimTAX, 19);
  assert.equal(february.closing.Forderungen, 0);
  assert.equal(rollforward.periods[1].simTaxDefaultCorrectionCents, -19);
  assert.ok(rest.every(month => month.evidence.length === 0));
  const loss = ledger.journalEvents.filter(row => row.invoiceId === 'INV-84');
  assert.deepEqual(loss.map(row => row.type), ['customer_invoice', 'receivable_final_default', 'simtax_default_correction']);
  assert.ok(loss.every(row => row.bankEffectCents === 0));
  return { rollforward, closes };
}

assert.deepEqual(runDefaultYear(), runDefaultYear());
console.log('O1: 12 Monate mit D-0225-Forderungsausfall, SimTAX-Korrektur und exakter Wiederholung PASS');
