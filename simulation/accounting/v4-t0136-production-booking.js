import { projectV4LiveBabRecords } from './v4-t0136-live-bab-records.js';
import { projectV4LiveProductionCosts } from './v4-t0136-live-production-costs.js';
import { projectV4MaterialValuation } from './v4-t0136-material-valuation.js';
import { proposeV4ProductionJournal } from './v4-t0136-production-journal.js';
import { projectV4WorkshopJournal } from './v4-t0136-workshop-journal.js';

const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

function proposalAt({ liveOrders, procurement, invoices, babRecords, babRecordedDates, startDate }, date) {
  const finishedEvents = liveOrders.finishedEvents.filter(event => event.date <= date);
  const lots = new Map(finishedEvents.filter(event => event.type === 'finished_lot').map(event => [event.id, event]));
  const orders = liveOrders.orders.map(order => {
    if (!order.lotId || lots.has(order.lotId)) return order;
    const { lotId, ...earlierOrder } = order;
    return earlierOrder;
  });
  const datedOrders = { ...liveOrders, orders, finishedEvents };
  const recorded = [];
  const recordedDates = [];
  const blockedPeriods = new Set();
  const latestByPeriod = new Map();
  for (const [index, record] of babRecords.entries()) {
    const effectiveDate = record.type === 'usage' ? lots.get(record.fields.lotId)?.date : record.fields.date;
    const captureDate = babRecordedDates[index];
    if (!effectiveDate || effectiveDate > date || captureDate > date) continue;
    const period = effectiveDate.slice(0, 7);
    if (captureDate === null) {
      blockedPeriods.add(period);
      continue;
    }
    recorded.push(record);
    recordedDates.push(captureDate);
    const latest = latestByPeriod.get(period);
    if (!latest || latest < captureDate) latestByPeriod.set(period, captureDate);
  }

  const { runId } = liveOrders;
  const materialValuation = projectV4MaterialValuation({
    procurement: { ...procurement, actions: procurement.actions.filter(action => action.date <= date) },
    liveOrders: datedOrders, runId, startDate, throughDate: date, invoices: invoices.filter(invoice => invoice.date <= date),
  });
  const babByPeriod = new Map([...latestByPeriod].filter(([period]) => !blockedPeriods.has(period))
    .map(([period, evidenceThroughDate]) => [period, { evidenceThroughDate, projection: projectV4LiveBabRecords({
      liveOrders: datedOrders, startDate, throughDate: date, records: recorded, period,
    }) }]));
  const productionCosts = projectV4LiveProductionCosts({ liveOrders: datedOrders, materialValuation, babByPeriod, throughDate: date });
  const workshopJournal = projectV4WorkshopJournal({
    runId, throughDate: date, babRecords: recorded, babRecordedDates: recordedDates,
  });
  const proposal = proposeV4ProductionJournal({ runId, throughDate: date, earliestOpenDate: date,
    materialValuation, babByPeriod, productionCosts, workshopJournal });
  const pendingLots = new Set(proposal.pendingLotIds);
  const pendingShipments = new Set(proposal.pendingShipmentIds);
  const valuedIds = new Set([
    ...productionCosts.lots.filter(lot => !pendingLots.has(lot.id))
      .flatMap(lot => [`umlage:${lot.id}`, `fertigstellung:${lot.id}`]),
    ...productionCosts.shipments.filter(shipment => !pendingShipments.has(shipment.id))
      .map(shipment => `warenausgang:${shipment.id}`),
  ]);
  const trace = new Map();
  const lotTrace = new Map();
  for (const lot of productionCosts.lots) {
    const period = lot.date.slice(0, 7);
    const allocation = babByPeriod.get(period)?.projection.allocations.find(row => row.lotId === lot.id);
    const detail = { lotId: lot.id, orderId: lot.orderId, period,
      sourceRefs: lot.sourceRefs, poolSources: allocation?.costSources ?? [] };
    lotTrace.set(lot.id, detail);
    trace.set(`umlage:${lot.id}`, [detail]);
    trace.set(`fertigstellung:${lot.id}`, [detail]);
  }
  for (const shipment of productionCosts.shipments) {
    trace.set(`warenausgang:${shipment.id}`, shipment.slices.map(slice => ({
      ...lotTrace.get(slice.lotId), quantity: slice.quantity, sourceShares: slice.sourceShares,
    })));
  }
  return { ...proposal, valuedIds, trace };
}

function difference(earlier, later, date) {
  if (later && (earlier.sourceRef !== later.sourceRef || earlier.lines.length !== later.lines.length
    || earlier.lines.some((line, index) => line.account !== later.lines[index].account))) {
    throw new Error('Die Herkunft einer festgeschriebenen Herstellkostenbuchung hat sich geändert.');
  }
  const lines = earlier.lines.map((line, index) => {
    const current = later?.lines[index];
    const cents = (current ? current.debitCents - current.creditCents : 0) - (line.debitCents - line.creditCents);
    return { account: line.account, debitCents: Math.max(0, cents), creditCents: Math.max(0, -cents) };
  }).filter(line => line.debitCents || line.creditCents);
  if (!lines.length) return null;
  return { ...earlier, sourceEventId: `korrektur:${date}:${earlier.sourceEventId}`,
    correctionOf: earlier.sourceEventId, date, lines };
}

export function projectV4ProductionBooking(inputs, { verifyLatest = false } = {}) {
  const { liveOrders, procurement, invoices, babRecords, babRecordedDates, bookingDates, startDate, throughDate } = inputs;
  if (!isDate(startDate) || !isDate(throughDate) || startDate > throughDate
    || ![liveOrders?.orders, liveOrders?.finishedEvents, procurement?.actions, invoices, babRecords, babRecordedDates,
      bookingDates].every(Array.isArray) || babRecords.length !== babRecordedDates.length
    || babRecordedDates.some(date => date !== null && !isDate(date))) {
    throw new Error('Die Herstellkostenbuchung benötigt vollständige Angaben zum Lauf und seinen Erfassungsdaten.');
  }
  const posted = [];
  const recognized = new Map();
  const recognizedTrace = new Map();
  const postingTrace = new Map();
  let previous = '';
  let pendingLotIds = [];
  let pendingShipmentIds = [];
  function changes(proposal, date) {
    const current = new Map(proposal.postings.map(entry => [entry.sourceEventId, entry]));
    const postings = [];
    const updates = new Map();
    for (const id of proposal.valuedIds) {
      const later = current.get(id);
      const earlier = recognized.get(id);
      if (!earlier) {
        if (later) {
          postings.push(later);
          updates.set(id, later);
        }
        continue;
      }
      // A priced zero has no journal row. An unresolved source is excluded by valuedIds.
      const correction = difference(earlier, later, date);
      if (!correction) continue;
      postings.push(correction);
      updates.set(id, later ?? { ...earlier, lines: earlier.lines.map(line => ({ ...line, debitCents: 0, creditCents: 0 })) });
    }
    return { postings, updates };
  }
  for (const date of bookingDates) {
    if (!isDate(date) || date <= previous || date < startDate || date > throughDate
      || [0, 6].includes(new Date(date).getUTCDay())) {
      throw new Error('Herstellkostenbuchungen benötigen aufsteigende, eindeutige Arbeitstage desselben Laufs.');
    }
    const proposal = proposalAt(inputs, date);
    const { postings, updates } = changes(proposal, date);
    if (!postings.length) throw new Error('Für diesen Arbeitstag sind keine neuen belegten Herstellkosten buchbar.');
    posted.push(...postings);
    for (const entry of postings) {
      const original = entry.correctionOf ?? entry.sourceEventId;
      postingTrace.set(entry.sourceEventId, {
        before: entry.correctionOf ? recognizedTrace.get(original) ?? [] : [],
        after: proposal.trace.get(original) ?? [],
      });
      recognizedTrace.set(original, proposal.trace.get(original) ?? []);
    }
    for (const [id, entry] of updates) recognized.set(id, entry);
    ({ pendingLotIds, pendingShipmentIds } = proposal);
    previous = date;
  }
  const unappliedPostings = verifyLatest && previous !== throughDate
    ? changes(proposalAt(inputs, throughDate), throughDate).postings : [];
  return { postings: posted, pendingLotIds, pendingShipmentIds, unappliedPostings, postingTrace };
}
