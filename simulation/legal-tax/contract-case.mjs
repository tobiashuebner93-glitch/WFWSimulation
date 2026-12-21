const fixedCases = {
  'R01-01': {
    caseId: 'R01-01',
    kind: 'purchase',
    sourceId: 'A-001',
    issuer: 'customer',
    recipient: 'company',
    offerDate: '2027-01-18',
    validThrough: '2027-01-20',
    snapshot: {
      description: 'Zehn vorhandene Winkel',
      quantity: 10,
      unit: 'Stück',
      totalNetCents: 12000,
      deliveryDate: '2027-01-25',
    },
  },
  'R02-01': {
    caseId: 'R02-01',
    kind: 'work',
    sourceId: 'A-002',
    issuer: 'company',
    recipient: 'customer',
    offerDate: null,
    validThrough: null,
    snapshot: {
      description: 'Reparatur einer kundeneigenen Maschine',
      acceptanceEvidence: 'Dokumentierter Funktionstest',
      totalNetCents: 30000,
      completionDate: '2027-01-22',
    },
  },
};

const isoDate = value => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value))
  && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function sameValue(left, right) {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => key === rightKeys[index] && sameValue(left[key], right[key]));
}

function clone(value) {
  return structuredClone(value);
}

function validSnapshot(snapshot) {
  return snapshot && typeof snapshot === 'object'
    && typeof snapshot.description === 'string' && snapshot.description.trim().length > 0
    && Number.isSafeInteger(snapshot.totalNetCents) && snapshot.totalNetCents >= 0;
}

function validCaseSnapshot(definition, snapshot) {
  if (!validSnapshot(snapshot)) return false;
  if (definition.kind === 'purchase') {
    return Number.isSafeInteger(snapshot.quantity) && snapshot.quantity > 0
      && typeof snapshot.unit === 'string' && snapshot.unit.trim().length > 0
      && isoDate(snapshot.deliveryDate);
  }
  return typeof snapshot.acceptanceEvidence === 'string' && snapshot.acceptanceEvidence.trim().length > 0
    && isoDate(snapshot.completionDate);
}

function caseDefinition(caseId) {
  const definition = fixedCases[caseId];
  if (!definition) throw new RangeError(`Unbekannter V5-Vertragsfall: ${caseId}`);
  return definition;
}

export function listContractCases() {
  return Object.values(fixedCases).map(({ caseId, kind, sourceId, snapshot }) => ({
    caseId,
    kind,
    sourceId,
    title: kind === 'purchase' ? 'R01 · Katalogware kaufen' : 'R02 · Kundenmaschine reparieren',
    summary: snapshot.description,
  }));
}

export function createContractCase(caseId) {
  caseDefinition(caseId);
  return {
    caseId,
    status: 'READY',
    offer: null,
    counteroffer: null,
    contract: null,
    order: null,
    delivery: null,
    workCompletion: null,
    acceptance: null,
    invoiceEvidence: null,
    events: [],
  };
}

function assertEventEnvelope(event) {
  invariant(event && typeof event === 'object', 'Ein Szenarioereignis ist erforderlich.');
  invariant(typeof event.eventId === 'string' && event.eventId.trim() === event.eventId && event.eventId.length > 0,
    'Das Testereignis benötigt eine stabile eventId.');
  invariant(typeof event.type === 'string', 'Das Testereignis benötigt einen Typ.');
  invariant(typeof event.actor === 'string', 'Das Testereignis benötigt eine Akteurrolle.');
  invariant(event.date === null || isoDate(event.date), 'Das Testereignis benötigt ein gültiges ISO-Datum oder null, wenn die Fallquelle kein Datum vorgibt.');
  invariant(event.payload && typeof event.payload === 'object', 'Das Testereignis benötigt einen Payload.');
}

function makeContract(state, snapshot, sourceId, date) {
  const contractId = `contract:${sourceId}`;
  return {
    contractId,
    sourceOfferId: sourceId,
    snapshot: clone(snapshot),
    concludedOn: date,
    orderId: `order:${sourceId}`,
  };
}

function applyFresh(state, event) {
  const definition = caseDefinition(state.caseId);
  const next = clone(state);
  const payload = event.payload;

  switch (event.type) {
    case 'OfferIssued': {
      invariant(state.status === 'READY', 'In diesem Szenario liegt bereits ein Angebot vor.');
      invariant(payload.offerId === definition.sourceId, 'Die Angebots-ID passt nicht zum festgelegten Fall.');
      invariant(event.actor === definition.issuer, 'Nur der Anbieter darf dieses Angebot erstellen.');
      invariant(sameValue(payload.snapshot, definition.snapshot), 'Die Konditionen weichen vom T-0153-Fallsnapshot ab.');
      invariant(payload.validThrough === definition.validThrough, 'Die Angebotsfrist weicht vom Fallsnapshot ab.');
      if (definition.offerDate) invariant(event.date === definition.offerDate, 'Das Angebotsdatum weicht vom Fallsnapshot ab.');
      else invariant(event.date === null, 'Ein nicht belegtes Angebotsdatum darf nicht erfunden werden.');
      next.offer = {
        offerId: definition.sourceId,
        issuer: definition.issuer,
        recipient: definition.recipient,
        snapshot: clone(definition.snapshot),
        issuedOn: event.date,
        validThrough: definition.validThrough,
        status: 'OFFERED',
      };
      next.status = 'OFFERED';
      break;
    }
    case 'OfferAccepted': {
      invariant(state.status === 'OFFERED', 'Es gibt kein offenes Angebot, das angenommen werden kann.');
      invariant(event.actor === state.offer.recipient, 'Nur der Empfänger darf das Angebot annehmen.');
      invariant(sameValue(payload.acceptedSnapshot, state.offer.snapshot), 'Eine geänderte Annahme ist ein Gegenangebot.');
      if (!definition.offerDate) invariant(event.date === null, 'Ein nicht belegtes Annahmedatum darf nicht erfunden werden.');
      invariant(!state.offer.validThrough || event.date <= state.offer.validThrough, 'Das Angebot ist abgelaufen. Die verspätete Annahme gilt als neuer Antrag. Es ist noch kein Vertrag geschlossen.');
      next.contract = makeContract(state, state.offer.snapshot, state.offer.offerId, event.date);
      next.order = { orderId: next.contract.orderId, contractId: next.contract.contractId, status: 'OPEN' };
      next.offer.status = 'ACCEPTED';
      next.status = 'CONTRACTED';
      break;
    }
    case 'OfferChanged': {
      invariant(definition.kind === 'purchase', 'Dieser Fall enthält keinen geänderten Annahme-Test.');
      invariant(state.status === 'OFFERED', 'Nur ein offenes Angebot kann beantwortet werden.');
      invariant(event.actor === state.offer.recipient, 'Nur der Empfänger darf ein Gegenangebot machen.');
      invariant(isoDate(event.date), 'Die Antwort benötigt ein gültiges Datum.');
      invariant(!state.offer.validThrough || event.date <= state.offer.validThrough, 'Das Angebot ist abgelaufen.');
      invariant(Number.isSafeInteger(payload.quantity) && payload.quantity > 0, 'Die geänderte Menge muss positiv und ganzzahlig sein.');
      next.offer.status = 'COUNTEROFFERED';
      next.counteroffer = {
        status: 'INCOMPLETE',
        from: event.actor,
        to: state.offer.issuer,
        receivedOn: event.date,
        proposedTerms: { quantity: payload.quantity },
        missingTerms: ['Gesamtpreis und weitere abweichende Konditionen müssen ausdrücklich vollständig vorliegen.'],
      };
      next.status = 'COUNTEROFFER_INCOMPLETE';
      break;
    }
    case 'CounterofferIssued': {
      invariant(state.status === 'COUNTEROFFER_INCOMPLETE', 'Es liegt kein Gegenangebot zur Vervollständigung vor.');
      invariant(event.actor === state.counteroffer.from, 'Nur der Urheber des Gegenangebots darf dessen vollständige Fassung anbieten.');
      invariant(payload.offerId && payload.offerId !== state.offer.offerId, 'Das Gegenangebot benötigt eine neue Angebots-ID.');
      invariant(validCaseSnapshot(definition, payload.snapshot), 'Das Gegenangebot benötigt vollständige Fallkonditionen und einen Gesamtpreis in Cent.');
      invariant(payload.snapshot.quantity === state.counteroffer.proposedTerms.quantity,
        'Die Gegenangebotsmenge muss der vorgeschlagenen Menge entsprechen.');
      invariant(isoDate(event.date), 'Das Gegenangebotsdatum ist ungültig.');
      invariant(payload.validThrough == null || isoDate(payload.validThrough), 'Die Gegenangebotsfrist muss ein ISO-Datum sein.');
      next.counteroffer = {
        ...state.counteroffer,
        status: 'OFFERED',
        offerId: payload.offerId,
        from: event.actor,
        to: state.counteroffer.to,
        offeredOn: event.date,
        validThrough: payload.validThrough ?? null,
        snapshot: clone(payload.snapshot),
      };
      next.status = 'COUNTEROFFERED';
      break;
    }
    case 'CounterofferAccepted': {
      invariant(state.status === 'COUNTEROFFERED' && state.counteroffer?.status === 'OFFERED', 'Es liegt kein vollständiges Gegenangebot vor.');
      invariant(event.actor === state.counteroffer.to, 'Nur der Empfänger des Gegenangebots darf annehmen.');
      invariant(sameValue(payload.acceptedSnapshot, state.counteroffer.snapshot), 'Das Gegenangebot wurde mit Änderungen beantwortet.');
      invariant(!state.counteroffer.validThrough || event.date <= state.counteroffer.validThrough, 'Das Gegenangebot ist abgelaufen.');
      next.contract = makeContract(state, state.counteroffer.snapshot, state.counteroffer.offerId, event.date);
      next.order = { orderId: next.contract.orderId, contractId: next.contract.contractId, status: 'OPEN' };
      next.counteroffer.status = 'ACCEPTED';
      next.status = 'CONTRACTED';
      break;
    }
    case 'OfferDeclined': {
      invariant(state.status === 'OFFERED', 'Es gibt kein offenes Angebot zum Ablehnen.');
      invariant(event.actor === state.offer.recipient, 'Nur der Empfänger darf ablehnen.');
      invariant(isoDate(event.date), 'Die Ablehnung benötigt ein gültiges Datum.');
      next.offer.status = 'DECLINED';
      next.status = 'DECLINED';
      break;
    }
    case 'OfferExpired': {
      invariant(state.status === 'OFFERED', 'Es gibt kein offenes Angebot zum Verfallen.');
      invariant(isoDate(event.date), 'Der Fristablauf benötigt ein gültiges Datum.');
      invariant(state.offer.validThrough && event.date > state.offer.validThrough, 'Die Angebotsfrist ist noch nicht abgelaufen.');
      next.offer.status = 'EXPIRED';
      next.status = 'EXPIRED';
      break;
    }
    case 'DeliveryRecorded': {
      invariant(definition.kind === 'purchase' && state.status === 'CONTRACTED', 'Nur ein geschlossener R01-Kaufvertrag kann geliefert werden.');
      invariant(event.actor === definition.issuer, 'Der Lieferschein muss vom Verkäufer stammen.');
      invariant(event.date === state.contract.snapshot.deliveryDate, 'Das Lieferdatum weicht vom Fallsnapshot ab.');
      invariant(typeof payload.deliveryNoteId === 'string' && payload.deliveryNoteId.trim(), 'Der Lieferschein benötigt eine Referenz.');
      next.delivery = { deliveryNoteId: payload.deliveryNoteId, date: event.date, orderId: state.order.orderId };
      next.order.status = 'DELIVERED';
      next.status = 'DELIVERED';
      break;
    }
    case 'WorkCompletionRecorded': {
      invariant(definition.kind === 'work' && state.status === 'CONTRACTED', 'Nur ein geschlossener R02-Werkvertrag kann vorgelegt werden.');
      invariant(event.actor === 'company', 'Die Werkleistung wird vom Auftragnehmer vorgelegt.');
      invariant(event.date === definition.snapshot.completionDate, 'Das Fertigstellungsdatum weicht vom Fallsnapshot ab.');
      invariant(typeof payload.testEvidenceId === 'string' && payload.testEvidenceId.trim(), 'Der dokumentierte Funktionstest fehlt.');
      next.workCompletion = { testEvidenceId: payload.testEvidenceId, date: event.date, orderId: state.order.orderId };
      next.order.status = 'PRESENTED_FOR_ACCEPTANCE';
      next.status = 'WORK_PRESENTED';
      break;
    }
    case 'AcceptanceRecorded': {
      invariant(definition.kind === 'work' && state.status === 'WORK_PRESENTED', 'Es liegt kein R02-Werk zur Abnahme vor.');
      invariant(event.actor === 'customer', 'Nur der Besteller darf die Werkleistung abnehmen.');
      invariant(payload.testEvidenceId === state.workCompletion.testEvidenceId, 'Der Funktionstestbeleg passt nicht zur vorgelegten Leistung.');
      invariant(event.date === definition.snapshot.completionDate, 'Das Abnahmedatum weicht vom T-0153-Fallsnapshot ab.');
      invariant(typeof payload.acceptanceEvidenceId === 'string' && payload.acceptanceEvidenceId.trim(), 'Der Abnahmebeleg benötigt eine Referenz.');
      next.acceptance = {
        acceptanceEvidenceId: payload.acceptanceEvidenceId,
        testEvidenceId: payload.testEvidenceId,
        date: event.date,
        actor: event.actor,
        orderId: state.order.orderId,
      };
      next.order.status = 'ACCEPTED_BY_CUSTOMER';
      next.status = 'ACCEPTED';
      break;
    }
    case 'InvoiceEvidenceIssued': {
      const invoiceAllowed = definition.kind === 'purchase' ? state.status === 'DELIVERED' : state.status === 'ACCEPTED';
      invariant(invoiceAllowed, 'Für diesen Fall fehlen die erforderlichen Lieferungs-/Abnahmebelege.');
      invariant(event.actor === definition.issuer, 'Der nichtbuchende Rechnungsbeleg muss vom Leistungserbringer stammen.');
      invariant(event.date === null || isoDate(event.date), 'Das Rechnungsdatum muss gültig sein oder mangels Fallbeleg null bleiben.');
      invariant(!state.invoiceEvidence, 'Der Rechnungsbeleg wurde für diesen Lauf bereits erstellt.');
      invariant(Number.isSafeInteger(payload.totalNetCents) && payload.totalNetCents === state.contract.snapshot.totalNetCents,
        'Der Rechnungsbeleg muss den vereinbarten Nettobetrag exakt übernehmen.');
      invariant(typeof payload.invoiceEvidenceId === 'string' && payload.invoiceEvidenceId.trim(), 'Der Rechnungsbeleg benötigt eine Referenz.');
      next.invoiceEvidence = {
        invoiceEvidenceId: payload.invoiceEvidenceId,
        totalNetCents: payload.totalNetCents,
        orderId: state.order.orderId,
        contractId: state.contract.contractId,
        deliveryNoteId: state.delivery?.deliveryNoteId ?? null,
        acceptanceEvidenceId: state.acceptance?.acceptanceEvidenceId ?? null,
        date: event.date,
        postingStatus: 'NONPOSTING_EVIDENCE',
      };
      next.status = 'INVOICE_EVIDENCE';
      break;
    }
    default:
      throw new RangeError(`Nicht unterstützter V5-Vertragsfall-Eventtyp: ${event.type}`);
  }

  next.events.push(clone(event));
  return next;
}

export function applyContractCaseEvent(state, event) {
  caseDefinition(state?.caseId);
  assertEventEnvelope(event);
  invariant(Array.isArray(state.events), 'Der Szenariozustand ist ungültig.');
  const prior = state.events.find(entry => entry.eventId === event.eventId);
  if (prior) {
    invariant(sameValue(prior, event), `eventId ${event.eventId} wurde mit anderem Inhalt wiederverwendet.`);
    return state;
  }
  return applyFresh(state, event);
}

export function getContractCaseSummary(state) {
  caseDefinition(state?.caseId);
  return {
    caseId: state.caseId,
    status: state.status,
    contractId: state.contract?.contractId ?? null,
    orderId: state.order?.orderId ?? null,
    deliveryNoteId: state.delivery?.deliveryNoteId ?? null,
    workTestEvidenceId: state.workCompletion?.testEvidenceId ?? null,
    acceptanceEvidenceId: state.acceptance?.acceptanceEvidenceId ?? null,
    invoiceEvidenceId: state.invoiceEvidence?.invoiceEvidenceId ?? null,
    postingStatus: state.invoiceEvidence?.postingStatus ?? 'NO_FINANCIAL_EVENT',
    eventCount: state.events.length,
  };
}

export const contractCaseFixtures = Object.freeze({
  R01_ISSUE: Object.freeze({
    eventId: 'R01-E01', type: 'OfferIssued', actor: 'customer', date: '2027-01-18',
    payload: Object.freeze({
      offerId: 'A-001', validThrough: '2027-01-20',
      snapshot: Object.freeze({ description: 'Zehn vorhandene Winkel', quantity: 10, unit: 'Stück', totalNetCents: 12000, deliveryDate: '2027-01-25' }),
    }),
  }),
  R01_ACCEPT: Object.freeze({
    eventId: 'R01-E02', type: 'OfferAccepted', actor: 'company', date: '2027-01-19',
    payload: Object.freeze({ acceptedSnapshot: Object.freeze({ description: 'Zehn vorhandene Winkel', quantity: 10, unit: 'Stück', totalNetCents: 12000, deliveryDate: '2027-01-25' }) }),
  }),
  R01_DELIVER: Object.freeze({
    eventId: 'R01-E03', type: 'DeliveryRecorded', actor: 'customer', date: '2027-01-25',
    payload: Object.freeze({ deliveryNoteId: 'LS-R01-01' }),
  }),
  R01_INVOICE: Object.freeze({
    eventId: 'R01-E04', type: 'InvoiceEvidenceIssued', actor: 'customer', date: null,
    payload: Object.freeze({ invoiceEvidenceId: 'AR-R01-01', totalNetCents: 12000 }),
  }),
  R02_ISSUE: Object.freeze({
    eventId: 'R02-E01', type: 'OfferIssued', actor: 'company', date: null,
    payload: Object.freeze({
      offerId: 'A-002', validThrough: null,
      snapshot: Object.freeze({ description: 'Reparatur einer kundeneigenen Maschine', acceptanceEvidence: 'Dokumentierter Funktionstest', totalNetCents: 30000, completionDate: '2027-01-22' }),
    }),
  }),
  R02_ACCEPT_OFFER: Object.freeze({
    eventId: 'R02-E02', type: 'OfferAccepted', actor: 'customer', date: null,
    payload: Object.freeze({ acceptedSnapshot: Object.freeze({ description: 'Reparatur einer kundeneigenen Maschine', acceptanceEvidence: 'Dokumentierter Funktionstest', totalNetCents: 30000, completionDate: '2027-01-22' }) }),
  }),
  R02_COMPLETE: Object.freeze({
    eventId: 'R02-E03', type: 'WorkCompletionRecorded', actor: 'company', date: '2027-01-22',
    payload: Object.freeze({ testEvidenceId: 'FT-R02-01' }),
  }),
  R02_ACCEPT: Object.freeze({
    eventId: 'R02-E04', type: 'AcceptanceRecorded', actor: 'customer', date: '2027-01-22',
    payload: Object.freeze({ testEvidenceId: 'FT-R02-01', acceptanceEvidenceId: 'AB-R02-01' }),
  }),
  R02_INVOICE: Object.freeze({
    eventId: 'R02-E05', type: 'InvoiceEvidenceIssued', actor: 'company', date: null,
    payload: Object.freeze({ invoiceEvidenceId: 'AR-R02-01', totalNetCents: 30000 }),
  }),
});
