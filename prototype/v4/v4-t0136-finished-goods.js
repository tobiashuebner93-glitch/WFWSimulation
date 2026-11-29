const positive = value => Number.isSafeInteger(value) && value > 0;
const id = value => typeof value === 'string' && value.trim().length > 0;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function projectV4FinishedGoods(events) {
  const lots = new Map();
  const shipments = [];
  const seen = new Set();
  let previousDate = '';
  for (const event of events) {
    if (!id(event?.id) || seen.has(event.id) || !id(event.sku) || !positive(event.quantity)
      || !date(event.date) || event.date < previousDate) throw new Error('Ungültige oder doppelte Fertigwarenevidenz.');
    seen.add(event.id);
    previousDate = event.date;
    if (event.type === 'finished_lot') {
      if (!positive(event.sequence) || !(event.costCents === null
        || (Number.isSafeInteger(event.costCents) && event.costCents >= 0
          && Array.isArray(event.costRefs) && event.costRefs.length && event.costRefs.every(id)))) {
        throw new Error('Fertigwarenwert benötigt belegte Kostenquellen.');
      }
      lots.set(event.id, { ...event, remainingQuantity: event.quantity, remainingCostCents: event.costCents });
      continue;
    }
    if (event.type !== 'shipment') throw new Error('Unbekannter Fertigwarenbeleg.');
    const candidates = [...lots.values()].filter(lot => lot.sku === event.sku && lot.remainingQuantity > 0)
      .sort((a, b) => compare(a.date, b.date) || compare(a.sequence, b.sequence) || compare(a.id, b.id));
    let remaining = event.quantity;
    const slices = [];
    let costCents = 0;
    for (const lot of candidates) {
      const quantity = Math.min(remaining, lot.remainingQuantity);
      let value = null;
      if (lot.remainingCostCents !== null) {
        const numerator = BigInt(lot.remainingCostCents) * BigInt(quantity);
        const denominator = BigInt(lot.remainingQuantity);
        value = Number((numerator * 2n + denominator) / (denominator * 2n));
        lot.remainingCostCents -= value;
        costCents += value;
        if (!Number.isSafeInteger(costCents)) throw new RangeError('Versandwert überschreitet den Centbereich.');
      }
      lot.remainingQuantity -= quantity;
      remaining -= quantity;
      slices.push({ lotId: lot.id, quantity, costCents: value });
      if (remaining === 0) break;
    }
    if (remaining > 0) throw new Error('Versandmenge übersteigt den physischen Fertigwarenbestand.');
    shipments.push({ id: event.id, sku: event.sku, date: event.date, quantity: event.quantity,
      runId: event.runId, orderId: event.orderId,
      slices, costCents: slices.some(slice => slice.costCents === null) ? null : costCents });
  }
  return { lots: [...lots.values()], shipments };
}
