# V5-M7 · Erste Lernaufgaben zu Recht und Steuern

**Status:** Sechs selbst erstellte Entwürfe auf drei Lernstufen zur Fach- und QA-Prüfung. **Adressat:** A01. **Bezug:** MG-002 · V5-M7 · [Quellen- und Kompetenzmatrix](../legal/v5-recht-steuern-quellen-kompetenzmatrix.md).

Beleg-IDs und Werte gehören zu den Übungsfällen. Sie dienen als Sollvorgaben für die spätere Beleganbindung. Die Aufgaben erteilen keine fachliche Freigabe für Ereignisse oder Buchungen.

## R01-G · Eine kleinere Menge annehmen?

**Kompetenz:** WBQ 3.1, Vertragsschluss im B2B-Kauf. Eine geänderte Antwort von der unveränderten Annahme unterscheiden und den nächsten Handlungsschritt wählen.

**Spielbelege:** `ANG-R01-01` und `ANT-R01-01`. Eine Metallwerkstatt bietet einer Käuferin 40 verfügbare Standardwinkel für je 8,00 € netto an. Das an sie gerichtete Angebot ist verbindlich und bis einschließlich 22.01.2027 befristet. Am 20.01.2027 geht bei der Werkstatt die Nachricht ein: „Einverstanden, aber ich bestelle verbindlich nur 24 Stück zu je 8,00 € netto.“ Die Werkstatt hat darauf noch nicht geantwortet.

**Frage:** Was sollte die Werkstatt im Auftragsfenster auswählen?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | Den Auftrag über 40 Stück als angenommen führen. Die Antwort kam rechtzeitig. | Das Datum passt zur Angebotsfrist. Die Käuferin hat aber ausdrücklich nur 24 Stück bestellt. Damit hat sie das Angebot über 40 Stück nicht unverändert angenommen. |
| B | Die Nachricht als Gegenangebot über 24 Stück erfassen und entscheiden, ob die Werkstatt es annimmt. | Richtig. Die Käuferin hat die angebotene Menge geändert. Die Werkstatt kann das neue Angebot prüfen, bevor sie einen Vertrag über 24 Stück erfasst. |
| C | Den Auftrag über 24 Stück sofort als geschlossen führen. Der Stückpreis ist gleich geblieben. | Auch bei unverändertem Stückpreis ändert sich die vereinbarte Leistung durch die geringere Menge. Die Werkstatt hat das Gegenangebot noch nicht angenommen. |
| D | Das Gegenangebot erst nach Ablauf des ursprünglichen Angebots prüfen. | Für diesen Fall ist kein Abwarten erforderlich. Die geänderte Antwort lehnt das ursprüngliche Angebot ab und enthält ein neues Angebot. |

**Belegbezug beim Feedback:** In `ANG-R01-01` sind 40 Stück markiert, in `ANT-R01-01` die Einschränkung auf 24 Stück. Beide Texte und der Zugangstag sind sichtbar. [§ 150 Abs. 2 BGB](https://www.gesetze-im-internet.de/bgb/__150.html)

**QA-Testvektoren:** Bei `B` Bewertung richtig, beide Beleg-IDs vorhanden, 24 Stück im Gegenangebot und kein geschlossener Vertrag in der Aufgabenlösung. Bei `C` Bewertung falsch, Feedback nennt die geänderte Menge sowie die fehlende Annahme durch die Werkstatt. Die Antwortprüfung selbst ändert die Belege nicht.

## S01-G · Welche Steuer gehört zu welchem Beleg?

**Kompetenz:** WBQ 3.2, Umsatzsteuer und Vorsteuer aus Sicht des Betriebs zuordnen. Die Wirkung einer vollständig ausgeführten Eingangsleistung von der einer Ausgangsleistung unterscheiden.

**Spielbelege:** `ER-S01-01` (Materialeingang mit ordnungsgemäßer Lieferantenrechnung, 300,00 € netto, 57,00 € gesondert ausgewiesene Steuer) und `AR-S01-01` (ausgeführte Lieferung an die Kundin, 800,00 € netto, 152,00 € gesondert ausgewiesene Steuer). Für die Übung gelten inländische steuerpflichtige Geschäftsvorfälle und Regelbesteuerung. Der Materialeinkauf ist vollständig der steuerpflichtigen Tätigkeit der Werkstatt zugeordnet. Die Leistungen wurden ausgeführt und die Rechnungen liegen vor.

**Frage:** Welche Zuordnung ist aus Sicht der Werkstatt richtig?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | 57,00 € Umsatzsteuer auf den Verkauf und 152,00 € abziehbare Vorsteuer. | Die Belegperspektiven sind vertauscht. Die Lieferantenrechnung ist der Eingangsbeleg, die Kundenrechnung der Ausgangsbeleg. |
| B | Beide Beträge sind Umsatzsteuer auf die Verkäufe der Werkstatt, weil beide ausdrücklich als Umsatzsteuer auf Rechnungen stehen. | Der Steuerbetrag auf der Lieferantenrechnung gehört zum Umsatz des Lieferanten. Für die Werkstatt kann derselbe Betrag unter den angegebenen Voraussetzungen Vorsteuer sein. |
| C | 152,00 € Umsatzsteuer auf den Verkauf und 57,00 € abziehbare Vorsteuer aus dem Einkauf. | Richtig. Die Kundenrechnung belegt die Umsatzsteuer auf die Ausgangsleistung. Die ordnungsgemäße Rechnung zur ausgeführten betrieblichen Eingangsleistung belegt in diesem Fall den Vorsteuerabzug. |
| D | 95,00 € Umsatzsteuer auf dem Ausgangsbeleg und 0,00 € Vorsteuer, weil die beiden Beträge auf der Kundenrechnung sofort verrechnet werden. | Die Differenz aus 152,00 € und 57,00 € ersetzt keine Belegposition. Die Kundenrechnung weist weiterhin 152,00 € aus, die Eingangsrechnung weiterhin 57,00 €. |

**Belegbezug beim Feedback:** `ER-S01-01` und `AR-S01-01` zeigen Richtung, Netto und Steuerbetrag. Der Fall bewertet die Belegzuordnung. Periodenermittlung, Steueranmeldung und Zahlung sind separate Spielentscheidungen. [§ 1 Abs. 1 Nr. 1 UStG](https://www.gesetze-im-internet.de/ustg_1980/__1.html) · [§ 15 Abs. 1 Satz 1 Nr. 1 UStG](https://www.gesetze-im-internet.de/ustg_1980/__15.html)

**QA-Testvektoren:** Bei `C` Bewertung richtig und Quellzuordnung `AR-S01-01 → 15.200 ct Umsatzsteuer` sowie `ER-S01-01 → 5.700 ct Vorsteuer`. Bei `A` Bewertung falsch, Feedback nennt die vertauschten Belegperspektiven. Die Bewertung löst weder Anmeldung noch Zahlung aus.

## R03-A · Ersatzlieferung nach Maßabweichung planen

**Kompetenz:** WBQ 3.1, Aufbauwissen. Mangelbeleg und Käuferentscheidung in eine betriebliche Nacherfüllungsmaßnahme übersetzen.

**Spielbelege:** `R03-01` aus den [V5-Sollfällen](../legal/v5-recht-steuern-erste-prueffaelle.md#m3--leistung-mangel-und-verzug). Der Lieferschein zum 25.01.2027 und der sofort erfasste Mangelbeleg zeigen, dass die gelieferten Winkel das vertragliche Maß unterschreiten. Die Käuferin rügt fristgerecht und verlangt eine mangelfreie Ersatzlieferung. Der Werkstattplan erlaubt den Ersatz innerhalb von zwei Fertigungsstunden bis 28.01.2027. Für den Übungsfall liegen keine Ausschluss- oder Verweigerungsgründe vor.

**Frage:** Welche Maßnahme führst du im Auftragsfenster aus?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | Den Auftrag stornieren und die Zahlung sofort erstatten. | Die Käuferin hat Ersatz verlangt. Der vorliegende Mangelbeleg allein belegt keine Rückabwicklung oder Erstattung. |
| B | Den alten Lieferschein auf „mangelfrei“ ändern und 28.01. als neues Versanddatum setzen. | Der alte Lieferschein bleibt Teil der Vorgangshistorie. Die Ersatzlieferung benötigt einen eigenen verknüpften Vorgang. |
| C | Zwei Stunden Nacharbeit reservieren und ohne Rückfrage nur die vorhandenen Winkel nachbessern. | Die Käuferin hat in diesem Fall Ersatzlieferung gewählt. Ein Grund, diese Variante abzulehnen, liegt laut Sachverhalt nicht vor. |
| D | Genau eine Ersatzposition mit dem ursprünglichen Lieferschein verknüpfen. Zwei Fertigungsstunden bis 28.01. reservieren. | Richtig. Die Ersatzposition beantwortet das belegte Verlangen. Die Werkstatt sieht die zusätzliche Kapazitätsbelastung und behält den ursprünglichen Lieferschein. |

**Spielwirkung und QA:** `D` erwartet in der Fallprüfung genau eine verknüpfte Ersatzposition mit Solltermin 28.01.2027, 120 Minuten Reservierung und keiner Erstattung. `B` ist falsch und erklärt die unveränderte Ursprungsevidenz. [§ 439 Abs. 1, 2 und 4 BGB](https://www.gesetze-im-internet.de/bgb/__439.html)

## S02-A · Entgeltminderung der richtigen Periode zuordnen

**Kompetenz:** WBQ 3.2, Aufbauwissen. Zeitpunkt und Betrag einer Berichtigung aus Ursprungs- und Änderungsbeleg ableiten.

**Spielbelege:** `AR-501`, `KR-501` und die Periodensummen aus den [V5-Sollfällen](../legal/v5-recht-steuern-erste-prueffaelle.md#m5--referenzrechnung-f%C3%BCr-zwei-steuerperioden). Im Januar wurden 120,00 € netto und 22,80 € Umsatzsteuer für eine steuerpflichtige Inlandslieferung erfasst. Die vorsteuerbereinigte Januarsumme beträgt 15,20 €. Die belegte Nettominderung von 20,00 € wird am 12.02.2027 wirksam. Der Februarsaldo vor dieser Korrektur beträgt 26,60 €. Für die Rechenaufgabe gilt der belegte Satz von 19 %.

**Frage:** Welche Berichtigung erfasst du in der Übung?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | Einmalig −3,80 € Umsatzsteuer im Februar mit Bezug auf `AR-501`. Januar bleibt bei 15,20 €, Februar sinkt auf 22,80 €. | Richtig. 20,00 € mal 19 % ergeben 3,80 €. Die Bemessungsgrundlage ändert sich laut Beleg im Februar. |
| B | −3,80 € nachträglich im Januar, weil die Originalrechnung aus Januar stammt. | Die Originalrechnung liefert den Bezug. Die Berichtigung folgt hier der im Februar eingetretenen Entgeltänderung. |
| C | −20,00 € Umsatzsteuer im Februar. | Die 20,00 € sind die Änderung des Nettoentgelts. Die getrennte Steuerkorrektur beträgt 3,80 €. |
| D | Die Korrektur erst bei der späteren Zahlung eintragen und beide Monatsbelege unverändert lassen. | `KR-501` belegt, dass die Bemessungsgrundlage im Februar bereits wirksam geändert wurde. Eine spätere Zahlung ist ein eigenes Ereignis. |

**Spielwirkung und QA:** `A` erwartet genau einen Berichtigungsbeleg über −380 ct in P2 mit Ursprungsreferenz `AR-501`. Periodensummen bleiben 1.520 ct in P1 und 2.280 ct in P2. Die Antwort löst keine Bankbewegung aus. `B` ist falsch und verweist zum Wirksamkeitsdatum in `KR-501`. [§ 17 Abs. 1 UStG](https://www.gesetze-im-internet.de/ustg_1980/__17.html)

## R05-T · Auftrag einer GmbH unter Gesamtvertretung freigeben

**Kompetenz:** WBQ 3.1, Transferwissen. Register- und Vertragsbeleg gemeinsam prüfen und Vertretungsfrage von Haftungsfrage unterscheiden.

**Spielbelege:** `R05-01` aus den [V5-Sollfällen](../legal/v5-recht-steuern-erste-prueffaelle.md#m4--vier-entscheidungspaare). Eine GmbH möchte Vorrichtungen im Nettowert von 4.800,00 € bestellen. Laut Registerbeleg ist sie durch die beiden benannten Geschäftsführerinnen gemeinsam vertreten. Die Bestellung trägt nur die Unterschrift einer der beiden. Die Fertigungsplanung verlangt eine Freigabe. Einzelvollmacht, Genehmigung, Bürgschaft und besondere Haftungstatbestände liegen im Fall nicht vor.

**Frage:** Wie gehst du für deine Werkstatt vor?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | Den Auftrag freigeben und die Forderung vorsorglich gegen die Unterzeichnerin führen. | Die einzelne Unterschrift genügt nach dem vorliegenden Vertretungsbeleg nicht. Eine persönliche Forderung lässt sich aus den Fallbelegen ebenfalls nicht ableiten. |
| B | Den Auftrag freigeben und die Forderung gegen die GmbH führen. Jede Geschäftsführerin kann allein bestellen. | Der Rechtsträger wäre korrekt, doch der Registerbeleg sieht für diesen Vorgang gemeinsame Vertretung vor. |
| C | Die Freigabe zurückhalten und eine zweite befugte Unterschrift für dieselbe Bestellung einholen. Bei danach wirksam erteiltem Auftrag die spätere Forderung gegen die GmbH führen. | Richtig. Damit wird die gemeinsame Vertretung nachgewiesen. Für die Verbindlichkeit der GmbH ist im Fall deren Gesellschaftsvermögen maßgeblich. |
| D | Die Freigabe erteilen, sobald eine unbeteiligte Person aus dem Einkauf gegenzeichnet. | Eine beliebige zweite Unterschrift ersetzt die im Register oder durch Vollmacht nachgewiesene Vertretungsbefugnis nicht. |

**Spielwirkung und QA:** `C` erwartet bei nur einer Unterschrift weiterhin keine Freigabe, Fertigungsreservierung oder Forderung. Erst nach Nachweis beider befugten Unterschriften kann die Bestellung freigegeben werden. Eine aus dem danach ordnungsgemäß ausgeführten und abgerechneten Auftrag entstehende Forderung ist der GmbH zugeordnet. `A` ist falsch und verweist zur Unterschrifts- und Haftungsprüfung. [§ 35 GmbHG](https://www.gesetze-im-internet.de/gmbhg/__35.html) · [§ 13 Abs. 2 GmbHG](https://www.gesetze-im-internet.de/gmbhg/__13.html)

## R07-T · Acht Stunden Arbeit mit wirksamer Pause planen

**Kompetenz:** WBQ 3.1, Transferwissen. Einen belastbaren Dienstplan aus Auftragstermin, Nettoarbeitszeit und Pausen-/Ruhezeitvorgaben ableiten.

**Spielbelege:** `R07-01` aus den [V5-Sollfällen](../legal/v5-recht-steuern-erste-prueffaelle.md#m4--vier-entscheidungspaare). Für einen Auftrag braucht eine volljährige angestellte Fachkraft acht Stunden tatsächliche Arbeitszeit. Der vorherige Dienst endete um 17:30 Uhr, der geplante Dienst beginnt um 08:00 Uhr. Abholung ist um 16:45 Uhr. Die ausgewiesenen Pausen sind im Voraus festgelegt, vollständig arbeitsfrei und können tatsächlich genommen werden. Für die Aufgabe gelten die gesetzlichen Standardvorgaben ohne Sonderregel.

**Frage:** Welchen Plan gibst du frei?

| Option | Antwort | Rückmeldung |
|---|---|---|
| A | 08:00–16:00 vollständig durcharbeiten. Der Mitarbeiter kann nach der Abholung pausieren. | Eine spätere Pause heilt die fehlende Unterbrechung des laufenden Dienstes nicht. |
| B | 08:00–12:00 arbeiten, 12:00–12:30 Pause, 12:30–16:30 arbeiten. | Richtig. Es bleiben acht Nettostunden, die 30 Minuten Pause unterbrechen den Dienst und die Abholung ist nach Fertigstellung vorgesehen. Die Ruhezeit davor beträgt 14 Stunden und 30 Minuten. |
| C | 08:00–14:30 arbeiten, 14:30–15:00 Pause, 15:00–16:30 arbeiten. | Die Gesamtpause reicht rechnerisch. Der erste Arbeitsblock dauert aber länger als sechs Stunden ohne Pause. |
| D | 08:00–16:00 einteilen und 30 Minuten Pause darin erfassen. Der Auftrag gilt um 16:00 als fertig. | Nach Abzug der Pause bleiben nur sieben Stunden und 30 Minuten. Damit deckt der Plan die benötigten acht Arbeitsstunden nicht. |

**Spielwirkung und QA:** `B` erwartet 480 Arbeitsminuten, 30 getrennte Pausenminuten und Fertigstellung um 16:30. `C` wird wegen des ersten ununterbrochenen Arbeitsblocks abgewiesen und erzeugt keine Kapazitätsbuchung. [§ 4 ArbZG](https://www.gesetze-im-internet.de/arbzg/__4.html) · [§ 5 ArbZG](https://www.gesetze-im-internet.de/arbzg/__5.html)
