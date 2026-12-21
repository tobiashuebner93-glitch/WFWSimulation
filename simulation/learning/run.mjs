import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectCases, selectCaseLearningEvents } from './cases.mjs';
import { events as catalogEvents, selectedEventIds } from './catalog.mjs';
import { projectExam } from './exam.mjs';

import { projectStudy } from './study.mjs';

const learningEvents = selectCaseLearningEvents(catalogEvents, selectedEventIds);

export function projectRun(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Spielvorgänge müssen als Liste vorliegen.');
  const streams = { cases: [], exam: [], study: [], session: [] };
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(streams, event.domain) ||
        !Object.hasOwn(event, 'action')) throw new TypeError('Ungültiger Spielvorgang.');
    streams[event.domain].push(event.action);
  }
  const result = { cases: projectCases(streams.cases, { learningEvents, quality: true }), exam: projectExam(streams.exam) };
  if (streams.session.some(route => !['exam', 'cases', 'study', 'debrief'].includes(route))) {
    throw new RangeError('Ungültiger Wiedereinstieg.');
  }
  return { ...result, study: projectStudy(streams.study), resume: streams.session.at(-1) ?? null };
}

const contract = { caseId: 'V12-WERKSTATT-TRANSFER', rulesVersion: 'V12-CASE-2', project: projectRun };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export const importRun = text => decodeV5CaseSave(text, contract);
