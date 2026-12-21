# Agent Preflight – WFWSimulation

Die verbindliche Regel steht in [AGENTS.md](../AGENTS.md) unter „Verbindlicher Preflight“. Diese Seite beschreibt ihre Durchführung und schafft keine zweite Lesepflicht.

## Vor jeder Bearbeitung

1. A01 nennt Goal, Ticket, Adressat, Start-/Zielprofil, Vorgänger-CP, maßgebliche Entscheidungen und Abhängigkeiten. Eine vom Nutzer bereits genannte Mindestschwelle wird übernommen; sonst schlägt A01 eine messbare Schwelle vor.
2. Der aktuelle Branch, HEAD, Arbeitsbaum und die Änderungen anderer Agenten werden geprüft. Vorhandene Änderungen bleiben erhalten.
3. Liegt ein aktueller A01-Preflight-Digest vor, werden seine SHA-256-Werte für `AGENTS.md`, `agents/agent-structure.md`, `agents/agent-rights-matrix.md`, `docs/agent-system/goals.md`, `ticket-board.md`, `collaboration-state.md` und `decision-log.md` geprüft. Bei unveränderten Hashes und unverändertem Ticketkontext darf die zuletzt gelesene Zusammenfassung wiederverwendet werden. Es ist kein erneutes Volltextlesen aller Dateien erforderlich.
4. Bei fehlendem oder abweichendem Digest sowie geändertem Goal, Ticket, Profil, Vorgänger-CP, Entscheidung oder Abhängigkeit werden die betroffenen Abschnitte vollständig neu gelesen. Die aktuelle Ticketbeschreibung, seit dem Digest geänderte Quellen und alle fachlich oder für Konflikte relevanten Stellen sind immer direkt zu lesen. Bei Unsicherheit gilt die Vollprüfung.
5. Tickets werden auf das aktive Master-/Second-Level-Goal gefiltert. Abgeschlossene Ziele und Tickets bleiben historische Quellen. Offene Entscheidungen, Blocker und die einschlägigen Fach-/Architekturunterlagen werden geprüft.
6. Vor dem ersten Schreibzugriff werden die Grenzen aus [Rechtematrix](agent-rights-matrix.md) und `AGENTS.md` geprüft. Der GitHub-Connector bleibt für dieses Projekt ausschließlich lesend; Remote-Schreibvorgänge erfolgen nur nach den dortigen Regeln über den lokalen Git-Workspace und GitHub Desktop.

## Checkpoints und Übergaben

Nach höchstens drei eigenständigen Arbeiten folgt ein dauerhafter Checkpoint. Bei Entscheidung, Architektur-/Goal-/Ticketänderung, wesentlichem Befund, Blocker oder neuer Abhängigkeit wird sofort dokumentiert. Abgeschlossene CP/MCP bleiben nach der bestätigten Analyse unveränderliche Historie; Ergänzungen erhalten eine neue ID.

Berichte und Rückfragen von Fachagenten gehen an A01. Der Kurzbericht nennt Status, Delta, Nachweise, nicht geprüften Umfang, Blocker und nächsten Adressaten. Ausführung, Fachreview, unabhängige A09-QA, Browser-/Gerätetest und Git-Prüfung werden getrennt ausgewiesen.
