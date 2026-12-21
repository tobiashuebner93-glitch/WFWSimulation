import { completeQuestions, catalogAreas } from '../learning/catalog-questions.mjs';

export const dailyQuestionLimit = 5;
const tiers = ['basic', 'applied', 'transfer'];
const byId = new Map(completeQuestions.map(question => [question.id, question]));
const pools = catalogAreas.map(area => tiers.map(tier => completeQuestions
  .filter(question => question.areaId === area.id && question.difficulty === tier)));
const reviewDelay = correct => correct ? 7 : 1;

export function nextDailyQuestion(day, history) {
  const today = history.filter(answer => answer.day === day);
  if (today.length >= dailyQuestionLimit) return null;
  const last = new Map(history.map(answer => [answer.id, answer]));
  const answeredToday = new Set(today.map(answer => answer.id));
  const triedAreas = new Set(today.map(answer => byId.get(answer.id).areaId));
  const due = [...last.values()].filter(answer => !answeredToday.has(answer.id) &&
    answer.day + reviewDelay(answer.correct) <= day)
    .sort((a, b) => Number(a.correct) - Number(b.correct) || a.day - b.day || a.id.localeCompare(b.id))
    .map(answer => byId.get(answer.id)).find(question => !triedAreas.has(question.areaId));
  if (due) return due;

  for (let offset = 0; offset < pools.length; offset++) {
    const area = (day + today.length + offset) % pools.length;
    if (triedAreas.has(catalogAreas[area].id)) continue;
    const pool = pools[area][(day + today.length) % tiers.length];
    const start = (day + area) % pool.length;
    for (let n = 0; n < pool.length; n++) {
      const item = pool[(start + n) % pool.length];
      if (!last.has(item.id)) return item;
    }
  }
  return completeQuestions.find(question => !answeredToday.has(question.id) && !triedAreas.has(question.areaId)) ?? null;
}
