const isPositiveInteger = value => Number.isSafeInteger(value) && value > 0;
const isId = value => typeof value === 'string' && value.trim() === value && value.length > 0;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

// Projection only: the caller provides accepted source events, including any authorized payment.
export function projectV4SupplierJournal({ runId, events }) {
  if (!isId(runId) || !Array.isArray(events)) throw new TypeError('Ein Lauf und seine Beschaffungsbelege sind erforderlich.');
  const byReceipt = new Map();
  const invoices = new Map();
  const stock = new Map();
  const ids = new Set();
  const journal = [];
  let bankEffectCents = 0;
  let payableCents = 0;
  let previousDate = '';

  for (const event of events) {
    if (event?.runId !== runId || !isId(event.id) || ids.has(event.id)
      || !isDate(event.date) || event.date < previousDate) throw new Error('Ungültige, doppelte oder ungeordnete Beschaffungsevidenz.');
    ids.add(event.id);
    previousDate = event.date;
    const post = (debit, credit, cents) => journal.push({
      sourceEventId: event.id, date: event.date, period: event.date.slice(0, 7), debit, credit, cents,
    });

    if (event.type === 'receipt_accepted') {
      if (!isId(event.orderLineId) || !isId(event.materialId) || !isId(event.unit)
        || !isPositiveInteger(event.quantity)) throw new Error('Wareneingang ohne Bestellposition oder bestätigte Menge.');
      const item = stock.get(event.materialId) ?? { materialId: event.materialId, unit: event.unit,
        quantity: 0, pendingQuantity: 0, valueCents: 0 };
      if (item.unit !== event.unit) throw new Error('Materialeinheit stimmt nicht mit dem Lager überein.');
      item.quantity += event.quantity;
      item.pendingQuantity += event.quantity;
      if (!Number.isSafeInteger(item.quantity)) throw new RangeError('Lagermenge ist zu groß.');
      stock.set(event.materialId, item);
      byReceipt.set(event.id, { ...event, invoiceId: null, inventoryCostCents: null });
    } else if (event.type === 'supplier_invoice') {
      const receipt = byReceipt.get(event.receiptId);
      if (!receipt || receipt.invoiceId !== null || receipt.orderLineId !== event.orderLineId
        || receipt.quantity !== event.quantity || !isPositiveInteger(event.amountCents)) {
        throw new Error('Lieferantenrechnung stimmt nicht mit dem akzeptierten Wareneingang überein.');
      }
      receipt.invoiceId = event.id;
      const valued = event.valuationStatus === 'documented_inventory_cost';
      if (valued && (!isPositiveInteger(event.inventoryCostCents) || event.inventoryCostCents !== event.amountCents
        || !isId(event.valuationRef))) throw new Error('Bewerteter Lagerzugang benötigt einen passenden Kostenbeleg.');
      receipt.inventoryCostCents = valued ? event.inventoryCostCents : null;
      invoices.set(event.id, { amountCents: event.amountCents, paid: false, valued });
      payableCents += event.amountCents;
      if (valued) {
        const item = stock.get(receipt.materialId);
        item.pendingQuantity -= receipt.quantity;
        item.valueCents += event.inventoryCostCents;
        if (!Number.isSafeInteger(item.valueCents)) throw new RangeError('Lagerwert überschreitet den Centbereich.');
        post('Rohmaterial', 'Verbindlichkeiten', event.amountCents);
      }
    } else if (event.type === 'supplier_payment') {
      const invoice = invoices.get(event.invoiceId);
      if (!invoice || invoice.paid || event.amountCents !== invoice.amountCents || !isId(event.authorizationRef)) {
        throw new Error('Lieferantenzahlung benötigt einen offenen Beleg und eine Vollzahlungsfreigabe.');
      }
      invoice.paid = true;
      payableCents -= event.amountCents;
      bankEffectCents -= event.amountCents;
      if (invoice.valued) post('Verbindlichkeiten', 'Bank', event.amountCents);
    } else if (event.type === 'material_issue') {
      const item = stock.get(event.materialId);
      if (!item || item.unit !== event.unit || !isId(event.costObjectId)
        || !isPositiveInteger(event.quantity) || event.quantity > item.quantity) {
        throw new Error('Materialentnahme benötigt ausreichenden Bestand, Einheit und Kostenträger.');
      }
      if (item.pendingQuantity > 0) throw new Error('Materialentnahme wartet auf die Bewertung offener Zugänge.');
      const numerator = BigInt(item.valueCents) * BigInt(event.quantity);
      const denominator = BigInt(item.quantity);
      const costCents = Number((numerator * 2n + denominator) / (denominator * 2n));
      item.quantity -= event.quantity;
      item.valueCents -= costCents;
      post('Unfertige Erzeugnisse', 'Rohmaterial', costCents);
      Object.assign(journal.at(-1), { materialId: event.materialId, unit: event.unit,
        quantity: event.quantity, costObjectId: event.costObjectId });
    } else {
      throw new Error('Unbekannter Beschaffungsbeleg.');
    }
    if (!Number.isSafeInteger(payableCents) || !Number.isSafeInteger(bankEffectCents)) {
      throw new RangeError('Beschaffungssalden überschreiten den Centbereich.');
    }
  }

  const receipts = [...byReceipt.values()];
  return { journal, receipts, stock: [...stock.values()], payableCents, bankEffectCents,
    valuationPending: receipts.some(receipt => receipt.inventoryCostCents === null) };
}
