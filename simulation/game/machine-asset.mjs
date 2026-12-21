import { caseProfile } from '../finance/finance.mjs';
import { isoDay, isWorkday, taxCents } from './profile.mjs';

const compact = caseProfile.machines.compact;
const netCents = compact.purchaseCents + compact.installationCents;
export const compactMill = Object.freeze({
  id: 'ANL-CNC-01',
  invoiceId: 'RE-ANL-CNC-01',
  label: 'Kompakte CNC-Fräse',
  netCents,
  vatCents: taxCents(netCents),
  grossCents: netCents + taxCents(netCents),
  usefulMonths: 84,
});

const optionNetCents = 800000;
export const compactMillLease = Object.freeze({
  months: 36, monthlyNetCents: 17422, installationNetCents: 40000,
  optionAsset: Object.freeze({ id: compactMill.id, invoiceId: 'RE-OPTION-CNC-01', label: compactMill.label,
    netCents: optionNetCents, vatCents: taxCents(optionNetCents), grossCents: optionNetCents + taxCents(optionNetCents),
    usefulMonths: 48 }),
});

function monthNumber(date) {
  return Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
}

export function machineDepreciation(asset, day) {
  if (!asset) return null;
  const date = isoDay(day);
  const elapsed = monthNumber(date) - monthNumber(isoDay(asset.day)) + 1;
  const profile = asset.invoiceId === compactMillLease.optionAsset.invoiceId || asset.id === compactMillLease.optionAsset.invoiceId ?
    compactMillLease.optionAsset : compactMill;
  if (elapsed < 1 || elapsed > profile.usefulMonths) return null;
  const accumulated = months => Math.round(profile.netCents * months / profile.usefulMonths);
  return { id: 'AFA-CNC:' + date.slice(0, 7), day, kind: 'machine-depreciation',
    amount: accumulated(elapsed) - accumulated(elapsed - 1), assetId: compactMill.id };
}

const installmentRate = 0.08 / 12;
const installmentMonths = 12;

function nextInstallmentDay(day) {
  const date = isoDay(day);
  let candidate = day + 1;
  while (isoDay(candidate).slice(0, 7) === date.slice(0, 7)) candidate++;
  const month = isoDay(candidate).slice(0, 7);
  while (isoDay(candidate + 1).slice(0, 7) === month) candidate++;
  while (!isWorkday(candidate)) candidate--;
  return candidate;
}

export function machineInstallmentQuote(bankCents, limitCents, drawnCents, day, grossCents = compactMill.grossCents) {
  const principalCents = grossCents - bankCents;
  const availableCents = Math.max(0, limitCents - drawnCents);
  if (principalCents <= 0 || principalCents > availableCents) return null;
  const monthlyCents = Math.max(1, Math.round(principalCents * installmentRate / (1 - (1 + installmentRate) ** -installmentMonths)));
  return { principalCents, monthlyCents, monthsRemaining: installmentMonths, nextDueDay: nextInstallmentDay(day) };
}

export function leasePeriods(day) {
  const base = new Date(isoDay(day) + 'T00:00:00Z');
  const opening = Date.parse(isoDay(0));
  return Array.from({ length: compactMillLease.months }, (_, index) => {
    const close = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + index + 1, 0));
    const closeDay = (close.getTime() - opening) / 86400000;
    let dueDay = closeDay;
    while (!isWorkday(dueDay)) dueDay++;
    return { day: closeDay, dueDay, period: isoDay(closeDay).slice(0, 7) };
  });
}

export function machineInstallmentDue(loan, day, bankCents) {
  if (!loan?.principalCents || day < loan.nextDueDay) return null;
  const interestCents = Math.round(loan.principalCents * installmentRate);
  const grossBalance = loan.principalCents + interestCents;
  const amount = loan.monthsRemaining === 1 ? grossBalance : Math.min(grossBalance, loan.monthlyCents);
  if (bankCents < amount) return { loan: { ...loan, overdueSince: loan.overdueSince ?? day, nextDueDay: day + 7 }, effect: null };
  return {
    loan: { ...loan, principalCents: grossBalance - amount,
      monthsRemaining: loan.monthsRemaining - 1, nextDueDay: nextInstallmentDay(day), overdueSince: null },
    effect: { id: 'RATE-CNC:' + (13 - loan.monthsRemaining), kind: 'machine-installment', day, amount,
      principalCents: amount - interestCents, assetId: compactMill.id },
  };
}
