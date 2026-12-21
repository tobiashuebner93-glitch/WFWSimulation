const materials = { steel: 'Stahl', fasteners: 'Normteile' };
const profiles = {
  local: { label: 'Baumarkt', amount: 4, prices: [8000, 2000], freight: 0, lead: 0, delay: 0, reliability: 'sofort bei Abholung', damaged: 0 },
  online: { label: 'Onlinehändler', amount: 6, prices: [6000, 1500], freight: 1800, lead: 2, delay: 2, reliability: '95 % Planwert', damaged: 0 },
  wholesale: { label: 'Großhandel', amount: 10, prices: [4800, 1200], freight: 3500, lead: 3, delay: 0, reliability: '98 % Planwert', damaged: 1 },
};
const carriers = {
  standard: { label: 'Standardfracht', lead: 2, price: 3500 },
  express: { label: 'Expressfracht', lead: 1, price: 6500 },
};
const warehouse = { raw: 14, finished: 2, quarantine: 2, overflow: 8 };
const availableMinutes = 180;
const openingCash = 1000000;
const formatEuro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = cents => formatEuro.format(cents / 100);
const total = values => values.reduce((sum, n) => sum + n, 0);
const stockValue = lots => total(lots.map(lot => lot.value));
const allMaterials = Object.keys(materials);
const overflowCount = state => total(allMaterials.map(id => state.overflow[id].length));

function workingDate(day) {
  const dates = new Date(Date.UTC(2027, 0, 4 + day - 1 + 2 * Math.floor((day - 1) / 5)));
  return dates.toISOString().slice(0, 10);
}
function initial() {
  return {
    dayNumber: 1, remainingMinutes: availableMinutes, cash: openingCash, optimized: false, purchases: [], records: [],
    cashEvents: [], time: [], valueDays: 0, occupiedPeak: 3,
    raw: { steel: [{ value: 7000, source: 'START' }, { value: 7000, source: 'START' }],
      fasteners: [{ value: 1800, source: 'START' }] },
    overflow: { steel: [], fasteners: [] }, writtenOff: { steel: [], fasteners: [] },
    supplyAdded: { steel: 0, fasteners: 0 }, supplyAddedCents: 0,
    orders: [
      { id: 'A', label: 'Winkel', need: { steel: 4, fasteners: 2 }, due: 7, invoiceCents: 85000, stage: 'waiting' },
      { id: 'B', label: 'Grundplatten', need: { steel: 3, fasteners: 3 }, due: 9, invoiceCents: 78000, stage: 'waiting' },
    ],
  };
}
const formatDay = state => workingDate(state.dayNumber);
const locationOf = (state, stage) => state.orders.filter(order => order.stage === stage);
const awaiting = state => state.purchases.filter(row => row.status === 'ordered' || row.status === 'replacement');
const blockedSupplies = state => state.purchases.filter(row => ['defect', 'reported'].includes(row.status));
const expectedUnits = row => row.status === 'replacement' ? row.damaged : row.units;

function balances(state) {
  const held = state.orders.filter(row => row.stage === 'reserved');
  const rawCount = total(allMaterials.map(id => state.raw[id].length + total(held.map(order => order.reserved[id].length))));
  const stockCost = total(allMaterials.map(id => stockValue(state.raw[id]) + stockValue(state.overflow[id]))) +
    total(held.map(order => order.valueCents)) +
    total(state.orders.filter(row => ['cut', 'finished', 'prepared', 'return'].includes(row.stage)).map(row => row.valueCents));
  return { rawCount, finishedCount: locationOf(state, 'finished').length + locationOf(state, 'prepared').length,
    quarantineCount: locationOf(state, 'return').length + blockedSupplies(state).length, stockCost };
}
function note(state, view, id, title, detail) {
  state.records.push({ view, id, title, detail: formatDay(state) + ' · ' + detail });
}
function useTime(state, id, planned, compact = planned) {
  const minutes = state.optimized ? compact : planned;
  if (minutes > state.remainingMinutes) throw new Error('Das Team hat für diesen Vorgang heute keine Zeit mehr.');
  state.remainingMinutes -= minutes;
  state.time.push({ id, planned, minutes, date: formatDay(state) });
}
function mutateCash(state, id, signedCents) {
  state.cash += signedCents;
  state.cashEvents.push({ id, signedCents, date: formatDay(state) });
}
function consumeUnitValues(quantity, amount) {
  const low = Math.floor(amount / quantity);
  const rest = amount % quantity;
  return Array.from({ length: quantity }, (_, index) => low + Number(index < rest));
}
function registerRaw(state, purchase, lots) {
  state.raw[purchase.material].push(...lots);
  state.supplyAdded[purchase.material] += lots.length;
  state.supplyAddedCents += stockValue(lots);
}
function supplyString(state, id) {
  const need = total(state.orders.filter(order => order.stage === 'waiting').map(order => order.need[id]));
  const expected = total(awaiting(state).filter(row => row.material === id).map(expectedUnits));
  return materials[id] + ' · Bedarf ' + need + ' · frei ' + state.raw[id].length +
    ' · erwartet ' + expected + ' · offene Fehlmenge ' + Math.max(0, need - state.raw[id].length - expected);
}

function buildChoices(state) {
  const available = { purchasing: [], inventory: [], production: [], shipping: [], improvement: [] };
  const handlers = new Map();
  const add = (view, id, label, apply) => {
    available[view].push({ id, label });
    handlers.set(id, apply);
  };
  add('purchasing', 'next-day', 'Nächster Arbeitstag', () => {
    state.valueDays += balances(state).stockCost;
    state.dayNumber++;
    state.remainingMinutes = availableMinutes;
    for (const purchase of awaiting(state).filter(row => row.planned === state.dayNumber && row.eta > row.planned)) {
      note(state, 'purchasing', purchase.id + '-VERZUG', 'Liefertermin verschoben',
        purchase.label + ' · zuerst ' + workingDate(purchase.planned) + ', nun ' + workingDate(purchase.eta) + '.');
    }
  });
  const liabilities = total(state.purchases.filter(row => !row.paid).map(row => row.valueCents));
  for (const [supplier, profile] of Object.entries(profiles)) {
    for (const [index, material] of allMaterials.entries()) {
      if (blockedSupplies(state).some(p => p.material === material)) continue;
      const price = profile.amount * profile.prices[index] + profile.freight;
      if (state.cash - liabilities < price || state.purchases.some(p => p.material === material && p.status === 'ordered')) continue;
      add('purchasing', 'buy-' + supplier + '-' + material, profile.label + ' · ' + profile.amount + ' ' + materials[material] +
        ' · ' + euro(price), () => {
        const id = 'PO-' + String(state.purchases.length + 1).padStart(3, '0');
        const planned = state.dayNumber + profile.lead;
        const eta = planned + profile.delay;
        state.purchases.push({ id, supplier, label: profile.label, material, units: profile.amount, valueCents: price,
          planned, eta, status: 'ordered', paid: false, damaged: 0, orderDate: formatDay(state) });
        note(state, 'purchasing', id, 'Bestellung', profile.amount + ' ' + materials[material] + ', ' +
          euro(price) + ' inkl. ' + euro(profile.freight) + ' Fracht netto · geplanter Eingang ' + workingDate(planned) + '.');
      });
    }
  }
  for (const p of state.purchases) {
    if (['ordered', 'replacement'].includes(p.status) && p.eta <= state.dayNumber && state.remainingMinutes >= (state.optimized ? 22 : 35)) {
      const replacement = p.status === 'replacement';
      const damaged = !replacement && profiles[p.supplier].damaged;
      const units = replacement ? p.damaged : p.units - damaged;
      const count = balances(state);
      if (count.rawCount + units <= warehouse.raw && (!damaged || count.quarantineCount < warehouse.quarantine)) {
        add('inventory', 'receive-' + p.id, (replacement ? 'Ersatz prüfen · ' : 'Eingang prüfen · ') + p.id, () => {
          useTime(state, p.id + (replacement ? '-ERSATZ' : '-EINGANG'), 35, 22);
          const amounts = consumeUnitValues(p.units, p.valueCents);
          const selected = replacement ? amounts.slice(0, p.damaged) : amounts.slice(damaged);
          registerRaw(state, p, selected.map(value => ({ value, source: p.id })));
          p.status = damaged ? 'defect' : 'stored';
          p.damaged = damaged || 0;
          p.invoiceDay = damaged ? null : state.dayNumber;
          note(state, 'inventory', p.id + (replacement ? '-ERSATZ' : '-WE'), replacement ? 'Ersatz geprüft' : 'Wareneingang geprüft',
            units + ' ' + materials[p.material] + ' eingelagert. ' +
            (damaged ? damaged + ' Stück mit sichtbarem Mangel gesperrt. Bitte unverzüglich melden. ' : 'Menge und Zustand in Ordnung. ') +
            'Vor Einlagerung Platz geprüft. Wareneingang ist keine Zahlung.');
        });
      } else if (!state.records.some(row => row.id === p.id + '-KAP-' + state.dayNumber)) {
        add('inventory', 'block-' + p.id, 'Kapazitätskonflikt dokumentieren · ' + p.id, () => {
          const id = p.id + '-KAP-' + state.dayNumber;
          if (state.records.some(row => row.id === id)) throw new Error('Der Kapazitätskonflikt wurde heute bereits dokumentiert.');
          note(state, 'inventory', id, 'Eingang nicht freigegeben',
            'Rohwarenlager oder Sperrfläche belegt. Bestand durch Verbrauch oder Umlagerung ins Ausweichlager entlasten, danach erneut prüfen.');
        });
      }
    }
    if (p.status === 'defect') {
      add('inventory', 'notify-' + p.id, 'Sichtbaren Mangel melden · ' + p.id, () => {
        p.status = 'reported';
        note(state, 'inventory', p.id + '-RUEGE', 'Mängelanzeige an Lieferanten',
          'Bezug ' + p.id + '-WE. Mangel getrennt dokumentiert und Anzeige erfasst. Ersatz ist bis zur Bestätigung offen.');
      });
    }
    if (p.status === 'reported') {
      add('inventory', 'confirm-' + p.id, 'Lieferantenzusage für Ersatz erfassen · ' + p.id, () => {
        p.status = 'replacement';
        p.eta = state.dayNumber + 2;
        note(state, 'inventory', p.id + '-ZUSAGE', 'Lieferant bestätigt Ersatz',
          'Bezug ' + p.id + '-RUEGE. Gesperrte Ware wurde laut Fallvereinbarung gleichzeitig zurückgegeben. Ersatz erwartet am ' + workingDate(p.eta) + '.');
      });
    }
    if (p.status === 'stored' && !p.paid && state.cash >= p.valueCents) {
      add('purchasing', 'pay-' + p.id, 'Lieferantenrechnung bezahlen · ' + p.id, () => {
        p.paid = true;
        mutateCash(state, p.id, -p.valueCents);
        note(state, 'purchasing', p.id + '-ZAHL', 'Lieferantenzahlung',
          euro(p.valueCents) + ' aus Rechnung zum vollständigen Eingang ' + workingDate(p.invoiceDay) + '.');
      });
    }
  }
  for (const id of allMaterials) {
    const out = Math.min(4, state.raw[id].length, warehouse.overflow - overflowCount(state));
    const inbound = Math.min(4, state.overflow[id].length, warehouse.raw - balances(state).rawCount);
    const transfer = (quantity, prefix, from, to, label) => {
      if (quantity <= 0 || state.remainingMinutes < 10) return;
      add('inventory', prefix + '-' + id, label + ' · ' + quantity + ' ' + materials[id], () => {
        const ref = 'UML-' + (state.time.length + 1);
        useTime(state, ref, 10);
        to[id].push(...from[id].splice(0, quantity));
        note(state, 'inventory', ref, label, quantity + ' ' + materials[id] + ' · 10 min · unveränderter Bestandswert.');
      });
    };
    transfer(out, 'overflow', state.raw, state.overflow, 'In Ausweichlager umlagern');
    transfer(inbound, 'retrieve', state.overflow, state.raw, 'Aus Ausweichlager zurückholen');
    const blockedArrival = awaiting(state).some(row => row.eta <= state.dayNumber &&
      balances(state).rawCount + (row.status === 'replacement' ? row.damaged : row.units - profiles[row.supplier].damaged) > warehouse.raw);
    if (blockedArrival && !out && state.raw[id].length && state.remainingMinutes >= 10) {
      const quantity = Math.min(4, state.raw[id].length);
      add('inventory', 'recycle-' + id, quantity + ' ' + materials[id] + ' ohne Erlös ausbuchen und verwerten', () => {
        const ref = 'VERW-' + (state.time.length + 1);
        useTime(state, ref, 10);
        const retired = state.raw[id].splice(0, quantity);
        state.writtenOff[id].push(...retired);
        note(state, 'inventory', ref, 'Bestandsabgang zur Verwertung',
          quantity + ' ' + materials[id] + ' · Wertabgang ' + euro(stockValue(retired)) + ' · 10 min · keine Einzahlung.');
      });
    }
  }
  for (const order of state.orders) addOrderChoices(state, order, add, liabilities);
  if (!state.optimized && !state.time.some(row => row.id.includes('EINGANG') || row.id.includes('VORBEREITUNG'))) {
    add('improvement', 'enable-checklist', 'Standardisierte Eingangs- und Versandcheckliste einführen', () => {
      state.optimized = true;
      note(state, 'improvement', 'CHECKLISTE', 'Verbesserung eingeführt',
        'Prüf- und Packfolge standardisiert. Zeiten bleiben je Vorgang mit der bisherigen Arbeitsweise vergleichbar.');
    });
  }
  return { available, handlers };
}

function addOrderChoices(state, order, add, liabilities) {
  const id = order.id;
  const addAction = (view, action, label, run) => add(view, action + '-' + id, order.label + ' · ' + label, run);
  if (order.stage === 'waiting' && allMaterials.every(material => state.raw[material].length >= order.need[material])) {
    addAction('production', 'reserve', 'Material reservieren', () => {
      order.reserved = Object.fromEntries(allMaterials.map(material => [
        material, state.raw[material].splice(0, order.need[material]),
      ]));
      order.valueCents = total(allMaterials.map(material => stockValue(order.reserved[material])));
      order.stage = 'reserved';
      note(state, 'production', id + '-RES', 'Material reserviert',
        order.label + ' · ' + order.need.steel + ' Stahl / ' + order.need.fasteners + ' Normteile ausschließlich für diesen Auftrag.');
    });
  }
  if (order.stage === 'reserved' && state.remainingMinutes >= 70) {
    addAction('production', 'cut', 'Zuschneiden und Material entnehmen · 70 min', () => {
      useTime(state, id + '-ZUSCHNITT', 70);
      order.stage = 'cut';
      note(state, 'production', id + '-ZUSCHNITT', 'Material einmalig entnommen und zugeschnitten',
        order.label + ' · Wert ' + euro(order.valueCents) + ' im laufenden Auftrag.');
    });
  }
  if (order.stage === 'cut' && state.remainingMinutes >= 50 && balances(state).finishedCount < warehouse.finished) {
    addAction('production', 'assemble', 'Montieren und prüfen · 50 min', () => {
      useTime(state, id + '-MONTAGE', 50);
      order.stage = 'finished';
      note(state, 'production', id + '-FG', 'Fertigware im Lager',
        order.label + ' · Montage und Prüfung beendet. Fertigbestand bis zum Warenausgang.');
    });
  }
  if (order.stage === 'finished' && state.remainingMinutes >= (state.optimized ? 20 : 30)) {
    addAction('shipping', 'prepare', 'Verpacken und Versandbeleg vorbereiten', () => {
      useTime(state, id + '-VORBEREITUNG-' + (order.returns ?? 0), 30, 20);
      order.stage = 'prepared';
      note(state, 'shipping', id + '-PACK-' + (order.returns ?? 0), 'Versand vorbereitet',
        order.label + ' · bis zur Übergabe weiterhin Fertigbestand.');
    });
  }
  if (order.stage === 'prepared' && state.remainingMinutes >= 10) {
    for (const [key, carrier] of Object.entries(carriers)) {
      if (state.cash - liabilities < carrier.price) continue;
      addAction('shipping', 'send-' + key, carrier.label + ' · ' + euro(carrier.price), () => {
        const ref = id + '-WA-' + (order.returns ?? 0);
        useTime(state, ref, 10);
        mutateCash(state, ref, -carrier.price);
        order.stage = 'transit';
        order.eta = state.dayNumber + carrier.lead;
        note(state, 'shipping', ref, 'Übergabe an Frachtführer',
          order.label + ' · ' + carrier.label + ', Kosten ' + euro(carrier.price) +
          ', erwarteter Empfängertermin ' + workingDate(order.eta) + '.');
      });
    }
  }
  if (order.stage === 'transit' && order.eta <= state.dayNumber) {
    addAction('shipping', 'deliver', 'Empfängerzustellung dokumentieren', () => {
      order.stage = 'delivered';
      order.deliveryDay = state.dayNumber;
      const round = order.returns ?? 0;
      note(state, 'shipping', id + '-ZUST-' + round, 'Empfänger bestätigt Empfang',
        order.label + ' · Empfangsbeleg für ' + id + '-WA-' + round +
        (state.dayNumber > order.due ? ' · nach Zieltermin.' : ' · im Zieltermin.'));
      order.paymentDue ??= state.dayNumber + 10;
    });
  }
  if (order.paymentDue && !order.paid && order.paymentDue <= state.dayNumber && order.stage === 'delivered') {
    addAction('shipping', 'collect', 'Kundenzahlung erfassen', () => {
      order.paid = true;
      mutateCash(state, id + '-BANK', order.invoiceCents);
      note(state, 'shipping', id + '-BANK', 'Kundenzahlung', euro(order.invoiceCents) + ' mit Empfängerbezug.');
    });
  }
  if (id === 'A' && order.stage === 'delivered' && !order.returns && balances(state).quarantineCount < warehouse.quarantine) {
    addAction('shipping', 'return', 'Kundenretoure annehmen und sperren', () => {
      order.returns = 1;
      order.stage = 'return';
      note(state, 'shipping', id + '-RET', 'Rückfluss in Sperrbestand',
        order.label + ' · Rücknahme zu ' + id + '-ZUST-0. Fertigwarenbestand bleibt gesperrt.');
    });
  }
  if (order.stage === 'return' && !order.returnChecked && state.remainingMinutes >= 20) {
    addAction('shipping', 'inspect-return', 'Retoure prüfen · 20 min', () => {
      useTime(state, id + '-RET-PR', 20);
      order.returnChecked = true;
      note(state, 'shipping', id + '-RET-PR', 'Rückfluss geprüft', 'Nacharbeit der Einheit und Ersatzversand vereinbart.');
    });
  }
  if (order.stage === 'return' && order.returnChecked && state.remainingMinutes >= 35 && balances(state).finishedCount < warehouse.finished) {
    addAction('shipping', 'rework-return', 'Nacharbeiten und freigeben · 35 min', () => {
      useTime(state, id + '-RET-NACH', 35);
      order.stage = 'finished';
      note(state, 'shipping', id + '-RET-NACH', 'Nacharbeit freigegeben',
        order.label + ' · aus Sperrfläche in Fertigwarenlager umgelagert. Ersatzversand steht aus.');
    });
  }
}

const stageName = {
  waiting: 'Materialbedarf offen', reserved: 'Material reserviert', cut: 'Zugeschnitten',
  finished: 'Im Fertigwarenlager', prepared: 'Verpackt im Fertigwarenlager', transit: 'Beim Frachtführer',
  delivered: 'Empfang bestätigt', return: 'Gesperrte Kundenretoure',
};

function audit(state, count) {
  const openingUnits = { steel: 2, fasteners: 1 };
  const accountedCents = total(allMaterials.map(id => stockValue(state.raw[id]) + stockValue(state.overflow[id]) + stockValue(state.writtenOff[id]))) +
    total(state.orders.filter(row => row.stage !== 'waiting').map(row => row.valueCents));
  const balance = openingCash + total(state.cashEvents.map(row => row.signedCents));
  if (state.cash !== balance || state.cash < 0 || count.rawCount > warehouse.raw || count.finishedCount > warehouse.finished ||
    count.quarantineCount > warehouse.quarantine || overflowCount(state) > warehouse.overflow || accountedCents !== 15800 + state.supplyAddedCents ||
    !allMaterials.every(id => openingUnits[id] + state.supplyAdded[id] === state.raw[id].length + state.overflow[id].length + state.writtenOff[id].length +
      total(state.orders.filter(row => row.stage !== 'waiting').map(row => row.reserved[id].length)))) {
    throw new Error('Bestands- oder Geldabgleich fehlgeschlagen.');
  }
}
function createProjection(state) {
  const { available } = buildChoices(state);
  const count = balances(state);
  audit(state, count);
  const shipped = state.cashEvents.filter(row => row.id.includes('-WA-'));
  const purchasePaid = state.cashEvents.filter(row => row.id.startsWith('PO-'));
  const labourRows = state.time.filter(row => /EINGANG|ERSATZ|VORBEREITUNG|WA-|UML-|VERW-/.test(row.id));
  const labourMinutes = total(labourRows.map(row => row.minutes));
  const baselineMinutes = total(labourRows.map(row => row.planned));
  const freightCents = 0 - total(shipped.map(row => row.signedCents));
  const labourCostCents = 50;
  const inboundFreight = total(state.purchases.map(row => profiles[row.supplier].freight));
  const cashCostCents = freightCents + inboundFreight;
  const writeOffCents = total(allMaterials.map(id => stockValue(state.writtenOff[id])));
  const metrics = {
    bankCents: state.cash, paidProcurementCents: 0 - total(purchasePaid.map(row => row.signedCents)),
    freightCents, labourMinutes, baselineMinutes, writeOffCents,
    logisticsCostCents: cashCostCents + writeOffCents + labourMinutes * labourCostCents,
    baselineLogisticsCostCents: cashCostCents + writeOffCents + baselineMinutes * labourCostCents,
    capitalBindingCents: count.stockCost, cumulativeCentDays: state.valueDays, peakRawUnits: state.occupiedPeak,
  };
  const dis = (...strings) => strings;
  const definitions = {
    purchasing: {
      title: 'Beschaffung und Lieferanten',
      summary: dis('Bank ' + euro(state.cash) + ' · offene Bestellverpflichtungen ' +
        euro(total(state.purchases.filter(row => !row.paid).map(row => row.valueCents))),
      ...allMaterials.map(id => supplyString(state, id)),
      ...Object.values(profiles).map(p => p.label + ' · Mindestlos ' + p.amount + ' je Material · Stahl ' +
        euro(p.prices[0]) + ', Normteile ' + euro(p.prices[1]) + ' pro Stück · Fracht ' + euro(p.freight) +
        ' · Vorlauf ' + p.lead + ' Arbeitstage · ' + p.reliability),
      ...awaiting(state).map(p => p.id + ' · ' + p.label + ' · ' + materials[p.material] +
        ' · Soll ' + workingDate(p.planned) + (p.eta <= state.dayNumber ? ' · zur Prüfung bereit' : '') +
        (p.eta !== p.planned && (state.dayNumber >= p.planned || p.status === 'replacement') ? ' · Prognose ' + workingDate(p.eta) : ''))),
      staticEvidence: [{ id: 'BESCHAFFUNG', title: 'Lieferantenvergleich',
        detail: 'Ein Mindestlos Baumarkt-Stahl kostet 320,00 € bei sofortiger Abholung. Online kosten sechs Stück einschließlich Fracht 378,00 €; der Planvorlauf beträgt zwei Arbeitstage. Großhandel bindet mit zehn Stück aus einem Los mehr Lagerplatz.' }],
    },
    inventory: {
      title: 'Wareneingang und Lager',
      summary: dis('Rohware ' + count.rawCount + ' / ' + warehouse.raw + ' · Fertigware ' + count.finishedCount + ' / ' + warehouse.finished +
        ' Auftragslose · Lose auf der Sperrfläche ' + count.quarantineCount + ' / ' + warehouse.quarantine,
      ...allMaterials.map(id => materials[id] + ': frei ' + state.raw[id].length + ', reserviert ' +
        total(locationOf(state, 'reserved').map(row => row.need[id])) + ', erwartet ' +
        total(awaiting(state).filter(row => row.material === id).map(expectedUnits)) +
        ', gesperrt ' + total(blockedSupplies(state).filter(row => row.material === id).map(row => row.damaged)) + ', Ausweichlager ' + state.overflow[id].length),
      'Ausweichlager ' + overflowCount(state) + ' / ' + warehouse.overflow + ' Rohwareneinheiten.',
      'Gebunden im Lager und laufender Fertigung: ' + euro(count.stockCost),
      'Bestandsabgleich: Eröffnung plus geprüfte Zugänge entspricht freier, ausgelagerter, reservierter, entnommener und verwerteter Menge.',
      ...awaiting(state).filter(p => p.eta <= state.dayNumber).map(p => {
        const open = p.status === 'replacement' ? p.damaged : p.units - profiles[p.supplier].damaged;
        return p.id + ' · ' + open + ' einlagerbare Stück · ' +
          (count.rawCount + open <= warehouse.raw ? 'Kapazität vorhanden' : 'Eingang gesperrt: Lagerkapazität überschritten');
      })),
      staticEvidence: [{ id: 'LAGER', title: 'Bestands- und Kapazitätsregel',
        detail: 'Reservierung nimmt Rohware aus der freien Disponierung, belegt bis zur Entnahme weiterhin Lagerplatz. Die Prüfung umfasst Menge, sichtbare Mängel und freie Kapazität.' }],
    },
    production: {
      title: 'Fertigungsversorgung',
      summary: dis('Gemeinsame Fachkraft · frei heute ' + state.remainingMinutes + ' / ' + availableMinutes + ' Minuten.',
      ...state.orders.map(order => order.label + ' · Bedarf ' + order.need.steel + ' Stahl / ' + order.need.fasteners +
        ' Normteile · ' + stageName[order.stage] + ' · Zieltermin ' + workingDate(order.due))),
      staticEvidence: [{ id: 'FERTIGUNG', title: 'Arbeitsplan und Materialbindung',
        detail: 'Je Auftrag: Reservierung, Zuschnitt 70 Minuten, Montage 50 Minuten. Die gemeinsame Fachkraft hat 180 Minuten pro Arbeitstag. Material wird einmal beim Zuschnitt entnommen.' }],
    },
    shipping: {
      title: 'Versand und Rückfluss',
      summary: dis('Vorbereitung belegt ' + (state.optimized ? '20 Minuten mit Checkliste (bisher 30)' : '30 Minuten') + ', Übergabe 10 Minuten. Fertigware bleibt bis zum Warenausgang im Lager.',
      ...Object.values(carriers).map(carrier => carrier.label + ' · ' + carrier.lead + ' Arbeitstage · ' + euro(carrier.price)),
      ...state.orders.map(order => order.label + ' · ' + stageName[order.stage] +
        (order.stage === 'transit' ? ' · erwartet ' + workingDate(order.eta) : '') +
        (order.deliveryDay ? ' · Empfang ' + workingDate(order.deliveryDay) : ''))),
      staticEvidence: [{ id: 'VERSAND', title: 'Fracht- und Empfangsbelege',
        detail: 'Standardfracht 35,00 € bei zwei Arbeitstagen. Express 65,00 € bei einem Arbeitstag. Der Frachtbeleg dokumentiert die Übergabe, der Empfängerbeleg die Zustellung.' },
      { id: 'RUECKLAUF', title: 'Getrennter Kundenrückfluss',
        detail: 'Kundenretoure zum ursprünglichen Empfangsbeleg sperren, mit 20 Minuten prüfen, mit 35 Minuten nacharbeiten und neu versenden. Im Fall vereinbart: keine zweite Rechnung und keine Rückerstattung.' }],
    },
    improvement: {
      title: 'Logistik verbessern',
      summary: dis(state.optimized ? 'Checkliste aktiv' : 'Bisheriger Ablauf aktiv',
      'Empfang und Versand im selben Vorgangsmix · Soll bisher ' + baselineMinutes + ' min · Ist ' + labourMinutes + ' min',
      'Logistikkosten inklusive 0,50 € Personalminute · bisher ' + euro(metrics.baselineLogisticsCostCents) + ' · Ist ' +
        euro(metrics.logisticsCostCents) + ' · davon vereinbarte Bestellfracht und ausgeführter Versand ' + euro(cashCostCents),
      'Wertabgang zur Verwertung ' + euro(writeOffCents),
      'Aktuell gebunden ' + euro(count.stockCost) + ' · kumuliert ' + euro(state.valueDays) + ' × Arbeitstage',
      ...labourRows.map(row => row.date + ' · ' + row.id + ' · vorher ' + row.planned + ' min / Ist ' + row.minutes + ' min')),
      staticEvidence: [{ id: 'VERBESSERUNG', title: 'Gleicher Vorgangsmix, andere Prozesszeit',
        detail: 'Standardisierte Eingangskontrolle: 35 → 22 Minuten. Packfolge: 30 → 20 Minuten. Dieselben Bestellungen und Sendungen bleiben die Basis. Je eingesparter Minute sinken die kalkulatorischen Logistikkosten um 0,50 €.' }],
    },
  };
  const views = Object.fromEntries(Object.entries(definitions).map(([domain, def]) => [domain, {
    title: def.title, summary: def.summary, actions: available[domain],
    evidence: [...def.staticEvidence, ...state.records.filter(row => row.view === domain)
      .map(({ id, title, detail }) => ({ id, title, detail }))],
  }]));
  return { day: formatDay(state), dayNumber: state.dayNumber, views, metrics,
    capacity: count, orders: state.orders.map(({ id, label, stage, due, valueCents, deliveryDay, returns }) =>
      ({ id, label, stage, due, valueCents: valueCents ?? 0, deliveryDay: deliveryDay ?? null, returns: returns ?? 0 })),
    purchases: state.purchases.map(row => ({ ...row })), cashEvents: state.cashEvents, time: state.time };
}

export function projectLogistics(events) {
  if (!Array.isArray(events) || !events.every(id => typeof id === 'string')) {
    throw new TypeError('Der Logistikverlauf muss eine Liste von Entscheidungen sein.');
  }
  const state = initial();
  for (const id of events) {
    const apply = buildChoices(state).handlers.get(id);
    if (!apply) throw new Error('Vorgang nicht verfügbar: ' + id);
    apply();
    state.occupiedPeak = Math.max(state.occupiedPeak, balances(state).rawCount);
    audit(state, balances(state));
  }
  return createProjection(state);
}
