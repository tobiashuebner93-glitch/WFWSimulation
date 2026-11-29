import { projectV4FinishedGoods } from './v4-t0136-finished-goods.js';

const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isCents = value => Number.isSafeInteger(value) && value >= 0;
const later = (left, right) => left < right ? right : left;

function addCents(left, right) {
  const amount = left + right;
  if (!isCents(amount)) throw new RangeError('Herstellkosten überschreiten den Centbereich.');
  return amount;
}

function workshopAmounts(journal, runId) {
  const sources = new Map();
  for (const entry of journal.postings) {
    const [debit, credit] = entry?.lines ?? [];
    if (entry?.runId !== runId || entry.source !== 'workshop' || !isId(entry.sourceRef)
      || entry.sourceEventId !== `werkstattkosten:${entry.sourceRef}` || !isDate(entry.date)
      || sources.has(entry.sourceRef) || entry.lines?.length !== 2 || debit?.account !== 'Übrige Gemeinkosten'
      || credit?.account !== 'Werkstattverbindlichkeiten' || debit.creditCents !== 0 || credit.debitCents !== 0
      || !isCents(debit.debitCents) || debit.debitCents !== credit.creditCents) {
      throw new Error('Umlage benötigt einen eindeutigen gebuchten Werkstattbeleg desselben Laufs.');
    }
    sources.set(entry.sourceRef, { date: entry.date, amountCents: debit.debitCents });
  }
  return sources;
}

// This is a proposal for an immutable posting batch, not an updatable ledger.
export function proposeV4ProductionJournal({ runId, throughDate, earliestOpenDate, productionCosts, materialValuation,
  babByPeriod, workshopJournal }) {
  if (!isId(runId) || !runId.startsWith('V4|') || !isDate(throughDate) || !isDate(earliestOpenDate)
    || earliestOpenDate > throughDate || !(babByPeriod instanceof Map)
    || ![productionCosts?.lots, productionCosts?.shipments, materialValuation?.valuedConsumptions,
      workshopJournal?.postings].every(Array.isArray)) {
    throw new Error('Herstellkostenjournal benötigt einen Lauf, eine offene Periode und vollständige Beleglisten.');
  }
  const pricedIssues = new Map();
  for (const issue of materialValuation.valuedConsumptions) {
    if (issue?.runId !== runId || issue.type !== 'material_issue' || !isId(issue.id) || !isId(issue.lotId)
      || !isDate(issue.date) || !isCents(issue.costCents) || pricedIssues.has(issue.lotId)) {
      throw new Error('Materialverbrauch benötigt einen eindeutigen bewerteten Losbeleg.');
    }
    pricedIssues.set(issue.lotId, issue);
  }
  const workshop = workshopAmounts(workshopJournal, runId);
  const assignedCosts = new Map();
  const lotJournalDates = new Map();
  const postings = [];
  const pendingLotIds = [];
  const pendingShipmentIds = [];
  const eventIds = new Set();

  function checkEvent(event) {
    if (event?.runId !== runId || !isId(event.id) || !isDate(event.date) || event.date > throughDate || eventIds.has(event.id)) {
      throw new Error('Fertigwarenjournal benötigt eindeutige, verarbeitete Belege desselben Laufs.');
    }
    eventIds.add(event.id);
  }
  function post(action, id, sourceRef, date, debit, credit, cents) {
    if (cents === 0) return;
    postings.push({
      runId, source: 'production', sourceEventId: `${action}:${id}`, sourceRef, date,
      lines: [
        { account: debit, debitCents: cents, creditCents: 0 },
        { account: credit, debitCents: 0, creditCents: cents },
      ],
    });
  }

  const fifoEvents = [];
  for (const lot of productionCosts.lots) {
    checkEvent(lot);
    const bab = babByPeriod.get(lot.date.slice(0, 7));
    const allocation = bab?.projection?.allocations?.find(row => row.lotId === lot.id);
    const issue = pricedIssues.get(lot.id);
    let eligible = false;
    if (lot.fullCostStatus === 'VALUED') {
      if (!issue || issue.orderId !== lot.orderId || issue.date !== lot.date || issue.costCents !== lot.materialCostCents
        || !allocation || bab.projection.runId !== runId || bab.projection.status !== 'PASS'
        || allocation.orderId !== lot.orderId || allocation.date !== lot.date || allocation.cents !== lot.workshopCostCents
        || !isDate(lot.valuationAvailableDate) || lot.valuationAvailableDate !== bab.evidenceThroughDate
        || lot.valuationAvailableDate < lot.date || lot.valuationAvailableDate > throughDate
        || addCents(issue.costCents, allocation.cents) !== lot.fullCostCents
        || !Array.isArray(allocation.costSources)) {
        throw new Error('Der Loswert stimmt nicht mit bewertetem WIP und belegter Umlage überein.');
      }
      const amount = allocation.costSources.reduce((total, source) => {
        if (!isId(source?.sourceRef) || !isCents(source.cents)) throw new Error('Ungültiger Werkstattanteil.');
        return addCents(total, source.cents);
      }, 0);
      if (amount !== allocation.cents) throw new Error('Die Quellenbeträge stimmen nicht mit dem Werkstattanteil überein.');
      const effectDate = later(earliestOpenDate, lot.valuationAvailableDate);
      eligible = allocation.costSources.every(source => {
        const booked = workshop.get(source.sourceRef);
        return booked && booked.date <= effectDate;
      });
      if (eligible) {
        for (const source of allocation.costSources) {
          const total = addCents(assignedCosts.get(source.sourceRef) ?? 0, source.cents);
          if (total > workshop.get(source.sourceRef).amountCents) {
            throw new Error('Werkstattkostenbeleg wurde über seinen Betrag hinaus verteilt.');
          }
          assignedCosts.set(source.sourceRef, total);
        }
        lotJournalDates.set(lot.id, effectDate);
        post('umlage', lot.id, allocation.sourceRef, effectDate, 'Unfertige Erzeugnisse', 'Übrige Gemeinkosten', allocation.cents);
        post('fertigstellung', lot.id, issue.id, effectDate, 'Fertigware', 'Unfertige Erzeugnisse', lot.fullCostCents);
      }
    }
    if (!eligible) pendingLotIds.push(lot.id);
    fifoEvents.push({ ...lot, type: 'finished_lot', costCents: eligible ? lot.fullCostCents : null,
      costRefs: eligible ? [issue.id, allocation.sourceRef] : [] });
  }
  for (const shipment of productionCosts.shipments) {
    checkEvent(shipment);
    fifoEvents.push({ ...shipment, type: 'shipment' });
  }
  fifoEvents.sort((a, b) => a.date.localeCompare(b.date));

  const shipmentsById = new Map(productionCosts.shipments.map(shipment => [shipment.id, shipment]));
  for (const shipment of projectV4FinishedGoods(fifoEvents).shipments) {
    const original = shipmentsById.get(shipment.id);
    if (shipment.costCents === null) {
      pendingShipmentIds.push(shipment.id);
      continue;
    }
    if (original.fullCostStatus !== 'VALUED' || !isDate(original.valuationAvailableDate)
      || original.valuationAvailableDate < shipment.date || original.valuationAvailableDate > throughDate
      || original.fullCostCents !== shipment.costCents) {
      throw new Error('Der Versandwert stimmt nicht mit der FIFO-Entnahme überein.');
    }
    const effectDate = shipment.slices.reduce((latest, slice) => later(latest, lotJournalDates.get(slice.lotId)),
      later(earliestOpenDate, original.valuationAvailableDate));
    post('warenausgang', shipment.id, shipment.id, effectDate, 'Herstellkosten des Umsatzes', 'Fertigware', shipment.costCents);
  }

  postings.sort((left, right) => left.date.localeCompare(right.date));
  return { postings, pendingLotIds, pendingShipmentIds };
}
