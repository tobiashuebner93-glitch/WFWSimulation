const wbqSource = 'https://www.gesetze-im-internet.de/wfachwprv/__4.html';

function action(id, label) {
  return { id, label };
}

function evidence(id, title, detail) {
  return { id, title, detail };
}

const people = {
  lead: 'Mara · Werkstattleitung',
  scheduler: 'Nina · Arbeitsvorbereitung',
  machinist: 'Tom · Fertigung',
  deputy: 'Lina · Mehrfachqualifikation',
  reviewer: 'Sam · Qualitätssicherung',
};

const variants = {
  central: {
    title: 'Freigaben zentral bei der Werkstattleitung bündeln',
    approvals: ['lead', 'lead', 'lead'],
    approvalDeputies: ['deputy', 'deputy', 'reviewer'],
  },
  distributed: {
    title: 'Fachfreigaben dezentral vergeben',
    approvals: ['scheduler', 'machinist', 'reviewer'],
    approvalDeputies: ['deputy', 'deputy', 'lead'],
  },
};

const work = [
  { id: 'prepare', title: 'Arbeitsplan vorbereiten', competence: 'Arbeitsvorbereitung', owner: 'scheduler', deputy: 'deputy', minutes: 45 },
  { id: 'machine', title: 'Acht Wellen fertigen', competence: 'CNC-Fertigung', owner: 'machinist', deputy: 'deputy', minutes: 120 },
  { id: 'check', title: 'Maßprüfung dokumentieren', competence: 'Qualitätssicherung', owner: 'reviewer', deputy: 'deputy', minutes: 35 },
];

export const organizationCases = Object.freeze([
  Object.freeze({ id: 'organization', title: 'Auftrag bei Personalausfall organisieren',
    context: 'Auftrag AU-620 verlangt acht Wellen. Arbeitsvorbereitung, Fertigung und Maßprüfung brauchen jeweils Aufgabe, Verantwortung, Vertretung und Freigabe. Wähle eine Organisationsform. Die geeignete Vertretung wurde für diese Schicht eingeplant.',
    source: wbqSource, reference: 'AU-620' }),
  Object.freeze({ id: 'delegation', title: 'Arbeitsplanung delegieren',
    context: 'Personalakte SK-621: Nina kennt Arbeitspläne für acht Wellen. Ben hat hier nur Transportkompetenz. Die Planung braucht eine verantwortliche Person und einen Rückmeldetermin.',
    source: wbqSource, reference: 'SK-621' }),
  Object.freeze({ id: 'feedback', title: 'Rückmeldung zur Maßprüfung',
    context: 'Prüfprotokoll QS-622: Drei von acht Wellen wurden ohne dokumentierten Messwert weitergegeben. Die betroffene Person kann die Prüfung nachholen.',
    source: wbqSource, reference: 'QS-622' }),
  Object.freeze({ id: 'training', title: 'Kompetenzlücke in der Maßprüfung schließen',
    context: 'Entwicklungsakte PE-623: Ben arbeitet im internen Materialtransport. Für die spätere Maßprüfung fehlen Übung und ein dokumentierter Kompetenznachweis. Im Szenario kostet der Kurs 180 € und bindet am 3. und 4. Mai 2027 je zwei Arbeitsstunden.',
    source: wbqSource, reference: 'PE-623' }),
]);

export function organizationEvent(actionId) {
  if (typeof actionId !== 'string' || actionId.length === 0) throw new TypeError('Aktionskennung erforderlich.');
  return { actionId };
}

function initialState(caseId) {
  switch (caseId) {
    case 'organization':
      return { variantId: null, absence: false, attempted: false, backup: false, assigned: [], approved: [], completed: [], evidence: [] };
    case 'delegation':
      return { selection: null, responsible: null, followUpDate: null, delegationRecorded: false, evidence: [] };
    case 'feedback':
      return { selection: null, checksOutstanding: 3, feedbackDocumented: false, evidence: [] };
    case 'training':
      return { phase: 'choice', blockedMinutes: 0, trainingCostsCents: 0, competencies: ['Materialtransport'],
        reservations: [], elapsedDays: 0, evidence: [] };
    default:
      throw new RangeError('Unbekannter Organisationsfall.');
  }
}

function organizationOptions(state) {
  if (!state.variantId) return Object.entries(variants).map(([id, entry]) => action(id, entry.title));
  if (!state.absence) return [action('report-absence', 'Ausfall von Tom erfassen · 03.05.2027')];

  const task = work[state.completed.length];
  if (!task) return [];
  const assigned = state.assigned.includes(task.id);
  const approved = state.approved.includes(task.id);
  const options = [];
  if (!state.attempted && !approved) options.push(action('wrong-approval', 'Freigabe durch unberechtigte Person versuchen'));
  if (!assigned && task.id === 'machine' && !state.backup) {
    options.push(action('activate-backup', 'Qualifizierte Vertretung nach Einsatzakte SO-620 einsetzen'));
  } else if (!assigned) {
    options.push(action('assign-' + task.id, task.title + ' zuweisen'));
  } else if (!approved) {
    const variant = variants[state.variantId];
    const index = state.completed.length;
    const approver = variant.approvals[index] === 'machinist' && state.absence
      ? variant.approvalDeputies[index] : variant.approvals[index];
    options.push(action('approve-' + task.id, 'Freigabe durch ' + people[approver] + ' erfassen'));
  } else {
    options.push(action('complete-' + task.id, task.title + ' abschließen'));
  }
  return options;
}

function optionsFor(caseId, state) {
  switch (caseId) {
    case 'organization':
      return organizationOptions(state);
    case 'delegation':
      return state.selection === null
        ? [action('delegate-skilled', 'An Nina mit Rückmeldetermin delegieren'), action('delegate-unskilled', 'An Ben ohne Arbeitsplanungskompetenz delegieren')]
        : [];
    case 'feedback':
      return state.selection === null
        ? [action('feedback-specific', 'Drei fehlende Messwerte besprechen und Nachprüfung beauftragen'), action('feedback-vague', 'Nur pauschal zur Sorgfalt auffordern')]
        : [];
    case 'training':
      if (state.phase === 'choice') return [
        action('book-course', 'Weiterbildung für 180 € buchen'),
        action('defer-course', 'Kurs verschieben und Ben vorerst im Transport lassen'),
      ];
      if (state.phase === 'booked') return [action('advance-training', 'Beide reservierten Kurstermine durchführen')];
      if (state.phase === 'attended') return [action('certify-training', 'Dokumentierten Kompetenznachweis erfassen')];
      return [];
  }
}

function applyOrganization(state, id) {
  if (Object.hasOwn(variants, id)) {
    state.variantId = id;
    state.evidence.push(evidence('ORG-620', 'Organisationsvariante gewählt', variants[id].title + ' · Auftrag AU-620'));
    return;
  }
  if (id === 'report-absence') {
    state.absence = true;
    state.evidence.push(evidence('ABW-620', 'Personalausfall belegt', '03.05.2027 · Tom steht für die Fertigung in dieser Schicht nicht zur Verfügung.'));
    return;
  }
  if (id === 'wrong-approval') {
    state.attempted = true;
    state.evidence.push(evidence('SPERRE-620', 'Freigabe abgewiesen',
      'Ben aus dem internen Transport besitzt für diese Aufgabe keine Freigabeberechtigung. Keine Änderung der Aufgabenfreigabe.'));
    return;
  }
  if (id === 'activate-backup') {
    state.backup = true;
    state.evidence.push(evidence('SO-620', 'Vertretung belegt',
      '03.05.2027 · Lina hat CNC-Fertigungskompetenz, ist laut Einsatzakte verfügbar und übernimmt Toms Fertigungsauftrag.'));
    return;
  }

  const index = state.completed.length;
  const task = work[index];
  const variant = variants[state.variantId];
  const owner = task.id === 'machine' && state.backup ? task.deputy : task.owner;
  const approver = variant.approvals[index] === 'machinist' && state.absence
    ? variant.approvalDeputies[index] : variant.approvals[index];
  if (id === 'assign-' + task.id) {
    state.assigned.push(task.id);
    state.evidence.push(evidence('ZU-620-' + task.id, task.title + ' zugewiesen',
      people[owner] + ' · Kompetenz ' + task.competence + ' · ' + task.minutes + ' Min.'));
  } else if (id === 'approve-' + task.id) {
    state.approved.push(task.id);
    state.evidence.push(evidence('FR-620-' + task.id, task.title + ' freigegeben', people[approver]));
  } else {
    state.completed.push(task.id);
    state.evidence.push(evidence('ER-620-' + task.id, task.title + ' abgeschlossen', 'Arbeitsbeleg AU-620 · ' + task.minutes + ' Min.'));
  }
}

function applyPersonal(caseId, state, id) {
  if (caseId === 'delegation') {
    const qualified = id === 'delegate-skilled';
    state.selection = id;
    if (qualified) {
      state.responsible = 'scheduler';
      state.followUpDate = '2027-05-04';
      state.delegationRecorded = true;
    }
    state.evidence.push(qualified
      ? evidence('DE-621', 'Aufgabe an Nina delegiert', 'SK-621 bestätigt Kompetenz. Nina meldet den Arbeitsplan am 04.05.2027 zurück.')
      : evidence('DE-SPERRE-621', 'Zuweisung wegen fehlender Kompetenz gesperrt', 'SK-621 weist Ben nur für Transport aus. Der Arbeitsplan bleibt offen.'));
    return;
  }
  if (caseId === 'feedback') {
    const specific = id === 'feedback-specific';
    state.selection = id;
    if (specific) state.feedbackDocumented = true;
    state.evidence.push(specific
      ? evidence('FB-622', 'Nachprüfung terminiert', 'QS-622 · Drei fehlende Messwerte werden am 04.05.2027 nacherfasst. Bis zum Prüfbeleg bleiben die drei Wellen gesperrt.')
      : evidence('FB-OFFEN-622', 'Kein überprüfbarer Folgeschritt', 'QS-622 · Ein pauschaler Appell benennt weder Maßnahme noch Termin. Drei Messwerte bleiben ohne Nachprüfauftrag.'));
    return;
  }
  if (id === 'defer-course') {
    state.phase = 'deferred';
    state.evidence.push(evidence('PE-OFFEN-623', 'Weiterbildung verschoben', 'Ben bleibt im Transport. Die Kompetenzlücke bleibt offen.'));
  } else if (id === 'book-course') {
    state.phase = 'booked';
    state.reservations = [{ date: '2027-05-03', minutes: 120 }, { date: '2027-05-04', minutes: 120 }];
    state.blockedMinutes = 240;
    state.trainingCostsCents = 18000;
    state.evidence.push(evidence('BU-623', 'Kurs belegt', '03.05. und 04.05.2027 je 120 Min. reserviert · 180,00 € Szenariokosten.'));
  } else if (id === 'advance-training') {
    state.phase = 'attended';
    state.elapsedDays = state.reservations.length;
    state.evidence.push(evidence('TE-623', 'Kursteilnahme dokumentiert', 'Zwei Kurstermine durchgeführt. Der Kompetenznachweis ist noch offen.'));
  } else {
    state.phase = 'certified';
    state.competencies.push('Maßprüfung (interner Szenarionachweis)');
    state.evidence.push(evidence('KN-623', 'Kompetenznachweis erfasst', '04.05.2027 · Nach dokumentiertem Abschluss kommt die interne Kompetenz Maßprüfung hinzu.'));
  }
}

function formatOrganization(caseId, state) {
  if (caseId === 'organization') {
    const selected = variants[state.variantId];
    const tasks = work.map((task, index) => ({
      ...task,
      ownerLabel: people[task.owner],
      deputyLabel: people[task.deputy],
      assignedTo: state.assigned.includes(task.id) ? people[task.id === 'machine' && state.backup ? task.deputy : task.owner] : null,
      approver: selected ? people[selected.approvals[index]] : null,
      deputyApprover: selected ? people[selected.approvalDeputies[index]] : null,
      approved: state.approved.includes(task.id),
      completed: state.completed.includes(task.id),
    }));
    return { tasks, summary: [
      'Auftrag AU-620 · ' + (selected?.title ?? 'Organisationsvariante offen'),
      ...tasks.map(task => task.title + ' · Verantwortung ' + task.ownerLabel + ' · Kompetenz ' + task.competence +
        ' · Vertretung ' + task.deputyLabel + ' · Freigabe ' + (task.approver ?? 'offen') +
        (task.deputyApprover ? ' / bei Ausfall ' + task.deputyApprover : '') +
        (task.assignedTo ? ' · zugewiesen an ' + task.assignedTo : '') + (task.completed ? ' · abgeschlossen' : '')),
    ] };
  }
  if (caseId === 'delegation') {
    return { summary: [state.delegationRecorded ? 'Arbeitsplanung delegiert · Nina · Rückmeldung am 04.05.2027' : 'Arbeitsplanung offen'] };
  }
  if (caseId === 'feedback') {
    return { summary: ['Fehlende Messwerte: ' + state.checksOutstanding,
      state.feedbackDocumented ? 'Nachprüfauftrag für den 04.05.2027 erfasst.' : 'Kein Nachprüfauftrag erfasst.'] };
  }
  return { summary: [
    'Reservierte Arbeitszeit: ' + state.blockedMinutes + ' Minuten',
    'Szenariokosten: ' + (state.trainingCostsCents / 100).toFixed(2).replace('.', ',') + ' €',
    'Kompetenzen: ' + state.competencies.join(', '),
  ] };
}

export function projectOrganization(caseId, events) {
  if (!Array.isArray(events)) throw new TypeError('Eine Ereignisliste ist erforderlich.');
  const state = initialState(caseId);
  for (const event of events) {
    if (!event || Object.keys(event).length !== 1 || !Object.hasOwn(event, 'actionId') ||
      !optionsFor(caseId, state).some(entry => entry.id === event.actionId)) {
      throw new Error('Die Aktion ist für diesen Fall oder Verarbeitungsschritt nicht zulässig.');
    }
    if (caseId === 'organization') applyOrganization(state, event.actionId);
    else applyPersonal(caseId, state, event.actionId);
  }
  const actions = optionsFor(caseId, state);
  return { ...state, ...formatOrganization(caseId, state), actions, complete: actions.length === 0 };
}
