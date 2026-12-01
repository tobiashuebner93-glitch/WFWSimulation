import { planOperationsComparison } from './operations.mjs';

const action = (id, label) => ({ id, label });
const reference = (id, title, detail) => ({ id, title, detail });
const percent = (part, total) => total ? (100 * part / total).toFixed(1) + ' %' : 'offen';
const euro = cents => (cents / 100).toFixed(2) + ' €';
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2 : null;
};
const show = value => value === null ? 'offen' : String(Math.round(value * 100) / 100);
const statisticsVariants = { standard: 'Normaler Auftragseingang', pressure: 'Wechselnde Auftragsspitzen' };
const organization = {
  central: { label: 'Zentrale Freigabe', authority: 'Werkstattleitung', lead: 125, machinist: 125, inspector: 100 },
  decentral: { label: 'Dezentrale Freigabe', authority: 'eingewiesene Teamleitung', lead: 160, machinist: 115, inspector: 115 },
  hybrid: { label: 'Hybride Freigabe', authority: 'Arbeitsvorbereitung und Werkstattleitung gemeinsam', lead: 145, machinist: 115, inspector: 120 },
};
const paths = { short: 'kurzfristige qualifizierte Vertretung', long: 'langfristiger interner Entwicklungsweg' };
const bottlenecks = { machine: 'Reduziertes CNC-Zeitfenster', staff: 'Ausfall qualifizierter Fertigungszeit' };
const reactions = {
  priority: { label: 'Fällige Aufträge vorziehen', strategy: 'plan-due-date' },
  batch: { label: 'Kleine Lose durch gebündeltes Rüsten abarbeiten', strategy: 'plan-small-first', measure: 'batch' },
  reserve: { label: 'Interne Maschinen- und Personalreserve freigeben', strategy: 'plan-due-date' },
};
const baseBudget = { lead: 190, machinist: 175, deputy: 120, inspector: 190, learning: 0, cnc: 300 };
const fixedMix = [55, 40, 35, 40, 30, 45].map((machine, index) => ({
  id: 'EQ-750-' + (index + 1), title: ['Welle', 'Grundplatte', 'Winkel', 'Sicherungsplatte', 'Formstück', 'Verbinder'][index],
  units: 7 + index, machine, cursor: 0, arrivalWeek: 1, dueDateIndex: [2, 4, 3, 5, 5, 5][index],
}));
const statisticsDemand = {
  standard: [3, 2, 3, 3, 2, 3, 2, 2, 2, 3, 2, 3],
  pressure: [3, 5, 2, 4, 2, 4, 3, 2, 4, 5, 2, 3],
};

function makeOrders(prefix, week, count, dueNextWeek = false) {
  return Array.from({ length: count }, (_, index) => ({
    id: prefix + '-' + week + '-' + (index + 1), title: ['Wellen', 'Kleinserie Platten', 'Winkel'][index % 3],
    units: 8 + index, machine: 30 + (week * 3 + index * 10) % 35, cursor: 0, arrivalWeek: week,
    dueDateIndex: (week - 1) * 5 + (dueNextWeek ? 7 + index % 3 : 2 + index % 4),
  }));
}

function outcome(plan, week, orderPool, scrap = 0, priorCompletions = []) {
  const completed = plan.result.filter(order => order.cursor === 3);
  const backlog = plan.result.filter(order => order.cursor !== 3);
  const due = orderPool.filter(order => order.dueDateIndex > (week - 1) * 5 && order.dueDateIndex <= week * 5);
  const receivedEarly = new Set([...priorCompletions, ...completed]
    .filter(order => order.completionDateIndex <= order.dueDateIndex).map(order => order.id));
  const deliveredDates = completed.map(order => ({
    id: order.id, date: order.completionDate, completionDateIndex: order.completionDateIndex,
    dueDateIndex: order.dueDateIndex, elapsedDays: order.completionDateIndex - (order.arrivalWeek - 1) * 5,
  }));
  return {
    deliveredDates, backlog, dueCount: due.length, onTime: due.filter(order => receivedEarly.has(order.id)).length,
    durations: deliveredDates.map(row => row.elapsedDays), scrap, inspectedUnits: completed.reduce((sum, row) => sum + row.units, 0) + scrap,
    used: plan.used, costsCents: plan.costCents, blocks: plan.blocks, shortages: plan.shortages,
  };
}

function statisticsSummary(history) {
  const samples = history.flatMap(row => row.durations);
  const counts = [...new Set(samples)].sort((a, b) => a - b);
  return {
    orders: samples.length, mean: average(samples), median: median(samples),
    frequencies: counts.map(days => {
      const absolute = samples.filter(sample => sample === days).length;
      return { days, absolute, relative: absolute / samples.length };
    }),
    forecastComparisonWeeks: history.filter(row => row.forecasts.last.error !== null && row.forecasts.moving.error !== null).length,
    meanAbsoluteError: {
      last: average(history.filter(row => row.forecasts.moving.error !== null).map(row => row.forecasts.last.error)),
      moving: average(history.map(row => row.forecasts.moving.error).filter(error => error !== null)),
    },
  };
}

function runStatistics(state, run) {
  const week = run.rows.length + 1;
  const count = statisticsDemand[run.variant][week - 1];
  const intake = makeOrders('EQ-STAT', week, count, week === 8);
  const orders = [...run.backlog, ...intake];
  const catalog = [...run.catalog, ...intake];
  const budget = { ...baseBudget, machinist: run.variant === 'pressure' ? 135 : 160 };
  const plan = planOperationsComparison({ week, orders, budget, strategy: 'plan-due-date' });
  const result = outcome(plan, week, catalog, 0, run.rows.flatMap(row => row.delivered));
  const historicalIntakes = run.rows.map(row => row.intake);
  const last = historicalIntakes.at(-1) ?? null;
  const moving = historicalIntakes.length >= 3 ? average(historicalIntakes.slice(-3)) : null;
  const forecast = prediction => ({ prediction, error: prediction === null ? null : Math.abs(count - prediction) });
  const row = {
    week, intake: count, orderRefs: intake.map(order => order.id), durations: result.durations,
    delivered: result.deliveredDates, dueCount: result.dueCount, onTime: result.onTime,
    dueRefs: catalog.filter(order => order.dueDateIndex > (week - 1) * 5 && order.dueDateIndex <= week * 5).map(order => order.id),
    inspectedUnits: week === 5 ? null : result.inspectedUnits,
    scrap: week === 5 ? null : 0, onTimeRatio: result.dueCount ? result.onTime / result.dueCount : null,
    forecasts: { last: forecast(last), moving: forecast(moving) }, countOfBacklog: result.backlog.length,
    diagnostics: [
      ...(week === 5 ? ['Prüfprotokoll fehlt: Ausschussquote bleibt offen.'] : []),
      ...(result.dueCount ? [] : ['Keine Aufträge in dieser Woche fällig: Termintreue bleibt offen.']),
    ],
  };
  run.backlog = result.backlog;
  run.catalog = catalog;
  run.rows.push(row);
  state.evidence.push(reference('O1-' + run.variant + '-W' + week, 'Betriebsstatistik Woche ' + week,
    `Eingang ${count} (${row.orderRefs.join(', ')}) · Durchlaufzeiten ${row.durations.join(', ') || 'offen'} Arbeitstage · Termintreue ${row.onTime}/${row.dueCount} · Ausschuss ${row.scrap ?? 'offen'}/${row.inspectedUnits ?? 'offen'} Stück · Prognose Vorwoche ${show(last)} (Abweichung ${show(row.forecasts.last.error)}) · Mittel der drei Vorwochen ${show(moving)} (Abweichung ${show(row.forecasts.moving.error)}). ${row.diagnostics.join(' ')}`));
  if (week === 12) {
    const metrics = statisticsSummary(run.rows);
    state.statisticsRuns.push({ variant: run.variant, weeks: run.rows, metrics });
    state.evidence.push(reference('O1-' + run.variant + '-VERGLEICH', 'Statistik und Prognosen vergleichen',
      `Durchlaufzeit aus ${metrics.orders} abgearbeiteten Aufträgen · Mittel ${show(metrics.mean)} Arbeitstage · Median ${show(metrics.median)} Arbeitstage · Verteilung ${metrics.frequencies.map(row => row.days + ' T: ' + row.absolute + ' / ' + percent(row.absolute, metrics.orders)).join(', ')} · mittlerer absoluter Fehler über dieselben ${metrics.forecastComparisonWeeks} Wochen: Vorwoche ${show(metrics.meanAbsoluteError.last)} und Mittel der drei Vorwochen ${show(metrics.meanAbsoluteError.moving)} Aufträge.`));
    state.active = null;
  }
}

function staffActions(run) {
  if (!run.path) return Object.entries(paths)
    .filter(([id]) => !run.finishedPaths.includes(id))
    .map(([id, label]) => action('staff-' + id, label + ' wählen'));
  const week = run.rows.length + 1;
  if (week === 2 && run.path === 'long' && !run.assignmentFixed) {
    return run.assignmentDenied
      ? [action('staff-correct-assignment', 'Noah begleitet die Arbeit unter geprüfter Aufsicht einplanen')]
      : [action('staff-deny-unqualified', 'Fehlzuordnung: Noah für selbstständiges CNC-Rüsten prüfen')];
  }
  if (week === 3 && run.path === 'long' && !run.qualified) return [action('staff-prove-training', 'Drei Prüfstücke und Lernnachweis bestätigen')];
  if (week === 4 && !run.absence) return [action('staff-record-absence', 'Ausfall der CNC-Fachkraft erfassen')];
  if (week === 4 && !run.cover) return [action('staff-cover-absence', 'Geprüfte, für das Los berechtigte Vertretung einteilen')];
  return [action('staff-run-week', 'Aufträge und Entwicklungsaufwand Woche ' + week + ' auswerten')];
}

function runStaffWeek(state, run) {
  const week = run.rows.length + 1;
  const config = organization[run.variant];
  const long = run.path === 'long';
  const learning = long && week <= 2;
  const missing = week === 4;
  const deputy = long ? (run.qualified ? (missing ? 105 : 70) : 0) : (missing ? 115 : 80);
  const budget = { lead: config.lead, inspector: config.inspector, machinist: missing ? 45 : config.machinist,
    deputy, learning: learning ? 30 : 0, cnc: 235 };
  const bookings = learning ? [{
    orderId: 'PE-O2-' + week, step: 'coaching', stepName: 'CNC-Rüsten nach Einweisung unter Aufsicht erproben',
    person: 'learning', machine: true, minutes: 30, support: ['machinist'],
  }] : [];
  const intake = makeOrders('EQ-PE', week, week === 4 ? 4 : 3);
  const orders = [...run.backlog, ...intake];
  const plan = planOperationsComparison({ week, orders, budget, bookings,
    strategy: run.variant === 'decentral' ? 'plan-small-first' : 'plan-due-date' });
  const result = outcome(plan, week, orders);
  const staffCostsCents = plan.blocks.filter(block => block.person === 'deputy').reduce((total, block) => total + block.minutes * 50, 0)
    + plan.blocks.filter(block => block.step === 'coaching').reduce((total, block) => total + block.costCents, 0);
  const row = {
    week, intake: intake.length, delivered: result.deliveredDates.length, dueCount: result.dueCount, onTime: result.onTime,
    backlog: result.backlog.length, used: result.used, staffCostsCents, costsCents: result.costsCents, roleMinutes: budget,
    releaseAuthority: config.authority, competence: long ? (run.qualified ? 'CNC-Fallvertretung belegt' : 'unter Aufsicht im Lernweg') : 'Ersatzkraft vorab qualifiziert',
    absenceMinutes: missing ? config.machinist - 45 : 0,
    coverProof: missing ? 'O2-' + run.variant + '-' + run.path + '-VERTRETUNG' : null,
  };
  run.backlog = result.backlog;
  run.rows.push(row);
  state.evidence.push(reference('O2-' + run.variant + '-' + run.path + '-W' + week, 'Personal und Lieferfähigkeit Woche ' + week,
    `Belegt CNC ${row.used.cnc} Min. · ausgeliefert ${row.delivered} · pünktlich ${row.onTime}/${row.dueCount} · Rückstand ${row.backlog} · Vertretungs-/Lernaufwand ${euro(staffCostsCents)} · Kompetenz ${row.competence} · Freigabe durch ${row.releaseAuthority}.`));
  if (week === 6) {
    state.staffRuns.push({ variant: run.variant, path: run.path, weeks: run.rows,
      comparison: {
        costCents: run.rows.reduce((sum, line) => sum + line.staffCostsCents, 0),
        onTime: run.rows.reduce((sum, line) => sum + line.onTime, 0),
        dueCount: run.rows.reduce((sum, line) => sum + line.dueCount, 0),
        backlog: row.backlog, releaseAuthority: config.authority,
      } });
    state.active = null;
  }
}

function applyStaff(state, run, id) {
  const ref = 'O2-' + run.variant + '-' + run.path;
  if (id === 'staff-short' || id === 'staff-long') run.path = id.slice('staff-'.length);
  else if (id === 'staff-run-week') runStaffWeek(state, run);
  else if (id === 'staff-deny-unqualified') {
    run.assignmentDenied = true;
    state.evidence.push(reference(ref + '-SPERRE', 'Fehlzuordnung abgewiesen',
      'Noah besitzt noch keinen Lernnachweis für selbstständiges Rüsten. Keine Buchungs- oder Freigabewirkung.'));
  } else if (id === 'staff-correct-assignment') {
    run.assignmentFixed = true;
    state.evidence.push(reference(ref + '-KORREKTUR', 'Aufsicht im Lernplan dokumentiert',
      'Noah arbeitet bis zum Prüfnachweis nur im geschützten 30-Minuten-Block unter Aufsicht der CNC-Fachkraft.'));
  } else if (id === 'staff-prove-training') {
    run.qualified = true;
    state.evidence.push(reference(ref + '-KOMPETENZ', 'Drei Prüfstücke bestanden',
      'Beide beaufsichtigten Lernblöcke sind abgeschlossen. Drei Prüfstücke liegen in Toleranz. Die Produktionsfreigabe bleibt der zuständigen Rolle zugeordnet.'));
  } else if (id === 'staff-record-absence') {
    run.absence = true;
    state.evidence.push(reference(ref + '-AUSFALL', 'CNC-Fachkraft ausgefallen', 'Das reguläre Zeitfenster verkürzt sich. Die notwendige Vertretung wird vor weiterer Freigabe geprüft.'));
  } else {
    run.cover = true;
    state.evidence.push(reference(ref + '-VERTRETUNG', 'Vertretung belegt',
      `Kompetenz geprüft und Zuständigkeit durch ${organization[run.variant].authority} bestätigt. Schutzfreigabe bleibt gesondert.`));
  }
}

function bottleneckActions(run) {
  if (!run.reaction) return Object.entries(reactions)
    .filter(([id]) => !run.finishedReactions.includes(id))
    .map(([id, row]) => action('bottleneck-' + id, row.label));
  if (!run.denied) return [action('bottleneck-deny-unsafe', 'Start prüfen: Schutzfreigabe fehlt')];
  if (!run.safety) return [action('bottleneck-fix-safety', 'Schutz nachprüfen und Arbeitsfreigabe dokumentieren')];
  if (!run.actual) return [action('bottleneck-execute', 'Sechs Aufträge entsprechend Ressourcenplan ausführen')];
  if (!run.quality) return [action('bottleneck-fix-quality', 'Abweichung bearbeiten und Los nachprüfen')];
  return [action('bottleneck-close', 'Reaktion abschließen und Vergleich sichern')];
}

function scenarioPlan(run, repair = false) {
  const reserve = run.reaction === 'reserve' ? 45 : 0;
  const budget = run.variant === 'machine'
    ? { ...baseBudget, cnc: 165 + reserve }
    : { ...baseBudget, machinist: 85, deputy: 90 + reserve };
  const config = reactions[run.reaction];
  return planOperationsComparison({ week: 1, orders: fixedMix, budget, strategy: config.strategy,
    context: { selectedMeasure: config.measure ?? null }, repair });
}

function applyBottleneck(state, run, id) {
  if (!run.reaction) {
    run.reaction = id.slice('bottleneck-'.length);
    run.plan = scenarioPlan(run);
    return;
  }
  const ref = 'O5-' + run.variant + '-' + run.reaction;
  if (id === 'bottleneck-deny-unsafe') {
    run.denied = true;
    state.evidence.push(reference(ref + '-SPERRE', 'Ungesicherter Start abgewiesen',
      'Maschinenschutz noch nicht freigegeben. Keine Arbeitsblöcke wurden ausgeführt.'));
  } else if (id === 'bottleneck-fix-safety') {
    run.safety = true;
    state.evidence.push(reference(ref + '-FREI', 'Arbeitsfreigabe dokumentiert',
      'Schutzeinrichtung und Zuständigkeit sind nachgeprüft. Im Übungslauf darf die geplante Fertigung starten.'));
  } else if (id === 'bottleneck-execute') {
    run.actual = scenarioPlan(run);
    run.heldOrderId = run.actual.result.find(order => order.cursor === 3)?.id ?? null;
    state.evidence.push(reference(ref + '-ABW', 'Stichprobe: Maßabweichung beim Erstlos',
      run.heldOrderId + ' · Ein geprüftes Stück liegt außerhalb der Toleranz. Das Los bleibt bis zum Ersatz- und Korrekturtest gesperrt.'));
  } else if (id === 'bottleneck-fix-quality') {
    run.actual = scenarioPlan(run, true);
    run.quality = run.actual.correction.some(item => item.id === 'OP-QLT-FREI') ? 'freigegeben' : 'zurückgestellt';
    state.evidence.push(reference(ref + '-NACH', 'Nacharbeit und Nachprüfung',
      run.actual.correction.map(row => row.detail).join(' ') || 'Keine losbezogene Nachprüfung innerhalb des Zeitfensters möglich.'));
  } else {
    const result = outcome(run.actual, 1, fixedMix, 1);
    const reworkMinutes = result.blocks.filter(block => ['rework', 'recheck'].includes(block.step))
      .reduce((sum, block) => sum + block.minutes, 0);
    const comparison = { onTime: result.onTime, due: result.dueCount, backlog: result.backlog.length,
      reworkMinutes, costsCents: result.costsCents, cncMinutes: result.used.cnc, quality: run.quality };
    state.bottleneckRuns.push({
      variant: run.variant, reaction: run.reaction, orderIds: fixedMix.map(order => order.id),
      plan: { blocks: run.plan.blocks, costsCents: run.plan.costCents, used: run.plan.used },
      actual: result, comparison,
    });
    state.evidence.push(reference(ref + '-IST', 'Gleicher Auftragsmix, neue Reaktion',
      `Pünktlich ${comparison.onTime}/${comparison.due} · Rückstand ${comparison.backlog} · Nacharbeit ${reworkMinutes} Min. · CNC ${comparison.cncMinutes} Min. · Prozesskosten ${euro(comparison.costsCents)} · Losstatus ${comparison.quality}.`));
    state.active = null;
  }
}

function actionsFor(state) {
  const run = state.active;
  if (run?.type === 'statistics') return [action('statistics-run-week', 'Woche ' + (run.rows.length + 1) + ' abschließen und Prognosen prüfen')];
  if (run?.type === 'staff') return staffActions(run);
  if (run?.type === 'bottleneck') return bottleneckActions(run);
  return [
    ...Object.entries(statisticsVariants).filter(([id]) => !state.statisticsRuns.some(row => row.variant === id))
      .map(([id, label]) => action('statistics-' + id, 'Zwölf Wochen · ' + label)),
    ...Object.entries(organization).filter(([id]) => state.staffRuns.filter(row => row.variant === id).length < 2)
      .map(([id, row]) => action('staff-' + id, 'Sechs Wochen Personalentwicklung · ' + row.label)),
    ...Object.entries(bottlenecks).filter(([id]) => state.bottleneckRuns.filter(row => row.variant === id).length < 3)
      .map(([id, label]) => action('bottleneck-' + id, 'Sechs Aufträge vergleichen · ' + label)),
  ];
}

function apply(state, id) {
  const run = state.active;
  if (run?.type === 'statistics') runStatistics(state, run);
  else if (run?.type === 'staff') applyStaff(state, run, id);
  else if (run?.type === 'bottleneck') applyBottleneck(state, run, id);
  else {
    const [type, variant] = id.split('-');
    const active = { type, variant };
    if (type === 'statistics') Object.assign(active, { rows: [], backlog: [], catalog: [] });
    if (type === 'staff') Object.assign(active, { rows: [], backlog: [], path: null,
      assignmentDenied: false, assignmentFixed: false, qualified: false, absence: false, cover: false,
      finishedPaths: state.staffRuns.filter(row => row.variant === variant).map(row => row.path) });
    if (type === 'bottleneck') Object.assign(active, { reaction: null, plan: null, actual: null,
      denied: false, safety: false, quality: null, heldOrderId: null,
      finishedReactions: state.bottleneckRuns.filter(row => row.variant === variant).map(row => row.reaction) });
    state.active = active;
  }
}

function compareSummary(state) {
  return [
    'Vergleiche alternative Entscheidungen in derselben Werkstatt. Die Zeitfenster und Kosten sind Übungsparameter.',
    `Statistikläufe ${state.statisticsRuns.length}/2 · Personalwege ${state.staffRuns.length}/6 · Engpassreaktionen ${state.bottleneckRuns.length}/6.`,
    ...(state.active?.type === 'statistics' ? [statisticsVariants[state.active.variant] + ' · Woche ' + (state.active.rows.length + 1)] : []),
    ...(state.active?.type === 'staff' ? [organization[state.active.variant].label + ' · ' + (paths[state.active.path] ?? 'Personalweg wählen') + ' · Woche ' + (state.active.rows.length + 1)] : []),
    ...(state.active?.type === 'bottleneck' ? [
      bottlenecks[state.active.variant] + ' · ' + (reactions[state.active.reaction]?.label ?? 'Reaktion wählen'),
      'Gleicher Auftragsmix: ' + fixedMix.map(order => order.id + ' ' + order.title).join(', '),
      ...(state.active.heldOrderId && !state.active.quality ? ['Auslieferung gesperrt: ' + state.active.heldOrderId] : []),
      ...(state.active.plan ? [`Plan CNC ${state.active.plan.used.cnc} Min. · Kosten ${euro(state.active.plan.costCents)} · offene Schritte ${state.active.plan.shortages.length}.`] : []),
    ] : []),
    ...state.staffRuns.map(({ variant, path, comparison }) =>
      `${organization[variant].label} · ${paths[path]} · pünktlich ${comparison.onTime}/${comparison.dueCount} · Rückstand ${comparison.backlog} · Personalmaßnahme ${euro(comparison.costCents)} · Freigabe: ${comparison.releaseAuthority}.`),
    ...state.bottleneckRuns.map(({ variant, reaction, comparison }) =>
      `${bottlenecks[variant]} · ${reactions[reaction].label} · Termintreue ${percent(comparison.onTime, comparison.due)} · Nacharbeit ${comparison.reworkMinutes} Min. · Kosten ${euro(comparison.costsCents)} · Rückstand ${comparison.backlog}.`),
  ];
}

export function projectOperationsQuality(events) {
  if (!Array.isArray(events)) throw new TypeError('Vergleichsvorgänge brauchen eine geordnete Aktionsliste.');
  const state = { active: null, statisticsRuns: [], staffRuns: [], bottleneckRuns: [], evidence: [] };
  for (const id of events) {
    if (!actionsFor(state).some(option => option.id === id)) throw new Error('Vergleichsaktion derzeit nicht zulässig: ' + id);
    apply(state, id);
  }
  return { ...state, title: 'Betriebsvergleiche', summary: compareSummary(state), actions: actionsFor(state) };
}
