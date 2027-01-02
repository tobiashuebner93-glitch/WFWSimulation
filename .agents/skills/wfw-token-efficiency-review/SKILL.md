---
name: wfw-token-efficiency-review
description: WFWSimulation-Verbrauch über die freigegebene lokale Token-Meter-MCP-Schnittstelle auswerten, Modellwahl und Delegation begründen und bei jedem 250. CP den Effizienzbericht für die Retro erstellen.
---

# Verbrauch und Effizienz im Projekt WFWSimulation

AGENTS.md, Preflight und Rechtematrix gelten. A01 koordiniert, A10 prüft den Zugang, A09 validiert unabhängig. Ergebnisse an A01.

## Zugriff vor der ersten Messung

1. Nur die freigegebene lokale MCP-Verbindung von Token Meter verwenden. Anhand der bereitgestellten Werkzeugbeschreibungen, capabilities und schema prüfen, ob der Abruf serverseitig auf WFWSimulation und die benötigten Zeiträume begrenzt werden kann. Nur projektbezogene Mess-, Laufzeit- und Leistungsdaten anfordern. Bei fehlender Verbindung, fehlendem Projektfilter oder unklarer Zuordnung abbrechen und die Lücke nennen. Keine globalen Abfragen mit nachträglicher Filterung.
2. A10 dokumentiert die verfügbaren Funktionen und ihre Grenzen. A09 prüft getrennt die Projektisolierung, Datenfelder und eine nachvollziehbare Stichprobe. Erst nach PASS produktiv auswerten. Keine Installation oder Konfiguration, keine Budgetänderung, keine Updates, keine Übermittlung außerhalb der freigegebenen Schnittstelle. Keine Ausweichlesung von Logs, Chatverläufen oder lokalen Datenspeichern.
3. Vorhandene Funktionen wie usage, stats und work_stats nur mit bestätigtem Projektfilter verwenden. Sitzungsauswertung nur für bereits zugeordnete Projektaufträge und ausschließlich mit notwendigen Messfeldern. Keine vollständigen Protokolle oder privaten Angaben. Keine zusätzlichen KI-Aufrufe allein zur routinemäßigen Erfassung.

## Zählung und Zuordnung

- Für jeden neuen CP die belegten Zeitpunkte für Eröffnung und Abschluss einschließlich UTC-Offset mit dem Zeitregister (lokal, `CP-Zeitregister.csv`) abgleichen. Im Verbrauchsbericht (lokal, `CP-Verbrauch.md`) Messzeitraum und Zeitquelle getrennt nennen. Letzte Aktivität ist kein Verbrauchsintervall. Tagesgleichheit nur als zeitlichen Hinweis vermerken. Bei fehlendem historischen Dokumentdatum den Änderungstag als Ersatz kennzeichnen. Keine historische Uhrzeit erfinden.

- CP, Ticket, Auftrags- und Sitzungs-ID sowie Rolle über belegte Zuordnung verbinden. Abschnittsübergreifende Sitzungen nur mit belegbaren Teilwerten aufteilen. Unklare Beträge separat ausweisen. Sitzungskennungen und Einzeldaten nur flüchtig verarbeiten. Ins Repository ausschließlich Aggregate ohne personenbezogene Merkmale, Rohdaten oder Zugangsdaten.
- Tatsächliches Modell, Denkstufe und Geschwindigkeit, Input, Cache, Output, Reasoning, Aufrufzahl, Wiederholungen, Bearbeitungszeit, Unteraufträge und Abnahme erfassen. Unbekannt bleibt unbekannt. Modellvorschläge und Rollen sind kein Beleg für die tatsächliche Modellausführung.
- Felder anhand des Schemas normalisieren. Enthält Input den Cache-Anteil, diesen für den ungekürzten Inputpreis abziehen. Ist Input bereits ohne Cache ausgewiesen, nicht nochmals abziehen. Reasoning nur zusätzlich zählen, falls es nicht im Output enthalten ist. Cache-Schreibvorgänge nach Tarif behandeln. Unteraufträge entweder einzeln oder in der Elternsumme zählen. Überlappende Laufzeiten für die verstrichene Zeit nicht addieren. Fehlende Semantik sperrt die betreffende Berechnung.
- Credits je Tarifzeitraum, Modell, Plan und Geschwindigkeit mit der [offiziellen Preistabelle](https://help.openai.com/en/articles/12642688-chatgpt-rate-card-for-plus-pro-and-business) schätzen. Je eine Million Token die Summe aus ungekürztem Input, Cache-Input und abrechenbarem Output jeweils mal ihrem Satz bilden und durch eine Million teilen. Tarifstand nennen, erst am Ende runden. Keine Umrechnung von API-Dollarwerten ohne belegte Grundlage. Schätzungen getrennt vom tatsächlichen Abo-Kontingent ausweisen.

## Bericht und Maßnahmen

Bei CP-0250, CP-0500 und jedem weiteren Vielfachen von 250 den Abschnitt vom Auslöser minus 249 bis einschließlich Auslöser auswerten. Für CP-0250 gilt „kein Vorabschnitt“. Danach die unmittelbar vorherigen 250 CPs als Vergleich verwenden. Fehlende CPs oder Messwerte nicht durch frühere oder spätere Aufträge ersetzen. Die erste vollständig erfasste Periode ist die Basis. Keine Trendbehauptung bei unzureichender Abdeckung.

Den aggregierten Bericht in docs/agent-system/skill-review/ als Effizienz-CP-NNNN.md ablegen und in der regulären Retro verlinken. Keine abgeschlossenen CPs oder MCPs ändern. Ausweisen:

- Messabdeckung mit Zähler und Nenner, Ausfälle, unklare Zuordnungen, Tarifstand und Vergleichbarkeit.
- Gesamtverbrauch sowie Verbrauch je erfolgreich abgenommenem CP und Ticket. Nur eindeutig zugeordnete Werte durch die entsprechende Anzahl eindeutiger Abnahmen teilen. Bei Nenner null kein Verhältnis berechnen.
- Token und geschätzte Credits je Modell, Agent und Aufgabentyp. Verstrichene Zeit, Fehlerquote mit definiertem Nenner, Wiederholungen und Nacharbeitsaufwand getrennt ausweisen.
- Bis zu fünf belegte vermeidbare Treiber nach Aufwand priorisieren. Modellwahl, Kontext, Fehlversuche, Übergaben und wiederholbare Abläufe prüfen. Je Maßnahme erwartete Einsparung oder fehlende Messgrundlage, Qualitätsrisiko und messbaren Erfolg angeben. Keine erfundenen Rangplätze.
- A09 prüft Summen, Überlappungen, Nenner und Schlussfolgerungen unabhängig. A01 entscheidet über Maßnahmen und überprüft deren Wirkung beim nächsten Vergleich. Unabhängige QA und Freigabegrenzen bleiben erhalten.
