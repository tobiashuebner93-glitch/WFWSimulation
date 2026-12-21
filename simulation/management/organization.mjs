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


const organizationQualityCase = 'organization-quality';
const developmentCase = 'personnel-development';
const absenceCase = 'personnel-absence';
const coachingCase = 'personnel-coaching';

const qualityVariants = {
  central: { title: 'Zentralfreigabe (Werkstattleitung gibt alle Schritte frei)', approvalMinutes: [12, 14, 14] },
  distributed: { title: 'Dezentrale Fachfreigabe (je Station gibt der zuständige Fachbereich frei)', approvalMinutes: [4, 5, 6] },
  hybrid: { title: 'Freigabe nach Risiko (Fachfreigabe für Planung und Prüfung, Leitung für CNC)', approvalMinutes: [5, 13, 7] },
};
const qualityAbsences = {
  'machine-absence': {
    title: 'Tom fehlt in der Fertigung',
    substitute: 'Lina übernimmt die CNC-Fertigung.',
    waitMinutes: { central: 25, distributed: 15, hybrid: 20 },
  },
  'inspection-absence': {
    title: 'Sam fehlt in der Maßprüfung',
    substitute: 'Nina übernimmt die Maßprüfung mit dokumentierter Zusatzqualifikation.',
    waitMinutes: { central: 18, distributed: 22, hybrid: 12 },
  },
};
const shiftLimitMinutes = 225;
const transferRepairMinutes = 20;

function qualityOptions({ variantId, absenceId, handoffFailed, comparison }) {
  if (comparison.length === Object.keys(qualityVariants).length * Object.keys(qualityAbsences).length && !variantId) return [];
  if (!variantId) return Object.entries(qualityVariants)
    .filter(([id]) => comparison.filter(row => row.variantId === id).length < Object.keys(qualityAbsences).length)
    .map(([id, entry]) => action(id, entry.title));
  if (!absenceId) return Object.entries(qualityAbsences)
    .filter(([id]) => !comparison.some(row => row.variantId === variantId && row.absenceId === id))
    .map(([id, entry]) => action(id, entry.title));
  if (handoffFailed) return [action('repair-handoff', 'Fehlenden Messwert ergänzen und erneut übergeben')];
  return [
    action('verified-handoff', 'Messwerte für alle acht Wellen mitgeben'),
    action('incomplete-handoff', 'Auftrag mit fehlendem Messwert übergeben'),
  ];
}

function applyQuality(state, id) {
  if (!state.variantId) {
    state.variantId = id;
    return;
  }
  if (!state.absenceId) {
    state.absenceId = id;
    return;
  }
  const { variantId, absenceId, handoffFailed } = state;
  const proofId = 'AU-620-' + variantId + '-' + absenceId;
  if (id === 'incomplete-handoff') {
    state.handoffFailed = true;
    state.evidence.push(evidence(proofId + '-SPERRE', 'Übergabe gescheitert',
      'Ein Messwert fehlt. Die Übergabe wird zurückgewiesen. Die Freigabe wartet auf einen vollständigen Prüfbeleg.'));
    return;
  }
  const units = 8;
  const machiningMinutesPerUnit = work[1].minutes / units;
  const preparationAndInspectionMinutes = work[0].minutes + work[2].minutes;
  const approvalMinutes = qualityVariants[variantId].approvalMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const absenceMinutes = qualityAbsences[absenceId].waitMinutes[variantId];
  const repairMinutes = handoffFailed ? transferRepairMinutes : 0;
  const overheadMinutes = preparationAndInspectionMinutes + approvalMinutes + absenceMinutes + repairMinutes;
  const readyAtCutoff = Math.min(units, Math.max(0, Math.floor((shiftLimitMinutes - overheadMinutes) / machiningMinutesPerUnit)));
  const handoffErrors = handoffFailed ? 1 : 0;
  const row = {
    variantId, absenceId, proofId, units, shiftLimitMinutes, readyAtCutoff, handoffErrors,
    approvalMinutes, absenceMinutes, repairMinutes, preparationAndInspectionMinutes, machiningMinutesPerUnit,
    leadTimeMinutes: overheadMinutes + machiningMinutesPerUnit * units,
    backlogUnits: units - readyAtCutoff,
    handoffErrorPercent: handoffErrors / units * 100,
  };
  state.comparison.push(row);
  state.evidence.push(evidence(proofId, 'Auftrag nach geprüfter Übergabe abgeschlossen',
    qualityAbsences[absenceId].substitute + ' · ' + formatQualityRow(row)));
  state.variantId = null;
  state.absenceId = null;
  state.handoffFailed = false;
}

function formatQualityRow(row) {
  return qualityVariants[row.variantId].title + ' / ' + qualityAbsences[row.absenceId].title +
    ' · Bearbeitungszeit ' + row.leadTimeMinutes + ' Min. · Rückstand ' + row.backlogUnits +
    ' Stück am Stichtag · Übergabefehler ' + row.handoffErrors + '/' + row.units +
    ' (' + row.handoffErrorPercent.toLocaleString('de-DE') + ' %) · ' + row.proofId;
}

const developmentTracks = {
  'mentored-practice': {
    title: 'Interne Lernaufgaben mit Lernbegleitung',
    scheduling: [300, 180, 0],
    trainingCostsCents: 0,
    finalCompetence: 'Maßprüfung unter Aufsicht (interner Lernnachweis)',
    qualifiedMinutesPerUnit: 24,
  },
  'external-training': {
    title: 'Externer Kurs mit interner Praxisprüfung',
    scheduling: [240, 120, 0],
    trainingCostsCents: 18000,
    finalCompetence: 'Maßprüfung mit Stichprobenkontrolle (interner Lernnachweis)',
    qualifiedMinutesPerUnit: 20,
  },
};
const developmentPeriods = [
  { id: '2027-05', availableMinutes: 9600, absenceMinutes: 0 },
  { id: '2027-06', availableMinutes: 9600, absenceMinutes: 480 },
  { id: '2027-07', availableMinutes: 9600, absenceMinutes: 0 },
];

function developmentOptions({ trackId, developmentMonths, developmentHistory }) {
  if (!trackId) {
    return Object.entries(developmentTracks)
      .filter(([id]) => !developmentHistory.some(row => row.trackId === id))
      .map(([id, entry]) => action(id, entry.title));
  }
  const next = developmentPeriods[developmentMonths.length];
  return next ? [action('close-development-' + next.id, 'Lern- und Leistungsbelege ' + next.id + ' prüfen und Monat abschließen')] : developmentHistory.length < Object.keys(developmentTracks).length
    ? [action('compare-development-track', 'Zweiten Entwicklungsweg vom selben Ausgangsstand erproben')]
    : [];
}

function applyDevelopment(state, id) {
  if (id === 'compare-development-track') {
    state.trackId = null;
    state.competence = null;
    state.developmentMonths = [];
    return;
  }
  if (!state.trackId) {
    state.trackId = id;
    const track = developmentTracks[id];
    state.evidence.push(evidence('PE-624-' + id, 'Entwicklungsweg gewählt',
      track.title + ' · ' + (track.trainingCostsCents / 100) + ' € direkte Szenariokosten. Keine Änderung der Freigabebefugnis.'));
    return;
  }
  const monthIndex = state.developmentMonths.length;
  const period = developmentPeriods[monthIndex];
  const track = developmentTracks[state.trackId];
  const scheduledTrainingMinutes = track.scheduling[monthIndex];
  const productiveMinutes = period.availableMinutes - period.absenceMinutes - scheduledTrainingMinutes;
  const competentDuringMonth = state.competence !== null;
  const minutesPerUnit = competentDuringMonth ? track.qualifiedMinutesPerUnit : 30;
  if (monthIndex === 1) state.competence = track.finalCompetence;
  const row = {
    period: period.id, availableMinutes: period.availableMinutes, absenceMinutes: period.absenceMinutes,
    scheduledTrainingMinutes, productiveMinutes, minutesPerUnit,
    unitsProduced: Math.floor(productiveMinutes / minutesPerUnit),
    competenceAtClose: state.competence ?? 'Transport und Einlegetätigkeit',
    releaseAuthority: 'Werkstattleitung',
    evidenceId: 'PE-624-' + state.trackId + '-' + period.id,
  };
  state.developmentMonths.push(row);
  state.evidence.push(evidence(row.evidenceId, 'Monatsbeleg ' + period.id, formatDevelopmentMonth(row)));
  if (monthIndex === 1) state.evidence.push(evidence('KN-624-' + state.trackId, 'Lernfortschritt belegt',
    'Übung und Praxisprüfung dokumentiert. Die Kompetenz wirkt im Folgemonat. Freigabebefugnis bleibt bei der Werkstattleitung.'));
  if (state.developmentMonths.length === developmentPeriods.length) {
    state.developmentHistory.push({ trackId: state.trackId, months: state.developmentMonths });
  }
}

function formatDevelopmentMonth(row) {
  return row.period + ' · Kapazität ' + row.availableMinutes + ' Min. − Ausfall ' + row.absenceMinutes +
    ' Min. − Lernen ' + row.scheduledTrainingMinutes + ' Min. = ' + row.productiveMinutes + ' Min. · Leistung ' +
    row.unitsProduced + ' Stück bei ' + row.minutesPerUnit + ' Min./Stück · Kompetenz ' + row.competenceAtClose +
    ' · Freigabebefugnis ' + row.releaseAuthority + ' · ' + row.evidenceId;
}

const peopleQualityChoices = {
  [absenceCase]: {
    'schedule-cover': { label: 'Qualifizierte Vertretung mit 240 Minuten Kapazität einplanen',
      result: 'Die Vertretung übernimmt vier von acht Wellen. Vier bleiben im Rückstand. Die Freigabe bleibt bei der Werkstattleitung.', proofId: 'PE-625-SO', remainingUnits: 4, completedUnits: 4 },
    'keep-absence-uncovered': { label: 'Auf Einarbeitung verzichten und Auftrag zurückstellen',
      result: 'Keine geeignete Kraft übernimmt den Auftrag. Acht Wellen bleiben im Rückstand.', proofId: 'PE-625-RS', remainingUnits: 8, completedUnits: 0 },
  },
  [coachingCase]: {
    'supervision-with-checkpoint': { label: 'Betreute Übung mit vier Messproben und Auswertung',
      result: 'Alle vier Proben dokumentiert. Der Lernfortschritt ist belegt. Befugnis zur Losfreigabe bleibt bei der Werkstattleitung.', proofId: 'PE-626-PROBE', documentedSamples: 4,
      releaseAuthority: 'Werkstattleitung' },
    'supervision-without-checkpoint': { label: 'Übung ohne dokumentierte Auswertung',
      result: 'Die vier Übungen wurden durchgeführt. Es fehlt ein Nachweis über die erreichte Kompetenz.', proofId: 'PE-626-OFFEN', documentedSamples: 0,
      releaseAuthority: 'Werkstattleitung' },
  },
};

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
  Object.freeze({ id: organizationQualityCase, title: 'Organisation · Varianten und Ausfälle vergleichen',
    context: 'Derselbe Auftrag AU-620 mit acht Wellen. Vergleiche drei Freigabeverfahren bei Ausfall in Fertigung oder Maßprüfung. Jede Kombination startet frisch. Der Vergleichsstichtag liegt 225 Minuten nach Auftragsbeginn. Ein fehlender Messwert stoppt die Übergabe bis zur Korrektur.',
    source: wbqSource, reference: 'AU-620-V' }),
  Object.freeze({ id: developmentCase, title: 'Personal · Entwicklungswege über drei Monate',
    context: 'Entwicklungsplan PE-624: Ben startet mit Transport- und Einlegetätigkeit, 160 Stunden je Monat und 30 Minuten je Stück im betreuten Ablauf. Juni enthält einen Ausfalltag. Interne Lernaufgaben und externer Kurs beanspruchen unterschiedlich viel Zeit. Die Praxisprüfung am Ende des Juni begründet einen internen Lernnachweis. Die Werkstattleitung gibt das Los frei.',
    source: wbqSource, reference: 'PE-624' }),
  Object.freeze({ id: absenceCase, title: 'Personal · Schicht bei Ausfall neu planen',
    context: 'Einsatzplan PE-625: Acht Wellen müssen bearbeitet werden. Die einzige verfügbare, für diese Aufgabe qualifizierte Vertretung kann in der Restschicht vier Wellen bearbeiten. Die Fertigungsfreigabe bleibt der Werkstattleitung vorbehalten.',
    source: wbqSource, reference: 'PE-625' }),
  Object.freeze({ id: coachingCase, title: 'Personal · Lernfortschritt mit Messproben belegen',
    context: 'Lernakte PE-626: Ben kann vier Messproben unter Aufsicht durchführen. Die Werkstattleitung entscheidet über die Losfreigabe. Zwischen Lernen und Freigabe liegt eine dokumentierte Auswertung.',
    source: wbqSource, reference: 'PE-626' }),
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
    case organizationQualityCase:
      return { variantId: null, absenceId: null, handoffFailed: false, comparison: [], evidence: [] };
    case developmentCase:
      return { trackId: null, competence: null, developmentMonths: [], developmentHistory: [], evidence: [] };
    case absenceCase:
    case coachingCase:
      return { selection: null, result: null, evidence: [] };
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
    case organizationQualityCase:
      return qualityOptions(state);
    case developmentCase:
      return developmentOptions(state);
    case absenceCase:
    case coachingCase:
      return state.selection === null
        ? Object.entries(peopleQualityChoices[caseId]).map(([id, choice]) => action(id, choice.label))
        : [];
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
  if (caseId === organizationQualityCase) {
    return { summary: ['Vergleich AU-620 · Stand ' + state.comparison.length + '/6 Varianten-Ausfall-Kombinationen',
      ...(state.variantId ? [qualityVariants[state.variantId].title] : []),
      ...(state.absenceId ? [qualityAbsences[state.absenceId].title] : []),
      ...(state.handoffFailed ? ['Übergabe gesperrt · 20 Minuten Nacharbeit nach Korrektur.'] : []),
      ...state.comparison.map(formatQualityRow)] };
  }
  if (caseId === developmentCase) {
    return { summary: [state.trackId ? developmentTracks[state.trackId].title : 'Entwicklungsweg offen',
      ...state.developmentHistory.flatMap(row => [developmentTracks[row.trackId].title, ...row.months.map(formatDevelopmentMonth)]),
      ...(state.developmentMonths.length === developmentPeriods.length ? [] : state.developmentMonths.map(formatDevelopmentMonth))] };
  }
  if (caseId === absenceCase || caseId === coachingCase) {
    return { summary: state.result ? [state.result.result] : ['Entscheidung offen'] };
  }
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
    else if (caseId === organizationQualityCase) applyQuality(state, event.actionId);
    else if (caseId === developmentCase) applyDevelopment(state, event.actionId);
    else if (caseId === absenceCase || caseId === coachingCase) {
      state.selection = event.actionId;
      state.result = peopleQualityChoices[caseId][state.selection];
      state.evidence.push(evidence(state.result.proofId, 'Personalentscheidung dokumentiert', state.result.result));
    }
    else applyPersonal(caseId, state, event.actionId);
  }
  const actions = optionsFor(caseId, state);
  return { ...state, ...formatOrganization(caseId, state), actions, complete: actions.length === 0 };
}
