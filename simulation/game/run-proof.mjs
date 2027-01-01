import { fingerprintV4Json } from '../accounting/v4-run-save.js';
import { completeQuestions } from '../learning/catalog-questions.mjs';
import { publishedText, reviewedCatalog } from './run-text-015.mjs';

// The catalogue has no stable option IDs. Bind order, answer keys, effects and
// the actual wording, including numbers. Recheck only the unfrozen rows on reuse.
function questionFacts({ id, areaId, difficulty, competenceId, correct, correctOption, options }) {
  return [id, areaId, difficulty, competenceId, correct, correctOption, options];
}
const mutable = completeQuestions.filter(q => !Object.isFrozen(q) || !Object.isFrozen(q.options));
let stamp, digest;
function catalogDigest() {
  const current = JSON.stringify(mutable.map(questionFacts));
  if (!digest || stamp !== current) {
    stamp = current;
    digest = fingerprintV4Json(completeQuestions.map(questionFacts));
    digest.catch(() => { digest = undefined; });
  }
  return digest;
}

async function publishedProjection(state) {
  const { next, latest } = state.daily;
  const previous = next && publishedText[next.id];
  const answer = latest && publishedText[latest.id];
  let changed = false;
  const daily = { ...state.daily };
  if (previous?.nextHash) {
    if (await fingerprintV4Json(next) !== previous.nextHash) return null;
    daily.next = { ...next };
    for (const key of ['question', 'context', 'options']) {
      if (Object.hasOwn(previous, key)) {
        daily.next[key] = previous[key];
        changed = true;
      }
    }
  }
  if (answer?.explanationHash) {
    if (await fingerprintV4Json(latest.explanation) !== answer.explanationHash) return null;
    daily.latest = { ...latest, explanation: answer.explanation };
    changed = true;
  }
  const summary = state.finance.summary.map(line => {
    if (!line.startsWith('Monatsabschluss ') || !line.endsWith(' · Konten abgeglichen')) return line;
    changed = true;
    return line.slice(0, -' · Konten abgeglichen'.length) + ' · abgeglichen';
  });
  return changed ? { ...state, daily, finance: { ...state.finance, summary } } : null;
}

// A single reviewed rendering across the whole replay, never a mix of releases.
// Register future editorial revisions only after verifying their catalogue and
// providing a lossless mapping to the same reference. Unknown revisions stand alone.
export async function* runProofs(state) {
  const catalog = await catalogDigest();
  const published = catalog === reviewedCatalog ? await publishedProjection(state) : null;
  yield { version: 'RUN-1', catalog, state: published ?? state };
  if (catalog !== reviewedCatalog) return;
  yield state; // CP-1037, complete projection
  if (published) yield published; // 0.15, manifest 767c179c4bd5
}
