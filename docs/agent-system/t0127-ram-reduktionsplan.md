# T-0127 – RAM-Reduktionsplan

Datum10.11.2026. AdressatA01. MG-002 / SLG-002.5. Basis: main63c4550ffe93b38d3c12461d792aca7662215371; sauberer Arbeitsbaum bei Analysebeginn. VorgängerCP-0568. Status: PLANUNG ABGESCHLOSSEN, keine Performanceimplementierung oder neue Messung in diesem Auftrag.

## Ziel und Messvertrag

Empfehlung: acht begrenzte Arbeitspakete. AP1–6 bilden den Weg zur Mindestabnahme30%; AP7–8 die zusätzliche Optimierungs-/Abnahmerunde für60%. Das ist eine begründete Aufwandszerlegung, keine Garantie, dass acht Pakete in jedem Messausgang ausreichen. Nach AP2 werden unnötige Pakete gestrichen bzw. konkrete zusätzliche Hotspots benannt.

Primärmetrik ist Peak-RSS/WorkingSet des einzelnen Simulationsprozesses unter identischer Last; kein Gesamtverbrauch des Rechners und keine künstliche Verringerung nur des Node-Heaplimits. HeapUsed nach vergleichbarem GC-Zeitpunkt, Anzahl/Größe gehaltener Zustände, temporäre Serialisierungen sowie CPU/Walltime separat protokollieren. Node-RSS und Browser-JS-Heap sind getrennte Plattformmessungen; ein Node-PASS beweist keine60%-Einsparung auf physischem iPad.

Feste30-/90-Tage-Last mit demselben Seed, Startprofil,60Kundenaufträgen/Monat, identischer Produkt-/Material-/Zahlungsfolge. Quellcommit/Treehash, Nodeversion, Betriebssystem, Optionen und Ereigniszähler binden. Vergleich auf gleicher Maschine, drei frische Prozesse nacheinander je Baseline/Kandidat; keine parallelen Benchmarks. Monitoring muss echte Prozessspitzen abdecken, nicht nur Werte am Monatsende. PrimärwertB ist Median der drei Baseline-Peaks, KandidatC Median der drei optimierten Peaks; zusätzlich alle Einzel-/Maxwerte angeben. MindestgateC<=0,70B, OptimalgateC<=0,40B; zusätzlich darf kein Kandidatenlauf den höchsten Baselinepeak überschreiten. Bei Streuung über5% wird Ursache untersucht und Messserie wiederholt, nicht der günstigste Lauf gewählt. Diese Messkonvention ist Auftragskonkretisierung, keine Simulationsregel.

Die alten5,5GB aus unterschiedlich langen und abgebrochenen Läufen sind keine gültigeBaseline. Nur zur Veranschaulichung: bei neu gemessenen5,5GB wären3,85GB das30%- und2,20GB das60%-Ziel. Werte sind nicht zugesagt. Kein erneuter12-Monats-Smoke erforderlich; D-0188 bleibt gültig. Vor jedem Benchmark Laufzeit-/Speicherabbruchgrenzen benennen; abgebrochene Messung istNONPASS, kein Prozentnachweis.

## Arbeitspakete

| AP | Verantwortlicher | Abgegrenzte Arbeit | Binäre Abnahme |
|---|---|---|---|
| 1 Baseline/Runner | A09, A02 liefert Lastfixture | Reproduzierbare30-/90-Tage-Last, externe Peakmessung und maschinenlesbarer Ergebnisbericht | Drei frische Baselineläufe je maßgeblicher Last, vollständige Provenienz und Peaks; keine neue Implementierung vorher |
| 2 Speicherursachen | A11, A02 unterstützt | Heap-/Allocationprofil, Zustandsgröße, lebende Altstates, temporäre Kopien und fünf größte Retainer ermitteln | Topverbraucher in Bytes/Anteil belegt; dauerhaft gehaltene Daten von kurzlebigen Kopien getrennt; kein Leak ohne Nachweis behauptet |
| 3 Orchestrator-Kopien | A02, A11 reviewt | Gesamtrun-Kopien durch Kopien der tatsächlich geänderten Zweige ersetzen; unveränderte eingefrorene Teilbäume teilen | Alter Eingabestate bleibt unverändert; Ergebnis/Ereigniswerte wie Baseline; Fehlerrollback und Replay/TamperprüfungenPASS |
| 4 Fachmodul-Kopien | A02, A03 reviewt Finanzgrenzen | Markt-/Produkt-Historien und operative Zustandszweige gezielt kopieren; doppelte Kopie zwischen Run und Fachmodul vermeiden | Identische Aufträge, Kapazitäten, Bestände, Belege und Nichtmutation; keine Schema-/Buchungsregeländerung |
| 5 Temporäre Spitzen | A05, A03/A04 reviewen | UI-Projektionen, Save/Restore und Harness-Assertions: unnötige gleichzeitige Vollkopien/JSON-Zwischenstände entfernen; Objekte nach Nutzung freigeben | Export/Import und Fehlerfälle unverändert, Save-Restore-/mobile FunktionsprüfungenPASS; Export-/Import-Peak separat gemessen |
| 6 Mindestgate30% | A09 unabhängig, A12 Browser | Gleiche30-/90-Tage-Last gegen AP1; Regressionen und repräsentativer mobiler Tages-/Speicherpfad | Mindestens30% Peak-RSS-Reduktion im90Tagehauptfall;30Tagefall ohne RAMregression; gleiche Zustands-/Ereignis-/Finanzprojektionen, kein Funktionsverlust. CPUmehrverbrauch>10% als separater Konflikt vorlegen |
| 7 Optimalrunde60% | A02, A11/A04/A03 reviewen | Nur verbleibende gemessene Hauptretainer: wiederholte unveränderliche Vertrags-/Beleg-/ID-Daten imRAM einmal halten, Validierungsindizes kurzlebig/beschränkt halten; Persistenzwerte und Historie vollständig erhalten | Kleinster belegter Hotspot behoben; keine unbegrenzten Caches/keine Historienlöschung; Serialisierungs-/Eventformate unverändert. Falls Formatänderung nötig: separater Vorschlag und Nutzerfreigabe vor Umsetzung |
| 8 Optimalgate60%/Abschluss | A09 unabhängig, A12 Browser, A10 Paket | Erneute identische Messserie, finale semantische Prüfung und aktuelles Mobilpaket | Mindestens60% Peak-RSS-Reduktion nach gleicher Formel, aktuelle Hash-/Paketbelege und BrowserpfadPASS; sonst30%-Ergebnis behalten und konkrete weitere Teilaufgabe statt60%-Claim |

## Reihenfolge und Übergaben

AP1→AP2→AP3→AP4→AP5→AP6. Nach AP6 kann das Mindestziel abgeschlossen werden. AP7→AP8 bearbeitet das Optimalziel; zeigt AP6 bereits60%, AP7 entfällt und AP8 bestätigt das Ergebnis. Änderungen in denselben Dateien seriell; unabhängige Read-only-Reviews können parallel erfolgen. Ein Review übergibt nur Delta, Messwerte, semantischen Vergleich und konkreteFAIL-Fundstellen anA01. Keine künstlichen separaten jährlichen Läufe proAgent.

## Fachliche Grenzen

Alle bestehenden Kapazitäts-, Unterweisungs-, Vertrags-, Abnahme-, Material-, Rechnungs-, Receipt- und Finanzgrenzen behalten dieselben Werte/Folgen. Alte Inputs müssen unverändert bleiben; geteilte Teilbäume dürfen nicht mutiert werden. Keine bloße Abschaltung vollständiger Import-/Restore-/Abschlussvalidierung, keine reduzierte Auftragslast oder gelöschte Auditnachweise als RAM-Erfolg. Canonical State-/Event-/Finance-Ergebnisse müssen zwischenBaseline/Kandidat identisch sein; Referenzidentität darf sich ändern. Falls eine Optimierung eine neue Persistenz-/Schemaentscheidung erfordert, ist sie vor Umsetzung gesondert vorzulegen.

## Evidenz und Unsicherheit

Statischer Scan des aktuellenV3:91clone()-Vorkommen Orchestrator,63Produkt,20Markt,13Finance; UI19structuredClone()-Vorkommen. Diese Zahlen umfassen Definitionen/Teilkopiaufrufe und sind KEINE Runtimeaufrufzahlen oder RAManteile. Mehrere Module kopieren komplette States; Eventpayload und Resultate werden teils zusätzlich gehalten. Das begründet AP2–5, aber keine additive Einsparprognose. Die bereits umgesetzten Suchindizes haben keinen vergleichbaren30%-RAM-Nachweis erbracht; Indexoptimierung allein ist daher kein belastbarer Weg zum Ziel.

Autor/Ausführung/Planreview:A01. Mitwirkende:keine in diesem Auftrag. UnabhängigeQA/Browser-/Performanceausführung:nicht ausgeführt. Kein neues Produktrecht/Schema/Finanzmutation. CP-0569 bindet diese Planungsanalyse; keine Änderungen an Spielcode oder Releaseartefakten.

## Messvertrag-Ergänzung v2 / CP-0573 (10.11.2026)

Nach v1-Peakstreuung90Tage6,68% wird die unveränderte Baseline mit getrenntem v2Runner wiederholt. Die v1-Tagesreihe fehlte wegen CRLF;v2 korrigiert nur diese Diagnoseinstrumentierung/Profil-Scope. Baseline und Kandidat müssen innerhalb des eigentlichen Vergleichs denselben v2Runnerhash/Seed/Zeitraum/Node/OS/Optionen tragen. Beide Ausgangsserien bleiben offen dokumentiert.

Falls die reproduzierte Peak-RSS-Streuung weiterhin5% übersteigt, gilt kein stilles stable-PASS. Nach A11Review ist zusätzlich ein strenger beobachteter Hüllennachweis zulässig: max(Kandidatenpeaks)<=0,70*min(Baselinepeaks) für30% bzw0,40*min(Baselinepeaks) für60%. Damit erfüllt jedes beobachtete Laufpaar die Quote. Ergebniskennung PASS_CONSERVATIVE_ENVELOPE;stable=false bleibt sichtbar. Kein statistischer Populations-/Konfidenzbeweis.30Tage mindestens konservativ keineRegression;90Tage maßgeblichesReduktionsgate. IdentischeSemantik/Provenienz,alleEinzelläufe,keineLast-/Prüfungsreduktion und CPUkonflikt>10% bleiben harte separateGates. Diese methodische Präzisierung ändert keineSpiel-/Finanzregel und lockert die Zielquote nicht.

## Abschluss CP-0586 (10.11.2026)

AP1–8 technisch abgeschlossen, A09 unabhängig PASS_OPTIMAL. Identische verbesserte V3-Prüfinstrumentierung auf beiden Seiten: 90-Tage-Peak-RAM −76,2324%, strenge beobachtete Hülle −76,1927%, CPU-Zeit −53,5554%; 30Tage ohneRegression, alle Serien stabil unter5%. Die alteV2-Quote38,23% bleibtseparat. Fach-/Kopier-/Finanz-/Buildreviews und tatsächlicher Browser-/Mobilgrößen-/Save-/Restorepfad bestanden. Physische iPhone-/iPad-RAMmessung nicht behauptet. Aktuelles gemeinsames Paket gebaut, lokale Änderungen nicht committet/gepusht. Vollständiger Bericht: [T-0127 Ergebnis](../qa/performance/t0127-ergebnisbericht.md).
