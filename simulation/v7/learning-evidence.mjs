import { projectWorkshop } from './workshop-run.mjs';

const path = (domain, ...actions) => actions.map(action => ({ domain, action }));
const references = {
  operations: [
    ...path('knowledge', 'draft-setup', 'release-setup', 'draft-inspection', 'release-inspection'),
    ...path('operations', 'reserve-cover', 'plan-due-date', 'safety-release', 'execute-week',
      'rework-first-lot', 'close-week', 'focus-backlog', 'plan-due-date', 'execute-week', 'close-week'),
  ],
  knowledge: path('knowledge', 'check-outdated', 'draft-setup', 'release-setup', 'draft-inspection',
    'release-inspection', 'apply-instructions', 'record-lesson', 'reuse-lesson'),
  methods: path('methods', 'prioritize-deadline', 'collect-checklist', 'collect-buffer', 'collect-batch',
    'weigh-proof', 'choose-checklist'),
  knowledgeQuality: path('knowledgeQuality', 'try-files', 'access', 'version', 'search', 'resume', 'complete',
    'try-managed', 'access', 'version', 'search', 'resume', 'complete'),
  methodsQuality: path('methodsQuality', 'open-rush', 'weight-delivery', 'compare-quality', 'choose-buffer',
    'test-control', 'justify-retain', 'open-defects', 'weight-quality', 'compare-delivery', 'choose-checklist',
    'test-control', 'justify-reconsider'),
  learningChains: path('learningChains', 'open-drift', 'apply-1', 'apply-2'),
};
const examples = new Map();

export function learningEvidence(domain, id) {
  if (!Object.hasOwn(references, domain)) return undefined;
  if (!examples.has(domain)) examples.set(domain, projectWorkshop(references[domain])[domain].evidence);
  return examples.get(domain).find(row => row.id === id);
}
