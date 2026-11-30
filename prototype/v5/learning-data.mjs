// Generated from docs/learning/v5-first-learning-cases.md.
export const learningCases = [
  {
    "id": "R01-G",
    "title": "Eine kleinere Menge annehmen?",
    "evidence": "ANG-R01-01 und ANT-R01-01. Eine Metallwerkstatt bietet einer Käuferin 40 verfügbare Standardwinkel für je 8,00 € netto an. Das an sie gerichtete Angebot ist verbindlich und bis einschließlich 22.01.2027 befristet. Am 20.01.2027 geht bei der Werkstatt die Nachricht ein: „Einverstanden, aber ich bestelle verbindlich nur 24 Stück zu je 8,00 € netto.“ Die Werkstatt hat darauf noch nicht geantwortet.",
    "question": "Was sollte die Werkstatt im Auftragsfenster auswählen?",
    "options": [
      {
        "key": "A",
        "text": "Den Auftrag über 40 Stück als angenommen führen. Die Antwort kam rechtzeitig.",
        "feedback": "Das Datum passt zur Angebotsfrist. Die Käuferin hat aber ausdrücklich nur 24 Stück bestellt. Damit hat sie das Angebot über 40 Stück nicht unverändert angenommen."
      },
      {
        "key": "B",
        "text": "Die Nachricht als Gegenangebot über 24 Stück erfassen und entscheiden, ob die Werkstatt es annimmt.",
        "feedback": "Richtig. Die Käuferin hat die angebotene Menge geändert. Die Werkstatt kann das neue Angebot prüfen, bevor sie einen Vertrag über 24 Stück erfasst."
      },
      {
        "key": "C",
        "text": "Den Auftrag über 24 Stück sofort als geschlossen führen. Der Stückpreis ist gleich geblieben.",
        "feedback": "Auch bei unverändertem Stückpreis ändert sich die vereinbarte Leistung durch die geringere Menge. Die Werkstatt hat das Gegenangebot noch nicht angenommen."
      },
      {
        "key": "D",
        "text": "Das Gegenangebot erst nach Ablauf des ursprünglichen Angebots prüfen.",
        "feedback": "Für diesen Fall ist kein Abwarten erforderlich. Die geänderte Antwort lehnt das ursprüngliche Angebot ab und enthält ein neues Angebot."
      }
    ],
    "correct": "B",
    "sources": [
      "https://www.gesetze-im-internet.de/bgb/__150.html"
    ]
  },
  {
    "id": "S01-G",
    "title": "Welche Steuer gehört zu welchem Beleg?",
    "evidence": "ER-S01-01 (Materialeingang mit ordnungsgemäßer Lieferantenrechnung, 300,00 € netto, 57,00 € gesondert ausgewiesene Steuer) und AR-S01-01 (ausgeführte Lieferung an die Kundin, 800,00 € netto, 152,00 € gesondert ausgewiesene Steuer). Für die Übung gelten inländische steuerpflichtige Geschäftsvorfälle und Regelbesteuerung. Der Materialeinkauf ist vollständig der steuerpflichtigen Tätigkeit der Werkstatt zugeordnet. Die Leistungen wurden ausgeführt und die Rechnungen liegen vor.",
    "question": "Welche Zuordnung ist aus Sicht der Werkstatt richtig?",
    "options": [
      {
        "key": "A",
        "text": "57,00 € Umsatzsteuer auf den Verkauf und 152,00 € abziehbare Vorsteuer.",
        "feedback": "Die Belegperspektiven sind vertauscht. Die Lieferantenrechnung ist der Eingangsbeleg, die Kundenrechnung der Ausgangsbeleg."
      },
      {
        "key": "B",
        "text": "Beide Beträge sind Umsatzsteuer auf die Verkäufe der Werkstatt, weil beide ausdrücklich als Umsatzsteuer auf Rechnungen stehen.",
        "feedback": "Der Steuerbetrag auf der Lieferantenrechnung gehört zum Umsatz des Lieferanten. Für die Werkstatt kann derselbe Betrag unter den angegebenen Voraussetzungen Vorsteuer sein."
      },
      {
        "key": "C",
        "text": "152,00 € Umsatzsteuer auf den Verkauf und 57,00 € abziehbare Vorsteuer aus dem Einkauf.",
        "feedback": "Richtig. Die Kundenrechnung belegt die Umsatzsteuer auf die Ausgangsleistung. Die ordnungsgemäße Rechnung zur ausgeführten betrieblichen Eingangsleistung belegt in diesem Fall den Vorsteuerabzug."
      },
      {
        "key": "D",
        "text": "95,00 € Umsatzsteuer auf dem Ausgangsbeleg und 0,00 € Vorsteuer, weil die beiden Beträge auf der Kundenrechnung sofort verrechnet werden.",
        "feedback": "Die Differenz aus 152,00 € und 57,00 € ersetzt keine Belegposition. Die Kundenrechnung weist weiterhin 152,00 € aus, die Eingangsrechnung weiterhin 57,00 €."
      }
    ],
    "correct": "C",
    "sources": [
      "https://www.gesetze-im-internet.de/ustg_1980/__1.html",
      "https://www.gesetze-im-internet.de/ustg_1980/__15.html"
    ]
  },
  {
    "id": "R03-A",
    "title": "Ersatzlieferung nach Maßabweichung planen",
    "evidence": "R03-01 aus den V5-Sollfällen. Der Lieferschein zum 25.01.2027 und der sofort erfasste Mangelbeleg zeigen, dass die gelieferten Winkel das vertragliche Maß unterschreiten. Die Käuferin rügt fristgerecht und verlangt eine mangelfreie Ersatzlieferung. Der Werkstattplan erlaubt den Ersatz innerhalb von zwei Fertigungsstunden bis 28.01.2027. Für den Übungsfall liegen keine Ausschluss- oder Verweigerungsgründe vor.",
    "question": "Welche Maßnahme führst du im Auftragsfenster aus?",
    "options": [
      {
        "key": "A",
        "text": "Den Auftrag stornieren und die Zahlung sofort erstatten.",
        "feedback": "Die Käuferin hat Ersatz verlangt. Der vorliegende Mangelbeleg allein belegt keine Rückabwicklung oder Erstattung."
      },
      {
        "key": "B",
        "text": "Den alten Lieferschein auf „mangelfrei“ ändern und 28.01. als neues Versanddatum setzen.",
        "feedback": "Der alte Lieferschein bleibt Teil der Vorgangshistorie. Die Ersatzlieferung benötigt einen eigenen verknüpften Vorgang."
      },
      {
        "key": "C",
        "text": "Zwei Stunden Nacharbeit reservieren und ohne Rückfrage nur die vorhandenen Winkel nachbessern.",
        "feedback": "Die Käuferin hat in diesem Fall Ersatzlieferung gewählt. Ein Grund, diese Variante abzulehnen, liegt laut Sachverhalt nicht vor."
      },
      {
        "key": "D",
        "text": "Genau eine Ersatzposition mit dem ursprünglichen Lieferschein verknüpfen. Zwei Fertigungsstunden bis 28.01. reservieren.",
        "feedback": "Richtig. Die Ersatzposition beantwortet das belegte Verlangen. Die Werkstatt sieht die zusätzliche Kapazitätsbelastung und behält den ursprünglichen Lieferschein."
      }
    ],
    "correct": "D",
    "sources": [
      "https://www.gesetze-im-internet.de/bgb/__439.html"
    ]
  },
  {
    "id": "S02-A",
    "title": "Entgeltminderung der richtigen Periode zuordnen",
    "evidence": "AR-501, KR-501 und die Periodensummen aus den V5-Sollfällen. Im Januar wurden 120,00 € netto und 22,80 € Umsatzsteuer für eine steuerpflichtige Inlandslieferung erfasst. Die vorsteuerbereinigte Januarsumme beträgt 15,20 €. Die belegte Nettominderung von 20,00 € wird am 12.02.2027 wirksam. Der Februarsaldo vor dieser Korrektur beträgt 26,60 €. Für die Rechenaufgabe gilt der belegte Satz von 19 %.",
    "question": "Welche Berichtigung erfasst du in der Übung?",
    "options": [
      {
        "key": "A",
        "text": "Einmalig −3,80 € Umsatzsteuer im Februar mit Bezug auf AR-501. Januar bleibt bei 15,20 €, Februar sinkt auf 22,80 €.",
        "feedback": "Richtig. 20,00 € mal 19 % ergeben 3,80 €. Die Bemessungsgrundlage ändert sich laut Beleg im Februar."
      },
      {
        "key": "B",
        "text": "−3,80 € nachträglich im Januar, weil die Originalrechnung aus Januar stammt.",
        "feedback": "Die Originalrechnung liefert den Bezug. Die Berichtigung folgt hier der im Februar eingetretenen Entgeltänderung."
      },
      {
        "key": "C",
        "text": "−20,00 € Umsatzsteuer im Februar.",
        "feedback": "Die 20,00 € sind die Änderung des Nettoentgelts. Die getrennte Steuerkorrektur beträgt 3,80 €."
      },
      {
        "key": "D",
        "text": "Die Korrektur erst bei der späteren Zahlung eintragen und beide Monatsbelege unverändert lassen.",
        "feedback": "KR-501 belegt, dass die Bemessungsgrundlage im Februar bereits wirksam geändert wurde. Eine spätere Zahlung ist ein eigenes Ereignis."
      }
    ],
    "correct": "A",
    "sources": [
      "https://www.gesetze-im-internet.de/ustg_1980/__17.html"
    ]
  },
  {
    "id": "R05-T",
    "title": "Auftrag einer GmbH unter Gesamtvertretung freigeben",
    "evidence": "R05-01 aus den V5-Sollfällen. Eine GmbH möchte Vorrichtungen im Nettowert von 4.800,00 € bestellen. Laut Registerbeleg ist sie durch die beiden benannten Geschäftsführerinnen gemeinsam vertreten. Die Bestellung trägt nur die Unterschrift einer der beiden. Die Fertigungsplanung verlangt eine Freigabe. Einzelvollmacht, Genehmigung, Bürgschaft und besondere Haftungstatbestände liegen im Fall nicht vor.",
    "question": "Wie gehst du für deine Werkstatt vor?",
    "options": [
      {
        "key": "A",
        "text": "Den Auftrag freigeben und die Forderung vorsorglich gegen die Unterzeichnerin führen.",
        "feedback": "Die einzelne Unterschrift genügt nach dem vorliegenden Vertretungsbeleg nicht. Eine persönliche Forderung lässt sich aus den Fallbelegen ebenfalls nicht ableiten."
      },
      {
        "key": "B",
        "text": "Den Auftrag freigeben und die Forderung gegen die GmbH führen. Jede Geschäftsführerin kann allein bestellen.",
        "feedback": "Der Rechtsträger wäre korrekt, doch der Registerbeleg sieht für diesen Vorgang gemeinsame Vertretung vor."
      },
      {
        "key": "C",
        "text": "Die Freigabe zurückhalten und eine zweite befugte Unterschrift für dieselbe Bestellung einholen. Bei danach wirksam erteiltem Auftrag die spätere Forderung gegen die GmbH führen.",
        "feedback": "Richtig. Damit wird die gemeinsame Vertretung nachgewiesen. Für die Verbindlichkeit der GmbH ist im Fall deren Gesellschaftsvermögen maßgeblich."
      },
      {
        "key": "D",
        "text": "Die Freigabe erteilen, sobald eine unbeteiligte Person aus dem Einkauf gegenzeichnet.",
        "feedback": "Eine beliebige zweite Unterschrift ersetzt die im Register oder durch Vollmacht nachgewiesene Vertretungsbefugnis nicht."
      }
    ],
    "correct": "C",
    "sources": [
      "https://www.gesetze-im-internet.de/gmbhg/__35.html",
      "https://www.gesetze-im-internet.de/gmbhg/__13.html"
    ]
  },
  {
    "id": "R07-T",
    "title": "Acht Stunden Arbeit mit wirksamer Pause planen",
    "evidence": "R07-01 aus den V5-Sollfällen. Für einen Auftrag braucht eine volljährige angestellte Fachkraft acht Stunden tatsächliche Arbeitszeit. Der vorherige Dienst endete um 17:30 Uhr, der geplante Dienst beginnt um 08:00 Uhr. Abholung ist um 16:45 Uhr. Die ausgewiesenen Pausen sind im Voraus festgelegt, vollständig arbeitsfrei und können tatsächlich genommen werden. Für die Aufgabe gelten die gesetzlichen Standardvorgaben ohne Sonderregel.",
    "question": "Welchen Plan gibst du frei?",
    "options": [
      {
        "key": "A",
        "text": "08:00–16:00 vollständig durcharbeiten. Der Mitarbeiter kann nach der Abholung pausieren.",
        "feedback": "Eine spätere Pause heilt die fehlende Unterbrechung des laufenden Dienstes nicht."
      },
      {
        "key": "B",
        "text": "08:00–12:00 arbeiten, 12:00–12:30 Pause, 12:30–16:30 arbeiten.",
        "feedback": "Richtig. Es bleiben acht Nettostunden, die 30 Minuten Pause unterbrechen den Dienst und die Abholung ist nach Fertigstellung vorgesehen. Die Ruhezeit davor beträgt 14 Stunden und 30 Minuten."
      },
      {
        "key": "C",
        "text": "08:00–14:30 arbeiten, 14:30–15:00 Pause, 15:00–16:30 arbeiten.",
        "feedback": "Die Gesamtpause reicht rechnerisch. Der erste Arbeitsblock dauert aber länger als sechs Stunden ohne Pause."
      },
      {
        "key": "D",
        "text": "08:00–16:00 einteilen und 30 Minuten Pause darin erfassen. Der Auftrag gilt um 16:00 als fertig.",
        "feedback": "Nach Abzug der Pause bleiben nur sieben Stunden und 30 Minuten. Damit deckt der Plan die benötigten acht Arbeitsstunden nicht."
      }
    ],
    "correct": "B",
    "sources": [
      "https://www.gesetze-im-internet.de/arbzg/__4.html",
      "https://www.gesetze-im-internet.de/arbzg/__5.html"
    ]
  }
];
