const url = section => 'https://www.gesetze-im-internet.de/wfachwprv/' +
  (typeof section === 'number' ? '__' + section : section) + '.html';

const fields = [
  ['vwl-bwl', 'Volks- und Betriebswirtschaft', 4, 1, [
    'Volkswirtschaft auf Betriebsentscheidungen beziehen', 'Betriebsbereiche und Schnittstellen beurteilen',
    'Gründung und Rechtsform strukturieren', 'Unternehmenszusammenschlüsse unterscheiden']],
  ['rechnungswesen', 'Rechnungswesen', 4, 2, [
    'Funktionen des Rechnungswesens zuordnen', 'Geschäftsvorfälle und Bestände buchen',
    'Kosten und Leistungen ermitteln', 'Betriebszahlen interpretieren', 'Planungsrechnungen erstellen']],
  ['recht-steuern', 'Recht und Steuern', 4, 3, [
    'Zivil-, Handels- und Arbeitsrecht auf betriebliche Fälle anwenden', 'Unternehmensbezogene Steuervorschriften einordnen']],
  ['unternehmensfuehrung', 'Unternehmensführung', 4, 4, [
    'Betriebsorganisation gestalten', 'Führungsentscheidungen begründen', 'Personalentwicklung planen']],
  ['betriebliches-management', 'Betriebliches Management', 5, 1, [
    'Planung und Betriebsstatistik verknüpfen', 'Organisation und Personal gemeinsam entwickeln',
    'IT und Wissensmanagement einsetzen', 'Zeit-, Kreativitäts- und Entscheidungsmethoden auswählen']],
  ['investition-finanzierung-controlling', 'Investition, Finanzierung, betriebliches Rechnungswesen und Controlling', 5, 2, [
    'Investitionen bewerten', 'Finanzbedarf für die Planung bestimmen', 'Finanzierungsarten auswählen',
    'Kostenrechnung zur Steuerung einsetzen', 'Controlling und Maßnahmen verbinden']],
  ['logistik', 'Logistik', 5, 3, [
    'Lieferanten und Beschaffung steuern', 'Material und Bestand disponieren', 'Wertschöpfung über Schnittstellen prüfen',
    'Prozesse und Rationalisierung beurteilen', 'Logistische Rechtsfragen unterscheiden']],
  ['marketing-vertrieb', 'Marketing und Vertrieb', 5, 4, [
    'Marketing planen', 'Marketing-Mix begründen', 'Vertrieb und Distribution steuern',
    'Auslandsgeschäft und interkulturelle Kommunikation gestalten', 'Vertriebs- und Werberecht anwenden']],
  ['fuehrung-zusammenarbeit', 'Führung und Zusammenarbeit', 5, 5, [
    'Zusammenarbeit und Kommunikation gestalten', 'Mitarbeitergespräche führen', 'Konflikte bearbeiten',
    'Mitarbeiter fördern', 'Ausbildung gestalten', 'Projektgruppen moderieren', 'Präsentation adressatengerecht gestalten']],
];
export const competencyMatrix = fields.map(([id, label, section, paragraph, competencies]) => ({
  id, label, format: section === 4 ? 'WBQ' : 'HQ', sourceUrl: url(section),
  competencies: competencies.map((label, index) => ({
    id: id + '-' + (index + 1), label,
    source: '§ ' + section + ' Abs. ' + paragraph + ' Nr. ' + (index + 1) + ' WFachwPrV',
    sourceUrl: url(section), catalogSubjectId: id,
  })),
}));

export const examProfile = {
  checkedAt: '2026-12-02',
  sourceUrls: [3, 4, 5, 7, 8, 'anlage_1'].map(url),
  official: {
    wbqMinimumMinutes: [60, 90, 60, 90], wbqTotalTargetMaximumMinutes: 330,
    hqWrittenTargetMinutes: [480, 510], hqWrittenTasks: 2, hqWrittenEqualWeights: [50, 50],
    oralTargetMaximumMinutes: 30, oralPrepMaximumMinutes: 30, oralWeights: { presentation: 1, discussion: 2 },
    overallWeights: { wbq: 25, writtenHQ: 50, oralHQ: 25 },
    thresholdWithoutRounding: 50,
    notes: [
      'WBQ vor schriftlichen HQ ablegen. Die mündliche HQ-Prüfung baut auf der schriftlichen Situation auf und folgt erst nach erfolgreichem Abschluss beider schriftlichen Teilprüfungen.',
      'WBQ-Bereiche einzeln bewerten und mitteln. Für das Bestehen zählen mindestens 50 Punkte je WBQ-Bereich, in der HQ-Situationsaufgabe und in der kombinierten mündlichen Leistung.',
      'Bei einem mangelhaften WBQ-Bereich und keiner ungenügenden Leistung besteht die Möglichkeit einer mündlichen Ergänzungsprüfung. Regelzeit bis 15 Minuten, schriftliches Ergebnis doppelt gewichtet.',
      'Nach Bestehen werden WBQ-Sammelwert und mündlicher Sammelwert kaufmännisch gerundet. Gesamtgewichtung 25/50/25 mit kaufmännischer Rundung und Notenzuordnung nach Anlage 1.',
    ],
  },
  training: {
    wbqMinutes: [5, 8, 5, 8], hqWrittenMinutes: 20, oralPreparationMinutes: 5, oralMinutes: 10,
    notes: 'Verkürzte Übungszeit, ausdrückliche Trainingsabgabe und Selbst- oder Fremdbewertung für freie Antworten. Zeit können Spieler im Modell schrittweise verbrauchen.',
  },
};

const numeric = (id, prompt, solution, expected, transfer) => ({
  id, prompt, kind: 'numeric', expected, solution, points: 2, transfer,
  rubric: ['2 Punkte für den richtigen Zahlenwert in der genannten Einheit.'],
});
const proof = (id, prompt, expected, choices, solution, transfer) => ({
  id, prompt, kind: 'proof', expected, choices, solution, points: 2, transfer,
  rubric: ['2 Punkte für den zutreffenden Beleg.'],
});
const text = (id, prompt, solution, rubric, transfer) => ({
  id, prompt, kind: 'text', solution, rubric, points: rubric.length, transfer,
});
const factory = (id, title, minutes, evidence, tasks) => ({ id, title, minutes, evidence, tasks });
const sectionRows = [
  factory('wbq-vwl', 'WBQ · Volks- und Betriebswirtschaft', 5,
    [{ id: 'W-A1', title: 'Absatzerwartung', detail: '120 Stück vor der Nachfrageschwäche, 96 danach.' },
      { id: 'W-A2', title: 'Bestandsliste', detail: '60 freie Stück am Lager.' }], [
      numeric('VWL-1', 'Um wie viele Prozent sinkt die Absatzmenge?', '24 / 120 = 20 % Rückgang.', 20,
        'Passe den Einkauf an die schwächere Nachfrage an. Geringere Bestände binden weniger Kapital.'),
      proof('VWL-2', 'Welcher Beleg trägt diese Absatzprognose?', 'W-A1', ['W-A1', 'W-A2'],
        'W-A1 enthält den Vorher-/Nachher-Absatz.', 'Trenne Lagerbestand und Absatzsignal in der Planung.'),
    ]),
  factory('wbq-rw', 'WBQ · Rechnungswesen', 8,
    [{ id: 'W-B1', title: 'Kalkulation', detail: 'Nettoverkaufspreis 84 €, variable Kosten 59 € je Stück.' },
      { id: 'W-B2', title: 'Bankauszug', detail: 'Bankguthaben 9.000 €.' }], [
      numeric('RW-1', 'Wie hoch ist der Stückdeckungsbeitrag in Euro?', '84 − 59 = 25 €.', 25,
        'Prüfe vor Zuschlag den Stückbeitrag. Ein höherer Stückbeitrag verbessert die Deckung der Fixkosten.'),
      proof('RW-2', 'Welcher Beleg weist die beiden Eingangsgrößen nach?', 'W-B1', ['W-B1', 'W-B2'],
        'W-B1 ist die Kalkulationsgrundlage.', 'Leite Deckungsbeiträge aus Kosten und Erlösen ab.'),
    ]),
  factory('wbq-recht', 'WBQ · Recht und Steuern', 5,
    [{ id: 'W-C1', title: 'Angebot', detail: '100 Winkel zu 2.000 €, offene Bindungsfrist.' },
      { id: 'W-C2', title: 'Kundenantwort', detail: 'Wir wollen 120 Winkel zum selben Gesamtpreis.' }], [
      proof('RE-1', 'Welcher Beleg ändert die angebotene Menge?', 'W-C2', ['W-C1', 'W-C2'],
        'W-C2 ändert die Menge wirksam als Gegenantrag nach § 150 Abs. 2 BGB.',
        'Halte die geänderte Fassung separat. Ohne passende Zustimmung beginnt kein verbindlicher Auftrag.'),
      text('RE-2', 'Erläutere die Vertragswirkung und den nächsten Schritt.',
        'Die geänderte Antwort ist Ablehnung und neuer Antrag. Den neuen Antrag prüfen und bei Zustimmung unverändert annehmen.',
        ['1 Punkt für Ablehnung und neuen Antrag.', '1 Punkt für die getrennte Entscheidung über die Annahme.'],
        'Prüfe vor Zustimmung Kapazität und Preis für 120 Stück.'),
    ]),
  factory('wbq-uf', 'WBQ · Unternehmensführung', 8,
    [{ id: 'W-D1', title: 'Protokoll der Übergaben', detail: '3 von 10 Übergaben ohne Rückbestätigung, Zuständigkeit wechselt.' },
      { id: 'W-D2', title: 'Kapazitätsliste', detail: 'Fünf Besetzungen für die Frühschicht.' }], [
      numeric('UF-1', 'Wie viel Prozent der Übergaben fehlen Rückbestätigungen?', '3 / 10 = 30 %.', 30,
        'Nutze die Quote als Ausgangswert und prüfe die Wirkung einer neuen Übergaberegel.'),
      text('UF-2', 'Schlage eine Verantwortungsregel und deren Kontrolle vor.',
        'Pro Schicht bestätigt eine benannte Person den offenen Stand. Die Leitung prüft in zwei Wochen die Vollständigkeitsquote.',
        ['1 Punkt für eine konkrete Rolle.', '1 Punkt für Frist und überprüfbares Kriterium.'],
        'Verbindliche Rückbestätigung reduziert ungeklärte Material- und Terminmeldungen.'),
    ]),
  factory('hq-written', 'HQ · Schriftliche Werkstattsituation', 20,
    [{ id: 'HQ-A', title: 'Material und Arbeitskapazität', detail: 'Der Auftrag braucht 30 Teile; 20 sind frei. 180 Minuten sind verfügbar, Bedarf 240 Minuten.' },
      { id: 'HQ-B', title: 'Lieferangebot und Kalkulation', detail: 'Schnelle Lieferung kostet 240 €. Der Auftrag trägt vor Zusatzkosten 500 € bei.' },
      { id: 'HQ-C', title: 'Personalübergabe', detail: 'Versand und Fertigung müssen eine wechselnde Zuständigkeit bis morgen klären.' }], [
      numeric('HQ-1-N', 'Aufgabe 1 · Wie hoch ist der Beitrag nach schnellem Einkauf in Euro?', '500 − 240 = 260 €.', 260,
        'Vergleiche verbleibenden Beitrag und Terminrisiko, bevor der Zusatzkauf ausgelöst wird.'),
      text('HQ-1-T', 'Aufgabe 1 · Begründe einen Weg für die fehlenden Teile und Arbeitszeit.',
        'Zehn Teile nachbestellen. Die 60 fehlenden Minuten zusätzlich bereitstellen oder verbindlich einen anderen Termin abstimmen.',
        ['1 Punkt für die fehlenden zehn Teile.', '1 Punkt für einen realistischen Umgang mit 60 fehlenden Minuten.'],
        'Ein Einkauf allein verbessert den Lagerstand, löst aber die Kapazitätslücke noch nicht.'),
      proof('HQ-2-B', 'Aufgabe 2 · Welcher Beleg begründet eine neue Übergaberegel?', 'HQ-C', ['HQ-A', 'HQ-B', 'HQ-C'],
        'HQ-C weist die ungeklärte Zuständigkeit aus.', 'Setze eine gemeinsame Rückbestätigung vor dem Versand ein.'),
      text('HQ-2-T', 'Aufgabe 2 · Plane eine Abstimmung zwischen Fertigung und Versand.',
        'Beide Rollen bestätigen bis morgen Menge und Termin sowie die verantwortliche Person. Eine Kontrolle beim Versand prüft die Absprache.',
        ['1 Punkt für Zeitpunkt und verantwortliche Person.', '1 Punkt für Rückbestätigung oder Kontrolle.'],
        'Eine verbindliche Abstimmung reduziert unsichere Übergaben.'),
    ]),
  factory('oral-preparation', 'HQ · Vorbereitung', 5,
    [{ id: 'HQ-C', title: 'Personalübergabe', detail: 'Versand und Fertigung müssen eine wechselnde Zuständigkeit bis morgen klären.' }], []),
  factory('oral', 'HQ · Präsentation und Fachgespräch', 10,
    [{ id: 'HQ-A', title: 'Kapazität', detail: '60 Minuten und zehn Teile fehlen.' },
      { id: 'HQ-C', title: 'Personalübergabe', detail: 'Versand und Fertigung müssen eine wechselnde Zuständigkeit bis morgen klären.' }], [
      text('M-P', 'Präsentation · Gib als Sprechplan eine kurze Entscheidungsvorlage zur Übergabe ab.',
        'Ausgangslage, Zuständigkeitsregel und prüfbare Bitte um Entscheidung nennen.',
        ['1 Punkt für die konkrete Ausgangslage.', '1 Punkt für die Zuständigkeitsregel.', '1 Punkt für die Entscheidungsbitte mit Kontrolle.'],
        'Eine klare Entscheidungsvorlage macht Zuständigkeit und Wirksamkeitskontrolle sichtbar.'),
      text('M-G', 'Fachgespräch · Was änderst du, wenn die Fertigung dem Vorschlag wegen fehlender Kapazität widerspricht?',
        'Erkläre die 60 Minuten Lücke, kläre die Sicht beider Rollen und vereinbare eine messbare bedingte Alternativregel.',
        ['1 Punkt für die Kapazitätslücke.', '1 Punkt für beide Sichtweisen.', '1 Punkt für eine überprüfbare Alternativregel.'],
        'Die abgestimmte Alternativregel schafft eine belastbare Lieferzusage und schützt die Arbeitsplanung.'),
    ]),
];

const evidenceRow = (id, title, detail) => ({ id, title, detail });
const extraFollowUp = text('M-G2', 'Fachgespräch · Der Pilot läuft, doch am zweiten Tag fehlt beim Versand erneut eine Rückbestätigung. Wie prüfst du deine Zuständigkeitsregel?',
  'Den konkreten Versandbeleg und die Rolle prüfen. Mit beiden Beteiligten eine Eskalationsfrist vereinbaren. Im nächsten Pilotfenster die Zahl fehlender Rückbestätigungen gegen das Soll vergleichen.',
  ['1 Punkt für den konkreten Beleg oder Übergabefehler.', '1 Punkt für die gemeinsam geklärte Eskalation.', '1 Punkt für einen zeitgebundenen Soll-Ist-Vergleich.'],
  'Die Nachsteuerung greift den tatsächlichen Übergabefehler auf und testet die Wirksamkeit der Regel.');
const expandedA = sectionRows.map(section => section.id === 'oral' ?
  { ...section, tasks: [...section.tasks, extraFollowUp] } : section);

const marginA = evidenceRow('B-HQ-A', 'Sanierungsauftrag und Lager', 'Für sechs Baugruppen fehlen sechs Anschlussstücke. Geprüfte Ersatzteile sind heute für 180 € zu beschaffen. Vor dem Zusatzkauf beträgt der Deckungsbeitrag 640 €.');
const marginB = evidenceRow('B-HQ-B', 'Alternative Tour und Schichtplan', 'Eine bestätigte Sammelfahrt spart zusätzlich 90 € variable Versandkosten. Die Schicht ist bis 14 Uhr ausgelastet. 60 Minuten Prüfzeit können vorab reserviert werden.');
const teamHandoff = evidenceRow('B-HQ-C', 'Übergabeprotokoll', 'Montage und Wareneingang nutzen eigene Freigabelisten. Zwei von acht Übergaben ließen die Rechnungsklärung offen. Die Versandfreigabe liegt bei der Schichtleitung.');

const expandedB = [
  factory('wbq-vwl', 'WBQ · Absatz unter Preisdruck', 5,
    [evidenceRow('B-W-A1', 'Monatsprognose', 'Der Absatz fällt von 150 auf 120 Einheiten. Die Prognose ist mengenbezogen.'),
      evidenceRow('B-W-A2', 'Kundenliste', '22 aktive Kunden im gesamten Absatzgebiet.')], [
      numeric('B-VWL-1', 'Um wie viele Prozent sinkt der erwartete Absatz?', '30 / 150 = 20 % Absatzrückgang.', 20,
        'Passe die kurzfristigen Abrufe an den niedrigeren Absatz an. Das senkt Überbestände.'),
      proof('B-VWL-2', 'Welcher Beleg trägt diese Absatzprognose?', 'B-W-A1', ['B-W-A1', 'B-W-A2'],
        'Die Monatsprognose enthält beide Vergleichsmengen.', 'Verwende vergleichbare Mengen statt einer Kundenzahl als Absatzmaß.'),
    ]),
  factory('wbq-rw', 'WBQ · Beitrag aus einem Ersatzteilauftrag', 8,
    [evidenceRow('B-W-B1', 'Produktrechnung', 'Je Ersatzteil: 92 € Nettoerlös, 64 € variable Kosten.'),
      evidenceRow('B-W-B2', 'Zahlungskalender', 'Abholung Freitag; vereinbarte Zahlung in zehn Tagen.')], [
      numeric('B-RW-1', 'Berechne den Stückdeckungsbeitrag in Euro.', '92 − 64 = 28 €.', 28,
        'Der Stückdeckungsbeitrag hilft beim Auftragsvergleich und ersetzt den Zahlungskalender nicht.'),
      proof('B-RW-2', 'Welcher Beleg enthält die benötigten Beträge?', 'B-W-B1', ['B-W-B1', 'B-W-B2'],
        'Nur die Produktrechnung weist Nettoerlös und variable Kosten aus.', 'Nutze die Kostenrechnung als Beleg für die Kalkulation.'),
    ]),
  factory('wbq-recht', 'WBQ · Geänderter Liefertermin', 5,
    [evidenceRow('B-W-C1', 'Bindendes Angebot', '50 Dichtungen bis Freitag an die Abholrampe, gültig bis Mittwoch.'),
      evidenceRow('B-W-C2', 'Antwort vom Dienstag', 'Einverstanden, sofern die Lieferung schon am Donnerstag erfolgt.')], [
      proof('B-RE-1', 'Welcher Beleg schlägt eine veränderte Vertragsbedingung vor?', 'B-W-C2', ['B-W-C1', 'B-W-C2'],
        'Die am Donnerstag statt Freitag verlangte Leistung steht in der Kundenantwort.',
        'Markiere den früheren Termin als offenen Kundenantrag.'),
      text('B-RE-2', 'Wie wirkt die Antwort rechtlich und welche interne Prüfung geht einer Zusage voraus?',
        'Die geänderte Annahme ist Ablehnung und neuer Antrag. Vor der Annahme Material und Arbeitskapazität für Donnerstag prüfen.',
        ['1 Punkt für Ablehnung und neuen Antrag.', '1 Punkt für eine konkrete Deckungs- oder Terminprüfung vor Zusage.'],
        'Erst die bestätigte neue Fassung darf den Produktionsplan und die Lieferzusage ändern.'),
    ]),
  factory('wbq-uf', 'WBQ · Kontrolle einer Übergaberegel', 8,
    [evidenceRow('B-W-D1', 'Stichprobe März', 'Bei vier von 16 Übergaben fehlte der Prüfstatus.'),
      evidenceRow('B-W-D2', 'Besetzungsliste', 'Die Verantwortlichen greifen in zwei Schichten auf dieselbe Liste zu.')], [
      numeric('B-UF-1', 'Wie hoch ist der Anteil der Übergaben ohne Prüfstatus in Prozent?', '4 / 16 = 25 %.', 25,
        'Die Ausgangsquote macht eine Verbesserung der Übergaberegel messbar.'),
      text('B-UF-2', 'Lege eine Verantwortungsregel und eine Kontrolle des Prüfstatus fest.',
        'Je Schicht bestätigt eine benannte Person den Prüfstatus vor Übergabe. Nach zwei Wochen prüft die Leitung 16 vergleichbare Übergaben. Ziel: vollständiger Prüfstatus.',
        ['1 Punkt für eine konkrete zuständige Rolle.', '1 Punkt für Frist und ein prüfbares Kriterium.'],
        'Zusammen mit der Stichprobe zeigt die Regel, ob Fehlfreigaben tatsächlich seltener werden.'),
    ]),
  factory('hq-written', 'HQ · Sanierungsauftrag und Versand', 20, [marginA, marginB, teamHandoff], [
    numeric('B-HQ-1-N', 'Aufgabe 1 · Wie groß ist der Beitrag nach dem Zusatzkauf in Euro?', '640 − 180 = 460 €.', 460,
      'Prüfe den zusätzlichen Beschaffungspreis, bevor du den Versandtermin zusagst.'),
    text('B-HQ-1-T', 'Aufgabe 1 · Begründe einen machbaren Beschaffungs- und Prüfplan.',
      'Die sechs geprüften Anschlussstücke heute kaufen und 60 Minuten Prüfzeit reservieren. Wenn eines nicht möglich ist, Ersatzweg und Termin bestätigen lassen.',
      ['1 Punkt für einen belegten Weg für sechs Anschlussstücke.', '1 Punkt für eine belastbare Lösung der Prüfkapazität.'],
      'Zusatzkauf und freie Prüfzeit sind gemeinsam notwendig, damit der Auftrag bereitsteht.'),
    { ...numeric('B-HQ-2-N', 'Aufgabe 2 · Rechne den Effekt der bestätigten Sammelfahrt ein. Wie groß ist der neue Beitrag in Euro?',
      '460 € + 90 € Frachtkosteneinsparung = 550 €.', 550,
      'Nutze die neue Beitragsrechnung zusammen mit dem bestätigten Zeitfenster.'),
      followThrough: { from: 'B-HQ-1-N', add: 90, points: 2 } },
    text('B-HQ-2-T', 'Aufgabe 2 · Lege fest, wer welche Information vor Versand prüft und bestätigt.',
      'Wareneingang meldet Menge und Prüfstatus, Montage meldet Fertigstellung. Die Schichtleitung gleicht beides mit der Sammelfahrt ab und erteilt die dokumentierte Freigabe.',
      ['1 Punkt für klare Rollen und Zeitpunkt.', '1 Punkt für Abgleich und belegte Freigabe.'],
      'Eine eindeutige Freigabe verhindert, dass unvollständige Aufträge ins Fahrzeug kommen.'),
  ]),
  factory('oral-preparation', 'HQ · Vorbereitung zur Versandfreigabe', 5, [teamHandoff, marginB], []),
  factory('oral', 'HQ · Präsentation und Fachgespräch zur Versandfreigabe', 10, [teamHandoff, marginB], [
    text('B-M-P', 'Präsentation · Bereite die Entscheidung über einen gemeinsamen Übergabeprozess vor.',
      'Die zwei ungeklärten Übergaben benennen, eine zentrale Freigaberolle vorschlagen und das Ergebnis mit einer Stichprobe terminieren.',
      ['1 Punkt für einen belegten Ausgangszustand.', '1 Punkt für die klare Entscheidungsrolle.', '1 Punkt für eine Erfolgsmessung.'],
      'Die Leitung kann den Pilot mit klarer Erwartung freigeben.'),
    text('B-M-G1', 'Fachgespräch · Der Wareneingang erreicht das gemeinsame Formular vor 14 Uhr nicht. Wie änderst du deinen Vorschlag?',
      'Befund und Ursache aus Sicht beider Rollen klären. Einen bestätigten Ersatzkanal mit Frist festlegen und den Beleg in der Freigabeliste nachhalten.',
      ['1 Punkt für die konkret belegte Einschränkung.', '1 Punkt für den Ersatzkanal und seine Verantwortlichkeit.', '1 Punkt für Frist und Nachweis.'],
      'Der alternative Meldeweg hält die Freigabe auch bei einer Störung überprüfbar.'),
    text('B-M-G2', 'Fachgespräch · Die nächsten acht Übergaben sind vollständig, doch zwei Sammelfahrten wurden verpasst. Was änderst du?',
      'Beide Kennzahlen getrennt prüfen. Fehlende Fahrten mit der Freigabezeit abgleichen und bei bestätigter Ursache einen Puffer pilotieren. Erfolg an Vollständigkeit und erreichten Fahrten messen.',
      ['1 Punkt für getrennte Qualitäts- und Terminkennzahlen.', '1 Punkt für die belegte Ursachenprüfung.', '1 Punkt für einen konkreten Folgetest mit Zielgrößen.'],
      'Die Nachsteuerung schützt Lieferfähigkeit, ohne die verbesserte Dokumentation preiszugeben.'),
  ]),
];

const partialSamples = {
  'RE-2': 'Der Kunde schlägt eine neue Menge vor. Das ist ein neuer Antrag.',
  'UF-2': 'Die Schichtleitung übernimmt die Rückbestätigung.',
  'HQ-1-T': 'Zehn Teile nachbestellen.',
  'HQ-2-T': 'Der Versand prüft bis morgen, wer zuständig ist.',
  'M-P': 'Die Zuständigkeit für die Übergabe muss geklärt werden.',
  'M-G': 'Es fehlen 60 Minuten.',
  'M-G2': 'Ich prüfe das fehlende Versandprotokoll und frage nach der Zuständigkeit.',
  'B-RE-2': 'Mit der geänderten Annahme kommt ein neuer Antrag zustande.',
  'B-UF-2': 'Die Schichtleitung prüft vor der Übergabe den Bearbeitungsstatus.',
  'B-HQ-1-T': 'Die sechs fehlenden Teile werden heute bestellt.',
  'B-HQ-2-T': 'Wareneingang meldet die eingetroffene Menge, die Schichtleitung gibt frei.',
  'B-M-P': 'Zwei dokumentierte Übergaben waren offen.',
  'B-M-G1': 'Vor 14 Uhr braucht der Wareneingang einen zweiten Meldeweg.',
  'B-M-G2': 'Ich erhebe die Quote vollständiger Übergaben und die Zahl verpasster Fahrten.',
};
const calibrationFor = task => [
  { label: 'Tragfähig', points: task.points, sample: task.solution },
  { label: 'Teilrichtig', points: 1, sample: partialSamples[task.id] },
  { label: 'Mangelhaft', points: 0, sample: 'Ich lasse den Ablauf unverändert und dokumentiere die Entscheidung nicht.' },
];

const sum = numbers => numbers.reduce((a, b) => a + b, 0);

function formatRubric(section, answers, reason, expanded) {
  const criteria = section.tasks.map(task => {
    const value = answers[task.id];
    const dependency = task.followThrough;
    const source = dependency && answers[dependency.from];
    const carried = Number.isFinite(source) && value === source + dependency.add && value !== task.expected;
    const points = task.kind === 'text' ? (value ? null : 0) : value === task.expected ? task.points :
      carried ? dependency.points : 0;
    return {
      id: task.id, prompt: task.prompt, kind: task.kind, answer: value ?? null, maxPoints: task.points,
      points, solution: task.solution, rubric: [...task.rubric], transfer: task.transfer,
      proofIds: section.evidence.map(row => row.id),
      ...(expanded && task.kind === 'text' ? { calibration: calibrationFor(task) } : {}),
      ...(carried ? { feedback: 'Folgefehler: Der eigene Zwischenwert wurde rechnerisch korrekt fortgeführt. Prüfe den Ausgangswert getrennt.' } : {}),
    };
  });
  const total = sum(criteria.map(row => row.maxPoints));
  return { id: section.id, title: section.title, reason, criteria, evidence: section.evidence, maxPoints: total,
    autoPoints: sum(criteria.map(row => row.points ?? 0)),
    pendingPoints: sum(criteria.filter(row => row.points === null).map(row => row.maxPoints)) };
}

function assessableRange(row) {
  return { min: Math.ceil(row.autoPoints * 100 / row.maxPoints),
    max: Math.floor((row.autoPoints + row.pendingPoints) * 100 / row.maxPoints) };
}

function attemptSnapshot(variant, order, debrief, writtenAssessment, oralAssessment, reason) {
  return { variant, order, reason, results: debrief.map(row => ({
    id: row.id, title: row.title,
    percent: writtenAssessment[row.id] ?? (row.id === 'oral' ? oralAssessment : null) ??
      (row.pendingPoints ? null : row.autoPoints * 100 / row.maxPoints),
    pending: row.pendingPoints > 0 && !Object.hasOwn(writtenAssessment, row.id) && !(row.id === 'oral' && oralAssessment !== null),
  })) };
}

function compareAttempts(previous, current) {
  const rows = current.results.flatMap(row => {
    const older = previous.results.find(entry => entry.id === row.id);
    if (!older) return [];
    return [{ id: row.id, title: row.title, previousPercent: older.percent, currentPercent: row.percent,
      deltaPercent: older.percent === null || row.percent === null ? null : row.percent - older.percent }];
  });
  return { previous, current, rows, provisional: previous.reason !== 'abgeschlossen' || current.reason !== 'abgeschlossen' ||
    previous.results.some(row => row.pending) || current.results.some(row => row.pending) };
}

export function projectExam(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Prüfungsvorgänge müssen als Liste vorliegen.');
  let sections = sectionRows;
  let variant = 'a';
  let order = 'standard';
  let expanded = false;
  let index = 0;
  let active = false;
  let remainingMinutes = 0;
  let oralReleased = false;
  let answers = {};
  let debrief = [];
  let writtenAssessment = {};
  let oralAssessment = null;
  const attempts = [];
  function close(reason) {
    const section = sections[index];
    if (section.tasks.length) debrief.push(formatRubric(section, answers, reason, expanded));
    index++;
    active = false;
    remainingMinutes = 0;
    answers = {};
  }
  function writtenBlocked() {
    return index === 5 && !active && !oralReleased && debrief.some(row =>
      row.pendingPoints ? Object.hasOwn(writtenAssessment, row.id) && writtenAssessment[row.id] < 50 :
        row.autoPoints * 2 < row.maxPoints);
  }
  for (const event of events) {
    const section = sections[index];
    const configurable = index === 0 && !active;
    if (event?.type === 'select-variant' && configurable && ['a', 'b'].includes(event.variant)) {
      variant = event.variant;
      sections = variant === 'b' ? expandedB : expandedA;
      expanded = true;
    } else if (event?.type === 'select-order' && configurable && ['standard', 'alternative'].includes(event.order)) {
      order = event.order;
    } else if (event?.type === 'restart-attempt' && (!section || writtenBlocked())) {
      attempts.push(attemptSnapshot(expanded ? variant : 'grunduebung', order, debrief, writtenAssessment, oralAssessment,
        section ? 'schriftlich nicht erfolgreich' : 'abgeschlossen'));
      sections = variant === 'b' ? expandedB : expandedA;
      expanded = true;
      index = 0;
      active = false;
      remainingMinutes = 0;
      oralReleased = false;
      answers = {};
      debrief = [];
      writtenAssessment = {};
      oralAssessment = null;
    } else if (event?.type === 'oral-assessment' && expanded && !section && oralAssessment === null &&
        Number.isInteger(event.value) && event.id === 'oral') {
      const row = debrief.at(-1);
      const { min, max } = assessableRange(row);
      if (!row.pendingPoints || event.value < min || event.value > max) {
        throw new Error('Die Bewertung widerspricht den feststehenden Teilpunkten.');
      }
      oralAssessment = event.value;
    } else if (!section) {
      throw new Error('Die Übung ist bereits abgeschlossen.');
    } else if (event?.type === 'written-assessment' && !active && index === 5 &&
        !Object.hasOwn(writtenAssessment, event.id) && Number.isInteger(event.value) && event.value >= 0 && event.value <= 100) {
      const row = debrief.find(record => record.id === event.id);
      if (!row || row.pendingPoints === 0 || event.value < row.autoPoints * 100 / row.maxPoints ||
          event.value > (row.autoPoints + row.pendingPoints) * 100 / row.maxPoints) {
        throw new Error('Die Bewertung widerspricht den feststehenden Teilpunkten.');
      }
      writtenAssessment[event.id] = event.value;
    } else if (event?.type === 'release-oral' && !active && index === 5 && !oralReleased) {
      const assessed = debrief.every(row => row.pendingPoints ?
        Object.hasOwn(writtenAssessment, row.id) && writtenAssessment[row.id] >= 50 : row.autoPoints * 2 >= row.maxPoints);
      if (!assessed) throw new Error('Für die mündliche Übung fehlen erfolgreiche Bewertungen aller schriftlichen Abschnitte.');
      oralReleased = true;
    } else if (event?.type === 'start' && !active && (index < 5 || oralReleased) &&
        (event.id === undefined || event.id === section.id)) {
      active = true;
      remainingMinutes = section.minutes;
    } else if (event?.type === 'submit' && active) {
      close('abgegeben');
    } else if (event?.type === 'tick' && active && Number.isInteger(event.minutes) && event.minutes > 0 && event.minutes <= remainingMinutes) {
      remainingMinutes -= event.minutes;
      if (!remainingMinutes) close('Zeit abgelaufen');
    } else if (event?.type === 'answer' && active) {
      const task = section.tasks.find(row => row.id === event.id);
      const value = event.value;
      const valid = task && (task.kind === 'numeric' ? typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e9 :
        task.kind === 'proof' ? task.choices.includes(value) : typeof value === 'string' && value.trim().length > 0 && value.length <= 4000);
      if (!valid) throw new Error('Antwort passt nicht zur offenen Aufgabe.');
      answers[event.id] = typeof value === 'string' ? value.trim() : value;
    } else throw new Error('Dieser Prüfungsvorgang ist im aktuellen Abschnitt nicht verfügbar.');
  }

  const section = sections[index];
  const waitingAssessment = index === 5 && !oralReleased && !active;
  const actions = !section ? [] : waitingAssessment ?
    [{ id: 'release-oral', label: 'Mündliche Übung freigeben', event: { type: 'release-oral' } }] :
    active ? [{ id: 'tick', label: 'Eine Übungsminute verstreichen lassen', event: { type: 'tick', minutes: 1 } },
      { id: 'submit', label: index === 5 ? 'Vorbereitung abschließen' : 'Verbindlich abgeben', event: { type: 'submit' } }] :
    [{ id: 'start-' + section.id, label: section.title + ' beginnen', event: { type: 'start', id: section.id } }];
  if (index === 0 && !active) {
    for (const id of ['a', 'b']) actions.push({ id: 'variant-' + id, label: 'Prüfungsvariante ' + id.toUpperCase() + ' wählen',
      event: { type: 'select-variant', variant: id } });
    actions.push({ id: 'select-order', label: order === 'standard' ? 'Alternative Aufgabenreihenfolge wählen' : 'Standardreihenfolge wählen',
      event: { type: 'select-order', order: order === 'standard' ? 'alternative' : 'standard' } });
  }
  if (!section || writtenBlocked()) actions.push({ id: 'restart-attempt', label: 'Versuch sichern und erneut starten',
    event: { type: 'restart-attempt' } });
  const pendingAssessment = waitingAssessment ? debrief.filter(row => row.pendingPoints && !Object.hasOwn(writtenAssessment, row.id))
    .map(row => ({ id: row.id, title: row.title, ...assessableRange(row) })) : [];
  if (!section && expanded && oralAssessment === null && debrief.at(-1)?.pendingPoints) {
    const row = debrief.at(-1);
    pendingAssessment.push({ id: row.id, title: row.title, ...assessableRange(row), eventType: 'oral-assessment' });
  }
  const taskOrder = active && order === 'alternative' && section.id !== 'oral' ? [...section.tasks].reverse() : section?.tasks;
  const completed = !section;
  const currentAttempt = attemptSnapshot(expanded ? variant : 'grunduebung', order, debrief, writtenAssessment, oralAssessment,
    completed ? 'abgeschlossen' : writtenBlocked() ? 'schriftlich nicht erfolgreich' : 'laufend');
  return {
    title: section?.title ?? 'Prüfungsübung abgeschlossen',
    summary: [
      'Verkürzte Übungszeiten und Bewertung zur Vorbereitung.',
      ...(expanded || order !== 'standard' ? ['Variante ' + variant.toUpperCase() +
        ' · ' + (order === 'standard' ? 'Standardreihenfolge' : 'alternative Aufgabenreihenfolge')] : []),
      waitingAssessment ? 'Für die mündliche Freigabe müssen alle schriftlichen Abschnitte erfolgreich bewertet sein.' :
        active ? 'Antworten bleiben bis zur verbindlichen Abgabe änderbar.' : section ? 'Beginne den nächsten Abschnitt.' : 'Der Debrief zeigt Lösungswege und Transfer.',
    ],
    stage: section?.id ?? 'complete', active, remainingMinutes, actions, oralReleased,
    tasks: active ? taskOrder.map(task => ({
      id: task.id, prompt: task.prompt, kind: task.kind, points: task.points,
      ...(task.choices ? { choices: [...task.choices] } : {}), value: answers[task.id] ?? null,
    })) : [],
    evidence: active ? section.evidence.map(row => ({ ...row })) : [],
    debrief, writtenAssessment, pendingAssessment,
    complete: completed, variant, order, attempts, oralAssessment,
    attemptComparison: attempts.length && debrief.length ? compareAttempts(attempts.at(-1), currentAttempt) : null,
  };
}
