# WFWSimulation – Agent Control Plane

[Preflight](agents/preflight.md) · [Master Agent](agents/Master%20Agent.md) · [Rollen und Übergaben](agents/agent-structure.md) · [Rechtematrix](agents/agent-rights-matrix.md) · [Browserprüfung](agents/a12-browser-playtest.md)

Spielcode liegt in `simulation/`. Für interne Testpakete gilt der [Build- und Freigabeablauf](docs/build-0.141.md). Öffentliche Testdownloads benötigen die ausdrückliche Nutzerabnahme des jeweiligen Pakets.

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
## Kostenbewusste Modellauswahl für die Projektentwicklung

A01 bleibt Master-Orchestrator. Für Planung, Architekturabwägung und die abschließende Gesamtbewertung soll A01 das stärkste im jeweiligen Chat verfügbare und freigegebene Modell verwenden. Der aktuell bestätigte Kandidat ist GPT-6.3 Astra (`gpt-6.3-astra`). Wenn der Hauptchat das Modell nur über seine Modellwahl ändern kann, bittet A01 den Nutzer darum und nennt bis dahin das tatsächlich aktive Modell. Ein Subagent ersetzt weder A01s Gesamtbewertung noch eine erforderliche Nutzerfreigabe.

Für klar abgegrenzte Teilaufgaben wählt A01 das günstigste verfügbare Profil, das die Akzeptanzkriterien zuverlässig erfüllt:

| Profil | Startmodell und Denkstufe | Einsatz |
|---|---|---|
| Routine | GPT-6 Luna (`gpt-6-luna`), niedrig | Dateisuche, Zusammenfassungen von Logs und einfache Dokumentation. Kleinstaufgaben erledigt A01 direkt, wenn Briefing, Ausführung und Rückprüfung zusammen mehr Aufwand verursachen als die Eigenbearbeitung. |
| Umsetzung | GPT-6.2 Sol (`gpt-6.2-sol`), mittel | Abgegrenzte Codeänderungen und Tests mit messbaren Kriterien, klaren Pfaden und nachvollziehbarem Ergebnis. |
| Fachreview | GPT-6.3 Astra (`gpt-6.3-astra`), mittel | Liquidität, Buchungen, Änderungen an Spielzustand oder Speicherung, Architekturfragen und widersprüchliche Testergebnisse. Nach einem gezielten Korrekturversuch ohne PASS eskaliert A01 dieselben offenen Kriterien an das nächststärkere geeignete Profil. |

Vor der Vergabe prüft A01 die tatsächlich angebotenen Modelle. Die Tabelle ist eine Startzuordnung. Bei einem nicht verfügbaren Modell verwendet A01 den nächstgeeigneten nachweislich verfügbaren Ersatz und kennzeichnet ihn. Der kompakte Auftrag nennt Profil, Akzeptanzkriterien, Änderungsgrenzen und Nachweis. Eine bewusste Modellwahl pro Auftrag wird nur als solche berichtet, wenn sie von der Laufzeit unterstützt und beim Start bestätigt wurde. Ohne diese Möglichkeit werden die Profile als Priorisierung mit dem verfügbaren Hauptmodell und gegebenenfalls echten, geerbten Subagenten verwendet. Dann sind unterschiedliche Modelle nicht garantiert. Lokal ausgeführte Fachrollen bleiben als Eigenprüfung gekennzeichnet.

A01 delegiert bei konkretem Nutzen oder vorgeschriebener unabhängiger Prüfung und übergibt den kleinsten ausreichenden Kontext. A09 bleibt unabhängig von Autor und Umsetzung, auch bei gleichem Modell. Preflight, Rechtematrix, Freigaben und GitHub-Read-only-Regel gelten in allen Profilen unverändert. Ohne Messung werden keine Einsparungen beim Codex-Kontingent behauptet. Die Regel betrifft nur die Projektentwicklung.

## Dokumentationspflicht

**Versionsziele und Fortschritt nach A09:** A01 operationalisiert Mindest- und Optimalziele vor dem ersten Umsetzungsticket einer neuen Version. Nach jeder abgeschlossenen A09-Prüfung aktualisiert A01 vor der Ergebnisübergabe den Prozentstand beider Zielgruppen und listet alle Einzelziele mit aktuellem Wert, Vorwert und Änderung in Prozentpunkten auf. Das gilt auch bei NONPASS und unverändertem Stand. A09 liefert den Nachweis und grenzt seinen Prüfumfang ab. Maßgeblich ist der [Berichtsstandard](docs/agent-system/version-goal-progress.md).

Maximal 3 eigenständige Agentenarbeiten dürfen ohne Checkpoint erfolgen.

Danach ist ein dauerhafter Checkpoint verpflichtend.

Bei Entscheidungen, Architekturänderungen, wesentlichen Erkenntnissen, Blockern, neuen Abhängigkeiten oder Änderungen an Goals/Tickets ist sofort zu dokumentieren.

Review-, Retro- und Analysefrequenz: Eine gebündelte Checkpoint-Review/Retro wird nur bei jedem 250. CP durchgeführt (CP-0250, CP-0500, CP-0750 usw.), nicht nach jedem einzelnen CP oder Arbeitsauftrag. Zusätzlich wird nach jedem erfolgreich erstellten Commit und nach jedem erfolgreich ausgeführten Push eine Review/Retro ausgelöst. Die CP-Nummern werden nie zurückgesetzt. Nutzeranweisungen mit späterem Datum/Stand haben Vorrang vor älteren CP-/MCP-Texten; bestätigte CPs/MCPs bleiben dennoch unverändert. Außerhalb dieser Auslöser wird keine Analyseabfrage allein wegen eines neuen CP gestellt.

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

STATUS:
ADRESSAT: A01 – MASTER_ORCHESTRATOR
AGENT:
MASTER GOAL:
SECOND-LEVEL GOAL:
RELEVANTE TICKETS:
AUFGABE:
KONTEXT:
DURCHGEFÜHRTE ARBEIT:
DATEIEN:
ENTSCHEIDUNGEN:
TESTS:
AUTOR:
MITWIRKENDE:
AUSGEFÜHRT VON:
FACHREVIEW:
UNABHÄNGIGE QA:
BROWSER-/GERÄTETEST:
GIT-VERIFIKATION:
OFFENE PUNKTE:
RÜCKFRAGEN AN A01:
BLOCKER:
NÄCHSTER SCHRITT:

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
