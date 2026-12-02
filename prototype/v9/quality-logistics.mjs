const sum = values => values.reduce((total, value) => total + value, 0);
const format = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = cents => format.format(cents / 100);
const date = day => new Date(Date.UTC(2027, 0, 4 + day - 1 + 2 * Math.floor((day - 1) / 5))).toISOString().slice(0, 10);
const modes = {
  stress: { normal: 'Regelbetrieb', delay: 'Verzögerte Beschaffung', damage: 'Transportschaden' },
  supply: { lean: 'Bedarfssynchron beschaffen', buffered: 'Puffer bevorraten' },
  warehouse: { fixed: 'Feste Plätze', dynamic: 'Variable Plätze' },
  ship: { economy: 'Standardfracht', priority: 'Expressfracht', partial: 'Teilsendung: zuerst Express' },
  measure: { none: 'Keine Prozessänderung', checklist: 'Prüf- und Packstandard', kanban: 'Kanban und Rüstfolge', consolidate: 'Verpackungen und Abholung bündeln' },
  reason: { service: 'Termintreue priorisieren', cost: 'Logistikkosten priorisieren' },
};
const defaults = { stress: 'normal', supply: 'lean', warehouse: 'fixed', ship: 'economy', measure: 'none', reason: null };

export const qualitySuppliers = [
  { id: 'local', name: 'Baumarkt', minimum: 4, item: 8500, freight: 0, lead: 0, reliability: 98, discountAt: 12, discountBp: 0 },
  { id: 'online', name: 'Onlinehändler', minimum: 6, item: 6300, freight: 1800, lead: 2, reliability: 93, discountAt: 12, discountBp: 300 },
  { id: 'wholesale', name: 'Großhandel', minimum: 12, item: 5000, freight: 3500, lead: 4, reliability: 97, discountAt: 20, discountBp: 800 },
  { id: 'regional', name: 'Regionaler Fachhandel', minimum: 8, item: 7100, freight: 900, lead: 1, reliability: 99, discountAt: 16, discountBp: 400 },
  { id: 'framework', name: 'Rahmenvertrag Stahlwerk', minimum: 14, item: 5500, freight: 2200, lead: 3, reliability: 96, discountAt: 14, discountBp: 700 },
];
const demand = [4, 9, 6, 12, 4, 8];
const accessoryDemand = [2, 1, 2, 5, 1, 4];
const needs = ['Kleinlos', 'Regelbedarf', 'Spitzenbedarf'];
const inventoryPolicies = { lean: { safetyStock: 2, reorderLevel: 8 }, buffered: { safetyStock: 8, reorderLevel: 16 } };
const zoneLimits = { fixed: { raw: 20, finished: 14, quarantine: 4 }, dynamic: { raw: 24, finished: 14, quarantine: 4 } };
const measures = ['checklist', 'kanban', 'consolidate'];
const riskProfiles = Object.keys(modes.stress);

function quote(profile, needed) {
  const batch = Math.max(profile.minimum, needed);
  const rebateBp = batch >= profile.discountAt ? profile.discountBp : 0;
  const price = Math.round(profile.item * (10000 - rebateBp) / 10000);
  return { batch, price, rebateBp, cents: batch * price + profile.freight,
    tiedCents: (batch - needed) * price, shortageRiskPct: 100 - profile.reliability };
}

function stockTake(lots, units) {
  if (lots.length < units) throw new RangeError('Versorgung nicht freigegeben: Fehlmenge.');
  return sum(lots.splice(0, units));
}

function loadPurchasing(config, steel, requested, start, period, openingDay) {
  const policy = inventoryPolicies[config.supply];
  const reorder = config.supply === 'buffered' ? policy.safetyStock : 0;
  const needed = Math.max(0, requested + reorder - steel.length);
  if (!needed) return null;
  const suppliers = config.supply === 'buffered' ? [qualitySuppliers[4], qualitySuppliers[2]] : [qualitySuppliers[1], qualitySuppliers[3]];
  const profile = suppliers[period % suppliers.length];
  const offer = quote(profile, needed);
  const delay = config.stress === 'delay' && period > 1 && period <= 4 && profile.lead > 1 ? 2 : 0;
  const bookDay = Math.max(openingDay, start - (config.supply === 'buffered' ? 2 : 0));
  const pending = { id: 'Q-PO-' + period, supplier: profile.name, orderDate: date(bookDay), ordered: offer.batch, requested,
    coverage: Math.min(requested, steel.length), freight: profile.freight, ...offer, arrival: bookDay + profile.lead + delay, due: bookDay + profile.lead };
  return pending;
}
function inventoryClassification() {
  const units = [demand, accessoryDemand, [1, 1, 1, 1, 1, 1]];
  const items = ['Stahl', 'Normteile', 'Verpackung'];
  const standardPrice = [7200, 1900, 1400];
  const values = units.map((series, i) => sum(series) * standardPrice[i]);
  let cumulative = 0;
  return values.map((value, i) => {
    const before = cumulative;
    cumulative += value / sum(values);
    const mean = sum(units[i]) / units[i].length;
    const cv = Math.sqrt(sum(units[i].map(n => (n - mean) ** 2)) / units[i].length) / mean;
    return { material: items[i], value, abc: before < .8 ? 'A' : before < .95 ? 'B' : 'C',
      xyz: cv <= .2 ? 'X' : cv <= .5 ? 'Y' : 'Z', cvPercent: Math.round(cv * 100), quantity: sum(units[i]) };
  });
}
function manufacture(config, queues, period, start, materialDay, quantity) {
  const operationLengths = [16 + quantity * 6, 22 + quantity * 5, 12 + quantity * 4];
  if (config.measure === 'kanban') operationLengths[0] -= 22;
  const perDay = period < 3 ? [55, 95, 95] : period < 5 ? [95, 56, 95] : [95, 95, 42];
  const resources = ['Zuschnitt', 'Montage', 'Prüfung'];
  const firstSlot = Math.max(start, materialDay);
  let ready = firstSlot;
  let idleDays = 0;
  const steps = operationLengths.map((minutes, i) => {
    const begin = Math.max(ready, queues[i]);
    const days = Math.ceil(minutes / perDay[i]);
    idleDays += begin - ready;
    queues[i] = begin + days;
    ready = queues[i];
    return { resource: resources[i], begin: date(begin), end: date(ready - 1), minutes, dailyCapacityMinutes: perDay[i], unusedMinutes: days * perDay[i] - minutes };
  });
  const bottleneck = resources[perDay.indexOf(Math.min(...perDay))];
  return { steps, completed: ready - 1, bottleneck, idleDays, materialWaiting: firstSlot - start, wipDays: ready - firstSlot,
    durationDays: ready - start };
}

function dispatch(config, quantity, period, ready) {
  const prep = config.measure === 'checklist' ? 17 : 28;
  const shipments = config.ship === 'partial' ? [
    { type: 'Express', amount: Math.ceil(quantity / 2), departure: ready + 1, cost: 6500, lead: 1 },
    { type: 'Standard', amount: Math.floor(quantity / 2), departure: ready + 2, cost: 3500, lead: 2 },
  ] : [{ type: config.ship === 'priority' ? 'Express' : 'Standard', amount: quantity, departure: ready + 1,
    cost: config.ship === 'priority' ? 6500 : 3500, lead: config.ship === 'priority' ? 1 : 2 }];
  const damaged = config.stress === 'damage' && period === 3 ? 1 : 0;
  for (const [i, row] of shipments.entries()) {
    row.id = 'Q-WA-' + period + '-' + (i + 1);
    if (config.measure === 'consolidate') { row.cost -= 800; row.departure++; }
    row.receipt = row.departure + row.lead;
    row.received = row.amount - (i === 0 ? damaged : 0);
  }
  const firstArrival = shipments[0].receipt;
  const freightDamage = damaged ? { id: 'Q-SCHADEN-' + period, incidentDate: date(firstArrival),
    quarantinedUnits: damaged, returnedDate: date(firstArrival + 1), inspectionDate: date(firstArrival + 2),
    reissuedDate: date(firstArrival + 3), replacementDeliveryDate: date(firstArrival + 4), replacementDeliveryDay: firstArrival + 4,
    cost: 6500 } : null;
  const completion = Math.max(...shipments.map(row => row.receipt), freightDamage?.replacementDeliveryDay ?? 0);
  const allDelivered = sum(shipments.map(row => row.received)) + damaged;
  if (allDelivered !== quantity) throw new Error('Zustellung und Ersatz stimmen nicht ab.');
  return { shipments, freightDamage, completion, prepMinutes: prep * shipments.length,
    cost: sum(shipments.map(row => row.cost)) + (freightDamage?.cost ?? 0), allDelivered };
}

function calculate(config, length, invent) {
  const steel = Array(6).fill(7200);
  const queues = [1, 1, 1];
  let stockAdjust = 0;
  let orderedIn = 0;
  let materialsOut = 0;
  let inventoryLossCents = 0;
  let lastClosingDay = 0;
  let receivedValueCents = 0;
  let consumedValueCents = 0;
  const goodsStaged = [];
  const periods = [];
  for (let period = 1; period <= length; period++) {
    if (period === 4 && invent) {
      inventoryLossCents = stockTake(steel, 1);
      stockAdjust++;
    }
    const targetStart = 1 + (period - 1) * 8;
    const openingDay = lastClosingDay + 1;
    const start = Math.max(targetStart, openingDay + (config.supply === 'buffered' ? 2 : 0));
    const units = demand[period - 1];
    const opening = steel.length;
    const policy = inventoryPolicies[config.supply];
    const projectedAfterDemand = opening - units;
    const order = loadPurchasing(config, steel, units, start, period, openingDay);
    let received = 0;
    let materialDay = start;
    let additionalRacks = 0;
    if (order) {
      materialDay = Math.max(materialDay, order.arrival);
      received = order.batch;
      additionalRacks = Math.max(0, steel.length + received - zoneLimits[config.warehouse].raw);
      // A time-limited outside staging rack receives the excess by separate service; nothing is written off.
      steel.push(...Array(received).fill(order.price));
      orderedIn += received;
      receivedValueCents += received * order.price;
      order.arrivalDate = date(order.arrival);
      order.supplierDue = date(order.due);
    }
    const costCents = stockTake(steel, units);
    materialsOut += units;
    consumedValueCents += costCents;
    if (6 + orderedIn - materialsOut - stockAdjust !== steel.length) throw new Error('Materialbestand stimmt nicht ab.');
    const work = manufacture(config, queues, period, start, materialDay, units);
    const readyForStorage = work.completed;
    const finishedLimit = zoneLimits[config.warehouse].finished;
    const stagedUnits = sum(goodsStaged.filter(row => row.departure > readyForStorage).map(row => row.amount));
    const externalFinished = Math.max(0, units + stagedUnits - finishedLimit);
    const ship = dispatch(config, units, period, readyForStorage);
    goodsStaged.push(...ship.shipments);
    const goal = targetStart + 9;
    lastClosingDay = ship.completion;
    const capitalCents = sum(steel);
    const warehousingCents = (additionalRacks + externalFinished) * 600 + steel.length * 100;
    const receptionMinutes = order ? (config.measure === 'checklist' ? 22 : 35) : 0;
    const logisticsCostCents = (order?.freight ?? 0) +
      ship.cost + warehousingCents + (receptionMinutes + ship.prepMinutes) * 50;
    periods.push({ period, id: 'Q-AUF-' + period, start: date(start), targetStart: date(targetStart), openingDay, goal: date(goal), receipt: date(ship.completion), units,
      dueDay: goal, completedDay: ship.completion, onTime: ship.completion <= goal, order, costCents,
      openingStock: opening, received, closingStock: steel.length, capitalCents, additionalRacks, stockAdjust,
      rawInside: Math.min(zoneLimits[config.warehouse].raw, opening + received),
      finishedInside: Math.min(finishedLimit, units + stagedUnits), externalFinished,
      quarantinedInside: ship.freightDamage?.quarantinedUnits ?? 0,
      ...policy, reorderSignal: projectedAfterDemand <= policy.reorderLevel, projectedAfterDemand,
      work, ship, finishedWaitDays: readyForStorage - work.completed, receptionMinutes, logisticsCostCents });
  }
  if (length === 3 && invent) {
    inventoryLossCents = stockTake(steel, 1);
    stockAdjust++;
  }
  const inventoryValueCents = sum(steel);
  if (6 + orderedIn - materialsOut - stockAdjust !== steel.length ||
    43200 + receivedValueCents - consumedValueCents - inventoryLossCents !== inventoryValueCents) {
    throw new Error('Bestandsmenge oder Materialwert stimmen nicht ab.');
  }
  const freightCents = sum(periods.map(row => row.ship.cost));
  const shippedUnits = sum(periods.map(row => row.ship.allDelivered));
  const returns = sum(periods.map(row => row.ship.freightDamage?.quarantinedUnits ?? 0));
  const logisticsCostCents = sum(periods.map(row => row.logisticsCostCents));
  return { periods, lastClosingDay, inventory: { steel: steel.length, orderedIn, materialsOut, stockAdjust, inventoryLossCents,
      receivedValueCents, consumedValueCents, inventoryValueCents },
    metrics: { shippedUnits, returns, returnsPct: shippedUnits ? Math.round(1000 * returns / shippedUnits) / 10 : 0,
      onTime: periods.filter(row => row.onTime).length, logisticsCostCents,
      unitLogisticsCents: shippedUnits ? Math.round(logisticsCostCents / shippedUnits) : 0,
      freightCents, unitFreightCents: shippedUnits ? Math.round(freightCents / shippedUnits) : 0,
      productionMinutes: sum(periods.flatMap(row => row.work.steps).map(step => step.minutes)),
      throughputDays: sum(periods.map(row => row.work.durationDays)), wipUnitDays: sum(periods.map(row => row.units * row.work.wipDays)),
      unusedMinutes: sum(periods.flatMap(row => row.work.steps).map(step => step.unusedMinutes)),
      idleDays: sum(periods.map(row => row.work.idleDays + row.work.materialWaiting)),
      capitalCents: sum(steel), procurementCents: sum(periods.map(row => row.order?.cents ?? 0)),
      receptionMinutes: sum(periods.map(row => row.receptionMinutes)), preparationMinutes: sum(periods.map(row => row.ship.prepMinutes)) } };
}

function resultLine(label, report) {
  const m = report.metrics;
  return label + ' · ' + m.onTime + '/6 termingerecht · Kosten ' + euro(m.logisticsCostCents) +
    ' · Material- und Warteschlangenzeit ' + m.idleDays + ' Tage · freie Minuten in belegten Schichten ' + m.unusedMinutes + ' · Durchlauf ' + m.throughputDays + ' Tage · Arbeitszeit ' + m.productionMinutes + ' min · Umlauf ' + m.wipUnitDays +
    ' Stücktage · am Ende gebunden ' + euro(m.capitalCents) + '.';
}
const action = (id, label) => ({ id, label });
const proof = (id, title, detail) => ({ id, title, detail });
const categories = ['purchasing', 'inventory', 'production', 'shipping', 'improvement'];

const baseline = { ...defaults, reason: 'service' };
const comparisonMatrix = riskProfiles.flatMap(stress => measures.map(measure => {
  const original = calculate({ ...baseline, stress, ship: 'partial' }, 6, false);
  const updated = calculate({ ...baseline, stress, measure, ship: 'partial' }, 6, false);
  return { stress, measure, before: original.metrics, after: updated.metrics,
    periods: updated.periods.map((row, i) => ({ period: row.period, beforeCost: original.periods[i].logisticsCostCents,
      afterCost: row.logisticsCostCents, beforeOnTime: original.periods[i].onTime, afterOnTime: row.onTime })) };
}));

export function projectQualityLogistics(events) {
  if (!Array.isArray(events)) throw new TypeError('Der Logistikverlauf muss eine Liste von Entscheidungen sein.');
  const config = { ...defaults };
  let elapsed = 0;
  let counted = false;
  const decision = [];
  for (const id of events) {
    if (typeof id !== 'string') throw new TypeError('Ungültige Logistikentscheidung.');
    if (id === 'close-period') {
      if (!config.reason || elapsed >= 6) throw new RangeError('Keine freigegebene Periode mehr verfügbar.');
      elapsed++;
      continue;
    }
    if (id === 'count-stock') {
      if (counted || elapsed !== 3 || !calculate(config, 3, false).inventory.steel) {
        throw new RangeError('Die Inventurkorrektur ist nur einmal am Ende der dritten Periode verfügbar.');
      }
      counted = true;
      continue;
    }
    const [field, value] = id.split('-');
    if (elapsed || !Object.hasOwn(modes, field) || !Object.hasOwn(modes[field], value) || id !== field + '-' + value) {
      throw new RangeError('Vorgang nicht verfügbar: ' + id);
    }
    if (config[field] === value) throw new RangeError('Die Einstellung ist bereits gewählt.');
    config[field] = value;
    decision.push(modes[field][value]);
  }
  const available = Object.fromEntries(categories.map(id => [id, []]));
  if (!elapsed) {
    const groups = { purchasing: ['stress', 'supply'], inventory: ['warehouse'], shipping: ['ship'], improvement: ['measure', 'reason'] };
    for (const [view, fields] of Object.entries(groups)) {
      for (const f of fields) for (const [id, title] of Object.entries(modes[f])) {
        if (config[f] !== id) available[view].push(action(f + '-' + id, title));
      }
    }
  }
  if (config.reason && elapsed < 6) available.production.push(action('close-period', 'Periode ' + (elapsed + 1) + ' ausführen'));
  if (!config.reason) available.production.push(...Object.entries(modes.reason).map(([id, title]) => action('reason-' + id, title)));
  const current = calculate(config, elapsed, counted);
  if (elapsed === 3 && !counted && current.inventory.steel) available.inventory.push(action('count-stock', 'Inventur prüfen und Fehlstück korrigieren'));
  const strategies = Object.fromEntries(Object.keys(modes.supply).map(supply => [
    supply, calculate({ ...config, supply }, 6, false),
  ]));
  const shipping = Object.fromEntries(Object.keys(modes.ship).map(ship => [
    ship, calculate({ ...config, ship }, 6, false),
  ]));
  const profiles = qualitySuppliers.map(profile => ({
    ...profile,
    needs: [4, 9, 20].map(units => ({ units, ...quote(profile, units) })),
  }));
  const { periods, inventory, metrics } = current;
  const classification = inventoryClassification();
  const actualProfile = comparisonMatrix.filter(row => row.measure === (config.measure === 'none' ? 'checklist' : config.measure));
  const followup = [
    { stress: config.stress, before: calculate({ ...config, measure: 'none' }, 6, false), after: calculate(config, 6, false) },
    { stress: config.stress === 'delay' ? 'damage' : 'delay',
      before: calculate({ ...config, stress: config.stress === 'delay' ? 'damage' : 'delay', measure: 'none' }, 6, false),
      after: calculate({ ...config, stress: config.stress === 'delay' ? 'damage' : 'delay' }, 6, false) },
  ];
  const warehouseState = zoneLimits[config.warehouse];
  const baseEvidence = {
    purchasing: [{ id: 'V9Q-PURCHASE', title: 'Fünf Profile und drei Bedarfslagen',
      detail: 'Ein Preisvorteil durch Rabatt kann Puffer und Kapitalbindung erhöhen. Die ausgewiesene Ausfallquote ist ein Übungsparameter aus 100 % minus Zuverlässigkeit, kein realer Ausfallnachweis.' }],
    inventory: [{ id: 'V9Q-ZONES', title: 'Rohwarenlager, Fertigwarenlager und Sperrfläche',
      detail: 'Feste Zuordnung bietet 20 Rohwarenplätze. Variable Zuordnung nutzt dasselbe Lager mit dichterer Belegung und bietet 24. Vorübergehend benötigte externe Bereitstellung wird getrennt bepreist.' },
    { id: 'V9Q-ABC', title: 'ABC/XYZ und Bestellschwellen',
      detail: 'ABC nach Verbrauchswertanteil, Grenzen 80 % und 95 %. XYZ nach Variationskoeffizient, X bis 20 %, Y bis 50 %. Der Meldebestand löst bei prognostizierter Unterschreitung eine Prüfanzeige aus. Der bedarfssynchrone Einkauf deckt bestätigte Fehlmengen. Der Pufferweg bestellt zusätzlich für seinen Sicherheitsbestand.' }],
    production: [{ id: 'V9Q-PRODUCTION', title: 'Drei Arbeitsschritte im gleichen Auftragsmix',
      detail: 'Zuschnitt, Montage und Prüfung übernehmen je erst nach ihrem Vorgänger. Kapazitätsgrenzen machen nacheinander Zuschnitt, Montage und Prüfung zum knappsten Arbeitsgang.' }],
    shipping: [{ id: 'V9Q-SHIPMENT', title: 'Versandvergleich mit identischen Mengen',
      detail: 'Standard, Express und Express-Teilsendung als Vergleich. Für Termintreue zählt erst die vollständige Zustellung.' },
    { id: 'V9Q-RETURN', title: 'Transportfall mit Rückführung',
      detail: 'Im Störprofil Transportschaden wird in Periode 3 eine Einheit beim Eingang nicht als verwendbar gezählt. Sperre, Rücktransport, Prüfung, Ersatz und Empfang sind getrennt dokumentiert.' }],
    improvement: [{ id: 'V9Q-MEASURES', title: 'Neun Gegenläufe über sechs Perioden',
      detail: 'Prüf- und Packstandard, Kanban/Rüstfolge sowie gebündelte Abholung jeweils im Regelbetrieb, bei Lieferverzug und Transportschaden. Je Paar dieselben Aufträge inklusive unveränderter Störung.' }],
  };
  const views = {
    purchasing: {
      title: 'Beschaffungsstrategien',
      summary: profiles.flatMap(p => p.needs.map((n, i) => p.name + ' · ' + needs[i] + ' ' + n.units +
        ' Stück · Mindestmenge ' + p.minimum + ' · Los ' + n.batch + ' · lead ' + p.lead + ' AT · gesamt ' +
        euro(n.cents) + ' · Rabatt ' + n.rebateBp / 100 + ' % · Fracht ' + euro(p.freight) +
        ' · Kapitalbindung im Mehrbestand ' + euro(n.tiedCents) + ' · Ausfallrisiko ' + n.shortageRiskPct + ' %')),
      evidence: [...baseEvidence.purchasing, ...periods.filter(row => row.order).map(row => {
        const p = row.order;
        return proof(p.id, 'Geplanter Wareneingang', p.supplier + ' · bestellt ' + p.orderDate + ' · Soll ' +
          p.supplierDue + ' · Ist ' + p.arrivalDate + ' · ' + p.ordered + ' Stück für Bedarf ' + p.requested + ' · ' + euro(p.cents));
      }), ...Object.entries(strategies).map(([id, row]) => proof('V9Q-PUR-' + id, 'Strategievergleich', resultLine(modes.supply[id], row) + ' Beschaffungsaufwand ' + euro(row.metrics.procurementCents) + '.'))],
    },
    inventory: {
      title: 'Lagerzonen und Inventur',
      summary: [modes.warehouse[config.warehouse] + ' · Rohware ' + warehouseState.raw + ' Plätze · Fertigware ' +
        warehouseState.finished + ' Plätze · Sperrfläche ' + warehouseState.quarantine + ' Plätze',
      ...classification.map(row => row.material + ' · ' + row.abc + '/' + row.xyz + ' · Verbrauchswert ' +
        euro(row.value) + ' · Schwankung ' + row.cvPercent + ' %'),
      ...periods.map(row => 'Periode ' + row.period + ' · Anfang ' + row.openingStock + ' · Zugang ' + row.received +
        ' · Verbrauch ' + row.units + ' · Ende ' + row.closingStock + ' · Sicherheitsbestand ' + row.safetyStock +
        ' · Meldebestand ' + row.reorderLevel + ' · Prognose vor Zugang ' + row.projectedAfterDemand + ' Stück' +
        (row.reorderSignal ? ' · Nachbestellung prüfen' : ' · oberhalb der Meldeschwelle') + ' · extern Rohware ' + row.additionalRacks +
        ' · extern Fertigware ' + row.externalFinished + ' Stück')],
      evidence: [...baseEvidence.inventory, ...(counted ? [proof('Q-INVENTUR', 'Abweichung erfasst',
        'Ende Periode 3 · Istzählung ein Stück unter Buchbestand. Differenz ausgebucht, Wert ' + euro(inventory.inventoryLossCents) + '.')] : [])],
    },
    production: {
      title: 'Versorgung und Kapazitätswechsel',
      summary: [modes.supply[config.supply] + ' · ' + elapsed + '/6 Perioden verbucht.',
        'Jede Ausführung verarbeitet einen Auftragszyklus ab der vorigen Zustellung. Die ursprünglichen Kundentermine bleiben bestehen.',
        ...periods.map(row => row.id + ' · ' + row.units + ' Stück · Engpass ' + row.work.bottleneck + ' · Durchlauf ' +
          row.work.durationDays + ' Tage · Material- und Warteschlangenzeit ' + (row.work.idleDays + row.work.materialWaiting) + ' Tage · freie Minuten in belegten Schichten ' + sum(row.work.steps.map(step => step.unusedMinutes)))],
      evidence: [...baseEvidence.production, ...periods.map(row => proof(row.id + '-OPS', 'Zuschnitt, Montage, Prüfung',
        row.work.steps.map(step => step.resource + ' ' + step.begin + ' bis ' + step.end + ' · ' +
          step.minutes + ' min bei ' + step.dailyCapacityMinutes + ' min/Tag').join(' → '))),
      ...Object.entries(strategies).map(([id, row]) => proof('V9Q-PRO-' + id, 'Vergleichsversorgung', resultLine(modes.supply[id], row) + ' Beschaffungsaufwand ' + euro(row.metrics.procurementCents) + '.'))],
    },
    shipping: {
      title: 'Touren, Empfänger und Rücklauf',
      summary: [modes.ship[config.ship] + ' · termingerecht ' + metrics.onTime + '/' + elapsed +
        ' · Fracht je zugestellter Einheit ' + euro(metrics.unitFreightCents) + ' · Logistikkosten je Einheit ' + euro(metrics.unitLogisticsCents) + ' · Rückflussquote ' + metrics.returnsPct + ' %',
      ...Object.entries(shipping).map(([id, row]) => resultLine(modes.ship[id], row) + ' · je Stück ' +
        euro(row.metrics.unitLogisticsCents) + ' · Rückfluss ' + row.metrics.returnsPct + ' %.')],
      evidence: [...baseEvidence.shipping, ...periods.flatMap(row => [
        ...row.ship.shipments.map(s => proof(s.id, 'Fracht- und Empfängerbeleg', date(s.departure) + ' Ausgang ' +
          s.amount + ' Stück per ' + s.type + ' · am ' + date(s.receipt) + ' verwendbar empfangen ' + s.received + ' Stück')),
        ...(row.ship.freightDamage ? [proof(row.ship.freightDamage.id, 'Schaden, Rückführung und Ersatzzustellung',
          'Feststellung ' + row.ship.freightDamage.incidentDate + ' · Rückführung ' + row.ship.freightDamage.returnedDate +
          ' · Prüfung ' + row.ship.freightDamage.inspectionDate + ' · Ersatzempfang ' + row.ship.freightDamage.replacementDeliveryDate)] : []),
        proof(row.id + '-ZUST', 'Vollständige Zustellung', 'Empfang ' + row.receipt + ' · Soll ' + row.goal + ' · ' + row.ship.allDelivered + ' Stück.'),
      ])],
    },
    improvement: {
      title: 'Logistikmaßnahmen vergleichen',
      summary: [...(config.reason ? ['Entscheidungsgrund: ' + modes.reason[config.reason]] : []),
        ...comparisonMatrix.map(row => modes.stress[row.stress] + ' · ' + modes.measure[row.measure] + ' · Kosten ' +
        euro(row.before.logisticsCostCents) + ' → ' + euro(row.after.logisticsCostCents) +
        ' · termingerecht ' + row.before.onTime + ' → ' + row.after.onTime +
        ' · Wartezeit ' + row.before.idleDays + ' → ' + row.after.idleDays + ' Tage · Fertigungszeit ' +
        row.before.productionMinutes + ' → ' + row.after.productionMinutes + ' min')],
      evidence: [...baseEvidence.improvement, ...actualProfile.map(row => proof('Q-MASS-' + row.stress + '-' + row.measure,
        'Sechs Folgemessungen · ' + modes.stress[row.stress], row.periods.map(p =>
          'P' + p.period + ' ' + euro(p.beforeCost) + ' → ' + euro(p.afterCost) +
          (p.beforeOnTime === p.afterOnTime ? '' : ' · veränderte Termintreue')).join(' · '))),
      ...followup.map(row => proof('Q-FOLGE-' + row.stress, 'Entscheidungsbezogene Folgemessung', resultLine(
        modes.stress[row.stress] + ' ohne Maßnahme', row.before) + ' ' + resultLine(modes.measure[config.measure], row.after)))],
    },
  };
  for (const category of categories) views[category].actions = available[category];
  const dayNumber = Math.max(1, current.lastClosingDay);
  return { day: date(dayNumber), dayNumber, views, periods, orders: periods.map(row => ({
    id: row.id, units: row.units, goal: row.goal, receipt: row.receipt, onTime: row.onTime,
  })), metrics, config, elapsed, inventory, decision, profiles, classification, comparisonMatrix,
    strategies: Object.fromEntries(Object.entries(strategies).map(([id, row]) => [id, row.metrics])),
    shipping: Object.fromEntries(Object.entries(shipping).map(([id, row]) => [id, row.metrics])) };
}
