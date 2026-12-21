import { isCustomerReceipt } from './receivables.mjs';
import { isoDay, openingBankCents } from './profile.mjs';

export const creditTestModel = Object.freeze({
  id: 'V13-DISPO-SZENARIO-1',
  label: 'Synthetisches V13-Prüfprofil, angelehnt an die V4-Dispoannahmen',
  references: ['D-0123', 'D-0124', 'D-0125', 'D-0126', 'D-0177', 'D-0191', 'D-0193'],
  spreadBps: 550,
  limitPercent: 10,
  dayCount: 'Actual/365',
});

const denominator = 365n * 10000n;
const isAmount = cents => Number.isSafeInteger(cents) && cents >= 0;
const isPositive = cents => isAmount(cents) && cents > 0;
const isId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_.:/-]{0,135}$/i.test(value);

function fail(message) {
  throw new RangeError(message);
}
function requireOpenDay(credit, day) {
  if (day !== credit.lastAccruedDay + 1) fail('Dispoereignis benötigt den noch offenen aktuellen Betriebstag.');
  return isoDay(day);
}
function limitFor(balanceSheetCents) {
  if (!isAmount(balanceSheetCents)) fail('Der Disporahmen benötigt eine belegte nichtnegative Bilanzsumme.');
  return Math.floor(balanceSheetCents / 10);
}
function scheduleFor(rows) {
  if (!Array.isArray(rows)) fail('Ein MRO-Szenario benötigt eine geordnete Liste von Zinsbelegen.');
  let previous = -1;
  return rows.map(({ fromDay, mroBps, source }) => {
    isoDay(fromDay);
    if (fromDay <= previous || (mroBps !== null && (!Number.isSafeInteger(mroBps) || !Number.isSafeInteger(mroBps + creditTestModel.spreadBps))) ||
        typeof source !== 'string' || !source.trim()) {
      fail('MRO-Zinsbeleg benötigt eindeutigen Wirktag, Basispunkte oder offenen Wert und Herkunft.');
    }
    previous = fromDay;
    return { fromDay, mroBps, source };
  });
}
function rateAt(schedule, day) {
  return schedule.findLast(row => row.fromDay <= day);
}
function centsFromNumerator(numerator) {
  const magnitude = numerator < 0n ? -numerator : numerator;
  const unsigned = (magnitude + denominator / 2n) / denominator;
  const cents = Number(numerator < 0n ? -unsigned : unsigned);
  if (!Number.isSafeInteger(cents)) fail('Zinsbetrag überschreitet den exakten Centbereich.');
  return cents;
}
function quarterOf(date) {
  return Number(date.slice(0, 4)) * 4 + Math.floor((Number(date.slice(5, 7)) - 1) / 3);
}
function quarterStart(date) {
  return ['01-01', '04-01', '07-01', '10-01'].includes(date.slice(5));
}
function requireCurrentLimit(credit, date) {
  if (quarterOf(date) !== quarterOf(isoDay(credit.limitDay))) fail('Vor Dispoziehung oder Zinsabgrenzung fehlt der neue Quartalsrahmen.');
}

export function createCredit({ openingBalanceSheetCents = openingBankCents, mroSchedule = [] } = {}) {
  const limitCents = limitFor(openingBalanceSheetCents);
  return {
    profileId: creditTestModel.id, principalCents: 0, limitCents, limitDay: 0,
    limitEvidence: [{ day: 0, basisPeriod: 'opening', balanceSheetCents: openingBalanceSheetCents, limitCents }],
    mroSchedule: scheduleFor(mroSchedule), lastAccruedDay: -1,
    activeMonth: null, months: [], draws: {}, receipts: {},
  };
}

export function addCreditRate(credit, day, mroBps, source) {
  requireOpenDay(credit, day);
  if (credit.mroSchedule.at(-1)?.mroBps === mroBps) return credit;
  return { ...credit, mroSchedule: scheduleFor([...credit.mroSchedule, { fromDay: day, mroBps, source }]) };
}

export function refreshCreditLimit(credit, day, { priorClosingPeriod, balanceSheetCents } = {}) {
  const date = requireOpenDay(credit, day);
  if (day === 0 || !quarterStart(date) || quarterOf(date) !== quarterOf(isoDay(credit.limitDay)) + 1) {
    fail('Disporahmen wird einmal je Folgequartal am ersten Kalendertag aktualisiert.');
  }
  const expectedPeriod = isoDay(day - 1).slice(0, 7);
  if (priorClosingPeriod !== expectedPeriod || credit.months.at(-1)?.period !== expectedPeriod) {
    fail('Quartalsrahmen benötigt den Abschluss des unmittelbar vorherigen Quartals.');
  }
  const limitCents = limitFor(balanceSheetCents);
  return { ...credit, limitCents, limitDay: day,
    limitEvidence: [...credit.limitEvidence, { day, basisPeriod: expectedPeriod, balanceSheetCents, limitCents }] };
}

export function drawCredit(credit, { id, day, bankCents, invoiceId, orderId, invoiceGrossCents, dueDay, requestedCents, otherDebtCents = 0 } = {}) {
  const date = requireOpenDay(credit, day);
  requireCurrentLimit(credit, date);
  if (!isId(id) || !isId(invoiceId) || !isId(orderId) || !isAmount(bankCents) || !isPositive(invoiceGrossCents) ||
      !isAmount(dueDay) || day !== dueDay) fail('Manueller Dispoabruf benötigt eine am Betriebstag fällige offene Lieferantenrechnung.');
  if (Object.hasOwn(credit.draws, invoiceId) || Object.values(credit.draws).some(row => row.id === id)) {
    fail('Dispoabruf für diese Rechnung oder Belegkennung wurde bereits erfasst.');
  }
  const shortfall = invoiceGrossCents - bankCents;
  if (shortfall <= 0 || requestedCents !== shortfall) fail('Manueller Dispoabruf ist nur in Höhe des genauen positiven Fehlbetrags möglich.');
  if (!isAmount(otherDebtCents) || shortfall > Math.max(0, credit.limitCents - credit.principalCents - otherDebtCents)) fail('Verfügbarer Disporahmen reicht für die Vollzahlung nicht aus.');
  const effect = { id, kind: 'credit-draw', amount: shortfall, orderId, invoiceId, day };
  return {
    credit: { ...credit, principalCents: credit.principalCents + shortfall,
      draws: { ...credit.draws, [invoiceId]: { id, day, amount: shortfall } } },
    effect,
  };
}

export function repayCredit(credit, receipt, { replayOwnedCredit = false } = {}) {
  if (!isCustomerReceipt(receipt?.kind) || !isId(receipt.id) || !isId(receipt.orderId) ||
      !isId(receipt.invoiceId) || !isPositive(receipt.amount)) fail('Automatische Rückführung benötigt einen belegten Kundeneingang.');
  requireOpenDay(credit, receipt.day);
  if (Object.hasOwn(credit.receipts, receipt.id)) fail('Kundeneingang wurde für die Rückführung bereits verarbeitet.');
  const amount = Math.min(credit.principalCents, receipt.amount);
  const next = replayOwnedCredit ? credit : { ...credit, receipts: { ...credit.receipts } };
  next.principalCents -= amount;
  next.receipts[receipt.id] = amount;
  const effect = amount ? { id: 'credit-repay:' + receipt.id, kind: 'credit-repayment', amount,
    orderId: receipt.orderId, invoiceId: receipt.invoiceId, receiptId: receipt.id, day: receipt.day } : null;
  return { credit: next, effect };
}

export function accrueCreditDay(credit, day, { replayOwnedCredit = false } = {}) {
  const date = requireOpenDay(credit, day);
  requireCurrentLimit(credit, date);
  const period = date.slice(0, 7);
  if (credit.activeMonth && credit.activeMonth.period !== period) fail('Der frühere Dispozinsmonat muss zuerst abgeschlossen werden.');
  const current = credit.activeMonth ?? { period, numerator: '0', missingDays: [], accruals: [] };
  if (replayOwnedCredit && credit.principalCents === 0) {
    credit.lastAccruedDay = day;
    credit.activeMonth = current;
    return credit;
  }
  const rate = rateAt(credit.mroSchedule, day);
  const missing = credit.principalCents > 0 && (rate?.mroBps === null || rate === undefined);
  const rateBps = rate?.mroBps === null || rate === undefined ? null : rate.mroBps + creditTestModel.spreadBps;
  const numerator = rateBps === null ? 0n : BigInt(credit.principalCents) * BigInt(rateBps);
  const addEvidence = credit.principalCents > 0;
  return {
    ...credit, lastAccruedDay: day, activeMonth: {
      period, numerator: (BigInt(current.numerator) + numerator).toString(),
      missingDays: missing ? [...current.missingDays, day] : current.missingDays,
      accruals: addEvidence ? [...current.accruals, { day, principalCents: credit.principalCents, rateBps,
        source: rate?.source ?? null, numerator: missing ? null : numerator.toString() }] : current.accruals,
    },
  };
}

export function closeCreditMonth(credit, day, bankCents) {
  const date = isoDay(day);
  const period = date.slice(0, 7);
  const current = credit.activeMonth;
  if (!isAmount(bankCents) || credit.lastAccruedDay !== day || current?.period !== period ||
      isoDay(day + 1).slice(0, 7) === period || credit.months.at(-1)?.period === period) {
    fail('Dispozinsabschluss benötigt den abgegrenzten letzten Tag des offenen Monats und belegte Bankmittel.');
  }
  const cents = current.missingDays.length ? null : centsFromNumerator(BigInt(current.numerator));
  const status = cents === null ? 'PENDING' : cents > bankCents ? 'UNFUNDED' : 'CLOSED';
  const effect = status === 'CLOSED' && cents ? {
    id: 'credit-interest:' + period, kind: cents > 0 ? 'credit-interest-charge' : 'credit-interest-credit',
    amount: Math.abs(cents), orderId: null, day, period,
  } : null;
  const record = {
    ...current, status, closingDay: day, interestCents: cents, effectId: effect?.id ?? null,
    ...(status === 'UNFUNDED' ? { cashShortfallCents: cents - bankCents } : {}),
  };
  return { credit: { ...credit, activeMonth: null, months: [...credit.months, record] }, effect };
}

export function creditView(credit) {
  const rate = rateAt(credit.mroSchedule, credit.lastAccruedDay + 1);
  return {
    annualRateBps: rate?.mroBps == null ? null : rate.mroBps + creditTestModel.spreadBps,
    ...creditTestModel,
    principalCents: credit.principalCents,
    limitCents: credit.limitCents,
    availableCents: Math.max(0, credit.limitCents - credit.principalCents),
    overLimitCents: Math.max(0, credit.principalCents - credit.limitCents),
    lastClose: credit.months.at(-1) ?? null,
    pendingRateDays: credit.activeMonth?.missingDays.length ?? 0,
    limitEvidence: credit.limitEvidence,
  };
}
