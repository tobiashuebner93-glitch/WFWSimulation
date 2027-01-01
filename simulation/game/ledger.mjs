import { isReservedStockAllocation } from './stock-purchasing.mjs';
import { toolDepreciation, toolRentalCatalog, workplaceEquipment } from './workplace-tools.mjs';
import { allocatedTaxCents, isCustomerReceipt } from './receivables.mjs';
import { grantPosting, validateGrantJournalEntry } from './license-grant-finance.mjs';
import { isApprenticePayday } from './apprenticeship.mjs';
import { garchingPurchaseTerms, propertyInstallmentFromJournal } from './property-purchase.mjs';
import { propertyPurchaseAccounting, propertyCharge, propertyDepreciationCents, propertyTransferTaxDueDate } from './property-accounting.mjs';
import { compactMill, compactMillLease, leasePeriods, machineDepreciation } from './machine-asset.mjs';
import { dueDay, isoDay, openingBankCents as defaultBank, taxCents } from './profile.mjs';

const labels = {
  bank: 'Bank', machineAssets: 'Maschinen im Anlagevermögen', machineDepreciation: 'Abschreibung auf Maschinen', machineDebt: 'Schuld aus CNC-Ratenkauf', machineInterest: 'Zinsaufwand CNC-Ratenkauf', equity: 'Eröffnungskapital', material: 'Rohmaterial', wip: 'Unfertige Erzeugnisse',
  finished: 'Fertige Erzeugnisse', receivedNotInvoiced: 'Wareneingang ohne Rechnung',
  payable: 'Lieferantenverbindlichkeiten', receivable: 'Kundenforderungen',
  laborAccrual: 'Fertigungslohn-Verrechnung', revenue: 'Umsatzerlöse',
  creditPrincipal: 'Gezogener Disporahmen', creditInterestExpense: 'Dispozinsaufwand', creditInterestIncome: 'Dispozinsertrag',
  receivableLoss: 'Forderungsausfall', marketingExpense: 'Marketingaufwand',
  cogs: 'Kosten der verkauften Erzeugnisse', inputSimTax: 'Eingangs-SimTAX', outputSimTax: 'Ausgangs-SimTAX',
};
Object.assign(labels, { premisesRent: 'Werkstattmiete', machineRent: 'Maschinenmiete', trainingExpense: 'Weiterbildung', personnelExpense: 'Personalaufwand', agencyExpense: 'Zeitarbeitsagentur',
  overheadPayable: 'Offene Betriebskosten', inputVat: 'Vorsteuer', outputVat: 'Umsatzsteuer', unbilledVat: 'Umsatzsteuer aus noch nicht berechneten Leistungen' });
const operatingAccounts = { premises: 'premisesRent', machine: 'machineRent', training: 'trainingExpense', personnel: 'personnelExpense', agency: 'agencyExpense' };
Object.assign(labels, { leaseSetup: 'Leasinginstallation', exportRevenue: 'Steuerfreie Ausfuhrerlöse',
  fxGain: 'Kursgewinne', fxLoss: 'Kursverluste', warrantyExpense: 'Aufwand für Ersatzlieferung', licenseExpense: 'Lizenzaufwand', ownerDrawings: 'Privatentnahme' });
Object.assign(operatingAccounts, { 'lease-installation': 'leaseSetup', 'lease-rate': 'machineRent' });
Object.assign(operatingAccounts, { 'apprentice-wage': 'apprenticeWage' });
Object.assign(labels, { supplierAdvance: 'Geleistete Vorauszahlungen', customerAdvance: 'Erhaltene Vorauszahlungen',
  workplaceAssets: 'Werkstattausstattung im Anlagevermögen', workplaceExpense: 'Werkstattausstattung als Aufwand',
  workplaceDepreciation: 'Abschreibung auf Werkstattausstattung', toolRentalExpense: 'Werkzeugmiete' });
Object.assign(labels, { propertyLand: 'Grund und Boden', propertyBuilding: 'Werkstattgebäude',
  propertyDebt: 'Darlehen Werkstattkauf', propertyInterest: 'Zinsaufwand Werkstattdarlehen',
  propertyFinanceFees: 'Nebenkosten Werkstattfinanzierung', propertyDepreciation: 'Abschreibung Werkstattgebäude' });
labels.apprenticeWage = 'Modell-Ausbildungsvergütung';
const accounts = Object.keys(labels);
// Only the seller in the transfer scenario has this account.
labels.businessSaleProceeds = 'Veräußerungserlös Betriebsübertragung';
const emptyBalances = Object.fromEntries(accounts.map(account => [account, 0]));
const zeroBalances = () => ({ ...emptyBalances });
const key = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_.:/-]{0,159}$/i.test(value);
const positive = value => Number.isSafeInteger(value) && value > 0;
const unsigned = value => Number.isSafeInteger(value) && value >= 0;
const periodPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

function checkedAdd(first, second) {
  const result = first + second;
  if (!Number.isSafeInteger(result)) throw new RangeError('Buchungsbetrag überschreitet den exakten Centbereich.');
  return result;
}
const sum = values => values.reduce(checkedAdd, 0);
const dr = (account, cents) => ({ account, debitCents: cents, creditCents: 0 });
const cr = (account, cents) => ({ account, debitCents: 0, creditCents: cents });
const fail = message => { throw new RangeError(message); };

function posting(id, kind, day, orderId, lines, documentId = null) {
  const items = [];
  let debit = 0;
  let credit = 0;
  for (const line of lines) {
    if (!line.debitCents && !line.creditCents) continue;
    items.push(line);
    debit = checkedAdd(debit, line.debitCents);
    credit = checkedAdd(credit, line.creditCents);
  }
  if (debit !== credit) fail('Soll und Haben stimmen für den Beleg nicht überein.');
  return { id, kind, orderId, documentId, day, date: isoDay(day), lines: items };
}
function addPosting(balances, entry) {
  for (const line of entry.lines) balances[line.account] = checkedAdd(balances[line.account] ?? 0, line.debitCents - line.creditCents);
}

export function createLedger({
  openingBankCents = defaultBank, regularVat = false, openingDay = 0, openingDocumentId = null, entityId = null,
} = {}) {
  if (!unsigned(openingBankCents) || !unsigned(openingDay) || (openingDocumentId !== null && !key(openingDocumentId)) || (entityId !== null && !key(entityId))) {
    fail('Ungültiger Eröffnungsbeleg.');
  }
  const balances = zeroBalances();
  const opening = posting('ledger-opening', 'opening', openingDay, null,
    [dr('bank', openingBankCents), cr('equity', openingBankCents)], openingDocumentId);
  addPosting(balances, opening);
  return { ...(entityId ? { entityId } : {}), regularVat, balances, journal: [opening], overhead: {}, orders: {}, months: [], lastDay: openingDay,
    invoiceDocumentIds: {}, receiptMovementIds: {}, sourceIds: { [opening.id]: true } };
}

function requireStep(condition, message) {
  if (!condition) fail(message);
}
function requireFunds(ledger, amount) {
  requireStep(ledger.balances.bank >= amount, 'Bankguthaben reicht für die simulierte Zahlung nicht aus.');
}

// D-0272: these two complete, synthetic domestic invoices are independent of player input.
// All fields are scalar so the frozen document can safely be shared with a replay.
const stockDocuments = Object.freeze([
  Object.freeze({ purchaseId: 'VORRAT-1', supplierId: 'local', supplier: 'Modellstahl Süd GmbH',
    supplierAddress: 'Musterweg 1, 85748 Garching, DE', supplierTaxId: 'SIM-DE-100000001',
    invoiceId: 'M1-LR-1', plannedDay: 0, units: 9, unitCents: 196,
    freightCents: 0, netCents: 1764, taxCents: 335, grossCents: 2099 }),
  Object.freeze({ purchaseId: 'VORRAT-2', supplierId: 'online', supplier: 'Modellstahl Versand GmbH',
    supplierAddress: 'Musterweg 2, 80331 München, DE', supplierTaxId: 'SIM-DE-100000002',
    invoiceId: 'M1-LR-2', plannedDay: 5, units: 4, unitCents: 155,
    freightCents: 750, netCents: 1370, taxCents: 260, grossCents: 1630 }),
].map(row => Object.freeze({ ...row, documentId: 'M1-BELEG-' + row.invoiceId,
  recipient: 'Modellbetrieb Garage', recipientAddress: 'Musterweg 3, 85748 Garching, DE',
  material: 'steel', description: 'S235JR-Rundstahl', unit: 'kg', currency: 'EUR', discountCents: 0,
  taxCase: 'DE-DOMESTIC-FULL-INPUT-VAT', taxRatePercent: 19, receiptId: row.purchaseId + ':WE' })));

const postedInvoices = new WeakSet();
export function isPostedStockInvoice(proof) {
  return postedInvoices.has(proof);
}

function stockEntry(proof, kind, day) {
  const { netCents: net, taxCents: tax, grossCents: gross, invoiceId, receiptId } = proof;
  const receipt = kind === 'stock-receipt';
  const lines = receipt ? [dr('material', net), cr('receivedNotInvoiced', net)] :
    kind === 'stock-invoice' ? [dr('receivedNotInvoiced', net), dr('inputVat', tax), cr('payable', gross)] :
      [dr('payable', gross), cr('bank', gross)];
  const documentId = receipt ? receiptId : invoiceId;
  return posting(kind + ':' + documentId, kind, day, null, lines, documentId);
}

function appendStockEntries(ledger, day, entries) {
  requireStep(ledger.regularVat === true && unsigned(day) && day >= ledger.lastDay &&
    !(ledger.months.at(-1)?.period >= isoDay(day).slice(0, 7)), 'Vorratsbuchung benötigt einen offenen Tag mit Regelbesteuerung.');
  const balances = { ...ledger.balances };
  const sourceIds = { ...ledger.sourceIds };
  for (const entry of entries) {
    requireStep(!Object.hasOwn(sourceIds, entry.id), 'Vorratsbeleg ist bereits gebucht.');
    addPosting(balances, entry);
    sourceIds[entry.id] = true;
  }
  return { ...ledger, lastDay: day, balances, sourceIds, journal: [...ledger.journal, ...entries] };
}

function orderedStockDocument(purchase) {
  const { id, supplierId, supplierLabel, material, unit, units, unitCents, freightCents, netCents, arrivalDay } = purchase;
  const invoiceId = 'M1-BESTELLUNG-' + id;
  const tax = taxCents(netCents);
  return {
    purchaseId: id, supplierId, supplier: supplierLabel, invoiceId, plannedDay: arrivalDay,
    documentId: 'M1-BELEG-' + invoiceId, receiptId: id + ':WE',
    recipient: 'Modellbetrieb Garage', material, description: material, unit, currency: 'EUR',
    discountCents: 0, taxCase: 'DE-DOMESTIC-FULL-INPUT-VAT', taxRatePercent: 19,
    units, unitCents, freightCents, netCents, taxCents: tax, grossCents: netCents + tax,
  };
}

export function postStockInvoice(ledger, purchase, day) {
  const doc = purchase?.modeled === true ? orderedStockDocument(purchase) :
    stockDocuments.find(row => row.purchaseId === purchase?.id);
  const receipt = purchase?.receipt;
  requireStep(doc && (purchase.modeled === true || purchase.day === 0) && !purchase.invoice && purchase.arrivalDay === doc.plannedDay &&
    ['supplierId', 'material', 'units', 'unitCents', 'freightCents', 'netCents'].every(k => purchase[k] === doc[k]) &&
    receipt?.id === doc.receiptId && unsigned(receipt.day) && receipt.day >= doc.plannedDay && receipt.units === doc.units &&
    receipt.remainingUnits === doc.units && receipt.netCents === doc.netCents && positive(receipt.sequence) &&
    day >= receipt.day && doc.units * doc.unitCents + doc.freightCents === doc.netCents &&
    doc.taxCents === taxCents(doc.netCents) && doc.grossCents === doc.netCents + doc.taxCents,
  'Kein passender geprüfter Modellbeleg für diesen freien Wareneingang.');
  const key = 'supplier-invoice:' + doc.invoiceId;
  requireStep(!ledger.stockInvoices?.[doc.purchaseId] && !Object.hasOwn(ledger.invoiceDocumentIds, key) &&
    !Object.hasOwn(ledger.receiptMovementIds, doc.receiptId), 'Rechnung oder Wareneingang ist bereits gebucht.');
  // The model supplier issues on actual delivery. Booking follows receipt of the invoice.
  const proof = Object.freeze({ ...doc, deliveryDay: receipt.day, invoiceDay: receipt.day,
    receiptSequence: receipt.sequence, day, receivedDay: day, dueDay: dueDay(receipt.day) });
  const activation = stockEntry(proof, 'stock-receipt', day);
  const next = appendStockEntries(ledger, day, [activation, stockEntry(proof, 'stock-invoice', day)]);
  next.stockInvoices = { ...ledger.stockInvoices, [doc.purchaseId]: proof };
  next.invoiceDocumentIds = { ...ledger.invoiceDocumentIds, [key]: doc.purchaseId };
  next.receiptMovementIds = { ...ledger.receiptMovementIds, [doc.receiptId]: activation.id };
  postedInvoices.add(proof);
  return next;
}

export function payStockInvoice(ledger, invoiceId, day) {
  const proof = Object.values(ledger.stockInvoices ?? {}).find(row => row.invoiceId === invoiceId);
  requireStep(isPostedStockInvoice(proof) && !ledger.stockPayments?.[invoiceId] &&
    ledger.sourceIds['stock-invoice:' + invoiceId] && -ledger.balances.payable >= proof.grossCents,
  'Vollzahlung benötigt eine offene geprüfte Vorratsrechnung.');
  requireFunds(ledger, proof.grossCents);
  const next = appendStockEntries(ledger, day, [stockEntry(proof, 'stock-payment', day)]);
  next.stockPayments = { ...ledger.stockPayments, [invoiceId]: Object.freeze({ day, invoiceId, grossCents: proof.grossCents }) };
  return next;
}

// The immutable list belongs to this replay. A posted invoice alone cannot authorize production.
const allocationLists = new WeakSet();
function stockAllocation(ledger, orderId) {
  if (!ledger.stockAllocations) return undefined;
  requireStep(allocationLists.has(ledger.stockAllocations), 'Ungeprüfte Vorratszuordnungen.');
  return ledger.stockAllocations.find(row => row.orderId === orderId);
}

export function registerStockAllocation(ledger, allocation, day) {
  const proofs = Object.values(ledger.stockInvoices ?? {});
  requireStep(isReservedStockAllocation(allocation, proofs) && unsigned(day) && day === allocation.day &&
    day >= ledger.lastDay && !(ledger.months.at(-1)?.period >= isoDay(day).slice(0, 7)),
  'Vorratszuordnung benötigt die Originalreservierung dieses Laufs und einen offenen Tag.');
  const { orderId, id, material, units, netCents, lots } = allocation;
  const order = ledger.orders[orderId];
  const previous = ledger.stockAllocations ?? [];
  requireStep(!stockAllocation(ledger, orderId) && !previous.some(row => row.id === id) &&
    !order?.receipt && !order?.supplierAdvance && !order?.supplierInvoice && !order?.production,
  'Auftrag oder Reservierungskennung ist bereits gebunden.');
  const pool = proofs.filter(row => row.material === material);
  const used = previous.filter(row => row.material === material);
  const available = sum(pool.map(row => row.units)) - sum(used.map(row => row.units));
  const value = sum(pool.map(row => row.netCents)) - sum(used.map(row => row.netCents));
  requireStep(pool.every(row => isPostedStockInvoice(row) && row.day <= day) &&
    positive(units) && units <= available && positive(netCents) &&
    netCents === Number((BigInt(value) * BigInt(units) + BigInt(available) / 2n) / BigInt(available)),
  'Vorratsmenge oder Durchschnittswert stimmt nicht mit dem freien Bestand ab.');
  let remaining = units;
  let index = 0;
  const priorLots = used.flatMap(row => row.lots);
  for (const proof of pool.sort((a, b) => a.deliveryDay - b.deliveryDay || a.receiptSequence - b.receiptSequence)) {
    const free = proof.units - sum(priorLots.filter(row => row.purchaseId === proof.purchaseId).map(row => row.units));
    if (!free || !remaining) continue;
    const lot = lots[index++];
    requireStep(lot?.purchaseId === proof.purchaseId && lot.invoiceId === proof.invoiceId &&
      lot.receiptId === proof.receiptId && lot.units === Math.min(free, remaining),
    'Reservierung stimmt nicht mit den freien Ursprungslosen ab.');
    remaining -= lot.units;
  }
  requireStep(!remaining && index === lots.length, 'Reservierung ist nicht vollständig gedeckt.');
  const stockAllocations = Object.freeze([...previous, allocation]);
  allocationLists.add(stockAllocations);
  return { ...ledger, lastDay: day, stockAllocations };
}

function checkStockConsumption(ledger, allocation, id, materialAmount, day) {
  requireStep(allocation && allocation.id === id && allocation.netCents === materialAmount &&
    allocation.day <= day && isReservedStockAllocation(allocation, Object.values(ledger.stockInvoices ?? {})),
  'Materialverbrauch benötigt die genaue geprüfte Vorratszuordnung dieses Auftrags.');
}

function resaleSupplierOrder(ledger, buyerOrderId, reference, buyerOrder) {
  requireStep(reference && key(reference.supplierOrderId) && key(reference.receiptId) && key(reference.supplierInvoiceId),
    'Wiederverkaufsfall benötigt Wareneingang, Lieferantenauftrag und Lieferantenrechnung.');
  const sourceId = reference.supplierOrderId;
  const existing = sourceId === buyerOrderId ? buyerOrder : ledger.orders[sourceId];
  requireStep(existing, 'Wiederverkaufsfall verweist auf keinen Lieferantenauftrag.');
  const source = sourceId === buyerOrderId ? existing : { ...existing,
    ...(existing.receipt ? { receipt: { ...existing.receipt } } : {}),
    ...(existing.supplierInvoice ? { supplierInvoice: { ...existing.supplierInvoice } } : {}) };
  const receipt = source.receipt;
  requireStep(receipt?.inventoryKind === 'resale-goods' && receipt.id === reference.receiptId &&
    source.supplierInvoice?.documentId === reference.supplierInvoiceId &&
    source.supplierInvoice.netCents === receipt.netCents,
  'Wiederverkaufsfall benötigt den belegten Netto-Wareneingang samt Lieferantenrechnung.');
  requireStep(!receipt.soldByOrderId && (!receipt.reservedForOrder || receipt.reservedForOrder === buyerOrderId),
    'Wiederverkaufsbestand ist bereits verkauft oder für einen anderen Kundenauftrag reserviert.');
  return source;
}

const receivableAdjustments = new Set(['customer-part-payment', 'customer-write-off', 'customer-recovery']);

function adjustmentLines(row) {
  const net = row.grossCents - row.taxCents;
  switch (row.kind) {
    case 'customer-write-off':
      return [dr('receivableLoss', net), dr('outputVat', row.taxCents), cr('receivable', row.grossCents)];
    case 'customer-recovery':
      return [dr('bank', row.grossCents), cr('receivableLoss', net), cr('outputVat', row.taxCents)];
    case 'customer-part-payment':
      return [dr('bank', row.grossCents), cr('receivable', row.grossCents)];
  }
}

function regularReceivablePosting(ledger, event, order) {
  const { id, kind, day, amount, invoiceId, proofId, writeOffId } = event;
  const invoice = order.customerInvoice;
  const entries = order.receivableAdjustments ?? [];
  requireStep(ledger.regularVat && invoice?.documentId === invoiceId && invoice.currency === undefined && !order.customerPayment &&
    !order.customerDefault && !invoice?.advanceId && key(proofId) && id === kind + ':' + proofId &&
    !Object.hasOwn(ledger.receivableProofIds ?? {}, proofId),
  'Forderungsvorgang benötigt die passende Rechnung und einen eindeutigen Nachweis im Regelsteuerprofil.');

  let tax = 0;
  if (kind === 'customer-recovery') {
    const source = entries.find(row => row.kind === 'customer-write-off' && row.id === writeOffId);
    requireStep(source, 'Spätere Vereinnahmung benötigt einen referenzierten Forderungsausfall.');
    const recovered = sum(entries.filter(row => row.writeOffId === writeOffId).map(row => row.grossCents));
    requireStep(amount <= source.grossCents - recovered, 'Vereinnahmung überschreitet den abgeschriebenen Rest.');
    tax = allocatedTaxCents(source.grossCents, source.taxCents, recovered, amount);
  } else {
    const open = invoice.grossCents - sum(entries.filter(row => row.kind !== 'customer-recovery').map(row => row.grossCents));
    requireStep(amount <= open, 'Forderungsvorgang überschreitet den offenen Rechnungsbetrag.');
    if (kind === 'customer-write-off') {
      requireStep(event.reason === 'documented-uncollectible',
        'Forderungsausfall benötigt einen dokumentierten Uneinbringlichkeitsnachweis.');
      const effective = event.effectiveDay ?? day;
      requireStep(unsigned(effective) && effective >= invoice.day && effective <= day &&
        isoDay(effective).slice(0, 7) === isoDay(day).slice(0, 7),
      'Wirksamer Ausfalltag und Buchung müssen dieselbe offene Periode betreffen.');
      const writtenOff = sum(entries.filter(row => row.kind === kind).map(row => row.grossCents));
      tax = allocatedTaxCents(invoice.grossCents, invoice.taxCents, writtenOff, amount);
    }
  }
  const row = { id, kind, day, proofId, invoiceId, grossCents: amount, taxCents: tax,
    ...(kind === 'customer-recovery' ? { writeOffId } : {}),
    ...(event.effectiveDay === undefined ? {} : { effectiveDay: event.effectiveDay }) };
  order.receivableAdjustments = [...entries, row];
  ledger.receivableProofIds = { ...ledger.receivableProofIds, [proofId]: id };
  return adjustmentLines(row);
}

const workplaceToolKinds = new Set(['workplace-tool-purchase', 'workplace-tool-depreciation', 'workplace-tool-rental']);
const advances = new Set(['supplier-prepayment', 'customer-prepayment']);

function advancePosting(ledger, event, order) {
  const { id, kind, day, amount, invoiceId, netCents } = event;
  const supplier = kind === 'supplier-prepayment';
  const field = supplier ? 'supplierAdvance' : 'customerAdvance';
  const tax = taxCents(netCents);
  requireStep(ledger.regularVat && key(invoiceId) && id === kind + ':' + invoiceId &&
    positive(netCents) && checkedAdd(netCents, tax) === amount && !order[field] &&
    (supplier ? !order.receipt && !order.supplierInvoice : !order.taxablePerformance && !order.customerInvoice),
  'Vorauszahlung benötigt einen eindeutigen Beleg vor Wareneingang oder Leistung.');
  if (supplier) {
    requireStep(!stockAllocation(ledger, event.orderId), 'Auftrag ist bereits durch Vorratsmaterial gedeckt.');
    requireFunds(ledger, amount);
  }
  order[field] = { id, day, invoiceId, netCents };
  return supplier ? [dr(field, netCents), dr('inputVat', tax), cr('bank', amount)] :
    [dr('bank', amount), cr(field, netCents), cr('outputVat', tax)];
}

function chfToEur(chfCents, rate) {
  return Number((BigInt(chfCents) * BigInt(rate) + 50n) / 100n);
}

function bankRate(day) {
  return day % 2 === 0 ? 100 : 110;
}

function exportInvoiceLines(invoice) {
  return [dr('receivable', invoice.netCents), cr('exportRevenue', invoice.netCents),
    dr('cogs', invoice.cogsCents), cr('finished', invoice.cogsCents)];
}

function exportPaymentLines(invoice, amount) {
  const difference = amount - invoice.grossCents;
  return [dr('bank', amount), cr('receivable', invoice.grossCents),
    ...(difference > 0 ? [cr('fxGain', difference)] : difference < 0 ? [dr('fxLoss', -difference)] : [])];
}

function warrantyLines(amount) {
  return [dr('warrantyExpense', amount), cr('finished', amount)];
}

function paidDomesticInvoice(order, day) {
  return order?.customerInvoice?.currency === undefined && order?.customerInvoice &&
    (order.customerPayment?.day <= day ||
      (order.customerInvoice.advanceId && order.customerInvoice.day <= day));
}

function orderPosting(ledger, event, order) {
  const { id, kind, amount, invoiceId, day } = event;
  if (receivableAdjustments.has(kind)) return regularReceivablePosting(ledger, event, order);
  if (advances.has(kind)) return advancePosting(ledger, event, order);
  switch (kind) {
    case 'purchase-receipt':
      requireStep(!stockAllocation(ledger, event.orderId), 'Auftrag ist bereits durch Vorratsmaterial gedeckt.');
      requireStep(!order.receipt, 'Wareneingang ist für diesen Auftrag bereits gebucht.');
      requireStep(event.inventoryKind === undefined || event.inventoryKind === 'resale-goods',
        'Unbekannte Wareneingangsart.');
      order.receipt = { id, netCents: amount, movementId: event.movementId ?? null,
        ...(event.inventoryKind ? { inventoryKind: event.inventoryKind } : {}) };
      return [dr(event.inventoryKind === 'resale-goods' ? 'finished' : 'material', amount), cr('receivedNotInvoiced', amount)];
    case 'supplier-invoice': {
      requireStep(order.receipt?.netCents === amount && !order.supplierInvoice,
        'Lieferantenrechnung benötigt einen passenden offenen Wareneingang.');
      const tax = taxCents(amount);
      const gross = checkedAdd(amount, tax);
      order.supplierInvoice = { id, documentId: invoiceId, netCents: amount, taxCents: tax, grossCents: gross,
        ...(event.paymentTermDays === undefined ? {} : { dueDay: dueDay(day, event.paymentTermDays) }) };
      if (event.advanceId !== undefined || order.supplierAdvance) {
        requireStep(order.supplierAdvance?.invoiceId === event.advanceId && order.supplierAdvance?.netCents === amount,
          'Lieferanten-Endrechnung benötigt die unveränderte Vorauszahlungsrechnung.');
        order.supplierInvoice.advanceId = event.advanceId;
        return [dr('receivedNotInvoiced', amount), cr('supplierAdvance', amount)];
      }
      return [dr('receivedNotInvoiced', amount), dr(ledger.regularVat ? 'inputVat' : 'inputSimTax', tax), cr('payable', gross)];
    }
    case 'supplier-payment':
      requireStep(order.supplierInvoice?.grossCents === amount && !order.supplierPayment && !order.supplierInvoice.advanceId &&
          order.supplierInvoice.documentId === invoiceId,
        'Lieferantenzahlung benötigt genau den offenen Bruttorechnungsbetrag.');
      requireFunds(ledger, amount);
      order.supplierPayment = { id, invoiceId: order.supplierInvoice.id, grossCents: amount };
      return [dr('payable', amount), cr('bank', amount)];
    case 'production-cost': {
      const { materialAmount, laborAmount } = event;
      requireStep(!order.production, 'Herstellkosten sind für diesen Auftrag bereits gebucht.');
      requireStep(order.receipt?.inventoryKind !== 'resale-goods',
        'Zugekaufte Fertigware darf nicht als Eigenfertigung gebucht werden.');
      requireStep(unsigned(materialAmount) && unsigned(laborAmount) && checkedAdd(materialAmount, laborAmount) === amount,
        'Herstellkosten benötigen eine belegte Material- und Lohnaufteilung.');
      const allocation = stockAllocation(ledger, event.orderId);
      if (allocation || event.stockAllocationId !== undefined) {
        checkStockConsumption(ledger, allocation, event.stockAllocationId, materialAmount, day);
        requireStep(!order.receipt && key(event.movementId) && positive(event.units) && materialAmount <= ledger.balances.material,
          'Vorratsverbrauch benötigt einen eindeutigen Herstellungsnachweis und ausreichenden Materialwert.');
      } else {
        const orderReceipt = order.receipt?.netCents ?? 0;
        requireStep(materialAmount <= orderReceipt && materialAmount <= ledger.balances.material,
          'Herstellkosten benötigen ausreichend Materialwert aus eigenem Wareneingang.');
      }
      order.production = { id, totalCents: amount, materialCents: materialAmount, laborCents: laborAmount,
        ...(allocation ? { stockAllocationId: allocation.id } : {}),
        ...(event.movementId ? { movementId: event.movementId } : {}),
        ...(positive(event.units) ? { units: event.units, day } : {}) };
      const priorWip = order.additionalCostCents ?? 0;
      requireStep(priorWip <= ledger.balances.wip, 'Vorfinanzierter Herstellkostenanteil fehlt im WIP-Bestand.');
      const transferred = checkedAdd(amount, priorWip);
      return [dr('wip', materialAmount), cr('material', materialAmount), dr('wip', laborAmount),
        cr('laborAccrual', laborAmount), dr('finished', transferred), cr('wip', transferred)];
    }
    case 'taxable-performance': {
      const resalePath = !order.production && Boolean(event.resaleSource);
      requireStep(ledger.regularVat && (order.production || resalePath) && !order.taxablePerformance && !order.customerInvoice && !order.warrantyReplacement && key(event.performanceId),
        'Umsatzsteuer benötigt einen eindeutigen Leistungsbeleg.');
      if (resalePath) {
        const source = resaleSupplierOrder(ledger, event.orderId, event.resaleSource, order);
        source.receipt.reservedForOrder = event.orderId;
        if (event.resaleSource.supplierOrderId !== event.orderId) {
          Object.defineProperty(ledger.orders, event.resaleSource.supplierOrderId,
            { value: source, enumerable: true, writable: true, configurable: true });
        }
        order.resaleSale = { ...event.resaleSource, costCents: source.receipt.netCents,
          performanceId: event.performanceId, performanceDay: day };
      }
      const vat = taxCents(amount);
      order.taxablePerformance = { id, day, netCents: amount };
      if (event.advanceId !== undefined || order.customerAdvance) {
        requireStep(order.customerAdvance?.invoiceId === event.advanceId && order.customerAdvance?.netCents === amount,
          'Leistung benötigt die unveränderte Kundenvorauszahlung.');
        order.taxablePerformance.advanceId = event.advanceId;
        return [];
      }
      return [dr('unbilledVat', vat), cr('outputVat', vat)];
    }
    case 'customer-invoice': {
      const resalePath = !order.production && Boolean(event.resaleSource);
      requireStep((order.production || resalePath) && !order.customerInvoice && !order.warrantyReplacement,
        'Kundenrechnung benötigt belegte Fertigung oder einen belegten Wiederverkauf und einen offenen Auftrag.');
      const tax = taxCents(amount);
      const gross = checkedAdd(amount, tax);
      let costs;
      if (resalePath) {
        const source = resaleSupplierOrder(ledger, event.orderId, event.resaleSource, order);
        const sale = order.resaleSale;
        requireStep(ledger.regularVat && sale && sale.supplierOrderId === event.resaleSource.supplierOrderId &&
          sale.receiptId === event.resaleSource.receiptId && sale.supplierInvoiceId === event.resaleSource.supplierInvoiceId &&
          source.receipt.reservedForOrder === event.orderId && order.taxablePerformance?.netCents === amount &&
          event.advanceId === undefined && !order.customerAdvance,
        'Wiederverkaufsrechnung benötigt den zuvor belegten Versand und den reservierten vollständigen Wareneingang.');
        costs = source.receipt.netCents;
        source.receipt.soldByOrderId = event.orderId;
        source.receipt.soldByInvoiceId = invoiceId;
        if (event.resaleSource.supplierOrderId !== event.orderId) {
          Object.defineProperty(ledger.orders, event.resaleSource.supplierOrderId,
            { value: source, enumerable: true, writable: true, configurable: true });
        }
        order.resaleSale.invoiceId = invoiceId;
      } else {
        costs = checkedAdd(order.production.totalCents, order.additionalCostCents ?? 0);
      }
      requireStep(ledger.balances.finished >= costs, 'Fertigwarenwert für die Umsatzbuchung fehlt.');
      const due = dueDay(day, event.paymentTermDays);
      const terminalDay = event.paymentDay ?? due;
      requireStep(unsigned(terminalDay) && terminalDay >= due, 'Gespeicherter Zahlungstag darf nicht vor der Rechnungsfälligkeit liegen.');
      isoDay(terminalDay);
      order.customerInvoice = { id, documentId: invoiceId, day, dueDay: due, terminalDay,
        netCents: amount, taxCents: tax, grossCents: gross, cogsCents: costs,
        ...(resalePath ? { resaleSource: { ...event.resaleSource } } : {}) };
      requireStep(!ledger.regularVat || order.taxablePerformance?.netCents === amount,
        'Rechnung benötigt einen passenden Leistungsbeleg.');
      if (event.advanceId !== undefined || order.customerAdvance) {
        requireStep(order.customerAdvance?.invoiceId === event.advanceId && order.customerAdvance?.netCents === amount &&
          order.taxablePerformance?.advanceId === event.advanceId, 'Kunden-Endrechnung benötigt genau die belegte Vorauszahlung.');
        order.customerInvoice.advanceId = event.advanceId;
        return [dr('customerAdvance', amount), cr('revenue', amount), dr('cogs', costs), cr('finished', costs)];
      }
      return [dr('receivable', gross), cr('revenue', amount), cr(ledger.regularVat ? 'unbilledVat' : 'outputSimTax', tax),
        dr('cogs', costs), cr('finished', costs)];
    }
    case 'warranty-replacement-delivered': {
      const { originalOrderId, returnId, proofId } = event;
      const original = Object.hasOwn(ledger.orders, originalOrderId) ? ledger.orders[originalOrderId] : null;
      requireStep(ledger.regularVat && key(originalOrderId) && originalOrderId !== event.orderId &&
        paidDomesticInvoice(original, day) && returnId === 'RT-' + originalOrderId &&
        proofId === 'LE-' + event.orderId && id === 'WARRANTY:' + proofId &&
        !Object.hasOwn(ledger.warrantyReturnIds ?? {}, returnId),
      'Ersatzlieferung benötigt den bezahlten Inlandsauftrag und einen eindeutigen Rücknahme- und Lieferbeleg.');
      requireStep(order.production?.day <= day && !order.customerInvoice && !order.warrantyReplacement &&
        !order.taxablePerformance && !order.customerAdvance && event.invoiceId === undefined,
      'Ersatzlieferung benötigt einen neu gefertigten Auftrag ohne eigenen Umsatzbeleg.');
      const cost = checkedAdd(order.production.totalCents, order.additionalCostCents ?? 0);
      requireStep(amount === cost && ledger.balances.finished >= cost,
        'Ersatzlieferung benötigt den exakten belegten Herstellwert im Fertigwarenbestand.');
      ledger.warrantyReturnIds = { ...ledger.warrantyReturnIds, [returnId]: id };
      order.warrantyReplacement = { id, day, originalOrderId, returnId, proofId, costCents: cost };
      return warrantyLines(cost);
    }
    case 'export-invoice': {
      const { chfCents, performanceDay, proofId, units } = event;
      requireStep(ledger.regularVat && order.production && !order.customerInvoice && !order.warrantyReplacement && !order.taxablePerformance &&
        !order.customerAdvance && !event.advanceId && !event.resaleSource && proofId === 'AV-CH-' + event.orderId && positive(units) &&
        units === order.production.units && unsigned(performanceDay) && performanceDay >= order.production.day && performanceDay <= day &&
        isoDay(performanceDay).slice(0, 7) === isoDay(day).slice(0, 7) &&
        !Object.hasOwn(ledger.exportProofIds ?? {}, proofId),
      'Ausfuhrrechnung benötigt einen eigenen Produktions- und Ausfuhrnachweis für dieselbe offene Periode.');
      requireStep(positive(chfCents) && chfToEur(chfCents, 105) === amount,
        'Ausfuhrrechnung benötigt den belegten CHF-Betrag und den exakten EUR-Gegenwert.');
      const due = dueDay(day, event.paymentTermDays);
      const terminalDay = event.paymentDay;
      requireStep(unsigned(terminalDay) && terminalDay >= due, 'CHF-Zahlungstag liegt vor der Rechnungsfälligkeit.');
      isoDay(terminalDay);
      const costs = checkedAdd(order.production.totalCents, order.additionalCostCents ?? 0);
      requireStep(ledger.balances.finished >= costs, 'Fertigwarenwert für die Ausfuhrrechnung fehlt.');
      ledger.exportProofIds = { ...ledger.exportProofIds, [proofId]: id };
      order.customerInvoice = { id, documentId: invoiceId, day, dueDay: due, terminalDay,
        currency: 'CHF', chfCents, proofId, performanceDay, units, netCents: amount,
        grossCents: amount, taxCents: 0, cogsCents: costs };
      return exportInvoiceLines(order.customerInvoice);
    }
    case 'export-payment': {
      const invoice = order.customerInvoice;
      requireStep(ledger.regularVat && invoice?.currency === 'CHF' && invoice.documentId === invoiceId &&
        !order.customerPayment && day === invoice.terminalDay && invoice.chfCents === event.chfCents,
      'CHF-Zahlung benötigt genau die offene Ausfuhrrechnung am gespeicherten Zahlungstag.');
      requireStep(chfToEur(invoice.chfCents, bankRate(day)) === amount,
        'CHF-Zahlung benötigt den exakten EUR-Wert des simulierten Bankkurses.');
      order.customerPayment = { id, day, invoiceId: invoice.id, grossCents: invoice.grossCents,
        amountCents: amount, chfCents: invoice.chfCents };
      return exportPaymentLines(invoice, amount);
    }
    case 'customer-payment':
      requireStep(order.customerInvoice?.currency === undefined && order.customerInvoice?.grossCents === amount && !order.customerInvoice.advanceId && !order.customerPayment && !order.customerDefault && !order.receivableAdjustments &&
          order.customerInvoice.documentId === invoiceId,
        'Kundenzahlung benötigt genau den offenen Bruttorechnungsbetrag.');
      order.customerPayment = { id, day, invoiceId: order.customerInvoice.id, grossCents: amount };
      return [dr('bank', amount), cr('receivable', amount)];
    case 'customer-final-default': {
      const invoice = order.customerInvoice;
      requireStep(invoice?.documentId === invoiceId && invoice.grossCents === amount && !order.customerPayment && !order.customerDefault,
        'Endgültiger Vollausfall benötigt die passende vollständig offene Kundenrechnung.');
      requireStep(!ledger.regularVat, 'Der SimTAX-Ausfalltest ist im Regelsteuerprofil unzulässig.');
      requireStep(day === invoice.terminalDay, 'Endgültiger Vollausfall ist nur am gespeicherten Zahlungstag möglich.');
      order.customerDefault = { id, day, invoiceId: invoice.id, grossCents: invoice.grossCents,
        lossNetCents: invoice.netCents, simTaxCorrectionCents: -invoice.taxCents || 0 };
      return [dr('receivableLoss', invoice.grossCents), cr('receivable', invoice.grossCents),
        dr('outputSimTax', invoice.taxCents), cr('receivableLoss', invoice.taxCents)];
    }
    case 'customer-withdrawal-refund': {
      const invoice = order.customerInvoice;
      const originalReturn = 'RT-' + event.orderId;
      requireStep(ledger.regularVat && invoice && invoice.currency === undefined && invoice.documentId === invoiceId &&
        order.customerPayment?.grossCents === amount && amount === invoice.grossCents &&
        !invoice.advanceId && !order.receivableAdjustments && !order.customerWithdrawal &&
        id === 'RUECKGEWAEHR:' + invoiceId && event.returnId === originalReturn &&
        event.withdrawalId === originalReturn + '-RUECKTRITT' &&
        event.receiptId === originalReturn + '-VOLLSTAENDIG' && positive(event.units) && event.units === order.production?.units,
      'Rückgewähr benötigt die vollständig bezahlte ursprüngliche Inlandsrechnung und eindeutige Rücknahmebelege.');
      requireFunds(ledger, amount);
      order.customerWithdrawal = { id, day, invoiceId, returnId: event.returnId,
        withdrawalId: event.withdrawalId, receiptId: event.receiptId, units: event.units, grossCents: amount };
      return [dr('revenue', invoice.netCents), dr('outputVat', invoice.taxCents), cr('bank', amount)];
    }
    default:
      return fail('Unbekannter Finanzvorgang.');
  }
}

const invoiceKinds = new Set(['supplier-invoice', 'customer-invoice', 'export-invoice', 'license-invoice', 'license-grant-invoice']);
const manufacturingLicenseId = 'V13-LIZ-ERWERB-01';
const manufacturingLicenseSource = 'V7-LIZ-ERWERB-01';
const manufacturingLicenseNetCents = 16000;

export const OWNER_DRAW_TARGET_CENTS = 169500;

function availableForOwnerDraw(balances) {
  return Math.min(OWNER_DRAW_TARGET_CENTS, Math.max(0, checkedAdd(balances.bank, balances.creditPrincipal)));
}

function ownerDrawLines(amount) {
  return [dr('ownerDrawings', amount), cr('bank', amount)];
}

export function ownerDrawEffect(ledger, day, selectionCents) {
  const date = isoDay(day);
  const period = date.slice(0, 7);
  const id = 'PRIVATENTNAHME:' + period;
  if (!ledger.regularVat || ledger.entityId || day < ledger.lastDay ||
      ledger.months.at(-1)?.period >= period || Object.hasOwn(ledger.sourceIds, id)) return null;
  const maximum = availableForOwnerDraw(ledger.balances);
  const amount = selectionCents === undefined ? maximum : selectionCents;
  if (!positive(amount) || amount > maximum) return null;
  return { id, kind: 'owner-draw', day, orderId: null, amount,
    ...(selectionCents === undefined ? {} : { selectionCents }) };
}

function licenseInvoiceLines(amount) {
  const tax = taxCents(amount);
  return [dr('licenseExpense', amount), dr('inputVat', tax), cr('overheadPayable', checkedAdd(amount, tax))];
}
const paymentKinds = new Set(['supplier-payment', 'customer-payment', 'export-payment', 'license-grant-payment']);
const interestKinds = new Set(['credit-interest-charge', 'credit-interest-credit']);
function creditPosting(ledger, event, previous, following) {
  const { amount, day, id, kind, orderId, invoiceId } = event;
  const principal = -ledger.balances.creditPrincipal;
  if (kind === 'credit-draw') {
    const order = Object.hasOwn(ledger.orders, orderId) ? ledger.orders[orderId] : undefined;
    const invoice = order?.supplierInvoice;
    requireStep(invoice && !order.supplierPayment && invoice.documentId === invoiceId &&
        amount === invoice.grossCents - ledger.balances.bank && following?.kind === 'supplier-payment' &&
        following.amount === invoice.grossCents && following.orderId === orderId &&
        following.invoiceId === invoiceId && following.day === day,
      'Dispoziehung benötigt genau den Fehlbetrag der zugeordneten sofortigen Vollzahlung.');
    return [dr('bank', amount), cr('creditPrincipal', amount)];
  }
  if (kind === 'credit-repayment') {
    requireStep(isCustomerReceipt(previous?.kind) && previous.id === event.receiptId &&
        previous.day === day && previous.orderId === orderId && previous.invoiceId === invoiceId &&
        amount === Math.min(principal, previous.amount),
      'Disporückführung benötigt den eindeutigen Kundeneingang und seinen gesamten verfügbaren Rückführungsanteil.');
    requireFunds(ledger, amount);
    return [dr('creditPrincipal', amount), cr('bank', amount)];
  }
  const period = isoDay(day).slice(0, 7);
  requireStep(orderId === null && event.period === period && id === 'credit-interest:' + period &&
      isoDay(day + 1).slice(0, 7) !== period,
    'Dispozinsbeleg benötigt eindeutigen Monatsabschluss und den letzten Kalendertag.');
  if (kind === 'credit-interest-charge') {
    requireFunds(ledger, amount);
    return [dr('creditInterestExpense', amount), cr('bank', amount)];
  }
  return [dr('bank', amount), cr('creditInterestIncome', amount)];
}

export function propertyDepreciationEffect(ledger, day) {
  if (!isoDay(day + 1).endsWith('-01')) return null;
  const acquisition = ledger.journal.find(entry => entry.kind === 'property-acquisition' && entry.day <= day);
  if (!acquisition) return null;
  const month = isoDay(day).slice(0, 7);
  const amount = sum(ledger.journal.filter(entry => entry.day <= day &&
    ['property-acquisition', 'property-charge-invoice'].includes(entry.kind)).map(entry => {
    const basis = entry.lines.find(line => line.account === 'propertyBuilding')?.debitCents;
    return basis ? propertyDepreciationCents(acquisition.date.slice(0, 7), month, basis, entry.date.slice(0, 7)) : 0;
  }));
  return amount ? { id: 'AFA:GARCHING:' + month, kind: 'property-depreciation',
    orderId: garchingPurchaseTerms.id, amount, day } : null;
}

export function applyFinancialEffects(ledger, effects, { replayOwnedLedger = false } = {}) {
  if (!Array.isArray(effects)) fail('Finanzwirkungen müssen als Liste vorliegen.');
  if (!effects.length) return ledger;
  const next = replayOwnedLedger ? ledger : { ...ledger, balances: { ...ledger.balances }, journal: [...ledger.journal],
    overhead: { ...ledger.overhead }, orders: { ...ledger.orders }, invoiceDocumentIds: { ...ledger.invoiceDocumentIds }, receiptMovementIds: { ...ledger.receiptMovementIds }, sourceIds: { ...ledger.sourceIds } };
  for (const [index, event] of effects.entries()) {
    if (!key(event?.id) || !positive(event.amount) || !unsigned(event.day) ||
        (event.kind !== 'operating-cost' && event.kind !== 'owner-draw' && event.kind !== 'license-invoice' && event.kind !== 'operating-payment' && event.kind !== 'vat-payment' && event.kind !== 'vat-refund' && event.kind !== 'vat-refund-approval' && event.kind !== 'tax-payment' && event.kind !== 'marketing-expense' && event.kind !== 'machine-purchase' && event.kind !== 'company-private-machine-purchase' && event.kind !== 'machine-depreciation' && event.kind !== 'machine-installment' && event.kind !== 'machine-early-payoff' && event.kind !== 'machine-option-credit-draw' && event.kind !== 'property-acquisition' && event.kind !== 'property-installment' && !interestKinds.has(event.kind) && !workplaceToolKinds.has(event.kind) && !key(event.orderId)) || (event.invoiceId !== undefined && !key(event.invoiceId))) fail('Finanzwirkung benötigt eindeutigen Beleg, Auftrag, Tag und positive Cent.');
    if (Object.hasOwn(next.sourceIds, event.id)) fail('Finanzbeleg ist bereits gebucht.');
    const invoice = invoiceKinds.has(event.kind);
    const payment = paymentKinds.has(event.kind);
    if ((invoice || payment || event.kind === 'customer-final-default' || receivableAdjustments.has(event.kind)) && !key(event.invoiceId)) {
      fail('Rechnung, Vollzahlung oder Forderungsausfall benötigt eine ausdrückliche Rechnungskennung.');
    }
    const invoiceKind = ['export-invoice', 'license-grant-invoice'].includes(event.kind) ? 'customer-invoice' :
      event.kind === 'license-invoice' ? 'supplier-invoice' : event.kind;
    const invoiceKey = invoice ? invoiceKind + ':' + event.invoiceId : null;
    if (invoiceKey && Object.hasOwn(next.invoiceDocumentIds, invoiceKey)) fail('Die Rechnungskennung ist für diese Rechnungsart bereits verwendet.');
    const movementId = event.movementId ?? null;
    if (movementId !== null) {
      if (!['purchase-receipt', 'production-cost'].includes(event.kind) || !key(movementId)) {
        fail('Ungültige Lagerbewegungskennung für den Finanzbeleg.');
      }
      if (Object.hasOwn(next.receiptMovementIds, movementId)) fail('Die Lagerbewegung ist bereits mit einem Finanzbeleg verknüpft.');
      const suffix = event.kind === 'purchase-receipt' ? '-receipt' : '-consume';
      if (movementId !== 'L-' + event.orderId + suffix) {
        fail(event.kind === 'purchase-receipt' ? 'Die Lagerbewegung gehört nicht zum Wareneingang dieses Auftrags.'
          : 'Die Lagerbewegung gehört nicht zur Materialentnahme dieses Auftrags.');
      }
    }
    if (event.day < next.lastDay) fail('Ein Finanzvorgang darf nicht rückdatiert werden.');
    const date = isoDay(event.day);
    if (next.months.at(-1)?.period >= date.slice(0, 7)) fail('Der Buchungsmonat ist bereits abgeschlossen.');
    let lines;
    let documentId = movementId;
    if (event.kind === 'property-acquisition') {
      const { purchasePriceCents, loanPrincipalCents, facilityId } = garchingPurchaseTerms;
      const allocation = propertyPurchaseAccounting().purchaseAllocation;
      requireStep(next.regularVat && !next.entityId && event.orderId == null && event.id === 'SITE-12-BUY' &&
        event.facilityId === facilityId && event.amount === purchasePriceCents &&
        event.loanPrincipalCents === loanPrincipalCents &&
        event.landCents === allocation.landCents && event.buildingCents === allocation.buildingCents &&
        event.proofs?.notarial?.facilityId === facilityId && event.proofs.notarial.day <= event.day &&
        event.proofs.notarial.purchasePriceCents === purchasePriceCents &&
        event.proofs?.collateral?.facilityId === facilityId && event.proofs.collateral.day <= event.day &&
        event.proofs.collateral.loanId === garchingPurchaseTerms.loanId &&
        event.proofs.collateral.amountCents === loanPrincipalCents &&
        event.proofs?.handover?.facilityId === facilityId && event.proofs.handover.day === event.day,
      'Werkstattkauf benötigt Übergabe, Sicherheit und belegte Kaufpreisaufteilung.');
      requireFunds(next, purchasePriceCents - loanPrincipalCents);
      documentId = event.id;
      lines = [dr('propertyLand', event.landCents), dr('propertyBuilding', event.buildingCents),
        cr('propertyDebt', loanPrincipalCents), cr('bank', purchasePriceCents - loanPrincipalCents)];
    } else if (event.kind === 'property-charge-invoice') {
      const charge = propertyCharge(event.chargeId);
      requireStep(next.regularVat && event.orderId === garchingPurchaseTerms.id &&
        next.sourceIds[garchingPurchaseTerms.id] && charge && event.id === charge.modelReference &&
        event.amount === charge.grossCents,
      'Nebenkosten benötigen einen passenden Modellbeleg und einen gebuchten Werkstattkauf.');
      documentId = charge.modelReference;
      next.overhead[event.id] = { id: event.id, title: charge.label, amount: event.amount, day: event.day, paidDay: null,
        ...(charge.id === 'transfer-tax' ? { dueDate: propertyTransferTaxDueDate(date) } : {}) };
      lines = [
        ...(charge.category === 'acquisition' ? [dr('propertyLand', charge.landCents), dr('propertyBuilding', charge.buildingCents)]
          : [dr('propertyFinanceFees', charge.netCents)]),
        dr('inputVat', charge.vatCents), cr('overheadPayable', charge.grossCents),
      ];
    } else if (event.kind === 'property-depreciation') {
      const expected = propertyDepreciationEffect(next, event.day);
      requireStep(next.regularVat && event.orderId === garchingPurchaseTerms.id &&
        expected?.id === event.id && expected.amount === event.amount && next.balances.propertyBuilding >= event.amount,
      'Gebäudeabschreibung benötigt belegte Gebäudekosten und den offenen Monatsabschluss.');
      documentId = garchingPurchaseTerms.id;
      lines = [dr('propertyDepreciation', event.amount), cr('propertyBuilding', event.amount)];
    } else if (event.kind === 'property-installment') {
      const purchase = next.journal.find(entry => entry.kind === 'property-acquisition');
      const previous = next.journal.filter(entry => entry.kind === 'property-installment').map(entry => ({
        id: entry.id, day: entry.day,
        principalCents: entry.lines.find(line => line.account === 'propertyDebt')?.debitCents,
        interestCents: entry.lines.find(line => line.account === 'propertyInterest')?.debitCents ?? 0,
        amount: entry.lines.find(line => line.account === 'bank')?.creditCents,
      }));
      const expected = purchase && propertyInstallmentFromJournal(purchase.day, previous, event.day);
      requireStep(next.regularVat && event.orderId == null && event.loanId === garchingPurchaseTerms.loanId &&
        expected && event.id === expected.id && event.principalCents === expected.principalCents &&
        event.interestCents === expected.interestCents && event.amount === expected.amount &&
        event.principalCents <= -next.balances.propertyDebt,
      'Werkstattrate benötigt offenes Darlehen und Tilgungsbeleg.');
      requireFunds(next, event.amount);
      documentId = event.id;
      lines = [dr('propertyDebt', event.principalCents), dr('propertyInterest', event.interestCents), cr('bank', event.amount)];
    } else if (event.kind === 'owner-draw') {
      const expected = ownerDrawEffect(next, event.day, event.selectionCents);
      requireStep(expected && event.orderId == null && event.invoiceId === undefined &&
        event.id === expected.id && event.amount === expected.amount,
      'Privatentnahme benötigt das gedeckte Guthaben des Einzelunternehmens und einen offenen Monat.');
      documentId = event.id;
      lines = ownerDrawLines(event.amount);
    } else if (event.kind === 'marketing-expense') {
      requireStep(event.orderId == null && (event.campaignId === undefined || key(event.campaignId)),
        'Marketingaufwand benötigt einen betrieblichen Kampagnenbeleg ohne Auftragszuordnung.');
      requireFunds(next, event.amount);
      lines = [dr('marketingExpense', event.amount), cr('bank', event.amount)];
      documentId = event.campaignId ?? null;
    } else if (event.kind === 'company-private-machine-purchase') {
      requireStep(next.entityId && event.entityId === next.entityId && event.orderId == null && key(event.assetId),
        'Der Kaufbeleg muss zum Gesellschaftskonto gehören.');
      requireFunds(next, event.amount);
      documentId = event.assetId;
      lines = [dr('machineAssets', event.amount), cr('bank', event.amount)];
    } else if (event.kind === 'workplace-tool-purchase') {
      const item = workplaceEquipment.find(row => row.id === event.catalogId);
      requireStep(next.regularVat && event.orderId == null && key(event.assetId) && event.id === 'KAUF:' + event.assetId &&
        item && event.amount === item.price * 100, 'Werkzeugkauf benötigt einen passenden Katalog- und Anlagenbeleg.');
      const tax = taxCents(event.amount);
      const gross = checkedAdd(event.amount, tax);
      requireFunds(next, gross);
      documentId = event.assetId;
      if (event.amount > 80000) {
        next.workplaceAssets = { ...next.workplaceAssets, [documentId]: { id: documentId, day: event.day,
          netCents: event.amount, lifeMonths: item.usefulLifeYears * 12 } };
      }
      lines = [dr(event.amount <= 80000 ? 'workplaceExpense' : 'workplaceAssets', event.amount),
        dr('inputVat', tax), cr('bank', gross)];
    } else if (event.kind === 'workplace-tool-depreciation') {
      const asset = key(event.assetId) && next.workplaceAssets?.[event.assetId];
      const expected = asset && toolDepreciation(asset, event.day);
      requireStep(next.regularVat && event.orderId == null && expected?.id === event.id && expected.amount === event.amount &&
        isoDay(event.day + 1).endsWith('-01') && next.balances.workplaceAssets >= event.amount,
      'Werkzeugabschreibung benötigt Anlagenbeleg und passenden Monatsplan.');
      documentId = event.assetId;
      lines = [dr('workplaceDepreciation', event.amount), cr('workplaceAssets', event.amount)];
    } else if (event.kind === 'workplace-tool-rental') {
      requireStep(next.regularVat && key(event.orderId) && key(event.assetId) && event.assetId.startsWith('WERKZEUGMIETE-' + event.orderId + '-') &&
        /^[1-9]\d*$/.test(event.assetId.slice(('WERKZEUGMIETE-' + event.orderId + '-').length)) &&
        event.id === event.assetId + ':miete' &&
        Object.values(toolRentalCatalog).some(tool => [tool.rateCents, 3 * tool.rateCents].includes(event.amount)),
      'Werkzeugmiete benötigt einen Auftragsbezug und einen gültigen Tarif.');
      const tax = taxCents(event.amount);
      const gross = checkedAdd(event.amount, tax);
      requireFunds(next, gross);
      documentId = event.assetId;
      lines = [dr('toolRentalExpense', event.amount), dr('inputVat', tax), cr('bank', gross)];
    } else if (event.kind === 'machine-option-credit-draw') {
      const profile = compactMillLease.optionAsset;
      const following = effects[index + 1];
      requireStep(next.regularVat && event.orderId == null && event.id === 'AUSZAHLUNG-CNC-OPTION' &&
        event.invoiceId === profile.invoiceId && event.assetId === profile.id &&
        event.amount === profile.grossCents - next.balances.bank && next.balances.machineDebt === 0 &&
        following?.id === profile.invoiceId && following.kind === 'machine-purchase' && following.day === event.day,
      'Investitionskredit benötigt den exakten Fehlbetrag und den nachfolgenden Optionskauf.');
      documentId = event.invoiceId;
      lines = [dr('bank', event.amount), cr('machineDebt', event.amount)];
    } else if (event.kind === 'machine-purchase') {
      const profile = event.id === compactMillLease.optionAsset.invoiceId ? compactMillLease.optionAsset : compactMill;
      requireStep(next.regularVat && event.orderId == null && event.assetId === profile.id &&
        event.id === profile.invoiceId && event.amount === profile.netCents &&
        !Object.hasOwn(next.sourceIds, compactMill.invoiceId) &&
        !Object.hasOwn(next.sourceIds, compactMillLease.optionAsset.invoiceId), 'Maschinenkauf benötigt den eindeutigen Anlagenbeleg.');
      if (profile === compactMillLease.optionAsset) {
        const monthly = next.journal.filter(entry => entry.kind === 'operating-cost' && entry.id.startsWith('CNC-LEASING:'));
        requireStep(Object.hasOwn(next.sourceIds, 'CNC-LEASING-INSTALLATION') &&
          monthly.length === compactMillLease.months && event.day === Math.max(monthly.at(-1).day + 1,
            leasePeriods(next.journal.find(entry => entry.id === 'CNC-LEASING-INSTALLATION').day).at(-1).dueDay),
        'Optionskauf benötigt den vollständigen Leasingbeleg und die abgelaufene Grundmietzeit.');
      }
      const financed = event.financedCents ?? 0;
      requireStep(unsigned(financed) && (profile === compactMill || financed === 0) && financed <= profile.grossCents &&
        (financed === 0 || financed === profile.grossCents - next.balances.bank), 'Finanzierung benötigt den exakten Fehlbetrag.');
      requireFunds(next, profile.grossCents - financed);
      documentId = event.assetId;
      lines = [dr('machineAssets', event.amount), dr('inputVat', profile.vatCents),
        cr('bank', profile.grossCents - financed), cr('machineDebt', financed)];
    } else if (event.kind === 'machine-installment') {
      requireStep(next.regularVat && event.orderId == null && event.assetId === compactMill.id &&
        positive(event.principalCents) && event.principalCents <= event.amount && event.principalCents <= -next.balances.machineDebt,
        'CNC-Rate benötigt Tilgung, Zinsbetrag und eine offene Maschinenschuld.');
      requireFunds(next, event.amount);
      documentId = event.assetId;
      lines = [dr('machineDebt', event.principalCents), dr('machineInterest', event.amount - event.principalCents), cr('bank', event.amount)];
    } else if (event.kind === 'machine-early-payoff') {
      requireStep(next.regularVat && event.orderId == null && event.assetId === compactMill.id &&
        event.amount === -next.balances.machineDebt, 'CNC-Ablösung benötigt die vollständige offene Restschuld.');
      requireFunds(next, event.amount);
      documentId = event.assetId;
      lines = [dr('machineDebt', event.amount), cr('bank', event.amount)];
    } else if (event.kind === 'machine-depreciation') {
      const purchase = next.journal.find(entry => entry.id === compactMill.invoiceId || entry.id === compactMillLease.optionAsset.invoiceId);
      const expected = machineDepreciation(purchase, event.day);
      requireStep(next.regularVat && event.orderId == null && event.assetId === compactMill.id &&
        expected?.id === event.id && expected.amount === event.amount && next.balances.machineAssets >= event.amount &&
        isoDay(event.day + 1).endsWith('-01'), 'Abschreibung benötigt Anlage, offenen Monatsabschluss und den exakten Planbetrag.');
      documentId = event.assetId;
      lines = [dr('machineDepreciation', event.amount), cr('machineAssets', event.amount)];
    } else if (event.kind === 'license-invoice') {
      const { id, licenseId, invoiceId, amount, day, validThroughDay } = event;
      requireStep(next.regularVat && event.orderId == null && licenseId === manufacturingLicenseId &&
        id === 'LIZ-RE:' + licenseId && amount === manufacturingLicenseNetCents &&
        validThroughDay === day + 6 && isoDay(validThroughDay).slice(0, 7) === date.slice(0, 7),
      'Lizenzrechnung benötigt den freigegebenen befristeten Inlandsfall in einer offenen Periode.');
      const gross = checkedAdd(amount, taxCents(amount));
      next.overhead[id] = { id, title: labels.licenseExpense, amount: gross, day, paidDay: null,
        license: { licenseId, sourceId: manufacturingLicenseSource, invoiceId, validThroughDay, netCents: amount } };
      documentId = invoiceId;
      lines = licenseInvoiceLines(amount);
    } else if (event.kind === 'operating-cost') {
      requireStep(next.regularVat && Object.hasOwn(operatingAccounts, event.category) && event.orderId == null, 'Ungültiger Betriebskostenbeleg.');
      const installation = event.category === 'lease-installation';
      const leaseRate = event.category === 'lease-rate';
      if (installation || leaseRate) {
        requireStep(event.amount === (installation ? compactMillLease.installationNetCents : compactMillLease.monthlyNetCents) &&
          event.id === (installation ? 'CNC-LEASING-INSTALLATION' : 'CNC-LEASING:' + date.slice(0, 7)),
        'CNC-Leasing benötigt den vereinbarten Installations- oder Monatsbeleg.');
        if (installation) {
          requireStep(date.endsWith('-01'), 'CNC-Leasing beginnt am Monatsersten.');
          requireFunds(next, event.amount + taxCents(event.amount));
        } else {
          const start = next.journal.find(entry => entry.id === 'CNC-LEASING-INSTALLATION');
          const billed = next.journal.filter(entry => entry.kind === 'operating-cost' && entry.id.startsWith('CNC-LEASING:')).length;
          requireStep(start && leasePeriods(start.day)[billed]?.day === event.day,
            'CNC-Leasing benötigt den nächsten Monatsendbeleg der Grundmietzeit.');
        }
      }
      if (event.category === 'training') requireFunds(next, event.amount);
      if (event.category === 'apprentice-wage') {
        requireStep(event.contractId === 'AZ-V13-01' && event.id === 'AZ-VERGUETUNG:' + date.slice(0, 7) &&
          isApprenticePayday(event.day) && [120_000, 130_000].includes(event.amount),
        'Ausbildungsvergütung benötigt den passenden Modellvertrag und Monatsbeleg.');
        documentId = event.contractId;
      }
      if (event.layoutId !== undefined) {
        requireStep(event.category === 'premises' && key(event.layoutId), 'Flächenbezug gehört zu einem gültigen Mietbeleg.');
        documentId = event.layoutId;
      }
      const inputVat = event.category === 'agency' || installation || leaseRate ? taxCents(event.amount) : 0;
      const gross = checkedAdd(event.amount, inputVat);
      const open = leaseRate || next.balances.bank < gross;
      if (open) next.overhead[event.id] = { id: event.id, title: labels[operatingAccounts[event.category]],
        amount: gross, day: event.day, paidDay: null };
      lines = [dr(operatingAccounts[event.category], event.amount), dr('inputVat', inputVat),
        cr(open ? 'overheadPayable' : 'bank', gross)];
    } else if (event.kind === 'manufacturing-adjustment') {
      const order = Object.hasOwn(next.orders, event.orderId) ? { ...next.orders[event.orderId] } : null;
      const source = next.journal.find(entry => entry.id === event.sourceId && ['operating-cost', 'machine-depreciation'].includes(entry.kind));
      const expense = source?.lines.find(line =>
        ['premisesRent', 'personnelExpense', 'machineRent', 'machineDepreciation'].includes(line.account) && line.debitCents > 0);
      const month = source && next.months.find(row => row.period === source.date.slice(0, 7));
      const allocation = month?.costReport?.manufacturingPreview.find(row =>
        row.orderId === event.orderId && row.sourceId === source.id &&
        row.kind === 'manufacturing' && !row.reviewRequired);
      requireStep(next.regularVat && order?.receipt && order.receipt.inventoryKind !== 'resale-goods' && expense && allocation?.cents === event.amount &&
        event.id === 'HK:' + source.id + ':' + event.orderId, 'Umbuchung benötigt den exakten belegten Anteil eines abgeschlossenen Fertigungsauftrags.');
      const alreadyAllocated = sum(next.journal.filter(entry => entry.kind === event.kind && entry.documentId === source.id)
        .flatMap(entry => entry.lines.filter(line => line.account === expense.account).map(line => line.creditCents)));
      requireStep(checkedAdd(alreadyAllocated, event.amount) <= expense.debitCents, 'Umbuchung überschreitet den ursprünglichen Kostenbeleg.');
      if (!order.customerInvoice && !order.warrantyReplacement) order.additionalCostCents = checkedAdd(order.additionalCostCents ?? 0, event.amount);
      next.orders[event.orderId] = order;
      documentId = source.id;
      const destination = order.warrantyReplacement ? 'warrantyExpense' :
        order.customerInvoice ? 'cogs' : order.production ? 'finished' : 'wip';
      lines = [dr(destination, event.amount), cr(expense.account, event.amount)];
    } else if (event.kind === 'operating-payment') {
      const row = Object.hasOwn(next.overhead, event.invoiceId) ? next.overhead[event.invoiceId] : null;
      requireStep(next.regularVat && row && row.paidDay === null && row.amount === event.amount && event.orderId == null,
        'Zahlung benötigt genau den offenen Betriebskostenbeleg.');
      requireFunds(next, event.amount);
      next.overhead[row.id] = { ...row, paidDay: event.day };
      documentId = row.id;
      lines = [dr('overheadPayable', event.amount), cr('bank', event.amount)];
    } else if (event.kind === 'vat-refund-approval' || event.kind === 'vat-refund') {
      const row = vatReturns(next).find(item => item.period === event.period);
      requireStep(row && !row.paidDate && -row.payableCents === event.amount, 'Vorsteuerüberschuss fehlt oder wurde bereits ausgeglichen.');
      if (event.kind === 'vat-refund-approval') {
        requireStep(!row.approvedDate, 'Die Zustimmung zur Erstattung ist bereits erfasst.');
        lines = [];
      } else {
        requireStep(row.approvedDate, 'Zustimmung zur Erstattung fehlt.');
        const output = row.outputCents < 0 ? cr('outputVat', -row.outputCents) : dr('outputVat', row.outputCents);
        lines = [output, dr('bank', event.amount), cr('inputVat', row.inputCents)];
      }
      documentId = 'UStVA-' + event.period;
    } else if (event.kind === 'vat-payment') {
      const row = vatReturns(next).find(item => item.period === event.period);
      requireStep(row && !row.paidDate && row.payableCents === event.amount, 'Fällige offene Umsatzsteuerperiode fehlt.');
      requireFunds(next, event.amount);
      lines = [dr('outputVat', row.outputCents), cr('inputVat', row.inputCents), cr('bank', event.amount)];
      documentId = 'UStVA-' + event.period;
    } else if (event.kind === 'tax-payment') {
      requireStep(!next.regularVat, 'SimTAX ist im Regelsteuerprofil unzulässig.');
      const input = next.balances.inputSimTax;
      const output = -next.balances.outputSimTax;
      requireStep(output - input === event.amount, 'Ausgleich erfordert den gesamten positiven SimTAX-Saldo.');
      requireFunds(next, event.amount);
      lines = [dr('outputSimTax', output), cr('inputSimTax', input), cr('bank', event.amount)];
    } else if (event.kind === 'credit-draw' || event.kind === 'credit-repayment' || interestKinds.has(event.kind)) {
      lines = creditPosting(next, event, effects[index - 1], effects[index + 1]);
      documentId = event.invoiceId ?? null;
    } else if (event.kind === 'license-grant-invoice' || event.kind === 'license-grant-payment') {
      const order = { ...next.orders[event.orderId] };
      lines = grantPosting(next, event, order);
      documentId = event.invoiceId;
      next.orders[event.orderId] = order;
    } else {
      const order = Object.hasOwn(next.orders, event.orderId) ? { ...next.orders[event.orderId] } : {};
      lines = orderPosting(next, event, order);
      if (event.kind === 'taxable-performance') documentId = event.performanceId;
      if (event.kind === 'warranty-replacement-delivered') documentId = event.proofId;
      if (event.kind === 'customer-withdrawal-refund') documentId = order.customerWithdrawal.invoiceId;
      if (advances.has(event.kind)) documentId = event.invoiceId;
      if (event.kind === 'supplier-payment' || event.kind === 'supplier-invoice') documentId = order.supplierInvoice.documentId;
      if (event.kind === 'customer-payment' || event.kind === 'customer-invoice' || event.kind === 'export-payment' ||
          event.kind === 'export-invoice' || event.kind === 'customer-final-default' || receivableAdjustments.has(event.kind)) documentId = order.customerInvoice.documentId;
      Object.defineProperty(next.orders, event.orderId, { value: order, enumerable: true, writable: true, configurable: true });
    }
    const entry = posting(event.id, event.kind, event.day, event.orderId ?? null, lines, documentId);
    if (event.kind === 'owner-draw' && event.selectionCents !== undefined) entry.selectionCents = event.selectionCents;
    addPosting(next.balances, entry);
    next.journal.push(entry);
    if (invoiceKey) next.invoiceDocumentIds[invoiceKey] = event.orderId ?? null;
    if (movementId) next.receiptMovementIds[movementId] = event.id;
    Object.defineProperty(next.sourceIds, event.id, { value: true, enumerable: true, writable: true, configurable: true });
    next.lastDay = event.day;
  }
  return next;
}

function nextCalendarMonth(period) {
  const date = new Date(period + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 7);
}

function closingTotals(ledger, period) {
  const balances = zeroBalances();
  const monthMovements = zeroBalances();
  const overheadOpen = new Map();
  const ar = new Map(), ap = new Map();
  const openAdvances = { supplier: new Map(), customer: new Map() };
  const invoiceKeys = new Set();
  const movementKeys = new Set();
  let totalDebit = 0, totalCredit = 0;
  let bankOpening = 0;
  let simTaxDefaultCorrection = 0;
  for (const entry of ledger.journal) {
    const month = entry.date.slice(0, 7);
    if (month > period) break;
    addPosting(balances, entry);
    if (month === period && entry.kind !== 'opening') {
      addPosting(monthMovements, entry);
      let debit = 0;
      let credit = 0;
      for (const line of entry.lines) {
        debit = checkedAdd(debit, line.debitCents);
        credit = checkedAdd(credit, line.creditCents);
      }
      totalDebit = checkedAdd(totalDebit, debit);
      totalCredit = checkedAdd(totalCredit, credit);
    }
    if (month < period || entry.kind === 'opening') {
      let bankMovement = 0;
      for (const line of entry.lines) {
        if (line.account === 'bank') bankMovement = checkedAdd(bankMovement, line.debitCents - line.creditCents);
      }
      bankOpening = checkedAdd(bankOpening, bankMovement);
    }

    if (['stock-receipt', 'stock-invoice', 'stock-payment'].includes(entry.kind)) {
      const receipt = entry.kind === 'stock-receipt';
      const proof = Object.values(ledger.stockInvoices ?? {}).find(row =>
        (receipt ? row.receiptId : row.invoiceId) === entry.documentId);
      const payment = ledger.stockPayments?.[proof?.invoiceId];
      const paid = entry.kind === 'stock-payment';
      const sourceDay = paid ? payment?.day : proof?.day;
      requireStep(isPostedStockInvoice(proof) && sourceDay === entry.day && ledger.sourceIds[entry.id] &&
        JSON.stringify(entry) === JSON.stringify(stockEntry(proof, entry.kind, sourceDay)),
      'Vorratsbuchung stimmt nicht mit dem Modellbeleg überein.');
      const invoiceKey = 'supplier-invoice:' + proof.invoiceId;
      if (receipt) {
        requireStep(!movementKeys.has(proof.receiptId) && ledger.receiptMovementIds[proof.receiptId] === entry.id,
          'Vorratseingang ist nicht eindeutig.');
        movementKeys.add(proof.receiptId);
      } else if (!paid) {
        requireStep(movementKeys.has(proof.receiptId) && !invoiceKeys.has(invoiceKey) &&
          ledger.invoiceDocumentIds[invoiceKey] === proof.purchaseId, 'Vorratsrechnung stimmt nicht mit dem Eingang ab.');
        invoiceKeys.add(invoiceKey);
        ap.set(proof, proof.grossCents);
      } else {
        requireStep(payment.invoiceId === proof.invoiceId && payment.grossCents === ap.get(proof),
          'Vorratszahlung stimmt nicht mit dem offenen Posten ab.');
        ap.delete(proof);
      }
    }

    if (entry.kind === 'purchase-receipt' && entry.documentId !== null) {
      const expected = 'L-' + entry.orderId + '-receipt';
      const source = ledger.orders[entry.orderId]?.receipt;
      if (movementKeys.has(entry.documentId) || entry.documentId !== expected || source?.id !== entry.id ||
          source.movementId !== entry.documentId || ledger.receiptMovementIds[entry.documentId] !== entry.id) {
        fail('Wareneingang und Lagerbewegung stimmen im Finanzjournal nicht ab.');
      }
      movementKeys.add(entry.documentId);
    }

    if (entry.kind === 'taxable-performance') {
      const order = ledger.orders[entry.orderId];
      if (order?.resaleSale) {
        const proof = order.taxablePerformance;
        const vat = taxCents(proof?.netCents ?? 0);
        const expected = [dr('unbilledVat', vat), cr('outputVat', vat)].filter(line => line.debitCents || line.creditCents);
        if (proof?.id !== entry.id || proof.day !== entry.day || entry.documentId !== order.resaleSale.performanceId ||
            order.resaleSale.performanceDay !== entry.day ||
            JSON.stringify(entry.lines) !== JSON.stringify(expected)) {
          fail('Wiederverkaufs-Leistungsbeleg stimmt nicht mit Versand und Umsatzsteuerjournal ab.');
        }
      }
    }

    if (entry.kind === 'customer-invoice') {
      const order = ledger.orders[entry.orderId];
      const invoice = order?.customerInvoice;
      if (invoice?.resaleSource) {
        const source = ledger.orders[invoice.resaleSource.supplierOrderId];
        const receipt = source?.receipt;
        const sale = order.resaleSale;
        const vat = invoice.taxCents;
        const cost = receipt?.netCents;
        const expected = [dr('receivable', invoice.grossCents), cr('revenue', invoice.netCents),
          cr('unbilledVat', vat), dr('cogs', cost ?? 0), cr('finished', cost ?? 0)]
          .filter(line => line.debitCents || line.creditCents);
        if (invoice.id !== entry.id || invoice.day !== entry.day || invoice.documentId !== entry.documentId ||
            invoice.cogsCents !== cost || receipt?.id !== invoice.resaleSource.receiptId ||
            source.supplierInvoice?.documentId !== invoice.resaleSource.supplierInvoiceId ||
            receipt.soldByOrderId !== entry.orderId || receipt.soldByInvoiceId !== invoice.documentId ||
            receipt.reservedForOrder !== entry.orderId || sale?.invoiceId !== invoice.documentId ||
            sale.supplierOrderId !== invoice.resaleSource.supplierOrderId ||
            sale.receiptId !== invoice.resaleSource.receiptId ||
            sale.supplierInvoiceId !== invoice.resaleSource.supplierInvoiceId ||
            JSON.stringify(entry.lines) !== JSON.stringify(expected)) {
          fail('Wiederverkaufsrechnung, Wareneingang und COGS stimmen nicht miteinander ab.');
        }
      }
    }

    if (entry.kind === 'production-cost' && ledger.stockAllocations) {
      const allocation = stockAllocation(ledger, entry.orderId);
      const source = ledger.orders[entry.orderId]?.production;
      if (allocation || source?.stockAllocationId !== undefined) {
        checkStockConsumption(ledger, allocation, source?.stockAllocationId, source?.materialCents, entry.day);
        requireStep(entry.documentId && !ledger.orders[entry.orderId].receipt &&
          allocation.lots.every(lot => invoiceKeys.has('supplier-invoice:' + lot.invoiceId)),
        'Vorratsverbrauch stimmt nicht mit den Rechnungsquellen ab.');
      }
    }
    if (entry.kind === 'production-cost' && entry.documentId !== null) {
      const source = ledger.orders[entry.orderId]?.production;
      const materialCredit = sum(entry.lines.filter(line => line.account === 'material').map(line => line.creditCents));
      if (movementKeys.has(entry.documentId) || entry.documentId !== 'L-' + entry.orderId + '-consume' ||
          source?.id !== entry.id || source.movementId !== entry.documentId ||
          source.materialCents !== materialCredit || ledger.receiptMovementIds[entry.documentId] !== entry.id) {
        fail('Materialentnahme und Herstellkosten stimmen im Finanzjournal nicht ab.');
      }
      movementKeys.add(entry.documentId);
    }

    if (entry.kind === 'warranty-replacement-delivered') {
      const order = ledger.orders[entry.orderId];
      const replacement = order?.warrantyReplacement;
      const original = replacement ? ledger.orders[replacement.originalOrderId] : null;
      if (!replacement || replacement.id !== entry.id || replacement.proofId !== entry.documentId ||
          replacement.day !== entry.day || replacement.returnId !== 'RT-' + replacement.originalOrderId ||
          replacement.proofId !== 'LE-' + entry.orderId || entry.id !== 'WARRANTY:' + entry.documentId ||
          ledger.warrantyReturnIds?.[replacement.returnId] !== entry.id || !paidDomesticInvoice(original, entry.day) ||
          replacement.costCents !== checkedAdd(order.production.totalCents, order.additionalCostCents ?? 0) ||
          JSON.stringify(entry.lines) !== JSON.stringify(warrantyLines(replacement.costCents))) {
        fail('Ersatzaufwand stimmt nicht mit ursprünglichem Auftrag, Rücknahme und Ersatzlieferung ab.');
      }
    }

    if (entry.kind === 'customer-final-default') {
      const order = ledger.orders[entry.orderId];
      const invoice = order?.customerInvoice;
      const writeOff = order?.customerDefault;
      const expectedLines = invoice ? [
        dr('receivableLoss', invoice.grossCents), cr('receivable', invoice.grossCents),
        dr('outputSimTax', invoice.taxCents), cr('receivableLoss', invoice.taxCents),
      ].filter(line => line.debitCents || line.creditCents) : [];
      if (writeOff?.id !== entry.id || writeOff.invoiceId !== invoice?.id || order.customerPayment ||
          entry.documentId !== invoice.documentId || entry.day !== invoice.terminalDay || entry.day !== writeOff.day ||
          ar.get(entry.orderId) !== writeOff.grossCents || writeOff.grossCents !== invoice.grossCents ||
          writeOff.lossNetCents !== invoice.netCents || writeOff.simTaxCorrectionCents !== -invoice.taxCents ||
          JSON.stringify(entry.lines) !== JSON.stringify(expectedLines)) {
        fail('Forderungsausfall und ursprünglicher SimTAX-Beleg stimmen im Nebenbuch nicht ab.');
      }
      ar.delete(entry.orderId);
      if (month === period) simTaxDefaultCorrection = checkedAdd(simTaxDefaultCorrection, writeOff.simTaxCorrectionCents);
    }

    if (receivableAdjustments.has(entry.kind)) {
      const order = ledger.orders[entry.orderId];
      const row = order?.receivableAdjustments?.find(item => item.id === entry.id);
      if (!row || row.kind !== entry.kind || row.day !== entry.day || row.invoiceId !== entry.documentId ||
          ledger.receivableProofIds?.[row.proofId] !== entry.id ||
          JSON.stringify(entry.lines) !== JSON.stringify(adjustmentLines(row).filter(line => line.debitCents || line.creditCents))) {
        fail('Forderungsbuchung stimmt nicht mit Rechnungs- und Nachweisbeleg ab.');
      }
      if (row.kind !== 'customer-recovery') {
        const open = ar.get(entry.orderId);
        if (!open || row.grossCents > open) fail('Forderungsbuchung übersteigt den offenen Posten.');
        if (row.grossCents === open) ar.delete(entry.orderId);
        else ar.set(entry.orderId, open - row.grossCents);
      }
    }

    if (entry.kind === 'owner-draw') {
      const amount = entry.lines.find(line => line.account === 'bank')?.creditCents;
      const reconstructBank = unsigned(amount) ? checkedAdd(balances.bank, amount) : 0;
      const maximum = availableForOwnerDraw({ ...balances, bank: reconstructBank });
      if (!ledger.regularVat || ledger.entityId || entry.orderId !== null || !positive(amount) ||
          entry.id !== 'PRIVATENTNAHME:' + month || entry.documentId !== entry.id ||
          amount > maximum || amount !== (entry.selectionCents === undefined ? maximum : entry.selectionCents) ||
          JSON.stringify(entry.lines) !== JSON.stringify(ownerDrawLines(amount))) {
        fail('Privatentnahme stimmt nicht mit Geschäftsguthaben, Monatsbeleg und Eigenkapital ab.');
      }
    }

    if (entry.kind === 'license-invoice') {
      const original = ledger.overhead[entry.id];
      const license = original?.license;
      const invoiceKey = 'supplier-invoice:' + entry.documentId;
      if (!license || license.licenseId !== manufacturingLicenseId || entry.id !== 'LIZ-RE:' + license.licenseId ||
          license.sourceId !== manufacturingLicenseSource || license.invoiceId !== entry.documentId || license.validThroughDay !== entry.day + 6 ||
          isoDay(license.validThroughDay).slice(0, 7) !== month || original.day !== entry.day ||
          ledger.invoiceDocumentIds[invoiceKey] !== null || invoiceKeys.has(invoiceKey) ||
          license.netCents !== manufacturingLicenseNetCents ||
          original.amount !== checkedAdd(license.netCents, taxCents(license.netCents)) || overheadOpen.has(entry.id) ||
          JSON.stringify(entry.lines) !== JSON.stringify(licenseInvoiceLines(license.netCents))) {
        fail('Lizenzrechnung stimmt nicht mit Vorsteuer, offenem Posten und Nutzungsperiode ab.');
      }
      invoiceKeys.add(invoiceKey);
      overheadOpen.set(entry.id, original.amount);
    } else if (entry.kind === 'operating-cost' || entry.kind === 'property-charge-invoice') {
      const line = entry.lines.find(row => row.account === 'overheadPayable');
      if (line) {
        const original = ledger.overhead[entry.id];
        if (!original || original.amount !== line.creditCents || original.day !== entry.day || overheadOpen.has(entry.id)) {
          fail('Offener Betriebskostenbeleg stimmt nicht mit dem Journal ab.');
        }
        overheadOpen.set(entry.id, original.amount);
      }
    } else if (entry.kind === 'operating-payment') {
      const original = ledger.overhead[entry.documentId];
      const amount = overheadOpen.get(entry.documentId);
      if (!original || original.paidDay !== entry.day || amount !== original.amount ||
          JSON.stringify(entry.lines) !== JSON.stringify([dr('overheadPayable', amount), cr('bank', amount)])) {
        fail('Betriebskostenzahlung stimmt nicht mit dem offenen Beleg ab.');
      }
      overheadOpen.delete(entry.documentId);
    }

    // Reconcile open items independently from the account totals using the source journal and exact invoice links.
    if (entry.kind === 'customer-withdrawal-refund') {
      const order = ledger.orders[entry.orderId];
      const refund = order?.customerWithdrawal;
      const invoice = order?.customerInvoice;
      if (!ledger.regularVat || !refund || !invoice || refund.id !== entry.id ||
          refund.day !== entry.day || refund.invoiceId !== entry.documentId ||
          invoice.documentId !== entry.documentId || order.customerPayment?.grossCents !== refund.grossCents ||
          refund.grossCents !== invoice.grossCents || refund.units !== order.production?.units ||
          JSON.stringify(entry.lines) !== JSON.stringify([
            dr('revenue', invoice.netCents), dr('outputVat', invoice.taxCents), cr('bank', invoice.grossCents),
          ].filter(line => line.debitCents || line.creditCents))) {
        fail('Rückgewähr stimmt nicht mit Rechnungsbeleg, vollständiger Zahlung und Rücknahmemenge ab.');
      }
    }
    const bookKind = ['export-invoice', 'license-grant-invoice'].includes(entry.kind) ? 'customer-invoice' :
      ['export-payment', 'license-grant-payment'].includes(entry.kind) ? 'customer-payment' : entry.kind;
    if (['license-grant-invoice', 'license-grant-payment'].includes(entry.kind) &&
        !validateGrantJournalEntry(entry, ledger.orders[entry.orderId])) {
      fail('Lizenzbeleg stimmt nicht mit Modelllaufzeit, Rechnung und Zahlung ab.');
    }
    if (entry.kind === 'export-invoice' || entry.kind === 'export-payment') {
      const order = ledger.orders[entry.orderId];
      const invoice = order?.customerInvoice;
      if (invoice?.currency !== 'CHF' || invoice.taxCents !== 0 || invoice.units !== order.production?.units ||
          invoice.proofId !== 'AV-CH-' + entry.orderId || ledger.exportProofIds?.[invoice.proofId] !== invoice.id ||
          !positive(invoice.chfCents) || chfToEur(invoice.chfCents, 105) !== invoice.grossCents ||
          invoice.netCents !== invoice.grossCents || invoice.performanceDay < order.production?.day ||
          invoice.performanceDay > invoice.day || isoDay(invoice.performanceDay).slice(0, 7) !== isoDay(invoice.day).slice(0, 7)) {
        fail('Ausfuhrrechnung stimmt nicht mit Ware, Währung und Nachweis ab.');
      }
      const payment = order.customerPayment;
      if (entry.kind === 'export-payment' && (payment?.day !== entry.day || payment.day !== invoice.terminalDay ||
          payment.chfCents !== invoice.chfCents ||
          chfToEur(invoice.chfCents, bankRate(entry.day)) !== payment.amountCents)) {
        fail('CHF-Zahlung stimmt nicht mit Rechnung, Kurs und Zahlungstag ab.');
      }
      const lines = entry.kind === 'export-invoice' ? exportInvoiceLines(invoice) : exportPaymentLines(invoice, payment.amountCents);
      if (JSON.stringify(entry.lines) !== JSON.stringify(lines.filter(line => line.debitCents || line.creditCents))) {
        fail('Ausfuhrbeleg stimmt nicht mit den Buchungszeilen ab.');
      }
    }
    for (const [family, book] of [['supplier', ap], ['customer', ar]]) {
      const order = ledger.orders[entry.orderId];
      const invoice = order?.[family + 'Invoice'];
      const payment = order?.[family + 'Payment'];
      if (entry.kind === family + '-prepayment') {
        const advance = order?.[family + 'Advance'];
        if (!advance || advance.id !== entry.id || advance.invoiceId !== entry.documentId ||
            openAdvances[family].has(entry.orderId)) fail('Vorauszahlungsbeleg stimmt nicht mit dem Nebenbuch ab.');
        openAdvances[family].set(entry.orderId, advance);
      } else if (bookKind === family + '-invoice') {
        const invoiceKey = bookKind + ':' + entry.documentId;
        if (invoiceKeys.has(invoiceKey)) fail('Nebenbuch enthält eine doppelte Rechnungskennung.');
        invoiceKeys.add(invoiceKey);
        if (invoice?.id !== entry.id || !key(entry.documentId) || entry.documentId !== invoice.documentId || book.has(entry.orderId) ||
            ledger.invoiceDocumentIds[invoiceKey] !== entry.orderId) {
          fail('Nebenbuch enthält keine eindeutige offene Rechnung.');
        }
        if (invoice.advanceId) {
          const advance = openAdvances[family].get(entry.orderId);
          if (advance?.invoiceId !== invoice.advanceId || advance.netCents !== invoice.netCents) {
            fail('Endrechnung stimmt nicht mit der offenen Vorauszahlung ab.');
          }
          openAdvances[family].delete(entry.orderId);
        } else book.set(entry.orderId, invoice.grossCents);
      } else if (bookKind === family + '-payment') {
        if (payment?.id !== entry.id || payment.invoiceId !== invoice?.id || entry.documentId !== invoice?.documentId ||
            book.get(entry.orderId) !== payment.grossCents) {
          fail('Nebenbuchzahlung stimmt nicht mit offener Rechnung überein.');
        }
        book.delete(entry.orderId);
      }
    }
  }
  const bankClosing = balances.bank;
  const accountsReceivable = sum([...ar.values()]);
  const accountsPayable = sum([...ap.values()]);
  if (isoDay(ledger.lastDay).slice(0, 7) <= period) {
    const orders = Object.values(ledger.orders);
    const expectedWip = sum(orders.filter(order => !order.production).map(order => order.additionalCostCents ?? 0));
    const ownFinished = sum(orders.filter(order => order.production && !order.customerInvoice && !order.warrantyReplacement)
      .map(order => checkedAdd(order.production.totalCents, order.additionalCostCents ?? 0)));
    const resaleFinished = sum(orders.filter(order => order.receipt?.inventoryKind === 'resale-goods' && !order.receipt.soldByOrderId)
      .map(order => order.receipt.netCents));
    const expectedFinished = checkedAdd(ownFinished, resaleFinished);
    if (expectedWip !== balances.wip || expectedFinished !== balances.finished) {
      fail('Auftragswerte stimmen nicht mit unfertigen und fertigen Erzeugnissen ab.');
    }
  }
  if (totalDebit !== totalCredit || sum(Object.values(balances)) !== 0 ||
      checkedAdd(bankOpening, monthMovements.bank) !== bankClosing ||
      accountsReceivable !== balances.receivable || accountsPayable !== -balances.payable ||
      sum([...openAdvances.supplier.values()].map(row => row.netCents)) !== (balances.supplierAdvance ?? 0) ||
      sum([...openAdvances.customer.values()].map(row => row.netCents)) !== -(balances.customerAdvance ?? 0) ||
      sum([...overheadOpen.values()]) !== -balances.overheadPayable ||
      (isoDay(ledger.lastDay).slice(0, 7) <= period && Object.keys(balances).some(account => balances[account] !== ledger.balances[account]))) {
    fail('Monatsabschluss stimmt bei Soll/Haben, Bank oder Nebenbuch nicht ab.');
  }
  return { period, totalDebitCents: totalDebit, totalCreditCents: totalCredit, bankOpeningCents: bankOpening,
    bankMovementCents: monthMovements.bank, bankClosingCents: bankClosing,
    receivableCents: accountsReceivable, payableCents: accountsPayable, inventoryCents: sum([balances.material, balances.wip, balances.finished]),
    ...(Object.hasOwn(balances, 'supplierAdvance') ? { supplierAdvanceCents: balances.supplierAdvance } : {}),
    ...(Object.hasOwn(balances, 'customerAdvance') ? { customerAdvanceCents: -balances.customerAdvance || 0 } : {}),
    materialCents: balances.material, wipCents: balances.wip, finishedCents: balances.finished,
    machineAssetCents: balances.machineAssets, machineDepreciationCents: monthMovements.machineDepreciation,
    simTaxCents: -balances.outputSimTax - balances.inputSimTax || 0,
    revenueCents: -checkedAdd(monthMovements.revenue, monthMovements.exportRevenue ?? 0) || 0,
    ...(Object.hasOwn(balances, 'exportRevenue') ? { exportRevenueCents: -monthMovements.exportRevenue || 0,
      fxGainCents: -monthMovements.fxGain || 0, fxLossCents: monthMovements.fxLoss ?? 0 } : {}),
    cogsCents: monthMovements.cogs,
    ...(Object.hasOwn(balances, 'warrantyExpense') ? { warrantyExpenseCents: monthMovements.warrantyExpense ?? 0 } : {}),
    ...(Object.hasOwn(balances, 'licenseExpense') ? { licenseExpenseCents: monthMovements.licenseExpense ?? 0 } : {}),
    ...(Object.hasOwn(balances, 'ownerDrawings') ? { ownerDrawingsCents: monthMovements.ownerDrawings ?? 0 } : {}),
    ...(monthMovements.apprenticeWage ? { apprenticeWageCents: monthMovements.apprenticeWage } : {}),
    marketingExpenseCents: monthMovements.marketingExpense,
    ...(monthMovements.businessSaleProceeds ? { businessSaleProceedsCents: -monthMovements.businessSaleProceeds } : {}),
    ...(monthMovements.workplaceExpense && ledger.journal.some(entry => entry.kind === 'business-transfer-purchase')
      ? { workplaceExpenseCents: monthMovements.workplaceExpense } : {}),
    ...(ledger.regularVat ? { premisesRentCents: monthMovements.premisesRent, machineRentCents: monthMovements.machineRent,
      trainingExpenseCents: monthMovements.trainingExpense, personnelExpenseCents: monthMovements.personnelExpense,
      agencyExpenseCents: monthMovements.agencyExpense, overheadPayableCents: -balances.overheadPayable || 0 } : {}),
    receivableLossCents: monthMovements.receivableLoss, simTaxDefaultCorrectionCents: simTaxDefaultCorrection,
    creditPrincipalCents: -balances.creditPrincipal || 0,
    creditInterestExpenseCents: monthMovements.creditInterestExpense,
    creditInterestIncomeCents: -monthMovements.creditInterestIncome || 0,
    balanceSheetCents: sum([balances.bank, balances.receivable, balances.material, balances.wip, balances.finished, balances.inputSimTax, Math.max(0, balances.outputSimTax), balances.inputVat, balances.unbilledVat, balances.machineAssets, balances.supplierAdvance ?? 0, balances.workplaceAssets ?? 0, balances.propertyLand, balances.propertyBuilding]),
    reconciliation: 'PASS' };
}

export function closeLedgerMonth(ledger, period) {
  const last = ledger.months.at(-1);
  const expected = last ? nextCalendarMonth(last.period) : ledger.journal[0].date.slice(0, 7);
  if (typeof period !== 'string' || !periodPattern.test(period) || period !== expected) {
    fail('Monatsabschluss muss einmalig und lückenlos erfolgen.');
  }
  return { ...ledger, months: [...ledger.months, closingTotals(ledger, period)] };
}

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
export const formatEuroCents = cents => euro.format(cents / 100);
const money = amount => formatEuroCents(amount || 0);

export function receivableStatus(ledger, orderId, day) {
  isoDay(day);
  const order = Object.hasOwn(ledger.orders, orderId) ? ledger.orders[orderId] : null;
  const invoice = order?.customerInvoice;
  if (!invoice || invoice.day > day) return null;
  const entries = order.receivableAdjustments?.filter(row => row.day <= day);
  if (entries?.length) {
    const paidCents = sum(entries.filter(row => row.kind === 'customer-part-payment').map(row => row.grossCents));
    const writtenOffCents = sum(entries.filter(row => row.kind === 'customer-write-off').map(row => row.grossCents));
    const recoveredCents = sum(entries.filter(row => row.kind === 'customer-recovery').map(row => row.grossCents));
    const outstandingCents = invoice.grossCents - paidCents - writtenOffCents;
    const status = outstandingCents ? (day < invoice.dueDay ? 'open' : day === invoice.dueDay ? 'due' : 'overdue') :
      writtenOffCents > recoveredCents ? 'defaulted' : 'paid';
    return { orderId, invoiceId: invoice.documentId, status, grossCents: invoice.grossCents, outstandingCents,
      paidCents, writtenOffCents, recoveredCents, dueDay: invoice.dueDay, terminalDay: invoice.terminalDay,
      outcomeDay: outstandingCents ? null : entries.at(-1).day };
  }
  if (invoice.advanceId) return { orderId, invoiceId: invoice.documentId, status: 'paid',
    grossCents: invoice.grossCents, outstandingCents: 0, dueDay: invoice.dueDay,
    terminalDay: invoice.terminalDay, outcomeDay: order.customerAdvance.day };
  const terminal = [order.customerPayment, order.customerDefault].find(row => row?.day <= day);
  const status = terminal ? (terminal === order.customerDefault ? 'defaulted' : 'paid') :
    day < invoice.dueDay ? 'open' : day === invoice.dueDay ? 'due' : 'overdue';
  return { orderId, invoiceId: invoice.documentId, status, grossCents: invoice.grossCents,
    outstandingCents: terminal ? 0 : invoice.grossCents,
    ...(invoice.currency === 'CHF' ? { currency: invoice.currency, chfCents: invoice.chfCents,
      outstandingChfCents: terminal ? 0 : invoice.chfCents, ...(terminal ? { paidEurCents: terminal.amountCents } : {}) } : {}),
    dueDay: invoice.dueDay,
    terminalDay: invoice.terminalDay, outcomeDay: terminal?.day ?? null };
}

export function vatReturns(ledger) {
  if (!ledger.regularVat) return [];
  const periods = new Map(ledger.months.map(({ period }) => [period, {
    period, outputCents: 0, inputCents: 0, paidDate: null,
  }]));
  for (const entry of ledger.journal) {
    if (entry.kind === 'vat-refund-approval') {
      periods.get(entry.documentId.slice(6)).approvedDate = entry.date;
      continue;
    }
    if (entry.kind === 'vat-payment' || entry.kind === 'vat-refund') {
      periods.get(entry.documentId.slice(6)).paidDate = entry.date;
      continue;
    }
    const row = periods.get(entry.date.slice(0, 7));
    if (!row) continue;
    for (const line of entry.lines) {
      if (line.account === 'outputVat') row.outputCents = checkedAdd(row.outputCents, line.creditCents - line.debitCents);
      if (line.account === 'inputVat') row.inputCents = checkedAdd(row.inputCents, line.debitCents - line.creditCents);
    }
  }
  return [...periods.values()].map(row => ({ ...row, payableCents: row.outputCents - row.inputCents }));
}

export function stockValuationNotice(close) {
  if (close.valuationStatus !== 'PENDING') return [];
  return ['Wertabschluss offen · Rechnung fehlte am Stichtag',
    ...close.pendingStockReceipts.map(row => isoDay(row.day) + ' · ' + row.units + ' ' + row.unit +
      ' ' + row.materialLabel + ' · Wareneingang ' + row.receiptId)];
}

export function ledgerView(ledger) {
  const { balances, journal, months } = ledger;
  const close = months.at(-1);
  return {
    title: 'Finanzen',
    summary: [
      'Bank ' + money(balances.bank) + ' · offene Forderungen ' + money(balances.receivable) +
        ' · offene Verbindlichkeiten ' + money(-balances.payable),
      'Rohmaterial ' + money(balances.material) + ' · unfertige Erzeugnisse ' + money(balances.wip) +
        ' · Fertigwaren ' + money(balances.finished),
      'Nettoerlöse ' + money(-checkedAdd(balances.revenue, balances.exportRevenue ?? 0)) +
        ' · Herstellkosten verkaufter Aufträge ' + money(balances.cogs) +
        ' · Fertigungslohn-Verrechnung ' + money(-balances.laborAccrual),
      ...(Object.hasOwn(balances, 'exportRevenue') ? ['Ausfuhrerlöse ' + money(-balances.exportRevenue) +
        ' · Kursgewinne ' + money(-balances.fxGain) + ' · Kursverluste ' + money(balances.fxLoss)] : []),
      ...(ledger.regularVat ? [
        'Umsatzsteuer · Ausgang ' + money(-balances.outputVat) + ', Vorsteuer ' + money(balances.inputVat),
      ] : [
        'SimTAX-Simulation · Ausgang ' + money(-balances.outputSimTax) + ', Eingang ' + money(balances.inputSimTax) +
          ', Saldo ' + money(-balances.outputSimTax - balances.inputSimTax),
      ]),
      ...(balances.ownerDrawings ? ['Privatentnahmen ' + money(balances.ownerDrawings) + ' · Eigenkapital wird gemindert'] : []),
      ...(balances.licenseExpense ? ['Lizenzaufwand ' + money(balances.licenseExpense)] : []),
      ...(balances.warrantyExpense ? ['Aufwand für Ersatzlieferungen ' + money(balances.warrantyExpense)] : []),
      ...(balances.marketingExpense ? ['Marketingaufwand ' + money(balances.marketingExpense)] : []),
      ...(balances.receivableLoss ? [(ledger.regularVat ? 'Forderungsausfall nach Umsatzsteuerkorrektur ' : 'Forderungsausfall nach SimTAX-Korrektur ') + money(balances.receivableLoss)] : []),
      ...(balances.creditPrincipal || balances.creditInterestExpense || balances.creditInterestIncome ?
        ['Gezogener Dispo ' + money(-balances.creditPrincipal) + ' · Zinsaufwand ' + money(balances.creditInterestExpense) +
          ' · Zinsertrag ' + money(-balances.creditInterestIncome)] : []),
      ...(close ? ['Monatsabschluss ' + close.period + ' · Soll/Haben ' + money(close.totalDebitCents) +
        ' · Banküberleitung ' + money(close.bankOpeningCents) + ' → ' + money(close.bankClosingCents) + ' · Konten abgeglichen'] : []),
      ...months.flatMap(month => stockValuationNotice(month).map(line => month.period + ' · ' + line)),
    ],
    evidence: journal.map(entry => ({ id: entry.id, kind: entry.kind, orderId: entry.orderId, documentId: entry.documentId,
      title: entry.kind + (entry.orderId ? ' · ' + entry.orderId : '') + (entry.documentId ? ' · ' + entry.documentId : ''),
      detail: entry.date + ' · ' + entry.lines.map(line => labels[line.account] + ' ' +
        (line.debitCents ? 'Soll ' + money(line.debitCents) : 'Haben ' + money(line.creditCents))).join(' · ') })),
    actions: [],
  };
}
