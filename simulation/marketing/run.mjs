import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectMarket } from './market.mjs';
import { projectLearning } from './learning.mjs';
import { projectLegal } from './legal.mjs';
import { projectInternational } from './international.mjs';

import { projectQualityMarket } from './quality-market.mjs';
import { projectQualityLegal } from './quality-legal.mjs';
import { projectQualityInternational } from './quality-international.mjs';
import { projectQualityLearning } from './quality-learning.mjs';

const quality = { qualityMarket: projectQualityMarket, qualityLegal: projectQualityLegal,
  qualityInternational: projectQualityInternational, qualityLearning: projectQualityLearning };
const minimum = { market: projectMarket, learning: projectLearning, legal: projectLegal, international: projectInternational };

function project(events, projectors) {
  if (!Array.isArray(events)) throw new TypeError('Spielvorgänge müssen als Liste vorliegen.');
  const streams = Object.fromEntries(Object.keys(projectors).map(key => [key, []]));
  const qualityPermissions = { contactSent: false, comparisonPublished: false };
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || typeof event.action !== 'string' ||
        !Object.hasOwn(projectors, event.domain)) throw new TypeError('Ungültiger Spielvorgang.');
    if (event.domain === 'qualityMarket') {
      if (event.action === 'send-contact-campaign' && !projectQualityLegal(streams.qualityLegal).clearance.targetedOutreach) {
        throw new Error('Direktwerbung für diesen Kontakt ist gesperrt.');
      }
      if (event.action === 'publish-comparison' && !projectQualityLegal(streams.qualityLegal).clearance.comparisonAdvertising) {
        throw new Error('Preisvergleich braucht zuerst einen überprüfbaren Rechtsbeleg.');
      }
    }
    if (event.domain === 'qualityMarket' && ['send-contact-campaign', 'publish-comparison'].includes(event.action)) {
      const key = event.action === 'send-contact-campaign' ? 'contactSent' : 'comparisonPublished';
      if (qualityPermissions[key]) throw new Error('Dieser Kampagnenvorgang ist bereits erfasst.');
      qualityPermissions[key] = true;
      continue;
    }
    streams[event.domain].push(event.action);
  }
  const result = Object.fromEntries(Object.entries(projectors).map(([domain, fn]) => [domain, fn(streams[domain])]));
  return Object.hasOwn(projectors, 'qualityMarket') ? { ...result, qualityPermissions } : result;
}

export const projectRun = events => project(events, { ...minimum, ...quality });
const caseId = 'V10-WERKSTATT-MARKETING';
const contract = { caseId, rulesVersion: 'V10-MARKET-2', project: projectRun };
const legacy = { caseId, rulesVersion: 'V10-MARKET-1', project: events => project(events, minimum) };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export async function importRun(text) {
  const old = JSON.parse(text)?.rulesVersion === legacy.rulesVersion;
  const decoded = await decodeV5CaseSave(text, old ? legacy : contract);
  return old ? { ...decoded, projection: projectRun(decoded.events) } : decoded;
}
