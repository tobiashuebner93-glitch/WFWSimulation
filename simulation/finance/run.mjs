import { projectQuality } from './quality-run.mjs';
import { decodeV5CaseSave, encodeV5CaseSave } from '../legal-tax/case-save.mjs';
import { caseProfile, compareInvestment, financePlan } from './finance.mjs';
import { projectAccounting } from './accounting.mjs';
import { projectLearning } from './learning.mjs';

export const defaults = {
  quantity: caseProfile.quantity, years: caseProfile.years, discountBp: caseProfile.discountBp,
  drivers: { machine: [60, 40], area: [55, 45] },
  targets: { bankCents: caseProfile.minimumBankCents, contributionCents: 150000, utilizationPct: 80 },
};

function requireState(condition, message) {
  if (!condition) throw new Error(message);
}
function integers(values, low, high) {
  return values.length === low.length && values.every((value, i) =>
    Number.isSafeInteger(value) && value >= low[i] && value <= high[i]);
}
function keys(event, names) {
  requireState(event && typeof event === 'object' && Object.keys(event).length === names.length &&
    names.every(name => Object.hasOwn(event, name)), 'Ungültige Eingaben für diesen Vorgang.');
}

function projectMinimum(events) {
  let assumptions = null;
  let proposal = null;
  let committed = false;
  let elapsed = 0;
  let measureMonth = null;
  let drivers = defaults.drivers;
  let targets = defaults.targets;
  const learningEvents = [];
  for (const event of events) {
    switch (event?.type) {
      case 'assumptions': {
        keys(event, ['type', 'quantity', 'years', 'discountBp']);
        requireState(!committed && integers([event.quantity, event.years, event.discountBp],
          [1, 1, 0], [10000, 25, 10000]), 'Menge, Laufzeit oder Kalkulationszins liegen außerhalb des gültigen Bereichs.');
        const { quantity, years, discountBp } = event;
        compareInvestment({ quantity, years, discountBp });
        assumptions = { quantity, years, discountBp };
        proposal = null;
        break;
      }
      case 'offer':
        keys(event, ['type', 'machine', 'financing', 'scenario']);
        requireState(assumptions && !committed, 'Bestätige zunächst die Investitionsannahmen.');
        requireState(['current', 'compact', 'cnc'].includes(event.machine) &&
          ['cash', 'loan', 'lease'].includes(event.financing) && ['base', 'stress'].includes(event.scenario),
        'Unbekanntes Angebot.');
        proposal = { machine: event.machine, financing: event.financing, scenario: event.scenario };
        financePlan({ ...proposal, ...assumptions });
        break;
      case 'commit': {
        keys(event, ['type']);
        requireState(!committed && proposal, 'Wähle zuerst ein Angebot.');
        const plan = financePlan({ ...proposal, ...assumptions });
        requireState(plan.eligible, 'Die Finanzierung deckt den geplanten Kapitalbedarf nicht.');
        requireState(proposal.machine !== 'current' && proposal.financing !== 'lease',
          'Wähle für den Kauf eine Maschine mit Eigenmitteln oder Darlehen.');
        committed = true;
        break;
      }
      case 'drivers':
        keys(event, ['type', 'machine', 'area']);
        requireState(!elapsed && ['machine', 'area'].every(key => Array.isArray(event[key]) &&
          integers(event[key], [1, 1], [10000, 10000])), 'Bestätige zwei positive Bezugsgrößen vor dem ersten Monatsabschluss.');
        drivers = { machine: [...event.machine], area: [...event.area] };
        break;
      case 'targets':
        keys(event, ['type', 'bankCents', 'contributionCents', 'utilizationPct']);
        requireState(!elapsed && integers([event.bankCents, event.contributionCents, event.utilizationPct],
          [0, 0, 0], [1000000000, 1000000000, 100]), 'Setze gültige Sollwerte vor dem ersten Monatsabschluss.');
        targets = { bankCents: event.bankCents, contributionCents: event.contributionCents, utilizationPct: event.utilizationPct };
        break;
      case 'close':
        keys(event, ['type', 'month']);
        requireState(committed && elapsed < 6 && event.month === elapsed + 1,
          'Nur der nächste offene Monat kann genau einmal abgeschlossen werden.');
        elapsed++;
        break;
      case 'measure':
        keys(event, ['type', 'month']);
        requireState(committed && elapsed >= 1 && elapsed < 6 && !measureMonth && event.month === elapsed + 1,
          'Die Maßnahme kann einmal für einen offenen Folgemonat geplant werden.');
        measureMonth = event.month;
        break;
      case 'learn':
        keys(event, ['type', 'action']);
        learningEvents.push(event.action);
        break;
      default:
        throw new Error('Unbekannter Betriebsvorgang.');
    }
  }
  const learning = projectLearning(learningEvents);
  const investment = compareInvestment(assumptions ?? defaults);
  const quote = proposal ? financePlan({ ...proposal, ...assumptions }) : null;
  const books = committed ? projectAccounting({ plan: quote, elapsed, drivers, measureMonth }) : null;
  const baseline = measureMonth && elapsed >= measureMonth ?
    projectAccounting({ plan: quote, elapsed, drivers, measureMonth: null }) : books;
  return { assumptions, proposal, committed, elapsed, measureMonth, drivers, targets, investment, quote, books, baseline, learning };
}

export function projectRun(events) {
  const minimum = [];
  const quality = [];
  for (const event of events) {
    if (typeof event?.type === 'string' && event.type.startsWith('quality-')) quality.push(event);
    else {
      if (quality.length && event?.type !== 'learn') {
        throw new Error('Die Ausgangswerte müssen vor Beginn der Vertiefung feststehen.');
      }
      minimum.push(event);
    }
  }
  const base = projectMinimum(minimum);
  if (base.committed && quality.some(event => event.type === 'quality-accept')) {
    throw new Error('Ein neuer Fall ist erforderlich, um einen zweiten Kauf zu beauftragen.');
  }
  return quality.length ? { ...base, quality: projectQuality(quality, base) } : base;
}
export function qualityView(state) {
  return state.quality ?? projectQuality([], state);
}
const caseId = 'V8-WERKSTATT-INVESTITION';
const contract = { caseId, rulesVersion: 'V8-FINANCE-2', project: projectRun };
const minimumContract = { caseId, rulesVersion: 'V8-FINANCE-1', project: projectMinimum };
export const exportRun = events => encodeV5CaseSave({ ...contract, events }, contract);
export const importRun = async text => decodeV5CaseSave(text,
  JSON.parse(text)?.rulesVersion === minimumContract.rulesVersion ? minimumContract : contract);
