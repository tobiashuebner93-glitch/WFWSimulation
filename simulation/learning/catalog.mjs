import { organizationEvents } from './organization-events.mjs';
import { leadershipEvents } from './leadership-events.mjs';
import { financeEvents } from './finance-events.mjs';
import { legalEvents } from './legal-events.mjs';
import { marketingEvents } from './marketing-events.mjs';
import { marketAdaptations, leadershipAdaptations } from './catalog-adaptations.mjs';
import { V3_EVENT_CATALOG } from '../game/v3-event-catalog.js';
import { accountingEvents } from './catalog-accounting.mjs';
import { logisticsEvents } from './logistics-events.mjs';
import { managementEvents } from './catalog-management.mjs';
import { featuredEvents } from './catalog-featured.mjs';
import { catalogAreas, completeQuestions, regularQuestions } from './catalog-questions.mjs';
export { catalogAreas, completeQuestions, regularQuestions };

const tiers = Object.freeze(['basic', 'applied', 'transfer']);
const letters = 'ABCD';
const selectedExistingId = 'EVT-001';
const v3Difficulties = { 'Grundwissen.': 'basic', 'Aufbauwissen.': 'applied', 'Transferwissen.': 'transfer' };

function eventRecord(item) {
  const correct = letters.indexOf(item.correctOption);
  const target = item.effectMetric;
  return Object.freeze({
    ...item,
    contentReview: item.contentReview === 'pending-v12' ? 'reviewed-v12' : item.contentReview,
    options: Object.freeze(item.options),
    correct,
    effects: Object.freeze({
      correct: Object.freeze({ [target]: 0.1 }),
      incorrect: Object.freeze({ [target]: -0.1 }),
    }),
  });
}

function existingEvent(item) {
  return eventRecord({
    id: item.id,
    areaId: 'vwl-bwl',
    difficulty: v3Difficulties[item.difficulty],
    competenceId: item.competenceIds[0],
    context: item.context,
    question: item.question,
    options: [...letters].map(letter => item.options[letter]),
    correctOption: item.correctOption,
    explanation: item.explanation,
    companyEffect: item.companyEffect.replace(/^\*\*[^*]+\*\*\s*/, ''),
    source: item.sourceRefs + ' · docs/learning/t-0068-v3-ereignisfragen-katalog-entwurf.md',
    contentReview: 'existing-v3',
    effectMetric: 'reputation',
  });
}

const logisticsCompetencies = new Map([
  ['einkauf-beschaffung', ['Beschaffungsplanung', 'Bestelllose', 'Lieferantenbewertung', 'Einkauf und Termin', 'Nachbeschaffung', 'Bestellpriorität', 'Lieferquellen']],
  ['materialwirtschaft-lagerhaltung', ['Bestandsführung', 'Wareneingang', 'Losverfolgung', 'Zählverfahren', 'Lagerorganisation', 'Verderb und Qualität', 'Einlagerung', 'Ladeeinheiten', 'Kommissionierung', 'Bestandsumschlag', 'Kapitalbindung', 'Sicherheitsbestand', 'Umlagerung', 'Rückverfolgbarkeit', 'Lagerflächen', 'Bestandsklassifikation', 'Auslagerung', 'Bestandsreichweite']],
  ['wertschoepfungskette', ['Transportplanung', 'Verpackung', 'Retouren', 'Lieferfähigkeit', 'Terminabstimmung', 'Tourenabfolge', 'Transportübergabe', 'Versandavis', 'Transportmittelwahl', 'Verkehrswechsel', 'Dienstleistersteuerung', 'Liefertreffpunkt', 'Datenqualität', 'Rücklogistik', 'Versandkonsolidierung']],
  ['rationalisierung', ['Kanban', 'Betriebsfluss', 'Durchlaufzeit', 'Engpass und Reihenfolge', 'Fluss statt Auslastung', 'Losgrößen', 'Pull-Prinzip', 'Wertstrom']],
  ['recht', ['Zollvorbereitung']],
].flatMap(([id, names]) => names.map(name => [name, 'wfprv5-3-' + id])));

function logisticsEvent(item) {
  return eventRecord({
    ...item,
    difficulty: 'transfer',
    competenceId: logisticsCompetencies.get(item.competence),
    contentReview: 'pending-v12',
    effectMetric: 'reputation',
  });
}
export const events = Object.freeze([...V3_EVENT_CATALOG.map(existingEvent), ...[...featuredEvents, ...accountingEvents, ...managementEvents, ...marketingEvents, ...marketAdaptations, ...leadershipAdaptations, ...organizationEvents, ...leadershipEvents, ...financeEvents].map(eventRecord), ...logisticsEvents.map(logisticsEvent), ...legalEvents.map(item => eventRecord({ ...item, difficulty: 'transfer', contentReview: 'pending-v12', effectMetric: 'reputation' }))]);
export const selectedEventIds = Object.freeze([selectedExistingId, ...featuredEvents.map(item => item.id)]);
export const catalog = Object.freeze({ regular: completeQuestions, events });

export const catalogCoverage = Object.freeze(catalogAreas.map(({ id }) => {
  const regular = Object.fromEntries(tiers.map(tier => [tier, regularQuestions.filter(item => item.areaId === id && item.difficulty === tier).length]));
  const areaEvents = events.filter(item => item.areaId === id);
  return Object.freeze({
    areaId: id,
    regular: Object.freeze(regular),
    events: areaEvents.length,
    existingEvents: areaEvents.filter(item => item.contentReview === 'existing-v3').length,
    reviewedEvents: areaEvents.filter(item => item.contentReview === 'reviewed-v12').length,
    pendingEventReview: areaEvents.filter(item => item.contentReview === 'pending-v12').length,
    missingEvents: Math.max(50 - areaEvents.length, 0),
  });
}));
