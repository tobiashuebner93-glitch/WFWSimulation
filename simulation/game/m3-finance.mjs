import { createLedger } from './ledger.mjs';
import { isoDay } from './profile.mjs';

// D-0277: the caller verifies the complete transfer file and both contract consents.
const capitalCents = 1_250_000;
const workbenchCents = 42_000;
const handToolsCents = 9_000;
const priceCents = workbenchCents + handToolsCents;

function postTransfer(ledger, kind, day, proofId, lines) {
  const id = kind + ':' + proofId;
  const entry = { id, kind, orderId: null, documentId: proofId, day, date: isoDay(day), lines };
  const balances = { ...ledger.balances };
  for (const line of lines) {
    balances[line.account] = (balances[line.account] ?? 0) + line.debitCents - line.creditCents;
  }
  return {
    ...ledger, balances, lastDay: day, journal: [...ledger.journal, entry],
    sourceIds: { ...ledger.sourceIds, [id]: true },
  };
}

export function transferFinance(seller, formation, day, proofId) {
  if (day !== 6 || isoDay(day) !== '2027-01-07' ||
      proofId !== 'BETRIEBSUEBERGANG-2027-01-07') {
    throw new RangeError('Übertragung benötigt den gültigen Stichtag und einen eindeutigen Beleg.');
  }
  const opening = createLedger({ regularVat: true });
  if (!seller?.regularVat || seller.entityId || seller.lastDay !== opening.lastDay ||
      seller.months.length || seller.journal.length !== 1 ||
      JSON.stringify(seller.journal[0]) !== JSON.stringify(opening.journal[0]) ||
      Object.keys(opening.balances).some(account => seller.balances[account] !== opening.balances[account]) ||
      Object.keys(seller.balances).length !== Object.keys(opening.balances).length ||
      Object.keys(seller.sourceIds).length !== 1 || seller.sourceIds['ledger-opening'] !== true ||
      [seller.orders, seller.overhead, seller.invoiceDocumentIds, seller.receiptMovementIds]
        .some(book => Object.keys(book).length)) {
    throw new RangeError('Übertragung benötigt den unveränderten Einzelbetrieb ohne weitere Buchungen.');
  }
  const { transfer, contribution, registration } = formation ?? {};
  if (formation?.form !== 'ug' || formation.id !== 'GESELLSCHAFT-01' ||
      formation.stage !== 'registration-recorded' || formation.capitalEuros !== 12_500 ||
      formation.shareholderId !== 'E01' || formation.managingDirectorId !== 'E01' ||
      formation.purchase || formation.purchaseOffer ||
      !Number.isSafeInteger(registration?.day) || registration.day > day ||
      !registration.court?.trim() || !registration.number?.trim() ||
      !Number.isSafeInteger(transfer?.day) || transfer.day < 0 || transfer.day > registration.day ||
      transfer.companyId !== formation.id || transfer.payerId !== formation.shareholderId ||
      transfer.id !== formation.id + '-EINLAGE' || transfer.amountCents !== capitalCents ||
      contribution?.paidCents !== capitalCents || contribution.outstandingCents !== 0) {
    throw new RangeError('Übertragung benötigt die eingetragene UG mit vollständig gebuchter Einlage.');
  }
  const buyer = createLedger({
    regularVat: true, entityId: formation.id, openingBankCents: transfer.amountCents,
    openingDay: transfer.day, openingDocumentId: transfer.id,
  });
  return {
    seller: postTransfer(structuredClone(seller), 'business-transfer-sale', day, proofId, [
      { account: 'bank', debitCents: priceCents, creditCents: 0 },
      { account: 'businessSaleProceeds', debitCents: 0, creditCents: priceCents },
    ]),
    buyer: postTransfer(buyer, 'business-transfer-purchase', day, proofId, [
      { account: 'workplaceExpense', debitCents: workbenchCents, creditCents: 0 },
      { account: 'workplaceExpense', debitCents: handToolsCents, creditCents: 0 },
      { account: 'bank', debitCents: 0, creditCents: priceCents },
    ]),
  };
}
