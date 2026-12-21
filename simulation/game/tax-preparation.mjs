import { applyTaxDecision, taxCases } from '../legal-tax/tax-basics.mjs';
import { isoDay } from './profile.mjs';

export function availableTaxPreparations(closes, effects, records) {
  const close = closes.at(-1);
  if (!close || close.reconciliation !== 'PASS') return [];
  const inPeriod = effect => isoDay(effect.day).startsWith(close.period);
  const documents = effects.filter(inPeriod);
  const rent = documents.find(effect => effect.kind === 'operating-cost' && effect.category === 'premises');
  const payroll = documents.find(effect => effect.kind === 'operating-cost' && effect.category === 'personnel');
  const evidence = {
    'S03-01': ['MONATSABSCHLUSS-' + close.period, 'Abgeglichener Betriebsmonat des Einzelunternehmens'],
    'S04-01': rent && [rent.id, 'Belegter Werkstattstandort in München'],
    'S05-01': payroll && [payroll.id, 'Belegter vertraglicher Personalaufwand, Abrechnungsmerkmale offen'],
  };
  return taxCases.flatMap((item, index) => {
    const source = evidence[item.id];
    if (!source || records.some(record => record.period === close.period && record.caseId === item.id)) return [];
    const choices = Object.entries(item.options);
    if (item.id === 'S03-01') choices[0][1] = 'Einkommensteuer zuordnen und steuerliche Überleitung anfordern';
    if (index % 2 === 0) choices.reverse();
    return [{ caseId: item.id, period: close.period, title: item.title, decision: item.decision,
      sourceId: source[0], detail: source[1], choices }];
  });
}

export function recordTaxPreparation(plan, action) {
  const result = applyTaxDecision([], plan.caseId, action);
  if (!result.records.length) throw new RangeError(result.message);
  const [record] = result.records;
  return { ...record, id: record.id + ':' + plan.period, period: plan.period, sourceId: plan.sourceId,
    message: plan.caseId === 'S03-01' ?
      'Der Gewinn des Einzelunternehmens ist dem Inhaber zuzuordnen. Die steuerliche Überleitung wurde angefordert.' : result.message };
}
