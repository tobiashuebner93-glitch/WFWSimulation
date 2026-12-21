const decision = (id, label, detail, effects) => ({ id, label, detail, effects });

export const extraCases = {
  maintenance: {
    title: 'Ausfall einer Prüfstation',
    context: 'Eine Prüfstation steht vor der Endkontrolle still. Der Betrieb kann Ersatzkapazität organisieren oder zeitweise auf qualifizierte externe Prüfung ausweichen.',
    evidence: [
      ['M-01', 'Störmeldung', 'Eine Reparatur kostet 950 €. Externe Prüfung kostet 1.480 €. Beide Wege sind technisch freigegeben.'],
      ['M-02', 'Personalplan', 'Ein begleiteter Rüst- und Prüfblock kostet 480 €, verbessert die Qualifikation und bindet Fertigungszeit. Ein zusätzlicher Schichtblock kostet 760 €.'],
      ['M-03', 'Reserven', 'Bank 3.400 €. Nach Maßnahmen sollen mindestens 1.500 € verbleiben. Lieferfähigkeit mindestens 58 und Qualifikation mindestens 53 Punkte.'],
    ],
    subjects: ['betriebliches-management', 'logistik', 'fuehrung-zusammenarbeit'],
    initial: { bank: 340000, margin: 220000, delivery: 45, skills: 41, reputation: 57 },
    steps: [
      [
        decision('restore', 'Prüfstation instand setzen', 'Die Reparatur kostet 950 € und verbessert die Terminlage nach dem Neustart.', { bank: -95000, margin: -95000, delivery: 23 }),
        decision('outsource-check', 'Prüfung kurzfristig extern vergeben', 'Die freigegebene Prüfleistung kostet 1.480 €. Mehr Teile können kurzfristig freigegeben werden.', { bank: -148000, margin: -148000, delivery: 31 }),
      ],
      [
        decision('mentor-inspection', 'Einen begleiteten Prüfblock einplanen', '480 € Lernkosten und weniger freie Minuten heute bringen morgen mehr eigenständig einsetzbare Fachkräfte.', { bank: -48000, margin: -48000, delivery: -8, skills: 17 }),
        decision('extra-inspection', 'Zusätzliche Schicht statt Lernblock disponieren', '760 € sichern kurzfristige Kapazität. Die Abhängigkeit von der vorhandenen Qualifikation bleibt bestehen.', { bank: -76000, margin: -76000, delivery: 10, skills: 2 }),
      ],
    ],
  },
  export: {
    title: 'Erster Exportauftrag mit Wechselkursrisiko',
    context: 'Ein Kunde fragt eine Kleinserie in Fremdwährung an. Die Werkstatt muss Zahlungsbedingungen und Vertriebskosten so verhandeln, dass der Auftrag finanzierbar bleibt.',
    evidence: [
      ['E-01', 'Angebotsvergleich', 'Preisabsicherung kostet 220 €. Ohne Absicherung entfällt diese Prämie. Der derzeit angesetzte Eurogegenwert bringt gegenüber der Basiskalkulation 80 € zusätzlichen erwarteten Beitrag, der Wechselkurs bleibt offen.'],
      ['E-02', 'Vertriebsbedingungen', 'Ein Partner erhält 480 €. Seine Anzahlung von 1.020 € verbessert die Liquidität. Eigener Vertrieb bindet zunächst 950 €: 210 € Vertriebskosten und 740 € rückzahlbarer Vorschuss, der erst nach dem Fallzeitraum zurückfließt.'],
      ['E-03', 'Zielkorridor', 'Auftragsreserve 2.000 €, Lieferfähigkeit 65 Punkte. Ein negativer Deckungsbeitrag ist zu vermeiden.'],
    ],
    subjects: ['vwl-bwl', 'marketing-vertrieb', 'investition-finanzierung-controlling'],
    initial: { bank: 285000, margin: 102000, delivery: 70, skills: 48, reputation: 52 },
    steps: [
      [
        decision('hedge', 'Preis und Zahlung im Eurogegenwert absichern', '220 € Absicherung vermindern die erwartete Marge. Der Eurogegenwert wird im Fall fixiert.', { bank: -22000, margin: -22000, reputation: 1 }),
        decision('open-currency', 'Offene Fremdwährungsposition halten', 'Die Prämie entfällt. Die aktuelle Kursannahme bringt 80 € mehr erwarteten Beitrag gegenüber der Basis. Der Gegenwert bleibt kursabhängig.', { margin: 8000, reputation: -2 }),
      ],
      [
        decision('distribution-partner', 'Über Partner mit Anzahlung ausliefern', 'Die Partnerleistung kostet 480 €. Netto erhöhen 540 € die Bank und der Lieferkanal gewinnt Verlässlichkeit.', { bank: 54000, margin: -48000, delivery: 7 }),
        decision('direct-export', 'Direktvertrieb mit eigener Vorleistung wählen', '950 € sind vorzufinanzieren. Davon sind 740 € rückzahlbarer Vorschuss ohne Aufwand und 210 € Vertriebskosten. Die Terminreserve sinkt.', { bank: -95000, margin: -21000, delivery: -12 }),
      ],
    ],
  },
  retention: {
    title: 'Fachkraft halten und Reklamationen begrenzen',
    context: 'Die Werkstatt hat wiederkehrende Abweichungen. Eine erfahrene Fachkraft kann ihr Wissen weitergeben oder sofort die gesamte Nacharbeit übernehmen.',
    evidence: [
      ['R-01', 'Kurzbericht Qualität', 'Reklamationen können per Ersatzcharge oder mit einer verbindlich abgestimmten Nachbesserung erledigt werden.'],
      ['R-02', 'Wissensübergabe', '600 € für ein begleitetes Tandem, 980 € für einen sofortigen Alleineinsatz. Nur das Tandem baut Ersatzqualifikation auf.'],
      ['R-03', 'Erfolgsplan', 'Mindestens 1.450 € Reserve, 62 Punkte Lieferfähigkeit und 58 Punkte Qualifikation.'],
    ],
    subjects: ['rechnungswesen', 'recht-steuern', 'unternehmensfuehrung', 'fuehrung-zusammenarbeit'],
    initial: { bank: 315000, margin: 188000, delivery: 68, skills: 46, reputation: 56 },
    steps: [
      [
        decision('tandem', 'Begleitete Wissensübergabe und zweite Fachkraft einplanen', '600 € Lernaufwand und zunächst sechs Punkte weniger Lieferfähigkeit verbessern die Qualifikation nachhaltig.', { bank: -60000, margin: -60000, delivery: -6, skills: 18 }),
        decision('solo', 'Nacharbeit allein durch die erfahrene Fachkraft durchführen lassen', '980 € verbessern die kurzfristige Lieferfähigkeit. Die Ersatzqualifikation entwickelt sich nur wenig.', { bank: -98000, margin: -98000, delivery: 13, skills: 1 }),
      ],
      [
        decision('repair-agreement', 'Nachbesserung und Termin mit dem Kunden abstimmen', 'Die vereinbarte Nachbesserung kostet 420 €, hält den Zufriedenheitswert und stabilisiert die Auslieferung.', { bank: -42000, margin: -42000, delivery: 3, reputation: 2 }),
        decision('replace-batch', 'Sofort eine Ersatzcharge bereitstellen', '850 € Zusatzkosten sichern früheren Versand. Kurzfristig steigt der Ruf. Die Reserve sinkt.', { bank: -85000, margin: -85000, delivery: 12, reputation: 6 }),
      ],
    ],
  },
};
export const qualitySettings = {
  supply: { reserve: 120000, deliveryMinimum: 65, skillsMinimum: 40, shock: {
    label: 'Expressroute wegen Umschlagstörung neu planen', detail: 'Ein zusätzlicher Umschlag kostet 180 €, belastet den Beitrag ebenso und vermindert die Lieferfähigkeit um zwölf Punkte.', effects: { bank: -18000, margin: -18000, delivery: -12 },
  } },
  expansion: { reserve: 150000, deliveryMinimum: 64, skillsMinimum: 40, shock: {
    label: 'Kapazitätsannahme wegen Nachfrageknick revidieren', detail: 'Die Nachfrageprognose sinkt: 240 € erwarteter Deckungsbeitrag fallen aus, sechs Punkte Terminreserve werden frei.', effects: { margin: -24000, delivery: 6 },
  } },
  workshop: { reserve: 150000, deliveryMinimum: 60, skillsMinimum: 55, shock: {
    label: 'Einarbeitung bei ungeplanter Abwesenheit neu disponieren', detail: 'Eine Abwesenheit kostet 120 € Fremdunterstützung, acht Punkte Lieferfähigkeit und vier Punkte Qualifikation.', effects: { bank: -12000, margin: -12000, delivery: -8, skills: -4 },
  } },
  maintenance: { reserve: 150000, deliveryMinimum: 58, skillsMinimum: 53, shock: {
    label: 'Zusätzlichen Kalibriertermin nach Ausfall berücksichtigen', detail: 'Der Kalibriertermin kostet 160 €, neun Punkte Lieferfähigkeit sind bis zur Freigabe gebunden.', effects: { bank: -16000, margin: -16000, delivery: -9 },
  } },
  export: { reserve: 200000, deliveryMinimum: 65, skillsMinimum: 48, shock: {
    label: 'Währungs- und Frachtstress für das Angebot simulieren', detail: '160 € höhere Fracht und fünf Punkte weniger Lieferfähigkeit gelten für beide Wege. Eine offene Währungsposition verliert zusätzlich 420 € Deckungsbeitrag.', effects: { bank: -16000, margin: -16000, delivery: -5 }, conditional: { 'open-currency': { margin: -42000 } },
  } },
  retention: { reserve: 145000, deliveryMinimum: 62, skillsMinimum: 58, shock: {
    label: 'Verkürztes Reklamationsfenster nach Kundenmeldung simulieren', detail: 'Die neu vereinbarte kürzere Frist erfordert 210 € zusätzlichen Aufwand und senkt die Lieferreserve um acht Punkte.', effects: { bank: -21000, margin: -21000, delivery: -8 },
  } },
};

export const linkedEvents = {
  supply: { id: 'alternate-route', trigger: 'logistik', subject: 'logistik', title: 'Folgeprüfung zur Ersatzroute',
    prompt: 'Die erste Transportprüfung ist beantwortet. Am Folgetag schafft eine Ersatzroute den Termin nur mit verbindlicher Bestätigung. Was prüfst du?',
    options: { a: 'Ankunftsfenster und freigegebene Ersatzmenge schriftlich bestätigen lassen', b: 'Nur die ursprünglich geplante Route erneut senden' },
    correct: 'a', solution: 'Die bestätigte Ersatzroute stützt die zugesagte Menge und den Termin.',
    good: { delivery: 9 }, bad: { margin: -12000 },
    goodDetail: 'Ersatzroute bestätigt: +9 Punkte Lieferfähigkeit.', badDetail: 'Erneute Umplanung kostet 120 € Deckungsbeitrag.',
  },
  workshop: { id: 'transfer-check', trigger: 'betriebliches-management', subject: 'fuehrung-zusammenarbeit', title: 'Arbeitsprobe nach dem Lernfenster',
    prompt: 'Nach der Lernfenster-Entscheidung soll am nächsten Tag der tatsächliche Transfer beobachtet werden. Was gibst du frei?',
    options: { a: 'Eine bekannte Aufgabe gemeinsam vorbereiten und anschließend eine neue Arbeitsprobe prüfen', b: 'Die Teilnahme am Lernfenster allein als Nachweis eintragen' },
    correct: 'a', solution: 'Eine beobachtete neue Arbeitsprobe zeigt den betrieblichen Transfer.',
    good: { skills: 8 }, bad: { reputation: -3 },
    goodDetail: 'Arbeitsprobe belegt: +8 Punkte Qualifikation.', badDetail: 'Fehlfreigabe schwächt den Ruf um 3 Punkte.',
  },
};

export const countermeasures = {
  supply: {
    path: ['standard', 'advance'],
    action: decision('staged-release', 'Passende Pakete termingerecht aus Partnerbestand decken',
      'Ein qualifizierter Betrieb stellt genau die terminabhängige Teilmenge für 240 € bereit; die Standardlieferung deckt den Rest. Der Kunde bestätigt beide Lose und die Zuordnung zum Termin.',
      { bank: -24000, margin: -24000, delivery: 22, reputation: 1 }),
  },
  workshop: {
    path: ['overtime', 'targeted'],
    action: decision('peer-shift', 'Nach dem Zusatzblock gezieltes Tandem zur Qualitätsfreigabe organisieren',
      'Der Zusatzblock hat kurzfristigen Terminpuffer geschaffen. 480 € geplante Tandemzeit und vier Punkte Terminbelastung sichern die nachgewiesene Kompetenz zweier Mitarbeitender für den Auftrag.',
      { bank: -48000, margin: -48000, delivery: -4, skills: 24 }),
  },
  maintenance: {
    path: ['restore', 'extra-inspection'],
    action: decision('post-restart-coach', 'Nach Neustart Trainerin für kurze Spezialprüfung einsetzen',
      'Der Zusatzblock deckt den Termin. Für 160 € führt die Trainerin den bereits vorbereiteten Messschritt ein und prüft das Ergebnis. Vier Punkte kurzfristiger Lieferfähigkeit werden für den Kompetenznachweis reserviert.',
      { bank: -16000, margin: -16000, delivery: -4, skills: 12 }),
  },
};
