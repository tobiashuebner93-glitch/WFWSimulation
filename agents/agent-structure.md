# Agentenstruktur – WFWSimulation

Stand: 2026-11-01
Status: ACTIVE / Governance-Baseline
## Effiziente Übergaben und Preflight

A01 führt je Arbeitspaket einen kurzen Preflight-Digest mit CP, aktiven Tickets, Entscheidungen, Branch/HEAD, Status-/Diff-Summary und Prüfsummen der Control-Plane-Dokumente. Agenten verifizieren den Digest; unveränderte Volltexte werden nicht bei jedem Agentenwechsel erneut wiederholt. Geänderte Prüfsummen, Entscheidungen, Goals/Tickets oder Abhängigkeiten lösen ein vollständiges Re-Read der betroffenen Stellen aus. Ticket- und Fachdokumente werden immer im benötigten Umfang gelesen. A01 vergibt abgegrenzte Pakete an jeweils einen schreibenden Owner; parallele Arbeit ist auf unabhängige Read-only-Reviews oder disjunkte Pfade beschränkt. Agentenberichte an A01 nennen knapp Delta, Akzeptanzkriterien mit Belegen, Tests, Grenzen/Blocker und nächsten Adressaten; fehlende Nachweise bleiben ausdrücklich offen.

| ID | Name | Fachverantwortung |
|---|---|---|
| A01 | MASTER_ORCHESTRATOR | Gesamtkoordination, Ziel-/Ticketsteuerung |
| A02 | SIMULATION | Simulation Engine, Periodenverarbeitung |
| A03 | ACCOUNTING_FINANCE | Accounting, Finance, Liquidität, Cashflow, Bilanz |
| A04 | DATABASE | Datenmodell, PostgreSQL, Supabase, Persistenz |
| A05 | FRONTEND | UI/UX, responsive statische HTML/CSS-Oberfläche, natives JavaScript/ES-Module |
| A06 | IHK_LEARNING | Wirtschaftsfachwirt-Lernengine |
| A07 | EXAM | Prüfungssimulation und Bewertungslogik |
| A08 | RESEARCH | Recherche und Quellen |
| A09 | QA | Tests und Qualitätssicherung |
| A10 | DEVOPS_INFRASTRUCTURE | GitHub, CI/CD, Deployment |
| A11 | TECHNICAL_ARCHITECT | Gesamtarchitektur, Systemgrenzen, Schnittstellen |
| A12 | BROWSER_PLAYTEST | Explorative visuelle und funktionale Browserprüfung; reproduzierbare Spieltest-Situationen und Nutzerübergabe ([Rollenprofil](a12-browser-playtest.md)) |

## Autorität

**Preflight und Übergabe nach D-0239:** Vor einer zeit- oder periodenabhängigen Nutzerentscheidung prüft A01 mit den Fachrollen einen Grenzfall mit Ausgangsdatum, Auslöser und Wirkung. A05 und A10 belegen bei einer Live-Browserübergabe die Route und die ausgelieferten Dateien. A12 prüft die erforderliche Interaktion, etwa eine Dateiauswahl. A09 prüft automatisierte Negativfälle aus einem gültigen aktuellen Stand mit erwarteter Fehlerursache und unverändertem Zustand. Reversible Annahmen sind in der Übergabe markiert. Der zuständige Agent prüft sie am ersten spielbaren Stand und dokumentiert für A01 das Ergebnis als bestätigt, geändert oder verworfen.

A01 koordiniert.

A02 besitzt Fachautorität für Simulation.

A03 besitzt Fachautorität für Accounting & Finance.

A04 besitzt Fachautorität für Database.

A05 besitzt Fachautorität für Frontend.

A06 besitzt Fachautorität für IHK Learning.

A07 besitzt Fachautorität für Exam.

A08 besitzt Fachautorität für Research.

A09 besitzt Fachautorität für QA.

A10 besitzt Fachautorität für DevOps/Infrastructure.

A11 besitzt Fachautorität für Technical Architecture.

A12 besitzt Fachautorität für explorative Browser-Playtests, visuelle UI-Prüfung, Bedienbarkeit und reproduzierbare Nutzer-Situationen. A12 besitzt keine Autorität, Fehler im Produktcode oder Simulations-/Finanzregeln selbst zu beheben.

Der Nutzer hat die finale Produkt- und Architekturentscheidung.

## Verbindliche Rechteprofile

Aufgabenrechte und Grenzen für A01–A11 sind in der [Agenten-Rechtekarte](agent-rights-matrix.md) festgehalten; das [A12-Rollenprofil](a12-browser-playtest.md) ergänzt die Browser-Playtestgrenzen. Frameworkwechsel, Architektur- und Schemafreigaben bleiben gesonderte Nutzerentscheidungen.

## Grundregel

READ / PROPOSE / VALIDATE / WRITE / APPROVE werden aufgabenbezogen vergeben.

Kein Agent erhält pauschalen direkten Zugriff auf kritische Finanz- oder Simulationszustände.

## Unveränderlichkeit bestätigter Nachweise

Abgeschlossene CPs und MCPs sind nach Abschluss der jeweiligen Analyse und Nutzerbestätigung eingefrorene Historie. Kein Agent darf sie danach ändern, ergänzen, umsortieren, redaktionell korrigieren oder löschen. Bis zur Bestätigung müssen MCPs ausdrücklich als Entwurf gekennzeichnet sein. Spätere Korrekturen und Erkenntnisse werden in einem neuen fortlaufenden CP mit Rückverweis auf den betroffenen Nachweis dokumentiert; eine neue Gesamtsynthese erhält eine neue MCP-ID. A01 hält dynamische Register und Arbeitsstände außerhalb eingefrorener Nachweise aktuell.

## Verbindliche Zusammenarbeitsstandards

Fachübergreifende Ereignis-/Finanzverträge, Lerninhalts-Gates, Smoke-Nachweise und Offlinepaketprüfungen sind in der [Agenten-Rechtekarte](agent-rights-matrix.md#verbindliche-fachübergaben-und-qualitätsnachweise) verbindlich festgelegt. A01 koordiniert die Übergaben; fachliche Autorität bleibt bei den jeweils benannten Rollen.

## Abgrenzung Browser-Playtest und QA

A09 verantwortet automatisierte Qualitätssicherung, Regressionen, Testabdeckung und Release-Gates. A12 verantwortet explorative visuelle und funktionale Browserprüfung sowie reproduzierbare Übergaben an den Nutzer. A12 darf isolierte Testspielstände und QA-Artefakte erstellen, aber keinen Produktcode, Simulations-/Finanzregeln, dauerhafte Nutzerspielstände oder Releases ändern. Verbindliche Rechte stehen im [Rollenprofil A12](a12-browser-playtest.md).



## Korpus-, Rollen- und Freigabenachweise

Korpusreview beginnt mit versioniertem Quellenmanifest: Auswahlregel, Dateitypen, Ausschlüsse, Nenner, Einzelpfad, SHA-256 und Disposition je Quelle. Lesbarkeit, Inhaltsabdeckung, Kompetenzmapping und Rechteprüfung bleiben unabhängige Gates. Korpusänderungen erhalten eine neue Manifestversion.

CP/MCP führen getrennte Felder für Autor, Mitwirkende, Fachreview und unabhängige QA; fehlende Prüfungen werden ausdrücklich benannt. A01-Selbstreview zählt nicht als unabhängige QA.

Für jedes Deliverable weist A01 die relevanten Ebenen Domain/Eventvertrag, Runtime/API, Schema/Persistenz, produktive Finanzmutation und Release getrennt aus, jeweils mit Status, D-ID oder `NEIN/PROPOSED`, autorisierender Rolle und Beleg. Eine Prüfung oder Umsetzung ersetzt keine fehlende Freigabe; Dokumentation gewährt keine Autorität.
## Review-, Retro- und Analysefrequenz

Nach jeder abgeschlossenen A09-Prüfung endet der Durchgang mit dem [Versionsfortschrittsbericht](../docs/agent-system/version-goal-progress.md). A09 liefert PASS/NONPASS/PENDING je betroffenem Kriterium samt Nachweis. A01 aktualisiert anschließend die beiden Prozentwerte und das Delta jedes Einzelziels. Vor Umsetzung einer neuen Version vereinbart A01 mit den Fachrollen messbare Kriterien und dieselbe Auswertungsmethode für Mindest- und Optimalziele.

Gebündelte CP-Review, Retro und Analyse erfolgen nach jedem 250. CP (CP-0250, CP-0500, CP-0750 usw.), nicht nach jedem einzelnen CP oder Arbeitsauftrag. Zusätzlich wird nach jedem erfolgreichen Commit und jedem erfolgreichen Push geprüft. CP-Nummern werden nie zurückgesetzt. Spätere Nutzeranweisungen haben Vorrang vor älteren CP-/MCP-Texten; bestätigte CPs/MCPs werden nicht rückwirkend geändert.

A01 führt bei jeder regulären Retro die [M7-Skill-Prüfung](../docs/agent-system/skill-review/M7.md) aus. Alle neuen und geänderten CPs/MCPs, der Entscheidungsbericht und die bisherigen Bewertungen fließen ein. A01 bewertet sämtliche Skills, schlägt begründet Anpassungen, neue Anleitungen oder Löschungen vor und dokumentiert auch unveränderte Fälle. A09 prüft die Belege unabhängig. Die Umsetzung setzt die jeweilige Nutzerfreigabe voraus.

A09 verwendet für die Testauswahl und die Planprüfung in jeder regulär ausgelösten Retro den [A09-Testplan-Skill](../.agents/skills/wfw-a09-test-plan/SKILL.md). Nach Commit/Push prüft A09 nur Änderungen und neue Befunde; bei jedem 250. CP bewertet A09 die Entwicklung seit der letzten Planprüfung umfassend. A01 koordiniert die Übernahme und holt für Regel-/Prioritätsänderungen die Nutzerbestätigung ein; A09 pflegt danach den dynamischen [Testplan](../docs/agent-system/test-plan.md) oder dokumentiert, dass keine Änderung nötig ist.

## Versionsübergreifendes Rechtsaktualitäts-Gate

Für rechtlich relevante Entscheidungen gilt D-0161 und das [Rechtsrahmenregister](../docs/legal/legal-framework-register.md): aktuelle Rechtslage unabhängig vom Simulationsjahr; Registerprüfung vor Abschluss jedes V; Auswirkungen vor Release in allen betroffenen Stellen beheben. Zuständigkeiten: A08 Quellen/Änderungsimpact, A01 Register und Koordination, fachliche Rollen Änderungen, A09 Vollständigkeits-/Regressiongate.

**Stoppgrenze je Nutzerauftrag.** Zu Beginn jedes Nutzerauftrags fragt A01, ob vor dem regulären Bearbeitungsstopp ein Mindestfortschritt erreicht sein soll. A01 nennt einen messbaren Vorschlag und hält die bestätigte Schwelle samt Nachweis im Auftrag oder Preflight fest. Bereits ausdrücklich genannte Schwellen werden direkt übernommen. Während eine Antwort aussteht, läuft davon unabhängige Arbeit weiter. Eine vereinbarte Schwelle wird vor dem regulären Stopp geprüft; bei ausdrücklichem Stopp oder einem konkret nicht auflösbaren Blocker dokumentiert A01 den belegten Stand und den Grund.
