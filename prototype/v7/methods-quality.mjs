const action = (id, label) => ({ id, label });
const proof = (id, title, detail) => ({ id, title, detail });

function replay(events, state, actions, apply) {
  if (!Array.isArray(events)) throw new TypeError('Eine geordnete Ereignisliste ist erforderlich.');
  for (const id of events) {
    if (!actions(state).some(option => option.id === id)) {
      throw new Error('Diese Entscheidung ist im Qualitätsvorgang nicht zulässig: ' + String(id));
    }
    apply(state, id);
  }
  return state;
}

const documents = [
  ['AA-710@2', 'Rüsten und Einrichten', 'Arbeitsvorbereitung', 'freigegeben'],
  ['AA-711@1', 'Erststückprüfung', 'Qualitätssicherung', 'freigegeben'],
  ['BL-712@3', 'Schicht- und Kapazitätsblatt', 'Arbeitsvorbereitung', 'freigegeben'],
  ['PL-713@2', 'Prüfprotokoll und Messwerte', 'Qualitätssicherung', 'intern'],
  ['WL-710@1', 'Erkenntnis zur Spannkraft', 'Werkstattleitung', 'freigegeben'],
];
const roles = ['Arbeitsvorbereitung', 'Qualitätssicherung', 'Werkstattleitung'];
const itVariants = {
  files: { label: 'Dateiablage mit manuellem Register', steps: [2, 5, 6, 8, 4], errors: [0, 1, 0, 1, 0] },
  managed: { label: 'Versioniertes Auftragsportal', steps: [1, 1, 2, 3, 2], errors: [0, 0, 0, 0, 0] },
};

const itSteps = [
  ['access', 'Arbeitsvorbereitung: auf internes Prüfprotokoll zugreifen'],
  ['version', 'Qualitätssicherung: alte Rüstanweisung im Auftrag prüfen'],
  ['search', 'Qualitätssicherung: gültige Rüst- und Prüfanweisung suchen'],
  ['resume', 'Werkstattleitung: nach Ausfall am letzten bestätigten Stand fortsetzen'],
  ['complete', 'Erstauftrag und Folgeauftrag mit Erkenntnisbeleg abschließen'],
];

function itActions(state) {
  if (!state.active) return Object.entries(itVariants)
    .filter(([id]) => !state.results.some(result => result.variant === id))
    .map(([id, variant]) => action('try-' + id, variant.label + ' vergleichen'));
  const [id, label] = itSteps[state.active.next];
  return [action(id, label)];
}

function applyIt(state, id) {
  if (id.startsWith('try-')) {
    state.active = { variant: id.slice(4), next: 0 };
    return;
  }
  const { variant, next } = state.active;
  const config = itVariants[variant];
  const facts = {
    access: 'PL-713@2 bleibt für Arbeitsvorbereitung gesperrt. Die Qualitätssicherung kann den Nachweis einsehen.',
    version: 'AA-710@1 wird gesperrt. ' + (variant === 'files'
      ? 'Im Auftragsordner lag eine falsche Kopie. Sie wurde entfernt.'
      : 'Das Auftragsportal hat vor Anzeige der alten Fassung auf den Versionskonflikt hingewiesen.'),
    search: 'Treffer: AA-710@2 und AA-711@1 für Los AU-710. Beide sind gültig und freigegeben.',
    resume: 'BL-712@3 hält die bereits bestätigte Erststückprüfung fest. ' + (variant === 'files'
      ? 'Eine falsche Zuordnung wurde vor dem Wiederanlauf korrigiert.'
      : 'Das Portal lädt die letzte Prüffreigabe beim Wiederanlauf.'),
    complete: 'Der Folgeauftrag verwendet den Messpunkt aus WL-710@1. Eine schon bestätigte Prüfung wird nicht erneut gebucht.',
  };
  state.evidence.push(proof('IT-' + variant.toUpperCase() + '-' + id.toUpperCase(),
    config.label + ' · ' + itSteps[next][1], facts[id] +
    ' · Aufwand ' + config.steps[next] + ' Min. · Bearbeitungsfehler ' + config.errors[next]));
  state.active.next += 1;
  if (state.active.next === itSteps.length) {
    state.results.push({
      variant, searchMinutes: config.steps[2], totalMinutes: config.steps.reduce((sum, part) => sum + part, 0),
      errors: config.errors.reduce((sum, part) => sum + part, 0),
    });
    state.active = null;
  }
}

export function projectKnowledgeQuality(events) {
  const state = replay(events, { active: null, results: [], evidence: [] }, itActions, applyIt);
  return {
    title: 'IT und Arbeitswissen im selben Auftragsfall vergleichen',
    summary: [
      'Auftrag AU-710 und Folgeauftrag AU-711 verwenden in beiden IT-Varianten dieselben Dokumente und Rollen. Aufwände sind synthetische Szenariowerte.',
      'Beteiligte Rollen: ' + roles.join(' · '),
      ...documents.map(([id, title, owner, status]) => id + ' · ' + title + ' · ' + owner + ' · ' + status),
      ...state.results.map(row => itVariants[row.variant].label + ' · Suche ' + row.searchMinutes +
        ' Min. · Aufwand gesamt ' + row.totalMinutes + ' Min. · Bearbeitungsfehler ' + row.errors),
    ],
    evidence: state.evidence, actions: itActions(state), results: state.results,
  };
}

const weights = {
  delivery: { label: 'Liefertermin betonen', parts: [60, 25, 15] },
  quality: { label: 'Qualität betonen', parts: [25, 60, 15] },
};
const decisionCases = {
  rush: {
    title: 'Eilauftrag mit zugesagtem Termin',
    baseline: [72, 4, 140],
    choices: [
      ['buffer', 'Zeitfenster für den Eilauftrag vorhalten', [5, 2, 3], [90, 4, 195]],
      ['checklist', 'Zusätzliche Erststückprüfung einführen', [3, 5, 4], [75, 1, 165]],
      ['batch', 'Gleichen Rüstbedarf zusammen planen', [4, 3, 5], [85, 3, 132]],
    ],
  },
  defects: {
    title: 'Streuende Messwerte vor der Serienfertigung',
    baseline: [82, 6, 150],
    choices: [
      ['buffer', 'Frühe Lieferlose priorisieren', [5, 2, 3], [92, 6, 185]],
      ['checklist', 'Messung und Freigabe am Erststück trennen', [2, 5, 4], [80, 2, 169]],
      ['batch', 'Aufträge nach Prüfaufwand bündeln', [4, 3, 5], [87, 4, 142]],
    ],
  },
};

function decisionRank(scenario, profile) {
  return scenario.choices.map(([id, label, ratings]) => ({
    id, label, score: ratings.reduce((sum, value, index) => sum + value * weights[profile].parts[index], 0) / 100,
  })).sort((a, b) => b.score - a.score);
}

function decisionActions(state) {
  if (!state.active) return Object.entries(decisionCases)
    .filter(([id]) => !state.results.some(row => row.caseId === id))
    .map(([id, scenario]) => action('open-' + id, scenario.title));
  const { id, profile, alternate, chosen, tested } = state.active;
  if (!profile) return Object.entries(weights).map(([key, weight]) => action('weight-' + key, weight.label));
  if (!alternate) {
    const other = profile === 'quality' ? 'delivery' : 'quality';
    return [action('compare-' + other, weights[other].label + ' und Rangfolge vergleichen')];
  }
  if (!chosen) return decisionCases[id].choices.map(([key, label]) => action('choose-' + key, label));
  if (!tested) return [action('test-control', 'Maßnahme und unveränderten Plan an denselben Aufträgen prüfen')];
  return [
    action('justify-retain', 'Maßnahme wegen ihres Nutzens trotz Zielkonflikt beibehalten'),
    action('justify-reconsider', 'Maßnahme wegen ihrer Nebenwirkung erneut planen'),
  ];
}

const describeMetrics = ([onTime, defects, effort]) => 'Termintreue ' + onTime + ' % · Ausschuss ' + defects +
  ' St. · Aufwand ' + effort + ' Min.';

function applyDecision(state, id) {
  if (id.startsWith('open-')) {
    state.active = { id: id.slice(5), profile: null, alternate: null, chosen: null, tested: false };
    return;
  }
  const entry = state.active;
  const scenario = decisionCases[entry.id];
  const key = 'NW-' + entry.id.toUpperCase();
  if (id.startsWith('weight-')) {
    entry.profile = id.slice(7);
  } else if (id.startsWith('compare-')) {
    entry.alternate = id.slice(8);
    const initial = decisionRank(scenario, entry.profile);
    const changed = decisionRank(scenario, entry.alternate);
    const show = ranking => ranking.map(row => row.label + ' ' + row.score.toFixed(2).replace('.', ',')).join(' / ');
    state.evidence.push(proof(key + '-RANG', 'Nutzwert und Gewichtung',
      weights[entry.profile].parts.join('/') + ' %: ' + show(initial) + ' · ' +
      weights[entry.alternate].parts.join('/') + ' %: ' + show(changed) +
      (initial[0].id === changed[0].id ? ' · Spitze bleibt gleich.' : ' · Rangwechsel an der Spitze.')));
  } else if (id.startsWith('choose-')) {
    entry.chosen = id.slice(7);
  } else if (id === 'test-control') {
    entry.tested = true;
    const [, label, , actual] = scenario.choices.find(([choice]) => choice === entry.chosen);
    state.evidence.push(proof(key + '-IST', 'Kontrolllauf und Maßnahme',
      'Gleicher Auftragsmix. Kontrolllauf: ' + describeMetrics(scenario.baseline) +
      ' · ' + label + ': ' + describeMetrics(actual)));
  } else {
    const [, label, , actual] = scenario.choices.find(([choice]) => choice === entry.chosen);
    const deltas = actual.map((value, index) => value - scenario.baseline[index]);
    const conclusion = id === 'justify-retain'
      ? 'Nutzen der Maßnahme in der gewählten Zielgewichtung nutzen.'
      : 'Nebenwirkungen zum Anlass einer neuen Gewichtung und Kontrolle nehmen.';
    state.evidence.push(proof(key + '-ENT', 'Begründete Folgeentscheidung',
      label + ' · ' + conclusion + ' Gegenüber der Kontrolle: ' + deltas[0] +
      ' Prozentpunkte Termintreue, ' + deltas[1] + ' St. Ausschuss, ' + deltas[2] + ' Min. Aufwand.'));
    state.results.push({ caseId: entry.id, selection: entry.chosen, deltas, conclusion });
    state.active = null;
  }
}

export function projectMethodsQuality(events) {
  const state = replay(events, { active: null, results: [], evidence: [] }, decisionActions, applyDecision);
  const scenario = state.active ? decisionCases[state.active.id] : null;
  return {
    title: 'Zielkonflikte mit Nutzwertanalyse und Kontrolllauf entscheiden',
    summary: [
      'Kriterien: Termintreue, Qualität, geringer Aufwand. Skala 1 bis 5. Alle Zeit- und Prozesswerte stammen aus dem Übungsfall.',
      ...(scenario ? [scenario.title, 'Ausgangsplan · ' + describeMetrics(scenario.baseline)] : []),
      ...state.results.map(row => decisionCases[row.caseId].title + ' · ' + row.conclusion),
    ],
    evidence: state.evidence, actions: decisionActions(state), results: state.results,
  };
}

const chains = {
  surge: {
    title: 'Eilauftrag nach Systemausfall koordinieren',
    steps: [
      {
        situation: 'Die Erststückprüfung ist abgeschlossen, aber der Schichtwechsel folgt auf einen Systemausfall.',
        decision: 'Bestätigten Prüfschritt aus dem Wiederanlaufbeleg übernehmen',
        reject: 'Die Prüfung ungeprüft erneut als ausgeführt buchen',
        proof: 'IT-MANAGED-RESUME',
        effect: 'Die Prüffreigabe bleibt dem Los zugeordnet. 25 Minuten stehen für die Neuplanung bereit.',
        rejected: 'Doppelte Prüfbuchungen würden Aufwand und Bestandssicht verfälschen.',
      },
      {
        situation: 'Das freigewordene Zeitfenster reicht für den Eilauftrag oder einen weniger dringenden Auftrag.',
        decision: 'Zeitfenster nach zugesagtem Termin für den Eilauftrag reservieren',
        reject: 'Zeitfenster nach Eingangsreihenfolge vergeben',
        proof: 'PR-710',
        effect: 'Das Eillos erhält 25 Minuten. Der weniger dringende Auftrag wechselt in den nächsten freien Abschnitt.',
        rejected: 'Das Zeitfenster löst den Terminengpass nur, wenn der konkrete Fälligkeitstag berücksichtigt wird.',
      },
      {
        situation: 'Die festgelegte Zusatzschicht kann entfallen. Im Wochenbericht soll die Wirkung belegt werden.',
        decision: 'Termintreue zusammen mit offenen Fälligkeiten und Aufwand kontrollieren',
        reject: 'Nur die Zahl gestarteter Aufträge als Erfolg melden',
        proof: 'OP-W02',
        effect: 'Zwei von zwei fälligen Aufträgen sind pünktlich. Die Zusatzschicht entfällt und der Zeitplan bleibt nachvollziehbar.',
        rejected: 'Ein gestarteter Auftrag erfüllt noch keine Lieferzusage und belegt keinen eingesparten Aufwand.',
      },
    ],
  },
  drift: {
    title: 'Messwertstreuung vor der Serie eingrenzen',
    steps: [
      {
        situation: 'Bei der Erststückprüfung wurde ein Werkstück außerhalb der Toleranz ausgesondert. Das Los bleibt bis zum kontrollierten Ersatzlauf gesperrt.',
        decision: 'Abweichung dokumentieren, gesperrtes Los zurückhalten und kontrollierten Ersatzlauf einplanen',
        reject: 'Das zurückgehaltene Los zum zugesagten Liefertermin freigeben',
        proof: 'OP-QLT',
        effect: 'Der Ersatzlauf ist eingeplant. Das Los bleibt bis zur erfolgreichen Nachprüfung gesperrt.',
        rejected: 'Ohne Nachprüfung wäre die Vollständigkeit des Loses nicht belegt.',
      },
      {
        situation: 'Die Prüfanweisung ist freigegeben. Eine zusätzliche Person steht bereit, hat aber noch keinen Befähigungsnachweis.',
        decision: 'Berechtigte Vertretung mit der Prüfung beauftragen',
        reject: 'Kursbuchung der verfügbaren Person als Freigabe werten',
        proof: 'OP-PE',
        effect: 'Die Vertretung prüft und bestätigt den Messpunkt. Die gebuchte Person bleibt bis zum Nachweis in der Entwicklung.',
        rejected: 'Ein Kursplatz belegt weder Kompetenz noch die Berechtigung zur Freigabe.',
      },
      {
        situation: 'Der Messpunkt hat zwei Fehler am Pilotlos aufgedeckt und ist für den Folgeauftrag relevant.',
        decision: 'Erkenntnis mit Prüfbeleg erfassen und dem Folgeauftrag zuweisen',
        reject: 'Nur die Ausschusszahl im Wochenreport reduzieren',
        proof: 'AU-711-WL',
        effect: 'Der Folgeauftrag übernimmt den Messpunkt vor Serienfreigabe. Die Originaldaten bleiben erhalten.',
        rejected: 'Eine nachträglich veränderte Kennzahl beseitigt die Ursache nicht und löst keine Wiederverwendung aus.',
      },
    ],
  },
};

function chainActions(state) {
  if (!state.active) return Object.entries(chains)
    .filter(([id]) => !state.completed.includes(id))
    .map(([id, chain]) => action('open-' + id, chain.title));
  const { id, next, tried } = state.active;
  const step = chains[id].steps[next];
  return [
    action('apply-' + (next + 1), step.decision),
    ...(tried ? [] : [action('reject-' + (next + 1), step.reject)]),
  ];
}

function applyChain(state, id) {
  if (id.startsWith('open-')) {
    state.active = { id: id.slice(5), next: 0, tried: false };
    return;
  }
  const route = state.active;
  const step = chains[route.id].steps[route.next];
  const evidenceId = 'LK-' + route.id.toUpperCase() + '-' + (route.next + 1);
  if (id.startsWith('reject-')) {
    route.tried = true;
    state.evidence.push(proof(evidenceId + '-SPERRE', 'Entscheidung bleibt offen', step.rejected + ' Belegbezug: ' + step.proof));
    return;
  }
  state.evidence.push(proof(evidenceId, step.decision, step.effect + ' Belegbezug: ' + step.proof));
  route.next += 1;
  route.tried = false;
  if (route.next === chains[route.id].steps.length) {
    state.completed.push(route.id);
    state.active = null;
  }
}

export function projectLearningChains(events) {
  const state = replay(events, { active: null, completed: [], evidence: [] }, chainActions, applyChain);
  return {
    title: 'Betriebsentscheidungen in zwei zusammenhängenden Lernketten',
    summary: [
      ...(state.active ? [chains[state.active.id].steps[state.active.next].situation] : []),
      ...state.completed.map(id => chains[id].title + ' · alle drei Entscheidungen belegt'),
    ],
    evidence: state.evidence, actions: chainActions(state), completed: state.completed,
  };
}

export const qualityLearningTasks = [
  {
    id: 'L-V7-P3', level: 'Aufbauwissen', area: 'Planung und Betriebsstatistik',
    domain: 'operations', proof: 'OP-W01',
    question: 'In einer Woche werden 3 aus 12 geprüften Einheiten beanstandet, in der Folgewoche 2 aus 5. Welche Aussage eignet sich für den Wochenvergleich?',
    answers: [
      { label: 'Die Fehlerquote steigt von 25 auf 40 Prozent. Beide Bezugsgrößen gehören zum Befund.', feedback: 'Die absoluten Fehlerzahlen gehen zurück, aber der Anteil steigt. Der Nenner macht den Unterschied sichtbar.' },
      { label: 'Die Quote sinkt, weil zwei beanstandete Einheiten weniger sind als drei.', feedback: 'Zwei Stück sind absolut weniger. Die Folgewoche prüft aber deutlich weniger Einheiten.' },
      { label: 'Für beide Wochen zusammen 5 von 17, also rund 29,4 Prozent ausweisen und diesen Wert als Wochenvergleich verwenden.', feedback: '5 von 17 ist die korrekte Gesamtquote. Sie zeigt aber nicht, dass die Wochenquoten von 25 auf 40 Prozent steigen.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-P4', level: 'Transferwissen', area: 'Planung und Betriebsstatistik',
    domain: 'methodsQuality', proof: 'NW-RUSH-IST',
    question: 'Nach Einführung einer Eilreserve liegen Rückstände unter dem Vormonat. Im aktuellen Monat gab es allerdings weniger Aufträge. Wie prüfst du den Effekt der Reserve?',
    answers: [
      { label: 'Den aktuellen Rückstand mit dem Wert des Vormonats vergleichen.', feedback: 'Der Auftragsmix änderte sich. Der zeitliche Vergleich trennt Nachfrage und Maßnahme nicht.' },
      { label: 'Mit und ohne Reserve denselben Auftragsmix und dieselbe Ausgangskapazität planen.', feedback: 'Der Kontrolllauf isoliert die Reserve für diesen Übungsfall. Terminwirkung und Zusatzaufwand bleiben gemeinsam sichtbar.' },
      { label: 'Die Differenz zum Plan als Wirkung allein der Reserve ausweisen.', feedback: 'Ein Planwert kann von Rückständen oder Kapazitätsänderungen geprägt sein. Er ersetzt keine vergleichbare Kontrolle.' },
    ],
    correct: 1,
  },
  {
    id: 'L-V7-O3', level: 'Aufbauwissen', area: 'Organisations- und Personalentwicklung',
    domain: 'operations', proof: 'OP-FREI',
    question: 'Der Schichtplan weist eine freie Fachkraft aus, die Maschinenfreigabe für diese Aufgabe fehlt. Was muss der Plan ausweisen?',
    answers: [
      { label: 'Eine vorläufige Zuteilung, weil die Schichtleitung die Qualifizierung später bestätigen kann.', feedback: 'Die vorläufige Zuteilung erscheint als nutzbare Kapazität, obwohl die Freigabe noch offen ist.' },
      { label: 'Die freie Zeit und die fehlende Freigabe als getrennte Angaben, mit einer berechtigten Ersatzplanung.', feedback: 'Die Ressource kann für andere Schritte frei sein. Die kritische Tätigkeit bleibt bis zur wirksamen Freigabe gesperrt.' },
      { label: 'Die gesamte Arbeitszeit der Fachkraft als nicht verfügbar.', feedback: 'Die fehlende Freigabe betrifft die konkrete Tätigkeit. Andere zulässige Arbeiten können weiterhin eingeplant werden.' },
    ],
    correct: 1,
  },
  {
    id: 'L-V7-O4', level: 'Transferwissen', area: 'Organisations- und Personalentwicklung',
    domain: 'learningChains', proof: 'LK-DRIFT-2',
    question: 'Die Vertretung sichert die Erststückprüfung für diese Schicht. Welche Folgeplanung reduziert das Wiederholungsrisiko langfristig?',
    answers: [
      { label: 'Die Vertretung dauerhaft zusätzlich buchen, ohne den Personaleinsatz zu prüfen.', feedback: 'Die Entscheidung bindet weiterhin fremde Kapazität. Ein Entwicklungsbedarf im Stammteam bliebe ungeklärt.' },
      { label: 'Die aktuelle Fachkraft per Erfahrungswert freigeben, damit die Vertretung frei wird.', feedback: 'Erfahrung kann eine Entwicklungsmaßnahme begründen. Sie ersetzt nicht den im Fall erforderlichen Nachweis.' },
      { label: 'Entwicklungsbedarf und Zeitfenster festlegen, bis zum Nachweis die Vertretung einplanen und danach den Einsatz prüfen.', feedback: 'Der kurzfristige Betrieb läuft weiter und der Kompetenzaufbau erhält ein prüfbares Ziel.' },
    ],
    correct: 2,
  },
  {
    id: 'L-V7-W3', level: 'Grundwissen', area: 'IT und Wissensmanagement',
    domain: 'knowledgeQuality', proof: 'IT-FILES-ACCESS',
    question: 'Die Arbeitsvorbereitung braucht den Freigabestatus, aber keine internen Messwerte. Welche Rechtevergabe genügt?',
    answers: [
      { label: 'Zugriff auf den Freigabestatus geben, das Prüfprotokoll der zuständigen Qualitätssicherung vorbehalten.', feedback: 'Planung und Datenzugriff werden getrennt. Die Planungsrolle kann mit dem Status arbeiten.' },
      { label: 'Das vollständige Prüfprotokoll freigeben, damit jeder den Status selbst ableiten kann.', feedback: 'Die Rolle erhält mehr Daten als für die eingegrenzte Planungsentscheidung erforderlich.' },
      { label: 'Den Zugriff auf Status und Protokoll vollständig unterbinden.', feedback: 'Der Schutzbedarf des Prüfprotokolls rechtfertigt im Fall keine Blindplanung ohne Status.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-W4', level: 'Transferwissen', area: 'IT und Wissensmanagement',
    domain: 'knowledgeQuality', proof: 'IT-MANAGED-RESUME',
    question: 'Nach einem IT-Ausfall liegen eine alte Kopie und der letzte bestätigte Bearbeitungsstand vor. Wie läuft der Auftrag sicher wieder an?',
    answers: [
      { label: 'Die alte Kopie nehmen und später den Dateinamen mit dem Register abgleichen.', feedback: 'Der Dateiname zeigt nicht, welcher Bearbeitungsschritt tatsächlich bestätigt oder freigegeben wurde.' },
      { label: 'Den bestätigten Stand und die wirksame Dokumentfassung prüfen. Nur die offenen Arbeitsschritte ausführen.', feedback: 'Der Wiederanlauf wahrt die gültige Version. Bestätigte Prüfungen werden nicht doppelt gebucht.' },
      { label: 'Alle Schritte erneut als erledigt eintragen, damit der Zeitplan unverändert bleibt.', feedback: 'Dadurch fehlen überprüfbare Ausführung und ein verlässlicher Nachweis für die noch offenen Schritte.' },
    ],
    correct: 1,
  },
  {
    id: 'L-V7-M3', level: 'Aufbauwissen', area: 'Managementtechniken',
    domain: 'methodsQuality', proof: 'NW-RUSH-RANG',
    question: 'Eine Alternative liegt bei Terminpriorität vorn, eine andere bei Qualitätspriorität. Wie solltest du diesen Befund darstellen?',
    answers: [
      { label: 'Beide Gewichtungen und den Rangwechsel offenlegen und die verwendete Gewichtung begründen.', feedback: 'Der Rangwechsel macht die Abhängigkeit von den Zielen erkennbar. Eine Kontrollmessung überprüft die gewählte Maßnahme.' },
      { label: 'Die beiden Rangfolgen mitteln und nur den mittleren Rang veröffentlichen.', feedback: 'Die Verrechnung verdeckt das Spannungsverhältnis zwischen Qualität und Lieferzusage.' },
      { label: 'Nur die Rangfolge mit der größeren Punktedifferenz zeigen.', feedback: 'Eine größere Punktedifferenz macht die verwendete Zielgewichtung nicht automatisch angemessener.' },
    ],
    correct: 0,
  },
  {
    id: 'L-V7-M4', level: 'Transferwissen', area: 'Managementtechniken',
    domain: 'methodsQuality', proof: 'NW-DEFECTS-ENT',
    question: 'Der Kontrolllauf zeigt nach einer Zusatzprüfung vier Ausschussteile weniger, zwei Prozentpunkte weniger Termintreue und 19 Minuten mehr Aufwand. Was gehört in die Folgeentscheidung?',
    answers: [
      { label: 'Nur den Ausschussrückgang, weil er das ursprüngliche Problem adressiert.', feedback: 'Die Verbesserung wäre nachvollziehbar, aber ihre Auswirkung auf Termine und Kapazitätsverbrauch bliebe unberücksichtigt.' },
      { label: 'Nur den Terminrückgang, weil er die vorgesehene Lieferleistung betrifft.', feedback: 'Damit fehlt der Grund, warum die zusätzliche Prüfung wirtschaftlich oder qualitativ sinnvoll sein kann.' },
      { label: 'Qualitätsnutzen, Terminrisiko und Zusatzaufwand dokumentieren und gegen die Zielgewichtung abwägen.', feedback: 'Der Plan kann die Maßnahme beibehalten oder anpassen. Die Gründe bleiben anhand derselben Messung prüfbar.' },
    ],
    correct: 2,
  },
];
