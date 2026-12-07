import { assessFormationCapital } from './formation-capital.mjs';
import { applyFinancialEffects, createLedger } from './ledger.mjs';

export const formationPrivateOpeningCents = 1500000;
const privateOffer = { id: 'GESELLSCHAFT-01-ANGEBOT-01', label: 'Gebrauchte Ständerbohrmaschine',
  seller: 'Privatanbieterin Leonie Berg', priceCents: 80000 };

const suffixes = { ug: 'UG (haftungsbeschränkt)', gmbh: 'GmbH' };

function text(value, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 120 || /[\u0000-\u001f]/u.test(value.trim())) {
    throw new RangeError(label + ' benötigt eine Angabe mit 1 bis 120 Zeichen.');
  }
  return value.trim();
}

export function recordFormation(previous, action, day) {
  if (action?.type === 'prepare' && !previous) {
    assessFormationCapital(action.form, action.capitalEuros, 0);
    return { id: 'GESELLSCHAFT-01', stage: 'prepared', form: action.form,
      firm: text(action.name, 'Firmenname') + ' ' + suffixes[action.form], seat: text(action.seat, 'Sitz'),
      businessPurpose: text(action.businessPurpose, 'Unternehmensgegenstand'), capitalEuros: action.capitalEuros,
      shareholderId: 'E01', managingDirectorId: 'E01', preparedDay: day };
  }
  if (action?.type === 'notarize' && previous?.stage === 'prepared') {
    return { ...previous, stage: 'notarized', notary: { day, reference: text(action.reference, 'Notarielle Urkunde') } };
  }
  if (action?.type === 'fund-contribution' && previous && !previous.transfer &&
      (previous.stage === 'notarized' || previous.contribution)) {
    const { paidCents } = action;
    const check = assessFormationCapital(previous.form, previous.capitalEuros, paidCents);
    if (check.missingCents) throw new RangeError('Die Einzahlung reicht für die Anmeldung nicht aus.');
    if (paidCents > formationPrivateOpeningCents) throw new RangeError('Das Privatkonto reicht für diese Gründungseinlage nicht aus.');
    if (previous.contribution && paidCents !== previous.contribution.paidCents) {
      throw new RangeError('Die Einzahlung muss dem bereits erfassten Belegbetrag entsprechen.');
    }
    const reference = previous.id + '-EINLAGE';
    return { ...previous, stage: previous.stage === 'notarized' ? 'contribution-documented' : previous.stage,
      contribution: previous.contribution ?? { day, reference, paidCents, outstandingCents: check.outstandingCents },
      transfer: { id: reference, day, amountCents: paidCents, payerId: previous.shareholderId, companyId: previous.id } };
  }
  if (action?.type === 'document-contribution' && previous?.stage === 'notarized') {
    const check = assessFormationCapital(previous.form, previous.capitalEuros, action.paidCents);
    if (check.missingCents) throw new RangeError('Der Einzahlungsnachweis reicht für die Anmeldung nicht aus.');
    return { ...previous, stage: 'contribution-documented',
      contribution: { day, reference: text(action.reference, 'Einzahlungsbeleg'), paidCents: action.paidCents,
        outstandingCents: check.outstandingCents } };
  }
  if (action?.type === 'submit-register' && previous?.stage === 'contribution-documented') {
    return { ...previous, stage: 'submitted', submission: { day, reference: text(action.reference, 'Anmeldebeleg') } };
  }
  if (action?.type === 'record-register' && previous?.stage === 'submitted') {
    return { ...previous, stage: 'registration-recorded', registration: { day, court: text(action.court, 'Registergericht'),
      number: text(action.number, 'Registernummer') } };
  }
  if (['request-private-offer', 'accept-private-offer'].includes(action?.type)) {
    if (!previous?.transfer || !previous?.registration) {
      throw new RangeError('Für den Gesellschaftseinkauf fehlen gebuchte Einlage oder Registerbeleg.');
    }
    if (action.actorId !== previous.managingDirectorId) {
      throw new RangeError('Für diesen Einkauf fehlt die Vertretungsbefugnis der Gesellschaft.');
    }
    if (action.type === 'request-private-offer' && !previous.purchaseOffer) {
      return { ...previous, purchaseOffer: { ...privateOffer, companyId: previous.id, day } };
    }
    const offer = previous.purchaseOffer;
    if (action.type === 'accept-private-offer' && offer?.id === action.offerId && !previous.purchase) {
      if (previous.transfer.amountCents < offer.priceCents) throw new RangeError('Die Gesellschaftsbank reicht für den Kauf nicht aus.');
      return { ...previous, purchase: { id: previous.id + '-KAUF-01', assetId: previous.id + '-MASCHINE-01',
        offerId: offer.id, companyId: previous.id, seller: offer.seller, buyerRepresentativeId: action.actorId,
        label: offer.label, priceCents: offer.priceCents, acceptedDay: day, handoverDay: day, paidDay: day } };
    }
    throw new RangeError('Das zugehörige Kaufangebot ist nicht verfügbar oder bereits ausgeführt.');
  }
  throw new RangeError('Der Gründungsnachweis ist in diesem Schritt noch nicht verfügbar oder bereits erfasst.');
}

export function formationFundingView(formation) {
  const { transfer } = formation;
  const amount = transfer.amountCents;
  const privateAccount = { openingCents: formationPrivateOpeningCents, balanceCents: formationPrivateOpeningCents - amount };
  let ledger = createLedger({ openingBankCents: amount, openingDay: transfer.day,
    openingDocumentId: transfer.id, entityId: formation.id });
  const purchase = formation.purchase;
  if (purchase) ledger = applyFinancialEffects(ledger, [{ id: purchase.id, entityId: purchase.companyId,
    kind: 'company-private-machine-purchase', assetId: purchase.assetId, day: purchase.paidDay, amount: purchase.priceCents }]);
  return { privateAccount,
    companyAccount: { entityId: formation.id, bankCents: ledger.balances.bank,
      paidCapitalCents: -ledger.balances.equity,
      nominalCapitalCents: formation.capitalEuros * 100,
      outstandingCapitalCents: formation.capitalEuros * 100 - amount,
      machineAssetsCents: ledger.balances.machineAssets,
      journal: ledger.journal } };
}
