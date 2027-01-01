import { isReservedStockAllocation } from './stock-purchasing.mjs';
import { FACILITIES } from '../operations/facility-catalog.js';
import { equipmentBonus, equipmentStorageCapacity, rentalSchedule, toolCondition, toolRentalCatalog, wearEquipment, workplaceEquipment, workplacePlan } from './workplace-tools.mjs';
import { agencyOffers, assignAgencyPerson } from './agency.mjs';
import { compactMill } from './machine-asset.mjs';
import { apprenticeshipModel, apprenticeshipOffer, apprenticeshipMonth, apprenticeDay } from './apprenticeship.mjs';
import { finishManufacturingLot, manufacturingLotPermission, remainingManufacturingLicenseUnits, reserveManufacturingLot, startManufacturingLot }
  from './manufacturing-license.mjs';
import { dueDay, extendedPaymentTermDays, isoDay, isWorkday, taxCents as tax } from './profile.mjs';

import { weighOffers } from './environment.mjs';

export function planningWorkdays(day) {
  return Array.from({ length: 7 }, (_, index) => day + index + 1).filter(isWorkday);
}

const nextWorkday = day => {
  let next = day + 1;
  while (!isWorkday(next)) next++;
  return next;
};

const afterWorkdays = (day, count) => {
  for (let elapsed = 0; elapsed < count; elapsed++) day = nextWorkday(day);
  return day;
};

const suppliers = {
  regular: { label: 'Standardlieferant', days: 1, factor: 100, freight: 0 },
  local: { label: 'Baumarkt', days: 0, factor: 120, freight: 0 },
  online: { label: 'Onlinehändler', days: 5, factor: 95, freight: 750 },
};
const tradeSuppliers = {
  nord: { label: 'Stahlhandel Nord', materials: ['steel'], days: 8, factor: 88, freight: 0, minimum: 100, reliability: 91, relation: 68 },
  west: { label: 'Werkstoffkontor West', materials: ['steel', 'aluminium'], days: 4, factor: 97, freight: 950, minimum: 12, reliability: 84, relation: 55 },
  mitte: { label: 'AluPartner Mitte', materials: ['aluminium'], days: 5, factor: 91, freight: 600, minimum: 12, reliability: 94, relation: 72 },
  norm: { label: 'Normteilzentrum', materials: ['parts'], days: 3, factor: 92, freight: 750, minimum: 100, reliability: 87, relation: 64 },
  direkt: { label: 'Industriebedarf Direkt', materials: ['parts', 'aluminium'], days: 6, factor: 94, freight: 750, minimum: 8, reliability: 78, relation: 48 },
};
const materials = { steel: 'Stahl', aluminium: 'Aluminium', parts: 'Normteile' };
const localLimit = 24;
const durations = [60, 120];
const returnWork = { rework: 35, quality: 15, shipping: 30 };
const returnTandemMinutes = 50;
const returnSkill = 'Nacharbeit und Freigabe Montageplatte';
const plateInspectionStation = 'PRUEFSTATION-PLATTE';
const manualPlateInspectionMinutes = 30;
const garage = { name: 'Mietgarage Altstadt', area: 30, storageSlots: 80, staffSlots: 1, monthlyRentCents: 63800,
  layout: { id: 'SITE-1-LAYOUT-1', production: 30, storage: 20, office: 12, staff: 12 } };
const workshop = { name: 'Werkstatt Sendling', area: 78, storageSlots: 152, staffSlots: 2, monthlyRentCents: 113700,
  layout: { id: 'SITE-2-LAYOUT-1', production: 78, storage: 38, office: 24, staff: 24 } };
function rentalPremises(site) {
  return { id: site.id, name: site.name, area: site.workshop, storageSlots: site.warehouse * 4,
    staffSlots: Math.max(1, Math.floor(site.staff / 12)), monthlyRentCents: site.rent * 100,
    demandFactor: site.demandMultiplier / FACILITIES[0].demandMultiplier,
    layout: { id: site.id.toUpperCase() + '-LAYOUT-1', production: site.workshop, storage: site.warehouse,
      office: site.office, staff: site.staff } };
}

function canMoveTo(ops, target, day) {
  return (!ops.devices.mill || target.area >= 70) &&
    (target.area >= 70 || !ops.people.some(person => person.aevoCourse?.completedDay === null)) &&
    occupiedPositions(ops, day) <= target.staffSlots &&
    occupiedStorage(ops) <= equipmentStorageCapacity({ ...ops, premises: target });
}

export function propertyTarget(ops, facilityId, day) {
  const site = FACILITIES.find(row => row.id === facilityId && row.tenureOptions.includes('purchase'));
  if (!ops.premises || !site || ops.pendingMove || ops.premises.tenure === 'owned') {
    throw new RangeError('Der Kauf benötigt ein Kaufobjekt und einen verfügbaren Ausgangsstandort.');
  }
  const target = { ...rentalPremises(site), monthlyRentCents: 0, tenure: 'owned' };
  if (!canMoveTo(ops, target, day)) throw new RangeError('Am Kaufstandort fehlen Maschinen-, Lager- oder Personalplätze.');
  return target;
}

const millRentCents = 42000;
const trainingCents = 138000;
const staffCandidate = { id: 'E02', name: 'Jonas Weber', skills: ['bench'], dailyMinutes: 480,
  monthlyCostCents: 375100, laborRateCents: 0, motivation: 65, absentOn: null, training: null, coachedOn: null };

const openingProducts = {
  plate: { id: 'plate', name: 'Montageplatte', revision: 1, material: 'steel', materialPerUnit: 3, minutesPerUnit: 80, qualityTarget: 90, device: 'bench' },
  fixture: { id: 'fixture', name: 'Instandsetzung einer Kundenvorrichtung', revision: 1, material: 'aluminium', materialPerUnit: 4, minutesPerUnit: 105, qualityTarget: 94, device: 'mill' },
};
const bracketProduct = {
  id: 'bracket', name: 'Stahl-Montagewinkel', revision: 1, material: 'steel',
  materialPerUnit: 1, minutesPerUnit: 39, qualityTarget: 94, device: 'bench',
  basis: 'Modell: ein Stahlzuschnitt je Winkel, ohne kg-Umrechnung. Bezug V3: 39 min und Prüfziel 94. Bezug V10: 106 € netto je Stück.',
};
const licenseLotUnits = 5;
const licenseInspectionMinutes = 25;
const licensedProduct = {
  id: 'V7-KL-21', name: 'Lizenzteil V7-KL-21', revision: 1, device: 'mill', material: 'steel',
  materialPerUnit: 1, minutesPerUnit: 9, qualityTarget: 94,
  basis: 'V7-Los mit fünf Teilen, 45 min CNC und 25 min Maßprüfung. V13-Modellstückliste: ein Stahlzuschnitt je Teil.',
};
const bracketOrder = { productId: 'bracket', units: 4, netCents: 42400, requiresRights: false };
const projectKeys = { plate: 'plateProject', bracket: 'bracketProject' };
const productProject = (ops, productId) => ops[projectKeys[productId]];
const orderKinds = {
  kauf: { productId: 'plate', units: 4, netCents: 80000, requiresRights: false, customer: 'Kunde A' },
  werk: { productId: 'fixture', units: 3, netCents: 150000, requiresRights: true, customer: 'Besteller B' },
};
function baseQuote(order) {
  const model = order.productId === 'bracket' ? bracketOrder : orderKinds[order.kind];
  return Math.round(model.netCents * order.requestUnits * (order.inquiry?.budgetFactor ?? 100) / model.units / 100);
}
function quoteEstimate(ops, order) {
  const spec = ops.products[order.productId] ?? productProject(ops, order.productId)?.concept;
  const materialUnits = spec.materialPerUnit * order.requestUnits;
  const minutes = spec.minutesPerUnit * order.requestUnits;
  const materialUnitCents = Math.round(baseMaterialIndex(ops.market, spec.material) * 16);
  const materialCents = materialUnits * materialUnitCents;
  const ownerTimeCents = minutes * 40;
  const baseCents = baseQuote(order);
  return { materialUnits, minutes, materialUnitCents, materialCents, ownerTimeCents, quotes: [
    { label: 'Standardpreis', netCents: baseCents },
    { label: '10 % Preisnachlass', netCents: Math.round(baseCents * 0.9) },
    { label: 'Verhandlungspreis', netCents: Math.round(baseCents * 1.05) },
  ].map(row => {
    const valuation = order.exportSwiss ? toEurCents(row.netCents, exportBookRatePct) : row.netCents;
    return { ...row, ...(order.exportSwiss ? { currency: 'CHF' } : {}),
      afterMaterialCents: valuation - materialCents, afterOwnerTimeCents: valuation - materialCents - ownerTimeCents };
  }) };
}
const standardOfferValidityDays = 5;
const counterValidityDays = 3;
const customerResponseDays = 1;
const opAction = (id, label) => ({ id, label });
const financeEffect = (orderId, kind, day, amount, extra = {}) => ({ id: orderId + ':' + kind, kind, amount, orderId, day, ...extra });

export function createOperations({ solo = false } = {}) {
  return {
    ...(solo ? { premises: garage, millRentCents: 0 } : {}),
    nextOrder: 1,
    lastAdvancedDay: 0,
    orders: [],
    moves: [],
    supplierRelations: {},
    people: [
      { id: 'E01', name: solo ? 'Inhaber' : 'Mara',
        skills: solo ? ['bench', 'marketing'] : ['bench'],
        ...(solo ? { permissions: [{ kind: 'marketing' }] } : {}), dailyMinutes: 480, laborRateCents: solo ? 0 : 40, motivation: 70, absentOn: null, training: null, coachedOn: null },
      ...(solo ? [] : [{ id: 'E02', name: 'Ivo', skills: ['bench'], dailyMinutes: 480, laborRateCents: 35, motivation: 65, absentOn: null, training: null, coachedOn: null }]),
    ],
    products: structuredClone(openingProducts),
    devices: { bench: true, mill: false },
    materialLots: [],
    finishedLots: [],
    priorities: [],
    work: [],
    assignments: [],
    notes: [],
    market: { demandIndex: 100, materialIndex: 100 },
  };
}

const hasMaterial = order => order.receiptDay !== null || Boolean(order.stockAllocationId);

// Called by replay with the original reservation, never a serialised action or preview.
export function bindStockAllocation(ops, allocation, day, freeUnitsBefore) {
  if (!isReservedStockAllocation(allocation)) gate('Für die Materialbindung fehlt die geprüfte Vorratszuordnung.');
  const { id, orderId, material, units, netCents } = allocation;
  const order = ops.orders.find(row => row.id === orderId);
  if (!order || order.status !== 'contract' || !Number.isSafeInteger(order.acceptedDay) ||
      order.acceptedDay > day || allocation.day !== day || customerAdvanceOpen(order) ||
      order.procurement !== null || hasMaterial(order) || order.workMinutes !== 0 ||
      ops.materialLots.some(lot => lot.orderId === orderId || lot.stockAllocationId === id)) {
    gate('Die Vorratszuordnung benötigt einen angenommenen Auftrag ohne konkurrierende Materialbindung.');
  }
  if (!id || material !== order.spec.material || units !== order.offer.units * order.spec.materialPerUnit ||
      !Number.isSafeInteger(units) || units <= 0 || !Number.isSafeInteger(netCents) || netCents <= 0 ||
      !Number.isSafeInteger(freeUnitsBefore) || freeUnitsBefore < units || freeUnitsBefore !== ops.freeStockUnits) {
    gate('Werkstoff, Menge, Wert oder Lagerbestand der Vorratszuordnung stimmen nicht.');
  }
  ops.freeStockUnits -= units;
  order.stockAllocationId = id;
  ops.materialLots.push({ id: 'L-' + orderId + '-stock', orderId, stockAllocationId: id,
    units, amount: netCents, material, materialLabel: materials[material], status: 'released' });
}

function usableMinutes(person) {
  return Math.floor(person.dailyMinutes * Math.min(100, 90 + Math.floor((person.motivation - 50) / 5)) / 100);
}

const trainingOn = (person, day) => person.training && day >= person.training.scheduledDay &&
  day <= (person.training.finalDay ?? person.training.scheduledDay);
const aevoOn = (person, day) => person.aevoCourse && day >= person.aevoCourse.firstDay && day <= person.aevoCourse.lastDay;
const illOn = (person, day) => person.sickness?.some(range => day >= range.first && day <= range.last) ?? false;
const occupiedPositions = (ops, day) => ops.people.filter(person => !person.agency ||
  (person.agency.returnedDay === undefined && day <= person.agency.lastDay)).length +
  (ops.apprentice?.status === 'active' ? 1 : 0);
export const availableOn = (person, day) => day >= (person.hiredDay ?? 0) && person.absentOn !== day &&
  (!person.agency || (person.agency.returnedDay === undefined && day <= person.agency.lastDay)) &&
  !person.leaveDays?.includes(day) && !illOn(person, day) && !trainingOn(person, day) && !aevoOn(person, day);

function apprenticeshipSiteReady(ops, day) {
  return ops.premises && ops.premises.area >= 70 && ops.devices.mill &&
    occupiedPositions(ops, day) + (ops.apprentice?.status === 'active' ? 0 : 1) <= ops.premises.staffSlots && !ops.pendingMove;
}

function apprenticeshipActions(ops, day) {
  const owner = ops.people[0];
  if (!ops.premises || ops.premises.area < 70 || ops.pendingMove) return [];
  if (!owner.aevoCourse && (!owner.training || owner.training.completedDay !== null)) {
    return [opAction('employee-aevo-course', 'AEVO-Modelllehrgang buchen · 10 Arbeitstage · 1.500 €')];
  }
  if (owner.aevoCourse?.completedDay != null && !owner.aevoProof) {
    return [opAction('employee-aevo-proof', 'Bestandenes AEVO-Modellprüfungsergebnis erfassen')];
  }
  if (!ops.apprentice && ops.trainingSiteReview?.premises === ops.premises.name && owner.aevoProof &&
      apprenticeshipOffer(day) && apprenticeshipSiteReady(ops, day) && availableOn(owner, day)) {
    return [opAction('employee-start-apprenticeship', 'Modellausbildungsvertrag mit Alex Schneider abschließen')];
  }
  if (ops.apprentice?.status === 'ended' && ops.apprentice.practiceDays && ops.apprentice.schoolDays &&
      apprenticeshipMonth(ops.apprentice, day) > ops.apprentice.termMonths) {
    return [opAction('employee-confirm-apprenticeship-exam', 'Bestandene Modellabschlussprüfung erfassen')];
  }
  if (owner.aevoProof && isWorkday(day) && apprenticeshipSiteReady(ops, day) && availableOn(owner, day) && owner.skills.includes('mill') &&
      ops.trainingSiteReview?.premises !== ops.premises.name) {
    return [opAction('employee-review-training-site', 'Eignung und freien Ausbildungsplatz im Modell dokumentieren')];
  }
  return [];
}
const qualifies = (person, device, day) => availableOn(person, day) &&
  person.skills.includes(device) && person.motivation >= 40;

function minutesUsed(ops, day, match) {
  let total = 0;
  for (const entry of ops.work) if (entry.day === day && match(entry)) total += entry.minutes;
  return total;
}

function logisticsWorker(ops, skill, day, minutes) {
  const suitable = person => freeMinutes(ops, person, day) >= minutes;
  return ops.people.find(person => person.agency && qualifies(person, skill, day) && suitable(person)) ??
    ops.people.find(person => !person.agency && qualifies(person, 'bench', day) && suitable(person));
}

export function freeMinutes(ops, person, day) {
  return Math.max(0, usableMinutes(person) - minutesUsed(ops, day, row => row.employeeId === person.id));
}

export function recordProjectWork(ops, orderId, day, minutes) {
  const owner = ops.people.find(person => person.id === 'E01');
  if (!owner || !isWorkday(day) || !availableOn(owner, day) || freeMinutes(ops, owner, day) < minutes) {
    gate('Für die Projektarbeit fehlen heute verfügbare Minuten des Inhabers.');
  }
  const entry = { id: 'PROJEKT-' + orderId, employeeId: owner.id, orderId, day, minutes, kind: 'project-work' };
  ops.work.push(entry);
  return entry.id;
}

function canOpenReplacement(ops, order) {
  const returned = order.customerReturn;
  return ops.premises && !order.exportSwiss && !order.replacementOf && order.kind === 'kauf' &&
    order.productId === 'plate' && order.workMinutes > 0 && order.status === 'paid' &&
    returned?.status === 'held' && returned.inspection && !returned.reworkAgreement && !returned.replacement;
}

function canSettleWithdrawal(ops, order) {
  const returned = order.customerReturn;
  return Boolean(ops.premises && order.kind === 'kauf' && !order.exportSwiss && !order.replacementOf &&
    order.status === 'paid' && !order.customerPrepayment && order.invoice &&
    returned?.status === 'held' && returned.withdrawal?.restitution === 'pending');
}

function canPlanReturnCoverage(ops, order, day) {
  const returned = order.customerReturn;
  return order.productId === 'plate' && order.workMinutes > 0 && returned?.status === 'held' &&
    returned.reworkAgreement && !returned.rework && !returned.coverage &&
    ops.people.some(person => person.id === staffCandidate.id && person.hiredDay <= day);
}

function returnTandem(ops, order, day) {
  if (!isWorkday(day) || !ops.devices.bench || !order.customerReturn?.coverage || order.customerReturn.rework) return null;
  const mentor = ops.people[0];
  const trainee = ops.people.find(person => person.id === staffCandidate.id && !person.returnPlateRelease);
  if (!trainee || ![mentor, trainee].every(person =>
    qualifies(person, 'bench', day) && freeMinutes(ops, person, day) >= returnTandemMinutes)) return null;
  return { mentor, trainee };
}

function returnWorker(ops, order, day, stage) {
  if (!isWorkday(day)) return null;
  if (stage === 'shipping') return logisticsWorker(ops, 'shipping', day, returnWork[stage]);
  const device = order.spec.device;
  if (!ops.devices[device] || deviceMinutes(ops, device, day) < returnWork[stage]) return null;
  if (order.customerReturn.coverage) {
    const mentor = ops.people[0];
    const requiresMentor = stage === 'quality' && order.customerReturn.rework?.mode === 'tandem';
    return ops.people.find(person => (person === mentor || (!requiresMentor && person.returnPlateRelease)) &&
      qualifies(person, device, day) && freeMinutes(ops, person, day) >= returnWork[stage]) ?? null;
  }
  return workforce(ops, order, day).find(row => row.free >= returnWork[stage])?.person ?? null;
}

export function canReportPlateInspectionOutage(order) {
  return order.status === 'manufactured' && order.productId === 'plate' && order.workMinutes > 0;
}

function manualPlateInspector(ops, day) {
  if (!isWorkday(day)) return null;
  return ops.people.find(person => !person.agency && qualifies(person, 'bench', day) &&
    freeMinutes(ops, person, day) >= manualPlateInspectionMinutes) ?? null;
}

function deviceMinutes(ops, device, day) {
  return device === 'mill' ? Math.max(0, 480 - minutesUsed(ops, day, row => row.device === device)) : Infinity;
}

function workforce(ops, order, day) {
  return ops.people.filter(person => qualifies(person, order.spec.device, day))
    .map(person => ({ person, free: freeMinutes(ops, person, day) })).filter(row => row.free > 0);
}

export function canPlanWorkInstruction(order) {
  return order.status === 'contract' && !order.workMinutes && !order.workInstruction && order.procurement?.inventoryKind !== 'resale-goods';
}

export function reusableWorkInstruction(orders, target) {
  if (!canPlanWorkInstruction(target)) return null;
  return orders.find(source => source.id !== target.id && source.kind === target.kind &&
    source.productId === target.productId && source.spec?.revision === target.spec.revision &&
    source.workInstruction?.releasedDay !== undefined &&
    source.workInstruction.device === target.spec.device &&
    source.workInstruction.qualityTarget === target.spec.qualityTarget)?.workInstruction ?? null;
}

function instructionMissing(order) {
  const instruction = order.workInstruction;
  return instruction && (instruction.releasedDay === undefined || instruction.revision !== order.spec.revision);
}

function manualMinutesLimit(ops, person) {
  return ops.premises && person.id === 'E01' ? 720 : 600;
}

function assignmentError(ops, order, person, day, minutes, dated = false) {
  if (order.procurement?.inventoryKind === 'resale-goods') return 'Für zugekaufte Fertigware gibt es keinen Fertigungsblock.';
  const licenseReason = licenseBlock(ops, order, day);
  if (licenseReason) return licenseReason;
  if (instructionMissing(order)) return 'Die Arbeitsanweisung für diese Produktfassung ist noch nicht freigegeben.';
  if (order.status !== 'contract' || (!order.stockAllocationId && (!order.procurement || order.procurement.arrival > day)) ||
      order.procurement?.quarantineStatus === 'pending' || order.procurement?.quarantineStatus === 'held') {
    return 'Für die Tageszuweisung muss das Material bis zum Arbeitstag verfügbar sein.';
  }
  if (!ops.devices[order.spec.device] || (order.requiresRights && !order.rightsId)) {
    return 'Tageszuweisung erfordert nachgewiesene Geräte- und Herstellungsfreigabe.';
  }
  if (!qualifies(person, order.spec.device, day)) return 'Person ist am Arbeitstag abwesend, in Qualifizierung oder nicht beauftragt.';
  const booked = ops.assignments.filter(block => block.day === day && block.status === 'planned');
  const sum = rows => rows.reduce((total, row) => total + row.minutes, minutes);
  if (sum(booked.filter(block => block.employeeId === person.id)) > (dated ? manualMinutesLimit(ops, person) : usableMinutes(person))) {
    return 'Tageskapazität dieser Person reicht für den weiteren Arbeitsblock nicht aus.';
  }
  if (order.spec.device === 'mill' && sum(booked.filter(block => block.device === 'mill')) > 480) {
    return 'Die gemeinsam genutzte Fräsplatzkapazität reicht für den weiteren Arbeitsblock nicht aus.';
  }
  return null;
}

function licenseRequest(order, day) {
  return { orderId: order.id, item: order.productId, area: 'Deutschland', day, units: order.offer.units,
    competent: true, equipped: true };
}

function licenseBlock(ops, order, day) {
  if (!order.internalLicenseLot) return null;
  const check = manufacturingLotPermission(ops.manufacturingLicense, licenseRequest(order, day));
  return check.licensed ? null : check.reason;
}

function newLicenseLotBlock(ops, day, units) {
  return licenseBlock(ops, { internalLicenseLot: true, id: 'NEXT-LICENSE-LOT',
    productId: licensedProduct.id, offer: { units } }, day);
}

function licensedInspector(ops, day) {
  return isWorkday(day) ? logisticsWorker(ops, 'quality', day, licenseInspectionMinutes) : null;
}

function competingBenchOrder(ops, order) {
  return ops.orders.find(row => row.id !== order.id && row.status === 'contract' &&
    row.spec.device === 'bench' && hasMaterial(row));
}

const coachingMinutes = 30;
const guidedWorkMinutes = 60;

function productionBlock(ops, order, day, peopleFree = workforce(ops, order, day)) {
  const licenseReason = licenseBlock(ops, order, day);
  if (licenseReason) return licenseReason;
  if (instructionMissing(order)) return 'Die Arbeitsanweisung für diese Produktfassung ist noch nicht freigegeben.';
  if (order.requiresRights && !order.rightsId) return 'Herstellungsfreigabe für die Kundenzeichnung fehlt.';
  if (!ops.devices[order.spec.device]) return 'Das erforderliche Arbeitsmittel ist noch nicht freigegeben.';
  if (order.receiptDay === null && order.procurement?.receiptBlockedBy === 'Lagerkapazität') {
    return 'Wareneingang verschoben: Die Lagerkapazität reicht für das Materiallos nicht aus.';
  }
  if (!hasMaterial(order)) return 'Material ist am freigegebenen Lagerplatz noch nicht angekommen.';
  if (order.procurement?.quarantineStatus === 'held') return 'Wareneingangsprüfung offen: Materiallos befindet sich in Quarantäne.';
  if (deviceMinutes(ops, order.spec.device, day) === 0) return 'Die Arbeitstagskapazität des Fräsplatzes ist aufgebraucht.';
  if (!peopleFree.length) return 'Keine anwesende, unterwiesene und verfügbare Person für diesen Arbeitsplatz.';
  return null;
}

function recordMove(ops, order, day, suffix, quantity, amount) {
  const id = 'L-' + order.id + '-' + suffix;
  ops.moves.push({ id, orderId: order.id, day, quantity, amount });
  return id;
}

function payablePayment(ops, order, day) {
  const amount = order.procurement.amount;
  const purchase = order.procurement;
  purchase.paidDay = day;
  if (Object.hasOwn(tradeSuppliers, purchase.supplier)) {
    const current = ops.supplierRelations[purchase.supplier] ?? tradeSuppliers[purchase.supplier].relation;
    ops.supplierRelations[purchase.supplier] = Math.min(100, Math.max(0, current + (day <= purchase.due ? 4 : -8)));
  }
  return financeEffect(order.id, 'supplier-payment', day, amount + tax(amount), { invoiceId: order.procurement.invoiceId });
}

const customerAdvanceOpen = order => order.customerPrepayment && order.customerPrepayment.paidDay === undefined;

function releasePilotSlot(ops, order) {
  const project = productProject(ops, order.productId);
  if (project?.stage === 'pilot' && project.orderId === order.id) {
    project.stage = 'concept';
    delete project.orderId;
  }
}


function advanceEffect(order, day, supplier) {
  const netCents = supplier ? order.procurement.amount : order.offer.netCents;
  const invoiceId = supplier ? order.procurement.prepayment.id : order.customerPrepayment.id;
  const kind = supplier ? 'supplier-prepayment' : 'customer-prepayment';
  return { id: kind + ':' + invoiceId, kind, day, orderId: order.id, invoiceId, netCents, amount: netCents + tax(netCents) };
}

export function resaleSource(order) {
  const purchase = order.procurement;
  return purchase?.inventoryKind === 'resale-goods' ?
    { supplierOrderId: order.id, receiptId: order.id + ':purchase-receipt', supplierInvoiceId: purchase.invoiceId } : null;
}

function finishedGoodsQuote(ops, order, day) {
  const product = ops.products[order.productId];
  if (!order.inquiry || order.exportSwiss || order.kind !== 'kauf' || order.status !== 'contract' ||
      order.procurement || order.stockAllocationId || order.workInstruction || customerAdvanceOpen(order) ||
      product?.revision !== order.spec.revision || productProject(ops, order.productId)?.orderId === order.id ||
      !['plate', 'bracket'].includes(order.productId)) return null;
  const unitCost = order.productId === 'bracket' ? 6900 : 13800;
  const freight = 1500;
  const units = order.offer.units;
  return { units, unitCost, freight, amount: units * unitCost + freight,
    plannedDay: afterWorkdays(day, 3), handling: 30 };
}

const exportBookRatePct = 105;
const exportPaymentRatePct = day => day % 2 === 0 ? 100 : 110;
const toEurCents = (chfCents, ratePct) => Math.round(chfCents * ratePct / 100);

function invoiceCustomer(order, day) {
  const net = order.offer.netCents;
  const terms = order.offer.paymentTermDays;
  const due = dueDay(day, terms);
  let paymentDay = due;
  if (order.inquiry && order.inquiry.customer.paymentMoral < 90) {
    paymentDay += order.inquiry.customer.lateDays;
    while (!isWorkday(paymentDay)) paymentDay++;
  }
  if (order.exportSwiss) {
    if (!order.exportProof) gate('CHF-Rechnung benötigt den dokumentierten Ausgangsvermerk.');
    if (isoDay(order.deliveredDay).slice(0, 7) !== isoDay(day).slice(0, 7)) {
      gate('Die CHF-Rechnung benötigt die noch offene Lieferperiode.');
    }
    const amount = toEurCents(net, exportBookRatePct);
    order.invoice = { id: 'R-' + order.id, day, due, paymentDay, net: amount, tax: 0, gross: amount,
      currency: 'CHF', chfCents: net, bookRatePct: exportBookRatePct };
    order.status = 'invoice';
    return financeEffect(order.id, 'export-invoice', day, amount, {
      invoiceId: order.invoice.id, paymentDay, chfCents: net, proofId: order.exportProof.id,
      performanceDay: order.deliveredDay, units: order.offer.units, ...(terms ? { paymentTermDays: terms } : {}),
    });
  }
  const advanceId = order.customerPrepayment?.id;
  order.invoice = { id: 'R-' + order.id, day, due, paymentDay, net, tax: tax(net), gross: net + tax(net),
    ...(advanceId ? { advanceId, outstandingCents: 0 } : {}) };
  order.status = advanceId ? 'paid' : 'invoice';
  if (advanceId) order.paidDay = order.customerPrepayment.paidDay;
  const source = resaleSource(order);
  return financeEffect(order.id, 'customer-invoice', day, net, { invoiceId: order.invoice.id, paymentDay,
    ...(source ? { resaleSource: source } : {}),
    ...(terms ? { paymentTermDays: terms } : {}), ...(advanceId ? { advanceId } : {}) });
}

function registerOffer(order, day, kind, netCents, validityDays, terms, prepaid = false) {
  const prior = order.offer;
  const revision = order.offers.length + 1;
  const offer = { id: 'AN-' + order.id + (revision > 1 ? '-' + revision : ''), day,
    units: order.requestUnits, netCents, revision: order.spec.revision, validityEnd: day + validityDays,
    kind, replaces: prior?.id ?? null,
    ...(order.exportSwiss ? { currency: 'CHF' } : {}),
    ...(terms ? { paymentTermDays: terms } : {}),
    ...(prepaid ? { paymentMode: 'prepaid', cancellationAfterDays: 14 } : {}),
    ...(order.kind === 'werk' ? { serviceScope: 'Vorhandene beigestellte Kundenvorrichtungen instand setzen und zurücksenden. Aluminium dient als Reparaturmaterial.' } : {}) };
  order.offers.push(offer);
  order.offer = offer;
  return offer;
}

function rushDeliveryDay(ops, order, day) {
  const product = ops.products[order.productId];
  if (!order.inquiry || order.exportSwiss || order.kind !== 'kauf' || product?.device !== 'bench' ||
      order.requestUnits * product.materialPerUnit > localLimit) return null;
  const owner = ops.people[0];
  const responseDay = day + order.inquiry.responseDays;
  const fabricationDay = nextWorkday(responseDay);
  if (!availableOn(owner, fabricationDay) || order.requestUnits * product.minutesPerUnit > usableMinutes(owner)) return null;
  return afterWorkdays(responseDay, 3);
}

function acceptOffer(ops, order, day) {
  if (day > order.offer.validityEnd) gate('Angebot kann nach Ablauf der Frist nicht mehr angenommen werden.');
  order.contractId = 'AV-' + order.id;
  order.acceptedDay = day;
  if (order.offer.paymentMode === 'prepaid') {
    order.customerPrepayment = { id: 'VK-' + order.id, deadline: day + order.offer.cancellationAfterDays,
      // In this scenario low-morale customers may withhold the advance entirely.
      expectedDay: order.inquiry.customer.paymentMoral < 70 ? null : afterWorkdays(day, 2) };
  }
  order.status = 'contract';
  ops.priorities.push(order.id);
}

function gate(reason) {
  throw new RangeError(reason);
}

function baseMaterialIndex(market, material) {
  return market.materialIndex * (material === 'steel' ? (market.steelCostFactor ?? 100) / 100 : 1);
}

function priceMaterial(supplier, market, material, units, relation) {
  const volumeDiscount = supplier.materials && units >= 36 ? 5 : 0;
  const relationshipDiscount = supplier.materials && relation >= 72 ? 3 : 0;
  const unitCost = Math.round(1600 * baseMaterialIndex(market, material) *
    (supplier.factor - volumeDiscount - relationshipDiscount) / 10000);
  return { unitCost, volumeDiscount, relationshipDiscount };
}

export const stockMaterialChoices = Object.freeze(Object.entries(materials).map(([id, label]) => Object.freeze({ id, label })));

// Separate non-binding stock scenario. Confirmed orders retain their existing unit prices.
function supplierArrival(plannedDay, reliability, day, sequence) {
  const delayRoll = ((day + 3) * 31 + sequence * 17) % 100;
  return reliability !== null && delayRoll >= reliability ? afterWorkdays(plannedDay, 2) : plannedDay;
}

export function stockDeliveryDay(quote, day, sequence) {
  return supplierArrival(quote.arrivalDay, quote.reliability, day, sequence);
}

export function previewStockQuotes(state, material, units) {
  if (!Object.hasOwn(materials, material) || !Number.isSafeInteger(units) || units < 1 || units > 10000 ||
      !Number.isSafeInteger(state.day) || state.day < 0) {
    throw new RangeError('Wähle einen Werkstoff und eine Menge von 1 bis 10.000.');
  }
  const localStockUsed = (state.stockPurchasing?.purchases ?? []).reduce((count, row) => count +
    (row.supplierId === 'local' && row.day === state.day && row.material === material ? row.units : 0), 0);
  const localUsed = state.operations.orders.reduce((count, row) => count +
    (row.procurement?.supplier === 'local' && row.procurement.day === state.day &&
      row.spec.material === material ? row.procurement.units : 0), localStockUsed);
  return Object.entries({ local: suppliers.local, online: suppliers.online, ...tradeSuppliers })
    .filter(([, supplier]) => !supplier.materials || supplier.materials.includes(material))
    .map(([id, supplier], index) => {
      const relation = state.operations.suppliers.find(row => row.id === id)?.relation;
      const { unitCost, volumeDiscount, relationshipDiscount } = priceMaterial(supplier, state.market, material, units, relation);
      const offset = (state.day + 3 * index + Object.keys(materials).indexOf(material)) % 9 - 4;
      const unitCents = Math.round(unitCost * (100 + offset) / 100);
      const minUnits = supplier.minimum ?? 1;
      return { id, supplierLabel: supplier.label, minUnits, unitCents,
        material, units, unit: material === 'parts' ? 'Stück' : 'kg',
        arrivalDay: state.day + supplier.days, reliability: supplier.reliability ?? null,
        minUnitCents: Math.round(unitCost * .96), maxUnitCents: Math.round(unitCost * 1.04),
        volumeDiscount, relationshipDiscount, freightCents: supplier.freight,
        totalCents: unitCents * units + supplier.freight,
        unavailable: units < minUnits ? 'Mindestmenge nicht erreicht' :
          id === 'local' && localUsed + units > localLimit ? 'lokaler Tagesbestand reicht nicht' : null,
      };
    });
}

function procurementQuote(ops, order, day, id) {
  const supplier = Object.hasOwn(suppliers, id) ? suppliers[id] : tradeSuppliers[id];
  const units = order.offer.units * order.spec.materialPerUnit;
  const material = order.spec.material;
  const relation = ops.supplierRelations[id] ?? supplier.relation;
  const { unitCost, volumeDiscount, relationshipDiscount } = priceMaterial(supplier, ops.market, material, units, relation);
  const localUsed = id === 'local' && (order.inquiry || order.internalLicenseLot) ? ops.orders.reduce((count, row) =>
    count + (row.procurement?.supplier === 'local' && row.procurement.day === day && row.spec.material === material ? row.procurement.units : 0), 0) : 0;
  const unavailable = supplier.materials && !supplier.materials.includes(material) ? 'führt diesen Werkstoff nicht'
    : units < (supplier.minimum ?? 1) ? 'Mindestmenge nicht erreicht'
    : id === 'local' && (order.inquiry || order.internalLicenseLot) && localUsed + units > localLimit ? 'lokaler Tagesbestand reicht nicht' : null;
  const reliability = supplier.reliability ?? null;
  const basis = supplier.materials ? 'calendar' : 'work';
  const supplyDelay = ['online', 'west', 'direkt'].includes(id) ? (ops.market.supplyDays ?? 0) : 0;
  let plannedDay = basis === 'calendar' ? day + supplier.days + supplyDelay : afterWorkdays(day, supplier.days + supplyDelay);
  while (!isWorkday(plannedDay)) plannedDay++;
  const arrival = supplierArrival(plannedDay, reliability, day, Number(order.id.slice(1)));
  const standardHandling = id === 'local' ? Math.min(240, 60 * Math.max(1, Math.ceil(units / 10))) : id !== 'regular' ? 30 : 0;
  const handling = Math.ceil(standardHandling / (1 + equipmentBonus(ops, 'procurement') + equipmentBonus(ops, 'admin')));
  return { id, label: supplier.label, material, materialLabel: materials[material], units, unitCost, freight: supplier.freight,
    amount: units * unitCost + supplier.freight, minimum: supplier.minimum ?? 1, relation: relation ?? null,
    volumeDiscount, relationshipDiscount, reliability, plannedDay, arrival, handling,
    unavailable: unavailable ?? licenseBlock(ops, order, Math.max(arrival, nextWorkday(day))) };
}

function procurementOptions(ops, order, day) {
  const ids = order.inquiry ? [...Object.keys(suppliers), ...Object.keys(tradeSuppliers)] : Object.keys(suppliers);
  return ids.map(id => procurementQuote(ops, order, day, id));
}

export function operationActions(ops, day) {
  const actions = [
    opAction('order-request-kauf', 'Kaufanfrage für Montageplatten erfassen'),
    opAction('order-request-werk', 'Werk-Anfrage für Instandsetzung erfassen'),
  ];
  actions.push(...apprenticeshipActions(ops, day));
  if (ops.premises && ops.manufacturingLicense && !ops.orders.some(order =>
      order.internalLicenseLot && order.status === 'contract')) {
    const remaining = remainingManufacturingLicenseUnits(ops.manufacturingLicense);
    for (let units = 1; units <= remaining; units++) {
      if (!newLicenseLotBlock(ops, day, units)) {
        actions.push(opAction('manufacturer-license-lot:' + units, units + ' Stück'));
      }
    }
    if (!newLicenseLotBlock(ops, day, licenseLotUnits)) {
      actions.push(opAction('manufacturer-license-lot', 'Fünf Lizenzteile V7-KL-21 einplanen'));
    }
  }
  if (ops.premises) {
    if (ops.premises === garage && !ops.pendingMove) actions.push(opAction('machine-move-sendling', 'Werkstatt Sendling ab nächstem Monat mieten · 1.137 € pro Monat'));
    if (ops.premises.area >= 70 && !ops.devices.mill) {
      actions.push(opAction('machine-rent-mill', 'Kompakte CNC-Fräse mieten · 420 € pro Monat'),
        opAction('machine-buy-mill', 'CNC-Fräse kaufen · ' + (compactMill.grossCents / 100).toLocaleString('de-DE') + ' € brutto'));
    }
    if (occupiedPositions(ops, day) < ops.premises.staffSlots) {
      for (const offer of agencyOffers(ops.people, day)) {
        actions.push(opAction('employee-agency-book-' + offer.id, offer.name + ' · ' + offer.profile +
          ' · ' + offer.baseCents / 100 + ' € Grundpreis/Monat · ' + offer.hourlyCents / 100 +
          ' €/h · Logistikeinsatz mit dokumentierter Einweisung buchen'));
      }
    }
    for (const person of ops.people.filter(row => row.agency && row.agency.returnedDay === undefined && day <= row.agency.lastDay)) {
      actions.push(opAction('employee-agency-return-' + person.id, person.name + ' · an Agentur zurückgeben'));
    }
    const employee = ops.people.find(person => person.id === staffCandidate.id);
    if (!employee && occupiedPositions(ops, day) < ops.premises.staffSlots) {
      const cost = Math.round(staffCandidate.monthlyCostCents * (ops.market.newHireCostFactor ?? 100) / 100);
      actions.push(opAction('employee-hire-jonas', 'Jonas Weber einstellen · ' + (cost / 100).toLocaleString('de-DE') + ' € monatliche Personalkosten'));
    }
    if (employee && day >= employee.hiredDay) {
      const target = nextWorkday(day);
      if (employee.coachedOn === null && availableOn(employee, day)) actions.push(opAction('employee-review-jonas', 'Mit Jonas ein Übergabeziel vereinbaren'));
      if (leaveAvailable(employee, target)) actions.push(opAction('employee-leave-jonas', 'Jonas am nächsten Arbeitstag freistellen'));
    }
    if (!ops.people[0].training && ops.people[0].aevoCourse?.completedDay !== null) {
      actions.push(opAction('employee-train-E01', 'CNC-Grundkurs buchen · ' + (ops.market.trainingDays ?? 8) + ' Arbeitstage · 1.380 €'));
    }
    if (ops.devices.mill && ops.people[0].training?.completedDay != null && !ops.people[0].skills.includes('mill')) {
      actions.push(opAction('employee-certify-E01', 'Praktische Arbeitsprobe und Einweisung des Inhabers dokumentieren'));
    }
  } else if (!ops.devices.mill) actions.push(opAction('machine-restore-mill', 'Fräsplatz nach dokumentierter Prüfung freigeben'));
  if (!ops.premises && ops.people[1] && !ops.people[1].training && ops.devices.mill) actions.push(opAction('employee-train-E02', 'Ivo zur Fräsplatz-Unterweisung einplanen'));
  if (!ops.premises && ops.people[1]?.training?.completedDay != null && !ops.people[1].skills.includes('mill')) {
    actions.push(opAction('employee-certify-E02', 'Ivos Arbeitsprobe und Unterweisung belegen'));
  }
  if (!ops.premises && ops.people[0].absentOn === null) actions.push(opAction('employee-absence-E01', 'Maras angekündigten Ausfall für den nächsten Arbeitstag erfassen'));
  if (!ops.premises && ops.people[1]?.coachedOn === null) actions.push(opAction('employee-coach-E02', 'Mit Ivo Übergabeziel vereinbaren und Rückmeldung erfassen'));
  if (ops.products.plate.revision === 1) {
    if (!ops.plateProject) {
      actions.push(opAction('product-revise-plate', 'Montageplatte nach Arbeitsprobe überarbeiten'));
      if (ops.premises) actions.push(opAction('product-plan-plate', 'Entwicklungsziel für die Montageplatte festlegen'));
    } else if (ops.plateProject.stage === 'goal') {
      actions.push(opAction('product-concept-plate', 'Entwurf zur Pilotfertigung freigeben'));
    } else if (ops.plateProject.stage === 'verified') {
      actions.push(opAction('product-release-plate', 'Geprüfte Montageplattenrevision im Katalog freigeben'));
    }
  }
  if (ops.bracketProject?.stage === 'goal') {
    actions.push(opAction('product-concept-bracket', 'Winkelkonzept zur Pilotfertigung freigeben'));
  } else if (ops.bracketProject?.stage === 'verified') {
    actions.push(opAction('product-release-bracket', 'Geprüften Stahl-Montagewinkel im Katalog freigeben'));
  }
  const returnSpaceAvailable = !ops.premises || occupiedStorage(ops) < equipmentStorageCapacity(ops);
  for (const order of ops.orders) {
    const prefix = 'order-' + order.id + '-';
    if (order.procurement?.invoiceId && order.procurement.paidDay === null) {
      actions.push(opAction(prefix + 'pay-supplier', order.id + ' · offene Lieferantenrechnung vollständig bezahlen'));
    }
    if (order.status === 'request') {
      if (ops.products[order.productId]) {
        actions.push(opAction(prefix + 'offer', order.id + ' · Angebot erstellen'));
        if (order.inquiry) actions.push(opAction(prefix + 'offer-value', order.id + ' · Angebot mit 10 % Preisnachlass abgeben'));
        actions.push(opAction(prefix + 'offer-negotiation', order.id + ' · Angebot mit Verhandlungsspielraum erstellen'));
        const rushDay = rushDeliveryDay(ops, order, day);
        if (rushDay !== null) actions.push(opAction(prefix + 'offer-rush',
          order.id + ' · Eilangebot zur Zustellung bis ' + isoDay(rushDay) + ' abgeben'));
      }
      if (order.inquiry && !order.exportSwiss && productProject(ops, order.productId)?.stage === 'concept') {
        actions.push(opAction(prefix + 'offer-pilot', order.id + ' · Angebot für geprüftes Pilotlos abgeben'));
      }
    }
    if (!order.inquiry && order.status === 'offered' && day <= order.offer.validityEnd) {
      actions.push(opAction(prefix + 'accept', order.id + ' · Kundenannahme bestätigen'));
    }
    if (order.status === 'counteroffered' && day <= order.offer.validityEnd) {
      actions.push(opAction(prefix + 'accept-counter', order.id + ' · Kundengegenangebot exakt annehmen'));
    }
    const development = ops.jonasDevelopment;
    const jonas = ops.people.find(person => person.id === staffCandidate.id && person.hiredDay <= day);
    if (jonas && order.status === 'contract' && order.spec.device === 'bench' && hasMaterial(order) &&
        !development && competingBenchOrder(ops, order)) {
      actions.push(opAction(prefix + 'plan-jonas-development', 'Förderplan und konkurrierenden Auftrag festhalten'));
    }
    if (development?.orderId === order.id && development.stage === 'planned' && order.status === 'contract') {
      actions.push(opAction(prefix + 'moderate-jonas-development', 'Rollen vereinbaren und Arbeitsprobe einplanen'));
    }
    if (development?.orderId === order.id && development.stage === 'applied' && order.inspection) {
      actions.push(opAction(prefix + 'report-jonas-development', 'Arbeitsprobe mit Prüfprotokoll auswerten'));
    }
    if (order.status === 'contract') {
      if (customerAdvanceOpen(order)) {
        if (day > order.customerPrepayment.deadline) actions.push(opAction(prefix + 'cancel-customer-advance',
          order.id + ' · Vertrag wegen ausbleibender Vorkasse stornieren'));
        continue;
      }
      const advance = order.procurement?.prepayment;
      if (advance && advance.paidDay === undefined) {
        if (day <= advance.deadline) actions.push(opAction(prefix + 'pay-supplier-advance', order.id + ' · Vorauszahlung leisten'));
        else actions.push(opAction(prefix + 'cancel-supplier-advance', order.id + ' · Bestellung wegen ausbleibender Vorkasse stornieren'));
      }
      if (ops.premises && order.procurement?.inventoryKind !== 'resale-goods' && !order.workMinutes && (!order.toolRental || order.toolRental.lastDay <= day) &&
          Object.hasOwn(toolRentalCatalog, order.spec.device)) {
        const tool = toolRentalCatalog[order.spec.device];
        actions.push(opAction(prefix + 'rent-tool-one', tool.name + ' · 1 Arbeitstag mieten'));
        actions.push(opAction(prefix + 'rent-tool-three', tool.name + ' · 3 Arbeitstage mieten'));
      }
      if (order.requiresRights && !order.rightsId) actions.push(opAction(prefix + 'rights', order.id + ' · Kundennutzungserlaubnis belegen'));
      if (!order.procurement && !order.stockAllocationId) {
        if (!order.internalLicenseLot || !procurementQuote(ops, order, day, 'regular').unavailable) {
          actions.push(opAction(prefix + 'buy', order.id + ' · Material beim Lieferanten bestellen'));
        }
        if (finishedGoodsQuote(ops, order, day)) {
          actions.push(opAction(prefix + 'buy-finished', order.id + ' · Passende Fertigware zukaufen'));
        }
        if (!procurementQuote(ops, order, day, 'local').unavailable) {
          actions.push(opAction(prefix + 'buy-local', order.id + ' · Baumarktbesorgung mit Arbeitsblock'));
        }
        if (!order.internalLicenseLot || !procurementQuote(ops, order, day, 'online').unavailable) {
          actions.push(opAction(prefix + 'buy-online', order.id + ' · Onlinebestellung mit Warenannahmeblock'));
        }
        if (order.inquiry) {
          const options = procurementOptions(ops, order, day);
          for (const quote of options.filter(quote => Object.hasOwn(tradeSuppliers, quote.id) && !quote.unavailable)) {
            actions.push(opAction(prefix + 'buy-' + quote.id, order.id + ' · Bei ' + quote.label + ' bestellen'));
          }
        }
      }
      const assignedDay = nextWorkday(day);
      for (const person of ops.people) {
        for (const minutes of durations) {
          if (!assignmentError(ops, order, person, assignedDay, minutes)) {
            actions.push(opAction(prefix + 'assign-' + person.id + '-' + minutes, order.id + ' · ' + person.name +
              ' am nächsten Arbeitstag ' + minutes + ' min zuweisen'));
          }
        }
      }
      if (order.procurement && order.procurement.inventoryKind !== 'resale-goods' && !order.workMinutes && ['none', 'released'].includes(order.procurement.quarantineStatus) && !order.procurement.releaseId) {
        actions.push(opAction(prefix + 'hold-material', order.id + ' · Wareneingang bis zur Prüfentscheidung sperren'));
      }
      if (order.procurement?.quarantineStatus === 'held') {
        const defect = order.procurement.defect;
        if (!defect) actions.push(opAction(prefix + 'report-defect', order.id + ' · Materialmangel dem Lieferanten melden'));
        if (defect?.status === 'reported') {
          actions.push(opAction(prefix + 'confirm-replacement', order.id + ' · Lieferantenzusage für kostenfreien Austausch dokumentieren'));
        }
        if (defect?.status === 'confirmed' && day >= defect.expectedDay && isWorkday(day) &&
            logisticsWorker(ops, 'receiving', day, 35)) {
          actions.push(opAction(prefix + 'receive-replacement', order.id + ' · Sperrlos gegen Ersatz tauschen und Eingang erfassen (35 min)'));
        }
        if (!defect || defect.status === 'received') {
          actions.push(opAction(prefix + 'release-material', order.id + ' · Wareneingangsprüfung dokumentieren und Material freigeben'));
        }
      }
      if (order.workInstruction && order.workInstruction.releasedDay === undefined) {
        actions.push(opAction(prefix + 'release-instruction', order.id + ' · Arbeitsanweisung prüfen und freigeben'));
      }
      if (order.workInstruction?.releasedDay !== undefined && !order.planReview && ops.priorities[0] !== order.id) {
        actions.push(opAction(prefix + 'review-plan', order.id + ' · Soll/Ist prüfen und Auftrag in der Fertigung vorziehen'));
      }
      if (ops.priorities[0] !== order.id) actions.push(opAction(prefix + 'prioritize', order.id + ' · in der Fertigung vorziehen'));
    }
    if (order.status === 'manufactured' && order.internalLicenseLot) {
      if (licensedInspector(ops, day)) actions.push(opAction(prefix + 'inspect',
        order.id + ' · Maßprüfung des Lizenzloses (25 min)'));
    } else if (['manufactured', 'finished-goods-received'].includes(order.status)) {
      if (!ops.plateInspectionOutage || !canReportPlateInspectionOutage(order)) {
        actions.push(opAction(prefix + 'inspect', order.id + ' · Qualitätsprotokoll erfassen'));
      } else if (manualPlateInspector(ops, day)) {
        actions.push(opAction(prefix + 'inspect-manual', order.id + ' · Endprüfung an der Handmessstrecke (30 min)'));
      }
    }
    if (order.status === 'inspected' && !order.internalLicenseLot) actions.push(opAction(prefix + 'ship', order.id +
      (order.inquiry || order.replacementOf ? ' · Versandblock für nächsten Arbeitstag einplanen' : ' · geprüfte Ware versenden')));
    if (!order.exportSwiss && !order.replacementOf && order.kind === 'kauf' && order.deliveryId && !order.returnAgreement) {
      actions.push(opAction(prefix + 'agree-return', order.id + ' · Kundenvereinbarung zur Prüfrücknahme dokumentieren'));
    }
    if (order.returnAgreement && !order.customerReturn && returnSpaceAvailable) {
      actions.push(opAction(prefix + 'receive-return', order.id + ' · vereinbarte Rücknahme zur Prüfung erfassen'));
    }
    if (order.customerReturn?.status === 'held' && !order.customerReturn.inspection) {
      actions.push(opAction(prefix + 'inspect-return', order.id + ' · Prüfung der Kundenware dokumentieren'));
    }
    const returned = order.customerReturn;
    if (canOpenReplacement(ops, order) && !order.customerPrepayment && !returned.remedyDeadline) {
      actions.push(opAction(prefix + 'set-remedy-deadline', 'Nachfrist des Kunden im Modellfall dokumentieren'));
    }
    if (returned?.remedyDeadline && !returned.withdrawal && returned.status === 'held' &&
        !returned.reworkAgreement && !returned.replacement && day > returned.remedyDeadline.throughDay) {
      actions.push(returned.remedyExpiry
        ? opAction(prefix + 'record-buyer-withdrawal', 'Zugang der Rücktrittserklärung des Käufers erfassen')
        : opAction(prefix + 'record-remedy-expiry', 'Erfolglosen Ablauf der Modellnachfrist dokumentieren'));
    }
    if (canSettleWithdrawal(ops, order)) {
      if (!returned.restitutionReceipt &&
          occupiedStorage(ops) + order.offer.units - returned.units <= equipmentStorageCapacity(ops)) {
        actions.push(opAction(prefix + 'receive-withdrawal-remainder', 'Vollständigen Warenrücklauf in Quarantäne erfassen'));
      } else if (returned.restitutionReceipt) {
        actions.push(opAction(prefix + 'settle-withdrawal', 'Rückgewähr mit der vollständigen Kaufpreiserstattung abschließen'));
      }
    }
    if (ops.premises && !order.exportSwiss && order.status === 'invoice' && order.invoice &&
        day > order.invoice.due && !order.customerDunning) {
      actions.push(opAction(prefix + 'record-customer-dunning', 'Zugang der Kundenmahnung im Modellfall erfassen'));
    }
    if (returned?.status === 'held' && returned.inspection && !returned.replacement && !returned.withdrawal) {
      if (!returned.reworkAgreement) {
        actions.push(opAction(prefix + 'return-to-customer', order.id + ' · Rückgabe nach Prüfung an den Kunden erfassen'));
        actions.push(opAction(prefix + 'agree-rework', order.id + ' · Vereinbarte Nacharbeit der Kundenware dokumentieren'));
        if (canOpenReplacement(ops, order)) {
          actions.push(opAction(prefix + 'request-replacement', order.id + ' · Ersatzverlangen des Käufers dokumentieren'));
        }
      } else if (!returned.rework) {
        if (canPlanReturnCoverage(ops, order, day)) {
          actions.push(opAction(prefix + 'plan-return-coverage', 'Bindungs- und Vertretungsfall für die Nacharbeit öffnen'));
        }
        if (returnWorker(ops, order, day, 'rework')) {
          actions.push(opAction(prefix + 'rework-return', order.id + ' · Kundenware nacharbeiten (35 min)'));
        }
        if (returnTandem(ops, order, day)) {
          actions.push(opAction(prefix + 'rework-return-tandem', order.id +
            ' · Nacharbeit mit Wissensübergabe im Tandem (je 50 min)'));
        }
      } else if (returned.rework && !returned.release && returnWorker(ops, order, day, 'quality')) {
        actions.push(opAction(prefix + 'release-rework', order.id + ' · Nacharbeit prüfen und für den Wiederversand freigeben (15 min)'));
      } else if (returned.release && returnWorker(ops, order, day, 'shipping')) {
        actions.push(opAction(prefix + 'resend-return', order.id + ' · Kundenware erneut versenden (30 min)'));
      }
    }
    if (order.status === 'delivered' && order.kind === 'werk') {
      actions.push(opAction(prefix + 'customer-acceptance', order.id + ' · Bestellerabnahme aus Kundenkanal erfassen'));
    }
    if (order.exportSwiss && order.status === 'delivered' && !order.exportProof) {
      actions.push(opAction(prefix + 'document-export', order.id + ' · Ausgangsvermerk dokumentieren'));
    } else if ((order.status === 'delivered' && order.kind === 'kauf') || order.status === 'accepted-work') {
      if (!order.exportSwiss || isoDay(order.deliveredDay).slice(0, 7) === isoDay(day).slice(0, 7)) {
        actions.push(opAction(prefix + 'invoice', order.id + (order.exportSwiss ? ' · CHF-Rechnung stellen' : ' · Kundenrechnung stellen')));
      }
    }
  }
  return actions;
}

function leaveAvailable(employee, day) {
  const year = isoDay(day).slice(0, 4);
  return !employee.leaveDays.includes(day) && !illOn(employee, day) &&
    employee.leaveTaken.filter(date => isoDay(date).startsWith(year)).length < 20;
}

export function applyOperation(ops, actionId, day, inquiry = null) {
  if (actionId === 'manufacturer-license-lot' || actionId.startsWith('manufacturer-license-lot:')) {
    if (!ops.premises) gate('Das Fertigungslos benötigt ein laufendes Betriebsprofil.');
    const fixedLot = actionId === 'manufacturer-license-lot';
    const rawUnits = actionId.slice('manufacturer-license-lot:'.length);
    const units = fixedLot ? licenseLotUnits : Number(rawUnits);
    if (!fixedLot && (!/^[1-9][0-9]*$/.test(rawUnits) || !Number.isSafeInteger(units))) {
      gate('Die Losgröße muss eine positive ganze Stückzahl sein.');
    }
    const reason = ops.manufacturingLicense || !fixedLot ? newLicenseLotBlock(ops, day, units) : null;
    if (reason) gate(reason);
    if (ops.orders.some(order => order.internalLicenseLot && order.status === 'contract')) {
      gate('Ein noch nicht gefertigtes Lizenzlos ist bereits in Planung.');
    }
    const id = 'O' + String(ops.nextOrder++).padStart(3, '0');
    ops.products[licensedProduct.id] = { ...licensedProduct };
    ops.orders.push({
      id, kind: 'kauf', status: 'contract', requestedDay: day, customer: 'Eigenfertigung unter Lizenz',
      internalLicenseLot: true, requestUnits: units, productId: licensedProduct.id,
      requiresRights: false, rightsId: null, receiptDay: null, spec: { ...licensedProduct },
      offer: { units, revision: licensedProduct.revision }, offers: [],
      procurement: null, workMinutes: 0, laborCents: 0, materialCents: 0, invoice: null, blockers: [], planDelay: 0,
    });
    ops.priorities.push(id);
    return [];
  }

  if (ops.premises) {
    const hire = /^employee-agency-book-(flex|balanced|volume)$/.exec(actionId);
    if (hire) {
      if (occupiedPositions(ops, day) >= ops.premises.staffSlots) gate('Für die Zeitarbeitskraft fehlt ein freier Arbeitsplatz.');
      const worker = assignAgencyPerson(ops.people, hire[1], day);
      ops.people.push(worker);
      ops.notes.push({ id: 'EINWEISUNG-' + worker.id, day, detail: worker.name + ' · Logistikeinsatz und örtliche Einweisung dokumentiert.' });
      return [];
    }
    const returnWorker = /^employee-agency-return-(TZ-[a-z]+-\d+)$/.exec(actionId);
    if (returnWorker) {
      const worker = ops.people.find(person => person.id === returnWorker[1] && person.agency &&
        person.agency.returnedDay === undefined && day <= person.agency.lastDay);
      if (!worker) gate('Dieser Agentureinsatz ist nicht mehr aktiv.');
      worker.agency.returnedDay = day;
      worker.agency.lastDay = day;
      ops.notes.push({ id: 'RUECKGABE-' + worker.id, day, detail: worker.name + ' · Agentureinsatz beendet.' });
      return [];
    }
    const owner = ops.people[0];
    const employee = ops.people.find(person => person.id === staffCandidate.id);
    if (actionId === 'employee-hire-jonas') {
      if (employee || occupiedPositions(ops, day) >= ops.premises.staffSlots) gate('Für die Einstellung fehlt ein freier Arbeitsplatz.');
      ops.people.push({ ...structuredClone(staffCandidate), hiredDay: afterWorkdays(day, ops.market.hiringDays ?? 1),
        monthlyCostCents: Math.round(staffCandidate.monthlyCostCents * (ops.market.newHireCostFactor ?? 100) / 100),
        leaveDays: [], leaveTaken: [], sickness: [] });
      return [];
    }
    if (actionId === 'employee-review-jonas' || actionId === 'employee-leave-jonas') {
      if (!employee || day < employee.hiredDay) gate('Der Mitarbeiter hat die Arbeit noch nicht aufgenommen.');
      if (actionId === 'employee-review-jonas') {
        if (employee.coachedOn !== null || !availableOn(employee, day)) gate('Für das Gespräch braucht es einen verfügbaren Mitarbeiter.');
        employee.coachedOn = day;
        employee.motivation = Math.min(100, employee.motivation + 8);
        ops.notes.push({ id: 'PE-JONAS-FEEDBACK', day, detail: 'Jonas und der Inhaber vereinbaren ein konkretes Übergabeziel.' });
      } else {
        const target = nextWorkday(day);
        if (!leaveAvailable(employee, target)) gate('Für diesen Arbeitstag ist keine weitere Freistellung verfügbar.');
        employee.leaveDays.push(target);
        ops.notes.push({ id: 'PE-JONAS-FREI-' + target, day,
          detail: 'Freistellung für den nächsten Arbeitstag vorgemerkt. Belastung erst am tatsächlichen Arbeitstag.' });
      }
      return [];
    }
    if (actionId.startsWith('machine-rent-site-')) {
      const site = FACILITIES.find(row => actionId === 'machine-rent-' + row.id && row.tenureOptions.includes('rent'));
      const currentId = ops.premises.id ?? (ops.premises === garage ? 'site-1' : 'site-2');
      if (!site || site.id === currentId || ops.pendingMove) {
        gate('Für den Mietwechsel fehlt ein anderes freies Mietobjekt.');
      }
      const target = rentalPremises(site);
      if (!canMoveTo(ops, target, day)) gate('Zielstandort reicht für Inventar, CNC oder Personal nicht aus.');
      ops.pendingMove = target;
      return [];
    }
    if (actionId === 'machine-move-sendling') {
      if (ops.premises !== garage || ops.pendingMove) gate('Der Standortwechsel wurde bereits vereinbart.');
      ops.pendingMove = true;
      return [];
    }
    if (actionId === 'machine-buy-mill') {
      if (ops.premises.area < 70 || ops.devices.mill) gate('Für den CNC-Kauf fehlt ein freier geeigneter Maschinenplatz.');
      ops.devices.mill = true;
      ops.millPurchase = { ...compactMill, day };
      return [{ id: compactMill.invoiceId, day, kind: 'machine-purchase', amount: compactMill.netCents, assetId: compactMill.id }];
    }
    if (actionId === 'machine-rent-mill') {
      if (ops.premises.area < 70 || ops.devices.mill) gate('Für die CNC-Miete fehlt ein freier geeigneter Maschinenplatz.');
      ops.devices.mill = true;
      ops.millRentCents = millRentCents;
      ops.millRentStart = day;
      return [];
    }
    if (actionId === 'employee-train-E01') {
      if (owner.training || (owner.aevoCourse && owner.aevoCourse.completedDay === null)) {
        gate('Der Kurs ist bereits gebucht oder überschneidet sich mit dem AEVO-Lehrgang.');
      }
      const scheduledDay = nextWorkday(day);
      owner.training = { id: 'PE-E01-cnc', scheduledDay, finalDay: afterWorkdays(scheduledDay, (ops.market.trainingDays ?? 8) - 1), minutes: 480,
        completedDay: null, proofId: null };
      return [{ id: 'KURS-CNC-E01', day, kind: 'operating-cost', category: 'training', amount: trainingCents }];
    }
    if (['employee-aevo-course', 'employee-aevo-proof', 'employee-review-training-site',
      'employee-start-apprenticeship', 'employee-confirm-apprenticeship-exam'].includes(actionId)) {
      if (!apprenticeshipActions(ops, day).some(row => row.id === actionId)) {
        gate('Für diesen Ausbildungsschritt fehlen Standort, Kursabschluss oder Betreuungskapazität.');
      }
      if (actionId === 'employee-aevo-course') {
        const firstDay = nextWorkday(day);
        owner.aevoCourse = { firstDay, lastDay: afterWorkdays(firstDay, 9), completedDay: null };
        return [{ id: 'KURS-AEVO-E01', day, kind: 'operating-cost', category: 'training', amount: 150_000 }];
      }
      if (actionId === 'employee-start-apprenticeship') {
        ops.apprentice = { ...apprenticeshipOffer(day), trainerId: owner.id, trainerProofId: owner.aevoProof.id,
          siteProofId: ops.trainingSiteReview.id, status: 'active', schoolDays: 0, practiceDays: 0, blockedDays: 0 };
        return [];
      }
      if (actionId === 'employee-confirm-apprenticeship-exam') {
        ops.apprentice.status = 'completed';
        ops.apprentice.examProof = { id: 'AZ-ABSCHLUSS-V13-01', day };
        return [];
      }
      if (actionId === 'employee-aevo-proof') owner.aevoProof = { id: 'AEVO-E01-PRUEFUNG', day };
      else {
        ops.trainingSiteReview = { id: 'AUSB-ORT-' + day, premises: ops.premises.name,
          trainerId: owner.id, trainerProofId: owner.aevoProof.id, day, modelOnly: true };
        if (ops.apprentice?.status === 'active') ops.apprentice.siteProofId = ops.trainingSiteReview.id;
      }
      return [];
    }
    if (actionId === 'employee-certify-E01') {
      if (!ops.devices.mill || owner.training?.completedDay == null || owner.skills.includes('mill')) {
        gate('Kursabschluss und ein eingerichteter Maschinenplatz sind erforderlich.');
      }
      owner.skills.push('mill');
      owner.training.proofId = 'PE-E01-cnc-PROOF';
      ops.notes.push({ id: owner.training.proofId, day, detail: 'Einweisung und praktische Arbeitsprobe dokumentiert.' });
      return [];
    }
    if (actionId === 'machine-restore-mill' || actionId === 'employee-absence-E01' || /-E02$/.test(actionId)) {
      gate('Dieser Vorgang gehört zu einem anderen Betriebsprofil.');
    }
  }
  if (actionId === 'product-add-bracket') {
    if (!ops.premises || ops.products.bracket || ops.bracketProject) gate('Der Stahl-Montagewinkel kann hier nicht erneut in den Katalog aufgenommen werden.');
    ops.products.bracket = { ...bracketProduct };
    ops.notes.push({ id: 'P-bracket-1', day, detail: bracketProduct.basis });
    return [];
  }
  if (actionId === 'product-plan-bracket' && ops.premises && !ops.products.bracket && !ops.bracketProject) {
    ops.bracketProject = { id: 'ENTWICKLUNG-WINKEL-1', day, stage: 'goal',
      target: 'Je Winkel einen Stahlzuschnitt, höchstens 39 Fertigungsminuten und mindestens 94 Prüfpunkte im Pilotlos nachweisen.' };
    return [];
  }
  if (actionId === 'product-concept-bracket' && ops.bracketProject?.stage === 'goal') {
    ops.bracketProject.concept = { ...bracketProduct };
    ops.bracketProject.stage = 'concept';
    return [];
  }
  if (actionId === 'product-release-bracket') {
    if (ops.bracketProject?.stage !== 'verified' || ops.products.bracket) {
      gate('Katalogfreigabe benötigt ein fertig produziertes und bestandenes Pilotlos.');
    }
    ops.products.bracket = { ...ops.bracketProject.concept };
    ops.bracketProject.stage = 'released';
    ops.bracketProject.releasedDay = day;
    return [];
  }
  if (actionId === 'product-plan-plate' && ops.premises && ops.products.plate.revision === 1 && !ops.plateProject) {
    ops.plateProject = { id: 'ENTWICKLUNG-PLATTE-2', day, stage: 'goal',
      target: 'Material und Zeit je Stück senken und die Prüfanforderung erhöhen.' };
    return [];
  }
  if (actionId === 'product-concept-plate' && ops.plateProject?.stage === 'goal') {
    ops.plateProject.concept = { ...ops.products.plate, revision: 2, materialPerUnit: 2, minutesPerUnit: 60, qualityTarget: 93 };
    ops.plateProject.stage = 'concept';
    return [];
  }
  if (actionId === 'product-release-plate') {
    if (ops.plateProject?.stage !== 'verified' || ops.products.plate.revision !== 1) {
      gate('Katalogfreigabe benötigt ein fertig produziertes und bestandenes Pilotlos.');
    }
    ops.products.plate = { ...ops.plateProject.concept };
    ops.plateProject.stage = 'released';
    ops.plateProject.releasedDay = day;
    return [];
  }
  if (actionId === 'product-revise-plate') {
    if (ops.products.plate.revision !== 1 || ops.plateProject) gate('Diese Produktrevision wurde bereits freigegeben oder benötigt einen Pilotbeleg.');
    ops.products.plate = { ...ops.products.plate, revision: 2, materialPerUnit: 2, minutesPerUnit: 60, qualityTarget: 93 };
    ops.notes.push({ id: 'P-plate-2', day, detail: 'Arbeitsprobe für Revision 2: 2 statt 3 Materialeinheiten, 60 statt 80 Minuten je Stück und Messziel 93 statt 90 Punkte.' });
    return [];
  }
  if (actionId === 'machine-restore-mill') {
    if (ops.devices.mill) gate('Das Arbeitsmittel ist bereits freigegeben.');
    ops.devices.mill = true;
    ops.notes.push({ id: 'AM-mill', day, detail: 'Die dokumentierte Prüfung gibt den Fräsplatz frei. Einsatz erfordert zusätzlich die belegte Personalunterweisung.' });
    return [];
  }
  if (actionId === 'employee-train-E02') {
    const employee = ops.people[1];
    if (employee.training) gate('Für diese Person ist die Unterweisung bereits geplant.');
    if (!ops.devices.mill) gate('Für die praktische Unterweisung fehlt der geprüfte Fräsplatz.');
    employee.training = { id: 'PE-E02-mill', scheduledDay: nextWorkday(day), minutes: 480, completedDay: null, proofId: null };
    return [];
  }
  if (actionId === 'employee-certify-E02') {
    const employee = ops.people[1];
    if (employee.training?.completedDay == null || employee.skills.includes('mill')) gate('Ein neuer dokumentierbarer Praxisnachweis fehlt.');
    employee.skills.push('mill');
    employee.training.proofId = 'PE-E02-mill-PROOF';
    ops.notes.push({ id: employee.training.proofId, day,
      detail: 'Synthetische Fräsplatz-Arbeitsprobe freigegeben: Gefährdungen, Schutzmaßnahmen, beaufsichtigte Probefertigung und persönliche Beauftragung dokumentiert.' });
    return [];
  }
  if (actionId === 'employee-absence-E01') {
    const employee = ops.people[0];
    if (employee.absentOn !== null) gate('Dieser Ausfall wurde bereits berücksichtigt.');
    employee.absentOn = nextWorkday(day);
    ops.notes.push({ id: 'PE-E01-absence', day, detail: 'Maras Kapazität entfällt am Arbeitstag ' + employee.absentOn + '. Der Fertigungsplan zieht freie und geeignete Beschäftigte heran.' });
    return [];
  }
  if (actionId === 'employee-coach-E02') {
    const employee = ops.people[1];
    if (employee.coachedOn !== null) gate('Dieses Mitarbeitergespräch ist bereits dokumentiert.');
    employee.coachedOn = day;
    employee.motivation = Math.min(100, employee.motivation + 8);
    ops.notes.push({ id: 'PE-E02-feedback', day, detail: 'Messwert und Ziel der Schichtübergabe gemeinsam vereinbart. Motivation +8; Folgetag beobachtet die Planung den nutzbaren Kapazitätswert.' });
    return [];
  }
  if (actionId.startsWith('buy-workshop-tool-')) {
    const item = workplaceEquipment.find(row => actionId === 'buy-workshop-tool-' + row.id);
    if (!ops.premises || !item) gate('Für den Kauf fehlt ein verfügbarer Werkstattausstattungsartikel.');
    const tools = ops.workplaceTools ??= [];
    const current = tools.find(row => row.groupId === item.groupId && row.replacedDay === undefined);
    if (item.groupId === 'storage') {
      const currentSlots = current ? Math.floor((current.capacityBonus ?? 0) * toolCondition(current) / 100) : 0;
      if (occupiedStorage(ops) > equipmentStorageCapacity(ops) - currentSlots + item.capacityBonus) {
        gate('Das kleinere Regal bietet zu wenig Platz für den aktuellen Lagerbestand.');
      }
    }
    if (current) current.replacedDay = day;
    const asset = { id: 'WA-' + (tools.length + 1), catalogId: item.id, name: item.name, groupId: item.groupId,
      netCents: item.price * 100, lifeMonths: item.usefulLifeYears * 12, day, usedMinutes: 0,
      bonus: item.bonus, capacityBonus: item.capacityBonus, wearPerWorkday: item.wearPerWorkday,
      ...(item.bonus.production ? { production: item.bonus.production } : {}) };
    tools.push(asset);
    return [{ id: 'KAUF:' + asset.id, kind: 'workplace-tool-purchase', assetId: asset.id, catalogId: asset.catalogId,
      day, amount: asset.netCents, orderId: null }];
  }
  const request = /^order-request-(kauf|werk)$/.exec(actionId);
  if (request) {
    const kind = request[1];
    // Alternate future purchase inquiries from the pilot concept onward.
    const offersBracket = inquiry && !inquiry.exportSwiss && kind === 'kauf' && (ops.products.bracket || ops.bracketProject?.concept) &&
      ops.orders.findLast(order => order.kind === 'kauf')?.productId !== 'bracket';
    const model = offersBracket ? bracketOrder : orderKinds[kind];
    const id = 'O' + String(ops.nextOrder++).padStart(3, '0');
    ops.orders.push({
      id, kind, status: 'request', requestedDay: day, customer: inquiry?.customer.name ?? model.customer,
      ...(inquiry ? { inquiry } : {}),
      ...(inquiry?.exportSwiss === true ? { exportSwiss: true } : {}),
      requestUnits: Math.max(1, Math.round((inquiry?.units ?? model.units) * ops.market.demandIndex / 100) + Math.ceil(model.units * (ops.market.campaignUplift ?? 0) / 100)),
      productId: model.productId, requiresRights: model.requiresRights, rightsId: null,
      receiptDay: null, spec: null, offer: null, offers: [], procurement: null,
      workMinutes: 0, laborCents: 0, materialCents: 0, invoice: null, blockers: [], planDelay: 0,
    });
    return [];
  }
  const assignment = /^order-(O[0-9]+)-assign-(E[0-9]+|TZ-[a-z]+-[0-9]+)-(60|120)(?:-on-(0|[1-9][0-9]*))?$/.exec(actionId);
  if (assignment) {
    const [, orderId, employeeId, duration, assignedDate] = assignment;
    const order = ops.orders.find(row => row.id === orderId);
    const person = ops.people.find(row => row.id === employeeId);
    if (!order || !person) gate('Für die Tageszuweisung fehlen Auftrag oder Person.');
    const dated = assignedDate !== undefined;
    const assignedDay = dated ? Number(assignedDate) : nextWorkday(day);
    if (dated && !planningWorkdays(day).includes(assignedDay)) {
      gate('Wähle einen zukünftigen Arbeitstag in den nächsten sieben Kalendertagen.');
    }
    const minutes = Number(duration);
    const error = assignmentError(ops, order, person, assignedDay, minutes, dated);
    if (error) gate(error);
    ops.assignments.push({ id: 'PL-' + assignedDay + '-' + String(ops.assignments.length + 1).padStart(3, '0'),
      day: assignedDay, employeeId, orderId, minutes, device: order.spec.device,
      status: 'planned', completedMinutes: 0, reason: null, ...(dated ? { dated: true } : {}) });
    return [];
  }
  const match = /^order-(O\d+)-([a-z-]+)$/.exec(actionId);
  const order = match && ops.orders.find(row => row.id === match[1]);
  if (!order) gate('Unbekannter Betriebsauftrag.');
  const termSuffix = /-(extended|prepaid)$/.exec(match[2]);
  const action = termSuffix ? match[2].slice(0, -termSuffix[0].length) : match[2];
  const prepaid = termSuffix?.[1] === 'prepaid';
  const terms = termSuffix?.[1] === 'extended' ? extendedPaymentTermDays : undefined;
  if (termSuffix && (!order.inquiry || !/^(?:offer(?:-value|-negotiation|-pilot|-rush)?|buy(?:-[a-z]+)?)$/.test(action))) {
    gate('Abweichendes Zahlungsziel benötigt ein neues Angebot oder eine neue Bestellung im regulären Betrieb.');
  }
  if ((['offer', 'offer-negotiation'].includes(action) || order.inquiry && ['offer-value', 'offer-pilot', 'offer-rush'].includes(action)) &&
      order.status === 'request') {
    const pilot = action === 'offer-pilot';
    const rushDay = action === 'offer-rush' ? rushDeliveryDay(ops, order, day) : null;
    if (action === 'offer-rush' && rushDay === null) {
      gate('Eilangebot benötigt einen inländischen Katalogauftrag mit ausreichendem Lokalbestand und geplanter Werkbankkapazität.');
    }
    if (order.exportSwiss && (prepaid || pilot)) gate('Für den Schweizer Direktauftrag gilt Katalogware auf Rechnung.');
    const project = productProject(ops, order.productId);
    if (pilot && project?.stage !== 'concept') gate('Für dieses Pilotlos fehlt das freigegebene Konzept.');
    if (!pilot && !ops.products[order.productId]) gate('Das reguläre Angebot benötigt die Katalogfreigabe.');
    order.spec = { ...(pilot ? project.concept : ops.products[order.productId]) };
    if (pilot) {
      project.stage = 'pilot';
      project.orderId = order.id;
    }
    const net = baseQuote(order);
    const negotiate = action === 'offer-negotiation';
    const quote = registerOffer(order, day, 'seller',
      Math.round(net * (negotiate ? 1.05 : ['offer-value', 'offer-pilot', 'offer-rush'].includes(action) ? 0.9 : 1)),
      standardOfferValidityDays, terms, prepaid);
    if (rushDay !== null) quote.deliveryDueDay = rushDay;
    if (order.inquiry) {
      order.status = 'market-review';
      order.reviewDay = day + order.inquiry.responseDays;
      order.referenceCents = net;
      order.counterAllowed = negotiate;
      return [];
    }
    order.status = negotiate ? 'negotiating' : 'offered';
    if (negotiate) {
      order.negotiation = { responseDay: day + customerResponseDays, counterNet: net };
      ops.notes.push({ id: order.offer.id, orderId: order.id, day,
        detail: 'Szenarioangebot mit 5 % Preisaufschlag. Der Kunde prüft es am nächsten Kalendertag.' });
    }
    return [];
  }
  if ((action === 'accept' && !order.inquiry && order.status === 'offered') ||
      (action === 'accept-counter' && order.status === 'counteroffered')) {
    acceptOffer(ops, order, day);
    return [];
  }
  if ((action === 'accept' || action === 'accept-counter') && order.status === 'expired') {
    gate('Angebot kann nach Ablauf der Frist nicht mehr angenommen werden.');
  }
  if (action === 'rights' && order.status === 'contract' && order.requiresRights && !order.rightsId) {
    order.rightsId = 'HZ-' + order.id;
    ops.notes.push({ id: order.rightsId, day, orderId: order.id,
      detail: 'Der Besteller hat die abgegrenzte Nutzung der Zeichnung für dieses Los schriftlich freigegeben.' });
    return [];
  }
  if (action === 'cancel-customer-advance' && order.status === 'contract' &&
      customerAdvanceOpen(order) && day > order.customerPrepayment.deadline) {
    order.status = 'cancelled';
    order.customerPrepayment.cancelledDay = day;
    ops.priorities = ops.priorities.filter(id => id !== order.id);
    releasePilotSlot(ops, order);
    return [];
  }
  if (customerAdvanceOpen(order)) gate('Der Auftrag wartet auf die vereinbarte Kundenvorauszahlung.');

  if (action === 'plan-jonas-development') {
    const person = ops.people.find(item => item.id === staffCandidate.id && item.hiredDay <= day);
    const competing = competingBenchOrder(ops, order);
    if (!ops.premises || !person || !availableOn(person, day) || ops.jonasDevelopment || order.status !== 'contract' ||
        order.spec.device !== 'bench' || !hasMaterial(order) || !competing) {
      gate('Förderplan benötigt Jonas und zwei offene Werkbankaufträge mit verfügbarem Material.');
    }
    ops.jonasDevelopment = { id: 'FOERDERPLAN-JONAS', stage: 'planned', day, orderId: order.id,
      competingOrderId: competing.id, employeeId: person.id, targetMinutes: guidedWorkMinutes };
    return [];
  }
  if (action === 'moderate-jonas-development') {
    const plan = ops.jonasDevelopment;
    const person = ops.people.find(item => item.id === staffCandidate.id);
    const mentor = ops.people[0];
    const target = nextWorkday(day);
    const competing = ops.orders.find(item => item.id === plan?.competingOrderId);
    if (!person || plan?.stage !== 'planned' || plan.orderId !== order.id || competing?.status !== 'contract' ||
        assignmentError(ops, order, person, target, guidedWorkMinutes + coachingMinutes) ||
        assignmentError(ops, order, mentor, target, coachingMinutes)) {
      gate('Rollenvereinbarung benötigt beide offenen Aufträge und freie Kapazität für Gespräch und Arbeitsprobe.');
    }
    const assignmentId = 'PL-' + target + '-FOERDER-JONAS';
    ops.assignments.push({ id: assignmentId, day: target, employeeId: person.id, orderId: order.id,
      minutes: guidedWorkMinutes, device: order.spec.device, status: 'planned', completedMinutes: 0, reason: null });
    ops.priorities = [order.id, ...ops.priorities.filter(id => id !== order.id)];
    Object.assign(plan, { plannedDay: target, stage: 'scheduled', assignmentId });
    return [];
  }
  if (action === 'report-jonas-development') {
    const plan = ops.jonasDevelopment;
    const work = ops.work.find(row => row.blockId === plan?.assignmentId && row.employeeId === plan?.employeeId);
    if (plan?.stage !== 'applied' || plan.orderId !== order.id || !work ||
        !order.inspection || order.inspection.score < order.inspection.target) {
      gate('Auswertung benötigt Jonas’ Arbeitsnachweis und das zugehörige bestandene Prüfprotokoll.');
    }
    plan.proof = { day, workId: work.id, inspectionId: order.inspection.id, actualMinutes: work.minutes,
      qualityScore: order.inspection.score };
    plan.stage = 'reported';
    return [];
  }


  if (['rent-tool-one', 'rent-tool-three'].includes(action) && ops.premises && order.status === 'contract' &&
      !order.workMinutes && (!order.toolRental || order.toolRental.lastDay <= day) &&
      Object.hasOwn(toolRentalCatalog, order.spec.device)) {
    const tool = toolRentalCatalog[order.spec.device];
    const workdays = action === 'rent-tool-one' ? 1 : 3;
    const sequence = (order.toolRental?.sequence ?? 0) + 1;
    const id = 'WERKZEUGMIETE-' + order.id + '-' + sequence;
    order.toolRental = { id, sequence, ...tool, ...rentalSchedule(day + 1, workdays), workdays };
    return [{ ...financeEffect(order.id, 'workplace-tool-rental', day, workdays * tool.rateCents, { assetId: id }),
      id: id + ':miete' }];
  }


  const advance = order.procurement?.prepayment;
  if (action === 'pay-supplier-advance' && order.status === 'contract' && advance &&
      advance.paidDay === undefined && day <= advance.deadline) {
    advance.paidDay = day;
    order.procurement.arrival = Math.max(nextWorkday(day), day + advance.leadDays);
    while (!isWorkday(order.procurement.arrival)) order.procurement.arrival++;
    return [advanceEffect(order, day, true)];
  }
  if (action === 'cancel-supplier-advance' && order.status === 'contract' && advance &&
      advance.paidDay === undefined && day > advance.deadline) {
    order.cancelledProcurements = [...(order.cancelledProcurements ?? []), { ...order.procurement, cancelledDay: day }];
    order.procurement = null;
    return [];
  }

  if (action === 'buy-finished') {
    const quote = finishedGoodsQuote(ops, order, day);
    if (!quote || prepaid) gate('Fertigwarenbezug benötigt einen freigegebenen Katalogauftrag ohne konkurrierende Bestellung.');
    order.procurement = { ...quote, id: 'B-' + order.id, day, arrival: quote.plannedDay,
      supplier: 'finished-goods', supplierLabel: 'Fertigwarenhandel', invoiceId: null, paidDay: null,
      handledDay: null, quarantineStatus: 'none', inventoryKind: 'resale-goods',
      ...(terms ? { paymentTermDays: terms } : {}) };
    return [];
  }
  const kind = action === 'buy' ? 'regular' : action.startsWith('buy-') ? action.slice(4) : null;
  if (kind && order.status === 'contract' && !order.procurement && !order.stockAllocationId &&
      (Object.hasOwn(suppliers, kind) || order.inquiry && Object.hasOwn(tradeSuppliers, kind))) {
    const quote = procurementQuote(ops, order, day, kind);
    if (quote.unavailable) gate('Bestellung gesperrt: ' + quote.unavailable + '.');
    const { units, unitCost, arrival, handling } = quote;
    const attempt = order.cancelledProcurements?.length ?? 0;
    const purchaseId = order.id + (attempt ? '-' + (attempt + 1) : '');
    order.procurement = { id: 'B-' + purchaseId, day, arrival, units, plannedDay: quote.plannedDay,
      amount: quote.amount, invoiceId: null, paidDay: null, quarantineStatus: 'none',
      ...(prepaid ? { prepayment: { id: 'VL-' + purchaseId, deadline: day + 14, leadDays: Math.max(0, arrival - day) } } : {}),
      supplier: kind, supplierLabel: quote.label, unitCost, freight: quote.freight, handling, handledDay: null,
      ...(terms ? { paymentTermDays: terms } : {}),
      material: quote.material, volumeDiscount: quote.volumeDiscount, relationshipDiscount: quote.relationshipDiscount };
    if (kind !== 'regular') {
      ops.notes.push({ id: 'EK-' + order.id, orderId: order.id, day,
        detail: quote.label + ': ' + units + ' Einheiten, geplant am ' + isoDay(quote.plannedDay) + ', ' +
          handling + ' min ' + (kind === 'local' ? 'Einkaufszeit ab verfügbarer Personalkapazität' : 'Warenannahme') +
          ', Versand ' + quote.freight + ' Cent.' });
    }
    if (!prepaid && kind === 'local' && arrival === day) return receiveProcurement(ops, order, day);
    return [];
  }
  if (action === 'hold-material' && order.status === 'contract' && order.procurement?.inventoryKind !== 'resale-goods' && !order.workMinutes && !order.procurement?.releaseId &&
      ['none', 'released'].includes(order.procurement?.quarantineStatus)) {
    const lot = ops.materialLots.find(row => row.orderId === order.id);
    order.procurement.quarantineStatus = lot ? 'held' : 'pending';
    if (lot) lot.status = 'held';
    ops.notes.push({ id: 'WS-' + order.id, orderId: order.id, day,
      detail: 'Das erwartete Los wird in der gesicherten Quarantäne angenommen. Fertigung wartet auf einen dokumentierten Prüfbefund.' });
    return [];
  }
  if (action === 'release-material' && order.status === 'contract' && order.procurement?.quarantineStatus === 'held') {
    const lot = ops.materialLots.find(row => row.orderId === order.id);
    if (!lot || lot.status !== 'held') gate('Für die Materialfreigabe fehlt das prüfgesperrte Los.');
    if (order.procurement.defect && order.procurement.defect.status !== 'received') {
      gate('Bei gemeldetem Materialmangel bleibt das Los bis zum Ersatz gesperrt.');
    }
    lot.status = 'released';
    order.procurement.quarantineStatus = 'released';
    order.procurement.releaseId = 'L-' + order.id + '-release';
    recordMove(ops, order, day, 'release', 0, 0);
    ops.notes.push({ id: 'WE-QP-' + order.id, orderId: order.id, day,
      detail: 'Maß, Materialkennzeichnung und Freigabe anhand des Bestellbelegs geprüft. Das Los steht zur Fertigung bereit.' });
    return [];
  }
  if (['report-defect', 'confirm-replacement', 'receive-replacement'].includes(action) &&
      order.status === 'contract' && order.procurement?.quarantineStatus === 'held') {
    const purchase = order.procurement;
    const lot = ops.materialLots.find(row => row.orderId === order.id && row.status === 'held');
    if (!lot) gate('Für den Lieferantenaustausch fehlt das gesperrte Los.');
    const defect = purchase.defect;
    if (action === 'report-defect' && !defect) {
      purchase.defect = { id: purchase.id + '-MANGEL', lotId: lot.id, status: 'reported', reportedDay: day };
      return [];
    }
    if (action === 'confirm-replacement' && defect?.status === 'reported') {
      defect.status = 'confirmed';
      defect.confirmedDay = day;
      defect.expectedDay = afterWorkdays(day, 2);
      return [];
    }
    if (action === 'receive-replacement' && defect?.status === 'confirmed' && day >= defect.expectedDay && isWorkday(day)) {
      const person = logisticsWorker(ops, 'receiving', day, 35);
      if (!person) gate('Für den Austausch fehlen 35 Minuten Warenannahme.');
      defect.status = 'received';
      defect.receivedDay = day;
      defect.exchangeId = purchase.id + '-TAUSCH';
      ops.work.push({ id: defect.exchangeId, employeeId: person.id, orderId: order.id, day, minutes: 35, kind: 'receiving' });
      return [];
    }
    gate('Der Lieferantenaustausch ist in diesem Prüfstatus oder am gewählten Tag nicht möglich.');
  }
  if (action === 'pay-supplier') {
    if (!order.procurement?.invoiceId || order.procurement.paidDay !== null) {
      gate('Lieferantenzahlung benötigt genau eine belegte offene Rechnung.');
    }
    return [payablePayment(ops, order, day)];
  }
  if (['plan-instruction', 'reuse-instruction'].includes(action) && ops.premises && canPlanWorkInstruction(order)) {
    const source = action === 'reuse-instruction' ? reusableWorkInstruction(ops.orders, order) : null;
    if (action === 'reuse-instruction' && !source) gate('Für diese Produktfassung gibt es keine freigegebene Vorlage.');
    order.workInstruction = { id: 'AA-' + order.id + '-R' + order.spec.revision, day,
      revision: order.spec.revision, units: order.offer.units, device: order.spec.device,
      plannedMinutes: order.offer.units * order.spec.minutesPerUnit, qualityTarget: order.spec.qualityTarget,
      ...(source ? { sourceInstructionId: source.id } : {}) };
    return [];
  }
  if (action === 'release-instruction' && order.status === 'contract' && instructionMissing(order)) {
    const instruction = order.workInstruction;
    if (instruction.revision !== order.spec.revision || !ops.devices[instruction.device] ||
        (order.requiresRights && !order.rightsId)) gate('Für die Arbeitsanweisung fehlen passende Produktfassung, Gerät oder Herstellungsfreigabe.');
    const employee = ops.people.find(person => qualifies(person, instruction.device, nextWorkday(day)));
    if (!employee) gate('Für den nächsten Arbeitstag fehlt eine unterwiesene und verfügbare Person.');
    instruction.releasedDay = day;
    instruction.employeeId = employee.id;
    return [];
  }
  const planReview = action === 'review-plan' && order.workInstruction?.releasedDay !== undefined && !order.planReview;
  if ((action === 'prioritize' || planReview) && order.status === 'contract' && ops.priorities[0] !== order.id) {
    if (planReview) order.planReview = { id: 'PLAN-IST-' + order.id, day, instructionId: order.workInstruction.id,
      plannedMinutes: order.workInstruction.plannedMinutes, actualMinutes: order.workMinutes,
      blockedDays: order.planDelay, previousFirstOrderId: ops.priorities[0] };
    ops.priorities = [order.id, ...ops.priorities.filter(id => id !== order.id)];
    ops.notes.push({ id: 'PLAN-' + order.id + '-' + day + '-' + ops.notes.length, orderId: order.id, day,
      detail: order.id + ' steht ab dem nächsten Fertigungstag vor anderen freigegebenen offenen Aufträgen.' });
    return [];
  }
  if (action === 'report-inspection-outage') {
    if (!ops.premises || ops.plateInspectionOutage || !canReportPlateInspectionOutage(order)) {
      gate('Die Störmeldung benötigt eine verfügbare Plattenprüfstation und einen eigengefertigten Auftrag vor der Endprüfung.');
    }
    ops.plateInspectionOutage = { id: plateInspectionStation, day, orderId: order.id };
    return [];
  }
  if (action === 'restore-inspection-station') {
    if (!ops.plateInspectionOutage || ops.plateInspectionOutage.orderId !== order.id) {
      gate('Für die Wiederfreigabe fehlt die zugehörige Störmeldung der Plattenprüfstation.');
    }
    ops.notes.push({ id: plateInspectionStation + '-FREIGABE-' + (ops.notes.length + 1), day,
      detail: 'Die Plattenprüfstation wurde nach dokumentierter Funktionskontrolle wieder freigegeben.' });
    delete ops.plateInspectionOutage;
    return [];
  }
  if (action === 'inspect' && order.status === 'manufactured' && order.internalLicenseLot) {
    const inspector = licensedInspector(ops, day);
    if (!inspector) gate('Die Maßprüfung benötigt 25 freie Minuten einer geeigneten Person.');
    const id = 'QP-' + order.id;
    ops.work.push({ id, day, employeeId: inspector.id, orderId: order.id, minutes: licenseInspectionMinutes, kind: 'license-inspection' });
    wearEquipment(ops, 'quality', licenseInspectionMinutes);
    order.inspection = { id, day, score: order.spec.qualityTarget + 1, target: order.spec.qualityTarget };
    const lot = ops.finishedLots.find(row => row.orderId === order.id);
    lot.qualityReleaseId = id;
    order.status = 'licensed-stock';
    return [];
  }
  if (['inspect', 'inspect-manual'].includes(action) && ['manufactured', 'finished-goods-received'].includes(order.status) &&
      !order.internalLicenseLot) {
    const outage = canReportPlateInspectionOutage(order) ? ops.plateInspectionOutage : null;
    const manual = action === 'inspect-manual';
    const worker = manual && outage ? manualPlateInspector(ops, day) : null;
    if (manual && !outage) gate('Die Handmessstrecke setzt die gemeldete Sperre der Plattenprüfstation voraus.');
    if (!manual && outage) gate('Die Plattenprüfstation ist gesperrt. Die Endprüfung bleibt offen.');
    if (manual && !worker) gate('Für die Handmessstrecke fehlen 30 freie Minuten einer werkbankqualifizierten Fachkraft.');
    const qualityBonus = Math.floor(equipmentBonus(ops, 'quality') * 20);
    const score = Math.min(100, order.spec.qualityTarget + 1 + (order.spec.revision - 1) + qualityBonus);
    const id = 'QP-' + order.id;
    order.inspection = { id, day, score, target: order.spec.qualityTarget };
    wearEquipment(ops, 'quality', 15);
    if (worker) {
      const workId = id + '-HANDMESSUNG';
      ops.work.push({ id: workId, day, employeeId: worker.id, orderId: order.id, minutes: manualPlateInspectionMinutes,
        kind: 'inspection', device: 'bench', inspectionId: id });
      order.inspection.route = { id: 'HANDMESSSTRECKE', blockedStationId: outage.id, workId, employeeId: worker.id };
    }
    const project = productProject(ops, order.productId);
    if (project?.stage === 'pilot' && project.orderId === order.id && score >= order.spec.qualityTarget) {
      const proof = { inspectionId: order.inspection.id, workMinutes: order.workMinutes, materialCents: order.materialCents };
      if (order.productId === 'bracket') {
        const work = ops.work.filter(row => row.orderId === order.id && row.kind === 'manufacturing');
        const movement = ops.moves.find(row => row.id === 'L-' + order.id + '-consume');
        const workMinutes = work.reduce((sum, row) => sum + row.minutes, 0);
        const units = order.offer.units;
        if (workMinutes !== order.workMinutes || workMinutes > units * order.spec.minutesPerUnit ||
            movement?.quantity !== -units * order.spec.materialPerUnit) {
          releasePilotSlot(ops, order);
        } else {
          project.stage = 'verified';
          project.proof = { ...proof, workIds: work.map(row => row.id), materialMovementId: movement.id, qualityScore: score };
        }
      } else {
        project.stage = 'verified';
        project.proof = proof;
      }
    }
    order.status = 'inspected';
    return [];
  }
  if (action === 'ship' && order.status === 'inspected' && !order.internalLicenseLot) {
    if (order.inquiry || order.replacementOf) {
      const standard = Math.min(120, 30 * Math.ceil(order.offer.units / 4));
      order.shippingPlan = { day: nextWorkday(day), minutes: Math.ceil(standard / (1 + equipmentBonus(ops, 'shipping'))) };
      order.status = 'shipping-planned';
    } else dispatch(ops, order, day);
    return [];
  }
  if (action === 'agree-return' && !order.exportSwiss && !order.replacementOf && order.kind === 'kauf' && order.deliveryId && !order.returnAgreement) {
    order.returnAgreement = { id: 'RV-' + order.id, customer: order.customer, deliveryId: order.deliveryId, day, units: 1 };
    return [];
  }
  if (action === 'receive-return' && order.kind === 'kauf' && order.deliveryId && !order.customerReturn) {
    if (!order.returnAgreement) gate('Für die Prüfrücknahme fehlt die dokumentierte Kundenvereinbarung.');
    if (ops.premises && occupiedStorage(ops) >= equipmentStorageCapacity(ops)) {
      gate('Für die gesperrte Kundenware fehlt ein Lagerplatz.');
    }
    order.customerReturn = { id: 'RT-' + order.id, orderId: order.id, shipmentId: order.shipment.id,
      deliveryId: order.deliveryId, agreementId: order.returnAgreement.id, day, units: order.returnAgreement.units, status: 'held' };
    return [];
  }
  if (action === 'inspect-return' && order.customerReturn?.status === 'held' && !order.customerReturn.inspection) {
    order.customerReturn.inspection = { id: order.customerReturn.id + '-PRUEFUNG', day };
    return [];
  }
  if (order.customerReturn?.withdrawal && ['request-replacement', 'agree-rework', 'return-to-customer'].includes(action)) {
    gate('Der Rücktritt ist erfasst. Die Rückgewähr bleibt offen.');
  }
  if (action === 'return-to-customer' && order.customerReturn?.status === 'held') {
    if (!order.customerReturn.inspection) gate('Für die Rückgabe fehlt die dokumentierte Prüfung.');
    if (order.customerReturn.reworkAgreement) gate('Für diese Ware wurde bereits Nacharbeit mit Wiederversand vereinbart.');
    if (order.customerReturn.replacement) gate('Für diese Ware wurde bereits eine Ersatzlieferung verlangt.');
    order.customerReturn.status = 'handed-back';
    order.customerReturn.handoff = { id: order.customerReturn.id + '-ABGANG', day };
    return [];
  }
  const returned = order.customerReturn;
  if (action === 'record-customer-dunning' && ops.premises && !order.exportSwiss &&
      order.status === 'invoice' && order.invoice && day > order.invoice.due && !order.customerDunning) {
    order.customerDunning = { id: 'KMAHNUNG-' + order.invoice.id, invoiceId: order.invoice.id,
      dueDay: order.invoice.due, accessDay: day, openAtAccessCents: order.invoice.gross, modelOnly: true };
    return [];
  }
  if (action === 'set-remedy-deadline' && canOpenReplacement(ops, order) &&
      !order.customerPrepayment && !returned.remedyDeadline) {
    returned.remedyDeadline = { id: returned.id + '-NACHFRIST', inspectionId: returned.inspection.id,
      buyer: order.customer, accessDay: day, throughDay: day + 14,
      assumedDefectScope: 'substantial-entire-lot', modelOnly: true };
    return [];
  }
  if (action === 'record-remedy-expiry' && returned?.remedyDeadline && !returned.remedyExpiry &&
      returned.status === 'held' && !returned.reworkAgreement && !returned.replacement &&
      day > returned.remedyDeadline.throughDay) {
    returned.remedyExpiry = { id: returned.id + '-FRISTABLAUF', deadlineId: returned.remedyDeadline.id, day };
    return [];
  }
  if (action === 'record-buyer-withdrawal' && returned?.remedyExpiry && !returned.withdrawal &&
      returned.status === 'held' && !returned.reworkAgreement && !returned.replacement) {
    returned.withdrawal = { id: returned.id + '-RUECKTRITT', deadlineId: returned.remedyDeadline.id,
      expiryId: returned.remedyExpiry.id, buyer: order.customer, accessDay: day, restitution: 'pending', modelOnly: true };
    return [];
  }
  if (action === 'receive-withdrawal-remainder') {
    if (!canSettleWithdrawal(ops, order) || returned.restitutionReceipt) {
      gate('Ein vollständiger Warenrücklauf benötigt einen offenen Rückgewährfall aus einem regulär bezahlten Kauf.');
    }
    const remaining = order.offer.units - returned.units;
    if (remaining < 0 || occupiedStorage(ops) + remaining > equipmentStorageCapacity(ops)) {
      gate('Der vollständige Warenrücklauf passt nicht in das Quarantänelager.');
    }
    returned.units = order.offer.units;
    returned.restitutionReceipt = { id: returned.id + '-VOLLSTAENDIG', withdrawalId: returned.withdrawal.id,
      day, units: returned.units, voluntaryEarlyReturn: true };
    return [];
  }
  if (action === 'settle-withdrawal') {
    if (!canSettleWithdrawal(ops, order) || returned.restitutionReceipt?.units !== order.offer.units) {
      gate('Die Erstattung benötigt den Nachweis der vollständigen Warenrückgabe.');
    }
    const id = 'RUECKGEWAEHR:' + order.invoice.id;
    returned.withdrawal.restitution = 'settled';
    returned.withdrawal.settlement = { id, day, receiptId: returned.restitutionReceipt.id, units: returned.units,
      amount: order.invoice.gross };
    returned.status = 'restituted-defective-held';
    return [financeEffect(order.id, 'customer-withdrawal-refund', day, order.invoice.gross, {
      id, invoiceId: order.invoice.id, withdrawalId: returned.withdrawal.id, returnId: returned.id,
      receiptId: returned.restitutionReceipt.id, units: returned.units,
    })];
  }
  if (action === 'request-replacement') {
    if (!canOpenReplacement(ops, order)) {
      gate('Ersatzlieferung benötigt einen bezahlten Kaufauftrag, geprüften Rückläufer und eine eigene Käuferwahl.');
    }
    const id = 'O' + String(ops.nextOrder++).padStart(3, '0');
    const demandId = returned.id + '-ERSATZVERLANGEN';
    returned.replacement = { id: demandId, orderId: id, day, buyer: order.customer,
      finding: 'Maßabweichung beim Nachmessen', inspectionId: returned.inspection.id };
    ops.orders.push({
      id, kind: 'kauf', status: 'contract', requestedDay: day, customer: order.customer,
      replacementOf: order.id, returnId: returned.id, replacementDemandId: demandId,
      requestUnits: returned.units, productId: order.productId, requiresRights: false, rightsId: null,
      receiptDay: null, spec: { ...order.spec }, offer: { units: returned.units, revision: order.spec.revision }, offers: [],
      procurement: null, workMinutes: 0, laborCents: 0, materialCents: 0, invoice: null, blockers: [], planDelay: 0,
    });
    ops.priorities.push(id);
    return [];
  }
  if (action === 'agree-rework' && returned?.status === 'held' && returned.inspection && !returned.reworkAgreement &&
      !returned.replacement) {
    returned.reworkAgreement = { id: returned.id + '-VEREINBARUNG', day, inspectionId: returned.inspection.id };
    return [];
  }
  if (action === 'plan-return-coverage') {
    if (!canPlanReturnCoverage(ops, order, day)) gate('Für den Vertretungsfall fehlen Nacharbeitsvereinbarung und geeignetes Team.');
    returned.coverage = { id: returned.id + '-VERTRETUNG', day };
    return [];
  }
  if (action === 'rework-return-tandem') {
    const team = returnTandem(ops, order, day);
    if (!team) gate('Für das Tandem fehlen die verfügbare Fachzeit oder passende Mitarbeiter.');
    const id = returned.id + '-REWORK';
    const coachingId = returned.id + '-TANDEM';
    ops.work.push(
      { id: coachingId, day, employeeId: team.mentor.id, orderId: order.id, minutes: returnTandemMinutes,
        kind: 'return-coaching', device: order.spec.device },
      { id, day, employeeId: team.trainee.id, orderId: order.id, minutes: returnTandemMinutes,
        kind: 'return-rework', device: order.spec.device },
    );
    returned.rework = { id, day, agreementId: returned.reworkAgreement.id, mode: 'tandem',
      employeeId: team.trainee.id, coachingId };
    return [];
  }
  if (returned?.status === 'held' && returned.reworkAgreement) {
    const stage = action === 'rework-return' && !returned.rework ? 'rework'
      : action === 'release-rework' && returned.rework && !returned.release ? 'quality'
      : action === 'resend-return' && returned.release ? 'shipping' : null;
    if (stage) {
      const person = returnWorker(ops, order, day, stage);
      if (!person) gate('Für die Kundenretoure fehlen verfügbare Arbeitszeit oder erforderliche Arbeitsmittel.');
      const id = returned.id + '-' + stage.toUpperCase();
      ops.work.push({ id, day, employeeId: person.id, orderId: order.id, minutes: returnWork[stage],
        kind: stage === 'shipping' ? 'shipping' : 'return-' + stage,
        ...(stage === 'shipping' ? {} : { device: order.spec.device }) });
      if (stage === 'rework') returned.rework = { id, day, agreementId: returned.reworkAgreement.id,
        ...(returned.coverage ? { mode: person === ops.people[0] ? 'solo' : 'substitute', employeeId: person.id } : {}) };
      if (stage === 'quality') {
        returned.release = { id, day, reworkId: returned.rework.id };
        if (returned.rework.mode === 'tandem') {
          const trainee = ops.people.find(person => person.id === returned.rework.employeeId);
          trainee.returnPlateRelease ??= { id: id + '-BEFAEHIGUNG', day, orderId: order.id,
            qualityId: id, workId: returned.rework.id, skill: returnSkill };
        }
      }
      if (stage === 'shipping') {
        returned.status = 'in-transit';
        returned.reshipment = { id, day, arrival: nextWorkday(day), releaseId: returned.release.id };
      }
      return [];
    }
  }
  if (action === 'customer-acceptance' && order.kind === 'werk' && order.status === 'delivered') {
    order.workAcceptance = { id: 'AB-' + order.id, day, issuer: order.customer, status: 'accepted' };
    order.status = 'accepted-work';
    return [];
  }
  if (action === 'document-export') {
    if (!order.exportSwiss || order.status !== 'delivered' || !order.deliveryId || order.exportProof) {
      gate('Ausgangsvermerk benötigt eine zugestellte Schweizer Lieferung und darf nur einmal erfasst werden.');
    }
    order.exportProof = { id: 'AV-CH-' + order.id, day, shipmentId: order.shipment.id, deliveryId: order.deliveryId,
      country: 'CH', units: order.offer.units };
    return [];
  }
  if (action === 'invoice' && ((order.status === 'delivered' && order.kind === 'kauf') || order.status === 'accepted-work')) {
    return [invoiceCustomer(order, day)];
  }
  if (action === 'invoice' && order.kind === 'werk' && !order.workAcceptance) gate('Werkrechnung gesperrt: belegte Bestellerabnahme fehlt.');
  gate('Betriebsvorgang im aktuellen Auftragsstatus nicht verfügbar: ' + actionId);
}

function dispatch(ops, order, day) {
  if (customerAdvanceOpen(order)) gate('Versand benötigt die vereinbarte Kundenvorauszahlung.');
  const lot = ops.finishedLots.find(row => row.orderId === order.id);
  if (!lot || lot.shippedDay !== null) gate('Für den Versand fehlt ein verfügbares Fertigwarenlos.');
  lot.shippedDay = day;
  order.shipment = { id: 'VS-' + order.id, day,
    arrival: order.exportSwiss ? afterWorkdays(day, 3) : nextWorkday(day),
    ...(order.exportSwiss ? { country: 'CH' } : {}) };
  order.status = 'shipped';
}

function occupiedStorage(ops) {
  return (ops.freeStockUnits ?? 0) + ops.materialLots.reduce((total, lot) => total + lot.units, 0)
    + ops.finishedLots.reduce((total, lot) => total + (lot.shippedDay === null ? lot.units : 0), 0)
    + ops.orders.reduce((total, order) => total + (['held', 'replaced-defective-held', 'restituted-defective-held'].includes(order.customerReturn?.status)
      ? order.customerReturn.units : 0), 0);
}

function receiveProcurement(ops, order, day) {
  const purchase = order.procurement;
  const licenseReason = licenseBlock(ops, order, day);
  if (licenseReason) {
    purchase.receiptBlockedBy = licenseReason;
    purchase.receiptDeniedDay = day;
    return [];
  }
  if (ops.premises && occupiedStorage(ops) + purchase.units > equipmentStorageCapacity(ops)) {
    purchase.arrival = nextWorkday(day);
    purchase.receiptBlockedBy = 'Lagerkapazität';
    return [];
  }
  if (purchase.handling) {
    const person = logisticsWorker(ops, 'receiving', day, purchase.handling);
    if (!person) {
      purchase.receiptBlockedBy = 'Kapazität für Einkauf oder Warenannahme';
      purchase.arrival = nextWorkday(day);
      ops.notes.push({ id: 'EK-' + order.id + '-pending-' + day, orderId: order.id, day,
        detail: purchase.supplierLabel + ': Material kann wegen fehlender Warenannahme- oder Einkaufskapazität erst am Betriebstag ' +
          purchase.arrival + ' verfügbar werden.' });
      return [];
    }
    purchase.handledDay = day;
    wearEquipment(ops, ['procurement', 'admin', 'storage'], purchase.handling);
    ops.work.push({ id: 'ZE-' + order.id + '-WE-' + day, employeeId: person.id, orderId: order.id,
      day, minutes: purchase.handling, kind: purchase.supplier === 'local' ? 'procurement' : 'receiving' });
  }
  order.receiptDay = day;
  purchase.receiptBlockedBy = null;
  purchase.invoiceId = 'LR-' + order.id;
  purchase.due = dueDay(day, purchase.paymentTermDays);
  if (purchase.prepayment) purchase.paidDay = purchase.prepayment.paidDay;
  const status = purchase.quarantineStatus === 'pending' ? 'held' : 'released';
  purchase.quarantineStatus = status;
  if (purchase.inventoryKind === 'resale-goods') {
    ops.finishedLots.push({ id: 'FG-' + order.id, orderId: order.id, productId: order.productId, units: purchase.units,
      amount: purchase.amount, finishedDay: day, shippedDay: null, inventoryKind: purchase.inventoryKind });
    order.status = 'finished-goods-received';
  } else {
    ops.materialLots.push({ id: 'L-' + order.id + '-receipt', orderId: order.id, units: purchase.units, amount: purchase.amount,
      material: purchase.material, materialLabel: materials[purchase.material], status });
  }
  if (status === 'held') ops.notes.push({ id: 'WS-' + order.id + '-received', orderId: order.id, day,
    detail: 'Los erfasst, bewertet und bis zur Qualitätsfreigabe aus dem nutzbaren Bestand gesperrt.' });
  recordMove(ops, order, day, 'receipt', purchase.units, purchase.amount);
  return [
    financeEffect(order.id, 'purchase-receipt', day, purchase.amount, { movementId: 'L-' + order.id + '-receipt',
      ...(purchase.inventoryKind ? { inventoryKind: purchase.inventoryKind } : {}) }),
    financeEffect(order.id, 'supplier-invoice', day, purchase.amount, { invoiceId: purchase.invoiceId,
      ...(purchase.paymentTermDays ? { paymentTermDays: purchase.paymentTermDays } : {}),
      ...(purchase.prepayment ? { advanceId: purchase.prepayment.id } : {}) }),
  ];
}

export function advanceOperations(ops, day, reputation = 50, paymentHolds = null) {
  const date = isoDay(day);
  if (day < ops.lastAdvancedDay) gate('Ein abgeschlossener Betriebstag darf nicht nachträglich verarbeitet werden.');
  if (day === ops.lastAdvancedDay) return [];
  if (ops.pendingMove && date.endsWith('-01')) {
    const target = ops.pendingMove === true ? workshop : ops.pendingMove;
    if (ops.pendingMove === true || canMoveTo(ops, target, day)) {
      ops.premises = target;
      delete ops.trainingSiteReview;
      ops.pendingMove = false;
    } else {
      ops.notes.push({ id: 'SITE-WAIT-' + day, day, detail: 'Der Mietwechsel wartet auf ausreichend Platz am Zielstandort.' });
    }
  }
  ops.lastAdvancedDay = day;
  const effects = [];
  if (ops.apprentice?.status === 'active' && apprenticeshipMonth(ops.apprentice, day) > ops.apprentice.termMonths) {
    ops.apprentice.status = 'ended';
    ops.apprentice.endedDay = day;
  }
  if (ops.apprentice?.status === 'active') {
    const apprentice = ops.apprentice;
    const trainer = ops.people.find(person => person.id === apprentice.trainerId);
    const supervised = trainer && ops.trainingSiteReview?.id === apprentice.siteProofId &&
      ops.devices.mill && availableOn(trainer, day) && freeMinutes(ops, trainer, day) >= apprenticeshipModel.supervisionMinutes;
    const activity = apprenticeDay(apprentice, day, supervised);
    if (activity === 'school') apprentice.schoolDays++;
    else if (activity === 'practice') {
      apprentice.practiceDays++;
      ops.work.push({ id: 'AZ-BETREUUNG:' + day, employeeId: trainer.id, orderId: null,
        day, kind: 'apprentice-supervision', minutes: apprenticeshipModel.supervisionMinutes });
    } else if (activity === 'blocked') apprentice.blockedDays++;
  }
  if (isWorkday(day)) {
    for (const person of ops.people) {
      if (person.sickness && day >= person.hiredDay) {
        const roll = ((day + 11) * 157 + 149) % 997;
        if (!illOn(person, day) && roll < 9) {
          person.sickness.push({ first: day, last: day + 1 + roll % 3 });
          ops.notes.push({ id: 'PE-JONAS-KRANK-' + day, day, detail: 'Jonas meldet sich krank; seine geplante Arbeitszeit entfällt.' });
        }
        if (person.leaveDays.includes(day) && !illOn(person, day)) person.leaveTaken.push(day);
      }
      if (trainingOn(person, day)) {
        const sessionId = person.training.finalDay === undefined ? person.training.id : person.training.id + '-' + day;
        if (day === (person.training.finalDay ?? person.training.scheduledDay)) person.training.completedDay = day;
        if (!ops.work.some(item => item.id === sessionId)) {
          ops.work.push({ id: sessionId, employeeId: person.id, orderId: null, day, minutes: person.training.minutes, kind: 'training' });
        }
      }
      if (aevoOn(person, day)) {
        ops.work.push({ id: 'AEVO-' + person.id + '-' + day, employeeId: person.id,
          orderId: null, day, minutes: 480, kind: 'training' });
        if (day === person.aevoCourse.lastDay) person.aevoCourse.completedDay = day;
      }
    }
  }
  for (const order of ops.orders) {
    if (order.status === 'contract' && customerAdvanceOpen(order) && order.customerPrepayment.expectedDay === day) {
      order.customerPrepayment.paidDay = day;
      effects.push(advanceEffect(order, day, false));
    }
    if (order.status === 'invoice' && !paymentHolds?.has(order.id) && (order.invoice.paymentDay ?? order.invoice.due) === day) {
      if (order.exportSwiss) {
        const ratePct = exportPaymentRatePct(day);
        const eurCents = toEurCents(order.invoice.chfCents, ratePct);
        order.exportPayment = { day, ratePct, eurCents };
        effects.push(financeEffect(order.id, 'export-payment', day, eurCents, {
          invoiceId: order.invoice.id, chfCents: order.invoice.chfCents,
        }));
      } else {
        effects.push(financeEffect(order.id, 'customer-payment', day, order.invoice.gross, { invoiceId: order.invoice.id }));
      }
      order.paidDay = day;
      order.status = 'paid';
    }
  }
  for (const order of ops.orders) {
    if (order.inquiry && order.status === 'request' && day > order.inquiry.endsOn) {
      order.status = 'expired';
      order.expiredDay = day;
    }
    if (order.status === 'market-review' && day === order.reviewDay) {
      const result = weighOffers(order.inquiry, order.offer.netCents, order.referenceCents, reputation, order.requestedDay);
      order.respondedDay = day;
      if (!order.exportSwiss) order.comparison = { count: result.count, total: result.total };
      if (result.accepted) acceptOffer(ops, order, day);
      else if (order.counterAllowed && weighOffers(order.inquiry, Math.round(order.referenceCents * 0.9),
        order.referenceCents, reputation, order.requestedDay).accepted) {
        registerOffer(order, day, 'buyer-counter', Math.round(order.referenceCents * 0.9), counterValidityDays, order.offer.paymentTermDays, order.offer.paymentMode === 'prepaid');
        order.status = 'counteroffered';
      } else {
        order.status = 'rejected';
        releasePilotSlot(ops, order);
      }
    }
    if (['offered', 'negotiating', 'counteroffered'].includes(order.status) && day > order.offer.validityEnd) {
      order.status = 'expired';
      order.expiredDay = day;
      ops.notes.push({ id: 'AN-' + order.id + '-expired', orderId: order.id, day,
        detail: 'Die Bindungsfrist des offenen Angebots endete ohne Annahme. Der Auftrag bleibt ohne Vertrag und Reservierung.' });
    }
    if (order.status === 'negotiating' && order.negotiation.responseDay === day) {
      const offer = registerOffer(order, day, 'buyer-counter', order.negotiation.counterNet, counterValidityDays);
      order.status = 'counteroffered';
      ops.notes.push({ id: offer.id, orderId: order.id, day,
        detail: 'Der Kunde legt ein Gegenangebot mit unveränderter Leistung und Menge vor. Exakte Annahme ist bis zum Betriebstag ' + offer.validityEnd + ' möglich.' });
    }
    if (order.procurement?.arrival <= day && order.procurement.receiptDeniedDay === undefined && (!order.procurement.prepayment || order.procurement.prepayment.paidDay !== undefined) &&
        order.receiptDay === null && isWorkday(day)) {
      effects.push(...receiveProcurement(ops, order, day));
    }
    if (order.status === 'shipping-planned' && order.shippingPlan.day === day) {
      const plan = order.shippingPlan;
      const person = logisticsWorker(ops, 'shipping', day, plan.minutes);
      if (person) {
        ops.work.push({ id: 'ZE-' + order.id + '-VA-' + day, employeeId: person.id, orderId: order.id,
          day, minutes: plan.minutes, kind: 'shipping' });
        dispatch(ops, order, day);
        wearEquipment(ops, 'shipping', plan.minutes);
        plan.employeeId = person.id;
      } else {
        plan.day = nextWorkday(day);
      }
    }
    const returned = order.customerReturn;
    if (returned?.status === 'in-transit' && returned.reshipment.arrival === day) {
      returned.status = 'handed-back';
      returned.handoff = { id: returned.id + '-ZUSTELLUNG', day, shipmentId: returned.reshipment.id };
    }
    if (order.status === 'shipped' && order.shipment.arrival === day) {
      order.deliveryId = 'LE-' + order.id;
      order.deliveredDay = day;
      if (order.offer.deliveryDueDay !== undefined) {
        order.deliveryOnTime = day <= order.offer.deliveryDueDay;
      }
      if (order.replacementOf) {
        const originalReturn = ops.orders.find(row => row.id === order.replacementOf).customerReturn;
        originalReturn.status = 'replaced-defective-held';
        originalReturn.replacement.deliveryId = order.deliveryId;
        originalReturn.handoff = { id: order.deliveryId, day, shipmentId: order.shipment.id };
        order.status = 'replacement-delivered';
      } else {
        order.status = 'delivered';
      }
    }
  }
  if (!isWorkday(day)) return effects;
  const development = ops.jonasDevelopment;
  if (development?.stage === 'scheduled' && development.plannedDay === day) {
    const team = [ops.people[0], ops.people.find(person => person.id === development.employeeId)];
    if (team.every(person => person && availableOn(person, day) && freeMinutes(ops, person, day) >= coachingMinutes)) {
      for (const person of team) ops.work.push({ id: development.id + '-' + person.id, employeeId: person.id,
        teamOrderId: development.orderId, orderId: null, day, minutes: coachingMinutes, kind: 'coaching' });
      development.stage = 'applied';
    } else {
      const assignment = ops.assignments.find(row => row.id === development.assignmentId);
      assignment.status = 'blocked';
      assignment.reason = 'Das gemeinsame Übergabegespräch ist wegen fehlender Kapazität vertagt.';
      development.stage = 'planned';
    }
  }
  for (const block of ops.assignments.filter(row => row.day === day && row.status === 'planned')) {
    const order = ops.orders.find(row => row.id === block.orderId);
    const person = ops.people.find(row => row.id === block.employeeId);
    const used = block.dated ? minutesUsed(ops, day, row => row.employeeId === person.id) : 0;
    const capacity = block.dated ? Math.max(0, manualMinutesLimit(ops, person) - used) : freeMinutes(ops, person, day);
    const available = qualifies(person, block.device, day) ? capacity : 0;
    const reason = order.status !== 'contract' ? 'Auftrag wurde vor diesem Block fertiggestellt.' :
      productionBlock(ops, order, day, available ? [{ person, free: available }] : []);
    if (reason) {
      block.status = 'blocked';
      block.reason = reason;
      continue;
    }
    const completed = processWork(ops, order, person, day, Math.min(block.minutes, available), block.id);
    block.completedMinutes = completed;
    block.status = completed === block.minutes ? 'completed' : 'partial';
    if (completed < block.minutes) block.reason = 'Restbedarf oder sichere Kapazität begrenzen die tatsächlich erfasste Arbeitszeit.';
    finishOrder(ops, order, day, effects);
  }
  const futureWork = new Map();
  for (const block of ops.assignments) {
    if (block.dated && block.status === 'planned' && block.day > day) {
      futureWork.set(block.orderId, (futureWork.get(block.orderId) ?? 0) + block.minutes);
    }
  }
  const active = ops.priorities.map(id => ops.orders.find(order => order.id === id))
    .filter(order => order.status === 'contract' && order.procurement?.inventoryKind !== 'resale-goods');
  for (const order of active) {
    const peopleFree = workforce(ops, order, day);
    const reason = productionBlock(ops, order, day, peopleFree);
    if (reason) {
      if (order.blockers.at(-1)?.day !== day) {
        order.blockers.push({ id: 'PLAN-' + order.id + '-' + day, day, detail: reason });
        order.planDelay++;
      }
      continue;
    }
    for (const { person, free } of peopleFree) {
      if (!processWork(ops, order, person, day, free, null, futureWork.get(order.id) ?? 0)) break;
    }
    finishOrder(ops, order, day, effects);
  }
  if (ops.premises && ops.assignments.some(block => block.day === day && block.dated && block.employeeId === 'E01')) {
    const owner = ops.people[0];
    const overtime = Math.max(0, minutesUsed(ops, day, row => row.employeeId === owner.id) - 600);
    if (overtime > 0) {
      const penalty = overtime * 1.5 / 60;
      owner.motivation = Math.max(0, owner.motivation - penalty);
      ops.notes.push({ id: 'PE-INHABER-MEHRARBEIT-' + day, day,
        detail: overtime + ' Minuten über zehn Stunden · Motivation −' + penalty.toLocaleString('de-DE') + ' Prozentpunkte' });
    }
  }
  return effects;
}

function processWork(ops, order, person, day, capacity, blockId = null, reservedMinutes = 0) {
  const plan = order.toolPlan ?? (!order.workMinutes ? workplacePlan(ops, order, day) : null);
  const total = plan?.targetMinutes ?? order.offer.units * order.spec.minutesPerUnit;
  const minutes = Math.min(capacity, total - order.workMinutes - reservedMinutes, deviceMinutes(ops, order.spec.device, day));
  if (minutes <= 0) return 0;
  if (order.internalLicenseLot && !order.workMinutes) {
    const request = licenseRequest(order, day);
    const reserved = reserveManufacturingLot(ops.manufacturingLicense, request);
    ops.manufacturingLicense = startManufacturingLot(reserved, request);
  }
  if (plan && !order.toolPlan) order.toolPlan = plan;
  // Wear accrues on the equipment actually in use, including a replacement fitted during an order.
  if (order.spec.device === 'bench') wearEquipment(ops, 'production', minutes);
  order.workMinutes += minutes;
  order.laborCents += minutes * person.laborRateCents;
  ops.work.push({ id: blockId ? 'ZE-' + blockId : 'ZE-' + order.id + '-' + person.id + '-' + day,
    employeeId: person.id, orderId: order.id, day, minutes, device: order.spec.device,
    kind: 'manufacturing', blockId });
  return minutes;
}

function finishOrder(ops, order, day, effects) {
  if (order.workMinutes !== (order.toolPlan?.targetMinutes ?? order.offer.units * order.spec.minutesPerUnit)) return;
  const lot = ops.materialLots.find(row => row.orderId === order.id);
  if (!lot || (order.stockAllocationId
    ? order.procurement || lot.stockAllocationId !== order.stockAllocationId || lot.material !== order.spec.material ||
      lot.units !== order.offer.units * order.spec.materialPerUnit || lot.status !== 'released'
    : lot.units !== order.procurement.units)) gate('Reservierter Materialbestand stimmt nicht mit dem Auftrag überein.');
  if (order.internalLicenseLot) {
    ops.manufacturingLicense = finishManufacturingLot(ops.manufacturingLicense, licenseRequest(order, day));
  }
  order.materialCents = lot.amount;
  const movementId = recordMove(ops, order, day, 'consume', -lot.units, -lot.amount);
  lot.units = 0;
  lot.amount = 0;
  order.status = 'manufactured';
  order.manufacturedDay = day;
  ops.finishedLots.push({ id: 'FG-' + order.id, orderId: order.id, productId: order.productId, units: order.offer.units,
    amount: order.materialCents + order.laborCents, producedDay: day, shippedDay: null,
    ...(order.internalLicenseLot ? { internalLicenseLot: true } : {}) });
  effects.push(financeEffect(order.id, 'production-cost', day, order.materialCents + order.laborCents,
    { materialAmount: order.materialCents, laborAmount: order.laborCents, units: order.offer.units, movementId,
      ...(order.stockAllocationId ? { stockAllocationId: order.stockAllocationId } : {}) }));
}

export function operationViews(ops, day = 0, { forSave = false } = {}) {
  const purchased = new Map();
  const paidPurchases = new Map();
  const materialByOrder = new Map();
  let totalPurchaseCents = 0;
  const retentionCases = ops.orders.map(order => order.customerReturn).filter(row => row?.coverage);
  for (const { procurement } of ops.orders) {
    if (procurement?.supplier && procurement.paidDay !== null) {
      paidPurchases.set(procurement.supplier, (paidPurchases.get(procurement.supplier) ?? 0) + 1);
    }
    if (!procurement?.invoiceId) continue;
    purchased.set(procurement.supplier, (purchased.get(procurement.supplier) ?? 0) + procurement.amount);
    totalPurchaseCents += procurement.amount;
  }
  for (const lot of ops.materialLots) {
    let totals = materialByOrder.get(lot.orderId);
    if (!totals) {
      totals = { reserved: 0, available: 0 };
      materialByOrder.set(lot.orderId, totals);
    }
    totals.reserved += lot.units;
    if (lot.status === 'released') totals.available += lot.units;
  }
  const views = {
    orders: ops.orders.map(row => {
      const { comparison, inquiry, ...order } = row;
      const resaleQuote = finishedGoodsQuote(ops, row, day);
      return { ...order,
        ...(resaleQuote ? { resaleQuote } : {}),
        ...(inquiry ? { requestDeadline: inquiry.endsOn, size: inquiry.size,
          ...(inquiry.customerRelation === undefined ? {} : { customerRelation: inquiry.customerRelation }),
          ...(order.status === 'contract' && !order.procurement && !order.stockAllocationId && !customerAdvanceOpen(row) ? {
            supplierOptions: procurementOptions(ops, row, day).map(({ arrival, ...quote }) => quote),
          } : {}),
          ...(order.status === 'request' ? { estimate: quoteEstimate(ops, row) } : {}) } : {}),
        reservedUnits: materialByOrder.get(order.id)?.reserved ?? 0,
        availableUnits: materialByOrder.get(order.id)?.available ?? 0,
        currentBlocker: order.status === 'contract' && order.procurement?.inventoryKind !== 'resale-goods' ?
          productionBlock(ops, order, day) : null };
    }),
    inventory: { moves: ops.moves, lots: ops.materialLots, devices: ops.devices,
      ...(ops.workplaceTools ? { workplaceTools: ops.workplaceTools.map(tool => ({ ...tool, condition: toolCondition(tool) })) } : {}),
      ...(ops.millPurchase ? { millPurchase: ops.millPurchase } : {}),
      ...(ops.plateInspectionOutage ? { plateInspectionOutage: ops.plateInspectionOutage } : {}),
      finishedLots: ops.finishedLots.filter(lot => lot.shippedDay === null),
      occupied: occupiedStorage(ops), capacity: equipmentStorageCapacity(ops) },
    suppliers: Object.entries(tradeSuppliers).map(([id, supplier]) => ({
      id, label: supplier.label, relation: ops.supplierRelations[id] ?? supplier.relation, reliability: supplier.reliability,
      purchaseShare: totalPurchaseCents ? Math.round((purchased.get(id) ?? 0) * 100 / totalPurchaseCents) : 0,
      paidPurchases: paidPurchases.get(id) ?? 0,
    })),
    premises: ops.premises ? { ...ops.premises, pendingMove: Boolean(ops.pendingMove) } : null,
    ...(ops.apprentice ? { apprenticeship: { ...ops.apprentice } } : {}),
    ...(ops.trainingSiteReview ? { trainingSiteReview: { ...ops.trainingSiteReview,
      ready: isWorkday(day) && apprenticeshipSiteReady(ops, day) && availableOn(ops.people[0], day) } } : {}),
    employees: ops.people.map(person => ({ ...person,
      available: isWorkday(day) && availableOn(person, day),
      usableMinutes: usableMinutes(person),
      remainingMinutes: isWorkday(day) && availableOn(person, day) ? freeMinutes(ops, person, day) : 0,
    })),
    products: Object.values(ops.products),
    ...(ops.manufacturingLicense ? { manufacturingLicense: ops.manufacturingLicense } : {}),
    ...(ops.plateProject ? { plateProject: ops.plateProject } : {}),
    ...(ops.bracketProject ? { bracketProject: ops.bracketProject } : {}),
    ...(ops.jonasDevelopment ? { jonasDevelopment: ops.jonasDevelopment } : {}),
    ...(retentionCases.length ? { returnCoverage: {
      open: retentionCases.filter(row => !row.handoff).length,
      completed: retentionCases.filter(row => row.handoff).length,
    } } : {}),
    priorities: ops.priorities,
    work: ops.work,
    assignments: ops.assignments,
    notes: ops.notes,
  };
  // The save encoder consumes the replay-owned view synchronously and never returns it.
  return forSave ? views : structuredClone(views);
}
