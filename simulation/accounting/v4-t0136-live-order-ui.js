const currency = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const dates = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'UTC' });
const steps = {
  created: { status: 'Erfasst', action: 'Fertigung bestätigen', handler: 'onProduce' },
  produced: { status: 'Gefertigt', action: 'Versand bestätigen', handler: 'onShip' },
  shipped: { status: 'Versandt', action: 'Rechnung stellen', handler: 'onInvoice' },
  invoiced: { status: 'Rechnung gestellt' },
};

export function mountV4LiveOrderUI({ root, onCreate, onProduce, onShip, onInvoice }) {
  if (!root?.ownerDocument) return () => {};
  const doc = root.ownerDocument;
  const handlers = { onProduce, onShip, onInvoice };
  function element(tag, text, className) {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function field(labelText, properties, initialValue = '') {
    const label = element('label', labelText);
    const input = element('input');
    Object.assign(input, { required: true, ...properties, value: initialValue });
    label.append(element('br'), input);
    form.append(label);
    return input;
  }

  const heading = element('h2', 'Eigene Aufträge');
  const summary = element('p', '', 'notice');
  summary.setAttribute('aria-live', 'polite');
  const form = element('form', '', 'toolbar-actions');
  const name = field('Auftragsname', { type: 'text', maxLength: 80 });
  const quantity = field('Stückzahl', { type: 'number', min: '1', step: '1', inputMode: 'numeric' }, '1');
  const price = field('Netto-Gesamtpreis in €', { type: 'text', inputMode: 'decimal', placeholder: 'z. B. 120,00' });
  const materialName = field('Material für den Auftrag', { type: 'text', maxLength: 80, required: false });
  const materialUnit = field('Materialeinheit', { type: 'text', maxLength: 24, required: false });
  const materialQuantity = field('Materialmenge für den gesamten Auftrag', { type: 'number', min: '1', step: '1', required: false });
  const create = element('button', 'Auftrag erfassen', 'primary');
  create.type = 'submit';
  const entries = element('div', '', 'event-list');
  const note = element('p', 'Jede Auftragsaktion schließt den aktuellen Arbeitstag ab. Ohne belegte Herstellkosten bleibt die Bestandsbewertung offen.', 'callout');
  form.append(create);
  root.append(heading, form, summary, entries, note);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (create.disabled) return;
    const cleanedName = name.value.trim();
    const rawPrice = price.value.trim();
    name.setCustomValidity(cleanedName ? '' : 'Gib einen Auftragsnamen ein.');
    price.setCustomValidity(/^\d+(?:[.,]\d{1,2})?$/.test(rawPrice) ? '' : 'Gib den Betrag mit höchstens zwei Nachkommastellen ein.');
    if (!form.reportValidity()) return;
    const [whole, fraction = ''] = rawPrice.split(/[.,]/);
    const netCents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(netCents) || netCents <= 0) {
      price.setCustomValidity('Gib einen positiven Preis in Euro ein.');
      price.reportValidity();
      return;
    }
    const material = materialName.value || materialUnit.value || materialQuantity.value ? {
      materialId: materialName.value.trim(), unit: materialUnit.value.trim(), quantity: materialQuantity.valueAsNumber,
    } : undefined;
    if (await onCreate({ name: cleanedName, quantity: quantity.valueAsNumber, netCents, material })) {
      name.value = '';
      quantity.value = '1';
      price.value = '';
      materialName.value = '';
      materialUnit.value = '';
      materialQuantity.value = '';
    }
  });
  name.addEventListener('input', () => name.setCustomValidity(''));
  price.addEventListener('input', () => price.setCustomValidity(''));

  return function render({ orders = [], date = null, busy = false, available = true, materialCosts = new Map(),
    shipmentMaterialCosts = new Map(), shipmentProductionCosts = new Map(), bookedShipmentCosts = new Map(), invoices = [] }) {
    const disabled = busy || !available;
    for (const control of [name, quantity, price, materialName, materialUnit, materialQuantity, create]) control.disabled = disabled;
    summary.textContent = !available
      ? 'Eigene Aufträge sind im regulären V4-Lauf verfügbar.'
      : date ? `Buchungsdatum: ${dates.format(new Date(`${date}T12:00:00Z`))}` : '';
    entries.replaceChildren();
    if (!orders.length) {
      entries.append(element('p', 'Noch keine eigenen Aufträge.', 'empty'));
      return;
    }
    const invoiceById = new Map(invoices.map(invoice => [invoice.invoiceId, invoice]));
    for (const order of orders) {
      const step = steps[order.status];
      const row = element('article', '', 'card panel');
      const details = element('p', `${order.quantity} Stück · ${currency.format(order.netCents / 100)} netto`, 'event-detail');
      row.append(element('h3', order.name), details);
      if (order.material) row.append(element('p',
        `Materialbedarf: ${order.material.quantity} ${order.material.unit} ${order.material.materialId}`, 'event-detail'));
      if (materialCosts.has(order.id)) {
        const cost = materialCosts.get(order.id);
        row.append(element('p', cost === null ? 'Materialverbrauch noch unbewertet'
          : `Bewerteter Materialverbrauch: ${currency.format(cost / 100)}`, 'event-detail'));
      }
      if (shipmentMaterialCosts.has(order.id)) {
        const cost = shipmentMaterialCosts.get(order.id);
        row.append(element('p', cost === null ? 'Materialanteil beim Versand noch unbewertet'
          : `Materialanteil beim Versand: ${currency.format(cost / 100)}`, 'event-detail'));
        const booked = bookedShipmentCosts.get(order.id);
        const valuation = shipmentProductionCosts.get(order.id);
        if (booked) {
          row.append(element('p', `Herstellkosten gebucht: ${currency.format(booked.cents / 100)} · ${booked.date}`, 'event-detail'));
        } else if (valuation?.fullCostCents != null) {
          row.append(element('p', `Belegte Herstellkosten: ${currency.format(valuation.fullCostCents / 100)} · Belegstand ${valuation.valuationAvailableDate}`, 'event-detail'));
          if (!valuation.valuationOnShipment) row.append(element('p', 'Nachträglich belegt. Korrekturbuchung offen.', 'event-detail'));
        } else {
          row.append(element('p', 'Vollständige Herstellkosten offen.', 'event-detail'));
        }
      }
      const invoice = invoiceById.get(order.invoiceId);
      const paymentStatus = invoice?.terminalEventProcessedOn
        ? (invoice.terminalOutcome === 'full_payment' ? 'Bezahlt' : 'Forderung ausgefallen') : null;
      if (step) row.append(element('p', paymentStatus ?? step.status, 'event-title'));
      if (step?.action) {
        const action = element('button', step.action, 'secondary');
        action.type = 'button';
        action.disabled = disabled;
        action.setAttribute('aria-label', `${step.action} für ${order.name}`);
        action.addEventListener('click', () => handlers[step.handler](order.id));
        row.append(action);
      }
      entries.append(row);
    }
  };
}
