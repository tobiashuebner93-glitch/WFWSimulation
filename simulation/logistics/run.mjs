import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectLogistics } from './logistics.mjs';
import { projectLearning } from './learning.mjs';
import { projectQualityLogistics } from './quality-logistics.mjs';
import { projectQualityLearning } from './learning-quality.mjs';
import { projectLegalQuality } from './legal-quality.mjs';

const minimum = { operation: projectLogistics, learning: projectLearning };
const quality = { qualityOperation: projectQualityLogistics, qualityLearning: projectQualityLearning, qualityLegal: projectLegalQuality };

function project(events, domains) {
  const streams = Object.fromEntries(Object.keys(domains).map(id => [id, []]));
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || typeof event.action !== 'string' ||
        !Object.hasOwn(domains, event.domain)) throw new TypeError('Ungültiger Spielvorgang.');
    streams[event.domain].push(event.action);
  }
  return Object.fromEntries(Object.entries(domains).map(([id, projector]) => [id, projector(streams[id])]));
}

export const projectRun = events => project(events, { ...minimum, ...quality });
export const previewQuality = () => project([], quality);
const caseId = 'V9-WERKSTATT-LOGISTIK';
const contract = { caseId, rulesVersion: 'V9-LOGISTICS-2', project: projectRun };
const legacy = { caseId, rulesVersion: 'V9-LOGISTICS-1', project: events => project(events, minimum) };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export async function importRun(text) {
  const old = JSON.parse(text)?.rulesVersion === legacy.rulesVersion;
  const decoded = await decodeV5CaseSave(text, old ? legacy : contract);
  return old ? { ...decoded, projection: projectRun(decoded.events) } : decoded;
}
