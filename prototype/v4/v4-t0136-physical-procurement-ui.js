const dates = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'UTC' });
const quantities = new Intl.NumberFormat('de-DE');
const displayDate = date => dates.format(new Date(`${date}T12:00:00Z`));

export function mountV4PhysicalProcurementUI({ root, onPlace, onReceive, onInvoice, onPay }) {
  if (!root?.ownerDocument) return () => {};
  const doc = root.ownerDocument;
  function element(tag, text = '', className = '') {
    const node = doc.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }
  const heading = element('h2', 'Beschaffung und Materiallager');
  const summary = element('p', '', 'notice');
  summary.setAttribute('aria-live', 'polite');
  const form = element('form', '', 'toolbar-actions');
  function field(text, properties) {
    const label = element('label', text);
    const input = element('input');
    Object.assign(input, { required: true, ...properties });
    label.append(element('br'), input);
    form.append(label);
    return input;
  }
  const supplier = field('Lieferant', { type: 'text', maxLength: 80 });
  const material = field('Material', { type: 'text', maxLength: 80 });
  const unit = field('Einheit', { type: 'text', maxLength: 20, placeholder: 'z. B. kg' });
  const quantity = field('Menge', { type: 'number', min: '1', step: '1', value: '1', inputMode: 'numeric' });
  const expectedDate = field('Vereinbarter Liefertermin', { type: 'date' });
  const place = element('button', 'Bestellung erfassen', 'primary');
  place.type = 'submit';
  form.append(place);
  const open = element('div', '', 'event-list');
  const stockList = element('ul');
  const receiptList = element('div', '', 'event-list');
  root.append(heading, form, summary, element('h3', 'Offene Bestellungen'), open,
    element('h3', 'Materialbestand'), stockList,
    element('h3', 'Lieferantenrechnungen'), receiptList,
    element('p', 'Der Wareneingang erhöht die verfügbare Menge. Eine erfasste Rechnung erhöht die Verbindlichkeiten. Der Bankbestand ändert sich dabei nicht.', 'callout'));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (place.disabled) return;
    for (const input of [supplier, material, unit]) {
      input.setCustomValidity(input.value.trim() ? '' : 'Fülle dieses Feld aus.');
    }
    if (!form.reportValidity()) return;
    if (await onPlace({
      supplier: supplier.value.trim(), materialId: material.value.trim(), unit: unit.value.trim(),
      quantity: quantity.valueAsNumber, expectedDate: expectedDate.value,
    })) {
      material.value = '';
      quantity.value = '1';
    }
  });
  for (const input of [supplier, material, unit]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
  }

  return function render({ available = true, busy = false, date = null, purchases = [], stock = [], receipts = [], invoices = [], payments = [] }) {
    const disabled = busy || !available;
    for (const input of [supplier, material, unit, quantity, expectedDate, place]) input.disabled = disabled;
    if (date) {
      expectedDate.min = date;
      if (expectedDate.value && expectedDate.value < date) expectedDate.value = '';
    }
    summary.textContent = available
      ? (date ? `Aktueller Arbeitstag: ${displayDate(date)}` : '')
      : 'Beschaffung ist im regulären V4-Lauf verfügbar.';
    open.replaceChildren();
    const pending = purchases.filter(purchase => purchase.status === 'ordered');
    if (!pending.length) open.append(element('p', 'Keine offenen Bestellungen.', 'empty'));
    for (const purchase of pending) {
      const details = `${purchase.supplier} · ${quantities.format(purchase.quantity)} ${purchase.unit} · Lieferung ${displayDate(purchase.expectedDate)}`;
      const row = element('article', '', 'card panel');
      const receive = element('button', 'Wareneingang bestätigen', 'secondary');
      receive.type = 'button';
      receive.disabled = disabled || !date || date < purchase.expectedDate;
      receive.setAttribute('aria-label', `Wareneingang für ${purchase.materialId} bestätigen`);
      receive.addEventListener('click', () => onReceive(purchase.id));
      row.append(element('h4', purchase.materialId), element('p', details, 'event-detail'), receive);
      open.append(row);
    }
    stockList.replaceChildren();
    const availableStock = stock.filter(item => item.quantity > 0);
    if (!availableStock.length) stockList.append(element('li', 'Kein Material auf Lager.'));
    for (const item of availableStock) {
      stockList.append(element('li', `${item.materialId}: ${quantities.format(item.quantity)} ${item.unit}`));
    }
    receiptList.replaceChildren();
    if (!receipts.length) receiptList.append(element('p', 'Noch keine bestätigten Wareneingänge.'));
    const invoiceByReceipt = new Map(invoices.map(invoice => [invoice.receiptId, invoice]));
    const paymentByInvoice = new Map(payments.map(payment => [payment.invoiceId, payment]));
    for (const receipt of receipts) {
      const purchase = purchases.find(row => row.id === receipt.orderLineId);
      const row = element('article', '', 'card panel');
      row.append(element('h4', `${receipt.id} · ${purchase.supplier} · ${receipt.materialId}`));
      const invoice = invoiceByReceipt.get(receipt.id);
      if (invoice) {
        row.append(element('p', `Rechnung ${invoice.valuationRef} · ${(invoice.amountCents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })} netto`));
        const payment = paymentByInvoice.get(invoice.id);
        if (payment) {
          row.append(element('p', `Bezahlt am ${displayDate(payment.date)}`));
        } else {
          const pay = element('button', 'Rechnung vollständig bezahlen', 'secondary');
          Object.assign(pay, { type: 'button', disabled });
          pay.addEventListener('click', () => onPay(invoice.id));
          row.append(pay);
        }
      } else {
        const invoiceForm = element('form', '', 'toolbar-actions');
        const reference = doc.createElement('input');
        Object.assign(reference, { required: true, maxLength: 80, disabled });
        const net = doc.createElement('input');
        Object.assign(net, { required: true, inputMode: 'decimal', disabled });
        const refLabel = element('label', 'Rechnungsnummer');
        const netLabel = element('label', 'Belegter Nettobetrag in €');
        refLabel.append(element('br'), reference);
        netLabel.append(element('br'), net);
        const submit = element('button', 'Rechnung erfassen', 'secondary');
        Object.assign(submit, { type: 'submit', disabled });
        invoiceForm.append(refLabel, netLabel, submit);
        invoiceForm.addEventListener('submit', async event => {
          event.preventDefault();
          if (submit.disabled) return;
          const parts = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(net.value.trim());
          const amountCents = parts ? Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0')) : 0;
          const validAmount = Number.isSafeInteger(amountCents) && amountCents > 0;
          reference.setCustomValidity(reference.value.trim() ? '' : 'Rechnungsnummer eingeben.');
          net.setCustomValidity(validAmount ? '' : 'Positiven Betrag mit höchstens zwei Nachkommastellen eingeben.');
          if (invoiceForm.reportValidity()) {
            await onInvoice({ receiptId: receipt.id, valuationRef: reference.value.trim(), amountCents });
          }
        });
        reference.addEventListener('input', () => reference.setCustomValidity(''));
        net.addEventListener('input', () => net.setCustomValidity(''));
        row.append(invoiceForm);
      }
      receiptList.append(row);
    }
  };
}
