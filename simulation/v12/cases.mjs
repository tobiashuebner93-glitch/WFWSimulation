import { countermeasures, extraCases, qualitySettings, linkedEvents } from './quality-case-data.mjs';

const subjects = {
  'vwl-bwl': 'Volks- und Betriebswirtschaft',
  rechnungswesen: 'Rechnungswesen',
  'recht-steuern': 'Recht und Steuern',
  unternehmensfuehrung: 'Unternehmensführung',
  'betriebliches-management': 'Betriebliches Management',
  'investition-finanzierung-controlling': 'Investition, Finanzierung und Controlling',
  logistik: 'Logistik',
  'marketing-vertrieb': 'Marketing und Vertrieb',
  'fuehrung-zusammenarbeit': 'Führung und Zusammenarbeit',
};

export const caseSubjectIds = Object.freeze(Object.keys(subjects));

const decision = (id, label, detail, effects) => ({ id, label, detail, effects });
export const caseDefinitions = {
  supply: {
    title: 'Eilauftrag für Präzisionsteile',
    context: 'Ein Kunde fragt 100 Teile an. Die Werkstatt hat nur 30 Teile im Lager und muss Einkauf und Zahlungsziel abstimmen.',
    evidence: [
      ['S-01', 'Lager- und Bestellkarte', '30 Stück verfügbar. 70 Stück fehlen. Express kostet 1.800 €, Standard kostet 1.200 €.'],
      ['S-02', 'Kundenanfrage', 'Festes Lieferdatum und Auftragspreis von 2.370 €. Der Kunde bietet 40 % Anzahlung auf den reduzierten Preis von 2.250 €.'],
      ['S-03', 'Bankauszug', 'Verfügbarer Anfangsbestand 2.200 €, Mindestreserve 1.200 €. Vor Lieferung fallen die Materialzahlungen an.'],
    ],
    subjects: ['logistik', 'rechnungswesen', 'recht-steuern'],
    initial: { bank: 220000, margin: 210000, delivery: 60, skills: 40, reputation: 50 },
    steps: [
      [
        decision('express', 'Fehlmenge per Express beschaffen', 'Das Material kommt vor dem Liefertermin. Der Zuschlag bindet Zahlungsmittel.', { bank: -180000, margin: -180000, delivery: 35 }),
        decision('standard', 'Standardlieferung mit späterem Termin wählen', 'Der Einkauf bleibt günstiger. Die kurzfristige Liefersicherheit sinkt.', { bank: -120000, margin: -120000, delivery: -15 }),
      ],
      [
        decision('advance', 'Anzahlung und Rabatt vereinbaren', 'Die Anzahlung von 900 € erhöht die Bank. 120 € Rabatt mindern den Deckungsbeitrag.', { bank: 90000, margin: -12000, reputation: 4 }),
        decision('invoice', 'Rechnung nach Lieferung vereinbaren', 'Der volle Deckungsbeitrag bleibt bestehen. Vor Lieferung fließt kein Kundengeld.', { reputation: 1 }),
      ],
    ],
  },
  expansion: {
    title: 'Investition bei schwankender Nachfrage',
    context: 'Der Betrieb soll entweder eine Maschine erwerben oder sie zeitweise mieten. Die Nachfrage nach der Fertigungsleistung bleibt unsicher.',
    evidence: [
      ['I-01', 'Vergleichsrechnung', 'Kauf bindet 4.700 € unmittelbar. Miete kostet für den betrachteten Zeitraum 1.300 €.'],
      ['I-02', 'Absatzprognose', 'Ein Rahmenauftrag bindet Grundkapazität und liefert 800 € zusätzlichen Deckungsbeitrag. Einzelaufträge bleiben schwankend.'],
      ['I-03', 'Liquiditätsplanung', '5.600 € frei verfügbar. Für andere Zahlungen wird eine Reserve von mindestens 1.500 € benötigt; die Lieferfähigkeit soll 64 Punkte erreichen.'],
    ],
    subjects: ['vwl-bwl', 'investition-finanzierung-controlling', 'unternehmensfuehrung'],
    initial: { bank: 560000, margin: 140000, delivery: 60, skills: 40, reputation: 50 },
    steps: [
      [
        decision('buy', 'Maschine kaufen', 'Der Kauf bindet 4.700 € Liquidität. Im Betrachtungszeitraum werden 450 € leistungsbezogene Kosten angesetzt.', { bank: -470000, margin: -45000, delivery: 28 }),
        decision('rent', 'Maschine zeitweise mieten', 'Die Miete kostet 1.300 € sofort und belastet den Deckungsbeitrag. Die Verfügbarkeit bleibt begrenzt.', { bank: -130000, margin: -130000, delivery: 12 }),
      ],
      [
        decision('framework', 'Grundauslastung per Rahmenauftrag sichern', 'Auslastung und Deckungsbeitrag steigen. Terminreserven bleiben knapp.', { margin: 80000, delivery: -8, reputation: 8 }),
        decision('flexible', 'Kapazität für Einzelaufträge freihalten', 'Terminreserve und Flexibilität steigen. Der Deckungsbeitrag wächst nur um 150 €.', { margin: 15000, delivery: 9 }),
      ],
    ],
  },
  workshop: {
    title: 'Neues Angebot bei knappem Werkstattteam',
    context: 'Ein Präzisionsangebot ist vermarktbar. Dasselbe Team braucht aber Zeit für Einweisung und laufende Fertigung.',
    evidence: [
      ['W-01', 'Werkstattplan', 'Ein gemeinsames Lernfenster kostet kurzfristig 15 Punkte Lieferfähigkeit, verbessert das Qualifikationsniveau aber um 30 Punkte.'],
      ['W-02', 'Kampagnenvergleich', 'Zielkundenansprache kostet 700 €. Eine breite Kampagne kostet 1.600 € und erzeugt höhere gleichzeitige Auslastung.'],
      ['W-03', 'Ruf und Reserve', 'Startwert für den Ruf 48 Punkte. Die Bank verfügt über 3.600 €. Zielwerte: mindestens 60 Punkte Lieferfähigkeit und 55 Punkte Qualifikation.'],
    ],
    subjects: ['betriebliches-management', 'marketing-vertrieb', 'fuehrung-zusammenarbeit'],
    initial: { bank: 360000, margin: 140000, delivery: 80, skills: 32, reputation: 48 },
    steps: [
      [
        decision('train', 'Team für ein gemeinsames Lernfenster einplanen', 'Die Werkstatt gewinnt Qualifikation, trägt 450 € Förderkosten und verliert kurzfristig Fertigungszeit.', { bank: -45000, margin: -45000, delivery: -15, skills: 30 }),
        decision('overtime', 'Fertigung durch befristeten Zusatzblock absichern', 'Der Zusatzblock kostet 850 € und sichert kurzfristig Kapazität. Die Kompetenz ändert sich kaum.', { bank: -85000, margin: -85000, delivery: 15, skills: 2 }),
      ],
      [
        decision('targeted', 'Zielkunden gezielt ansprechen', 'Die Kampagne kostet 700 €. Für die betrachtete Nachfrage werden 1.100 € Deckungsbeitrag vor Marketing erwartet.', { bank: -70000, margin: 40000, delivery: -4, reputation: 12 }),
        decision('broad', 'Kampagne breit starten', 'Die Kampagne kostet 1.600 €. Der erwartete Deckungsbeitrag vor Marketing beträgt 1.350 €.', { bank: -160000, margin: -25000, delivery: -24, reputation: 5 }),
      ],
    ],
  },
};
const question = (prompt, a, b, solution) => ({ prompt, options: { a, b }, correct: 'a', solution });
export const defaultLearningEvents = {
  logistik: question('Welche Größe entscheidet über die Erfüllbarkeit des Eilauftrags?', 'Bestätigter Ankunftstag und nutzbare Fehlmenge', 'Gesamtwert aller Bestellungen im laufenden Monat', 'Nur rechtzeitig verfügbare Menge und Termin sichern die Lieferfähigkeit.'),
  rechnungswesen: question('Welche Angabe eignet sich für die Deckungsbeitragskontrolle?', 'Auftragserlös abzüglich zurechenbarer variabler Kosten', 'Bankbestand abzüglich der geplanten Monatsreserve', 'Der Deckungsbeitrag und die Bankliquidität beantworten verschiedene Fragen.'),
  'recht-steuern': question('Wie wird ein vorgeschlagenes neues Zahlungsziel verbindlich?', 'Beide Vertragspartner einigen sich auf die neuen Konditionen', 'Das Angebot enthält den Wunsch einer Partei', 'Eine Einigung ersetzt die bisher vorgeschlagenen Konditionen.'),
  'vwl-bwl': question('Wie geht man mit schwankender Marktnachfrage im Investitionsvergleich um?', 'Auslastungsvarianten mit den möglichen Kostenfolgen rechnen', 'Die zuletzt beobachtete Nachfrage für alle Szenarien fortschreiben', 'Mehrere Auslastungsgrade machen die Spannweite der wirtschaftlichen Wirkung sichtbar.'),
  'investition-finanzierung-controlling': question('Welche Größe zeigt den Finanzierungsspielraum am Zahlungstag?', 'Verfügbarer Bankbestand nach fälligen Zahlungsabflüssen', 'Der prognostizierte Deckungsbeitrag des Betriebsjahres', 'Zahlungsfähigkeit folgt den Zahlungszeitpunkten.'),
  unternehmensfuehrung: question('Wie lässt sich der Erfolg eines Rahmenauftrags nachhalten?', 'Messbare Ziele für Auslastung und Terminquote mit Soll-Ist-Termin festlegen', 'Ziel als allgemeine Verbesserung im Sitzungsprotokoll festhalten', 'Messbare Ziele und Wiedervorlage ermöglichen die Kontrolle.'),
  'betriebliches-management': question('Was ist beim Aufbau eines Lernfensters zuerst abzustimmen?', 'Aufgabenpuffer und verfügbare Einweisende für denselben Zeitraum', 'Abschlussfeedback nach der nächsten Monatsbesprechung', 'Puffer und Betreuung sind Voraussetzungen für den Ablauf.'),
  'marketing-vertrieb': question('Wie lassen sich zwei Kampagnen wirtschaftlich vergleichen?', 'Zurechenbaren Deckungsbeitrag nach Kampagnenkosten vergleichen', 'Kampagne mit mehr Klicks unabhängig vom Absatz wählen', 'Reichweite allein belegt keine wirtschaftliche Wirkung.'),
  'fuehrung-zusammenarbeit': question('Wie lässt sich der Transfer einer Einweisung prüfen?', 'Eine Arbeitsprobe nach vereinbartem Maßstab beobachten', 'Den Kalendereintrag der Teilnahme als Ergebnis übernehmen', 'Eine Arbeitsprobe zeigt, ob die Fertigkeit angewandt wird.'),
};
export function selectCaseLearningEvents(catalogEvents, selectedIds) {
  const events = {};
  const ids = new Set(selectedIds);
  for (const event of catalogEvents) {
    if (!ids.has(event.id)) continue;
    if (!caseSubjectIds.includes(event.areaId) || Object.hasOwn(events, event.areaId)) {
      throw new RangeError('Ungültige Fachzuordnung für Lernereignis: ' + event.id);
    }
    const letters = 'abcd';
    const options = Object.fromEntries(event.options.map((label, index) => [letters[index], label]));
    if (!Object.hasOwn(options, letters[event.correct])) {
      throw new RangeError('Ungültige Musterantwort für Lernereignis: ' + event.id);
    }
    events[event.areaId] = {
      id: event.id, prompt: event.context + ' ' + event.question, options, correct: letters[event.correct],
      solution: event.explanation, effects: event.effects,
    };
  }
  if (Object.keys(events).length !== caseSubjectIds.length) throw new RangeError('Lernereignisse für neun Fächer erforderlich.');
  return events;
}

const normalize = n => Math.min(100, Math.max(0, n));
function apply(metrics, effects) {
  for (const [id, delta] of Object.entries(effects)) {
    metrics[id] = Math.round((metrics[id] + delta) * 100) / 100;
    if (id !== 'bank' && id !== 'margin') metrics[id] = normalize(metrics[id]);
  }
}
const euro = n => (n / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const qualityDefinitions = { ...caseDefinitions, ...extraCases };
const statusFor = state => !state.selectedCase ? 'ready' : state.outcome ? 'closed' : state.pendingEvent || state.pendingFollowup ? 'blocked' : 'active';

const metricNames = { bank: 'Bank', margin: 'Deckungsbeitrag', delivery: 'Lieferfähigkeit', skills: 'Qualifikation', reputation: 'Ruf' };
const showMetric = (name, value) => (name === 'bank' || name === 'margin') ? euro(value) : value + ' Punkte';

function comparePlan(state, settings) {
  const opening = state.opening;
  const evidence = [state.shock, ...state.decisions, ...state.answered, ...state.followupAnswers].filter(Boolean);
  return Object.entries({ bank: settings.reserve, margin: 0, delivery: settings.deliveryMinimum, skills: settings.skillsMinimum })
    .map(([metric, plan]) => {
      const component = ({ before, after }) => before && after ? after[metric] - before[metric] : 0;
      const change = Math.round(evidence.reduce((total, row) => total + component(row), 0) * 100) / 100;
      const actual = state.metrics[metric];
      const reconciled = Math.round((opening[metric] + change) * 100) / 100 === actual;
      if (!reconciled) throw new RangeError('Plan-Ist-Belege sind nicht abstimmbar: ' + metric);
      return { metric, plan, actual, opening: opening[metric], change, reconciled, variance: Math.round((actual - plan) * 100) / 100 };
    });
}

function optionsFor(state, learningEvents, quality) {
  const definitions = quality ? qualityDefinitions : caseDefinitions;
  if (!state.selectedCase) return Object.entries(definitions).map(([id, model]) => ({
    id: 'case-start-' + id, label: model.title, run() {
      state.selectedCase = id;
      state.metrics = { motivation: 50, ...model.initial };
      if (quality) state.opening = { ...state.metrics };
    },
  }));
  if (state.outcome) return [];
  const model = definitions[state.selectedCase];
  const settings = quality ? qualitySettings[state.selectedCase] : null;
  if (state.pendingFollowup) {
    const event = linkedEvents[state.selectedCase];
    return Object.entries(event.options).map(([answer, label]) => ({
      id: 'case-answer-followup-' + event.id + '-' + answer, label, run() {
        const correct = answer === event.correct;
        const before = { ...state.metrics };
        const first = state.answered.find(row => row.subject === event.trigger);
        apply(state.metrics, correct ? event.good : event.bad);
        state.followupAnswers.push({ id: event.id, title: event.title, day: state.day, correct, before,
          predecessor: { id: first.eventId, servedOn: first.day, correct: first.correct },
          after: { ...state.metrics }, detail: (correct ? event.goodDetail : event.badDetail) + ' ' + event.solution });
        state.pendingFollowup = null;
      },
    }));
  }
  if (state.pendingEvent) {
    const subject = state.pendingEvent;
    const event = learningEvents[subject];
    return Object.entries(event.options).map(([id, label]) => ({
      id: 'case-answer-' + subject + '-' + id, label, run() {
        const correct = id === event.correct;
        const effects = event.effects?.[correct ? 'correct' : 'incorrect'] ?? { reputation: correct ? 2 : -1 };
        const entries = Object.entries(effects);
        const [effect, delta] = entries[0] ?? [];
        const metric = effect === 'competence' ? 'skills' : effect;
        if (entries.length !== 1 || !['reputation', 'motivation', 'skills'].includes(metric) || !Number.isFinite(delta)) {
          throw new RangeError('Genau eine gültige Lernwirkung erforderlich.');
        }
        const before = state.metrics[metric];
        const metricsBefore = quality ? { ...state.metrics } : null;
        apply(state.metrics, { [metric]: delta });
        state.answered.push({ eventId: event.id ?? subject, subject, answer: id, correct, day: state.day,
          metric, delta: Math.round((state.metrics[metric] - before) * 100) / 100, solution: event.solution });
        if (quality) {
          Object.assign(state.answered.at(-1), { before: metricsBefore, after: { ...state.metrics } });
          const linked = linkedEvents[state.selectedCase];
          if (state.shock && linked?.trigger === subject) state.followupDueDay = state.day + 1;
        }
        state.pendingEvent = null;
      },
    }));
  }
  const step = model.steps[state.decisions.length];
  if (step) {
    const choices = step.map(row => ({
    id: 'case-choose-' + row.id, label: row.label, run() {
      const before = { ...state.metrics };
      apply(state.metrics, row.effects);
      const conditional = state.shock && settings.shock.conditional?.[row.id];
      if (conditional) apply(state.metrics, conditional);
      state.decisions.push({ id: row.id, detail: row.detail + (conditional ? ' Wechselkursstress: −420 € Beitrag.' : ''), before, after: { ...state.metrics } });
    },
    }));
    if (settings && !state.shock && !state.decisions.length) choices.push({
      id: 'case-profile-stress', label: settings.shock.label, run() {
        const before = { ...state.metrics };
        apply(state.metrics, settings.shock.effects);
        state.shock = { title: settings.shock.label, detail: settings.shock.detail, before, after: { ...state.metrics } };
      },
    });
    return choices;
  }
  const advance = { id: 'case-advance-day', label: 'Nächsten Tag starten', run() {
    state.day++;
    state.pendingEvent = model.subjects[state.answered.length] ?? null;
    if (quality && state.followupDueDay === state.day) {
      state.pendingFollowup = linkedEvents[state.selectedCase].id;
      state.followupDueDay = null;
    }
    if (state.pendingFollowup) return;
    if (state.pendingEvent) return;
    const { bank, margin, delivery, skills } = state.metrics;
    const reserve = settings?.reserve ?? (state.selectedCase === 'supply' ? 120000 : 150000);
    const deliveryMinimum = settings?.deliveryMinimum ?? { workshop: 60, expansion: 64, supply: 65 }[state.selectedCase];
    const risks = [
      ...(bank < reserve ? ['Liquiditätsreserve unter ' + euro(reserve)] : []),
      ...(margin < 0 ? ['negativer Deckungsbeitrag'] : []),
      ...(delivery < deliveryMinimum ? ['Termin gefährdet'] : []),
      ...(skills < (settings?.skillsMinimum ?? (state.selectedCase === 'workshop' ? 55 : 0)) ? ['Einarbeitungsziel verfehlt'] : []),
    ];
    state.outcome = {
      status: risks.length ? 'kritisch' : 'tragfähig',
      risks,
      transfer: quality ? 'Vor der Freigabe Liquiditätsreserve, Deckungsbeitrag, Lieferfähigkeit und Qualifikation gemeinsam mit den Zielwerten abgleichen.' :
        'Vor der Freigabe Liquiditätsreserve, Deckungsbeitrag und Lieferfähigkeit gemeinsam gegen den Zielwert prüfen.',
    };
    if (quality) state.outcome.planActual = comparePlan(state, settings);
  } };
  const measure = quality ? countermeasures[state.selectedCase] : null;
  if (state.day !== 1 || !measure || state.decisions.length !== measure.path.length ||
      !measure.path.every((id, index) => id === state.decisions[index].id)) {
    return [advance];
  }
  const action = measure.action;
  return [advance, {
    id: 'case-choose-' + action.id, label: action.label, run() {
      const before = { ...state.metrics };
      apply(state.metrics, action.effects);
      state.decisions.push({ id: action.id, detail: action.detail, before, after: { ...state.metrics } });
    },
  }];
}

export function projectCases(events = [], { learningEvents = defaultLearningEvents, quality = false } = {}) {
  const state = { selectedCase: null, day: 1, pendingEvent: null, answered: [], metrics: null, decisions: [], outcome: null };
  if (quality) Object.assign(state, { opening: null, shock: null, pendingFollowup: null, followupDueDay: null, followupAnswers: [] });
  for (const event of events) {
    const action = optionsFor(state, learningEvents, quality).find(choice => choice.id === event);
    if (!action) throw new RangeError('Fallaktion im aktuellen Zustand nicht verfügbar: ' + event);
    action.run();
  }
  const model = state.selectedCase && (caseDefinitions[state.selectedCase] ?? extraCases[state.selectedCase]);
  const metrics = state.metrics;
  const summary = model ? [
    model.context,
    'Tag ' + state.day + ' · Bank ' + euro(metrics.bank) + ' · Deckungsbeitrag ' + euro(metrics.margin) +
      ' · Lieferfähigkeit ' + metrics.delivery + '/100 · Qualifikation ' + metrics.skills + '/100 · Ruf ' + metrics.reputation + '/100 · Motivation ' + metrics.motivation + '/100',
    ...(state.pendingFollowup ? ['Tagesstopp · ' + linkedEvents[state.selectedCase].title,
      linkedEvents[state.selectedCase].prompt,
      'Vorprüfung: ' + (state.answered.find(row => row.subject === linkedEvents[state.selectedCase].trigger).correct ? 'erfolgreich' : 'mit Klärungsbedarf') + '.',
      ...(state.pendingEvent ? ['Anschließend wartet ein weiteres Lernereignis: ' + subjects[state.pendingEvent]] : [])] :
      state.pendingEvent ? ['Tagesstopp · ' + subjects[state.pendingEvent], learningEvents[state.pendingEvent].prompt] : []),
    ...(state.shock ? ['Störprofil aktiv · ' + state.shock.detail] : []),
    ...(!state.outcome && quality ? ['Unternehmensziele · Bank ' + euro(qualitySettings[state.selectedCase].reserve) +
      ' · Lieferfähigkeit ' + qualitySettings[state.selectedCase].deliveryMinimum + '/100 · Qualifikation ' +
      qualitySettings[state.selectedCase].skillsMinimum + '/100.'] : []),
    ...(state.outcome ? ['Fall abgeschlossen · ' + state.outcome.status, ...state.outcome.risks, state.outcome.transfer] : []),
  ] : [(quality ? 'Sechs' : 'Drei') + ' Betriebsfälle mit Belegen, Entscheidungen und verpflichtenden Lernereignissen.'];
  const evidence = model ? [
    ...model.evidence.map(([id, title, detail]) => ({ id, title, detail })),
    ...(state.shock ? [{ id: 'V12-FALL-SHOCK', title: state.shock.title, detail: state.shock.detail }] : []),
    ...(state.followupAnswers ?? []).map(row => ({ id: 'V12-FOLGE-' + row.id, title: row.title, detail: 'Tag ' + row.day + ' · ' + row.detail })),
    ...(state.outcome?.planActual ?? []).map(row => ({ id: 'V12-PLAN-IST-' + row.metric, title: metricNames[row.metric] + ' · Plan und Ist',
      detail: 'Plan ' + showMetric(row.metric, row.plan) + ' · Ist ' + showMetric(row.metric, row.actual) +
        ' · Abweichung ' + showMetric(row.metric, row.variance) + ' · Start ' + showMetric(row.metric, row.opening) +
        ' · belegte Bewegung ' + showMetric(row.metric, row.change) + '.' })),
    ...state.decisions.map((row, i) => ({ id: 'V12-FALL-D' + (i + 1), title: 'Entscheidung ' + (i + 1), detail: row.detail })),
    ...state.answered.map(row => ({ id: 'V12-FALL-' + row.subject, title: subjects[row.subject],
      detail: 'Tag ' + row.day + ' · ' + (row.correct ? 'Richtig' : 'Falsch') + ' · ' +
      { reputation: 'Ruf', motivation: 'Motivation', skills: 'Qualifikation' }[row.metric] + ' ' +
      (row.delta >= 0 ? '+' : '') + row.delta.toLocaleString('de-DE') + '. ' + row.solution })),
  ] : [];
  const { pendingEvent } = state;
  return { ...state, status: statusFor(state), blocked: Boolean(pendingEvent || state.pendingFollowup),
    views: { cases: { title: model?.title ?? 'Betriebsfälle', summary,
      actions: optionsFor(state, learningEvents, quality).map(({ id, label }) => ({ id, label })), evidence } } };
}
