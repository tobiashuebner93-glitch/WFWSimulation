import { decodeV5CaseSave, encodeV5CaseSave } from './case-save.mjs';

const ruleByYear = Object.freeze({
  2026: Object.freeze({ version: 'GewStG-16-2026', minimumPct: 200 }),
  2027: Object.freeze({ version: 'GewStG-16-2027', minimumPct: 280 }),
});

export const rateCases = Object.freeze({
  ohneHoeherenSatz: Object.freeze({ title: 'Kein höherer Satz festgesetzt', municipalPct: null }),
  hoehererSatz: Object.freeze({ title: 'Fiktive Gemeinde mit 400 %', municipalPct: 400 }),
  standVorWechsel: Object.freeze({ title: 'Vorjahresbeleg nach Jahreswechsel', municipalPct: null }),
});
export const rateYears = Object.keys(ruleByYear);

export function projectRateChanges(events) {
  const documents = new Map();
  for (const event of events) {
    const { type, id, variant, year } = event;
    if (typeof id !== 'string' || !/^[A-Z0-9-]{1,40}$/.test(id)) throw new Error('Ungültige Belegkennung.');
    if (type === 'open') {
      if (Object.keys(event).length !== 4 || documents.has(id) || !Object.hasOwn(rateCases, variant) ||
        typeof year !== 'string' || !Object.hasOwn(ruleByYear, year)) {
        throw new Error('Der Vorgang braucht eine eindeutige Kennung, einen Fall und einen belegten Erhebungszeitraum.');
      }
      const rule = ruleByYear[year];
      const municipalPct = rateCases[variant].municipalPct;
      const effectivePct = Math.max(rule.minimumPct, municipalPct ?? 0);
      documents.set(id, { id, variant, year, ...rule, municipalPct, effectivePct,
        referenceAssessmentCents: 10000, scenarioTaxCents: 100 * effectivePct, status: 'open' });
    } else if (type === 'issue') {
      const document = documents.get(id);
      if (Object.keys(event).length !== 2 || document?.status !== 'open') {
        throw new Error('Nur offene Vorgänge können einmal belegt werden.');
      }
      documents.set(id, { ...document, status: 'issued' });
    } else throw new Error('Unbekannte Belegaktion.');
  }
  return [...documents.values()];
}

const replay = { caseId: 'V5-GEWST-HEBESATZ', rulesVersion: 'V5-GEWST-WECHSEL-1', project: projectRateChanges };
export const saveRateChanges = events => encodeV5CaseSave({ ...replay, events }, replay);
export const restoreRateChanges = text => decodeV5CaseSave(text, replay);
