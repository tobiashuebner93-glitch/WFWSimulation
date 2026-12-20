const weekStarts = ['2027-01-04', '2027-01-11', '2027-01-18'];
const role = {
  lead: 'Aylin · Arbeitsvorbereitung',
  machinist: 'Mira · CNC-Fertigung',
  deputy: 'Noah · Vertretung',
  inspector: 'Jochen · Maßprüfung',
  learning: 'Noah · Qualifizierung',
};
const ordersByWeek = [
  [
    { id: 'AU-710', title: 'Winkel für Montage', units: 12, machine: 70, due: 2 },
    { id: 'AU-711', title: 'Wellen für Fördertechnik', units: 10, machine: 65, due: 3 },
    { id: 'AU-712', title: 'Kleinserie Grundplatten', units: 8, machine: 45, due: 5 },
  ],
  [
    { id: 'AU-720', title: 'Winkel für Ersatzteilservice', units: 11, machine: 55, due: 2 },
    { id: 'AU-721', title: 'Gestellverbinder', units: 10, machine: 65, due: 4 },
  ],
  [
    { id: 'AU-730', title: 'Winkel für Anlagenbau', units: 10, machine: 60, due: 2 },
    { id: 'AU-731', title: 'Serienplatten', units: 14, machine: 75, due: 4 },
  ],
];
const standardFunding = 'Übungskosten: interne Arbeit 30 €/h, CNC zusätzlich 12 €/h. Keine Buchung.';
const targetSets = {
  'plan-due-date': { ratio: 100, label: '100 % Termintreue priorisieren' },
  'plan-small-first': { ratio: 80, label: '80 % Termintreue und kurze Lose priorisieren' },
};
const evidence = (id, title, detail) => ({ id, title, detail });
const action = (id, label) => ({ id, label });
const eu = cents => (cents / 100).toFixed(2).replace('.', ',') + ' €';
const percent = (part, total) => total ? Math.round(part / total * 1000) / 10 + ' %' : 'offen (keine Bezugsmenge)';
const minutesPerDay = 120;

function startWeek(week, backlog = []) {
  const intake = ordersByWeek[week - 1].map(order => ({
    ...order, arrivalWeek: week, dueDateIndex: (week - 1) * 5 + order.due, cursor: 0,
  }));
  return {
    week, start: weekStarts[week - 1], intake, orders: [...backlog, ...intake],
    phase: 'plan', actualBlocks: [], proof: [], denied: [],
  };
}

function budgetFor(state, extra) {
  const week = state.current.week;
  let deputy = state.personnel === 'reserve' ? (week === 2 ? 40 : 100) : state.qualified ? 115 : 0;
  if (state.focus && deputy) deputy += 30;
  return { lead: 150, machinist: week === 1 ? 125 : week === 2 ? 110 : 150, deputy,
    inspector: 135, learning: week === 1 && state.personnel === 'training' ? 45 : 0, cnc: 270 + extra };
}

function dateFor(week, day) {
  const date = new Date(weekStarts[0] + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + (week - 1) * 7 + day - 1);
  return date.toISOString().slice(0, 10);
}

function showWork(block) {
  return `${block.orderId} / ${block.stepName} · ${block.date} ${String(8 + Math.floor(block.startMinute / 60)).padStart(2, '0')}:${String(block.startMinute % 60).padStart(2, '0')} · ${block.minutes} Min. · ${role[block.person]}${block.machine ? ' + CNC' : ''}${block.support.length ? ' + Aufsicht ' + block.support.map(id => role[id]).join(', ') : ''} · ${eu(block.costCents)}`;
}

function reserve(slots, allocations, person, usesCnc, duration, earliest, block, week, support = []) {
  const resources = usesCnc ? [person, 'cnc', ...support] : [person, ...support];
  if (resources.some(resource => slots[resource] < duration)) return null;
  let start = earliest;
  while (start + duration <= 5 * minutesPerDay) {
    const day = Math.floor(start / minutesPerDay);
    const minute = start % minutesPerDay;
    if (minute + duration > minutesPerDay) {
      start = (day + 1) * minutesPerDay;
      continue;
    }
    const before = start;
    for (const resource of resources) {
      for (const existing of allocations[resource]) {
        if (existing.end > start && existing.start < start + duration) start = existing.end;
      }
    }
    if (start !== before) continue;
    const end = start + duration;
    const dayDate = dateFor(week, day + 1);
    for (const resource of resources) {
      allocations[resource].push({ start, end });
      slots[resource] -= duration;
    }
    return {
      ...block, person, machine: usesCnc ? 'CNC' : null,
      elapsedEnd: end, day: day + 1, date: dayDate, startMinute: minute, minutes: duration,
      support, costCents: duration * ((usesCnc ? 70 : 50) + support.length * 50),
    };
  }
  return null;
}

function createCapacity(state, context) {
  const buffer = (context.measure ?? context.selectedMeasure) === 'buffer' ? 30 : 0;
  const budget = state.comparisonBudget ?? budgetFor(state, buffer);
  const slots = { ...budget };
  const allocations = Object.fromEntries(Object.keys(budget).map(key => [key, []]));
  const blocks = [];
  for (const booking of state.comparisonBookings ?? []) {
    const { person, machine, minutes, support, ...block } = booking;
    const added = reserve(slots, allocations, person, machine, minutes, 0, block, state.current.week, support);
    if (!added) throw new Error('Der geschützte Vergleichsblock ist nicht einplanbar.');
    blocks.push(added);
  }
  if (state.personnel === 'training' && state.current.week === 1) {
    const course = reserve(slots, allocations, 'lead', false, 45, 0,
      { orderId: 'PE-710', stepName: 'Lernauftrag begleiten', step: 'coaching' }, state.current.week);
    blocks.push(course);
    blocks.push(reserve(slots, allocations, 'learning', true, 45, 0,
      { orderId: 'PE-710', stepName: 'Unter Aufsicht CNC rüsten und bedienen', step: 'practice' }, state.current.week, ['machinist']));
    blocks.push(reserve(slots, allocations, 'inspector', false, 45, 0,
      { orderId: 'PE-710', stepName: 'Vertretung der Prüfschicht vorbereiten', step: 'training-cover' }, state.current.week));
  }
  if (state.personnel === 'reserve' && state.current.week === 1) {
    const cover = reserve(slots, allocations, 'lead', false, 15, 0,
      { orderId: 'PE-711', stepName: 'Schichtübergabe und Vertretung abstimmen', step: 'orientation' }, state.current.week);
    blocks.push(cover);
  }
  return { budget, slots, allocations, blocks };
}

function makePlan(state, strategy, context) {
  const { current } = state;
  const { budget, slots, allocations, blocks } = createCapacity(state, context);
  const queue = [...current.orders];
  if (strategy === 'plan-small-first') queue.sort((a, b) => a.machine - b.machine || a.dueDateIndex - b.dueDateIndex);
  else queue.sort((a, b) => a.dueDateIndex - b.dueDateIndex || a.id.localeCompare(b.id));
  const shortages = [];
  const result = [];
  for (const order of queue) {
    const updated = { ...order };
    let earliest = 0;
    const isBracket = order.title.startsWith('Winkel');
    const revision = order.revision ?? (isBracket
      ? (context.improvementReleased ? 'REV-V7-HA-02' : 'REV-V7-HA-01') : 'Standardrevision');
    updated.revision = revision;
    const setupSavings = ((context.measure ?? context.selectedMeasure) === 'batch' ? 5 : 0) + (context.learned ? 3 : 0);
    const steps = [
      { name: 'Arbeitsvorbereitung', type: 'prepare', minutes: 25, people: ['lead'] },
      { name: 'CNC-Fertigung', type: 'machine', minutes: order.machine - (revision === 'REV-V7-HA-02' ? 8 : 0) - setupSavings,
        people: ['machinist', 'deputy'] },
      { name: 'Maßprüfung', type: 'inspect', minutes: 25, people: ['inspector'] },
    ];
    for (const [index, item] of steps.entries()) {
      if (index < order.cursor) continue;
      const machine = item.type === 'machine';
      if (machine && order.licenseRequired && !(context.licensed || context.licenseAllowed)) {
        shortages.push({ orderId: order.id, step: item.name, reason: 'Herstellungsrecht im Zeitraum nicht freigegeben' });
        break;
      }
      const block = { orderId: order.id, step: item.type, stepName: item.name, revision };
      let scheduled = null;
      for (const person of item.people) {
        scheduled = reserve(slots, allocations, person, machine, item.minutes, earliest, block, current.week);
        if (scheduled) break;
      }
      if (!scheduled) {
        shortages.push({ orderId: order.id, step: item.name, reason: 'Keine gemeinsame freie Personal- und Ressourcenzeit' });
        break;
      }
      blocks.push(scheduled);
      earliest = scheduled.elapsedEnd;
      updated.cursor += 1;
      if (updated.cursor === steps.length) {
        updated.completionDay = scheduled.day;
        updated.completionDate = scheduled.date;
        updated.completionDateIndex = (current.week - 1) * 5 + scheduled.day;
      }
    }
    result.push(updated);
  }
  const used = Object.fromEntries(Object.keys(budget).map(key => [key, budget[key] - slots[key]]));
  return { budget, slots, allocations, blocks, shortages, result, used,
    costCents: blocks.reduce((sum, block) => sum + block.costCents, 0), strategy,
    dueDateForecast: result.filter(row => row.cursor === 3 && row.completionDateIndex <= row.dueDateIndex).length,
  };
}

function issueWeekPlan(state, id, context) {
  const { current } = state;
  current.plan = makePlan(state, id, context);
  const revisions = new Map(current.plan.result.map(order => [order.id, order.revision]));
  current.orders = current.orders.map(order => ({ ...order, revision: revisions.get(order.id) }));
  current.goal = targetSets[id].ratio;
  current.phase = 'execute';
  const fit = current.plan.budget.machinist + current.plan.budget.deputy;
  const load = current.orders.reduce((sum, o) => sum + (o.cursor < 2 ? o.machine : 0), 0);
  current.proof.push(evidence('OP-PLAN-0' + current.week, 'Wochenplan',
    `Ziel ${current.goal} % Termintreue · ${load} Min. CNC-Arbeitsbedarf bei ${fit} verfügbaren qualifizierten Personalminuten · ${current.plan.dueDateForecast} Aufträge voraussichtlich pünktlich.`));
  if (current.plan.shortages.length) current.proof.push(evidence('OP-ENG-0' + current.week,
    'Überlast und offene Aufgaben', current.plan.shortages.map(item => item.orderId + ' · ' + item.step + ': ' + item.reason).join(' · ')));
}

function runWeek(state, context) {
  const { current } = state;
  const actual = makePlan(state, current.plan.strategy, context);
  if (state.focus) {
    const baseline = makePlan({ ...state, focus: false }, current.plan.strategy, context);
    current.comparison = {
      onTimeBefore: baseline.dueDateForecast, onTimeAfter: actual.dueDateForecast,
      slotsBefore: baseline.budget.deputy, slotsAfter: actual.budget.deputy,
    };
  }
  current.actual = actual;
  current.actualBlocks = actual.blocks;
  const checked = actual.result.filter(order => order.cursor === 3);
  current.inspectedUnits = checked.reduce((units, order) => units + order.units, 0);
  current.scrap = current.week === 1 && checked.length && (context.measure ?? context.selectedMeasure) !== 'checklist' ? 1 : 0;
  current.checked = checked;
  current.repairOrder = current.scrap ? checked[0] : null;
  current.phase = current.repairOrder ? 'quality' : 'close';
  current.proof.push(evidence('OP-IST-0' + current.week, 'Fertigungsnachweis',
    `${checked.length} Lose geprüft · ${current.inspectedUnits} Stück geprüft · Anweisungen ${(context.releaseRefs ?? []).join(', ') || 'freigegeben im Übungsweg'}.`));
  if (current.repairOrder) current.proof.push(evidence('OP-QLT', 'Maßabweichung sperrt Los',
    `${current.repairOrder.id} · Ein Werkstück außerhalb Toleranz ausgesondert. Das Los bleibt bis zum kontrollierten Ersatzlauf gesperrt.`));
}

function rework(state) {
  const { current } = state;
  const order = current.repairOrder;
  const work = current.actual;
  const setup = { orderId: order.id, revision: 'Maßabweichung', step: 'rework', stepName: 'Ersatzteil fertigen' };
  const repair = ['machinist', 'deputy'].map(person => work.slots[person] >= 15 ? person : null).find(Boolean);
  const replacement = repair && reserve(work.slots, work.allocations, repair, true, 15, order.completionDay * minutesPerDay,
    setup, current.week);
  const check = replacement && reserve(work.slots, work.allocations, 'inspector', false, 10, replacement.elapsedEnd,
    { ...setup, step: 'recheck', stepName: 'Ersatzteil nachprüfen' }, current.week);
  current.inspectedUnits += check ? 1 : 0;
  for (const block of [replacement, check].filter(Boolean)) current.actualBlocks.push(block);
  if (check) {
    order.completionDay = check.day;
    order.completionDate = check.date;
    order.completionDateIndex = (current.week - 1) * 5 + check.day;
    current.proof.push(evidence('OP-QLT-FREI', 'Nachprüfung bestanden',
      `${order.id} · Ersatzteil am ${check.date} geprüft. Das vollständige Los kann ausgeliefert werden.`));
  } else {
    order.cursor = 1;
    delete order.completionDateIndex;
    delete order.completionDate;
    delete order.completionDay;
    current.proof.push(evidence('OP-QLT-WIEDER', 'Ersatzlauf in Folgewoche',
      `${order.id} bleibt zurückgestellt. In der laufenden Woche steht keine vollständige Fertigungs- und Prüfzeit mehr zur Verfügung.`));
  }
  current.repairOrder = null;
  current.phase = 'close';
}

function closeWeek(state) {
  const { current } = state;
  const { week, intake, actual, actualBlocks, inspectedUnits, scrap } = current;
  const completed = actual.result.filter(order => order.cursor === 3);
  const deferred = actual.result.filter(order => order.cursor < 3);
  const due = current.orders.filter(order => order.dueDateIndex <= week * 5);
  const onTime = completed.filter(order => order.completionDateIndex <= order.dueDateIndex);
  const onTimeDue = onTime.filter(order => order.dueDateIndex <= week * 5).length;
  const daysTotal = completed.reduce((days, order) => days + order.completionDateIndex - (order.arrivalWeek - 1) * 5, 0);
  const prior = state.reports.at(-1);
  const actualUsed = Object.fromEntries(Object.keys(actual.budget).map(key => [key, actual.budget[key] - actual.slots[key]]));
  const actualCostCents = actualBlocks.reduce((sum, block) => sum + block.costCents, 0);
  const stats = { incoming: intake.length, daysTotal, delivered: completed.length, due: due.length, onTime: onTimeDue,
    scrap, inspectedUnits };
  const report = { week, start: current.start, planRef: 'OP-PLAN-0' + week, actualRef: 'OP-IST-0' + week,
    stats, goal: current.goal, planned: current.plan.blocks, actual: actualBlocks, plannedUsed: current.plan.used,
    actualUsed, plannedCostCents: current.plan.costCents, actualCostCents, backlog: deferred.length,
    delivered: completed.map(row => ({ id: row.id, plannedDate: current.plan.result.find(p => p.id === row.id)?.completionDate ?? null,
      actualDate: row.completionDate, dueDateIndex: row.dueDateIndex })),
    lessonRef: null, comparison: current.comparison ?? null };
  if (prior) {
    const variation = stats.due && prior.stats.due
      ? Math.round((stats.onTime / stats.due - prior.stats.onTime / prior.stats.due) * 1000) / 10 : null;
    report.variation = variation;
    report.lessonRef = prior.followUp?.ref ?? null;
  }
  current.proof.push(evidence('OP-W0' + week, 'Betriebsstatistik Woche ' + week,
    `Auftragseingang ${stats.incoming} Aufträge aus ${intake.map(o => o.id).join(', ')} · Durchlaufzeit ${stats.delivered ? Math.round(stats.daysTotal / stats.delivered * 10) / 10 : 'offen'} Arbeitstage (${stats.daysTotal} Tage ÷ ${stats.delivered} ausgelieferte Aufträge) · Termintreue ${percent(stats.onTime, stats.due)} (${stats.onTime} pünktlich ÷ ${stats.due} bis Wochenabschluss fällige Aufträge) · Ausschuss ${percent(stats.scrap, stats.inspectedUnits)} (${stats.scrap} Stück Ausschuss ÷ ${stats.inspectedUnits} geprüfte Stück) · Rückstand ${deferred.length} Aufträge.`));
  current.proof.push(evidence('OP-KOST-0' + week, 'Kapazität, Termine und Kosten',
    `CNC ${current.plan.used.cnc} geplant / ${actualUsed.cnc} Ist Min. · Prozesskosten ${eu(current.plan.costCents)} geplant / ${eu(actualCostCents)} Ist · ${completed.map(row => row.id + ' ' + row.completionDate).join(', ')}.`));
  if (prior?.followUp) {
    current.proof.push(evidence('OP-WIRK-0' + week, 'Folgewirkung prüfen',
      `${prior.followUp.label} aus ${prior.followUp.ref} · Termintreue ggü. Vorwoche ${report.variation ?? 'offen'} Prozentpunkte · Rückstand ${prior.backlog} → ${report.backlog}.`));
  }
  if (report.comparison) current.proof.push(evidence('OP-GEGEN-0' + week, 'Gegenprobe ohne Umplanung',
    `Im selben Auftragsmix ${report.comparison.onTimeBefore} → ${report.comparison.onTimeAfter} voraussichtlich pünktliche Aufträge. Reservierte qualifizierte Vertretung ${report.comparison.slotsBefore} → ${report.comparison.slotsAfter} Min. Die Zusatzzeit kommt aus einer neu zugeordneten internen Reserve.`));
  state.reports.push(report);
  state.backlog = deferred;
  current.phase = week === weekStarts.length ? 'complete' : 'followup';
}

function actionsFor(state, context) {
  const { current } = state;
  if (!state.personnel) return [
    action('reserve-cover', 'Schichtübergabe mit qualifizierter Vertretung organisieren'),
    action('book-training', 'Entwicklungsweg buchen und Vertretung ab Woche 2 aufbauen'),
  ];
  if (current.phase === 'complete') return [];
  const more = [];
  if (state.personnel === 'training' && current.week >= 2 && !state.qualified && current.phase === 'plan') {
    more.push(action('confirm-training', 'Abschluss des Lernauftrags mit Maßprotokoll nachweisen'));
  }
  if (current.phase === 'plan') {
    if (context.licensed || context.licenseAllowed) {
      if (!state.licenseOrder) more.push(action('queue-licensed-lot', 'Lizenziertes Los V7-KL-21 einplanen'));
    } else if (!current.denied.includes('try-licensed-lot')) {
      more.push(action('try-licensed-lot', 'Herstellungsfreigabe für lizenziertes Los V7-KL-21 prüfen'));
    }
    const targets = state.focus ? [['plan-due-date', targetSets['plan-due-date']]] : Object.entries(targetSets);
    return [...more, ...targets.map(([id, value]) => action(id, value.label))];
  }
  if (current.phase === 'execute') {
    if (!state.safetyReleased && !current.denied.includes('try-unsafe')) more.push(action('try-unsafe', 'Start ohne Maschinenfreigabe prüfen'));
    if (!state.safetyReleased) more.push(action('safety-release', 'Schutz und Einweisung prüfen, Maschine freigeben'));
    if (context.releasedInstructions === false && !current.denied.includes('try-instruction-block')) {
      more.push(action('try-instruction-block', 'Sperre bei fehlender wirksamer Arbeitsanweisung prüfen'));
    }
    if (context.releasedInstructions !== false && state.safetyReleased) more.push(action('execute-week', 'Wochenplan ausführen'));
    return more;
  }
  if (current.phase === 'quality') return [action('rework-first-lot', 'Ersatz fertigen, nachprüfen und Los freigeben')];
  if (current.phase === 'close') return [action('close-week', 'Woche auswerten und abschließen')];
  return [
    action('focus-backlog', 'Abweichung bearbeiten: Rückstand und fällige Aufträge priorisieren'),
    action('keep-priority', 'Vergleich fortführen: bisheriges Planungsprinzip beibehalten'),
  ];
}

function apply(state, id, context) {
  const { current } = state;
  if (id === 'reserve-cover' || id === 'book-training') {
    state.personnel = id === 'reserve-cover' ? 'reserve' : 'training';
    const selected = id === 'reserve-cover'
      ? 'Aylin stimmt die Schichtübergabe ab (15 Min.). Noah übernimmt als bereits qualifizierte Vertretung verfügbare CNC-Blöcke. Jochen bleibt für Maßprüfung zuständig.'
      : 'Aylin organisiert den Lernauftrag (45 Min.). Nach Einweisung übt Noah das Rüsten und Bedienen 45 Minuten an der CNC unter Aufsicht von Mira. Jochen plant 45 Minuten für Messprotokoll und Prüfschicht. Noah darf CNC erst nach geprüftem Lernziel vertreten.';
    current.proof.push(evidence('OP-ENG', 'Personalengpass', '180 Min. Bedarf an CNC-Arbeit stehen in Woche 1 nur 125 qualifizierte Min. gegenüber.'));
    current.proof.push(evidence('OP-PE', 'Personal- und Aufgabenentscheidung', selected));
  } else if (id === 'confirm-training') {
    state.qualified = true;
    current.proof.push(evidence('OP-PE-ABS', 'Entwicklungsziel geprüft', 'Nach Einweisung hat Noah die CNC unter Miras Aufsicht gerüstet und bedient. Drei im Maßprotokoll belegte Werkstücke liegen in Toleranz. Der Lernnachweis schaltet die interne Fall-Vertretung frei. Die gesonderte Maschinenfreigabe bleibt Voraussetzung für jeden Produktionslauf.'));
  } else if (Object.hasOwn(targetSets, id)) {
    const choice = state.focus ? 'plan-due-date' : id;
    issueWeekPlan(state, choice, context);
  } else if (id === 'try-unsafe' || id === 'try-instruction-block' || id === 'try-licensed-lot') {
    current.denied.push(id);
    const details = {
      'try-unsafe': ['OP-FREI-SPERRE', 'Maschinenstart gesperrt', 'Freigabenachweis zur Schutzeinrichtung und Unterweisung fehlt. Keine Arbeit begonnen.'],
      'try-instruction-block': ['OP-AA-SPERRE', 'Arbeitsanweisung gesperrt', 'Wirksame Arbeitsanweisung fehlt oder ist veraltet. Keine Arbeit begonnen.'],
      'try-licensed-lot': ['OP-LIZ-SPERRE', 'Lizenzlos gesperrt', 'Das wirksame Herstellungsrecht für V7-KL-21 fehlt. Diese Sperre ist unabhängig von Personal- und Geräteprüfung. Keine Arbeitsblöcke angelegt.'],
    };
    current.proof.push(evidence(...details[id]));
  } else if (id === 'safety-release') {
    state.safetyReleased = true;
    current.proof.push(evidence('OP-FREI', 'Maschinenfreigabe bestätigt', 'Jochen belegt die Schutzprüfung. Aylin dokumentiert die Einweisung sowie im Entwicklungsweg die zulässige Arbeit unter Miras Aufsicht. Freigabe der Maschine und Befugnisse der Personen gelten getrennt im Übungsfall.'));
  } else if (id === 'queue-licensed-lot') {
    state.licenseOrder = true;
    const order = { id: 'AU-LIZ-01', title: 'Lizenzlos V7-KL-21', units: 5, machine: 45,
      arrivalWeek: current.week, dueDateIndex: current.week * 5, cursor: 0, licenseRequired: true };
    current.intake.push(order);
    current.orders.push(order);
    current.proof.push(evidence('OP-LIZ-FREI', 'Lizenzlos aufgenommen', 'Herstellungsrecht besteht im geprüften Zeitraum. CNC-Freigabe und qualifiziertes Personal werden weiterhin separat geprüft.'));
  } else if (id === 'execute-week') runWeek(state, context);
  else if (id === 'rework-first-lot') rework(state);
  else if (id === 'close-week') closeWeek(state);
  else {
    const prior = state.reports.at(-1);
    const focus = id === 'focus-backlog';
    state.focus = focus;
    prior.followUp = { id, label: focus ? 'Frühfällige Aufträge in der Folgewoche priorisieren' : 'Planprinzip beibehalten',
      ref: 'OP-FOLGE-0' + current.week };
    current.proof.push(evidence(prior.followUp.ref, 'Auf Wochenabweichung reagieren',
      focus ? 'Frühfällige Rückstände zuerst. Die Folgeplanung reserviert 30 Minuten qualifizierte interne Vertretung, soweit am Standort vorhanden.' : 'Der gewählte Wochenplan bleibt als Vergleich steuerbar.'));
    state.history.push(...current.proof);
    state.current = startWeek(current.week + 1, state.backlog);
  }
}

function summarize(state) {
  const { current } = state;
  const summary = [
    `Woche ${current.week} · ${current.start} · ${current.orders.length} offene oder eingeplante Aufträge`,
    standardFunding,
    ...current.orders.map(order => `${order.id} · ${order.title} · ${order.units} Stück · Fällig ${dateFor(Math.floor((order.dueDateIndex - 1) / 5) + 1, (order.dueDateIndex - 1) % 5 + 1)}`),
  ];
  if (current.plan) {
    summary.push('Plan · automatisch erzeugte Arbeitsblöcke', ...current.plan.blocks.map(showWork));
    for (const conflict of current.plan.shortages) {
      summary.push(`Offen · ${conflict.orderId} · ${conflict.step} · ${conflict.reason}`);
    }
  }
  if (current.actual) {
    summary.push('Ist · ausgeführte Arbeitsblöcke', ...current.actualBlocks.map(showWork));
  }
  return summary;
}

/**
 * Each action replays against its recorded cross-domain snapshot. Standalone callers can omit
 * contexts. Integration supplies [one snapshot per action, live snapshot].
 */
export function projectOperations(events, contexts = {}) {
  if (!Array.isArray(events)) throw new TypeError('Betriebsvorgänge brauchen eine geordnete Aktionsliste.');
  const history = Array.isArray(contexts) ? contexts : contexts.history;
  const liveContext = Array.isArray(contexts) ? contexts.at(-1) ?? {} : contexts.current ?? contexts;
  const state = { current: startWeek(1), reports: [], history: [], backlog: [], personnel: null,
    qualified: false, safetyReleased: false, focus: false, licenseOrder: false };
  for (const [index, id] of events.entries()) {
    const context = history?.[index] ?? liveContext;
    if (!actionsFor(state, context).some(option => option.id === id)) {
      throw new Error('Betriebsaktion derzeit nicht zulässig: ' + id);
    }
    apply(state, id, context);
  }
  return {
    title: 'Aufträge, Kapazität und Betriebsstatistik',
    week: state.current.week, stage: state.current.phase, personnel: state.personnel,
    qualified: state.qualified, safetyReleased: state.safetyReleased, complete: state.current.phase === 'complete',
    summary: summarize(state), actions: actionsFor(state, liveContext),
    evidence: [...state.history, ...state.current.proof],
    reports: state.reports, plan: state.current.plan ?? null, actualBlocks: state.current.actualBlocks,
    orders: state.current.orders, priority: state.focus ? 'due-date' : null,
  };
}

/** Use the same finite resource scheduler for versioned optimizer scenarios. */
export function planOperationsComparison({ week, orders, budget, strategy, context = {}, bookings = [], repair = false }) {
  const state = { current: { week, orders }, comparisonBudget: budget, comparisonBookings: bookings };
  const output = makePlan(state, strategy, context);
  if (!repair) return { ...output, correction: [] };
  const firstCompleted = output.result.find(row => row.cursor === 3);
  if (!firstCompleted) return { ...output, correction: [] };
  state.current = {
    week, actual: output, actualBlocks: output.blocks, inspectedUnits: 0, repairOrder: firstCompleted, proof: [],
  };
  rework(state);
  return { ...output,
    used: Object.fromEntries(Object.keys(budget).map(key => [key, budget[key] - output.slots[key]])),
    costCents: output.blocks.reduce((sum, block) => sum + block.costCents, 0), correction: state.current.proof,
  };
}
