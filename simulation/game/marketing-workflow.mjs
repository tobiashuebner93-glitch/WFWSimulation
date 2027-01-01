import { campaignCostCents } from './environment.mjs';
import { isWorkday, isoDay } from './profile.mjs';
import { marketingAssignment } from './delegation-planning.mjs';

const measures = {
  targeted: { name: 'Regionale B2B-Direktansprache', segment: 'kauf', baseUplift: 8, minutes: 90, activeDays: 14 },
  fair: { name: 'Fachmesse für Sonderanfertigungen', segment: 'werk', baseUplift: 14, minutes: 180, activeDays: 28 },
};

const learning = {
  targeted: {
    question: 'Das Budget für die Direktansprache steigt. Welche Kennzahl zeigt am besten, ob sich die zusätzlichen Ausgaben wirtschaftlich lohnen?',
    options: ['Zusätzliche Reichweite je Euro', 'Zusätzlicher Deckungsbeitrag der gewonnenen Aufträge abzüglich Mehrkosten', 'Umsatzsumme aller angesprochenen Betriebe'],
    correctOption: 1,
    explanation: 'Entscheidend ist der zusätzliche Deckungsbeitrag aus den gewonnenen Aufträgen. Reichweite und Umsatz allein erfassen variable Auftragskosten und die zusätzlichen Werbekosten nicht.',
  },
  fair: {
    question: 'Die Messe hat viele Kontakte für Sonderanfertigungen geliefert. Wie prüfst du, ob eine Wiederholung sinnvoll ist?',
    options: ['Qualifizierte Kontakte der Messe bis zum Auftrag verfolgen und ihren Deckungsbeitrag den Messe- und Nachfasskosten gegenüberstellen', 'Die Besucherzahl mit dem Vorjahr vergleichen', 'Alle im Folgemonat eingehenden Aufträge als Messeerfolg bewerten'],
    correctOption: 0,
    explanation: 'Verknüpfe qualifizierte Kontakte mit späteren Aufträgen. Ein gemeinsamer Zeitraum verbindet die Kontakte noch nicht mit dem Messeauftritt.',
  },
};

const validId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value);
const validAmount = value => Number.isSafeInteger(value) && value >= 0;
const validDay = day => Number.isSafeInteger(day) && day >= 0 && day <= 365_000;

export function quoteMarketingMeasure(kind, budgetCents) {
  if (!Object.hasOwn(measures, kind)) throw new RangeError('Unbekannte Marketingmaßnahme.');
  const { baseUplift, ...measure } = measures[kind];
  const baseline = campaignCostCents(kind);
  const minBudgetCents = Math.ceil(baseline / 2);
  const maxBudgetCents = Math.floor(baseline * 1.5);
  if (!validAmount(budgetCents) || budgetCents < minBudgetCents || budgetCents > maxBudgetCents) {
    throw new RangeError('Das Budget muss im angezeigten Modellkorridor liegen.');
  }
  const uplift = Math.round(baseUplift * Math.sqrt(budgetCents / baseline));
  return { kind, ...measure, budgetCents, minBudgetCents, maxBudgetCents, uplift };
}

export function previewDirectApproach(ops, goal, day, employeeId, budgetCents, active, kind = 'targeted') {
  const measure = quoteMarketingMeasure(kind, budgetCents);
  const assignment = marketingAssignment(ops, employeeId, day);
  let startDay = day + 1;
  while (!isWorkday(startDay)) startDay++;
  const endDay = startDay + measure.activeDays - 1;
  let blocked = null;
  if (active) blocked = 'Es läuft bereits eine Kampagne.';
  else if (kind === 'targeted' && (goal?.metric !== 'new-purchase-inquiries' || goal.dueDate < isoDay(startDay))) {
    blocked = 'Wähle ein Ziel für neue Kaufanfragen mit Termin ab dem ersten Wirkungstag.';
  } else if (!assignment.available) blocked = 'Die Person ist heute nicht verfügbar.';
  else if (!assignment.authorized) blocked = 'Die Marketingbefugnis fehlt.';
  else if (!assignment.qualified) blocked = 'Der Marketingkompetenznachweis fehlt.';
  else if (assignment.availableMinutes < measure.minutes) blocked = 'Die freie Arbeitszeit reicht nicht aus.';
  return { ...measure, goal, assignment, startDay, endDay, blocked };
}

export function prepareDirectApproach(ops, plan, goal, day, active, availableBudgetCents) {
  if (!plan || plan.assignment.day !== day) throw new RangeError('Für heute fehlt eine bestätigte Planung.');
  const current = previewDirectApproach(ops, goal, day, plan.assignment.employeeId, plan.budgetCents, active, plan.kind);
  if (current.blocked) throw new RangeError(current.blocked);
  const event = { id: plan.id, day };
  const draft = applyMarketingWorkflow(createMarketingWorkflow(),
    { ...event, type: 'plan', kind: current.kind, budgetCents: plan.budgetCents });
  const worked = applyMarketingWorkflow(draft.state, {
    ...event, type: 'work', workId: plan.id, employeeId: current.assignment.employeeId, minutes: current.minutes,
  }, { assignment: current.assignment });
  const released = applyMarketingWorkflow(worked.state, { ...event, type: 'release' },
    { canRelease: true, availableBudgetCents });
  return { work: worked.effects[0], expense: released.effects[0], assignment: current.assignment };
}

export function marketingTransferQuestion(kind) {
  if (!Object.hasOwn(learning, kind)) throw new RangeError('Unbekannte Marketingmaßnahme.');
  return structuredClone(learning[kind]);
}

export function directApproachReview(campaign, orders, day) {
  const relevant = orders.filter(order => order.campaignId === campaign.id && order.kind === 'kauf');
  const accepted = relevant.filter(order => Number.isSafeInteger(order.acceptedDay) &&
    order.acceptedDay <= campaign.endDay);
  const question = marketingTransferQuestion('targeted');
  const answer = campaign.reviewAnswer;
  const feedback = answer === undefined ? null : [
    'Reichweite zeigt, wie viele Menschen du erreicht hast. Sie sagt nichts über den Ertrag der Aufträge aus.',
    'Der zusätzliche Deckungsbeitrag muss die zusätzlichen Werbekosten decken.',
    'Vom Umsatz musst du zunächst die variablen Kosten der Aufträge abziehen.',
  ][answer];
  return {
    campaignId: campaign.id, workId: campaign.workId, expenseId: campaign.expenseId,
    start: isoDay(campaign.startDay), end: isoDay(campaign.endDay),
    minutes: campaign.minutes, costCents: campaign.amount, additional: campaign.additionalIds.length, additionalIds: [...campaign.additionalIds],
    requestIds: relevant.map(order => order.id), acceptedIds: accepted.map(order => order.id),
    available: day > campaign.endDay, question: 'Welche Kennzahl zeigt, ob sich diese Direktansprache wirtschaftlich gelohnt hat?', options: question.options,
    ...(feedback ? { answer, feedback, explanation: question.explanation } : {}),
  };
}

export function availableMarketingMeasures() {
  return Object.keys(measures).map(kind => quoteMarketingMeasure(kind, campaignCostCents(kind)));
}

export function createMarketingWorkflow() {
  return { lastDay: null, campaigns: [] };
}

export function applyMarketingWorkflow(state, event, context = {}) {
  const { type, id, day } = event;
  if (!validId(id) || !validDay(day) || (state.lastDay !== null && day < state.lastDay)) {
    throw new RangeError('Ungültiger Beleg oder zurückdatierter Betriebstag.');
  }
  const existing = state.campaigns.find(campaign => campaign.id === id);
  const complete = (campaigns, effects = []) => ({ state: { lastDay: day, campaigns }, effects });
  if (type === 'plan') {
    if (existing) throw new RangeError('Der Kampagnenbeleg ist bereits vorhanden.');
    const quote = quoteMarketingMeasure(event.kind, event.budgetCents);
    return complete([...state.campaigns, { ...quote, id, plannedDay: day, work: [], releasedDay: null }]);
  }
  if (!existing || existing.releasedDay !== null) throw new RangeError('Die Maßnahme ist nicht mehr bearbeitbar.');
  const update = (campaign, effects) => complete(state.campaigns.map(row => row.id === id ? campaign : row), effects);
  const worked = existing.work.reduce((total, row) => total + row.minutes, 0);

  if (type === 'work') {
    const { employeeId, workId, minutes } = event;
    const evidence = context.assignment;
    const duplicate = state.campaigns.some(campaign => campaign.work.some(row => row.id === workId));
    if (!isWorkday(day) || !validId(employeeId) || !validId(workId) || duplicate ||
        !validAmount(minutes) || minutes < 1 || minutes > existing.minutes - worked ||
        evidence?.employeeId !== employeeId || evidence.day !== day || evidence.authorized !== true || evidence.qualified !== true ||
        !validAmount(evidence.availableMinutes) || evidence.availableMinutes < minutes) {
      throw new RangeError('Arbeitsbeleg benötigt freie Minuten und eine berechtigte, qualifizierte Person.');
    }
    return update({ ...existing, work: [...existing.work, { id: workId, employeeId, day, minutes }] }, [
      { type: 'reserve-marketing-work', id: 'MARKETING-WORK:' + workId, employeeId, day, minutes },
    ]);
  }
  if (type === 'release') {
    if (context.canRelease !== true || worked !== existing.minutes || !validAmount(context.availableBudgetCents) ||
        context.availableBudgetCents < existing.budgetCents ||
        state.campaigns.some(campaign => campaign.kind === existing.kind && campaign.releasedDay === day)) {
      throw new RangeError('Freigabe erfordert vollständige Arbeit, verfügbares Budget und eine einmalige Maßnahme je Tag.');
    }
    const effect = { id: 'WERBUNG:WORKFLOW:' + id, kind: 'marketing-expense', amount: existing.budgetCents,
      orderId: null, campaignId: id, day };
    return update({ ...existing, releasedDay: day }, [effect]);
  }
  throw new RangeError('Unbekannter Marketingvorgang.');
}

export function activeMarketingUplift(state, segment, day) {
  if (!validDay(day)) throw new RangeError('Ungültiger Betriebstag.');
  return state.campaigns.reduce((best, row) => row.releasedDay !== null && row.releasedDay <= day &&
    day - row.releasedDay < row.activeDays && row.segment === segment ? Math.max(best, row.uplift) : best, 0);
}
