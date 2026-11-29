import { projectV4LiveBab } from './v4-t0136-live-bab.js';

const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isCount = value => Number.isSafeInteger(value) && value >= 0;
const areaKinds = ['support', 'admin', 'production'];
const supportKinds = ['admin', 'production'];

const hasKeys = (value, keys) => value && Object.keys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));

const fieldKeys = {
  cost: ['sourceRef', 'date', 'amountCents'],
  area: ['sourceRef', 'date', 'units'],
  usage: ['sourceRef', 'lotId', 'minutes'],
  support: ['sourceRef', 'date', 'units'],
};

const newPeriod = () => ({ costSources: [], areaUsage: [], productionUsage: [], supportUsage: [] });

export function projectV4LiveBabRecords({ liveOrders, startDate, throughDate, records, period }) {
  const { runId, orders, finishedEvents } = liveOrders ?? {};
  if (!isId(runId) || !runId.startsWith('V4|') || !Array.isArray(orders) || !Array.isArray(finishedEvents)
    || !isDate(startDate) || !isDate(throughDate) || startDate > throughDate || !Array.isArray(records)
    || typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)
    || period < startDate.slice(0, 7) || period > throughDate.slice(0, 7)) {
    throw new Error('BAB-Belege benötigen einen gültigen Lauf, Belegstichtag und Monatszeitraum.');
  }

  const orderById = new Map(orders.map(order => [order.id, order]));
  const lots = new Map();
  for (const lot of finishedEvents.filter(event => event?.type === 'finished_lot')) {
    const order = orderById.get(lot.orderId);
    if (lot.runId !== runId || !isId(lot.id) || lots.has(lot.id) || order?.lotId !== lot.id
      || !isDate(lot.date) || lot.date < startDate || lot.date > throughDate) {
      throw new Error('BAB-Fertigungsminuten benötigen ein gültiges Fertigungslos desselben Laufs.');
    }
    lots.set(lot.id, lot);
  }

  const periodRows = new Map();
  const references = new Set();
  for (const record of records) {
    const { type, fields } = record ?? {};
    if (!hasKeys(record, ['type', 'fields']) || !Object.hasOwn(fieldKeys, type) || !hasKeys(fields, fieldKeys[type])
      || !isId(fields.sourceRef) || references.has(fields.sourceRef)) {
      throw new Error('BAB-Belege benötigen einen eindeutigen Belegverweis und gültige Felder.');
    }
    references.add(fields.sourceRef);
    const lot = type === 'usage' ? lots.get(fields.lotId) : null;
    const date = type === 'usage' ? lot?.date : fields.date;
    if (!isDate(date) || date < startDate || date > throughDate) {
      throw new Error('BAB-Belegdatum oder Fertigungslos liegt außerhalb des erfassten Laufs.');
    }
    const key = date.slice(0, 7);
    if (!periodRows.has(key)) periodRows.set(key, newPeriod());
    const rows = periodRows.get(key);

    if (type === 'cost') {
      rows.costSources.push(fields);
    } else if (type === 'usage') {
      rows.productionUsage.push({ ...fields, date, orderId: lot.orderId });
    } else {
      const kinds = type === 'area' ? areaKinds : supportKinds;
      if (!hasKeys(fields.units, kinds) || !kinds.every(kind => isCount(fields.units[kind]))) {
        throw new Error('Flächen- und Nutzungsmengen benötigen nichtnegative ganzzahlige Belegwerte.');
      }
      for (const kind of kinds) {
        const sourceRef = JSON.stringify([fields.sourceRef, kind]);
        if (type === 'area') rows.areaUsage.push({ id: kind, kind, areaUnits: fields.units[kind], date, sourceRef });
        else rows.supportUsage.push({ supportId: 'support', targetId: kind, usageUnits: fields.units[kind], date, sourceRef });
      }
    }
  }

  const projections = new Map();
  for (const [key, rows] of periodRows) {
    const projection = projectV4LiveBab({ runId, period: key, ...rows });
    const measuredLots = new Set(rows.productionUsage.filter(row => row.minutes > 0).map(row => row.lotId));
    if ([...lots.values()].some(lot => lot.date.slice(0, 7) === key && !measuredLots.has(lot.id))
      && !projection.pendingReasons.includes('production_minutes_missing')) {
      projection.status = 'PENDING';
      projection.pendingReasons.push('production_minutes_missing');
    }
    projections.set(key, projection);
  }
  return projections.get(period) ?? projectV4LiveBab({ runId, period });
}
