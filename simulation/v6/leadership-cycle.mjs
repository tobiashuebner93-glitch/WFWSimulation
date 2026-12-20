const periods = Object.freeze(['2027-01', '2027-02', '2027-03']);
const qualityPeriods = Object.freeze([...periods, '2027-04', '2027-05', '2027-06']);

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

export const leadershipQualityScenario = Object.freeze({
  ...leadershipScenario,
  periods: qualityPeriods,
  assumptions: 'Sechs Monate im selben Übungsbetrieb. Im April fehlt das Prüfprotokoll. Im Mai sind keine Lieferungen fällig. Alle Kosten stammen aus dem Übungsfall.',
  followUps: Object.freeze({
    ...followUps,
    control: Object.freeze({ title: 'Ausgangsplan im Folgemonat unverändert prüfen', owner: 'Arbeitsvorbereitung',
      measure: 'Keine zusätzliche Maßnahme einplanen', targetKpi: null }),
  }),
  hypotheses: Object.freeze({
    deadline: Object.freeze({ title: 'Kapazitätskonflikt bei Lieferterminen', kpi: 'onTimePct',
      positive: 'Die Terminpriorität hilft unter denselben Monatsbedingungen.',
      negative: 'Ein Vorteil durch Terminpriorität ist für diesen Monat nicht belegt.' }),
    defects: Object.freeze({ title: 'Fehler durch fehlende Standardprüfung', kpi: 'reworkPct',
      positive: 'Die zusätzliche Qualitätsprüfung senkt die Nacharbeitsquote im Monatsvergleich.',
      negative: 'Eine geringere Nacharbeitsquote durch Zusatzprüfung ist für diesen Monat nicht belegt.' }),
  }),
});

const monthlyEvidence = Object.freeze([
  Object.freeze({ baseHours: 136, baseOnTime: 17, baseRework: 3 }),
  Object.freeze({ baseHours: 140, baseOnTime: 16, baseRework: 4 }),
  Object.freeze({ baseHours: 132, baseOnTime: 17, baseRework: 3 }),
  Object.freeze({ baseHours: 138, baseOnTime: 16, baseRework: null, inspectedOrders: null }),
  Object.freeze({ baseHours: 130, baseOnTime: 0, baseRework: 2, dueOrders: 0 }),
  Object.freeze({ baseHours: 134, baseOnTime: 17, baseRework: 4 }),
]);

function rate(numerator, denominator) {
  return !Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0
    ? null : Math.round(numerator / denominator * 10000) / 100;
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
  const { baseHours, baseOnTime, baseRework, dueOrders = 20, inspectedOrders = 20 } = monthlyEvidence[index];
  const delivery = choiceId === 'delivery';
  const carriedDelivery = priorFollowUp === 'delivery';
  const carriedQuality = priorFollowUp === 'quality';
  return {
    availableHours: 160, dueOrders, inspectedOrders,
    usedHours: baseHours + (delivery ? 8 : 12) + (priorFollowUp ? 2 : 0),
    onTimeOrders: Math.min(dueOrders, baseOnTime + (delivery ? 2 : 0) + (carriedDelivery ? 2 : 0)),
    reworkedOrders: baseRework === null ? null : Math.max(0, baseRework + (delivery ? 1 : -2) - (carriedQuality ? 1 : 0)),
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

const kpiEvidenceFields = Object.freeze({
  utilizationPct: Object.freeze(['usedHours', 'availableHours']),
  onTimePct: Object.freeze(['onTimeOrders', 'dueOrders']),
  reworkPct: Object.freeze(['reworkedOrders', 'inspectedOrders']),
  measureCostCents: Object.freeze(['costCents']),
});

function differences(actual, plan) {
  return Object.fromEntries(Object.keys(kpis).map(key => [key, difference(actual[key], plan[key])]));
}

function difference(left, right) {
  return Number.isFinite(left) && Number.isFinite(right) ? Math.round((left - right) * 100) / 100 : null;
}

function diagnose(inputs, sources) {
  const diagnostics = {};
  for (const [kpi, [numerator, denominator]] of Object.entries(kpiEvidenceFields)) {
    if (!Number.isFinite(inputs[numerator]) || (denominator && !Number.isFinite(inputs[denominator]))) {
      diagnostics[kpi] = { code: 'missing-input', text: 'Eingangsdaten fehlen', sources: sources[kpi] };
    } else if (denominator && inputs[denominator] === 0) {
      diagnostics[kpi] = { code: 'zero-denominator', text: 'Keine Bezugsmenge im Monat', sources: sources[kpi] };
    }
  }
  return diagnostics;
}

function qualityReview(month, hypothesisId) {
  const hypothesis = leadershipQualityScenario.hypotheses[hypothesisId];
  const { byChoice } = month.tradeoff;
  const delta = hypothesisId === 'deadline'
    ? difference(byChoice.delivery[hypothesis.kpi], byChoice.quality[hypothesis.kpi])
    : difference(byChoice.quality[hypothesis.kpi], byChoice.delivery[hypothesis.kpi]);
  const support = delta === null ? null : hypothesisId === 'deadline' ? delta > 0 : delta < 0;
  return { id: hypothesisId, title: hypothesis.title, kpi: hypothesis.kpi, delta, support,
    ref: `HYP-${month.period}`, source: month.evidence.id, sources: month.evidence.sources[hypothesis.kpi],
    finding: support === null ? 'Mit den vorliegenden Eingangsdaten nicht beurteilbar.' :
      support ? hypothesis.positive : hypothesis.negative };
}

function qualityClose(current, index, history) {
  const previous = history.at(-2)?.followUp;
  const baselineInputs = actualInputs(index, current.choiceId);
  const baseline = fromInputs(baselineInputs);
  const carried = previous?.id === 'control' ? undefined : previous?.id;
  const byChoice = {
    delivery: fromInputs(actualInputs(index, 'delivery', carried)),
    quality: fromInputs(actualInputs(index, 'quality', carried)),
  };
  current.tradeoff = {
    ref: `ABW-${current.period}`, source: current.evidence.id, byChoice,
    deliveryAdvantage: difference(byChoice.delivery.onTimePct, byChoice.quality.onTimePct),
    qualityAdvantage: difference(byChoice.delivery.reworkPct, byChoice.quality.reworkPct),
  };
  current.diagnostics = diagnose(current.evidence.inputs, current.evidence.sources);
  if (previous) current.comparison = {
    ref: `VERG-${current.period}`, source: current.evidence.id, basedOn: previous.ref,
    mode: previous.id === 'control' ? 'control' : 'plan-change',
    baseline, baselineInputs, actual: current.actual, deltas: differences(current.actual, baseline),
    focusKpi: previous.targetKpi, sources: current.evidence.sources,
  };
}

export function projectLeadershipCycle(events) {
  if (!Array.isArray(events)) throw new TypeError('Eine Ereignisliste ist erforderlich.');
  const configured = events[0]?.type === 'configure';
  if (configured && (Object.keys(events[0]).length !== 2 || events[0].horizon !== 6)) {
    throw new Error('Der Szenariostart benötigt einen gültigen Sechsmonatshorizont.');
  }
  const scenario = configured ? leadershipQualityScenario : leadershipScenario;
  const { periods, choices, followUps } = scenario;
  const cycles = [];
  let index = 0;
  let stage = 'plan';
  for (const event of configured ? events.slice(1) : events) {
    if (!event || event.period !== periods[index] || !periods[index] || event.type !== stage) {
      throw new Error('Der Vorgang passt nicht zum offenen Monat oder nächsten Schritt.');
    }
    const { period } = event;
    if (stage === 'plan') {
      if (Object.keys(event).length !== 3 || !Object.hasOwn(choices, event.choiceId)) {
        throw new Error('Für die Planung ist eine gültige Maßnahme erforderlich.');
      }
      const previousFollowUp = cycles.at(-1)?.followUp?.id;
      const carried = previousFollowUp === 'control' ? undefined : previousFollowUp;
      const inputs = planInputs(event.choiceId, carried);
      if (configured && carried === 'delivery') inputs.onTimeOrders = Math.min(inputs.dueOrders, inputs.onTimeOrders + 2);
      if (configured && carried === 'quality') inputs.reworkedOrders = Math.max(0, inputs.reworkedOrders - 1);
      cycles.push({ period, choiceId: event.choiceId, ...choices[event.choiceId],
        plan: fromInputs(inputs), planInputs: inputs, planRef: `PLAN-${period}`,
        actual: null, variances: null, followUp: null, evidence: null });
      stage = 'close';
    } else if (stage === 'close') {
      if (Object.keys(event).length !== 2) throw new Error('Der Abschluss enthält nicht zulässige Felder.');
      const current = cycles.at(-1);
      const previousFollowUp = cycles.at(-2)?.followUp?.id;
      const carried = previousFollowUp === 'control' ? undefined : previousFollowUp;
      const inputs = actualInputs(index, current.choiceId, carried);
      const actual = fromInputs(inputs);
      current.actual = actual;
      current.variances = differences(actual, current.plan);
      current.evidence = { id: `IST-${period}`, inputs, sources: sourceData(period) };
      if (configured) qualityClose(current, index, cycles);
      stage = 'review';
    } else {
      if (Object.keys(event).length !== (configured ? 4 : 3) || !Object.hasOwn(followUps, event.followUpId)
        || (configured && !Object.hasOwn(scenario.hypotheses, event.hypothesisId))) {
        throw new Error('Für die Auswertung ist eine gültige Folgeentscheidung erforderlich.');
      }
      const current = cycles.at(-1);
      const action = followUps[event.followUpId];
      const variance = action.targetKpi === null ? null : current.variances[action.targetKpi];
      if (configured) current.hypothesis = qualityReview(current, event.hypothesisId);
      current.followUp = {
        id: event.followUpId, ...action, ref: `MASS-${period}`, basedOn: current.evidence.id, variance,
        reason: action.targetKpi === null ? 'Ausgangsplan als Kontrolle beibehalten' :
          variance === null ? 'Fehlenden Beleg oder fehlende Bezugsmenge im Folgemonat prüfen' :
            variance === 0 ? 'Ziel sichern' : 'Plan-Ist-Abweichung überprüfen und Folgeperiode steuern',
        effectivePeriod: periods[index + 1] ?? null,
      };
      if (configured) {
        current.followUp.hypothesisRef = current.hypothesis.ref;
        current.followUp.tradeoffRef = current.tradeoff.ref;
      }
      index += 1;
      stage = 'plan';
    }
  }
  return { ...(configured ? { horizon: 6 } : {}), currentPeriod: periods[index] ?? null, cycles, complete: index === periods.length, stage: index === periods.length ? 'complete' : stage };
}
