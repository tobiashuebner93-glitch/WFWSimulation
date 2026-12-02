const bbig = n => 'https://www.gesetze-im-internet.de/bbig_2005/__' + n + '.html';
const aevo = 'https://www.gesetze-im-internet.de/ausbeignv_2009/__3.html';
const phases = [
  {
    prompt: 'Lea ist bestellte geeignete Ausbilderin. Der Ausbildungsvertrag sieht für die volljährige lernende Person drei Monate Probezeit ab Beginn vor.',
    sources: [bbig(11), bbig(20), bbig(22)],
    choices: [
      ['probation-plan', 'Drei Monate mit Zwischenfeedback und Abschlussgespräch planen',
        'Der Zeitraum liegt im gesetzlichen Rahmen: mindestens ein und höchstens vier Monate. Der Fall plant ein Feedback und eine Abschlussbeobachtung.', true],
      ['probation-six-months', 'Sechs Monate aus dem Muster für Arbeitsverträge übernehmen',
        'Die Probezeit im Berufsausbildungsvertrag folgt § 20 BBiG. Sechs Monate überschreiten hier den zulässigen Höchstrahmen.'],
    ],
  },
  {
    prompt: 'Phase 1: Auszubildende sollen Messschieber und Zeichnung sicher nutzen. Der Betriebsauftrag erfordert noch keine eigenständige Serienfreigabe.',
    sources: [bbig(14), aevo],
    choices: [
      ['plan-demo', 'Erklären, vormachen, nachmachen und üben · 45 Minuten',
        'Vier-Stufen-Methode: Lea erklärt und demonstriert die Messung. Die lernende Person macht sie erläutert nach und übt bis zur Kontrollprobe.', true],
      ['plan-coach', 'Leitfragen mit begleiteten eigenen Messversuchen · 60 Minuten',
        'Lea stellt Leitfragen zu Messpunkt, Nullstellung und Sollmaß. Die lernende Person erarbeitet den Ablauf angeleitet und erprobt ihn an drei Übungsstücken.', true],
    ],
  },
  {
    prompt: 'Messmittel, Übungsstücke und der Methodenplan liegen vor. Führe die gewählte Variante durch.',
    sources: [bbig(14), aevo],
    choices: [['conduct-first', 'Erste Unterweisung begleiten und Messprobe abnehmen',
      'Lea prüft die Handhabung, korrigiert Fehler und bespricht die drei dokumentierten Messwerte. Die Freigabe beschränkt sich auf den nächsten Lernschritt.', true]],
  },
  {
    prompt: 'Am Ende der vereinbarten Probezeit sind sichere Messungen belegt. Bei der Dokumentation braucht die lernende Person noch Rückmeldung. Für die Fortsetzung ist ein gezieltes Lernziel vereinbar.',
    sources: [bbig(20), bbig(22), aevo],
    choices: [
      ['review-probation', 'Beobachtungen besprechen, Ausbildung fortsetzen und Lernziel vereinbaren',
        'Das Ausbildungsverhältnis läuft weiter. Die Probezeit wird nicht neu gestartet. Lea vereinbart das vollständige Prüfprotokoll als nächstes überprüfbares Lernziel.', true],
      ['probation-email', 'Nach Ablauf der Probezeit per E-Mail ohne Frist kündigen',
        'Die Falllage nennt keinen wichtigen Grund. Nach der Probezeit gelten die Voraussetzungen des § 22 Abs. 2 BBiG. Eine Kündigung muss schriftlich erfolgen; die elektronische Form ist ausgeschlossen. Auch während der Probezeit wäre eine E-Mail ungeeignet.'],
    ],
  },
  {
    prompt: 'Phase 2: Toni ist persönlich geeignet und beherrscht das Prüfprotokoll. Lea hat ihn nicht als verantwortlichen Ausbilder bestellt.',
    sources: [bbig(28), bbig(29), bbig(30), aevo],
    choices: [
      ['delegate-limited', 'Toni eine begrenzte Übungsbegleitung übertragen und Leas Verantwortung sichern',
        'Toni begleitet das Eintragen der Messwerte. Lea plant die Aufgabe, vermittelt selbst wesentliche Inhalte, bleibt verantwortlich und kontrolliert abschließend den Lernerfolg.', true],
      ['delegate-responsibility', 'Die gesamte Ausbildung und Lernkontrolle allein an Toni abgeben',
        'Die Mitwirkung nach § 28 Abs. 3 BBiG setzt passende Fähigkeiten und persönliche Eignung voraus und bleibt unter Verantwortung der Ausbilderin. Sie ersetzt keine geeignete Bestellung.'],
    ],
  },
  {
    prompt: 'Lea und Toni haben die Zuständigkeit geklärt. Für die zweite Phase sind Vorlage, Messwerte und zwei neue Übungsstücke verfügbar.',
    sources: [bbig(14), bbig(28), aevo],
    choices: [['plan-second', 'Übung und Lernkontrolle reservieren · 35 Minuten',
      'Lea erläutert das Lernziel und führt die Abschlusskontrolle. Toni begleitet innerhalb des 35-Minuten-Blocks zwei Übungsprotokolle für 20 Minuten.', true]],
  },
  {
    prompt: 'Die lernende Person kann die zwei Protokolle unter den vereinbarten Bedingungen erstellen.',
    sources: [bbig(14), bbig(28), aevo],
    choices: [['conduct-second', 'Übungsprotokolle begleiten und durch Lea kontrollieren',
      'Toni begleitet das Eintragen im begrenzten Übungsteil. Lea prüft anschließend eigenständig beide Protokolle und fragt nach den Gründen einer Maßabweichung.', true]],
  },
  {
    prompt: 'Beide Protokolle sind vollständig und die Maßabweichung wurde korrekt erläutert.',
    sources: [bbig(14), aevo],
    choices: [['document-second', 'Protokolle und Rückmeldung im Ausbildungsnachweis festhalten',
      'Die lernende Person hält Aufgabe und Ergebnis fest. Lea sichtet den Ausbildungsnachweis und benennt als nächste Übung den Wechsel auf ein anderes Prüfmerkmal.', true]],
  },
];

export function projectQualityTraining(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Ausbildungsentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 0;
  let method = null;
  let firstMinutes = 0;
  for (const id of events) {
    const current = phases[step];
    const choice = current?.choices.find(([key]) => key === id);
    if (!choice || tried.has(id)) throw new Error('Diese Ausbildungsentscheidung ist noch nicht verfügbar.');
    const [, title, detail, accepted = false] = choice;
    tried.add(id);
    evidence.push({ id, title, detail, sourceUrls: [...current.sources], accepted });
    if (id === 'plan-demo' || id === 'plan-coach') {
      method = id === 'plan-demo' ? 'Vier-Stufen-Methode' : 'Leitfragen mit begleiteter Übung';
      firstMinutes = id === 'plan-demo' ? 45 : 60;
    }
    if (accepted) step++;
  }
  const current = phases[step];
  const complete = step === phases.length;
  const outcome = {
    phase: complete ? 'complete' : step < 4 ? 'phase-one' : 'phase-two',
    method, probeMonths: step >= 1 ? 3 : null, reviewedProbation: step >= 4,
    delegation: step >= 5, reservedMinutes: step === 2 ? firstMinutes : step === 6 ? 35 : 0,
    trainerMinutes: (step >= 3 ? firstMinutes : 0) + (step >= 7 ? 15 : 0),
    learnerMinutes: (step >= 3 ? firstMinutes : 0) + (step >= 7 ? 35 : 0),
    helperMinutes: step >= 7 ? 20 : 0,
    complete,
  };
  return {
    title: 'Ausbildung über zwei Lernphasen',
    summary: [
      'Übungsfall für einen deutschen IHK-Industriebetrieb. Person und Ausbildungsstätte sind im Fall bereits geprüft.',
      current?.prompt ?? 'Lernfortschritt und begrenzte Unterstützung sind belegt.',
    ],
    actions: (current?.choices ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence, outcome, complete,
  };
}
