import { createV4MacroRun, openV4MacroDay, closeV4MacroDay, createV4MacroSaveInput } from './v4-run-kernel.js';
import { createV4InvoiceSource, advanceV4InvoiceSource, issueV4InvoiceSource, V4_INVOICE_SOURCE_ONLINE_VERSION } from './v4-run-invoice-source.js';
import { createV4T0136FinanceLedger, applyV4InvoiceSourceEvents } from './v4-t0136-finance-ledger.js';
import { createV4T0136OpeningEvidence, createV4T0136RunSave2Envelope, restoreV4T0136RunSave2 } from './v4-run-save-2.js';
import { canonicalizeV4Json, fingerprintV4Json } from './v4-run-save.js';
import { projectOrderRun, restoreOrderRun } from './v4-accounting-order-run.js';

const scenarioId = 'accounting-order-check';
const startDate = '2027-01-01';
const balances = { bankCents: 1000000, receivableCents: 0, revenueCents: 0, receivableLossCents: 0, simTaxCents: 0 };

// Verification bridge. SAVE-2 and the staged order stay separate artifacts.
export async function buildAccountingOrderSave2Check(order, { live = false } = {}) {
  const verifiedOrder = restoreOrderRun(JSON.stringify(order));
  const defaultCase = verifiedOrder.scenario === 'default';
  const view = projectOrderRun(verifiedOrder);
  const invoice = view.entries.find(row => row.id === 'AR-01');
  const shipment = view.entries.find(row => row.id === 'LS-01');
  const lastDate = verifiedOrder.actions.flatMap(action => action.evidence).at(-1)?.date;
  // Bind all staged evidence, including non-customer entries, to the verification run.
  const identity = live ? { ...verifiedOrder, actions: [] } : verifiedOrder;
  const seed = (await fingerprintV4Json(identity)).slice('sha256:'.length);
  let macro = createV4MacroRun({ scenarioId: live ? 'accounting-order-live' : scenarioId, seed });
  const { runId } = macro.identity;
  let source = createV4InvoiceSource({ runId, startDate, version: V4_INVOICE_SOURCE_ONLINE_VERSION,
    customerProfilesById: { context: 'on_time', C: defaultCase ? 'frequently_late' : 'on_time' } });
  while (lastDate && macro.runState.currentDate <= lastDate) {
    const date = macro.runState.currentDate;
    const opened = await openV4MacroDay(macro);
    source = advanceV4InvoiceSource(source, date);
    if (defaultCase && date === startDate) {
      // The 83 prior ranks supply D-0238 context. Their ledger effects are
      // retained in SAVE-2 and excluded from the single-order reconciliation.
      for (let rank = 1; rank <= 83; rank += 1) {
        source = issueV4InvoiceSource(source, {
          invoiceId: `CONTEXT-${rank}`, orderId: `CONTEXT-${rank}`, sourceRef: `fixture:rank-context:${rank}`,
          customerId: 'context', invoiceDate: date, netCents: 1, originalRoundedSimTaxCents: 0,
          grossCents: 1, roundingRuleId: 'SIMTAX-19-PER-LINE-CENT',
        });
      }
    }
    if (invoice?.date === date) {
      if (!shipment || shipment.date > date) throw new Error('Rechnungsbeleg benötigt einen abgeschlossenen Versand.');
      const cents = Object.fromEntries(invoice.lines);
      source = issueV4InvoiceSource(source, { invoiceId: invoice.id, orderId: 'A-01', sourceRef: shipment.id,
        customerId: 'C', invoiceDate: date, netCents: -cents.Umsatz,
        originalRoundedSimTaxCents: -cents.SimTAX, grossCents: cents.Forderungen, roundingRuleId: 'SIMTAX-19-PER-LINE-CENT' },
      { drawUint32: () => 0 });
    }
    macro = await closeV4MacroDay(opened);
  }
  const financeOpening = await createV4T0136OpeningEvidence({
    runId, effectiveDate: startDate, balances, sourceRefsByBalance: { bankCents: 'decision-log:D-0233' },
  });
  const financeLedger = applyV4InvoiceSourceEvents(createV4T0136FinanceLedger({
    runId, openingFingerprint: financeOpening.fingerprint, openingBalances: balances,
  }), source);
  const nonCustomerBankCents = view.entries.filter(row => row.id === 'ZA-01' || row.id === 'WK-01')
    .flatMap(row => row.lines).filter(([account]) => account === 'Bank').reduce((sum, [, cents]) => sum + cents, 0);
  const ownEvents = financeLedger.journalEvents.filter(event => event.invoiceId === invoice?.id);
  const sum = key => ownEvents.reduce((total, event) => total + event[key], 0);
  const customerBalances = { bankCents: balances.bankCents + sum('bankEffectCents'),
    receivableCents: sum('receivableEffectCents'), revenueCents: sum('revenueEffectCents'), simTaxCents: sum('simTaxEffectCents') };
  const netLossCents = sum('receivableLossEffectCents') + ownEvents
    .filter(event => event.type === 'simtax_default_correction').reduce((total, event) => total + event.simTaxEffectCents, 0);
  if (customerBalances.bankCents + nonCustomerBankCents !== view.bank
    || customerBalances.receivableCents !== view.balance.Forderungen
    || customerBalances.revenueCents !== -view.balance.Umsatz
    || customerBalances.simTaxCents !== -view.balance.SimTAX
    || netLossCents !== view.balance.Forderungsausfall) throw new Error('Auftrag und Kundennebenbuch stimmen nicht ab.');
  const save2 = await createV4T0136RunSave2Envelope({
    macroRunInput: createV4MacroSaveInput(macro), invoiceSource: source, financeOpening, financeLedger,
  });
  return { macro, save2, reconciliation: { bankCents: view.bank, customerBankCents: customerBalances.bankCents,
    nonCustomerBankCents, receivableCents: customerBalances.receivableCents, shipmentId: shipment?.id ?? null,
    netLossCents } };
}

export async function verifyAccountingOrderSave2Check(order, save2) {
  await restoreV4T0136RunSave2(save2);
  // Reconstruct the matching SAVE-2 from the complete staged order before accepting the pair.
  const expected = await buildAccountingOrderSave2Check(order);
  if (canonicalizeV4Json(save2) !== canonicalizeV4Json(expected.save2)) {
    throw new Error('SAVE-2 gehört nicht zu diesem Werkstattauftrag.');
  }
  return expected.reconciliation;
}
