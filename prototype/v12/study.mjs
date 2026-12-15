import { completeQuestions } from './catalog-questions.mjs';

const modes = ['rotation', 'weakness', 'transfer'];
const tiers = ['basic', 'applied', 'transfer'];

export function projectStudy(events, questions = completeQuestions) {
  if (Array.isArray(events) && events.length === 0) return { active: null, latest: null, stats: {} };
  const subjects = [...new Set(questions.map(row => row.areaId))];
  const byId = new Map(questions.map(row => [row.id, row]));
  const tallies = new Map();
  const usedByPool = new Map();
  let active = null;
  let latest = null;

  function draw(event) {
    const { subject, tier, mode } = event;
    if (active || !modes.includes(mode) || (subject !== 'all' && !subjects.includes(subject)) ||
        (tier !== 'all' && !tiers.includes(tier)) || (mode === 'transfer' && tier !== 'all' && tier !== 'transfer')) {
      throw new RangeError('Diese Trainingsauswahl ist nicht verfügbar.');
    }
    const pool = questions.filter(row => (subject === 'all' || row.areaId === subject) &&
      (tier === 'all' || row.difficulty === tier) && (mode !== 'transfer' || row.difficulty === 'transfer'));
    if (!pool.length) throw new RangeError('Dieser Fragenpool ist leer.');
    const key = [subject, mode === 'transfer' ? 'transfer' : tier].join('|');
    const used = usedByPool.get(key) ?? new Set();
    if (pool.every(row => used.has(row.id))) used.clear();
    const available = pool.filter(row => !used.has(row.id));
    if (mode === 'weakness') {
      const rate = row => {
        const { wrong = 0, right = 0 } = tallies.get(row.competenceId) ?? {};
        return wrong ? wrong / (right + wrong) : 0;
      };
      available.sort((a, b) => rate(b) - rate(a));
    }
    if (mode === 'transfer') {
      const confidence = row => {
        const { wrong = 0, right = 0 } = tallies.get(row.competenceId) ?? {};
        return right - wrong;
      };
      available.sort((a, b) => confidence(b) - confidence(a));
    }
    const question = available[0];
    used.add(question.id);
    usedByPool.set(key, used);
    active = { questionId: question.id, subject, tier, mode };
    latest = null;
  }

  for (const event of events) {
    if (event?.type === 'draw' && Object.keys(event).length === 4) draw(event);
    else if (event?.type === 'answer' && Object.keys(event).length === 3 && active?.questionId === event.id) {
      const question = byId.get(event.id);
      if (!Number.isInteger(event.option) || event.option < 0 || event.option >= question.options.length) {
        throw new RangeError('Diese Lernantwort ist ungültig.');
      }
      const correct = event.option === question.correct;
      const stats = tallies.get(question.competenceId) ?? { right: 0, wrong: 0 };
      stats[correct ? 'right' : 'wrong']++;
      tallies.set(question.competenceId, stats);
      latest = { questionId: event.id, option: event.option, correct };
      active = null;
    } else throw new RangeError('Dieser Lernvorgang ist im aktuellen Stand nicht verfügbar.');
  }

  return { active, latest, stats: Object.fromEntries(tallies) };
}
