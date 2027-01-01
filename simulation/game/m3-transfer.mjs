import { isoDay } from './profile.mjs';
import { workshopTools } from './workplace-tools.mjs';

const id = 'BETRIEBSUEBERGANG-2027-01-07';
const sellerId = 'E01';
const dayOfTransfer = 6;
const priceCents = 51000;
const garageName = 'Mietgarage Altstadt';
const customer = 'Roth & Söhne Maschinenbau';

// D-0277: Belege der gesonderten Spielakte, unabhängig von der Gründungsakte.
export function transferEvidence(formation) {
  const parties = { sellerId, companyId: formation.id, day: dayOfTransfer };
  return {
    representation: {
      ...parties, id: 'VERTRETUNG-01', directorId: sellerId, shareholderId: sellerId,
      notaryReference: formation.notary.reference, protocol: 'Einpersonen-Musterprotokoll Nr. 4',
      exemption: '§ 181 BGB', shareholderList: 'GESELLSCHAFTERLISTE-01',
      court: formation.registration.court, registerNumber: formation.registration.number,
      firm: formation.firm, resolution: 'EINZELBESCHLUSS-01',
    },
    purchase: {
      ...parties, id: 'KAUFVERTRAG-01', priceCents, payment: 'Sofortzahlung',
      transactionRecord: 'GESCHAEFTSNIEDERSCHRIFT-01',
    },
    valuation: {
      ...parties, id: 'BEWERTUNG-01', contractValueCents: 0, goodwillCents: 0,
      assets: [
        { id: 'WA-1', catalogId: 'workbench-1', netCents: 42000, bookValueCents: 0,
          ownership: 'EIGENTUM-WA-1', handover: 'UEBERGABE-WA-1', condition: 100 },
        { id: 'WA-2', catalogId: 'hand-tools-1', netCents: 9000, bookValueCents: 0,
          ownership: 'EIGENTUM-WA-2', handover: 'UEBERGABE-WA-2', condition: 100 },
      ],
    },
    tax: { ...parties, id: 'STEUER-01', treatment: 'Geschäftsveräußerung im Ganzen', vatCents: 0 },
    customerConsent: {
      ...parties, id: 'KUNDENZUSTIMMUNG-01', customer, customerId: 'K-02',
      orderId: 'O001', contractId: 'AV-O001', productId: 'plate', units: 4, netCents: 72000,
    },
    landlordConsent: {
      ...parties, id: 'VERMIETERZUSTIMMUNG-01', premises: garageName, monthlyRentCents: 63800,
    },
  };
}

function requireStep(condition, message) {
  if (!condition) throw new RangeError(message);
}

// Belege werden nach Inhalt verglichen, unabhängig von der Reihenfolge der JSON-Felder.
function matches(actual, expected) {
  if (actual === expected) return true;
  if (!actual || !expected || typeof actual !== 'object' || typeof expected !== 'object' ||
      Array.isArray(actual) !== Array.isArray(expected)) return false;
  const keys = Object.keys(expected);
  return Object.keys(actual).length === keys.length &&
    keys.every(key => Object.hasOwn(actual, key) && matches(actual[key], expected[key]));
}

function checkFormation(formation, day) {
  const { notary, contribution, transfer, submission, registration } = formation ?? {};
  requireStep(formation?.form === 'ug' && formation.stage === 'registration-recorded' &&
    formation.id === 'GESELLSCHAFT-01' && formation.firm?.endsWith(' UG (haftungsbeschränkt)') &&
    formation.managingDirectorId === sellerId && formation.shareholderId === sellerId &&
    formation.capitalEuros === 12500 && !formation.purchase && !formation.purchaseOffer,
    'Die Übernahme erfordert die eingetragene Einpersonen-UG mit 12.500 € Stammkapital.');
  requireStep([notary?.reference, submission?.reference, registration?.court, registration?.number]
    .every(value => typeof value === 'string' && value.trim()) && registration.day === day &&
    [formation.preparedDay, notary.day, contribution?.day, submission.day].every(value => value === 0),
    'Urkunde, Anmeldung und Registerbeleg müssen zum Stichtag vorliegen.');
  requireStep(transfer?.id === formation.id + '-EINLAGE' && transfer.companyId === formation.id &&
    transfer.payerId === sellerId && transfer.day === contribution.day &&
    transfer.amountCents === 1250000 && contribution.paidCents === transfer.amountCents &&
    contribution.outstandingCents === 0 && contribution.reference === transfer.id,
    'Die volle Bareinzahlung muss mit dem Einlagebeleg übereinstimmen.');
}

function checkBusiness(ops, ledger, day) {
  const premises = ops.premises;
  requireStep(ops.lastAdvancedDay === day && premises?.name === garageName &&
    premises.layout?.id === 'SITE-1-LAYOUT-1' && premises.monthlyRentCents === 63800 &&
    !ops.pendingMove && !ops.moves.length && ops.devices.bench && !ops.devices.mill &&
    ops.people.length === 1 && ops.people[0].id === sellerId && !ops.workplaceTools?.length &&
    !ops.materialLots.length && !ops.finishedLots.length && !ops.work.length &&
    !ops.assignments.length && !ops.plateInspectionOutage && !ops.manufacturingLicense,
    'Der Garagenbetrieb muss vor Einkauf und Fertigung ohne weitere Verpflichtungen vorliegen.');
  requireStep(ledger?.regularVat && !ledger.entityId && ledger.journal.length === 1 &&
    ledger.journal[0].kind === 'opening' && ledger.sourceIds['ledger-opening'] &&
    ledger.balances.bank === 1000000 && ledger.balances.equity === -1000000 &&
    Object.entries(ledger.balances).every(([account, value]) =>
      ['bank', 'equity'].includes(account) || value === 0) &&
    !Object.keys(ledger.orders).length && !Object.keys(ledger.overhead).length,
    'Der Einzelbetrieb darf nur den Eröffnungsbeleg ohne offene Forderungen oder Schulden haben.');
  const [order, request] = ops.orders;
  requireStep(ops.orders.length === 2 && request?.id === 'O002' && request.status === 'request' &&
    !request.offer && !request.contractId && !request.procurement && !request.invoice &&
    order?.id === 'O001' && order.contractId === 'AV-O001' && order.status === 'contract' &&
    order.kind === 'kauf' && order.customer === customer && order.inquiry?.customer.id === 'K-02' &&
    order.acceptedDay === day && order.requestUnits === 4 && order.productId === 'plate' &&
    order.spec?.id === 'plate' && order.spec.revision === 1 && order.spec.device === 'bench' &&
    order.spec.material === 'steel' && order.spec.materialPerUnit === 3 && order.spec.minutesPerUnit === 80 &&
    order.offer?.id === 'AN-O001' && order.offer.units === 4 && order.offer.netCents === 72000 &&
    order.offer.revision === 1 && order.offer.day === 3 && !order.offer.currency &&
    order.offers.length === 1 && matches(order.offer, order.offers[0]) &&
    !order.procurement && !order.stockAllocationId && !order.customerPrepayment &&
    !order.toolRental && !order.invoice && !order.inspection && !order.receiptDay &&
    order.workMinutes === 0 && order.materialCents === 0 && order.laborCents === 0,
    'Nur der bestätigte Auftrag O001 über vier Montageplatten vor Einkauf und Leistung ist übertragbar.');
}

function inventoryItem(asset, companyId, day) {
  const item = workshopTools.find(row => row.id === asset.catalogId);
  requireStep(item?.independentlyUsable && item.price * 100 === asset.netCents &&
    item.condition === asset.condition, 'Ausstattung und Einzelwert stimmen nicht mit der Spielakte überein.');
  return {
    id: asset.id, catalogId: item.id, name: item.name, groupId: item.groupId, entityId: companyId,
    transferId: id, netCents: asset.netCents, lifeMonths: item.usefulLifeYears * 12,
    day, usedMinutes: 0, bonus: { ...item.bonus }, capacityBonus: item.capacityBonus,
    wearPerWorkday: item.wearPerWorkday, production: item.bonus.production,
  };
}

export function transferOperation({ ops, formation, day, action, transfer, ledger }) {
  requireStep(!transfer && !ops.entityId && !ops.premisesEntityId &&
    !ops.orders.some(order => order.transferId || order.transferStatus),
    'Der Betriebsübergang wurde bereits vollzogen.');
  requireStep(day === dayOfTransfer && isoDay(day) === '2027-01-07',
    'Der Übertragungsfall ist nur am 07.01.2027 verfügbar.');
  checkFormation(formation, day);
  checkBusiness(ops, ledger, day);
  const evidence = transferEvidence(formation);
  requireStep(matches(action, { type: 'transfer', evidence }),
    'Die Spielakte benötigt übereinstimmende Vertretungs-, Kauf-, Bewertungs-, Steuer- und Zustimmungsbelege.');

  const companyId = formation.id;
  const [order, request] = ops.orders;
  const assets = evidence.valuation.assets;
  const next = structuredClone(ops);
  // Die Standortlogik prüft die Identität des Garagenobjekts.
  next.premises = ops.premises;
  next.premisesEntityId = companyId;
  next.entityId = companyId;
  next.workplaceTools = assets.map(asset => inventoryItem(asset, companyId, day));
  Object.assign(next.orders[0], { entityId: companyId, transferId: id, transferStatus: 'transferred' });
  Object.assign(next.orders[1], { entityId: sellerId, status: 'not-transferred', transferStatus: 'not-transferred' });
  return {
    ops: next,
    transfer: {
      id, day, sellerId, companyId, priceCents, assets, evidence,
      previousOrder: structuredClone({ ...order, entityId: sellerId }),
      previousRequest: structuredClone({ ...request, entityId: sellerId }),
      previousPremises: structuredClone({ ...ops.premises, entityId: sellerId }),
    },
  };
}
