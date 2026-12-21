import { TEMP_AGENCIES, TEMP_AGENCY_OFFERS } from '../management/temp-agencies.js';
import { isoDay, isWorkday } from './profile.mjs';

const maxPlacementDays = 540;

export function agencyOffers(people, day) {
  return TEMP_AGENCIES.flatMap(agency => {
    const terms = TEMP_AGENCY_OFFERS.find(option => option.id === agency.id);
    const worker = agency.pool.find(candidate => {
      if (!candidate.skill.includes('PREP') && !candidate.skill.includes('PACK')) return false;
      const previous = people.filter(person => person.agency?.identity === candidate.workerIdentityId);
      return !previous.some(person => person.agency.lastDay >= day) &&
        previous.reduce((total, person) => total + Math.max(0, person.agency.lastDay - person.hiredDay + 1), 0) < maxPlacementDays;
    });
    if (!worker) return [];
    return [{ id: agency.id, name: agency.name, profile: terms.label, baseCents: terms.monthlyBaseFee * 100,
      hourlyCents: terms.hourlyRate * 100, worker }];
  });
}

export function assignAgencyPerson(people, agencyId, day) {
  const offer = agencyOffers(people, day).find(row => row.id === agencyId);
  if (!offer) throw new RangeError('Aus diesem Agenturpool steht keine geeignete Kraft zur Verfügung.');
  const { worker: { name, motivation, workerIdentityId, skill } } = offer;
  let start = day + 1;
  while (!isWorkday(start)) start++;
  const previous = people.filter(person => person.agency?.identity === workerIdentityId);
  const worked = previous.reduce((total, person) => total + Math.max(0, person.agency.lastDay - person.hiredDay + 1), 0);
  const id = 'TZ-' + offer.id + '-' + (people.filter(person => person.agency).length + 1);
  return { id, name, motivation, dailyMinutes: 480, laborRateCents: 0, hiredDay: start,
    skills: [...(skill.includes('PREP') ? ['receiving'] : []), ...(skill.includes('PACK') ? ['shipping'] : [])],
    agency: { name: offer.name, identity: workerIdentityId, baseCents: offer.baseCents, hourlyCents: offer.hourlyCents,
      documentedDay: day, lastDay: start + maxPlacementDays - worked - 1 } };
}

export function agencyMonthlyCosts(people, day) {
  const period = isoDay(day).slice(0, 7);
  const firstDay = day - Number(isoDay(day).slice(-2)) + 1;
  return people.filter(person => person.agency).flatMap(person => {
    const { agency } = person;
    let activeDays = 0;
    for (let cursor = Math.max(firstDay, person.hiredDay); cursor <= Math.min(day, agency.lastDay); cursor++) {
      if (isWorkday(cursor)) activeDays++;
    }
    return activeDays ? [{ id: 'AGENTUR:' + person.id + ':' + period, day, kind: 'operating-cost', category: 'agency',
      amount: agency.baseCents + activeDays * 8 * agency.hourlyCents }] : [];
  });
}
