const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const labels = {
  support: 'Hilfskostenstelle Werkstatt',
  admin: 'Verwaltung',
  production: 'Fertigung',
};
const pendingText = {
  cost_sources_missing: 'Werkstattkostenbelege fehlen.',
  area_evidence_missing: 'Belegte Flächenanteile fehlen.',
  support_usage_missing: 'Die gemessene Nutzung der Hilfskostenstelle fehlt.',
  production_minutes_missing: 'Belegte Fertigungsminuten fehlen.',
};
const amount = cents => cents == null ? 'Offen' : euro.format(cents / 100);

export function mountV4LiveBabUI({ root, onRecord, onPay }) {
  if (!root?.ownerDocument) return () => {};
  const doc = root.ownerDocument;
  const dates = [];
  const forms = [];

  function element(tag, text = '', className = '') {
    const node = doc.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
  }

  function field(form, caption, options = {}, tag = 'input') {
    const label = element('label', caption);
    const input = element(tag);
    Object.assign(input, { required: true, ...options });
    input.addEventListener('input', () => input.setCustomValidity(''));
    label.append(element('br'), input);
    form.append(label);
    form.controls.push(input);
    return input;
  }

  function form(title, action) {
    const form = element('form', '', 'toolbar-actions');
    form.controls = [];
    forms.push(form);
    root.append(element('h3', title), form);
    const reference = field(form, 'Belegnummer', { type: 'text', maxLength: 100 });
    const finish = read => {
      const button = element('button', action, 'secondary');
      button.type = 'submit';
      form.controls.push(button);
      form.append(button);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;
        const sourceRef = reference.value.trim();
        reference.setCustomValidity(sourceRef ? '' : 'Belegnummer eingeben.');
        const fields = read();
        if (form.reportValidity() && await onRecord(form.recordType, { sourceRef, ...fields })) {
          reference.value = '';
        }
      });
    };
    return { form, finish };
  }

  function dateField(form) {
    const input = field(form, 'Belegdatum', { type: 'date' });
    dates.push(input);
    return input;
  }

  function unitsField(form, label, min = 0) {
    return field(form, label, { type: 'number', min: String(min), step: '1', inputMode: 'numeric' });
  }

  root.append(element('h2', 'Betriebsabrechnungsbogen'));
  const status = element('p', '', 'notice');
  status.setAttribute('aria-live', 'polite');
  root.append(status);

  const cost = form('Werkstattkosten', 'Kostenbeleg erfassen');
  cost.form.recordType = 'cost';
  const costDate = dateField(cost.form);
  const costAmount = field(cost.form, 'Belegter Betrag in €', { type: 'text', inputMode: 'decimal' });
  cost.finish(() => {
    const parts = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(costAmount.value.trim());
    const amountCents = parts ? Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0')) : -1;
    costAmount.setCustomValidity(Number.isSafeInteger(amountCents) && amountCents >= 0
      ? '' : 'Betrag in Euro mit höchstens zwei Nachkommastellen eingeben.');
    return { date: costDate.value, amountCents };
  });

  const area = form('Tatsächlich genutzte Flächen', 'Flächenbeleg erfassen');
  area.form.recordType = 'area';
  const areaDate = dateField(area.form);
  const areaSupport = unitsField(area.form, 'Werkstatt-Hilfsfläche (m²)');
  const areaAdmin = unitsField(area.form, 'Verwaltungsfläche (m²)');
  const areaProduction = unitsField(area.form, 'Fertigungsfläche (m²)');
  area.finish(() => ({ date: areaDate.value, units: {
    support: areaSupport.valueAsNumber, admin: areaAdmin.valueAsNumber, production: areaProduction.valueAsNumber,
  } }));

  const support = form('Nutzung der Hilfskostenstelle', 'Nutzungsbeleg erfassen');
  support.form.recordType = 'support';
  const supportDate = dateField(support.form);
  const helpAdmin = unitsField(support.form, 'Verwaltung (gemessene Einheiten)');
  const helpProduction = unitsField(support.form, 'Fertigung (gemessene Einheiten)');
  support.finish(() => ({ date: supportDate.value, units: {
    admin: helpAdmin.valueAsNumber, production: helpProduction.valueAsNumber,
  } }));

  const usage = form('Erfasste Fertigungszeit', 'Zeitbeleg erfassen');
  usage.form.recordType = 'usage';
  const lot = field(usage.form, 'Fertigungslos', {}, 'select');
  const minutes = unitsField(usage.form, 'Tatsächliche Fertigungsminuten', 1);
  usage.finish(() => ({ lotId: lot.value, minutes: minutes.valueAsNumber }));

  const capacity = element('form', '', 'toolbar-actions');
  capacity.controls = [];
  const availableMinutes = unitsField(capacity, 'Verfügbare Fertigungsminuten im ausgewählten Monat');
  const capacitySource = field(capacity, 'Kapazitätsbeleg', { type: 'text', maxLength: 100 });
  const capacitySummary = element('p', '', 'notice');
  capacitySummary.setAttribute('aria-live', 'polite');
  capacity.addEventListener('submit', event => event.preventDefault());
  let capacityContext = null;
  let workedMinutes = 0n;
  function renderCapacity() {
    const minutes = availableMinutes.valueAsNumber;
    const source = capacitySource.value.trim();
    if (!capacityContext || availableMinutes.value === '' || !Number.isSafeInteger(minutes) || minutes < 0 || !source) {
      capacitySummary.textContent = 'Ungenutzte Kapazität: offen. Belegte Istzeit, Kapazitätsbeleg und verfügbare Monatsminuten erforderlich.';
      return;
    }
    const difference = BigInt(minutes) - workedMinutes;
    const variance = difference < 0n ? `Überlast: ${-difference} Minuten` : `Ungenutzte Kapazität: ${difference} Minuten`;
    capacitySummary.textContent = `Beleg ${source} · ${minutes} Minuten verfügbar · ${workedMinutes} Minuten belegt · ${variance}`;
  }
  for (const control of capacity.controls) {
    control.addEventListener('change', renderCapacity);
  }
  root.append(element('h3', 'Kapazitätsvergleich'),
    element('p', 'Die Eingaben dienen dem Monatsvergleich und werden nicht im Spielstand gespeichert.'), capacity, capacitySummary);

  const result = element('div', '', 'event-list');
  root.append(element('h3', 'Verteilung der Werkstattkosten'), result);
  return function render({ available = true, busy = false, period = null, lots = [], projection = null,
    records = null, throughDate = null, materialCosts = new Map(), materialEvidence = new Map() }) {
    const dateDisabled = !available || busy || !period;
    for (const { controls } of forms) {
      for (const control of controls) control.disabled = dateDisabled;
    }
    for (const input of dates) {
      if (!period) continue;
      const first = `${period}-01`;
      const monthEnd = new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5)), 0)).toISOString().slice(0, 10);
      input.min = first;
      input.max = throughDate?.startsWith(period) ? throughDate : monthEnd;
      if (!input.value || input.value < first || input.value > input.max) input.value = input.max;
    }
    const previousLot = lot.value;
    lot.replaceChildren();
    const empty = element('option', 'Fertigungslos auswählen');
    empty.value = '';
    lot.append(empty);
    const offered = new Map();
    for (const row of lots) {
      const lotId = row.lotId ?? row.id;
      const name = row.name ?? row.orderId ?? lotId;
      const option = element('option', `${name} · ${lotId}`);
      option.value = lotId;
      offered.set(lotId, name);
      lot.append(option);
    }
    lot.value = offered.has(previousLot) ? previousLot : '';
    if (!offered.size) for (const control of usage.form.controls) control.disabled = true;
    status.textContent = !available ? 'Die Kostenerfassung ist im regulären V4-Lauf verfügbar.'
      : !period ? 'Die Kostenerfassung ist nach dem ersten Tagesabschluss verfügbar.' : `Monat ${period}`;
    result.replaceChildren();
    workedMinutes = (projection?.allocations ?? []).reduce((sum, row) => sum + BigInt(row.minutes), 0n);
    const nextContext = available && projection?.status === 'PASS' && projection.allocations.length ? `${projection.runId}|${period}` : null;
    if (nextContext !== capacityContext) {
      capacityContext = nextContext;
      availableMinutes.value = '';
      capacitySource.value = '';
    }
    for (const control of capacity.controls) control.disabled = !capacityContext || busy;
    renderCapacity();
    if (!projection) return;
    const open = projection.status !== 'PASS';
    result.append(element('h4', 'Kostenarten'),
      element('p', 'Kostenarten zeigen, was angefallen ist. Material gehört direkt zum Auftrag. Werkstattgemeinkosten werden über Kostenstellen verteilt.'));
    result.append(element('p', `Werkstattkosten: ${amount(projection.sourceCents)} · ${open ? 'Verteilung noch offen' : 'Verteilung berechnet'}`));
    for (const reason of projection.pendingReasons) {
      result.append(element('p', pendingText[reason] ?? 'Ein benötigter Beleg fehlt.', 'event-detail'));
    }
    if (projection.costCenters.length) result.append(element('h4', 'Kostenstellen'),
      element('p', 'Kostenstellen zeigen, in welchem Bereich die Kosten angefallen sind.'));
    for (const { type, fields } of records?.driverSources ?? []) {
      result.append(element('p', `${type === 'area' ? 'Flächenbeleg' : 'Nutzungsbeleg'} ${fields.sourceRef} · ${fields.date}`));
    }
    for (const center of projection.costCenters) {
      result.append(element('p', `${labels[center.kind] ?? center.id}: ${amount(center.cents)}`));
      const sources = center.kind === 'support'
        ? [...center.costSources, ...projection.supportTransfers.filter(transfer => transfer.supportId === center.id)]
        : center.costSources;
      if (sources.length) {
        const detail = element('details');
        detail.append(element('summary', `Belege für ${labels[center.kind] ?? center.id}`));
        for (const source of sources) {
          detail.append(element('p', `${source.sourceRef} · ${source.date} · ${amount(source.cents)}`));
        }
        result.append(detail);
      }
    }
    if (projection.allocations.length) result.append(element('h4', 'Kostenträger: Aufträge und Lose'),
      element('p', 'Kostenträger zeigen, für welchen Auftrag oder welches Los die Kosten angefallen sind.'));
    const allocatedCents = projection.allocations.reduce((sum, row) => sum + BigInt(row.cents), 0n);
    const rate = !open && workedMinutes > 0n
      ? euro.format(Number(allocatedCents) * 60 / Number(workedMinutes) / 100)
      : 'offen';
    result.append(element('p', `Ist-Verrechnungssatz Fertigung: ${rate === 'offen' ? rate : `${rate} je Stunde`}`),
      element('p', `Belegte Fertigungszeit: ${workedMinutes} Minuten`));
    for (const entry of projection.allocations) {
      result.append(element('p', `${offered.get(entry.lotId) ?? entry.orderId} · ${entry.lotId}: ${amount(entry.cents)} Werkstattanteil`));
      const detail = element('details');
      detail.append(element('summary', `Belege zu ${entry.lotId}`),
        element('p', `Zeitbeleg ${entry.sourceRef} · ${entry.minutes} Minuten`));
      for (const source of entry.costSources) {
        detail.append(element('p', `${source.sourceRef} · ${source.date} · ${amount(source.cents)}`));
      }
      const material = materialCosts.get(entry.orderId);
      const issue = materialEvidence.get(entry.orderId);
      if (issue) detail.append(element('p', `Materialbeleg ${issue.id} · ${issue.materialId} · ${amount(issue.costCents)}`));
      if (!open && material != null && Number.isSafeInteger(material + entry.cents)) {
        detail.append(element('p', `Belegtes Material und Werkstattanteil: ${amount(material + entry.cents)}`));
      }
      result.append(detail);
    }
    const sources = records?.costSources;
    if (sources?.length) {
      const list = element('ul');
      for (const { sourceRef, date, amountCents, payable, paidDate } of sources) {
        const item = element('li', `${sourceRef} · ${date} · ${amount(amountCents)}`);
        if (paidDate) item.append(element('span', ` · Bezahlt am ${paidDate}`));
        else if (payable) {
          const button = element('button', 'Werkstattbeleg vollständig bezahlen', 'secondary');
          Object.assign(button, { type: 'button', disabled: dateDisabled });
          button.addEventListener('click', () => onPay(sourceRef));
          item.append(button);
        }
        list.append(item);
      }
      result.append(element('h4', 'Erfasste Kostenbelege'), list);
    }
  };
}
