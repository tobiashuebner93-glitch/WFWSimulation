import { calculateV3SpiPeriod, V3_SPI_COICOP12_WEIGHTS_PER_MILLE as basket } from '../economy/v3-price-index.js';

const phases = [
  { phase: 'Aufschwung', demand: 100, inputs: 100, priceStep: 0.18, foreignDemand: 100, importCost: 100, supplyDays: 0, mroBps: 265 },
  { phase: 'Hochkonjunktur', demand: 114, inputs: 108, priceStep: 0.35, foreignDemand: 106, importCost: 103, supplyDays: 1, mroBps: 290 },
  { phase: 'Abschwung', demand: 93, inputs: 102, priceStep: 0.12, foreignDemand: 95, importCost: 101, supplyDays: 1, mroBps: 240 },
  { phase: 'Tiefstand', demand: 86, inputs: 97, priceStep: -0.08, foreignDemand: 90, importCost: 98, supplyDays: 0, mroBps: 215 },
];

const policyCalendar = [
  { id: 'fiscal', announced: 3, label: 'Finanzpolitik', detail: 'Ein Infrastrukturprogramm erhöht Anfragen im Anlagen- und Fördertechniksegment.', effects: { publicDemand: 10 } },
  { id: 'growth', announced: 4, label: 'Wachstumspolitik', detail: 'Ein kompakter Kursplan verkürzt neue CNC-Grundkurse um einen Arbeitstag.', effects: { trainingDays: 7 } },
  { id: 'tariff', announced: 5, label: 'Tarifpolitik', detail: 'Höhere Vergleichslöhne verteuern neue Arbeitsangebote im Szenario um drei Prozent.', effects: { newHireCostFactor: 103 } },
  { id: 'labor', announced: 6, label: 'Arbeitsmarktpolitik', detail: 'Eine langsamere Vermittlung verschiebt den Eintritt neuer Fachkräfte um zwei Arbeitstage.', effects: { hiringDays: 3 } },
  { id: 'environmental', announced: 7, label: 'Umweltpolitik', detail: 'Höhere Energiekosten in der Stahlkette erhöhen neue Stahlpreise im Szenario.', effects: { steelCostFactor: 104 } },
  { id: 'demand-oriented', announced: 8, label: 'Nachfrageorientierte Politik', detail: 'Ein Nachfrageimpuls erhöht die Anfragen im allgemeinen Kundenmarkt.', effects: { overallDemand: 5 } },
  { id: 'supply-oriented', announced: 6, label: 'Angebotsorientierte Politik', detail: 'Zusätzliche Transportkapazität verringert Lieferaufschläge bei betroffenen Anbietern.', effects: { logisticsRelief: 1 } },
];

export function advanceEconomy(previous, period) {
  const age = previous ? previous.age + 1 : 0;
  const phase = phases[Math.floor(age / 3) % phases.length];
  const components = Object.fromEntries(Object.keys(basket).map(id => {
    const sensitivity = ['04', '07'].includes(id) ? 1.4 : 0.8;
    const value = previous ? previous.components[id] * (1 + phase.priceStep * sensitivity / 100) : 100;
    return [id, value];
  }));
  const history = previous ? [...previous.history, previous.spi.index].slice(-12) : [];
  const clockMonth = age % 12;
  const policies = policyCalendar.filter(row => clockMonth >= row.announced && clockMonth <= row.announced + 1)
    .map(row => ({ ...row, active: clockMonth === row.announced + 1 }));
  const effects = Object.assign({}, ...policies.filter(row => row.active).map(row => row.effects));
  return { ...phase, period, age, components, history, policies, effects, spi: calculateV3SpiPeriod(components, history) };
}

export function effectiveMarket(market, economy) {
  return economy ? { ...economy.effects,
    demandIndex: Math.round(market.demandIndex * economy.demand / 100) + (economy.effects.overallDemand ?? 0),
    materialIndex: Math.round(market.materialIndex * economy.inputs * economy.importCost / 10000),
    foreignDemand: economy.foreignDemand, supplyDays: Math.max(0, economy.supplyDays - (economy.effects.logisticsRelief ?? 0)) } :
    { demandIndex: market.demandIndex, materialIndex: market.materialIndex };
}
