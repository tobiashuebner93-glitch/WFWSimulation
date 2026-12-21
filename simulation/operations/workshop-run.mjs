import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { projectOperations } from './operations.mjs';
import { projectKnowledge, projectMethods } from './methods.mjs';
import { manufacturingPermission, projectLicenses, projectProduct } from './product.mjs';

import { projectOperationsQuality } from './operations-quality.mjs';
import { projectKnowledgeQuality, projectMethodsQuality, projectLearningChains } from './methods-quality.mjs';
import { projectProductQuality, projectLicensesQuality } from './product-quality.mjs';

const baseDomains = {
  operations: { title: 'Aufträge und Wochenplanung', project: projectOperations },
  knowledge: { title: 'Arbeitswissen', project: projectKnowledge },
  methods: { title: 'Managementmethoden', project: projectMethods },
  product: { title: 'Produktverbesserung', project: projectProduct },
  licenses: { title: 'Herstellungsrechte', project: projectLicenses },
};

const qualityDomains = {
  operationsQuality: { title: 'Betriebsvergleiche', project: projectOperationsQuality },
  knowledgeQuality: { title: 'IT und Dokumentation', project: projectKnowledgeQuality },
  methodsQuality: { title: 'Entscheidungen und Kontrolle', project: projectMethodsQuality },
  productQuality: { title: 'Verbesserungsprojekte', project: projectProductQuality },
  licensesQuality: { title: 'Lizenzverhandlungen', project: projectLicensesQuality },
  learningChains: { title: 'Vernetzte Praxisfälle', project: projectLearningChains },
};
export const domains = { ...baseDomains, ...qualityDomains };

function project(events, availableDomains) {
  if (!Array.isArray(events)) throw new TypeError('Der Betrieb benötigt eine Ereignisliste.');
  const histories = Object.fromEntries(Object.keys(availableDomains).map(id => [id, []]));
  const operationInputs = [];
  const views = Object.fromEntries(Object.entries(availableDomains).map(([id, domain]) => [id, domain.project([])]));
  let licenseState = views.licenses;
  const context = () => ({
    releasedInstructions: views.knowledge.releasedInstructions,
    learned: views.knowledge.learned,
    releaseRefs: views.knowledge.releaseRefs,
    licensed: manufacturingPermission({
      ...licenseState,
      week: Math.max(licenseState.week, views.operations.week),
    }, { units: 5 }).allowed,
    improvementReleased: views.product.released,
    selectedMeasure: views.methods.selectedMeasure,
  });
  const updateViews = () => {
    views.operations = projectOperations(histories.operations, { history: operationInputs, current: context() });
    const scheduledLot = histories.operations.includes('queue-licensed-lot');
    if (views.operations.week >= 2 && licenseState.week === 1) {
      histories.licenses.push('advance-license-week');
      licenseState = projectLicenses(histories.licenses);
      views.operations = projectOperations(histories.operations, { history: operationInputs, current: context() });
    }
    views.licenses = {
      ...licenseState,
      summary: [
        ...licenseState.summary,
        ...(scheduledLot ? ['Fünf lizenzierte Stück sind im Wochenauftrag gebunden. Ein zusätzliches Acht-Stück-Los überschreitet die Vertragsmenge.'] : []),
      ],
      actions: licenseState.actions.filter(({ id }) => !scheduledLot || id !== 'produce-licensed-batch'),
    };
  };
  updateViews();
  for (const event of events) {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(event, 'domain') ||
        !Object.hasOwn(event, 'action') || !Object.hasOwn(availableDomains, event.domain) ||
        typeof event.action !== 'string') throw new TypeError('Ungültiger Betriebsvorgang.');
    const { domain, action } = event;
    if (!views[domain].actions.some(option => option.id === action)) {
      throw new Error('Diese Entscheidung ist im aktuellen Vorgang nicht verfügbar.');
    }
    histories[domain].push(action);
    if (domain === 'operations') operationInputs.push(context());
    else if (domain === 'licenses') licenseState = projectLicenses(histories.licenses);
    else views[domain] = availableDomains[domain].project(histories[domain]);
    if (Object.hasOwn(baseDomains, domain)) updateViews();
  }
  return views;
}

export const projectWorkshop = events => project(events, domains);
const caseId = 'V7-BETRIEBLICHES-MANAGEMENT';
const contract = { caseId, rulesVersion: 'V7-WORKSHOP-2', project: projectWorkshop };
const legacyContract = { caseId, rulesVersion: 'V7-WORKSHOP-1', project: events => project(events, baseDomains) };
export const exportWorkshop = events => encodeV5CaseSave({ ...contract, events }, contract);
export async function importWorkshop(text) {
  const version = JSON.parse(text)?.rulesVersion;
  if (version !== legacyContract.rulesVersion) return decodeV5CaseSave(text, contract);
  const old = await decodeV5CaseSave(text, legacyContract);
  return { ...old, projection: projectWorkshop(old.events) };
}
