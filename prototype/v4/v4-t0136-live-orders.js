import { assertV4InvoiceSource, issueV4InvoiceSource } from './v4-run-invoice-source.js';
import { canonicalizeV4Json } from './v4-run-save.js';
import { projectV4OrderEvidence } from './v4-t0136-order-evidence.js';

const roundingRuleId = 'SIMTAX-19-PER-LINE-CENT';
const nextStatus = { produce: 'created', ship: 'produced', invoice: 'shipped' };
const positiveInteger = value => Number.isSafeInteger(value) && value > 0;
const isId = value => typeof value === 'string' && value.trim().length > 0;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function createV4LiveOrders(runId) {
  if (!isId(runId) || !runId.startsWith('V4|')) throw new Error('Eine V4-Laufkennung ist erforderlich.');
  return { runId, orders: [], finishedEvents: [], actions: [] };
}

function invoiceInput(order, date) {
  // The order provides one taxable invoice line with the agreed net total.
  const tax = Number((BigInt(order.netCents) * 19n + 50n) / 100n);
  const grossCents = order.netCents + tax;
  if (!Number.isSafeInteger(grossCents)) throw new RangeError('Rechnungsbetrag überschreitet den Centbereich.');
  return {
    invoiceId: `AR-${order.id}`, orderId: order.id, sourceRef: order.shipmentId,
    customerId: order.customerId, invoiceDate: date, netCents: order.netCents,
    originalRoundedSimTaxCents: tax, grossCents, roundingRuleId,
  };
}

function applyAction(state, action, invoiceSource) {
  const { type, date } = action;
  if (!isDate(date) || date < (state.actions.at(-1)?.date ?? '')) {
    throw new Error('Auftragsaktionen benötigen ein gültiges, chronologisches Datum.');
  }
  const weekday = new Date(date).getUTCDay();
  if (weekday === 0 || weekday === 6) throw new Error('Aufträge werden an Arbeitstagen bearbeitet.');
  if (type === 'create') {
    const { name, quantity, customerId, netCents } = action;
    const sku = action.sku ?? (isId(name) ? name.trim() : undefined);
    if (!isId(name) || !isId(sku) || !isId(customerId) || !positiveInteger(quantity) || !positiveInteger(netCents)) {
      throw new Error('Auftrag benötigt Bezeichnung, Menge, Kundenreferenz und vereinbarten Nettobetrag.');
    }
    const id = `AUF-${state.orders.length + 1}`;
    const extra = {};
    if (action.material !== undefined) {
      const { materialId, unit, quantity: required } = action.material ?? {};
      if (!isId(materialId) || !isId(unit) || !positiveInteger(required)) {
        throw new Error('Materialbedarf benötigt Material, Einheit und Menge.');
      }
      extra.material = { materialId: materialId.trim(), unit: unit.trim(), quantity: required };
    }
    const order = { id, name: name.trim(), sku, quantity, customerId, netCents, ...extra, status: 'created', date };
    const entry = { type, date, name: order.name, sku, quantity, customerId, netCents, ...extra };
    return { ...state, orders: [...state.orders, order], actions: [...state.actions, entry] };
  }
  const order = state.orders.find(row => row.id === action.orderId);
  if (!order || order.status !== nextStatus[type]) {
    throw new Error('Aktion passt nicht zum aktuellen Stand dieses Auftrags.');
  }
  const entry = { type, date, orderId: order.id };
  let updated;
  let finishedEvents = state.finishedEvents;
  const movement = { runId: state.runId, orderId: order.id, sku: order.sku, date, quantity: order.quantity };
  if (type === 'produce') {
    const lotId = `FE-${order.id}`;
    updated = { ...order, lotId, status: 'produced' };
    finishedEvents = [...finishedEvents, { ...movement, type: 'finished_lot', id: lotId,
      sequence: state.actions.length + 1, costCents: null }];
  } else if (type === 'ship') {
    const shipmentId = `LS-${order.id}`;
    updated = { ...order, shipmentId, status: 'shipped' };
    finishedEvents = [...finishedEvents, { ...movement, type: 'shipment', id: shipmentId }];
  } else {
    const input = invoiceInput(order, date);
    const invoice = invoiceSource?.invoices.find(row => row.invoiceId === input.invoiceId);
    if (!invoice || Object.entries(input).some(([key, value]) => invoice[key] !== value)) {
      throw new Error('Die Rechnung stimmt nicht mit dem Auftrag und Versand überein.');
    }
    updated = { ...order, invoiceId: invoice.invoiceId, status: 'invoiced' };
  }
  return { ...state, orders: state.orders.map(row => row === order ? updated : row),
    finishedEvents, actions: [...state.actions, entry] };
}

export function applyV4LiveOrderAction(state, action) {
  if (!['create', 'produce', 'ship'].includes(action?.type)) throw new Error('Unbekannte Auftragsaktion.');
  return applyAction(state, action);
}

export function issueV4LiveOrderInvoice(state, invoiceSource, orderId) {
  assertV4InvoiceSource(invoiceSource);
  const order = state.orders.find(row => row.id === orderId);
  if (state.runId !== invoiceSource.runId || order?.status !== 'shipped') {
    throw new Error('Die Rechnung benötigt einen abgeschlossenen Versand aus demselben Lauf.');
  }
  const date = invoiceSource.lastProcessedThroughDate;
  const nextSource = issueV4InvoiceSource(invoiceSource, invoiceInput(order, date));
  const orders = applyAction(state, { type: 'invoice', date, orderId }, nextSource);
  projectV4OrderEvidence({ invoiceSource: nextSource, finishedEvents: orders.finishedEvents });
  return { orders, invoiceSource: nextSource };
}

export function restoreV4LiveOrders(state, invoiceSource) {
  assertV4InvoiceSource(invoiceSource);
  if (state?.runId !== invoiceSource.runId || !Array.isArray(state.actions)) {
    throw new Error('Auftragsstand und Rechnungsquelle müssen zum selben Lauf gehören.');
  }
  let replay = createV4LiveOrders(state.runId);
  for (const action of state.actions) {
    if (action?.date < invoiceSource.startDate || action?.date > invoiceSource.lastProcessedThroughDate) {
      throw new Error('Auftragsaktion liegt außerhalb des verarbeiteten Zeitraums.');
    }
    replay = action?.type === 'invoice' ? applyAction(replay, action, invoiceSource)
      : applyV4LiveOrderAction(replay, action);
  }
  if (canonicalizeV4Json(state) !== canonicalizeV4Json(replay)
    || invoiceSource.invoices.length !== replay.orders.filter(order => order.status === 'invoiced').length) {
    throw new Error('Der Auftragsstand stimmt nicht mit seinen gespeicherten Belegen überein.');
  }
  projectV4OrderEvidence({ invoiceSource, finishedEvents: replay.finishedEvents });
  return replay;
}
