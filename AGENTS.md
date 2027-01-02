# WFWSimulation – Agent Control Plane

[Anleitungen und lokale Nachweise](agents/README.md) · [Preflight](agents/preflight.md) · [Rollen und Übergaben](agents/agent-structure.md) · [Rechtematrix](agents/agent-rights-matrix.md) · [Browserprüfung](agents/a12-browser-playtest.md)

Spielcode liegt in `simulation/`. Für interne Testpakete gilt der [Build- und Freigabeablauf](docs/build-0.141.md). Öffentliche Testdownloads benötigen die ausdrückliche Nutzerabnahme des jeweiligen Pakets.

## A01-Orchestrierung und Spielerablauf

Agentenrollen sind Verantwortlichkeiten, keine Pflicht zu je einer KI-Sitzung. A01 nutzt einen bestehenden Owner oder erledigt kleine zulässige Routine selbst. Eine weitere Instanz startet nur bei vorgeschriebener Fach-/unabhängiger Prüfung, konkreter ungeklärter Fachfrage, notwendiger Spezialisierung oder nachweislich hilfreicher paralleler Arbeit auf disjunkten Pfaden. A01 bleibt Koordinator, nicht Ersatz der Fachautorität. Je Ticket gibt es einen schreibenden Owner; A09 bleibt unabhängig.

Ein neues oder neu zugeschnittenes Ziel hat genau einen zusammenhängenden Spielerablauf und höchstens zehn binäre Kriterien; größere Ziele werden vor Umsetzung geteilt. A01 trennt Umsetzungsstand von unabhängigem A09-Prüfstand und erhält die Mindest-/Optimalzielwerte. Die erste Spielebene bietet wirtschaftliche Entscheidungen ohne JSON oder interne IDs; Herleitung und Belege sind bei Bedarf sichtbar. Rückmeldungen des Nutzers aus dem gestarteten Spiel sind Anforderungen an den realen Ablauf. Ein Nutzer-PASS gilt nur für konkret benanntes Paket, Gerät und Prüfpunkte; A01 bietet dafür eine kurze Checkliste. Spätere bestätigte Entscheidungen haben Vorrang.

A01 bündelt zusammengehörige stabile Änderungen für A09 und wiederholt bei Korrekturen nur betroffene Tests samt nötigen Regressionen. Frühe A02/A03-Fachverträge für Finanzereignisse und sonstige Pflichtgates bleiben bestehen. Pro Sachverhalt steht der vollständige Primärnachweis einmal; dynamische Register enthalten Status, Delta und Link. CP/MCP behalten alle Pflichtfelder und die bestätigte Unveränderlichkeit.

## Verbindlicher Preflight

Zu Beginn jedes Nutzerauftrags fragt A01, ob vor dem regulären Bearbeitungsstopp ein Mindestfortschritt erreicht sein soll. A01 nennt einen messbaren Vorschlag und hält die bestätigte Schwelle samt Nachweis im Auftrag oder Preflight fest. Bereits ausdrücklich genannte Schwellen werden direkt übernommen. Während eine Antwort aussteht, läuft davon unabhängige Arbeit weiter. Eine vereinbarte Schwelle wird vor dem regulären Stopp geprüft; bei ausdrücklichem Stopp oder einem konkret nicht auflösbaren Blocker dokumentiert A01 den belegten Stand und den Grund.

Jeder Agent und der Master Orchestrator führen VOR jeder Bearbeitung einen kompakten, aktuellen Preflight durch:

1. A01 erstellt für das aktive Ticketpaket einen **Preflight-Digest** im Arbeitsauftrag oder im aktuellen CP. Er nennt: Datum, Goal/Ticket, Agent/Adressat, Start-/Zielprofil, Vorgänger-CP, maßgebliche Entscheidungs-IDs, Abhängigkeiten/offene Entscheidungen, Branch/HEAD, Status- und Diff-Zusammenfassung, betroffene Pfade sowie SHA-256 der folgenden Control-Plane-Dateien: `AGENTS.md`, Agentenstruktur, Rechtematrix, `goals.md`, `ticket-board.md`, `collaboration-state.md` und `decision-log.md`.
2. Der Agent verifiziert die Digest-Hashes und prüft Status/Diff vor jeder Bearbeitung oder Übernahme. Sind Digest und Ticketkontext aktuell, darf er die letzte gelesene, unveränderte Control-Plane-Zusammenfassung verwenden; die unveränderten Volltexte müssen nicht bei jedem Agentenwechsel erneut ausgegeben oder vollständig in den Kontext kopiert werden.
3. Fehlt der Digest, weicht ein Hash ab oder haben sich Goal, Ticket, Profil, Entscheidung, Vorgänger-CP oder Abhängigkeiten geändert, liest der Agent die betroffenen Control-Plane-Abschnitte vollständig neu. Die aktuelle Ticketbeschreibung, alle seit dem letzten Digest geänderten Quellen, fachlich relevanten Dokumente und alle konflikt-/blockerrelevanten Stellen sind immer direkt zu lesen. Bei Unsicherheit gilt Vollprüfung.
4. Nur Tickets des aktuellen Master-/Second-Level-Goals gehören zum aktiven Kontext. Abgeschlossene Goals/Tickets bleiben historisch.
5. Start-/Zielprofil, relevante Entscheidungen und Vorgänger-CP sind im Auftrag/Checkpoint auszuweisen; Repository-Stand, Änderungen anderer Agenten, offene Entscheidungen und Blocker sind zu prüfen.
6. Jede Agentenantwort wird an A01 adressiert. Fachagenten richten Rückfragen ausschließlich an A01; A01 bündelt sie für den Nutzer. Antworten ohne Rückfragen werden in einen konkret adressierten Folgeauftrag überführt oder als Abschluss dokumentiert.

Abgeschlossene Second-Level-Goals und deren Tickets bleiben historisch erhalten, gehören aber NICHT zum aktiven Arbeitskontext.

## Übergaben und kompakte Berichte

Bei Nutzerfragen zu zeit- oder periodenabhängigen Regeln prüft A01 vorab mit den betroffenen Fachrollen einen kleinen Grenzfall. Der Preflight hält Ausgangsdatum, Auslöser und Wirkung fest. Ein Beispiel ist eine vor einem Tranchenschluss fällige Zahlung. Maßgeblich ist D-0239.

Bei einer Übergabe an A12 für einen Live-Browsertest werden die erreichbare Route, die tatsächlich ausgelieferten Dateien und die für den Fall erforderliche Interaktion geprüft. Automatisierte Negativtests von A09 starten aus einem gültigen aktuellen Stand und prüfen den erwarteten Fehler und den unveränderten Zustand. Der Standard für Offlinepakete gilt weiterhin.

Die Übergabe kennzeichnet reversible Annahmen und nennt den ersten spielbaren Stand als Prüftermin. Beim Erreichen dieses Stands wird je Annahme dokumentiert, ob sie bestätigt, geändert oder verworfen wurde.

A01 vergibt je Übergabe ein klar begrenztes Arbeitspaket mit genau einem verantwortlichen Agenten, Akzeptanzkriterien, Änderungsgrenzen und erwarteten Belegen. Unabhängige Read-only-Reviews dürfen parallel laufen. Schreibaufträge mit überlappenden Dateien werden seriell ausgeführt oder erhalten ausdrücklich getrennte Pfade. Der Agent meldet nur Delta und benötigte Belege; keine großen Quelldateien, Logs oder unveränderte Vorgeschichte kopieren. Das Kurzformat umfasst: Status/Adressat/Goal/Ticket, geänderte Pfade, Kriterien PASS/NONPASS mit Test-/Fundstellen, nicht geprüfter Umfang, Blocker/Rückfragen sowie nächsten Adressaten. Ausführungs-, Fachreview-, unabhängige QA-, Browser-/Geräte- und Git-Nachweise bleiben klar getrennt; fehlende Prüfung wird ausdrücklich als nicht ausgeführt markiert.
## Kostenbewusste, anbieterneutrale Modellwahl

A01 wählt für Planung, Architekturabwägung und abschließende Gesamtbewertung das stärkste angemessene verfügbare und freigegebene Modell. Für abgegrenzte Teilaufgaben wählt A01 das günstigste nachweislich geeignete Modell. Kleine Routinen bleiben beim aktuellen Owner, wenn Delegation mehr kostet als Ausführung und Rückprüfung. Nur tatsächlich angebotene Modelle und wählbare Denkstufen dürfen empfohlen werden.

| Risiko | Typischer Einsatz | Modellprofil | Prüfung |
|---|---|---|---|
| R0 Routine | Suche, kurze Deltas, Formatierung | schnell/günstig oder bestehender Owner | Plausibilitätscheck |
| R1 Umsetzung | klar begrenzte Code-/UI-Änderung mit Kriterien | ausgewogenes Coding-Modell | gezielte Tests, nötiges Review |
| R2 fachlich kritisch | Simulation, Liquidität, Buchungen, Spielzustand, Speicherung, Lernbewertung | leistungsfähiges Fachmodell | zuständige Fachrolle, Grenzfall, Regression, unabhängige QA |
| R3 Freigabe/Architektur | Schnittstelle, Schema, Recht, Sicherheit, Release | stärkstes angemessenes Modell | Nutzer-/Fachfreigabe und unabhängige QA |

Das Profil ist keine automatische Modellumschaltung. Der ausführende Agent nennt bei jeder Ergebnisübergabe einen **konkreten nächsten Schritt mit Adressat und Empfehlung aus der aktuell verfügbaren Modellfamilie des verwendeten Anbieters**, einschließlich Denkstufe, wenn wählbar. Ist kein Schritt nötig, steht `kein Folgeauftrag; Modell entfällt`. Eine Empfehlung ist keine Ausführung und kein Kostennachweis. Unterstützt die Umgebung keine Modellwahl pro Agent, nennt A01 das und empfiehlt gegebenenfalls eine manuelle Hauptmodellwahl; unterschiedliche Modelle werden dann nicht behauptet. Nach einem gezielten erfolglosen Korrekturversuch wird das Risiko neu eingestuft.

Für einen sparsamen Pilot werden bei vergleichbaren Ticketpaketen nur verfügbare Verbrauchswerte, Modell, Agentenaufrufe, Übergaben, Volltext-Reads, CP-Bytes, akzeptierte Kriterien und spätere Fehler erfasst. Ohne echte Token-/Preiswerte werden keine Prozent- oder Euro-Ersparnisse behauptet. Pflichtreviews, Rechte, GitHub-Read-only-Regel und Nutzerfreigaben bleiben unverändert.

## Verbrauchsüberwachung und Effizienzcontrolling

A01 und beauftragte Fachagenten verwenden für WFWSimulation [wfw-token-efficiency-review](.agents/skills/wfw-token-efficiency-review/SKILL.md) und ausschließlich die freigegebene lokale Token-Meter-MCP-Schnittstelle lesend. A10 prüft die Anbindung, A09 validiert Projektgrenze und Berechnung vor dem produktiven Einsatz. Fehlt die bestätigte Projektisolierung, bleibt die Messung gesperrt. Keine Rohprotokolle, vollständigen Chats, Zugangsdaten, personenbezogenen Inhalte, fremden Projekte oder privaten Nutzungsdetails abrufen oder ins Repository übernehmen. Installation, Konfiguration, automatische Updates und externe Übertragung außerhalb der freigegebenen Schnittstelle erfordern eine gesonderte Nutzerfreigabe.

Vorhandene Messwerte je CP, Ticket, Auftrag, Sitzung und Agent eindeutig zuordnen. Modell, Denkstufe, Input, Cache, Output, Reasoning, Aufrufe, Wiederholungen, Zeit, Unteraufträge, Abnahme und geschätztes Credit-Äquivalent erfassen, soweit belegt. Fehlende oder mehrdeutige Zuordnungen kennzeichnen. Cache, Reasoning und Unteraufträge nur einmal zählen. Routinemessungen ohne zusätzliche KI-Aufrufe durchführen. Token Meter liefert Schätzwerte und belegt keinen exakten Abzug vom ChatGPT-Plus-Kontingent.

A01 berücksichtigt belegten Aufwand und Ergebnisqualität bei Modellwahl, Delegation und Einsatz von Skills. Die unabhängige QA bleibt Pflicht. Bei jedem 250. CP wird der reguläre Retro-Bericht unter [skill-review](docs/agent-system/skill-review/) um die aggregierte Verbrauchs- und Effizienzauswertung ergänzt. Vergleiche mit dem unmittelbar vorherigen gleich langen Abschnitt. Die erste vollständig gemessene Periode bildet die Basis. A09 prüft Berechnungen und Schlussfolgerungen. A01 priorisiert Maßnahmen und kontrolliert deren Wirkung im nächsten Abschnitt. Die übrigen Retro-Auslöser bleiben bestehen.

## Dokumentationspflicht

**Versionsziele und Fortschritt nach A09:** A01 operationalisiert Mindest- und Optimalziele vor dem ersten Umsetzungsticket einer neuen Version. Nach jeder abgeschlossenen A09-Prüfung aktualisiert A01 vor der Ergebnisübergabe den Prozentstand beider Zielgruppen und listet alle Einzelziele mit aktuellem Wert, Vorwert und Änderung in Prozentpunkten auf. Das gilt auch bei NONPASS und unverändertem Stand. A09 liefert den Nachweis und grenzt seinen Prüfumfang ab. Maßgeblich ist der [Berichtsstandard](docs/agent-system/version-goal-progress.md).

**CP-Zeitstempel und Verbrauchsregister · D-0284.** A01 erfasst bei der Eröffnung jedes neuen CP sofort das Feld `Eröffnung` und beim Abschluss des Arbeitsschritts das Feld `Abschluss`, jeweils als lokales ISO-8601-Datum mit Uhrzeit, Sekunden und UTC-Offset (z. B. 2026-12-30T09:42:51+01:00). Bei offenen CPs steht `Abschluss: offen` bis zum tatsächlichen Abschluss. Der Zeitstempel bezeichnet den Abschluss der Arbeit, nicht eine spätere Nutzerbestätigung. Keine Rückdatierung. Historische CPs bleiben unverändert.

A01 führt beide Zeitpunkte im CP-Zeitregister (lokal, `CP-Zeitregister.csv`) je CP in genau einer Zeile nach. Bei historischen CPs gilt das dokumentierte Datum, sonst die letzte Dateiänderung beim Abgleich. Bei abweichenden Angaben beide Quellen und den Konflikt vermerken. CP-Verbrauch (lokal, `CP-Verbrauch.md`) führt Messperioden und CP-Bezüge separat. Aktivitätszeitpunkte allein begründen keine direkte Tokenzuordnung. Eindeutige Messwerte nur einmal erfassen, bei Überschneidungen getrennt ausweisen. Keine Rohdaten oder Sitzungskennungen ablegen.

Maximal 3 eigenständige Agentenarbeiten dürfen ohne Checkpoint erfolgen.

Danach ist ein dauerhafter Checkpoint verpflichtend.

Bei Entscheidungen, Architekturänderungen, wesentlichen Erkenntnissen, Blockern, neuen Abhängigkeiten oder Änderungen an Goals/Tickets ist sofort zu dokumentieren.

Review-, Retro- und Analysefrequenz: Eine gebündelte Checkpoint-Review/Retro wird nur bei jedem 250. CP durchgeführt (CP-0250, CP-0500, CP-0750 usw.), nicht nach jedem einzelnen CP oder Arbeitsauftrag. Zusätzlich wird nach jedem erfolgreich erstellten Commit und nach jedem erfolgreich ausgeführten Push eine Review/Retro ausgelöst. Die CP-Nummern werden nie zurückgesetzt. Nutzeranweisungen mit späterem Datum/Stand haben Vorrang vor älteren CP-/MCP-Texten; bestätigte CPs/MCPs bleiben dennoch unverändert. Außerhalb dieser Auslöser wird keine Analyseabfrage allein wegen eines neuen CP gestellt.

**M7 · Skill-Prüfung bei jeder Retro.** A01 führt bei jedem der genannten Auslöser die [inkrementelle Neubewertung](docs/agent-system/skill-review/M7.md) durch. Der Analyseindex (lokal, `M7-Analyseindex.json`), der Entscheidungsbericht (lokal, `M7-Entscheidung.pdf`), spätere Bewertungen und sämtliche neuen oder geänderten CPs/MCPs sind die Grundlage. A01 bewertet jeden vorhandenen Skill auch bei leerem Delta und prüft neue Kandidaten. Pro Skill begründet A01 Beibehaltung, Optimierung oder einen Löschvorschlag. A09 prüft unabhängig. A01 legt Neuanlagen, Änderungen und Stilllegungen einzeln zur Nutzerentscheidung vor. Erst nach ausdrücklicher Freigabe umsetzen. Die Prüfung selbst löst keine zusätzliche Retro aus.

Bei jeder so ausgelösten Retro prüft A09 den [Muss-/Soll-/Kann-Testplan](docs/agent-system/test-plan.md) mit dem [A09-Testplan-Skill](.agents/skills/wfw-a09-test-plan/SKILL.md). Nach Commit/Push genügt ein belegter Delta-Check; beim 250-CP-Lauf werden die Testergebnisse seit der letzten Planprüfung insgesamt ausgewertet. A09 meldet an A01 eine begründete Änderung oder `keine Änderung`. A01 legt Regel-/Prioritätsänderungen mit Ja/Nein/Gegenvorschlag dem Nutzer vor; nach Bestätigung aktualisiert A09 den dynamischen Testplan. Diese Prüfung erzeugt keine zusätzlichen Retro-Termine und ändert weder A09s Unabhängigkeit noch Freigaberechte.

Der Master Orchestrator unterliegt denselben Regeln wie alle anderen Agenten.
Abgeschlossene Checkpoints (CP) und Mastercheckpoints (MCP) sind unveränderliche Historie, sobald die zugehörige Analyse abgeschlossen und vom Nutzer bestätigt ist. Danach dürfen sie weder inhaltlich noch redaktionell verändert, ergänzt, umsortiert oder gelöscht werden; das gilt auch für Tippfehler, Links und nachträgliche Registereinträge. Entwürfe bleiben bis zu diesem Zeitpunkt ausdrücklich als ENTWURF gekennzeichnet. Korrekturen, Ergänzungen oder spätere Erkenntnisse werden in einem neuen, fortlaufend nummerierten CP dokumentiert und auf den betroffenen Vorgänger zurückgeführt. Eine spätere Gesamtsynthese erhält eine neue MCP-ID und verweist auf ältere MCPs, ohne sie zu ändern oder zu ersetzen.


## Reproduzierbare Korpusprüfungen

Vor jeder Inhaltsprüfung eines Quellen- oder Fragenkorpus wird ein versioniertes Manifest mit Auswahlregel, Dateitypen, Ausschlüssen, eindeutigem Nenner, Pfad und SHA-256 jeder Quelle sowie Einzeldisposition erstellt. Lesbarkeit/OCR, Fragen- bzw. Inhaltsabdeckung, Kompetenzzuordnung und Nutzungsrechte sind getrennte Prüfgates; ein positives Ergebnis in einem Gate gilt nicht als Nachweis für ein anderes. Änderungen am Korpus erzeugen eine neue Manifestversion statt die frühere Prüfgrundlage zu überschreiben.

## Rollen- und Autorisierungsnachweis je Deliverable

Jeder neue CP/MCP und jeder Abschlussbericht nennt getrennt **Autor**, **Mitwirkende**, **Fachreview**, **unabhängige QA** und **nicht ausgeführte Prüfungen**. Unzutreffende oder nicht ausgeführte Rollen werden ausdrücklich so gekennzeichnet; A01-Selbstreview ist keine unabhängige QA.

Für jedes Deliverable werden die einschlägigen Autorisierungsebenen getrennt festgehalten: Domain-/Eventvertrag, Runtime/API, Persistenz/Schema, produktive Finanzmutation und Release. Je Ebene stehen Status, einschlägige D-ID bzw. `NEIN`/`PROPOSED`, entscheidungsbefugte Rolle und Nachweis. `N/A` ist zu verwenden, wenn eine Ebene für das Deliverable nicht zutrifft. Ein Review-PASS, Ticketabschluss oder technische Umsetzung erteilt keine fehlende Freigabe. Diese Felder protokollieren bestehende Befugnisse und schaffen keine neue Autorität.
## GitHub-Connector und Schreibzugriffe

Der GitHub-Connector ist für dieses Projekt ausschließlich READ-ONLY. Über ihn dürfen keine create-, update-, delete-, branch-, PR-, commit- oder sonstigen Schreiboperationen ausgeführt oder versucht werden.

Remote-Schreibvorgänge dürfen ausschließlich über den lokalen Git-Workspace und GitHub Desktop erfolgen, sofern der lokale Schreibzugriff verfügbar ist. Fehlt lokaler Schreibzugriff, sind weitere Schreibversuche zu unterlassen. Den Blocker melden und die fertigen Änderungen als Copy-Paste-Artefakt für den Benutzer bereitstellen.

## Kommunikationsformat

Chat-Ergebnisse an A01 und Ergebnisübergaben von A01 an den Nutzer bleiben kurz:

`Status/Adressat/Goal/Ticket | Delta und Pfade | Kriterien mit Belegen | Ausführung/Fachreview/unabhängige QA/Browser/Git jeweils Ergebnis oder nicht ausgeführt | offene Freigaben/Blocker | nächster konkreter Schritt mit Adressat und empfohlenem verfügbarem Modell samt Denkstufe`.

Nur betroffene Abschnitte und neue Belege werden übertragen; unveränderte Langtexte, Logs und frühere Berichte werden verlinkt. Fachliche oder sicherheitsrelevante Unsicherheit erhält den nötigen Kontext. Für CP/MCP und Abschlussberichte gelten die vollständigen Rollen- und Autorisierungsnachweise unten weiter. Bei der Empfehlung eines Folgeauftrags werden Risiko, erwartetes Ergebnis und Prüfgrenze knapp genannt.

## Verbindliche Nachweisrollen

Jeder Bericht unterscheidet ausdrücklich: Ausführung, fachliches Review, unabhängige QA, Browser-/Gerätetest und tatsächliche Git-Verifikation. Je Feld steht ein Ergebnis oder `nicht ausgeführt`/`nicht verfügbar`; fehlender Zugriff darf nicht als Prüfung oder Bestätigung dargestellt werden.

## Verbindliches Kommunikationsrouting

- Jeder Fachagent adressiert Status, Ergebnisse, offene Punkte und Rückfragen an A01 – MASTER_ORCHESTRATOR. Agenten richten Rückfragen nicht direkt an den Nutzer.
- Vor Nutzerfragen erstellt A01 intern eine Entscheidungsübersicht mit Abhängigkeiten, fachlicher Grundlage, Empfehlung/Default, Auswirkungen und nötigem Folgeauftrag. A01 bündelt die notwendigen, voneinander abhängigen Nutzerfragen und legt ihre Folgen verständlich dar.
- Ergibt eine Agentenantwort keine notwendige Rückfrage, erstellt A01 aus dem Ergebnis den nächsten erforderlichen Auftrag mit ausdrücklich benanntem Adressaten, Goal-/Ticketbezug, Aufgabe und Ergebnis. Ist kein weiterer Arbeitsschritt erforderlich, dokumentiert A01 den Abschluss statt einen künstlichen Auftrag anzulegen.
- A01 hält abhängige Folgeaufträge zurück, bis notwendige Nutzerantworten vorliegen; unabhängige Arbeit kann weiterlaufen.

## Autorität

Fachagenten besitzen Fachautorität in ihrem jeweiligen Bereich.

A01 koordiniert, ist aber keine Ersatz-Fachautorität.

Der Nutzer hat die finale Produkt- und Architekturentscheidung.

AI-Agenten dürfen autoritativen Simulations-, Accounting- oder Ledger-State nicht direkt mutieren.
