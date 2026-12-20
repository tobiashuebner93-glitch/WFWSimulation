import { decideV4OnlineDefault } from './v4-d0238-default-placement.js';
import { calculateV4InvoiceDueDate } from './v4-run-invoice-source.js';
import { parseStrictV4Json } from './v4-run-save.js';
import { projectV4SupplierJournal } from './v4-t0136-supplier-journal.js';
import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';
import { bindV4CustomerSale } from './v4-t0136-sales-handoff.js';

const closingDate = '2027-01-31';
const accounts = ['Bank', 'Rohmaterial', 'Unfertige Erzeugnisse', 'Fertigware', 'Forderungen',
  'Verbindlichkeiten', 'Eigenkapital', 'Umsatz', 'SimTAX', 'Herstellkosten des Umsatzes',
  'Übrige Gemeinkosten', 'Forderungsausfall'];
const stages = Object.freeze([
  'Material annehmen und Lieferantenrechnung erfassen',
  'Lieferantenrechnung bezahlen',
  'Material entnehmen und Werkstattkosten verrechnen',
  'Fertigung abschließen',
  'Ware liefern und Kundenrechnung erstellen',
  'Zahlungstag verarbeiten',
  'Januar abschließen',
]);

export { stages };

export const defaultCostInputs = Object.freeze({ poolCents: 2000, productionMinutes: 60, orderMinutes: 30 });

export function restoreAccountingCase(text) {
  const saved = parseStrictV4Json(text);
  if (saved?.version !== 'V4-ACCOUNTING-CASE-1' || !saved.costInputs) {
    throw new TypeError('Diese Datei enthält keinen gültigen Spielstand für die Rechnungswesenübung.');
  }
  const { step, scenario, costInputs: { poolCents, productionMinutes, orderMinutes } } = saved;
  const costInputs = { poolCents, productionMinutes, orderMinutes };
  projectAccountingCase(step, scenario, costInputs);
  return { step, scenario, costInputs };
}

export function projectAccountingCase(step, scenario, costInputs = defaultCostInputs, { receiptOnly = false, shipmentOnly = false } = {}) {
  if (!Number.isInteger(step) || step < 0 || step > stages.length
    || !['payment', 'default'].includes(scenario)) throw new TypeError('Ungültiger Übungsstand.');
  const { poolCents, productionMinutes, orderMinutes } = costInputs;
  if (!Number.isSafeInteger(poolCents) || poolCents < 0 || poolCents > 994000
    || ![productionMinutes, orderMinutes].every(minutes => Number.isInteger(minutes) && minutes >= 0 && minutes <= 60)) {
    throw new RangeError('Werkstattkosten müssen zwischen 0 und 9.940 € liegen, Minuten zwischen 0 und 60.');
  }
  const productionCents = Math.floor((poolCents * productionMinutes + 30) / 60);
  const administrationCents = poolCents - productionCents;
  const orderCents = Math.floor((productionCents * orderMinutes + 30) / 60);
  const otherProductionCents = productionCents - orderCents;
  const category = scenario === 'default' ? 'frequently_late' : 'on_time';
  // The fixture supplies 83 earlier ranks as selection context only.
  const rank = scenario === 'default' ? 84 : 1;
  const selection = decideV4OnlineDefault({ category, rank, placedCount: 0, lastDefaultRank: null });
  const invoiceDate = '2027-01-08';
  const dueDate = calculateV4InvoiceDueDate(invoiceDate);
  // The default fixture fixes the approved frequent-late profile at its 14-day minimum.
  const paymentDay = new Date(`${dueDate}T00:00:00Z`);
  if (selection.shouldDefault) paymentDay.setUTCDate(paymentDay.getUTCDate() + 14);
  const terminalDate = paymentDay.toISOString().slice(0, 10);
  const balance = Object.fromEntries(accounts.map(account => [account, 0]));
  const entries = [];
  function post(date, id, description, ...lines) {
    if (lines.reduce((sum, [, amount]) => sum + amount, 0) !== 0) throw new Error('Beleg ist nicht ausgeglichen.');
    for (const [account, amount] of lines) balance[account] += amount;
    entries.push({ date, id, description, lines });
  }
  post('2027-01-01', 'EB-01', 'Eröffnung nach D-0233', ['Bank', 1000000], ['Eigenkapital', -1000000]);
  const runId = 'V4|accounting-exercise';
  const supplierEvents = [];
  if (step >= 1) supplierEvents.push(
    { runId, id: 'WE-01', type: 'receipt_accepted', date: '2027-01-04', orderLineId: 'BEST-01/1',
      materialId: 'steel', unit: 'kg', quantity: 10 },
  );
  if (step >= 1 && !receiptOnly) supplierEvents.push(
    { runId, id: 'ER-01', type: 'supplier_invoice', date: '2027-01-04', orderLineId: 'BEST-01/1',
      receiptId: 'WE-01', quantity: 10, amountCents: 4000, valuationStatus: 'documented_inventory_cost',
      inventoryCostCents: 4000, valuationRef: 'exercise:ER-01' },
  );
  if (step >= 2) supplierEvents.push({ runId, id: 'ZA-01', type: 'supplier_payment', date: '2027-01-06',
    invoiceId: 'ER-01', amountCents: 4000, authorizationRef: 'exercise:payment-approved' });
  if (step >= 3) supplierEvents.push({ runId, id: 'ME-01', type: 'material_issue', date: '2027-01-07',
    materialId: 'steel', unit: 'kg', quantity: 5, costObjectId: 'A-01' });
  const supplier = projectV4SupplierJournal({ runId, events: supplierEvents });
  const materialIssue = supplier.journal.find(entry => entry.sourceEventId === 'ME-01');
  const finishedCostCents = (materialIssue?.cents ?? 2000) + orderCents;
  for (const entry of supplier.journal) {
    const description = entry.sourceEventId === 'ER-01' ? '10 kg Material laut Wareneingang WE-01'
      : entry === materialIssue ? `${entry.quantity} ${entry.unit} zum gleitenden Durchschnitt für ${entry.costObjectId}`
      : 'Freigegebene Lieferantenzahlung zu ER-01';
    post(entry.date, entry.sourceEventId, description, [entry.debit, entry.cents], [entry.credit, -entry.cents]);
  }
  if (step >= 3) {
    post('2027-01-07', 'WK-01', 'Werkstattkosten nach BAB bezahlt und verrechnet', ['Unfertige Erzeugnisse', orderCents], ['Übrige Gemeinkosten', administrationCents + otherProductionCents], ['Bank', -poolCents]);
  }
  const finishedEvents = [];
  if (step >= 4) finishedEvents.push({ type: 'finished_lot', id: 'FE-01', sku: 'A-01', date: invoiceDate,
    sequence: 1, quantity: 1, costCents: finishedCostCents, costRefs: ['ME-01', 'WK-01'] });
  const orderId = 'A-01';
  if (step >= 5) finishedEvents.push({ type: 'shipment', id: 'LS-01', runId, orderId,
    sku: 'A-01', date: invoiceDate, quantity: 1 });
  const finishedGoods = projectV4FinishedGoods(finishedEvents);
  const [lot] = finishedGoods.lots;
  if (lot) post(lot.date, lot.id, '1 Fertigteil aus ME-01 und WK-01', ['Fertigware', lot.costCents], ['Unfertige Erzeugnisse', -lot.costCents]);
  if (step >= 5) {
    const [sale] = bindV4CustomerSale({ runId, shipments: finishedGoods.shipments,
      invoices: [{ runId, invoiceId: 'AR-01', orderId, sourceRef: 'LS-01', invoiceDate }] });
    post(sale.shipmentDate, sale.shipmentId, `1 Fertigteil aus Los ${sale.lotSlices[0].lotId} ausgeliefert`,
      ['Herstellkosten des Umsatzes', sale.costOfSalesCents], ['Fertigware', -sale.inventoryOutflowCents]);
    if (!shipmentOnly) post(invoiceDate, 'AR-01', 'Rechnung zu LS-01', ['Forderungen', 11900], ['Umsatz', -10000], ['SimTAX', -1900]);
  }
  function financials() {
    const result = -balance.Umsatz - balance['Herstellkosten des Umsatzes']
      - balance['Übrige Gemeinkosten'] - balance.Forderungsausfall;
    const assets = balance.Bank + balance.Rohmaterial + balance['Unfertige Erzeugnisse']
      + balance.Fertigware + balance.Forderungen;
    const capitalAndLiabilities = result - balance.Eigenkapital - balance.Verbindlichkeiten - balance.SimTAX;
    if (assets !== capitalAndLiabilities) throw new Error('Bilanz stimmt nicht ab.');
    return { bank: balance.Bank, cashChange: balance.Bank - 1000000, assets, capitalAndLiabilities, result };
  }
  if (step >= 6 && !selection.shouldDefault) {
    post(terminalDate, 'ZE-01', 'Kundenzahlung zu AR-01', ['Bank', 11900], ['Forderungen', -11900]);
  }
  const january = step >= (selection.shouldDefault ? 6 : 7)
    ? { date: closingDate, ...financials(), receivable: balance.Forderungen } : null;
  if (step >= 7 && selection.shouldDefault) {
    post(terminalDate, 'FA-01', 'Endgültiger Ausfall zu AR-01', ['Forderungsausfall', 11900], ['Forderungen', -11900]);
    post(terminalDate, 'ST-01', 'SimTAX-Korrektur zu AR-01 gemäß D-0225', ['SimTAX', 1900], ['Forderungsausfall', -1900]);
  }
  const bab = { poolCents, productionCents, administrationCents, orderCents, otherProductionCents, finishedCostCents };
  return { entries, balance, january, dueDate, terminalDate, selection, rank, bab, stock: supplier.stock, ...financials() };
}
