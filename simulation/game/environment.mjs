import { isoDay } from './profile.mjs';

const marketCases = {
  stable: { title: 'Basisannahme', demandIndex: 100, materialIndex: 100 },
  capacity: { title: 'Stärkere Nachfrage', demandIndex: 115, materialIndex: 100 },
  material: { title: 'Materialpreisschub', demandIndex: 100, materialIndex: 112 },
  slump: { title: 'Schwächere Nachfrage', demandIndex: 85, materialIndex: 100 },
};
export const initialEnvironment = () => ({ ...marketCases.stable, id: 'stable', changes: [] });
export function marketActions(state) {
  return Object.entries(marketCases).filter(([id]) => id !== state.id).map(([id, row]) => ({ id, label: row.title }));
}
export function changeMarket(state, id, day) {
  const scenario = marketCases[id];
  if (!Object.hasOwn(marketCases, id) || id === state.id) throw new RangeError('Dieses Marktprofil ist nicht verfügbar.');
  return { ...scenario, id, changes: [...state.changes, { day: isoDay(day), id, ...scenario }] };
}

const campaignPlans = {
  targeted: { title: 'Gezielte Ansprache regionaler Fertigungskunden', amount: 65000, uplift: 8, segment: 'kauf' },
  fair: { title: 'Fachmesse für Sonderanfertigungen', amount: 110000, uplift: 14, segment: 'werk' },
};

export const createMarketing = () => ({ active: null, history: [] });
export const campaignCostCents = id => Object.hasOwn(campaignPlans, id) ? campaignPlans[id].amount : null;
export function campaignActions(state) {
  return state.active ? [] : Object.entries(campaignPlans).map(([id, plan]) => ({
    id, label: plan.title + ' · ' + (plan.amount / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }),
  }));
}
export function startCampaign(state, id, day) {
  if (state.active || !Object.hasOwn(campaignPlans, id)) throw new RangeError('Kampagne ist derzeit nicht verfügbar.');
  const plan = campaignPlans[id];
  const campaign = { ...plan, id: 'MARKT-' + (state.history.length + 1), kind: id, date: isoDay(day), appliedOrderId: null };
  state.active = campaign;
  state.history.push(campaign);
  return { id: 'WERBUNG:' + campaign.id, kind: 'marketing-expense', amount: plan.amount, orderId: null,
    campaignId: campaign.id, day };
}

export function inviteBoost(state, action, day) {
  if (state.active?.startDay !== undefined && !(day >= state.active.startDay && day <= state.active.endDay)) return 0;
  if (!state.active || action !== 'order-request-' + state.active.segment) return 0;
  return state.active.uplift;
}
export function linkCampaign(state, order) {
  order.campaignId = state.active.id;
  if (state.active.startDay !== undefined) {
    state.active.appliedOrderId ??= order.id;
    return;
  }
  state.active.appliedOrderId = order.id;
  state.active = null;
}

const customers = [
  { id: 'K-01', name: 'Hanseatische Anlagenbau GmbH', relation: 74, paymentMoral: 94, lateDays: 0 },
  { id: 'K-02', name: 'Roth & Söhne Maschinenbau', relation: 67, paymentMoral: 84, lateDays: 2 },
  { id: 'K-03', name: 'Präzisionstechnik Albrecht', relation: 61, paymentMoral: 72, lateDays: 5 },
  { id: 'K-04', name: 'Bergmann Fördertechnik', relation: 58, paymentMoral: 91, lateDays: 0 },
  { id: 'K-05', name: 'Westtor Fahrzeugbau', relation: 52, paymentMoral: 63, lateDays: 10 },
];
const competitors = [
  { factor: 96, reputation: 78 },
  { factor: 92, reputation: 72 },
  { factor: 107, reputation: 88 },
];
const sizes = ['Kleinserie', 'Mittlere Serie', 'Großserie'];
const score = (price, reference, reputation, relation) => reputation * 2 + relation * 2 - Math.round(price * 500 / reference);
const roll = (day, salt) => ((Math.imul(day + 1, 1664525) ^ Math.imul(salt, 1013904223)) >>> 0) % 100;

export const inquiryKind = day => day % 5 === 0 || day % 7 === 0 ? 'werk' : 'kauf';

export function nextInquiry(day, { demandIndex, foreignDemand = 100, publicDemand = 0, reputation, campaignUplift = 0, customerRelations = null }) {
  if (day < 3) return null;
  const profile = customers[(day * 7) % customers.length];
  const relation = customerRelations?.get(profile.id);
  const customer = relation === undefined ? profile : { ...profile, relation };
  const kind = inquiryKind(day);
  const fiscalBoost = ['K-01', 'K-04'].includes(customer.id) ? publicDemand : 0;
  const externalInfluence = ['K-01', 'K-05'].includes(customer.id) ? foreignDemand - 100 : 0;
  const size = kind === 'werk' ? 0 : (day + Math.floor(day / 7)) % sizes.length;
  const threshold = Math.min(87, Math.max(12, 49 + Math.round((demandIndex - 100) / 2)
    + Math.round((reputation - 50) / 2) + Math.round((customer.relation - 60) / 2) + campaignUplift + externalInfluence + fiscalBoost));
  if (day !== 3 && roll(day, 9) >= threshold) return null;
  return { kind, units: day === 3 ? 4 : (kind === 'werk' ? 3 : [4, 8, 14][size]) + Math.floor(fiscalBoost / 10),
    size: day === 3 ? sizes[0] : sizes[size], customer,
    ...(relation === undefined ? {} : { customerRelation: relation }),
    budgetFactor: day !== 3 && day % 4 === 1 ? 36 : 100, endsOn: day + 3 + roll(day, 7) % 3,
    responseDays: 1 + roll(day, 2) % 3 };
}

export function weighOffers(inquiry, price, reference, reputation, requestedDay) {
  const validBids = competitors.flatMap((competitor, index) => {
    if (roll(requestedDay, 25 + index) >= 69 + (competitor.reputation - 70)) return [];
    return [{ price: Math.round(reference * (competitor.factor + roll(requestedDay, 42 + index) % 11 - 5) / 100),
      reputation: competitor.reputation }];
  });
  const bids = validBids.map(bid => score(bid.price, reference, bid.reputation, 35));
  return { accepted: price <= reference * 1.12 &&
      score(price, reference, reputation, inquiry.customer.relation) >= Math.max(-Infinity, ...bids),
    count: validBids.length, total: validBids.reduce((sum, bid) => sum + bid.price, 0) };
}

export function reportMarket(orders, period) {
  return sizes.map(size => {
    const matches = orders.filter(order => order.comparison && order.inquiry?.size === size && isoDay(order.respondedDay).slice(0, 7) === period);
    const count = matches.reduce((sum, order) => sum + order.comparison.count, 0);
    const total = matches.reduce((sum, order) => sum + order.comparison.total, 0);
    return { size, count, averageCents: count < 2 ? null : Math.round(total / count) };
  });
}
