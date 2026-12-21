import { manufacturingPermission, projectLicenses } from '../operations/product.mjs';

const original = projectLicenses(['acquire-license']).acquisition;
export const ownRightTerms = Object.freeze(projectLicenses(['offer-own-rights', 'accept-own-rights-offer']).grant);
export const grantOrderId = 'V13-LIZ-EINRAEUMUNG-01';
const licenseId = 'V13-LIZ-ERWERB-01';
const key = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,80}$/i.test(value);
const validDay = day => Number.isSafeInteger(day) && day >= 0;
const reject = message => { throw new RangeError(message); };

export function projectOwnRightOffer(current, day) {
  if (!current) return { terms: ownRightTerms, status: 'available' };
  return { ...current, status: current.contract ? 'accepted' :
    day <= current.validThroughDay ? 'offered' : 'expired' };
}

export function changeOwnRightOffer(current, action, day) {
  if (!validDay(day)) reject('Der Beleg benötigt ein gültiges Betriebsdatum.');
  if (action === 'offer' && !current) {
    return { terms: ownRightTerms, id: 'V13-LIZ-EINRAEUMUNG-ANGEBOT', offeredDay: day,
      validThroughDay: day + 6, contract: null };
  }
  if (action !== 'accept' || projectOwnRightOffer(current, day).status !== 'offered' || day < current.offeredDay) {
    reject('Für die Annahme durch den Lizenznehmer braucht es ein gültiges, offenes Angebot.');
  }
  return { ...current, contract: { ...ownRightTerms, id: grantOrderId,
    sourceId: ownRightTerms.id, offerId: current.id, acceptedDay: day,
    firstDay: day, lastDay: day + 13, modelOnly: true } };
}

export function manufacturingLicenseQuote(day) {
  if (!validDay(day) || !validDay(day + 6)) reject('Der Beginn der Lizenzwoche fehlt.');
  return {
    ...original, id: licenseId, sourceId: original.id,
    firstDay: day, lastDay: day + 6, feeProofId: 'GEBUEHR-' + licenseId,
  };
}

// The caller must pass the actual fee document from the authorized finance flow.
export function acceptManufacturingLicense(current, day, feeProof) {
  if (current) reject('Dieser Lizenzvertrag wurde bereits angenommen.');
  const contract = manufacturingLicenseQuote(day);
  if (feeProof?.id !== contract.feeProofId || feeProof.licenseId !== contract.id ||
      feeProof.day !== day || feeProof.amount !== contract.feeCents) {
    reject('Für die Lizenz fehlt der passende Gebührenbeleg im angenommenen Vertrag.');
  }
  return { contract, acquiredDay: day, lots: [] };
}

const permissionDenied = (request, reason) => ({
  licensed: false, competent: request.competent === true, equipped: request.equipped === true,
  allowed: false, reason,
});

function checkedRequest(request) {
  const { orderId, item, area, units, day } = request;
  if (!key(orderId) || !key(item) || typeof area !== 'string' || !area.trim() ||
      !Number.isSafeInteger(units) || units < 1 || !validDay(day)) {
    reject('Das Lizenzlos benötigt Auftragskennung, Teil, Gebiet, Stückzahl und Arbeitstag.');
  }
}

export function remainingManufacturingLicenseUnits(license) {
  if (!license) return 0;
  return license.contract.maxUnits - license.lots.reduce((sum, lot) => sum + lot.units, 0);
}

export function manufacturingLotPermission(license, request) {
  checkedRequest(request);
  if (!license) return permissionDenied(request, 'Lizenz fehlt');
  const { contract } = license;
  const own = license.lots.find(lot => lot.orderId === request.orderId);
  if (own && (own.item !== request.item || own.area !== request.area || own.units !== request.units)) {
    return permissionDenied(request, 'Anfrage stimmt nicht mit dem reservierten Lizenzlos überein');
  }
  if (own?.status === 'completed') return permissionDenied(request, 'Lizenzlos bereits abgeschlossen');
  const week = Math.floor((request.day - contract.firstDay) / 7) + 1;
  return manufacturingPermission({
    acquisition: contract, week,
    competent: request.competent === true, equipped: request.equipped === true,
    producedUnits: contract.maxUnits - remainingManufacturingLicenseUnits(license) - (own?.units ?? 0),
  }, request);
}

export function reserveManufacturingLot(license, request) {
  const permission = manufacturingLotPermission(license, request);
  if (!permission.licensed) reject(permission.reason);
  const own = license.lots.find(lot => lot.orderId === request.orderId);
  if (own) reject('Das Lizenzlos ist bereits reserviert.');
  const { orderId, item, area, units, day } = request;
  return { ...license, lots: [...license.lots, { orderId, item, area, units, reservedDay: day, status: 'reserved' }] };
}

export function startManufacturingLot(license, request) {
  const permission = manufacturingLotPermission(license, request);
  if (!permission.allowed) reject(permission.reason);
  const lot = license.lots.find(row => row.orderId === request.orderId);
  if (lot?.status !== 'reserved' || request.day < lot.reservedDay) reject('Für den Arbeitsbeginn fehlt das gültig reservierte Lizenzlos.');
  return { ...license, lots: license.lots.map(row => row === lot ?
    { ...row, status: 'started', startedDay: request.day } : row) };
}

export function finishManufacturingLot(license, request) {
  const permission = manufacturingLotPermission(license, request);
  if (!permission.allowed) reject(permission.reason);
  const lot = license.lots.find(row => row.orderId === request.orderId);
  if (lot?.status !== 'started' || request.day < lot.startedDay) reject('Für den Abschluss fehlt das begonnene Lizenzlos.');
  return { ...license, lots: license.lots.map(row => row === lot ?
    { ...row, status: 'completed', completedDay: request.day } : row) };
}

export function releaseUnstartedManufacturingLot(license, orderId) {
  const lot = license?.lots.find(row => row.orderId === orderId);
  if (lot?.status !== 'reserved') reject('Nur ein noch nicht begonnenes Lizenzlos kann freigegeben werden.');
  return { ...license, lots: license.lots.filter(row => row !== lot) };
}
