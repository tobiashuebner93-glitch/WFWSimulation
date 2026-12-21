import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectLeadershipCycle } from './leadership-cycle.mjs';
import { organizationCases, projectOrganization } from './organization.mjs';
import { LEGAL_FORM_CASES, projectLegalForms } from './legal-forms.mjs';

const originalOrganizationIds = new Set(['organization', 'delegation', 'feedback', 'training']);
const originalFormIds = new Set(LEGAL_FORM_CASES.map(item => item.id));

function project(events, legacy) {
  const cases = legacy ? organizationCases.filter(item => originalOrganizationIds.has(item.id)) : organizationCases;
  const buffers = new Map([
    ['cycle', []], ['forms', []],
    ...cases.map(item => ['organization:' + item.id, []]),
  ]);
  for (const entry of events) {
    if (!entry || Object.keys(entry).length !== 2 || !Object.hasOwn(entry, 'domain') ||
      !Object.hasOwn(entry, 'event') || !buffers.has(entry.domain) ||
      !entry.event || typeof entry.event !== 'object' || Array.isArray(entry.event)) {
      throw new Error('Das Ereignis gehört zu keinem gültigen Vorgang dieses Spielstands.');
    }
    if (legacy && ((entry.domain === 'cycle' && entry.event.type === 'configure') ||
        (entry.domain === 'forms' && !originalFormIds.has(entry.event.caseId)))) {
      throw new Error('Das Ereignis gehört zu einer neueren V6-Regelversion.');
    }
    buffers.get(entry.domain).push(entry.event);
  }
  return {
    cycle: projectLeadershipCycle(buffers.get('cycle')),
    organization: Object.fromEntries(cases.map(item =>
      [item.id, projectOrganization(item.id, buffers.get('organization:' + item.id))])),
    forms: projectLegalForms(buffers.get('forms')),
  };
}

export const projectLeadershipRun = events => project(events, false);
const replay = { caseId: 'V6-UNTERNEHMENSFUEHRUNG', rulesVersion: 'V6-LEADERSHIP-2', project: projectLeadershipRun };
const legacyReplay = { ...replay, rulesVersion: 'V6-LEADERSHIP-1', project: events => project(events, true) };

export const exportLeadershipRun = events => encodeV5CaseSave({ ...replay, events }, replay);

export async function importLeadershipRun(text) {
  if (JSON.parse(text)?.rulesVersion === legacyReplay.rulesVersion) {
    const restored = await decodeV5CaseSave(text, legacyReplay);
    return { ...restored, projection: projectLeadershipRun(restored.events) };
  }
  return decodeV5CaseSave(text, replay);
}
