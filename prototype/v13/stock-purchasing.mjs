// Isolated T-0197 model. The caller supplies verified supplier quotes and capacity.
// The operating ledger must post receipt, invoice, payment and issue separately.

const isCount = value => Number.isSafeInteger(value) && value >= 0;
const isKey = value => typeof value === 'string' && value.trim() === value && value.length > 0;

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

export function orderStock(state, { day, material, units, quote, arrivalDay }) {
  validateDay(state, day);
  assert(isKey(material) && isCount(units) && units > 0, 'Werkstoff und positive Menge sind erforderlich.');
  assert(quote && isKey(quote.id) && !quote.unavailable && isCount(quote.minUnits) && units >= quote.minUnits &&
    isCount(quote.unitCents) && isCount(quote.freightCents) && isCount(quote.totalCents) &&
    quote.totalCents > 0 && quote.totalCents === quote.unitCents * units + quote.freightCents &&
    isCount(arrivalDay) && arrivalDay >= day, 'Das Lieferangebot passt nicht zur Vorratsbestellung.');
  const id = 'VORRAT-' + (state.purchases.length + 1);
  const purchase = { id, day, material, units, supplierId: quote.id, unitCents: quote.unitCents,
    freightCents: quote.freightCents, netCents: quote.totalCents, arrivalDay };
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

export function recordStockInvoice(state, { day, id, invoiceId, netCents }) {
  const purchase = purchaseOn(state, day, id);
  assert(purchase.receipt && !purchase.invoice && isKey(invoiceId) && netCents === purchase.netCents &&
    !state.purchases.some(row => row.invoice?.id === invoiceId),
  'Die Rechnung benötigt einen passenden offenen Vorratswareneingang und eine eindeutige Belegkennung.');
  return replacePurchase(state, day, { ...purchase, invoice: { id: invoiceId, day,
    receiptId: purchase.receipt.id, netCents } });
}

export function stockMaterialBalance(state, material) {
  const purchases = state.purchases.filter(row => row.material === material && row.receipt);
  const issues = state.issues.filter(row => row.material === material);
  return { units: total(purchases.map(row => row.receipt), 'remainingUnits'),
    netCents: total(purchases, 'netCents') - total(issues, 'netCents') };
}

export function issueStock(state, { day, issueId, orderId, material, units }) {
  validateDay(state, day);
  assert(isKey(issueId) && isKey(orderId) && !state.issues.some(row => row.id === issueId),
    'Die Materialentnahme benötigt eine eindeutige Kennung und einen Zielauftrag.');
  assert(!state.issues.some(row => row.orderId === orderId), 'Für den Zielauftrag wurde bereits Material entnommen.');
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
