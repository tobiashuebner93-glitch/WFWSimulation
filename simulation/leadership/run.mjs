import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectTeam } from './team.mjs';
import { projectTraining } from './training.mjs';
import { projectLearning } from './learning.mjs';
import { projectQualityTeam } from './quality-team.mjs';
import { projectQualityTraining } from './quality-training.mjs';
import { projectQualityLearning } from './quality-learning.mjs';

const minimum = ['team', 'training', 'learning'];
const quality = ['qualityTeam', 'qualityTraining', 'qualityLearning'];

function project(events, withQuality) {
  if (!Array.isArray(events)) throw new TypeError('Spielvorgänge müssen als Liste vorliegen.');
  const domains = withQuality ? [...minimum, ...quality] : minimum;
  const streams = Object.fromEntries(domains.map(key => [key, []]));
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || typeof event.action !== 'string' ||
        !Object.hasOwn(streams, event.domain)) throw new TypeError('Ungültiger Spielvorgang.');
    streams[event.domain].push(event.action);
  }
  const training = projectTraining(streams.training);
  const { trainerMinutes, reservedMinutes } = training.outcome;
  const result = { team: projectTeam(streams.team, { trainingMinutes: trainerMinutes + reservedMinutes }), training,
    learning: projectLearning(streams.learning) };
  if (!withQuality) return result;
  const qualityTraining = projectQualityTraining(streams.qualityTraining);
  const trainingMinutes = qualityTraining.outcome.trainerMinutes + qualityTraining.outcome.reservedMinutes;
  return { ...result, qualityTraining, qualityTeam: projectQualityTeam(streams.qualityTeam, { trainingMinutes }),
    qualityLearning: projectQualityLearning(streams.qualityLearning) };
}

export const projectRun = events => project(events, true);
const caseId = 'V11-WERKSTATT-FUEHRUNG';
const contract = { caseId, rulesVersion: 'V11-TEAM-2', project: projectRun };
const legacy = { caseId, rulesVersion: 'V11-TEAM-1', project: events => project(events, false) };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export async function importRun(text) {
  const old = JSON.parse(text)?.rulesVersion === legacy.rulesVersion;
  const decoded = await decodeV5CaseSave(text, old ? legacy : contract);
  return old ? { ...decoded, projection: projectRun(decoded.events) } : decoded;
}
