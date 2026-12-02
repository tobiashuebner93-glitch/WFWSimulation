import { decodeV5CaseSave, encodeV5CaseSave } from '../v5/case-save.mjs';
import { projectTeam } from './team.mjs';
import { projectTraining } from './training.mjs';
import { projectLearning } from './learning.mjs';

const projectors = { team: projectTeam, training: projectTraining, learning: projectLearning };

export function projectRun(events) {
  if (!Array.isArray(events)) throw new TypeError('Spielvorgänge müssen als Liste vorliegen.');
  const streams = Object.fromEntries(Object.keys(projectors).map(key => [key, []]));
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || typeof event.action !== 'string' ||
        !Object.hasOwn(projectors, event.domain)) throw new TypeError('Ungültiger Spielvorgang.');
    streams[event.domain].push(event.action);
  }
  const training = projectTraining(streams.training);
  const { trainerMinutes, reservedMinutes } = training.outcome;
  return { team: projectTeam(streams.team, { trainingMinutes: trainerMinutes + reservedMinutes }), training,
    learning: projectLearning(streams.learning) };
}

const contract = { caseId: 'V11-WERKSTATT-FUEHRUNG', rulesVersion: 'V11-TEAM-1', project: projectRun };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export const importRun = text => decodeV5CaseSave(text, contract);
