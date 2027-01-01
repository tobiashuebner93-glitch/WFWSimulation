// Isolated T-0197 model. The caller supplies verified supplier quotes and capacity.
// The operating ledger must post receipt, invoice, payment and issue separately.
import { isPostedStockInvoice } from './ledger.mjs';

const isCount = value => Number.isSafeInteger(value) && value >= 0;
const isKey = value => typeof value === 'string' && value.trim() === value && value.length > 0;
const trustedReservations = new WeakMap();
export const isReservedStockAllocation = (allocation, invoices) => {
  const proofs = trustedReservations.get(allocation);
  return Boolean(proofs && (invoices === undefined ||
    Array.isArray(invoices) && proofs.every(proof => invoices.includes(proof))));
};

function assert(condition, message) {
  if (!condition) throw new RangeError(message);
}

function total(rows, field) {
  const sum = rows.reduce((value, row) => value + row[field], 0);
  assert(isCount(sum), 'Vorratsmenge oder Vorratswert außerhalb des Wertebereichs.');
  return sum;
}

export function createStockPurchasing() {
  return { lastDay: 0, purchases: [], issues: [] };
}

function validateDay(state, day) {
  assert(isCount(day) && day >= state.lastDay, 'Ein bereits abgeschlossener Betriebstag darf nicht geändert werden.');
}

function purchaseOn(state, day, id) {
  validateDay(state, day);
  const row = state.purchases.find(purchase => purchase.id === id);
  assert(row, 'Die Vorratsbestellung fehlt.');
  return row;
}

function replacePurchase(state, day, row) {
  return { ...state, lastDay: day, purchases: state.purchases.map(purchase => purchase.id === row.id ? row : purchase) };
}

export function orderStock(state, { day, material, units, quote, arrivalDay, plannedDay, modeled = false }) {
  validateDay(state, day);
  assert(isKey(material) && isCount(units) && units > 0, 'Werkstoff und positive Menge sind erforderlich.');
  assert(quote && isKey(quote.id) && !quote.unavailable && isCount(quote.minUnits) && units >= quote.minUnits &&
    isCount(quote.unitCents) && isCount(quote.freightCents) && isCount(quote.totalCents) &&
    quote.totalCents > 0 && quote.totalCents === quote.unitCents * units + quote.freightCents &&
    isCount(arrivalDay) && arrivalDay >= day, 'Das Lieferangebot passt nicht zur Vorratsbestellung.');
  const id = 'VORRAT-' + (state.purchases.length + 1);
  const purchase = { id, day, material, units, supplierId: quote.id, unitCents: quote.unitCents,
    freightCents: quote.freightCents, netCents: quote.totalCents, arrivalDay,
    ...(plannedDay === undefined ? {} : { plannedDay }),
    ...(modeled ? { modeled: true, supplierLabel: quote.supplierLabel, unit: quote.unit } : {}) };
  return { ...state, lastDay: day, purchases: [...state.purchases, purchase] };
}

export function receiveStock(state, { day, id, freeSlots }) {
  const purchase = purchaseOn(state, day, id);
  assert(!purchase.receipt && day >= purchase.arrivalDay, 'Für diesen Tag ist kein neuer Wareneingang möglich.');
  assert(isCount(freeSlots) && freeSlots >= purchase.units, 'Im Lager fehlen freie Plätze für den Wareneingang.');
  const sequence = state.purchases.filter(row => row.receipt).length + 1;
  return replacePurchase(state, day, { ...purchase, receipt: { id: id + ':WE', day, sequence,
    units: purchase.units, remainingUnits: purchase.units, netCents: purchase.netCents } });
}

export function recordStockInvoice(state, { day, id, invoiceId, netCents, sourceRef }) {
  const purchase = purchaseOn(state, day, id);
  assert(purchase.receipt && !purchase.invoice && isKey(invoiceId) && netCents === purchase.netCents &&
    (sourceRef === undefined || isKey(sourceRef)) && !state.purchases.some(row => row.invoice?.id === invoiceId),
  'Die Rechnung benötigt einen passenden offenen Vorratswareneingang und eine eindeutige Belegkennung.');
  return replacePurchase(state, day, { ...purchase, invoice: { id: invoiceId, day,
    receiptId: purchase.receipt.id, netCents, ...(sourceRef === undefined ? {} : { sourceRef }) } });
}

export function stockMaterialBalance(state, material) {
  const purchases = state.purchases.filter(row => row.material === material && row.receipt);
  const issues = [...state.issues, ...(state.reservations ?? [])].filter(row => row.material === material);
  return { units: total(purchases.map(row => row.receipt), 'remainingUnits'),
    netCents: total(purchases, 'netCents') - total(issues, 'netCents') };
}

export function issueStock(state, { day, issueId, orderId, material, units }) {
  validateDay(state, day);
  const allocations = [...state.issues, ...(state.reservations ?? [])];
  assert(isKey(issueId) && isKey(orderId) && !allocations.some(row => row.id === issueId),
    'Die Materialentnahme benötigt eine eindeutige Kennung und einen Zielauftrag.');
  assert(!allocations.some(row => row.orderId === orderId), 'Für den Zielauftrag wurde bereits Material entnommen.');
  const balance = stockMaterialBalance(state, material);
  assert(isCount(units) && units > 0 && units <= balance.units, 'Für die Entnahme fehlt verfügbarer Vorrat.');
  const valued = state.purchases.filter(row => row.material === material && row.receipt?.remainingUnits > 0);
  assert(valued.every(row => row.invoice), 'Vor der Bewertung jeder Entnahme müssen alle verfügbaren Lose dieses Werkstoffs belegt sein.');
  const netCents = Number((BigInt(units) * BigInt(balance.netCents) + BigInt(balance.units) / 2n) / BigInt(balance.units));
  const lots = [];
  let open = units;
  valued.sort((first, second) => first.receipt.day - second.receipt.day ||
    first.receipt.sequence - second.receipt.sequence);
  for (const purchase of valued) {
    const pulled = Math.min(open, purchase.receipt.remainingUnits);
    lots.push({ purchaseId: purchase.id, receiptId: purchase.receipt.id, invoiceId: purchase.invoice.id, units: pulled });
    open -= pulled;
    if (open === 0) break;
  }
  const removed = new Map(lots.map(lot => [lot.purchaseId, lot.units]));
  return { ...state, lastDay: day, purchases: state.purchases.map(purchase => removed.has(purchase.id)
    ? { ...purchase, receipt: { ...purchase.receipt, remainingUnits: purchase.receipt.remainingUnits - removed.get(purchase.id) } }
    : purchase),
  issues: [...state.issues, { id: issueId, orderId, day, material, units, netCents, lots }] };
}

// Only opaque invoice proofs minted by the ledger can authorize a real reservation.
export function reserveStock(state, { day, allocationId, order, verifiedInvoices }) {
  assert(!state.reservations?.some(row => row.id === allocationId || row.orderId === order?.id),
    'Für diesen Auftrag besteht bereits eine Reservierung.');
  assert(order?.status === 'contract' && isCount(order.acceptedDay) && order.acceptedDay <= day &&
    order.procurement === null && order.receiptDay === null && order.workMinutes === 0 &&
    (!order.customerPrepayment || order.customerPrepayment.paidDay !== undefined),
  'Die Reservierung benötigt einen angenommenen Fertigungsauftrag ohne laufende Beschaffung oder offene Vorkasse.');
  const material = order.spec?.material;
  const orderUnits = order.offer?.units;
  const materialPerUnit = order.spec?.materialPerUnit;
  assert(isKey(material) && isCount(orderUnits) && orderUnits > 0 &&
    isCount(materialPerUnit) && materialPerUnit > 0 && isKey(allocationId),
  'Für die Reservierung fehlt der festgelegte Materialbedarf des Auftrags.');
  const units = orderUnits * materialPerUnit;
  const available = state.purchases.filter(row => row.material === material && row.receipt?.remainingUnits > 0);
  const matchingProof = purchase => purchase.invoice && verifiedInvoices.find(proof =>
        isPostedStockInvoice(proof) &&
        proof.purchaseId === purchase.id && proof.receiptId === purchase.receipt.id &&
        proof.invoiceId === purchase.invoice.id && proof.supplierId === purchase.supplierId &&
        proof.material === purchase.material && proof.units === purchase.units &&
        proof.netCents === purchase.invoice.netCents && proof.day <= day);
  assert(isCount(units) && Array.isArray(verifiedInvoices) && available.every(matchingProof),
  'Für die Reservierung fehlen geprüfte Vorratsrechnungen.');
  const next = issueStock(state, { day, issueId: allocationId, orderId: order.id, material, units });
  const issue = next.issues.at(-1);
  const allocation = Object.freeze({ ...issue, lots: Object.freeze(issue.lots.map(lot => Object.freeze(lot))) });
  trustedReservations.set(allocation, Object.freeze(available.map(matchingProof)));
  return { ...next, issues: state.issues, reservations: [...(state.reservations ?? []), allocation] };
}

// Inventory stays unchanged until a trusted invoice source and reservation event are available.
export function previewStockReservation(state, { day, order }) {
  assert(order?.status === 'contract' && isCount(order.acceptedDay) && order.acceptedDay <= day && order.procurement === null &&
    order.receiptDay === null && order.workMinutes === 0 &&
    (!order.customerPrepayment || order.customerPrepayment.paidDay !== undefined),
  'Die Reservierungsvorschau benötigt einen angenommenen Fertigungsauftrag ohne laufende Beschaffung oder offene Vorkasse.');
  const { material, materialPerUnit } = order.spec ?? {};
  const orderUnits = order.offer?.units;
  assert(isKey(material) && isCount(orderUnits) && orderUnits > 0 && isCount(materialPerUnit) && materialPerUnit > 0,
    'Für die Reservierungsvorschau fehlt der festgelegte Materialbedarf des Auftrags.');
  const units = orderUnits * materialPerUnit;
  const preview = issueStock(state, { day, issueId: 'VORRAT-VORSCHAU:' + order.id, orderId: order.id, material, units });
  const { netCents, lots } = preview.issues.at(-1);
  const remaining = stockMaterialBalance(preview, material);
  return { status: 'UNVERIFIED_PREVIEW', posted: false, day, orderId: order.id, material, units,
    estimatedNetCents: netCents, lots, remaining: { units: remaining.units, estimatedNetCents: remaining.netCents } };
}
