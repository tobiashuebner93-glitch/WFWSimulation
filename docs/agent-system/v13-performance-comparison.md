# V13 M8 – Vergleichbarkeit des 30-Tage-Referenzlaufs

Stand 03.12.2026 · A10/A09 an A01 · MG-002/V13-1/M8 · Basis main 224bd3a, Arbeitsstand [CP-0848](checkpoints/CP-0848.md). [Inventar](v13-integration-inventory.md) und [Zielkriterien](v13-goal-roadmap.md) definieren die fachlichen Anker. **M8-Leistungsvergleich OFFEN.** Der vorhandene reproduzierbare Kandidat ist ein Laufzeitdiagnostikfall.

## Ergebnis am Kandidaten

Der [V13-Runner](../../simulation/v13/benchmark.mjs) wurde einmal unabhängig unter Node v24.22.3 wiederholt. Ergebnis: 30 Fortschritte vom Eröffnungstag 01.01.2027 bis 31.01.2027, drei vollständig bezahlte Aufträge, 61 Bedienereignisse, 18 Finanzereignisse, sechs Lagerbewegungen und eine einmalig beantwortete Pflichtfrage. Bank 1.300.356 ct, Forderungen 0 ct, Lieferantenverbindlichkeiten 0 ct. Export 4.874 UTF-8-Bytes mit SHA-256 `ea782cc9e0bec2b72b397b285630e0e45584d31e109c0e6a064813ce9ddcc4b1`. Reimport ist projektionsgleich. Der Einzelwert von 374.000 µs CPU und 69.701.632 Byte nativem Spitzen-RSS bestätigt die Größenordnung der A01-Diagnostik; er ist keine erneute Dreierserie.

Der Pfad erreicht den 1. Februar nicht und erzeugt keinen Januarabschluss. Der Benchmark führt weder eine SimTAX-Zahlung aus noch sichert er einen offenen Zwischenstand. Er misst die aktuelle Kernlast samt abschließendem Save/Load. Die 25 Querschnittregressionen behandeln Monatsabschluss und weitere Grenzfälle separat; deren Bestehen ändert die ausgeführte Benchmarklast nicht.

## Abgleich mit den historisch abgenommenen Pfaden

| Referenz | Reproduzierbarer Umfang | Vergleichslücke zum aktuellen V13-Kandidaten |
|---|---|---|
| [T-0127 optimierter V3-Lauf](../qa/performance/t0127-ergebnisbericht.md), [Rohdaten](../qa/performance/t0127-candidate-final-v3.json) | 30 Kalendertage 04.01.–02.02.2027, fester Seed, 60 Aufträge und Rechnungen, 40 Kundenzahlungen, 492 Laufereignisse, 84 Anfragen, Januarabschluss. Drei isolierte Prozesse, Node v24.22.1, externes 250-ms-Sampling plus OS-Highwater. | Andere Eröffnung und Anzahl je Ereignistyp, keine äquivalente Bestands-, AP-, COGS-, Personal- und Lernlast. Exportgröße im Kurzlauf fehlt. |
| [T-0148 V3-Kurzreplay](../../simulation/v3-t0148-short-replay-smoke.mjs), [CP-0645](checkpoints/CP-0645.md) | 30 Kalendertage 04.01.–02.02.2027, fester Seed und vier Makroprofile, 118 Ereignisse je Lauf, zwei Monatssnapshots und Wiederholgleichheit. | Keine Finanzbuchung. Makro-Stichprobe eignet sich als Replay-Kontrolle, nicht als Messbasis des integrierten Auftragszyklus. |
| [V4 Werkstatt-Quellfall](../../simulation/v4/v4-linked-workshop-example.js) und [V4-Monatsregression](../../simulation/v4/v4-t0136-live-month-close-regressions.mjs) | Separater Ein-Tages-Belegfluss und Monatsgrenzen, fachlich gebundene Versand- und Rechnungskennung. | Andere Belegbeträge, eigener Run-/Save-Vertrag. Personal-, Vertrags- und Lernfolgen sind nicht gekoppelt. |
| [V5 Vertrags-/Steuerintegration](../../simulation/v5/v5-integration-regressions.mjs), [V9 Logistik](../../simulation/v9/run-regressions.mjs), [V12 Betrieb, Lernen und Replay](../../simulation/v12/quality-run-regressions.mjs) | Ausführbare Spezialpfade mit Beleg-, Mengen- oder Zeitkontrollen und eigenen Spielständen. | Kein gemeinsamer Geschäftskalender oder durchgängige Identität zwischen Modulen. Weiterverarbeitung derselben Material-, Vertrags- und Rechnungsbelege ist nicht auf einem gemeinsamen historischen Spielstand abnehmbar. |
| Betriebsakte V1–V7 | Gemeinsames Dokument mit getrennten Fachzuständen. | Parse-/Paketlauf testet Auslieferung. Er stellt keine identische fachliche Transaktionslast dar. |

Es fehlt damit eine belegte 30-Tage-Referenz für den gesamten V13-Betriebszustand. Module nacheinander zu starten und Einzelmessungen zu addieren würde die Lebensdauer gemeinsamer Zustände, Replay-Kosten und Geschäftsfolgen verändern. Ein Brückenharness kann historische Fachmodule nur dann als Referenz nutzen, wenn A02/A03/A09 für jede Operation Kandidaten- und Referenzprojektion mit gleicher fachlicher Herkunft und identischem Ergebnis abzeichnen.

## Reproduktionsvertrag für den nächsten Durchgang

1. A01/A02/A03 frieren Startprofil, erste Finanzperiode und zulässige Behandlung der historischen V4/V5-Steuergrenze ein. Der Kurzlauf muss bei genau 30 Fortschritten mindestens einen Monatswechsel einschließen. Beide Seiten nutzen dasselbe Startdatum und denselben Seed.
2. A10 legt eine versionierte Ereignisdatei fest. Die Last zählt mindestens je getrennt Anfrage, Angebot, Vertragsabschluss nach Kauf/Werk, Lagerzugang und Verbrauch, Werkabnahme, Arbeits- und Qualifizierungsblock, Finanzbeleg je Buchungsart, Zahlung, Monatsabschluss, Pflichtlernantwort sowie Export und Import. Anzahl technischer Zustandsobjekte ist zusätzlich zu protokollieren; abweichend benannte Ereignisse brauchen eine ausdrücklich geprüfte Abbildung.
3. A09 vergleicht vor der Messung Stückzahlen, verfügbare und reservierte Bestände, belegte Personalzeit, Status, Netto/Steuer/COGS, offene Posten, Bank und Monatsabschluss. Beide Programme müssen die gleiche semantische Prüfsumme über diese Projektion ergeben. Der jeweilige native Save-Hash darf formatbedingt unterschiedlich sein; seine Reproduzierbarkeit wird je Seite geprüft. Verwendet die Referenz bei einem Pflichtvorgang ein Nullfeld oder fehlt der Zustand, bleibt das Gate offen.
4. Über exakt dieselben Eingaben je drei frische serielle Prozesse auf demselben Gerät messen. Runtime, Flags, Messstart einschließlich Modulevaluation, externe und native Peak-Erfassung, CPU-Definition, Restorepunkt und UTF-8-Exportgröße protokollieren. Den Median je Seite ausgeben; keine Auswahl günstiger Läufe.
5. Enthält eine historische Seite eine Handlung mit anderer Funktion, zunächst nur den fachlich passenden Teilpfad messen. Ein neuer eingefrorener V13-Basisstand kann spätere V13-Optimierung belegen. Eine damit ersetzte Vorintegrationsbasis ist eine Änderung des Zielkriteriums, die A01 ausdrücklich bestätigen lassen muss.

Kein Jahreslauf, keine Prozentangabe zur Verbesserung und kein M8-PASS.

## Bestätigte Referenzbasis D-0248

Der erste vollständig integrierte und fachlich geprüfte V13-Build wird als Vergleichsbasis eingefroren. Dieser Beschluss ändert die Bewertungsbasis zu V13-2. Der aktuelle Werkstattquerschnitt ist dafür noch zu schmal. Sein aktualisierter Diagnoselauf umfasst 30 Tage nach einem Vorbereitungstag und endet am 01.02.2027 mit Januarabschluss und simulierter Steuerzahlung. Der Vergleich zu historischen Lasten bleibt als Diagnose dokumentiert. Es wird keine gegenüber den älteren Versionen erzielte Leistungsverbesserung ausgewiesen.

## Reguläre 30-Tage-Belastungsbasis V13-REGULAR-30-V1

[CP-0885](checkpoints/CP-0885.md) · D-0248, D-0249, D-0250, D-0251. Die [fixierte Ereignisliste](../../simulation/v13/benchmark-regular-workload.json) startet den regulären Garagenbetrieb und wärmt ihn bis zum 10.02.2027 mit 54 Bedienereignissen auf. Der Ablauf nutzt den deterministischen Markt. Der Aufbau ist im gleichen Spielstand enthalten und umfasst Umzug, acht Qualifizierungsblöcke, Mietbeginn und Freigabe. Die Erzeugung verwendet dieselbe Vorgangsauswahl wie der [Jahres-Smoke](../../simulation/v13/year-smoke.mjs), mit Betriebsbeginn nach dem Umzug. Der [Mess-Runner](../../simulation/v13/benchmark-regular.mjs) liest stets dieselbe Datei und generiert im Messlauf keine Eingaben.

| Anker | Geprüfter Wert |
|---|---|
| Zeitraum und Eingaben | 10.02.–12.03.2027, 30 Tagesfortschritte und 91 Bedienereignisse im Messfenster. Lastdatei SHA-256 a04a9bd6f4675eee826ee6d88d9b299dee1e0d0b286b6b2192e548bed6d2a135. |
| Betrieb | 19 neue Anfragen, 18 Lagerbewegungen, 14 Fertigungs- und acht Versandblöcke. Drei Kaufaufträge der Revision 2 und ein Werkauftrag mit Bestellerabnahme werden im Messfenster bezahlt. |
| Buchungen | Februarabschluss abgeglichen. Acht Kundenrechnungen, vier Eingänge, neun Lieferantenrechnungen, acht Vollzahlungen, neun Herstellkostenereignisse, sechs Umbuchungsbelege und eine Umsatzsteuerabführung. |
| Lernen und Wiederherstellung | Ein beantworteter Pflichtlernstopp. Export/Import reproduziert die komplette Endprojektion. Drei Prozessläufe erzeugen dasselbe 11.037-Byte-Dokument und denselben SHA-256 a38359bd4db2f7f97d39fdb5c32020b2f281773f17627404c2d07f1a862d4c78. |
| Bank und Nebenbuch | Startbank 7.677,36 €, Endbank 9.581,72 €, offene Kundenforderungen 6.640,20 €, offene Lieferantenverbindlichkeiten 228,48 €. |
| A01-Diagnoseserie | Drei frische serielle Prozesse unter Windows x64, Build 10.0.26300, Node 24.22.3 ohne Flags. Median CPU 2.609.000 µs, Prozess-Peak-RSS 99.504.128 Byte, Export 11.037 Byte, Wandzeit 2.611 ms. |

Reproduktion mit `node prototype/v13/benchmark-series.mjs --regular`. CPU und Wandzeit beginnen nach Replay der Vorlaufereignisse und enden nach Export und Wiedereinlesen. Der native Spitzen-RSS umfasst den gesamten Prozess einschließlich Start und Vorlauf. Die Serie prüft Gleichheit der fachlichen Anker sowie des vollständigen Export-Hashes. Einzelmesswerte werden immer ausgegeben.

Die Ereignisliste ist die ausführbare Belastungsbasis für die erste M8-Stufe. Der nach D-0248 freizugebende vollständig integrierte Referenzbuild, zusätzliche Lasten aus noch offenen Fachfunktionen, die Vergleichsserie zwischen zwei Builds und Gerätebelege bleiben offen. Qualifizierung und Umzug liegen im Vorlauf und werden nicht als neue Ereignisse des 30-Tage-Fensters gezählt. Die Diagnoseserie liefert keine Aussage zu einer Ressourcenverbesserung.

A09 hat dieselbe dreifache Serie unabhängig reproduziert. Die fachlichen Werte und beiden Hashes sind identisch. A09-Mediane: CPU 2.781.000 µs, Peak-RSS 99.880.960 Byte, Export 11.037 Byte. M8-Stufe 1 PASS, noch kein Referenzvergleich.

## Diagnosevergleich ab CP-0890

`node prototype/v13/benchmark-series.mjs --regular --compare-dir '<zweiter Build>/prototype/v13'` misst drei frische Prozesse pro Seite. Die Diagnose fordert identische Last- und Fachprojektionshashes, Fachanker, Laufzeit und Plattform. CPU- und RAM-Kandidatenmediane dürfen die Vergleichsmediane nicht überschreiten. Native Savegröße und Savehash bleiben getrennt. Geprüft mit kontrollierten Vergleichsdaten und negativen Fällen. Der vollständig integrierte Referenzstand nach D-0248 ist noch zu frieren. [CP-0890](checkpoints/CP-0890.md)

## Build-Nachweis ab CP-0909

Der 30-Tage-Runner protokolliert Prüfsummen von Laufzeit, Oberfläche, Stylesheet, Messlast und Runnern. Änderungen während der Messung oder zwischen den drei Prozessen führen zur Ablehnung. Der Vergleich lässt unterschiedliche Build-Hashes zu und verlangt weiterhin gleiche Fach- und Lasthashes. Der Offline-Builder schreibt HTML und Manifest mit derselben Quellidentität. Ein lokaler Build wurde erzeugt, der In-App-Browser erreichte den Loopback-Server nicht. Diagnose und Build-Verpackung sind von D-0248-Referenz und Geräteabnahme getrennt. [CP-0909](checkpoints/CP-0909.md)

## Eingefrorene V13-Referenz ab CP-0928

Der nach CP-0927 fachlich geprüfte Stand ist als `V13-M8-Referenz-CP0927.zip` lokal gesichert. Das Archiv enthält die bytegeprüften Quellassets, `reference-manifest.json` und die sechs Rohmessungen in `vergleich-serie.json`. Build-SHA-256 `17b9fcf822527e56b0014bcade9135d20b265f338cd69b93c2045823afe6f97c`. Der gleichzeitige Kontrolllauf verwendet dieselben Quellbytes. Für den formalen D-0248-Vergleich wird der spätere Kandidat mit derselben 30-Tage-Last, derselben Laufzeit und demselben Gerät gegen die entpackte Referenz gemessen. [CP-0928](checkpoints/CP-0928.md)
