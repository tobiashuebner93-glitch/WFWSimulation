import { decodeV5CaseSave, encodeV5CaseSave } from '../v5/case-save.mjs';
import { projectLeadershipCycle } from './leadership-cycle.mjs';
import { organizationCases, projectOrganization } from './organization.mjs';
import { projectLegalForms } from './legal-forms.mjs';

export function projectLeadershipRun(events) {
  const buffers = new Map([
    ['cycle', []], ['forms', []],
    ...organizationCases.map(item => ['organization:' + item.id, []]),
  ]);
  for (const entry of events) {
    if (!entry || Object.keys(entry).length !== 2 || !Object.hasOwn(entry, 'domain') ||
      !Object.hasOwn(entry, 'event') || !buffers.has(entry.domain) ||
      !entry.event || typeof entry.event !== 'object' || Array.isArray(entry.event)) {
      throw new Error('Das Ereignis gehört zu keinem gültigen Vorgang dieses Spielstands.');
    }
    buffers.get(entry.domain).push(entry.event);
  }
  return {
    cycle: projectLeadershipCycle(buffers.get('cycle')),
    organization: Object.fromEntries(organizationCases.map(item =>
      [item.id, projectOrganization(item.id, buffers.get('organization:' + item.id))])),
    forms: projectLegalForms(buffers.get('forms')),
  };
}

const replay = { caseId: 'V6-UNTERNEHMENSFUEHRUNG', rulesVersion: 'V6-LEADERSHIP-1', project: projectLeadershipRun };

export const exportLeadershipRun = events => encodeV5CaseSave({ ...replay, events }, replay);
export const importLeadershipRun = text => decodeV5CaseSave(text, replay);
