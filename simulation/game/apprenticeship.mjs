import { isoDay, isWorkday } from './profile.mjs';

const startYear = '2027';
export const apprenticeshipModel = Object.freeze({
  id: 'AZ-V13-01', name: 'Alex Schneider', occupation: 'Fachkraft für Metalltechnik · Zerspanungstechnik',
  termMonths: 24, probationMonths: 3, schoolWeekday: 3, firstYearGrossCents: 120_000,
  secondYearGrossCents: 130_000, supervisionMinutes: 60,
});

export function apprenticeshipMonth(contract, day) {
  const [year, month] = isoDay(day).split('-').map(Number);
  return (year - contract.startYear) * 12 + month - contract.startMonth + 1;
}

export function apprenticeshipOffer(day) {
  const [year, month, date] = isoDay(day).split('-');
  if (year !== startYear || date !== '01') return null;
  return { ...apprenticeshipModel, startYear: Number(year), startMonth: Number(month), startDay: day };
}

export function apprenticeDay(apprentice, day, canSupervise) {
  if (apprentice.status !== 'active' || !isWorkday(day) || apprenticeshipMonth(apprentice, day) > apprentice.termMonths) {
    return null;
  }
  const weekday = new Date(isoDay(day) + 'T00:00:00Z').getUTCDay();
  return weekday === apprentice.schoolWeekday ? 'school' : canSupervise ? 'practice' : 'blocked';
}

export function apprenticeshipWage(apprentice, day) {
  if (!apprentice || !isApprenticePayday(day)) return null;
  const month = apprenticeshipMonth(apprentice, day);
  if (month < 1 || month > apprentice.termMonths) return null;
  return {
    id: 'AZ-VERGUETUNG:' + isoDay(day).slice(0, 7), day, kind: 'operating-cost',
    category: 'apprentice-wage', amount: month <= 12 ? apprentice.firstYearGrossCents : apprentice.secondYearGrossCents,
    contractId: apprentice.id,
  };
}

export function isApprenticePayday(day) {
  if (!isWorkday(day)) return false;
  let next = day + 1;
  while (!isWorkday(next)) next++;
  return isoDay(day).slice(0, 7) !== isoDay(next).slice(0, 7);
}
