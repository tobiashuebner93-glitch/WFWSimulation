import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';

const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const cents = value => Number.isSafeInteger(value) && value >= 0;

// The FIFO amounts below are only the material component. This projection creates no bookings.
export function projectV4LiveFinishedValuation({ liveOrders, materialValuation, throughDate }) {
  if (!isDate(throughDate) || !Array.isArray(liveOrders?.orders) || !Array.isArray(liveOrders?.finishedEvents)
    || !Array.isArray(materialValuation?.valuedConsumptions) || !Array.isArray(materialValuation?.pendingConsumptions)) {
    throw new Error('Fertigwarenbewertung benötigt Auftrag, Materialbewertung und Belegstichtag.');
  }
  const { runId } = liveOrders;
  if (typeof runId !== 'string' || !runId.startsWith('V4|')
    || liveOrders.finishedEvents.some(event => event?.runId !== runId || !isDate(event.date))) {
    throw new Error('Fertigwarenbeleg benötigt Lauf und gültiges Datum.');
  }
  const orderById = new Map(liveOrders.orders.map(order => [order.id, order]));
  const lotById = new Map(liveOrders.finishedEvents.filter(event => event.type === 'finished_lot')
    .map(lot => [lot.id, lot]));
  const consumptionByLot = new Map();
  const consumptionIds = new Set();
  function bind(issue, materialCostCents) {
    const order = orderById.get(issue?.orderId);
    const lot = lotById.get(issue?.lotId);
    if (!order?.material || !lot || lot.orderId !== order.id || order.lotId !== lot.id
      || issue.costObjectId !== order.id || issue.runId !== runId || lot.runId !== runId
      || issue.date !== lot.date || issue.type !== 'material_issue'
      || issue.materialId !== order.material.materialId || issue.unit !== order.material.unit
      || issue.quantity !== order.material.quantity || typeof issue.id !== 'string' || !issue.id.trim()
      || consumptionIds.has(issue.id) || consumptionByLot.has(lot.id)) {
      throw new Error('Materialkosten passen nicht eindeutig zu Auftrag und Fertigungslos.');
    }
    consumptionIds.add(issue.id);
    consumptionByLot.set(lot.id, { sourceId: issue.id, materialCostCents });
  }
  for (const issue of materialValuation.valuedConsumptions) {
    if (!cents(issue?.costCents)) throw new Error('Materialkosten benötigen einen belegten Centbetrag.');
    bind(issue, issue.costCents);
  }
  for (const issue of materialValuation.pendingConsumptions) bind(issue, null);

  const materialEvents = liveOrders.finishedEvents.filter(event => event.date <= throughDate).map(event => {
    if (event.type !== 'finished_lot') return event;
    const issue = consumptionByLot.get(event.id);
    return { ...event, costCents: issue?.materialCostCents ?? null,
      costRefs: issue?.materialCostCents != null ? [issue.sourceId] : [] };
  });
  const { lots, shipments } = projectV4FinishedGoods(materialEvents);
  return {
    lots: lots.map(({ costCents, remainingCostCents, costRefs, ...lot }) => ({ ...lot,
      materialCostCents: costCents, remainingMaterialCostCents: remainingCostCents, materialCostRefs: costRefs,
      fullCostStatus: 'PENDING' })),
    shipments: shipments.map(({ costCents, slices, ...shipment }) => ({ ...shipment, materialCostCents: costCents,
      slices: slices.map(({ costCents: sliceCost, ...slice }) => ({ ...slice, materialCostCents: sliceCost })),
      fullCostStatus: 'PENDING' })),
    pendingLotIds: lots.map(lot => lot.id),
    pendingShipmentIds: shipments.map(shipment => shipment.id),
  };
}
