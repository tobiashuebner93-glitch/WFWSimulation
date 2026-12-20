import { compareInvestmentQuality, rollingFinancePlan, compareFinancingQuality } from './finance-quality.mjs';
import { projectAccountingQuality } from './accounting-quality.mjs';
import { projectQualityLearning } from './learning-quality.mjs';
import { compareControl, measures } from './control-quality.mjs';

export const qualityDefaults = {
  machine: 'compact', scenario: 'base', financing: 'loan', contractVariant: 'standard',
  delayedReceipts: false, extraCosts: false,
};

const check = (condition, message) => { if (!condition) throw new Error(message); };
const fields = (event, ...names) => check(Object.keys(event).length === names.length + 1 &&
  names.every(key => Object.hasOwn(event, key)), 'Die Entscheidung enthält ungültige Felder.');

export function projectQuality(events, base) {
  let quote = qualityDefaults;
  let accepted = false;
  let elapsed = 0;
  let measure = 'none';
  let effectiveMonth = 2;
  let disposeMonth = null;
  let securityRelease = false;
  let planningMonth = 1;
  let comparison = 'stress';
  const learningEvents = [];
  const choices = [];
  const corrections = [];
  const assumptions = base.assumptions ?? { quantity: 120, years: 5, discountBp: 800 };
  const makePlan = (changes = {}) => rollingFinancePlan({ ...assumptions, ...quote, startMonth: 1, measure, effectiveMonth, ...changes });
  for (const event of events) {
    switch (event.type) {
      case 'quality-quote': {
        fields(event, 'machine', 'scenario', 'contractVariant', 'delayedReceipts', 'extraCosts');
        check(!accepted && ['compact', 'cnc', 'automation'].includes(event.machine) && ['base', 'chance', 'stress'].includes(event.scenario) &&
          ['standard', 'flex'].includes(event.contractVariant) && typeof event.delayedReceipts === 'boolean' &&
          typeof event.extraCosts === 'boolean', 'Wähle ein gültiges Angebot vor der Beauftragung.');
        const { type, ...options } = event;
        quote = { ...qualityDefaults, ...options };
        break;
      }
      case 'quality-accept': {
        fields(event);
        const plan = makePlan();
        check(!accepted && plan.eligible, 'Die Kapitaldienst- oder Liquiditätsprüfung lässt den Kauf nicht zu.');
        accepted = true;
        choices.push('Kauf angenommen · ' + quote.contractVariant + ' · ' + quote.scenario);
        break;
      }
      case 'quality-decline':
        fields(event);
        check(!accepted && !makePlan().eligible, 'Eine Ablehnung wegen Unterdeckung setzt einen nicht tragfähigen Plan voraus.');
        check(choices.at(-1) !== 'Kein Kauf · Finanzierungsbedarf ungedeckt', 'Ablehnung bereits dokumentiert.');
        choices.push('Kein Kauf · Finanzierungsbedarf ungedeckt');
        break;
      case 'quality-close':
        fields(event, 'month');
        check(accepted && elapsed < 12 && event.month === elapsed + 1, 'Nur der unmittelbar folgende offene Monat kann gebucht werden.');
        elapsed++;
        break;
      case 'quality-measure':
        fields(event, 'measure', 'month');
        check(accepted && elapsed > 0 && elapsed < 12 && measure === 'none' && Object.hasOwn(measures, event.measure) &&
          event.month === elapsed + 1, 'Die Betriebsmaßnahme braucht einen offenen Folgemonat.');
        measure = event.measure;
        effectiveMonth = event.month;
        choices.push(measures[measure] + ' · ab Monat ' + effectiveMonth);
        break;
      case 'quality-window':
        fields(event, 'month');
        check(Number.isSafeInteger(event.month) && event.month >= 1 && event.month <= 12, 'Wähle einen Planbeginn zwischen Januar und Dezember.');
        planningMonth = event.month;
        break;
      case 'quality-compare':
        fields(event, 'scenario');
        check(['base', 'chance', 'stress'].includes(event.scenario), 'Unbekannter Vergleichsfall.');
        comparison = event.scenario;
        choices.push('Vergleich gewählt · ' + comparison);
        break;
      case 'quality-correction':
        fields(event, 'month', 'serviceMonth');
        check(accepted && elapsed >= 1 && elapsed < 12 && event.month === elapsed + 1 &&
          event.serviceMonth === 1 && !corrections.length, 'Eine Korrektur braucht einen Referenzbeleg und einen offenen Folgemonat.');
        corrections.push({ id: 'KORR-01', month: event.month, serviceMonth: 1, amountCents: 2500 });
        break;
      case 'quality-release':
        fields(event);
        check(accepted && elapsed === 11 && !securityRelease, 'Die Freigabe gehört zum offenen Dezember.');
        securityRelease = true;
        choices.push('Bankfreigabe zum Abgang erfasst. Das Darlehen läuft weiter.');
        break;
      case 'quality-dispose':
        fields(event, 'month');
        check(accepted && elapsed === 11 && event.month === 12 && disposeMonth === null && securityRelease,
          'Der Anlagenabgang ist für den offenen Dezember freigegeben.');
        disposeMonth = event.month;
        break;
      case 'quality-learn':
        fields(event, 'action');
        check(typeof event.action === 'string', 'Unbekannte Lernentscheidung.');
        learningEvents.push(event.action);
        break;
      default: throw new Error('Unbekannte Vertiefungsentscheidung.');
    }
  }
  const plan = makePlan();
  const baseline = measure === 'none' ? plan : makePlan({ measure: 'none' });
  const window = planningMonth === 1 ? plan : makePlan({ startMonth: planningMonth });
  const alternative = makePlan({ scenario: comparison, startMonth: planningMonth });
  const control = compareControl({ plan: baseline, actual: plan, targets: base.targets });
  const standard = makePlan({ scenario: 'base', measure: 'none', delayedReceipts: false, extraCosts: false });
  const books = accepted ? projectAccountingQuality({ plan, baselinePlan: standard, elapsed, drivers: base.drivers,
    disposeMonth, securityRelease, corrections }) : null;
  return { quote, plan, baseline, window, alternative, control, accepted, elapsed, measure, effectiveMonth,
    disposeMonth, securityRelease, corrections, planningMonth, comparison, choices, books, investment: compareInvestmentQuality(assumptions),
    funding: compareFinancingQuality({ ...quote, ...assumptions }), learning: projectQualityLearning(learningEvents) };
}
