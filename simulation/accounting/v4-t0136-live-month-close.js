import { projectV4OrderEvidence } from './v4-t0136-order-evidence.js';
import { restoreV4LiveOrders } from './v4-t0136-live-orders.js';
import { replayV4T0136FinanceLedger } from './v4-t0136-finance-ledger.js';
import { projectV4MonthlyCustomerPostings, reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';
import { projectV4MonthlySupplierPostings } from './v4-t0136-monthly-supplier-postings.js';
import { canonicalizeV4Json } from './v4-run-save.js';

const effectFields = {
  bankCents: 'bankEffectCents', receivableCents: 'receivableEffectCents',
  revenueCents: 'revenueEffectCents', simTaxCents: 'simTaxEffectCents',
  receivableLossCents: 'receivableLossEffectCents',
};

function addCents(left, right) {
  const total = left + right;
  if (!Number.isSafeInteger(total)) throw new RangeError('Centbereich des Monatsabgleichs überschritten.');
  return total;
}

function periodEnd(period) {
  const date = new Date(`${period}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  while ([0, 6].includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// A read-only close of the connected subledgers. Missing source systems stay open.
export function projectV4LiveMonthClose({ orders, invoiceSource, financeLedger, financeOpening, period, supplierEvidenceEvents,
  pendingConsumptionDates = [], workshopJournal, productionPostings = [], pendingProduction = false }) {
  if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) {
    throw new Error('Monatsabgleich benötigt eine gültige Periode.');
  }
  const replay = restoreV4LiveOrders(orders, invoiceSource);
  const { runId, startDate, lastProcessedThroughDate } = invoiceSource;
  const opening = financeOpening?.balances;
  if (!opening || financeOpening.runId !== runId || financeLedger?.runId !== runId
    || financeOpening.effectiveDate !== '2027-01-01' || startDate !== financeOpening.effectiveDate
    || opening.bankCents !== 1000000 || financeOpening.sourceRefsByBalance?.bankCents !== 'decision-log:D-0233'
    || Object.keys(effectFields).some(key => key !== 'bankCents' && opening[key] !== 0)
    || financeOpening.fingerprint !== financeLedger.openingFingerprint
    || canonicalizeV4Json(opening) !== canonicalizeV4Json(financeLedger.openingBalances)
    || canonicalizeV4Json(invoiceSource.events) !== canonicalizeV4Json(financeLedger.sourceEvents)) {
    throw new Error('Rechnungsquelle, Nebenbuch und Eröffnung müssen zu demselben Lauf gehören.');
  }
  if (period < startDate.slice(0, 7) || periodEnd(period) > lastProcessedThroughDate) {
    throw new Error('Die gewählte Monatsperiode ist noch nicht abgeschlossen oder liegt vor dem Laufstart.');
  }
  if (supplierEvidenceEvents !== undefined && (!Array.isArray(supplierEvidenceEvents)
    || supplierEvidenceEvents.some(event => event?.runId !== runId
      || !['receipt_accepted', 'supplier_invoice', 'supplier_payment', 'material_issue'].includes(event.type)
      || event.date < startDate || event.date > lastProcessedThroughDate))) {
    throw new Error('Der Monatsabgleich erwartet Beschaffungsbelege desselben Laufs.');
  }
  const supplier = projectV4MonthlySupplierPostings({ runId, period, events: supplierEvidenceEvents });
  const previousPeriod = new Date(Date.parse(`${period}-01T00:00:00Z`) - 1).toISOString().slice(0, 7);
  const priorSupplier = projectV4MonthlySupplierPostings({ runId, period: previousPeriod, events: supplierEvidenceEvents });

  const { sales, shipments, lots } = projectV4OrderEvidence({ invoiceSource, finishedEvents: replay.finishedEvents });
  const { journalEvents } = replayV4T0136FinanceLedger(financeLedger);
  const before = { ...opening };
  const expected = { ...opening };
  let openingNetLossCents = 0;
  for (const event of journalEvents) {
    if (event.period > period) continue;
    for (const [key, effect] of Object.entries(effectFields)) {
      expected[key] = addCents(expected[key], event[effect]);
      if (event.period < period) before[key] = addCents(before[key], event[effect]);
    }
    if (event.period < period) {
      openingNetLossCents = addCents(openingNetLossCents, event.receivableLossEffectCents);
      if (event.type === 'simtax_default_correction') {
        openingNetLossCents = addCents(openingNetLossCents, event.simTaxEffectCents);
      }
    }
  }
  const customerPostings = projectV4MonthlyCustomerPostings({ ledger: financeLedger, period,
    invoiceIds: sales.map(sale => sale.invoiceId) });
  const rawMaterialOpening = priorSupplier.stock?.reduce((sum, item) => addCents(sum, item.valueCents), 0) ?? 0;
  const wipOpening = priorSupplier.materialIssueCents;
  const workshopPostings = (workshopJournal?.postings ?? []).filter(posting => posting.date.slice(0, 7) === period);
  const priorWorkshopLines = (workshopJournal?.postings ?? []).filter(posting => posting.date.slice(0, 7) < period)
    .flatMap(posting => posting.lines);
  const accountChange = (lines, account) => lines.filter(line => line.account === account)
    .reduce((total, line) => addCents(total, line.debitCents - line.creditCents), 0);
  const workshopBankOpening = accountChange(priorWorkshopLines, 'Bank');
  const workshopBankClosing = addCents(workshopBankOpening,
    accountChange(workshopPostings.flatMap(posting => posting.lines), 'Bank'));
  const monthProduction = productionPostings.filter(posting => posting.date.slice(0, 7) === period);
  const monthPostings = [...customerPostings, ...supplier.postings, ...workshopPostings, ...monthProduction];
  const priorProductionLines = productionPostings.filter(posting => posting.date.slice(0, 7) < period)
    .flatMap(posting => posting.lines);
  const reconciled = reconcileV4MonthlyJournal({
    runId, period, postings: monthPostings,
    opening: { Bank: addCents(addCents(before.bankCents, priorSupplier.bankEffectCents ?? 0), workshopBankOpening),
      Eigenkapital: -opening.bankCents, Forderungen: before.receivableCents,
      Umsatz: -before.revenueCents, SimTAX: -before.simTaxCents, Forderungsausfall: openingNetLossCents,
      Rohmaterial: rawMaterialOpening,
      'Unfertige Erzeugnisse': addCents(wipOpening, accountChange(priorProductionLines, 'Unfertige Erzeugnisse')),
      Fertigware: accountChange(priorProductionLines, 'Fertigware'),
      'Herstellkosten des Umsatzes': accountChange(priorProductionLines, 'Herstellkosten des Umsatzes'),
      'Übrige Gemeinkosten': addCents(accountChange(priorWorkshopLines, 'Übrige Gemeinkosten'),
        accountChange(priorProductionLines, 'Übrige Gemeinkosten')),
      Werkstattverbindlichkeiten: accountChange(priorWorkshopLines, 'Werkstattverbindlichkeiten'),
      Verbindlichkeiten: -addCents(addCents(rawMaterialOpening, wipOpening), priorSupplier.bankEffectCents ?? 0) || 0 },
    expectedClosing: { bankCents: addCents(addCents(expected.bankCents, supplier.bankEffectCents ?? 0), workshopBankClosing),
      receivableCents: expected.receivableCents, simTaxCents: expected.simTaxCents,
      ...(supplier.status === 'PASS' ? { payableCents: supplier.payableCents } : {}) },
  });
  const customerStatus = ['bankCents', 'receivableCents', 'simTaxCents']
    .every(key => reconciled.checks[key].status === 'PASS') ? 'PASS' : 'NONPASS';
  const supplierStatus = reconciled.checks.payableCents.status;
  const workshopPayableCents = -reconciled.closing.Werkstattverbindlichkeiten || 0;
  const postedProduction = new Set(productionPostings.filter(posting => posting.date.slice(0, 7) <= period)
    .map(posting => posting.sourceEventId));
  const unvaluedShipmentIds = shipments.filter(shipment => shipment.date.slice(0, 7) <= period && shipment.costCents === null
    && !postedProduction.has(`warenausgang:${shipment.id}`))
    .map(shipment => shipment.id);
  const unvaluedLotIds = lots.filter(lot => lot.date.slice(0, 7) <= period && lot.costCents === null
    && !postedProduction.has(`fertigstellung:${lot.id}`)).map(lot => lot.id);
  const pendingReasons = ['Gesamtabschluss offen. Personalabrechnung, gesetzliche Steuerzahlungen sowie Kredit und Dispo sind in diesem Abschluss ausstehend.'];
  if (supplierEvidenceEvents === undefined) pendingReasons.push('Lieferantenbelege fehlen im Abgleich.');
  else if (supplierStatus === 'PENDING') pendingReasons.push('Die Bewertung oder Rechnung zu Wareneingängen ist offen.');
  if (pendingConsumptionDates.some(date => date.slice(0, 7) <= period)) {
    pendingReasons.push('Materialentnahmen ohne Kostenbeleg zum Verbrauchszeitpunkt bleiben unbewertet.');
  }
  if (workshopJournal?.status === 'PENDING') pendingReasons.push('Für ältere Werkstattbelege fehlt das Erfassungsdatum.');
  if (pendingProduction) pendingReasons.push('Belegte Herstellkosten oder Korrekturen warten auf Buchung.');
  if (unvaluedShipmentIds.length || unvaluedLotIds.length) {
    pendingReasons.push('Bestandswert und Herstellkosten des Umsatzes bleiben ohne belegte Fertigungskosten offen.');
  }
  return {
    runId, period, status: reconciled.status === 'NONPASS' ? 'NONPASS' : 'PENDING',
    coveredStatus: reconciled.status === 'PASS' && workshopJournal?.status === 'PASS' && !pendingProduction
      && !pendingConsumptionDates.some(date => date.slice(0, 7) <= period)
      && !unvaluedShipmentIds.length && !unvaluedLotIds.length ? 'PASS' : reconciled.status === 'NONPASS' ? 'NONPASS' : 'PENDING',
    customerStatus, supplierStatus, supplier, reconciled, workshopPayableCents, monthPostings,
    orders: { invoiceIds: sales.filter(sale => sale.invoicePeriod === period).map(sale => sale.invoiceId),
      unvaluedShipmentIds, unvaluedLotIds },
    pendingReasons,
  };
}
