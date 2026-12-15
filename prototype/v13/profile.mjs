export const simTaxBasisPoints = 1900;
export const paymentTermDays = 14;
export const extendedPaymentTermDays = 30;
export const openingBankCents = 1_000_000;
export const startDate = '2027-01-01';
const oneDay = 86_400_000;
const opening = Date.parse(startDate + 'T00:00:00Z');
const openingWeekday = new Date(opening).getUTCDay();
// Replays reuse nearby days. A fixed-size cache keeps long runs bounded.
const isoDayCacheSize = 512;
const cachedDays = new Int32Array(isoDayCacheSize).fill(-1);
const cachedDates = new Array(isoDayCacheSize);

function validateDay(day) {
  if (!Number.isSafeInteger(day) || day < 0 || day > 365_000) throw new RangeError('Ungültiger Betriebstag.');
}

export function isoDay(day) {
  validateDay(day);
  const slot = day % isoDayCacheSize;
  if (cachedDays[slot] === day) return cachedDates[slot];
  const date = new Date(opening + oneDay * day).toISOString().slice(0, 10);
  cachedDays[slot] = day;
  cachedDates[slot] = date;
  return date;
}
export function dueDay(anchor, days = paymentTermDays) {
  if (days !== paymentTermDays && days !== extendedPaymentTermDays) throw new RangeError('Ungültiges Zahlungsziel.');
  let day = anchor + days - 1;
  while (!isWorkday(day)) day++;
  return day;
}
export function isWorkday(day) {
  validateDay(day);
  const weekday = (openingWeekday + day) % 7;
  return weekday > 0 && weekday < 6;
}
// The relevant mobile holidays for monthly Munich VAT deadlines come from Easter.
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const h = (19 * a + b - d - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const serial = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(serial / 31) - 1, serial % 31 + 1);
}

const munichFixedHolidays = new Set(['01-01', '01-06', '05-01', '08-15', '10-03', '11-01', '12-25', '12-26']);

export function nextMunichTaxBusinessDate(isoDate) {
  let date = Date.parse(isoDate + 'T00:00:00Z');
  for (;;) {
    const candidate = new Date(date);
    const text = candidate.toISOString().slice(0, 10);
    const easterOffset = (date - easterSunday(candidate.getUTCFullYear())) / oneDay;
    if (![0, 6].includes(candidate.getUTCDay()) && !munichFixedHolidays.has(text.slice(5)) &&
        ![-2, 1, 39, 50, 60].includes(easterOffset)) return text;
    date += oneDay;
  }
}

export function vatDueDate(period) {
  const [year, month] = period.split('-').map(Number);
  let date = Date.UTC(year, month, 10);
  const easter = easterSunday(new Date(date).getUTCFullYear());
  const holidays = new Set([-2, 1, 39, 50, 60].map(offset => easter + offset * oneDay));
  while ([0, 6].includes(new Date(date).getUTCDay()) || holidays.has(date)) date += oneDay;
  return new Date(date).toISOString().slice(0, 10);
}

export function taxCents(net) {
  if (!Number.isSafeInteger(net) || net < 0) throw new RangeError('Ungültiger Nettobetrag.');
  return Number((BigInt(net) * BigInt(simTaxBasisPoints) + 5000n) / 10000n);
}
