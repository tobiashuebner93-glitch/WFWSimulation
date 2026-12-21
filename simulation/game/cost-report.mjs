import { allocate } from '../accounting/v4-t0136-live-bab.js';
import { isoDay, isWorkday } from './profile.mjs';

function distributeSource(source, rows, capacity) {
  const activities = new Map();
  let usedMinutes = 0;
  for (const row of rows) {
    const key = row.orderId + ':' + row.kind;
    if (!activities.has(key)) activities.set(key, { orderId: row.orderId, kind: row.kind, minutes: 0, timeBelegIds: [] });
    const driver = activities.get(key);
    driver.minutes += row.minutes;
    driver.timeBelegIds.push(row.id);
    usedMinutes += row.minutes;
  }
  const drivers = [...activities].map(([id, row]) => ({ id, weight: row.minutes }));
  const idleMinutes = Math.max(0, capacity - usedMinutes);
  if (idleMinutes || !drivers.length) drivers.push({ id: 'idle', weight: idleMinutes || 1 });

  const shares = allocate(source.cents, drivers);
  return {
    idleCents: shares.find(share => share.id === 'idle')?.cents ?? 0,
    allocations: shares.filter(share => share.id !== 'idle' && share.cents > 0).map(({ id, cents }) => ({
      ...activities.get(id), sourceId: source.id, cents,
      ...(source.employeeId ? { employeeId: source.employeeId } : {}),
    })),
  };
}

export function projectCostReport(ops, close, endDay, journal = []) {
  const closingDate = isoDay(endDay);
  if (closingDate.slice(0, 7) !== close.period || !isoDay(endDay + 1).endsWith('-01')) {
    throw new RangeError('Der BAB benötigt den Monatsletzten der gebuchten Periode.');
  }
  const firstDay = endDay - Number(closingDate.slice(-2)) + 1;
  let workdays = 0;
  const staffCapacity = new Map(ops.people.filter(person => person.monthlyCostCents).map(person => [person.id, 0]));
  let machineMinutes = 0;
  for (let day = firstDay; day <= endDay; day++) {
    if (!isWorkday(day)) continue;
    workdays++;
    for (const person of ops.people) {
      if (staffCapacity.has(person.id) && person.hiredDay <= day) {
        staffCapacity.set(person.id, staffCapacity.get(person.id) + person.dailyMinutes);
      }
    }
    const millStart = ops.millPurchase?.day ?? ops.millRentStart;
    if (millStart !== undefined && day >= millStart) machineMinutes += 480;
  }

  const work = ops.work.filter(row => row.day >= firstDay && row.day <= endDay && row.orderId);
  if (new Set(work.map(row => row.id)).size !== work.length) throw new RangeError('Zeitbeleg ist im BAB doppelt.');
  const production = work.filter(row => row.kind === 'manufacturing');
  const layout = ops.premises?.layout ?? null;
  let nonProductionSpaceCents = 0;
  let spaceShares = [];
  const operatingCosts = [];
  const periodProduction = [];
  const priorCredits = new Map();
  for (const entry of journal) {
    if (!entry.date.startsWith(close.period)) continue;
    if (entry.kind === 'operating-cost' || entry.kind === 'machine-depreciation') {
      operatingCosts.push(entry);
    } else if (entry.kind === 'manufacturing-adjustment') {
      for (const line of entry.lines) {
        priorCredits.set(line.account, (priorCredits.get(line.account) ?? 0) + line.creditCents);
      }
    } else if (entry.kind === 'production-cost') {
      periodProduction.push(entry);
    }
  }
  const staffMinutes = [...staffCapacity.values()].reduce((sum, minutes) => sum + minutes, 0);
  const allMinutes = rows => rows.reduce((sum, row) => sum + row.minutes, 0);
  const centers = [
    { account: 'premisesRent', label: layout ? 'Mietanteil der Fertigungsfläche' : 'Raumkosten nach betrieblichen Arbeitsminuten', cents: close.premisesRentCents,
      capacityMinutes: 480 * workdays + staffMinutes, rows: layout ? production : work },
    { account: 'personnelExpense', label: 'Personalkosten nach Zeitbelegen je Mitarbeiter', cents: close.personnelExpenseCents,
      capacityMinutes: staffMinutes, rows: work.filter(row => staffCapacity.has(row.employeeId)) },
    { account: 'machineRent', label: 'Maschinenmiete nach Fräsminuten', cents: close.machineRentCents,
      capacityMinutes: machineMinutes, rows: production.filter(row => row.device === 'mill') },
    ...(close.machineDepreciationCents ? [{
      account: 'machineDepreciation', label: 'Maschinenabschreibung nach Fräsminuten', cents: close.machineDepreciationCents,
      capacityMinutes: machineMinutes, rows: production.filter(row => row.device === 'mill'),
    }] : []),
  ];
  let idleCents = 0;
  const jobs = new Map();
  const reports = centers.map(({ rows, ...center }) => {
    const sources = operatingCosts.flatMap(entry => entry.lines.filter(line => line.account === center.account && line.debitCents > 0)
      .map(line => ({ id: entry.id, date: entry.date, cents: line.debitCents,
        ...(entry.documentId ? { documentId: entry.documentId } : {}) })));
    center.cents += priorCredits.get(center.account) ?? 0;
    if (new Set(sources.map(row => row.id)).size !== sources.length ||
        sources.reduce((sum, row) => sum + row.cents, 0) !== center.cents) {
      throw new RangeError('BAB-Kostenpool stimmt nicht mit eindeutigen Kostenbelegen ab.');
    }
    const usedMinutes = allMinutes(rows);
    let overCapacityMinutes = Math.max(0, usedMinutes - center.capacityMinutes);
    let distributions;
    if (center.account === 'personnelExpense') {
      const employeeIds = new Set();
      distributions = sources.map(source => {
        const match = /^PERSONAL:([^:]+):(\d{4}-\d{2})$/.exec(source.id);
        const employeeId = match?.[1];
        if (match?.[2] !== close.period || !staffCapacity.has(employeeId) || employeeIds.has(employeeId)) {
          throw new RangeError('Personalbeleg benötigt eine eindeutige Person derselben Periode.');
        }
        employeeIds.add(employeeId);
        source.employeeId = employeeId;
        return distributeSource(source, rows.filter(row => row.employeeId === employeeId), staffCapacity.get(employeeId));
      });
      overCapacityMinutes = [...staffCapacity].reduce((sum, [employeeId, capacity]) =>
        sum + Math.max(0, allMinutes(rows.filter(row => row.employeeId === employeeId)) - capacity), 0);
    } else if (center.account === 'premisesRent' && layout) {
      const weights = ['production', 'storage', 'office', 'staff'].map(id => ({ id, weight: layout[id] }));
      if (weights.some(row => !Number.isSafeInteger(row.weight) || row.weight <= 0)) {
        throw new RangeError('Der Mietbeleg benötigt nachvollziehbare positive Flächenanteile.');
      }
      distributions = sources.map(source => {
        if (source.documentId !== layout.id) throw new RangeError('Mietbeleg und Flächennachweis gehören nicht zusammen.');
        const shares = allocate(source.cents, weights);
        spaceShares.push(...shares.map(share => ({ ...share, squareMeters: layout[share.id],
          sourceId: source.id, layoutId: layout.id })));
        const productionCents = shares.find(share => share.id === 'production').cents;
        nonProductionSpaceCents += source.cents - productionCents;
        return distributeSource({ ...source, cents: productionCents }, rows, center.capacityMinutes);
      });
    } else {
      distributions = sources.map(source => distributeSource(source, rows, center.capacityMinutes));
    }
    const allocations = distributions.flatMap(distribution => distribution.allocations);
    const unusedCents = distributions.reduce((sum, distribution) => sum + distribution.idleCents, 0);
    idleCents += unusedCents;
    for (const row of allocations) jobs.set(row.orderId, (jobs.get(row.orderId) ?? 0) + row.cents);
    const manufacturingCents = allocations.filter(row => row.kind === 'manufacturing').reduce((sum, row) => sum + row.cents, 0);
    const nonManufacturingCents = allocations.filter(row => row.kind !== 'manufacturing').reduce((sum, row) => sum + row.cents, 0);
    const spaceExcludedCents = center.account === 'premisesRent' ? nonProductionSpaceCents : 0;
    if (center.cents !== manufacturingCents + nonManufacturingCents + unusedCents + spaceExcludedCents) {
      throw new Error('BAB-Kostenstelle stimmt nicht centgenau ab.');
    }
    return { ...center, usedMinutes, overCapacityMinutes, idleCents: unusedCents,
      sources, allocations, manufacturingCents, nonManufacturingCents, spaceExcludedCents };
  });
  const fixedCents = reports.reduce((sum, center) => sum + center.cents, 0);
  const productionEntries = new Map();
  for (const entry of periodProduction) {
    if (!entry.documentId || productionEntries.has(entry.documentId)) {
      throw new RangeError('Herstellkosten benötigen eine eindeutige Materialentnahme.');
    }
    productionEntries.set(entry.documentId, entry);
  }
  const materialSources = ops.moves.filter(row => row.day >= firstDay && row.day <= endDay && row.quantity < 0)
    .map(row => {
      const entry = productionEntries.get(row.id);
      const cents = -row.amount;
      const credit = entry?.lines.filter(line => line.account === 'material')
        .reduce((sum, line) => sum + line.creditCents, 0);
      if (!entry || entry.orderId !== row.orderId || entry.day !== row.day || credit !== cents) {
        throw new RangeError('Lagerentnahme stimmt nicht mit dem Herstellkostenbeleg ab.');
      }
      productionEntries.delete(row.id);
      return { id: row.id, orderId: row.orderId, date: isoDay(row.day), cents, journalId: entry.id };
    });
  if (productionEntries.size) throw new RangeError('Für Herstellkosten fehlt eine passende Lagerentnahme.');
  const orders = new Map(ops.orders.map(order => [order.id, order]));
  const manufacturingPreview = reports.flatMap(center => center.allocations.filter(row => row.kind === 'manufacturing').map(row => {
    const order = orders.get(row.orderId);
    if (!order) throw new RangeError('Fertigungszeit benötigt einen zugehörigen Auftrag.');
    const stage = order.status === 'replacement-delivered' ? 'replacement-delivered' :
      order.invoice ? 'sold' : order.manufacturedDay === undefined ? 'work-in-progress' : 'finished';
    return { ...row, center: center.account, stage,
      reviewRequired: (center.account === 'premisesRent' && !layout) || center.overCapacityMinutes > 0 };
  }));
  return { fixedCents, idleCents, nonProductionSpaceCents, spaceShares, trainingCents: close.trainingExpenseCents, centers: reports, manufacturingPreview,
    materialSources, materialCents: materialSources.reduce((sum, row) => sum + row.cents, 0),
    jobs: [...jobs].map(([id, cents]) => ({ id, cents })).sort((a, b) => a.id.localeCompare(b.id)) };
}
