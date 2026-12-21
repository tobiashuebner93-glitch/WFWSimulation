import { isoDay, isWorkday } from './profile.mjs';

export const garchingPurchaseTerms = Object.freeze({
  id: 'SITE-12-BUY', facilityId: 'site-12', loanId: 'DAR-GARCHING-01',
  purchasePriceCents: 8_000_000, loanPrincipalCents: 5_000_000,
  annualRateBps: 650, termMonths: 180, collateralCents: 5_000_000,
});

const terms = garchingPurchaseTerms;
const dayMs = 86_400_000;
const opening = Date.parse(isoDay(0) + 'T00:00:00Z');
const monthlyRate = terms.annualRateBps / 120_000;
const monthlyCents = Math.round(terms.loanPrincipalCents * monthlyRate /
  (1 - (1 + monthlyRate) ** -terms.termMonths));
const proofNames = ['notarial', 'priorityNotice', 'collateralAuthorization', 'collateral', 'handover'];

function validDay(day) {
  return Number.isSafeInteger(day) && day >= 0 && day <= 365_000;
}

function cents(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function monthEndInstallmentDay(day, monthsAhead) {
  const date = new Date(isoDay(day) + 'T00:00:00Z');
  const end = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + monthsAhead + 1, 0);
  let due = (end - opening) / dayMs;
  while (due <= 365_000 && !isWorkday(due)) due--;
  return validDay(due) ? due : null;
}

export function createPropertyPurchaseState() {
  return { status: 'available', lastDay: null, requestDay: null, offerDay: null,
    acceptanceDay: null, purchase: null, loan: null, ownership: null };
}

function acquisitionSnapshot(accounting) {
  if (!accounting || accounting.facilityId !== terms.facilityId) return null;
  const { landCents, buildingCents, acquisitionCostsCents, acquisitionDueNowCents } = accounting;
  const cashRequiredCents = terms.purchasePriceCents - terms.loanPrincipalCents + acquisitionDueNowCents;
  const minimumEquityCents = accounting.minimumEquityCents ?? cashRequiredCents;
  if (![landCents, buildingCents, acquisitionCostsCents, acquisitionDueNowCents].every(cents) ||
      !landCents || !buildingCents || !cents(cashRequiredCents) || !cents(minimumEquityCents) ||
      minimumEquityCents < cashRequiredCents ||
      !cents(landCents + buildingCents) || landCents + buildingCents !== terms.purchasePriceCents + acquisitionCostsCents) return null;
  return { facilityId: terms.facilityId, landCents, buildingCents, acquisitionCostsCents, acquisitionDueNowCents,
    cashRequiredCents, minimumEquityCents };
}

function acquisitionProofs(proofs, acceptedDay, day) {
  if (!proofs) return null;
  const documents = proofNames.map(name => proofs[name]);
  if (documents.some(doc => !doc || typeof doc.id !== 'string' || !doc.id.trim() ||
      doc.facilityId !== terms.facilityId || !validDay(doc.day) || doc.day < acceptedDay || doc.day > day) ||
      new Set(documents.map(doc => doc.id)).size !== documents.length) return null;
  const { notarial, priorityNotice, collateralAuthorization, collateral, handover } = proofs;
  if (notarial.purchasePriceCents !== terms.purchasePriceCents || priorityNotice.day < notarial.day ||
      collateralAuthorization.day < notarial.day || collateral.day < collateralAuthorization.day ||
      handover.day < priorityNotice.day || handover.day < collateral.day ||
      collateralAuthorization.loanId !== terms.loanId || collateralAuthorization.amountCents !== terms.collateralCents ||
      collateral.loanId !== terms.loanId || collateral.amountCents !== terms.collateralCents) return null;
  const result = Object.fromEntries(proofNames.map(name => [name, { id: proofs[name].id,
    facilityId: proofs[name].facilityId, day: proofs[name].day }]));
  result.notarial.purchasePriceCents = notarial.purchasePriceCents;
  result.collateralAuthorization.loanId = collateralAuthorization.loanId;
  result.collateralAuthorization.amountCents = collateralAuthorization.amountCents;
  result.collateral.loanId = collateral.loanId;
  result.collateral.amountCents = collateral.amountCents;
  return result;
}

export function propertyInstallmentDue(state, day) {
  const { loan } = state;
  if (!loan?.principalCents || !validDay(day) || loan.nextDueDay === null || day < loan.nextDueDay) return null;
  const interestCents = Math.round(loan.principalCents * monthlyRate);
  const principalCents = loan.monthsRemaining === 1 ? loan.principalCents :
    Math.min(loan.principalCents, loan.monthlyCents - interestCents);
  return { kind: 'property-installment', id: terms.loanId + ':' + (terms.termMonths - loan.monthsRemaining + 1),
    day, dueDay: loan.nextDueDay, loanId: terms.loanId, facilityId: terms.facilityId,
    principalCents, interestCents, amount: principalCents + interestCents };
}

export function propertyInstallmentFromJournal(purchaseDay, priorInstallments, day) {
  if (!validDay(purchaseDay) || !Array.isArray(priorInstallments) ||
      priorInstallments.length >= terms.termMonths) return null;
  let state = { loan: { principalCents: terms.loanPrincipalCents,
    monthsRemaining: terms.termMonths, monthlyCents,
    nextDueDay: monthEndInstallmentDay(purchaseDay, 0) } };
  for (const entry of priorInstallments) {
    const expected = propertyInstallmentDue(state, entry.day);
    if (!expected || entry.id !== expected.id || entry.principalCents !== expected.principalCents ||
        entry.interestCents !== expected.interestCents || entry.amount !== expected.amount) return null;
    const principalCents = state.loan.principalCents - expected.principalCents;
    state = { loan: { ...state.loan, principalCents,
      monthsRemaining: state.loan.monthsRemaining - 1,
      nextDueDay: principalCents ? monthEndInstallmentDay(expected.dueDay, 1) : null } };
  }
  return propertyInstallmentDue(state, day);
}

export function propertySaleBlock(state, facilityId) {
  if (facilityId !== terms.facilityId) return null;
  if (state.purchase && !state.ownership) return 'property_title_pending';
  return state.loan?.principalCents > 0 ? 'property_loan_outstanding' : null;
}

export function applyPropertyPurchase(state, action, day, input = {}) {
  const fail = error => ({ state, effect: null, error });
  const accept = (delta, effect = null) => ({ state: { ...state, ...delta, lastDay: day }, effect, error: null });
  if (!validDay(day) || (state.lastDay !== null && day < state.lastDay)) return fail('invalid_property_day');

  switch (action) {
    case 'request-loan':
      if (state.status !== 'available') return fail('property_loan_already_requested');
      return accept({ status: 'loan-requested', requestDay: day });
    case 'issue-loan-offer':
      if (state.status !== 'loan-requested') return fail('property_loan_request_missing');
      return accept({ status: 'loan-offered', offerDay: day });
    case 'accept-loan-offer':
      if (state.status !== 'loan-offered') return fail('property_loan_offer_missing');
      return accept({ status: 'loan-accepted', acceptanceDay: day });
    case 'complete-purchase': {
      if (state.status !== 'loan-accepted') return fail('property_loan_not_accepted');
      const accounting = acquisitionSnapshot(input.accounting);
      if (!accounting) return fail('property_acquisition_snapshot_invalid');
      const proofs = acquisitionProofs(input.proofs, state.acceptanceDay, day);
      if (!proofs) return fail('property_acquisition_proof_invalid');
      if (!isoDay(day).endsWith('-01') || proofs.handover.day !== day) return fail('property_handover_period_invalid');
      if (!cents(input.bankCents) || input.bankCents < accounting.minimumEquityCents) return fail('property_funds_insufficient');
      const nextDueDay = monthEndInstallmentDay(day, 0);
      if (nextDueDay === null) return fail('invalid_property_day');
      const purchase = { ...accounting, proofs, day, id: terms.id, loanId: terms.loanId,
        purchasePriceCents: terms.purchasePriceCents, loanPrincipalCents: terms.loanPrincipalCents };
      const loan = { id: terms.loanId, principalCents: terms.loanPrincipalCents, monthlyCents,
        annualRateBps: terms.annualRateBps, monthsRemaining: terms.termMonths, nextDueDay };
      return accept({ status: 'acquired', purchase, loan }, { ...purchase, kind: 'property-acquisition' });
    }
    case 'record-title': {
      if (state.status !== 'acquired' || state.ownership) return fail('property_acquisition_missing');
      const { conveyance, taxClearance, title } = input.proofs ?? {};
      const docs = [conveyance, taxClearance, title];
      if (docs.some(doc => !doc || typeof doc.id !== 'string' || !doc.id.trim() ||
          doc.facilityId !== terms.facilityId || !validDay(doc.day) || doc.day > day) ||
          new Set(docs.map(doc => doc.id)).size !== docs.length ||
          conveyance.day < state.purchase.proofs.notarial.day ||
          taxClearance.day < state.purchase.day || title.day < Math.max(conveyance.day, taxClearance.day)) {
        return fail('property_title_proof_invalid');
      }
      const ownership = { day, proofs: Object.fromEntries(['conveyance', 'taxClearance', 'title']
        .map(name => [name, { id: input.proofs[name].id, facilityId: terms.facilityId, day: input.proofs[name].day }])) };
      return accept({ ownership }, { kind: 'property-title', id: terms.id + ':title', day, facilityId: terms.facilityId });
    }
    case 'pay-installment': {
      const effect = propertyInstallmentDue(state, day);
      if (!effect) return fail('property_installment_not_due');
      if (!cents(input.bankCents) || input.bankCents < effect.amount) return fail('property_funds_insufficient');
      const principalCents = state.loan.principalCents - effect.principalCents;
      const nextDueDay = principalCents ? monthEndInstallmentDay(effect.dueDay, 1) : null;
      if (principalCents && nextDueDay === null) return fail('invalid_property_day');
      return accept({ loan: { ...state.loan, principalCents, nextDueDay,
        monthsRemaining: state.loan.monthsRemaining - 1 } }, effect);
    }
    default:
      return fail('invalid_property_action');
  }
}
