export const qualificationSource = 'https://www.gesetze-im-internet.de/wfachwprv/__4.html';

export const leadershipLearning = [
  {
    id: 'L6-G1', level: 'Grundwissen', area: 'Betriebsorganisation', link: '#organization', organizationId: 'organization',
    proof: 'AU-620 · Aufgaben- und Vertretungsmatrix',
    question: 'Wer darf die Auftragsfreigabe nach Ausfall der zuständigen Fachkraft übernehmen?',
    answers: [
      ['Wer zuerst Zeit hat.', 'Dadurch würde eine Freigabe ohne nachgewiesene Kompetenz möglich.'],
      ['Die benannte, verfügbare und berechtigte Vertretung.', 'Die Aufgabe bleibt bearbeitbar. Verantwortung und Freigabe sind belegt.'],
      ['Automatisch der Kunde.', 'Der Kunde ersetzt die betriebliche Freigabe nicht.'],
    ], correct: 1,
  },
  {
    id: 'L6-G2', level: 'Grundwissen', area: 'Planung und Analyse (Querschnitt)', link: '#cycle',
    proof: 'Monatsabschluss · Kennzahlen mit Bezugsgrößen',
    question: 'Was ist die Bezugsgröße der Termintreue für den abgeschlossenen Monat?',
    answers: [
      ['Die in dieser Periode gemessenen Aufträge gemäß Kennzahlendefinition.', 'So bleiben Plan und Ist für denselben Auftragsumfang vergleichbar.'],
      ['Die Zahl aller Beschäftigten.', 'Das misst keine Auftragsfristen und würde falsche Maßnahmen nahelegen.'],
      ['Nur die pünktlichen Aufträge.', 'Der Anteil wäre immer 100 %, auch bei verspäteten Aufträgen.'],
    ], correct: 0,
  },
  {
    id: 'L6-A1', level: 'Aufbauwissen', area: 'Personalentwicklung', link: '#organization', organizationId: 'training',
    proof: 'PE-623 · Weiterbildungsbeleg',
    question: 'Eine Schulung verdrängt heute planbare Werkstattzeit. Wann kann die erworbene Kompetenz eingeplant werden?',
    answers: [
      ['Sobald der Kurs gebucht wird.', 'Die Buchung reserviert Zeit und Kosten, weist aber keine erworbene Kompetenz nach.'],
      ['Sobald die restliche Kapazität erschöpft ist.', 'Kapazitätsmangel ersetzt keinen Qualifikationsbeleg.'],
      ['Erst nach erfolgreichem dokumentiertem Abschluss.', 'Der nächste Einsatz nutzt die nachgewiesene Kompetenz und vermeidet eine verfrühte Zuteilung.'],
    ], correct: 2,
  },
  {
    id: 'L6-A2', level: 'Aufbauwissen', area: 'Planung und Analyse (Querschnitt)', link: '#cycle',
    proof: 'Monatsabschluss · Plan-Ist und Folgeentscheidung',
    question: 'Die Auslastung erreicht den Plan, die Nacharbeitsquote liegt darüber. Wie reagierst du?',
    answers: [
      ['Die Auslastung weiter erhöhen.', 'Die Maßnahme kann die Nacharbeit verschärfen und adressiert die Abweichung nicht.'],
      ['Die Nacharbeitsbelege prüfen, eine Gegenmaßnahme wählen und die Folgeperiode kontrollieren.', 'Die Folgemessung zeigt, ob die Maßnahme wirkt und wie viel sie kostet.'],
      ['Das Qualitätsziel nachträglich auf den Ist-Wert setzen.', 'Die Zielverschiebung entwertet den Plan-Ist-Vergleich.'],
    ], correct: 1,
  },
  {
    id: 'L6-T1', level: 'Transferwissen', area: 'Betriebsorganisation', link: '#organization', organizationId: 'organization',
    proof: 'AU-620 · Ausfall, Aufgabenfreigabe und Rollenbeleg',
    question: 'Tom in der Fertigung fällt aus. Eine Kollegin darf die Zuarbeit vorbereiten, hat für diesen Schritt aber keine Freigabeberechtigung. Welche Entscheidung hält den Prozess sauber?',
    answers: [
      ['Prüfung vorbereiten lassen und die Freigabe an die belegte berechtigte Vertretung geben.', 'Die Arbeit läuft weiter. Die Freigabe bleibt einer nachweislich berechtigten Person zugeordnet.'],
      ['Der Kollegin mündlich alles überlassen.', 'Der Freigabebeleg wäre nicht auf eine gültige Befugnis zurückzuführen.'],
      ['Prüfung und Freigabe zusammen weglassen.', 'Der Durchsatzgewinn würde Fehler und Nacharbeit wahrscheinlicher machen.'],
    ], correct: 0,
  },
  {
    id: 'L6-T2', level: 'Transferwissen', area: 'Personalführung', link: '#organization', organizationId: 'feedback',
    proof: 'QS-622 · Rückmeldung und Entwicklungsbedarf',
    question: 'Ein belegter Fehler tritt nach einer neuen Aufgabenübergabe wiederholt auf. Welche Rückmeldung hilft bei der nächsten Zuordnung?',
    answers: [
      ['Die Person nach dem ersten Befund dauerhaft ausschließen.', 'Ein pauschaler Ausschluss zeigt nicht, ob fehlende Anleitung die Ursache war.'],
      ['Das Ergebnis ohne Rückmeldung erneut einplanen.', 'Die Übergabelücke und ihre betrieblichen Folgen bleiben bestehen.'],
      ['Konkreten Vorgang besprechen, Übung mit Nachweis vereinbaren und den nächsten Einsatz kontrollieren.', 'Die Leitung kann zwischen fehlender Instruktion und tatsächlichem Entwicklungsbedarf unterscheiden.'],
    ], correct: 2,
  },
];

export function assessLeadershipAnswer(id, index) {
  const item = leadershipLearning.find(question => question.id === id);
  if (!item || !Number.isInteger(index) || !item.answers[index]) throw new RangeError('Ungültige Lernantwort.');
  return { correct: item.correct === index, feedback: item.answers[index][1], proof: item.proof };
}
