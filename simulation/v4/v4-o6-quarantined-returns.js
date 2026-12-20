const id = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const positive = value => Number.isSafeInteger(value) && value > 0;

function originalPostingCents(posting) {
  const [debit, credit] = posting.lines ?? [];
  if (posting.source !== 'production' || posting.lines?.length !== 2
    || debit?.account !== 'Herstellkosten des Umsatzes' || credit?.account !== 'Fertigware'
    || !positive(debit.debitCents) || debit.creditCents !== 0 || credit.debitCents !== 0
    || credit.creditCents !== debit.debitCents) {
    throw new Error('Die Retoure benötigt eine belegte ursprüngliche Warenausgangsbuchung.');
  }
  return debit.debitCents;
}

function sourceValue(slice) {
  if (!id(slice?.lotId) || !positive(slice.quantity) || !Array.isArray(slice.sourceShares)
    || slice.sourceShares.some(row => !Number.isSafeInteger(row?.cents) || row.cents < 0)) {
    throw new Error('Der gebuchte Warenausgang benötigt vollständige FIFO-Wertanteile.');
  }
  const amount = slice.sourceShares.reduce((total, row) => total + BigInt(row.cents), 0n);
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('FIFO-Wertanteile überschreiten den Centbereich.');
  return Number(amount);
}

// Keeps returned units outside the saleable FIFO lots and reports historical cost evidence only.
export function projectV4QuarantinedReturns({ runId, shipments, postings, postingTrace, returns }) {
  if (!id(runId) || ![shipments, postings, returns].every(Array.isArray) || !(postingTrace instanceof Map)) {
    throw new TypeError('Die Retourenprüfung benötigt Belege und Buchungsspur eines V4-Laufs.');
  }
  const shipmentById = new Map();
  for (const shipment of shipments) {
    if (shipment?.type !== 'shipment' || shipment.runId !== runId || !id(shipment.id) || !id(shipment.sku)
      || !id(shipment.orderId) || !date(shipment.date) || !positive(shipment.quantity) || shipmentById.has(shipment.id)) {
      throw new Error('Warenausgänge müssen eindeutig sein und zum selben Lauf gehören.');
    }
    shipmentById.set(shipment.id, shipment);
  }
  const result = [];
  const returnById = new Map();
  const claimedSlices = new Set();
  const sourceRefs = new Set();
  let lastDate = '';
  for (const receipt of returns) {
    const fields = ['id', 'runId', 'shipmentId', 'orderId', 'sku', 'lotId', 'quantity', 'date', 'sourceRef'];
    if (receipt?.runId !== runId || !fields.filter(key => key !== 'quantity').every(key => id(receipt[key]))
      || !positive(receipt.quantity) || !date(receipt.date)) {
      throw new Error('Eine Retoure benötigt einen datierten Wareneingangsbeleg desselben Laufs.');
    }
    const fingerprint = JSON.stringify(fields.map(key => receipt[key]));
    if (returnById.has(receipt.id)) {
      if (returnById.get(receipt.id) !== fingerprint) throw new Error('Der Retourenbeleg widerspricht dem zuvor erfassten Beleg.');
      continue;
    }
    if (receipt.date < lastDate || sourceRefs.has(receipt.sourceRef)) {
      throw new Error('Retouren benötigen chronologische, eindeutige Belegquellen.');
    }
    const shipment = shipmentById.get(receipt.shipmentId);
    if (!shipment || shipment.orderId !== receipt.orderId || shipment.sku !== receipt.sku
      || receipt.date < shipment.date || receipt.quantity > shipment.quantity) {
      throw new Error('Die Retoure muss zu Artikel, Auftrag, Datum und Menge des Warenausgangs passen.');
    }

    const originalId = `warenausgang:${shipment.id}`;
    const history = postings.filter(entry => entry.sourceEventId === originalId || entry.correctionOf === originalId);
    if (history.some(entry => entry.runId !== runId || entry.sourceRef !== shipment.id || !date(entry.date)
      || entry.date < shipment.date)) {
      throw new Error('Die Warenausgangsbuchung muss zum Versand desselben Laufs gehören.');
    }
    const originals = history.filter(entry => entry.sourceEventId === originalId);
    if (originals.length > 1) throw new Error('Die ursprüngliche Warenausgangsbuchung muss eindeutig sein.');
    const original = originals[0];
    const slices = postingTrace.get(originalId)?.after;
    const booked = original && original.date <= receipt.date && Array.isArray(slices) && slices.length;
    const corrected = history.some(entry => entry.correctionOf === originalId && entry.date <= receipt.date);
    let originalCostCents = null;
    let pendingReason = 'original_cost_evidence_missing';
    if (booked) {
      const amount = originalPostingCents(original);
      const costs = slices.map(sourceValue);
      const quantity = slices.reduce((total, slice) => total + BigInt(slice.quantity), 0n);
      if (new Set(slices.map(slice => slice.lotId)).size !== slices.length || quantity !== BigInt(shipment.quantity)
        || costs.reduce((total, value) => total + BigInt(value), 0n) !== BigInt(amount)) {
        throw new Error('FIFO-Anteile müssen Menge und Centwert des Warenausgangs vollständig belegen.');
      }
      const index = slices.findIndex(slice => slice.lotId === receipt.lotId);
      if (index < 0 || receipt.quantity > slices[index].quantity) throw new Error('Die Retoure übersteigt den belegten FIFO-Anteil.');
      if (corrected) pendingReason = 'original_cost_corrected';
      else if (receipt.quantity !== slices[index].quantity) pendingReason = 'partial_fifo_slice';
      else {
        originalCostCents = costs[index];
        pendingReason = null;
      }
    }

    const sliceId = JSON.stringify([shipment.id, receipt.lotId]);
    if (claimedSlices.has(sliceId)) throw new Error('Der FIFO-Anteil ist bereits einem Retourenbeleg zugeordnet.');
    if (!booked && result.some(row => row.shipmentId === shipment.id && row.pendingReason === 'original_cost_evidence_missing')) {
      throw new Error('Für Warenausgänge ohne belegte FIFO-Anteile ist nur ein Rücknahmebeleg prüfbar.');
    }
    const priorQuantity = result.filter(row => row.shipmentId === shipment.id)
      .reduce((sum, row) => sum + BigInt(row.quarantinedQuantity), 0n);
    if (priorQuantity + BigInt(receipt.quantity) > BigInt(shipment.quantity)) {
      throw new Error('Die Summe der Retouren übersteigt die Versandmenge.');
    }
    result.push({
      id: receipt.id, shipmentId: shipment.id, lotId: receipt.lotId, sourceRef: receipt.sourceRef,
      date: receipt.date, period: receipt.date.slice(0, 7), quarantinedQuantity: receipt.quantity, saleableQuantityDelta: 0,
      status: pendingReason ? 'PENDING' : 'PASS', pendingReason, originalCostCents,
      originalPostingId: booked ? originalId : null,
    });
    returnById.set(receipt.id, fingerprint);
    claimedSlices.add(sliceId);
    sourceRefs.add(receipt.sourceRef);
    lastDate = receipt.date;
  }
  return result;
}
