const periods = Object.freeze(['2027-01', '2027-02', '2027-03']);

const choices = Object.freeze({
  delivery: Object.freeze({ title: 'Engpass auf Liefertermine ausrichten', owner: 'Arbeitsvorbereitung',
    measure: 'Aufträge mit knappem Liefertermin zuerst einplanen', target: 'Termintreue erhöhen' }),
  quality: Object.freeze({ title: 'Zusätzliche Qualitätsprüfung einplanen', owner: 'Fertigungsleitung',
    measure: 'Prüfzeit am Engpass reservieren', target: 'Nacharbeit senken' }),
});

const followUps = Object.freeze({
  delivery: Object.freeze({ title: 'Terminreserve für kommenden Monat einplanen', owner: 'Arbeitsvorbereitung',
    measure: 'Zwei zusätzliche Aufträge rechtzeitig abschließen', targetKpi: 'onTimePct' }),
  quality: Object.freeze({ title: 'Prüfliste für kommenden Monat einführen', owner: 'Fertigungsleitung',
    measure: 'Eine Nacharbeit durch Standardprüfung vermeiden', targetKpi: 'reworkPct' }),
});

const kpis = Object.freeze({
  utilizationPct: Object.freeze({ title: 'Kapazitätsauslastung', unit: '%', formula: 'Belegte / verfügbare Stunden × 100', source: 'Kapazitätsblatt und Stundenbeleg' }),
  onTimePct: Object.freeze({ title: 'Termintreue', unit: '%', formula: 'Pünktlich erledigte / fällige Aufträge × 100', source: 'Fälligkeitsliste und Lieferjournal' }),
  reworkPct: Object.freeze({ title: 'Nacharbeitsquote', unit: '%', formula: 'Aufträge mit Nacharbeit / geprüfte Aufträge × 100', source: 'Prüfprotokoll und Nacharbeitsjournal' }),
  measureCostCents: Object.freeze({ title: 'Maßnahmenkosten', unit: 'ct', formula: 'Summe belegter Maßnahmenkosten', source: 'Szenario-Kostenbelege' }),
});

export const leadershipScenario = Object.freeze({
  periods, choices, followUps, kpis,
  assumptions: 'Start Januar 2027, je Monat 160 verfügbare Stunden und 20 fällige, geprüfte Aufträge. Die drei Monatsfälle sind synthetisch und greifen nicht in die Unternehmensbuchhaltung ein.',
});

const monthlyEvidence = Object.freeze([
  Object.freeze({ baseHours: 136, baseOnTime: 17, baseRework: 3 }),
  Object.freeze({ baseHours: 140, baseOnTime: 16, baseRework: 4 }),
  Object.freeze({ baseHours: 132, baseOnTime: 17, baseRework: 3 }),
]);

function rate(numerator, denominator) {
  return denominator === 0 ? null : Math.round(numerator / denominator * 10000) / 100;
}

function fromInputs(inputs) {
  return {
    utilizationPct: rate(inputs.usedHours, inputs.availableHours),
    onTimePct: rate(inputs.onTimeOrders, inputs.dueOrders),
    reworkPct: rate(inputs.reworkedOrders, inputs.inspectedOrders),
    measureCostCents: inputs.costCents,
  };
}

function actualInputs(index, choiceId, priorFollowUp) {
  const { baseHours, baseOnTime, baseRework } = monthlyEvidence[index];
  const delivery = choiceId === 'delivery';
  const carriedDelivery = priorFollowUp === 'delivery';
  const carriedQuality = priorFollowUp === 'quality';
  return {
    availableHours: 160, dueOrders: 20, inspectedOrders: 20,
    usedHours: baseHours + (delivery ? 8 : 12) + (priorFollowUp ? 2 : 0),
    onTimeOrders: Math.min(20, baseOnTime + (delivery ? 2 : 0) + (carriedDelivery ? 2 : 0)),
    reworkedOrders: Math.max(0, baseRework + (delivery ? 1 : -2) - (carriedQuality ? 1 : 0)),
    costCents: (delivery ? 9000 : 14000) + (carriedDelivery ? 2000 : carriedQuality ? 3000 : 0),
  };
}

function planInputs(choiceId, priorFollowUp) {
  const delivery = choiceId === 'delivery';
  return {
    availableHours: 160, dueOrders: 20, inspectedOrders: 20,
    usedHours: delivery ? 144 : 148,
    onTimeOrders: delivery ? 19 : 18,
    reworkedOrders: delivery ? 3 : 1,
    costCents: (delivery ? 9000 : 14000) + (priorFollowUp === 'delivery' ? 2000 : priorFollowUp === 'quality' ? 3000 : 0),
  };
}

function sourceData(period) {
  return {
    utilizationPct: [`KAP-${period}`, `STD-${period}`],
    onTimePct: [`FAE-${period}`, `LIEF-${period}`],
    reworkPct: [`PRUEF-${period}`, `NA-${period}`],
    measureCostCents: [`KOST-${period}`],
  };
}

export function projectLeadershipCycle(events) {
  if (!Array.isArray(events)) throw new TypeError('Eine Ereignisliste ist erforderlich.');
  const cycles = [];
  let index = 0;
  let stage = 'plan';
  for (const event of events) {
    if (!event || event.period !== periods[index] || !periods[index] || event.type !== stage) {
      throw new Error('Der Vorgang passt nicht zum offenen Monat oder nächsten Schritt.');
    }
    const { period } = event;
    if (stage === 'plan') {
      if (Object.keys(event).length !== 3 || !Object.hasOwn(choices, event.choiceId)) {
        throw new Error('Für die Planung ist eine gültige Maßnahme erforderlich.');
      }
      const previousFollowUp = cycles.at(-1)?.followUp?.id;
      const inputs = planInputs(event.choiceId, previousFollowUp);
      cycles.push({ period, choiceId: event.choiceId, ...choices[event.choiceId],
        plan: fromInputs(inputs), planInputs: inputs, planRef: `PLAN-${period}`,
        actual: null, variances: null, followUp: null, evidence: null });
      stage = 'close';
    } else if (stage === 'close') {
      if (Object.keys(event).length !== 2) throw new Error('Der Abschluss enthält nicht zulässige Felder.');
      const current = cycles.at(-1);
      const inputs = actualInputs(index, current.choiceId, cycles.at(-2)?.followUp?.id);
      const actual = fromInputs(inputs);
      current.actual = actual;
      current.variances = Object.fromEntries(Object.keys(kpis).map(key =>
        [key, Math.round((actual[key] - current.plan[key]) * 100) / 100]));
      current.evidence = { id: `IST-${period}`, inputs, sources: sourceData(period) };
      stage = 'review';
    } else {
      if (Object.keys(event).length !== 3 || !Object.hasOwn(followUps, event.followUpId)) {
        throw new Error('Für die Auswertung ist eine gültige Folgeentscheidung erforderlich.');
      }
      const current = cycles.at(-1);
      const action = followUps[event.followUpId];
      const variance = current.variances[action.targetKpi];
      current.followUp = {
        id: event.followUpId, ...action, ref: `MASS-${period}`, basedOn: current.evidence.id, variance,
        reason: variance === 0 ? 'Ziel sichern' : 'Plan-Ist-Abweichung überprüfen und Folgeperiode steuern',
        effectivePeriod: periods[index + 1] ?? null,
      };
      index += 1;
      stage = 'plan';
    }
  }
  return { currentPeriod: periods[index] ?? null, cycles, complete: index === periods.length, stage: index === periods.length ? 'complete' : stage };
}
