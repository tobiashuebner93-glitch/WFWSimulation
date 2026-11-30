# V5 – erste Sollfälle für M2 bis M6

**Stand:** 30.11.2026. **Bezug:** [T-0152-Matrix](v5-recht-steuern-quellen-kompetenzmatrix.md). Synthetische Testfälle mit erwarteten Spielübergängen. Vor Aktivierung bleiben A08-Fassungsprüfung und der jeweilige Domain-/Runtime-/Buchungsvertrag ausstehend. Zeitangaben sind Szenariodaten. EUR-Beträge sind fest vorgegebene Sollwerte.

## M2 – Vertragsschluss und Erfüllungsbelege

| ID | Tatsachen und Belege | Positivpfad | Gegenprobe |
|---|---|---|---|
| R01-01 Kauf | Katalogware: zehn vorhandene Winkel, 120,00 € netto gesamt, Lieferung 25.01.2027. A-001 geht am 18.01. zu und ist bis 20.01. bindend. | Am 19.01. unveränderte Annahme. Ein Auftrag mit Preis/Menge, Lieferschein am 25.01., danach eine Rechnung mit Vertragsbezug. | Antwort am 19.01. mit acht Stück ist Gegenangebot. Auftrag erst nach Annahme dieser Fassung. Antwort am 21.01. erzeugt ebenfalls keinen Vertrag aus A-001. |
| R02-01 Werk | Reparatur kundeneigener Maschine. A-002 definiert dokumentierten Funktionstest, Festpreis 300,00 € netto und Fertigstellung am 22.01.2027. | Nach unveränderter Annahme und dokumentierter Reparatur nimmt der Besteller am 22.01. ab. Die Rechnung verweist auf Auftrag und Abnahme. | Werkstatt klickt selbst auf Abnahme. Kein Abnahmebeleg, keine durch diesen Klick ausgelöste Rechnung. |

Quelle: [BGB § 150](https://www.gesetze-im-internet.de/bgb/__150.html), [§ 433](https://www.gesetze-im-internet.de/bgb/__433.html), [§ 631](https://www.gesetze-im-internet.de/bgb/__631.html), [§ 640](https://www.gesetze-im-internet.de/bgb/__640.html). Spielregel gegen nachträgliche Überschreibung gilt auch bei angenommenem Gegenangebot.

## M3 – Leistung, Mangel und Verzug

| ID | Tatsachen und Belegdatum | Spielerentscheidung und Sollwirkung |
|---|---|---|
| R03-01 Nacherfüllung | Winkel geliefert am 25.01.2027. In der unmittelbaren Eingangsprüfung ist das vereinbarte Maß unterschritten. Mangelbeleg, Versand-ID und fristgerechte Anzeige vorhanden. | Ersatzlieferung anbieten und genau eine Ersatzposition mit Ursprungs-Lieferschein, Solltermin 28.01.2027 und zwei Stunden reservierter Fertigungszeit verknüpfen. Der Mangel erzeugt für sich allein keine Rückzahlung oder automatische Vertragsaufhebung. |
| R04-01 Mahnung | Erstmalige vollständige Lieferung und Zugang der Rechnung am 01.02.2027 sind durch LS-401 und AR-401 belegt. Mangels vereinbarten Termins ist die B2B-Forderung im Test unmittelbar fällig. Die 30-Tage-Frist ist noch nicht abgelaufen. Kein kalendermäßig bestimmter oder anhand eines vereinbarten Ereignisses berechenbarer Leistungstermin. Keine sonstige Ausnahme greift und der Schuldner hat die Nichtleistung zu vertreten. Mahnung geht am 02.02. zu. | Vor Zugang bleibt Status fällig. Nach dokumentiertem Zugang bei weiterhin offener Leistung markiert der Test Verzug. Keine pauschale gesetzliche Tageszahl oder automatische Zinsbuchung. |
| R04-02 Rechtzeitige Erfüllung | Gleiche Lieferung und Rechnung LS-401/AR-401, gleicher Fälligkeitsgrund. Vollzahlung am 01.02. ist zusätzlich durch ZE-401 belegt. | Kundeneingang schließt die Forderung. Verzug und Duplicate-Mahnung bleiben aus. |

Quelle: [BGB § 271](https://www.gesetze-im-internet.de/bgb/__271.html), [BGB § 439](https://www.gesetze-im-internet.de/bgb/__439.html), [§ 286](https://www.gesetze-im-internet.de/bgb/__286.html), [HGB § 377](https://www.gesetze-im-internet.de/hgb/__377.html).

## M4 – vier Entscheidungspaare

| ID | Belegte Ausgangslage | Zulässig | Abzuweisen |
|---|---|---|---|
| R05-01 Vertretung | Handelsregisterbeleg verlangt für die GmbH zwei gemeinsam Vertretende. Keine Sondervollmacht oder spätere Genehmigung im Fall. | Zwei befugte Unterschriften, Forderung gegen die GmbH. Der Geschäftsführer haftet im Fall ohne besonderen Haftungstatbestand oder Bürgschaft nicht persönlich. | Eine Unterschrift → keine automatische Vertragsfreigabe. |
| R06-01 Handelsrüge | Beiderseitiges Handelsgeschäft. Lieferung am 25.01.2027, sichtbarer Mangel bei sofortiger Prüfung, keine Ausnahme im Test. | Anzeige am selben Tag mit Versandnachweis. | Erst zwei Wochen später ohne nachvollziehbaren Grund melden → im festgelegten Sachverhalt als verspätet markieren. |
| R07-01 Pause | Volljähriger Arbeitnehmer im Standardprofil. Geplant sind acht Stunden Arbeitszeit. | 30 Minuten wirksame Pause einplanen, zeitliche Verteilung und Ruhezeit belegen. | Acht Stunden ohne Pause nicht freigeben. |
| R08-01 Urlaub | Belegter verfügbarer Urlaubsanspruch, Urlaubswunsch und keine entgegenstehenden Betriebsbelange oder vorrangigen Wünsche im Testfall. | Gewährung zum beantragten Termin dokumentieren. | Wunsch bei identischem Sachverhalt ohne Grund ablehnen → Entscheidung zurückweisen. |

Quellen: [GmbHG § 13](https://www.gesetze-im-internet.de/gmbhg/__13.html), [GmbHG § 35](https://www.gesetze-im-internet.de/gmbhg/__35.html), [HGB § 377](https://www.gesetze-im-internet.de/hgb/__377.html), [ArbZG § 4](https://www.gesetze-im-internet.de/arbzg/__4.html), [BUrlG § 7](https://www.gesetze-im-internet.de/burlg/__7.html).

## M5 – Referenzrechnung für zwei Steuerperioden

Testprofil: steuerpflichtige Inlands-B2B-Umsätze zum Regelsatz, Vorsteuerabzug für belegte Eingänge vollständig zulässig. Die Testperioden P1/P2 sind vorgegeben. Leistungszeitpunkt, Rechnungseingang und Wirksamkeit der Entgeltänderung sind vor Umsetzung als getrennte Zeitanker zu belegen. Zuordnung zur tatsächlichen Voranmeldungsfrequenz und Fälligkeit sowie der Spiel-Buchungsvertrag stehen vor Runtime-Umsetzung aus.

| ID | Testdatum | Vorgang | Netto | Steuer/Vorsteuer |
|---|---|---|---:|---:|
| AR-501 | 18.01.2027 / P1 | Ausgangsrechnung | 120,00 € | +22,80 € |
| ER-501 | 22.01.2027 / P1 | Eingangsrechnung | 40,00 € | −7,60 € |
| AR-502 | 08.02.2027 / P2 | Ausgangsrechnung | 200,00 € | +38,00 € |
| ER-502 | 09.02.2027 / P2 | Eingangsrechnung | 60,00 € | −11,40 € |
| KR-501 | 12.02.2027 / P2 | Belegte Entgeltminderung zu AR-501 | −20,00 € | −3,80 € |

Soll P1 **15,20 €**, P2 **22,80 €**. Der Januarabschluss behält 15,20 €. Ein kopierter ER-502-Beleg ohne belastbare Rechnungsnummer ist eine *alternative Negativprobe* und erzeugt keine zusätzliche Vorsteuer. Freigabe des Steuerperiodenbelegs ändert im Test die Bank noch nicht. Die gesonderte simulierte Zahlung senkt Bank und betreffenden Steuer-OP genau einmal um 15,20 € beziehungsweise 22,80 €. SimTAX-Werte bleiben getrennt. [UStG § 12](https://www.gesetze-im-internet.de/ustg_1980/__12.html), [§ 15](https://www.gesetze-im-internet.de/ustg_1980/__15.html), [§ 17](https://www.gesetze-im-internet.de/ustg_1980/__17.html), [§ 18](https://www.gesetze-im-internet.de/ustg_1980/__18.html).

## M6 – drei Steuerentscheidungen

| Fall | Steuersubjekt und Bemessungsgrundlage | Nächste Entscheidung und fehlende Evidenz |
|---|---|---|
| S03-01 Ertragsteuer | Vergleich Einzelunternehmen/GmbH. Gewerblicher Gewinn ist Ausgangswert. Natürliche Person im Einzelunternehmen: Einkommensteuer. GmbH: Körperschaftsteuer. Die steuerliche Überleitung unterscheidet sich. | Passende Steuerart zuordnen und Überleitungsbeleg anfordern. Fehlende weitere Einkünfte oder Korrekturposten sperren eine Betragsaussage. |
| S04-01 Gewerbesteuer | Inländischer Gewerbebetrieb. Gewerbeertrag aus Gewinn mit fallbezogenen Änderungen. | Rechtsform, zuständige Gemeinde und Hebesatz prüfen. Kein Forderungsbetrag aus Handelsbilanzgewinn allein. |
| S05-01 Abführungen aus Arbeitslohn | Beschäftigter mit belegtem Bruttolohn, Arbeitgeber führt fallbezogen einbehaltene Lohnsteuer ab. SV ist ein getrennter Beitragsweg. | Lohnsteuermerkmale und Beitragsgrundlagen getrennt anfordern. Fehlende Merkmale blockieren Euroberechnung. Der V4-Szenarioabzug ist hierfür keine Quelle. |

Quellen: [EStG § 2](https://www.gesetze-im-internet.de/estg/__2.html), [KStG § 1](https://www.gesetze-im-internet.de/kstg_1977/__1.html), [GewStG §§ 2](https://www.gesetze-im-internet.de/gewstg/__2.html), [7](https://www.gesetze-im-internet.de/gewstg/__7.html), [EStG § 41a](https://www.gesetze-im-internet.de/estg/__41a.html), [SGB IV § 28e](https://www.gesetze-im-internet.de/sgb_4/__28e.html).
