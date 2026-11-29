import { canonicalizeV4Json } from './v4-run-save.js';

const isName = value => typeof value === 'string' && value.trim().length > 0;
const isQuantity = value => Number.isSafeInteger(value) && value > 0;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function createV4PhysicalProcurement(runId) {
  if (!isName(runId) || !runId.startsWith('V4|')) throw new Error('Beschaffung benötigt eine V4-Laufkennung.');
  return { runId, actions: [] };
}

function productionLot(liveOrders, runId, action) {
  if (liveOrders?.runId !== runId) throw new Error('Materialverbrauch benötigt einen Auftrag desselben Laufs.');
  const order = liveOrders.orders.find(order => order.id === action.orderId);
  const lot = liveOrders.finishedEvents.find(event => event.type === 'finished_lot'
    && event.runId === runId && event.orderId === action.orderId && event.id === order?.lotId);
  if (!lot || lot.date !== action.date || order.material?.materialId !== action.materialId
    || order.material.unit !== action.unit || order.material.quantity !== action.quantity) {
    throw new Error('Materialverbrauch muss mit dem Bedarf und Fertigungslos des Auftrags übereinstimmen.');
  }
  return lot.id;
}

function projectActions(runId, actions, liveOrders) {
  const purchases = new Map();
  const stock = new Map();
  const receipts = [];
  const consumptions = new Map();
  const normalized = [];
  let previousDate = '';
  for (const action of actions) {
    const { type, date } = action ?? {};
    if (!isDate(date) || date < previousDate || [0, 6].includes(new Date(date).getUTCDay())) {
      throw new Error('Beschaffungsbelege benötigen chronologische Arbeitstage.');
    }
    previousDate = date;
    if (type === 'order') {
      const { supplier, materialId, unit, quantity, expectedDate } = action;
      if (![supplier, materialId, unit].every(isName) || !isQuantity(quantity) || !isDate(expectedDate) || expectedDate < date) {
        throw new Error('Bestellung benötigt Lieferant, Material, Einheit, Menge und gültigen Liefertermin.');
      }
      const entry = { type, date, supplier: supplier.trim(), materialId: materialId.trim(), unit: unit.trim(),
        quantity, expectedDate };
      const id = `BEST-${purchases.size + 1}`;
      const item = stock.get(entry.materialId);
      if (item && item.unit !== entry.unit) throw new Error('Material wird bereits in einer anderen Einheit geführt.');
      if (!item) stock.set(entry.materialId, { materialId: entry.materialId, unit: entry.unit, quantity: 0 });
      purchases.set(id, { id, status: 'ordered', supplier: entry.supplier, materialId: entry.materialId,
        unit: entry.unit, quantity, expectedDate, date });
      normalized.push(entry);
    } else if (type === 'receive') {
      const purchase = purchases.get(action.orderLineId);
      if (purchase?.status !== 'ordered' || date < purchase.expectedDate) {
        throw new Error('Wareneingang benötigt eine offene, fällige Bestellposition.');
      }
      const { materialId, unit, quantity } = purchase;
      const item = stock.get(materialId);
      const nextQuantity = item.quantity + quantity;
      if (!Number.isSafeInteger(nextQuantity)) throw new RangeError('Lagermenge ist zu groß.');
      item.quantity = nextQuantity;
      const id = `WE-${receipts.length + 1}`;
      receipts.push({ id, type: 'receipt_accepted', runId, date, orderLineId: purchase.id, materialId, unit, quantity });
      purchases.set(purchase.id, { ...purchase, status: 'received', receiptId: id });
      normalized.push({ type, date, orderLineId: purchase.id });
    } else if (type === 'consume') {
      const { orderId, materialId, unit, quantity } = action;
      if (!isName(orderId) || consumptions.has(orderId)) throw new Error('Materialverbrauch wurde bereits zum Auftrag erfasst.');
      const item = stock.get(materialId);
      if (!item || item.unit !== unit || !isQuantity(quantity) || item.quantity < quantity) {
        throw new Error('Für die Fertigung fehlt ausreichender Materialbestand in der vereinbarten Einheit.');
      }
      const lotId = liveOrders ? productionLot(liveOrders, runId, action) : action.lotId;
      if (!isName(lotId)) throw new Error('Materialverbrauch benötigt einen Fertigungslosbeleg.');
      item.quantity -= quantity;
      const id = `ME-${consumptions.size + 1}`;
      consumptions.set(orderId, { id, type: 'material_issue', runId, date, orderId,
        costObjectId: orderId, lotId, materialId, unit, quantity });
      normalized.push({ type, date, orderId, lotId, materialId, unit, quantity });
    } else {
      throw new Error('Unbekannte Beschaffungsaktion.');
    }
  }
  return { actions: normalized, purchases: [...purchases.values()], stock: [...stock.values()],
    receipts, consumptions: [...consumptions.values()] };
}

export function projectV4PhysicalProcurement(state) {
  const { purchases, stock, receipts, consumptions } = projectActions(state.runId, state.actions);
  return { purchases, stock, receipts, consumptions };
}

export function applyV4PhysicalProcurementAction(state, action, liveOrders) {
  if (action?.type === 'consume' && !liveOrders) throw new Error('Materialverbrauch benötigt einen Auftragsstand.');
  const { actions } = projectActions(state.runId, [...state.actions, action], liveOrders);
  return { runId: state.runId, actions };
}

export function restoreV4PhysicalProcurement(state, { runId, startDate, throughDate, liveOrders }) {
  createV4PhysicalProcurement(runId);
  if (state?.runId !== runId || !Array.isArray(state.actions) || liveOrders?.runId !== runId || !isDate(startDate)
    || (throughDate !== null && !isDate(throughDate))
    || state.actions.some(action => !isDate(action?.date) || !throughDate || action.date < startDate || action.date > throughDate)) {
    throw new Error('Beschaffungsbelege liegen außerhalb ihres V4-Laufs oder Tagesstands.');
  }
  const { actions, consumptions } = projectActions(runId, state.actions, liveOrders);
  const replay = { runId, actions };
  if (canonicalizeV4Json(state) !== canonicalizeV4Json(replay)) {
    throw new Error('Gespeicherte Beschaffungsbelege stimmen nicht mit ihrer Wiedergabe überein.');
  }
  const consumed = new Set(consumptions.map(consumption => consumption.orderId));
  if (liveOrders.orders.some(order => order.material && order.lotId && !consumed.has(order.id))) {
    throw new Error('Für das Fertigungslos fehlt der gespeicherte Materialverbrauch.');
  }
  return replay;
}
