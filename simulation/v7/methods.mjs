const instructions = Object.freeze([
  {
    key: 'setup', id: 'AA-710', title: 'Rüsten und Einrichten',
    previous: 1, revision: 2, owner: 'Arbeitsvorbereitung', approver: 'Werkstattleitung',
  },
  {
    key: 'inspection', id: 'AA-711', title: 'Erststückprüfung',
    previous: null, revision: 1, owner: 'Qualitätssicherung', approver: 'Werkstattleitung',
  },
]);

const action = (id, label) => ({ id, label });
const proof = (id, title, detail) => ({ id, title, detail });

function play(events, state, available, apply) {
  if (!Array.isArray(events)) throw new TypeError('Eine geordnete Ereignisliste ist erforderlich.');
  for (const id of events) {
    if (typeof id !== 'string' || !available(state).some(option => option.id === id)) {
      throw new Error('Diese Entscheidung ist im aktuellen Vorgang nicht zulässig: ' + String(id));
    }
    apply(state, id);
  }
  return state;
}

function reference(document) {
  return document.id + '@' + document.revision;
}

function knowledgeActions(state) {
  const options = [];
  if (!state.outdated) options.push(action('check-outdated', 'Rüstauftrag mit alter Anweisung v1 prüfen'));
  if (!state.missing) options.push(action('check-missing', 'Prüfauftrag ohne Erststückanweisung prüfen'));

  for (const document of state.documents) {
    if (document.status === 'offen') {
      options.push(action('draft-' + document.key, document.owner + ': ' + document.id + ' als Entwurf erfassen'));
    }
    if (document.status === 'Entwurf') {
      options.push(action('release-' + document.key, document.approver + ': ' + reference(document) + ' freigeben'));
    }
  }

  if (state.documents.every(document => document.status === 'Freigegeben') && !state.workProof) {
    options.push(action('apply-instructions', 'Erstauftrag mit freigegebenen Fassungen dokumentieren'));
  }
  if (state.workProof && !state.lesson) {
    options.push(action('record-lesson', 'Messpunkt zur Spannkraft als Erkenntnis festhalten'));
  }
  if (state.lesson && !state.learned) {
    options.push(action('reuse-lesson', 'Messpunkt beim Folgeauftrag ausdrücklich übernehmen'));
  }
  return options;
}

function applyKnowledge(state, id) {
  if (id === 'check-outdated') {
    state.outdated = true;
    const active = state.documents.find(document => document.key === 'setup');
    state.evidence.push(proof('SP-710', 'Rüstfreigabe gesperrt',
      active.status === 'Freigegeben'
        ? 'Der Auftrag verweist auf AA-710@1. Gültig ist AA-710@2. Rüsten erst nach Aktualisierung der Auftragsunterlage.'
        : 'AA-710@1 ist seit der Werkzeugumstellung gesperrt. Die Arbeitsvorbereitung muss die neue Fassung vorlegen.'));
    return;
  }
  if (id === 'check-missing') {
    state.missing = true;
    state.evidence.push(proof('SP-711', 'Erststückprüfung gesperrt',
      'Im Prüfauftrag fehlt eine konkrete freigegebene Anweisung. Arbeitsauftrag um die gültige Version ergänzen.'));
    return;
  }
  if (id === 'apply-instructions') {
    state.workProof = true;
    state.evidence.push(proof('AU-710-DOK', 'Aktive Fassungen am Erstauftrag',
      'AA-710@2 und AA-711@1 sind mit dem Erstauftrag verknüpft. Die Prüfunterlage hält den Messpunkt zur Spannkraft fest.'));
    return;
  }
  if (id === 'record-lesson') {
    state.lesson = true;
    state.evidence.push(proof('WL-710', 'Erkenntnis aus Erststückprüfung',
      'Am Erstauftrag AU-710-DOK wurde der Messpunkt zur Spannkraft bestätigt und in der Übergabe erfasst.'));
    return;
  }
  if (id === 'reuse-lesson') {
    state.learned = true;
    state.evidence.push(proof('AU-711-WL', 'Erkenntnis im Folgeauftrag angewandt',
      'Der Folgeauftrag übernimmt den Messpunkt aus WL-710 vor der Freigabe. Die Herkunft bleibt nachweisbar.'));
    return;
  }

  const [phase, key] = id.split('-');
  const document = state.documents.find(row => row.key === key);
  document.status = phase === 'draft' ? 'Entwurf' : 'Freigegeben';
  state.evidence.push(proof(
    reference(document) + (phase === 'draft' ? '-ENT' : ''),
    document.status + ' · ' + document.title,
    phase === 'draft'
      ? document.owner + ' legt die neue Fassung vor. Sie ist noch nicht für die Ausführung wirksam.'
      : document.approver + ' genehmigt die geprüfte Fassung für die Ausführung.',
  ));
}

export function projectKnowledge(events) {
  const state = play(events, {
    documents: instructions.map(document => ({ ...document, status: 'offen' })),
    evidence: [], outdated: false, missing: false, workProof: false, lesson: false, learned: false,
  }, knowledgeActions, applyKnowledge);
  const releaseRefs = state.documents.filter(document => document.status === 'Freigegeben').map(reference);
  return {
    title: 'Arbeitswissen freigeben und weitergeben',
    summary: state.documents.map(document => reference(document) + ' · ' + document.title +
      ' · ' + document.status + ' · Erstellt: ' + document.owner + ' · Freigabe: ' + document.approver +
      (document.previous ? ' · Vorgänger ' + document.id + '@' + document.previous + ' gesperrt' : '')),
    actions: knowledgeActions(state),
    evidence: state.evidence,
    releasedInstructions: releaseRefs.length === state.documents.length,
    releaseRefs,
    learned: state.learned,
    learnedRef: state.learned ? 'WL-710' : null,
    documents: state.documents,
  };
}

const priorities = [
  { id: 'deadline', label: 'Fälligen Kundenauftrag vorziehen', note: 'Dringend und wichtig: Frühester zugesagter Liefertermin.' },
  { id: 'quality', label: 'Fehlerursache vor Serienstart prüfen', note: 'Wichtig: Ein ungeprüfter Serienstart vervielfacht das Fehlerrisiko.' },
];

const criteria = ['Terminwirkung', 'Qualitätswirkung', 'Umsetzungsaufwand'];
const ideas = [
  { id: 'checklist', label: 'Prüfliste am Rüstplatz', ratings: [3, 5, 4], detail: 'Ein Prüfschritt senkt das Risiko fehlerhafter Erststücke.' },
  { id: 'buffer', label: 'Terminreserve für Eilaufträge', ratings: [5, 2, 3], detail: 'Eine Reserve verschafft Eilaufträgen Vorrang, bindet aber flexible Kapazität.' },
  { id: 'batch', label: 'Aufträge mit gleichem Rüstbedarf bündeln', ratings: [4, 3, 5], detail: 'Gemeinsames Rüsten senkt Aufwand, kann aber einzelne Aufträge nach hinten schieben.' },
];

const profiles = [
  { id: 'delivery', label: 'Gewichte festlegen: Termin 60 %, Qualität 25 %, Aufwand 15 %', weights: [60, 25, 15] },
  { id: 'proof', label: 'Gewichte festlegen: Termin 25 %, Qualität 60 %, Aufwand 15 %', weights: [25, 60, 15] },
];

function scores(weights) {
  return ideas.map(idea => ({ ...idea, score: idea.ratings.reduce((sum, rating, index) =>
    sum + rating * weights[index], 0) / 100 }));
}

function methodsActions(state) {
  if (!state.priority) return priorities.map(item => action('prioritize-' + item.id, item.label));
  if (state.ideas.length < ideas.length) {
    return ideas.filter(idea => !state.ideas.includes(idea.id))
      .map(idea => action('collect-' + idea.id, 'Ideenvorschlag erfassen: ' + idea.label));
  }
  if (!state.profile) return profiles.map(profile => action('weigh-' + profile.id, profile.label));
  if (state.selectedMeasure) return [];
  return scores(state.profile.weights).map(idea =>
    action('choose-' + idea.id, 'Maßnahme freigeben: ' + idea.label + ' (' + scoreText(idea.score) + '/5)'));
}

function scoreText(score) {
  return score.toFixed(2).replace('.', ',');
}

function applyMethods(state, id) {
  const [step, choice] = id.split('-');
  if (step === 'prioritize') {
    state.priority = priorities.find(item => item.id === choice);
    state.evidence.push(proof('PR-710', state.priority.label, state.priority.note));
  } else if (step === 'collect') {
    const idea = ideas.find(item => item.id === choice);
    state.ideas.push(idea.id);
    state.evidence.push(proof('ID-710-' + idea.id, idea.label, idea.detail));
  } else if (step === 'weigh') {
    state.profile = profiles.find(row => row.id === choice);
    state.evidence.push(proof('NW-710', 'Gewichtete Nutzwertentscheidung',
      criteria.map((criterion, index) => criterion + ' ' + state.profile.weights[index] + ' %').join(' · ') +
      '. 5 Punkte stehen für starken Nutzen bzw. geringen Aufwand.'));
  } else {
    state.selectedMeasure = choice;
    const rated = scores(state.profile.weights);
    const selected = rated.find(idea => idea.id === choice);
    const best = Math.max(...rated.map(idea => idea.score));
    state.evidence.push(proof('ME-710', selected.label,
      'Nutzwert ' + scoreText(selected.score) + '/5 · Höchster Vergleichswert ' +
      scoreText(best) + '/5. ' + selected.detail + ' Die Maßnahme wirkt erst auf zukünftige Arbeitsblöcke.'));
  }
}

export function projectMethods(events) {
  const state = play(events, { priority: null, ideas: [], profile: null, selectedMeasure: null, evidence: [] },
    methodsActions, applyMethods);
  const ranking = state.profile ? scores(state.profile.weights) : [];
  return {
    title: 'Prioritäten setzen und Maßnahmen bewerten',
    summary: state.profile ? [
      'Nutzwert = Summe aus Bewertung × Prozentgewicht / 100. Maßstab 1 bis 5.',
      ...ranking.map(idea => idea.label + ' · ' +
        criteria.map((criterion, index) => criterion + ' ' + idea.ratings[index]).join(' · ') +
        ' · Nutzwert ' + scoreText(idea.score)),
    ] : ['Zuerst die Arbeit priorisieren, dann drei Vorschläge sammeln und bewerten.'],
    actions: methodsActions(state),
    evidence: state.evidence,
    selectedMeasure: state.selectedMeasure,
    measureRef: state.selectedMeasure ? 'ME-710' : null,
    priority: state.priority?.id ?? null,
    criteria,
    weights: state.profile?.weights ?? null,
    alternatives: ranking,
  };
}

export const learningTasks = [
  {
    id: 'L-V7-P1', level: 'Grundwissen', area: 'Planung und Betriebsstatistik',
    domain: 'operations', proof: 'OP-W01',
    question: 'Welche Rohdaten brauchst du, um die Termintreue einer Woche sinnvoll zu bewerten?',
    answers: [
      { label: 'Pünktliche Abschlüsse und alle bis Wochenabschluss fälligen Aufträge, die noch offen sind oder diese Woche abgeschlossen wurden.', feedback: 'Die fälligen Aufträge sind die Bezugsmenge. Eine Nichtlieferung darf die Quote nicht verbessern.' },
      { label: 'Pünktliche Abschlüsse und alle in der Woche neu eingegangenen Aufträge.', feedback: 'Eingang und Fälligkeit können in unterschiedlichen Wochen liegen. Die Quote würde zwei verschiedene Auftragsmengen vermischen.' },
      { label: 'Pünktliche und verspätete Abschlüsse der Woche, unabhängig von offenen Fälligkeiten.', feedback: 'Ein offener überfälliger Auftrag bliebe aus der Betrachtung. Gerade der Rückstand wäre dann unsichtbar.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-P2', level: 'Transferwissen', area: 'Planung und Betriebsstatistik',
    domain: 'operations', proof: 'OP-W02',
    question: 'Die Durchlaufzeit steigt und die Termintreue sinkt. Der Kapazitätsbeleg zeigt belegte Rüstzeiten am Engpass. Welche Folgemaßnahme lässt sich im nächsten Wochenabschluss bewerten?',
    answers: [
      { label: 'Die zugesagten Termine nachträglich verlängern und die neue Quote berichten.', feedback: 'Der ursprüngliche Soll-Ist-Vergleich geht verloren. Die Rüstzeit und damit die mögliche Ursache bleiben unverändert.' },
      { label: 'Aufträge mit gleichem Rüstbedarf gezielt bündeln und Durchlaufzeit sowie Termintreue erneut vergleichen.', feedback: 'Die Maßnahme adressiert die beobachtete Ursache. Beide Kennzahlen zeigen, ob die Bündelung Wartezeit verlagert.' },
      { label: 'Mehr Aufträge parallel beginnen und nur die gestarteten Mengen vergleichen.', feedback: 'Die Zahl der Starts misst keine abgeschlossenen Lieferungen. Zusätzliche Parallelität kann die Wartezeit am Engpass erhöhen.' },
    ],
    correct: 1,
  },
  {
    id: 'L-V7-O1', level: 'Aufbauwissen', area: 'Organisations- und Personalentwicklung',
    domain: 'operations', proof: 'OP-PE',
    question: 'Eine erfahrene Fachkraft fällt aus. Eine Kollegin soll später an der CNC vertreten und übt unter Aufsicht das Rüsten und Bedienen. Wie planst du diese Woche?',
    answers: [
      { label: 'Die Kollegin mit gebuchter Übung an der CNC einplanen und den Nachweis nachreichen.', feedback: 'Ein reservierter Kursplatz belegt weder erfolgreiche Teilnahme noch die notwendige Freigabe. Die Prüfplanung wäre nicht belastbar.' },
      { label: 'Die Kollegin ohne eingeplante Kurszeit als vorläufige Vertretung aufnehmen.', feedback: 'Der anteilige Kapazitätsverlust und die noch fehlende Befugnis werden verdeckt. Damit fehlen zwei Voraussetzungen im Arbeitsplan.' },
      { label: 'Eine berechtigte Vertretung einsetzen, die Kurszeit einplanen und die Kompetenz erst nach Nachweis berücksichtigen.', feedback: 'Der Plan sichert die CNC-Vertretung im Engpass und zeigt den vorübergehenden Kapazitätsbedarf der Entwicklung.' },
    ],
    correct: 2,
  },
  {
    id: 'L-V7-O2', level: 'Transferwissen', area: 'Organisations- und Personalentwicklung',
    domain: 'operations', proof: 'OP-ENG',
    question: 'Zwei Aufträge benötigen gleichzeitig dieselbe Maschine. Ein zweiter Mitarbeiter ist verfügbar, hat aber keine Freigabe. Welche Organisationsentscheidung entschärft den Konflikt am ehesten?',
    answers: [
      { label: 'Die Reihenfolge anhand der Fälligkeiten prüfen und die fachlich freigegebenen Schritte neu zuordnen.', feedback: 'Die Neuplanung berücksichtigt beide knappen Ressourcen. Weniger kritische Arbeit kann in ein späteres Fenster wechseln.' },
      { label: 'Die Betriebsmittelzeit beiden Aufträgen gleichzeitig gutschreiben und die Freigabe am Monatsende klären.', feedback: 'Die Zeit des Betriebsmittels wird doppelt eingeplant. Eine spätere Kontrolle ersetzt keine wirksame Freigabe.' },
      { label: 'Nur die Personalstunden erhöhen, die Maschinenfolge jedoch beibehalten.', feedback: 'Zusätzliche Personalstunden lösen die gemeinsame Maschinenbelegung allein nicht. Der Plan kann weiter überlastet bleiben.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-W1', level: 'Grundwissen', area: 'IT und Wissensmanagement',
    domain: 'knowledge', proof: 'SP-710',
    question: 'Ein Auftrag verweist nach einer Werkzeugumstellung noch auf die gesperrte Fassung AA-710@1. Welche Information ist vor Arbeitsbeginn entscheidend?',
    answers: [
      { label: 'Wer die gesperrte Fassung am längsten verwendet hat.', feedback: 'Erfahrung kann einen Hinweis liefern, macht die gesperrte Fassung jedoch nicht wieder verbindlich.' },
      { label: 'Welche Fassung für den konkreten Arbeitsschritt freigegeben und verknüpft ist.', feedback: 'Die wirksame Fassung klärt, welche Anweisung ausgeführt werden darf und welcher Beleg im Auftrag steht.' },
      { label: 'Welche Datei zuletzt im Laufwerk verändert wurde.', feedback: 'Ein später Änderungszeitpunkt unterscheidet Entwurf und wirksame Fassung nicht zuverlässig.' },
    ],
    correct: 1,
  },
  {
    id: 'L-V7-W2', level: 'Aufbauwissen', area: 'IT und Wissensmanagement',
    domain: 'knowledge', proof: 'AU-711-WL',
    question: 'Die Erststückprüfung liefert einen bestätigten Messpunkt, der im Folgeauftrag relevant ist. Wie machst du die Erkenntnis nutzbar und später prüfbar?',
    answers: [
      { label: 'Nur die Rohmessung speichern und die Interpretation beim Folgeauftrag offenlassen.', feedback: 'Die Messung bleibt erhalten, ihr Anwendungszweck wird aber nicht im Folgeauftrag festgehalten.' },
      { label: 'Die Erkenntnis nur in der mündlichen Schichtübergabe weitergeben.', feedback: 'Die nächste Schicht kann sie anwenden, aber Herkunft und Übernahme bleiben im Auftragsbeleg unklar.' },
      { label: 'Erkenntnis mit Erstauftragsbezug erfassen und ihre Anwendung im Folgeauftrag dokumentieren.', feedback: 'Die Belegkette zeigt, woher der Messpunkt stammt und wann er erneut verwendet wurde.' },
    ],
    correct: 2,
  },
  {
    id: 'L-V7-M1', level: 'Aufbauwissen', area: 'Managementtechniken',
    domain: 'methods', proof: 'PR-710',
    question: 'Eine Lieferzusage wird heute fällig und morgen wird ein Termin zur Ursachenanalyse frei. Welche Priorisierung hält Sofortmaßnahme und Verbesserung zusammen?',
    answers: [
      { label: 'Lieferfähigkeit heute sichern und die Ursachenanalyse mit Verantwortlichem und Termin einplanen.', feedback: 'Die fällige Verpflichtung erhält Vorrang. Der Verbesserungsschritt bleibt sichtbar, terminiert und nachverfolgbar.' },
      { label: 'Ausschließlich den heutigen Auftrag bearbeiten und die Ursachenanalyse aus der Planung entfernen.', feedback: 'Die kurzfristige Maßnahme ist sichtbar, der wiederkehrende Engpass bleibt ohne Verantwortlichen und Folgetermin.' },
      { label: 'Nur die Ursachenanalyse vorziehen und den aktuellen Liefertermin aussetzen.', feedback: 'Die Analyse bearbeitet das längerfristige Problem, sichert aber die unmittelbar fällige Zusage nicht.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-M2', level: 'Transferwissen', area: 'Managementtechniken',
    domain: 'methods', proof: 'NW-710',
    question: 'Eine Terminreserve erhält 5 Punkte für Termine, 2 für Qualität und 3 für Aufwand. Die Prüfliste erhält 3, 5 und 4. Bei 25 % Termin, 60 % Qualität und 15 % Aufwand ist welche Aussage richtig?',
    answers: [
      { label: 'Die Terminreserve führt, weil ihr höchster Einzelwert im Terminkriterium liegt.', feedback: 'Die Reihenfolge ergibt sich aus der gewichteten Summe. Der starke Einzelwert deckt nur 25 % der Entscheidung ab.' },
      { label: 'Die Prüfliste führt mit 4,35 gegen 2,90 Punkten. Ihre tatsächliche Wirkung wird nach dem Einsatz geprüft.', feedback: 'Die Gewichtung gilt für alle Alternativen. Der höhere Nutzwert ist eine begründete Wahl und kein bereits gemessener Betriebserfolg.' },
      { label: 'Beide Wege sind gleichwertig, weil beide mindestens einmal 5 Punkte erreichen.', feedback: 'Die Bewertung 5 fällt in unterschiedlich gewichtete Kriterien. Ein Gleichstand wäre erst aus denselben gewichteten Summen ableitbar.' },
    ],
    correct: 1,
  },
];
