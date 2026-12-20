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
  {
    id: 'L6-G3', level: 'Grundwissen', area: 'Personalführung', link: '#organization', organizationId: 'delegation',
    proof: "DE-621", proofLabel: "Delegationsbeleg prüfen",
    question: "Welche Angabe muss bei einer Delegation geklärt sein, damit später eine Rückmeldung zur Leistung möglich ist?",
    answers: [
      ["Nur der Zeitpunkt der Rückmeldung.","Der Delegationsbeleg braucht vorab einen nachvollziehbaren Auftrag."],
      ["Aufgabe, Entscheidungsspielraum und erwartetes Ergebnis.","Die Rückmeldung lässt sich auf den vereinbarten Rahmen beziehen."],
      ["Nur der Name der Person.","Der Delegationsbeleg zeigt dann nicht, welche Entscheidungen zulässig waren."],
    ], correct: 1,
  },
  {
    id: 'L6-G4', level: 'Grundwissen', area: 'Betriebsorganisation', link: '#organization', organizationId: 'organization',
    proof: "AU-620", proofLabel: "Aufgabenmatrix öffnen",
    question: "Welche Information hilft beim Personalausfall, wenn mehrere Beschäftigte die nötige Fachkompetenz haben?",
    answers: [
      ["Die Reihenfolge der eingegangenen Aufträge.","Die Aufgabe kann priorisiert sein, obwohl ihre Freigabe ungeklärt bleibt."],
      ["Der letzte Qualitätswert der Abteilung.","Die Kennzahl allein weist keiner Person eine Freigabebefugnis zu."],
      ["Die dokumentierte Zuordnung von Freigabe und Vertretung.","Die Leitung kann den berechtigten Ersatz gezielt einsetzen."],
    ], correct: 2,
  },
  {
    id: 'L6-A3', level: 'Aufbauwissen', area: 'Personalentwicklung', link: '#organization', organizationId: 'training',
    proof: "PE-623 / KN-623", proofLabel: "Kurs- und Kompetenzbelege öffnen", combinedDecisions: true,
    question: "Eine Schulung ist gebucht, zugleich fehlt morgen eine Fachkraft. Wie verbindest du Entwicklungsentscheidung und Einsatzplanung?",
    answers: [
      ["Die Kurszeit einplanen und für die Fachaufgabe eine bereits befugte Vertretung einsetzen.","Die Weiterbildung bleibt möglich und der Auftrag behält seine Freigabe."],
      ["Die Kursteilnehmerin vorsorglich als bereits qualifiziert eintragen.","KN-623 fehlt. Damit würde die Personalplanung verfügbare Kompetenz zu früh ausweisen."],
      ["Die belegte Kurszeit vollständig als verfügbare Fertigungszeit zählen.","PE-623 bindet Zeit, die bei der Belegung der Werkstatt fehlt."],
    ], correct: 0,
  },
  {
    id: 'L6-A4', level: 'Aufbauwissen', area: 'Betriebsorganisation', link: '#organization', organizationId: 'organization',
    proof: "SPERRE-620 / SO-620", proofLabel: "Sperr- und Vertretungsbeleg öffnen", combinedDecisions: true,
    question: "Eine Freigabe wurde wegen fehlender Berechtigung abgewiesen. Welche Kombination aus Rollenklärung und Prozessentscheidung ist angemessen?",
    answers: [
      ["Der Zuarbeit mehr Zeit geben und dann denselben Freigabeweg erneut versuchen.","SPERRE-620 beruht auf der Befugnis und bleibt trotz längerer Bearbeitung wirksam."],
      ["Den Auftrag nach erfolgreicher Vorbereitung als freigegeben kennzeichnen.","Der Abschluss der Vorbereitung ersetzt den fehlenden Freigabebeleg nicht."],
      ["Die Vertretung gemäß Rollenmatrix einsetzen und die Freigabe nachholen.","SO-620 dokumentiert die Ersatzbefugnis. Die Aufgabe bleibt im regulären Prozess."],
    ], correct: 2,
  },
  {
    id: 'L6-T3', level: 'Transferwissen', area: 'Planung und Analyse (Querschnitt)', link: '#cycle',
    proof: "Termintreue / Nacharbeitsquote", proofLabel: "Kennzahlen und Monatsabschluss öffnen", combinedDecisions: true,
    question: "Die Termintreue steigt und zugleich nimmt die Nacharbeit zu. Wie verbindest du Maßnahmenwahl und Folgemessung?",
    answers: [
      ["Den schnelleren Ablauf übernehmen und nur die Termintreue weiter erfassen.","Die Nacharbeitsquote fehlt damit für den Vergleich der beiden Ziele."],
      ["Eine begrenzte Qualitätsmaßnahme wählen und beide Kennzahlen in der Folgeperiode vergleichen.","Erst die gemeinsame Folgemessung zeigt, welche Änderung den Zielkonflikt entschärft."],
      ["Neue Sollwerte unmittelbar auf die aktuellen Ist-Werte setzen.","Der Monatsvergleich verliert den ursprünglichen Maßstab für die Wirkung der Maßnahme."],
    ], correct: 1,
  },
  {
    id: 'L6-T4', level: 'Transferwissen', area: 'Personalführung', link: '#organization', organizationId: 'feedback',
    proof: "QS-622 / PE-623", proofLabel: "Rückmeldungsbeleg prüfen", combinedDecisions: true,
    question: "Nach einem konkreten Fehler ist unklar, ob die Übergabe oder fehlende Übung die Ursache war. Welche Kombination aus Rückmeldung und Entwicklung hilft?",
    answers: [
      ["Den Übergabevorgang besprechen, eine gezielte Übung vereinbaren und den nächsten Einsatz kontrollieren.","Die Rückmeldung hält die Übergabelücke fest, die Kontrolle zeigt die Wirkung der Übung."],
      ["Einen Kurs buchen und die Person sofort für die nächste Sonderaufgabe freigeben.","QS-622 klärt die Ursache noch nicht. Eine Kursbuchung liefert zudem keinen Abschlussnachweis."],
      ["Den Fehler beim nächsten Einsatz nur über eine höhere Stückzahl ausgleichen.","Die Leistungsmenge behebt weder den belegten Übergabefehler noch einen Entwicklungsbedarf."],
    ], correct: 0,
  },
];

export function assessLeadershipAnswer(id, index) {
  const item = leadershipLearning.find(question => question.id === id);
  if (!item || !Number.isInteger(index) || !item.answers[index]) throw new RangeError('Ungültige Lernantwort.');
  return { correct: item.correct === index, feedback: item.answers[index][1], proof: item.proof };
}
