import { isoDay, taxCents } from './profile.mjs';

const limits = { 'delegate-250': 25000, 'delegate-500': 50000 };
export const createManagement = ({ staffName = null } = {}) => ({ staffName, activeBuyer: 'owner', delegationCents: 0, evidence: [] });

export function managementActions(state, staffAvailable = true) {
  if (!state.staffName) return [];
  return [
    ...Object.entries(limits).filter(([, limit]) => limit !== state.delegationCents).map(([id, limit]) => ({
      id, label: 'Internes Einkaufslimit für ' + state.staffName + ' auf ' + limit / 100 + ' € setzen',
    })),
    ...(staffAvailable && state.delegationCents && state.activeBuyer !== 'staff' ? [{ id: 'buy-as-staff', label: 'Einkauf durch ' + state.staffName + ' planen' }] : []),
    ...(state.activeBuyer !== 'owner' ? [{ id: 'buy-as-owner', label: staffAvailable ? 'Einkauf durch Inhaber freigeben' : 'Einkauf wegen Abwesenheit an Inhaber übergeben' }] : []),
  ];
}

export function changeManagement(state, action, day, staffAvailable = true) {
  if (!managementActions(state, staffAvailable).some(row => row.id === action)) throw new RangeError('Diese Freigabe ist derzeit nicht verfügbar.');
  if (Object.hasOwn(limits, action)) state.delegationCents = limits[action];
  else state.activeBuyer = action === 'buy-as-staff' ? 'staff' : 'owner';
  state.evidence.push({ id: 'ORG-' + (state.evidence.length + 1), date: isoDay(day),
    title: 'Einkaufsfreigabe', detail: (action === 'buy-as-owner' && !staffAvailable ? 'Übergabe wegen Abwesenheit · ' : '') + 'Rolle ' + (state.activeBuyer === 'staff' ? state.staffName : 'Inhaber') +
      ' · internes Limit für ' + state.staffName + ' ' + state.delegationCents / 100 + ' € brutto' });
}

export function applyPurchaseControl(state, procurement, order, day, staffAvailable = true) {
  if (state.activeBuyer === 'staff' && !staffAvailable) {
    throw new RangeError('Delegierte Fachkraft ist abwesend. Übergib den Einkauf an den Inhaber.');
  }
  const amount = procurement.amount + taxCents(procurement.amount);
  if (state.activeBuyer === 'staff' && amount > state.delegationCents) {
    throw new RangeError('Der Einkauf überschreitet ein internes Limit. Gib den Vorgang als Inhaber frei.');
  }
  state.evidence.push({ id: 'ORG-B-' + order.id, date: isoDay(day), orderId: order.id, title: 'Bestellung freigegeben',
    detail: 'Betrag ' + amount / 100 + ' € brutto · ' + (state.activeBuyer === 'staff' ? state.staffName + ', intern delegiert' : 'Inhaber') });
}

export function managementMetrics(ops, balances) {
  const orders = ops.orders;
  const work = ops.work;
  return { orders: orders.length, finished: orders.filter(row => row.status === 'paid').length,
    open: orders.filter(row => !['paid', 'expired', 'rejected', 'defaulted', 'replacement-delivered'].includes(row.status)).length,
    manufacturingMinutes: work.filter(row => row.kind === 'manufacturing').reduce((n, row) => n + row.minutes, 0),
    trainingMinutes: work.filter(row => row.kind === 'training').reduce((n, row) => n + row.minutes, 0),
    invoices: orders.filter(row => row.invoice).length,
    heldCustomerUnits: orders.reduce((total, row) => total + (row.customerReturn?.status === 'held' ? row.customerReturn.units : 0), 0),
    returnedCustomerUnits: orders.reduce((total, row) => total + (row.customerReturn?.handoff ? row.customerReturn.units : 0), 0),
    contributionCents: (-balances.revenue - (balances.exportRevenue ?? 0) - balances.cogs) || 0 };
}

export function managementWeeks(ops, day) {
  const firstMonday = (8 - new Date(isoDay(0) + 'T00:00:00Z').getUTCDay()) % 7;
  const currentMonday = day - ((day - firstMonday) % 7);
  if (day < firstMonday + 7) return [];
  const weeks = new Map();
  for (let start = Math.max(firstMonday, currentMonday - 21); start < currentMonday; start += 7) {
    weeks.set(start, { startDay: start, endDay: start + 6, manufacturingMinutes: 0, trainingMinutes: 0, finishedOrders: 0 });
  }
  const weekFor = eventDay => Number.isSafeInteger(eventDay) && eventDay >= firstMonday
    ? weeks.get(eventDay - ((eventDay - firstMonday) % 7)) : undefined;
  for (const work of ops.work) {
    const week = weekFor(work.day);
    if (week && work.kind === 'manufacturing') week.manufacturingMinutes += work.minutes;
    if (week && work.kind === 'training') week.trainingMinutes += work.minutes;
  }
  for (const order of ops.orders) {
    const week = weekFor(order.manufacturedDay);
    if (week) week.finishedOrders++;
  }
  return [...weeks.values()];
}
