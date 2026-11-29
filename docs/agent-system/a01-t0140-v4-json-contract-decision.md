# A01 – T-0140 Freigabe des V4-JSON-Spielstandvertrags

**Status:** Vertrag für eng begrenzte V4-Implementierung freigegeben; Funktion und Ticketabschluss noch nicht belegt.
**Adressat:** A04 – DATABASE
**Master Goal / Second-Level Goal:** MG-002 / SLG-002.2
**Tickets:** T-0140; Abhängigkeiten T-0139 und T-0136
**Entscheidung:** D-0195

## Freigabeumfang

A04 darf den Entwurf [a04-t0140-v4-json-save-restore-entwurf.md](../database/a04-t0140-v4-json-save-restore-entwurf.md) als isolierte V4-Browserfunktion implementieren. Gültig sind exakt `V4-RUN-SAVE-1`, `V4-RUN-1`, `v4-mro-profile-v1`, `a02.v4.mro.inflation-affine-monthly.v1` und `V4-FINANCE-1`; den SPI-Basket-ID-Wert muss das konkrete ausgewählte Profil liefern. Save ist nur vor dem ersten Simulationsschritt oder nach geschlossenem Tag erlaubt. `initialConditions` bleibt vom normalen Eventlog getrennt. Restore validiert streng und fail-closed; Importfehler dürfen den offenen Spielstand nicht verändern. V1–V3-Dateien werden klar abgewiesen, ohne Migration; V3-Code/Format bleibt unangetastet.

Die Hashbasis wird mit RFC 8785 JCS (`JCS-RFC8785`) und SHA-256 gebildet. Doppelte Eigenschaftsnamen sowie Daten außerhalb der RFC-8785/I-JSON-Eingabebedingungen müssen beim Import abgewiesen werden. Fingerprints sind keine Signatur und kein Anti-Cheat-Mechanismus.

## Grenze und Abnahmekriterien

Diese Freigabe umfasst lokale JSON-Dateien im V4-Browserprototyp und die gezielten Laufzeitregressionen für Export, Import, Replay, Korruption, unbekannte Versionen, falsche Basket-/Quellenbindung, doppelte/fehlende/umgeordnete Ereignisse, halbfertigen Tageszustand und Fehler ohne Veränderung des aktuellen Runs. Keine Datenbank, Tabellen, API, Cloud oder Synchronisierung; keine allgemeine Architekturfreigabe. Architektur V0.2 und ADR-001–008 bleiben `PROPOSED`.

A04 liefert Implementierung, Testausgabe und einen tatsächlich round-trip-fähigen Fixture-Spielstand. Danach A09 führt unabhängige Regressionen/Replay aus. Erst nach PASS kann T-0140 abgeschlossen werden. T-0139 und T-0136 bleiben bis zur Profilintegration und Finanz-/Monatsabstimmung offen.

## Beleg

A04 Entwurf und CP-0618 geprüft; bestehende lokale Änderungen im Checkout erhalten. RFC-8785-Befund: [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html). Keine Implementierung oder Tests durch diese A01-Entscheidung; keine Commit-/Push-Aktion.