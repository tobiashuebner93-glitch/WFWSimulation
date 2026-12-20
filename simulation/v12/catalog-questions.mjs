import { qualityQuestions } from './catalog-quality.mjs';
import { WBQ_AREAS, WBQ_ITEMS, WBQ_SOURCES } from '../learning-wbq.js';
import { areas as HSQ_AREAS, hsqQuestions } from '../learning-hsq.js';
import { SUPPLEMENTAL_ITEMS } from '../learning-supplemental.js';
import { coreDifficultyById } from './catalog-difficulty.mjs';

const areaIds = Object.freeze({
  'wbq-volks-und-betriebswirtschaft': 'vwl-bwl',
  'wbq-rechnungswesen': 'rechnungswesen',
  'wbq-recht-und-steuern': 'recht-steuern',
  'wbq-unternehmensfuehrung': 'unternehmensfuehrung',
  'hsq-betriebliches-management': 'betriebliches-management',
  'hsq-investition-finanzierung-rechnungswesen-controlling': 'investition-finanzierung-controlling',
  'hsq-logistik': 'logistik',
  'hsq-marketing-vertrieb': 'marketing-vertrieb',
  'hsq-fuehrung-zusammenarbeit': 'fuehrung-zusammenarbeit',
});

export const catalogAreas = Object.freeze([...WBQ_AREAS, ...HSQ_AREAS].map(area => Object.freeze({
  id: areaIds[area.id],
  label: area.name || area.title,
})));

const letters = 'ABCD';
const wbqSources = new Map(WBQ_SOURCES.map(source => [source.id, source.url]));

function questionRecord(item) {
  const links = item.sourceRef.split(';').map(id => wbqSources.get(id.trim())).filter(Boolean);
  return Object.freeze({
    id: item.id,
    areaId: areaIds[item.areaId],
    difficulty: item.difficulty ?? coreDifficultyById.get(item.id),
    competenceId: item.competenceId,
    context: item.scenario,
    question: item.question,
    options: Object.freeze([...item.options]),
    correct: letters.indexOf(item.correctOption),
    correctOption: item.correctOption,
    explanation: item.explanation,
    companyEffect: item.companyEffect,
    source: links.length ? links.join(' · ') : item.sourceRef,
    sourceRef: item.sourceRef,
    contentReview: 'accepted-v2',
  });
}

export const regularQuestions = Object.freeze([...WBQ_ITEMS, ...hsqQuestions, ...SUPPLEMENTAL_ITEMS].map(questionRecord));
export const completeQuestions = Object.freeze([...regularQuestions, ...qualityQuestions]);
