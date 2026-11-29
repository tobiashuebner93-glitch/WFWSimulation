# A01 – T-0140 Utility-Implementierung und Gate-Stand

**Status:** Utility/Fixture PASS; T-0140 Gesamtgate NONPASS wegen fehlender V4-Spielintegration.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A01 – MASTER_ORCHESTRATOR (Implementierung innerhalb D-0195)
**Goals/Tickets:** MG-002 / SLG-002.2 / V4 / T-0139 / T-0140 / T-0136
**Vorgänger:** CP-0620 (A04-Checkliste)

## Delta

Neu in `prototype/v4/`:
- `v4-run-save.js`: lokale JSON-Funktionen `createV4RunSaveEnvelope`/`restoreV4RunSave`, strikter Parser mit Duplicate-Key-Erkennung, JCS-RFC8785-kompatible Kanonisierung und SHA-256-Fingerprints, exakte Versions-/Basket-/Profil-/Finance-Bindung, synthetische SPI-Vorhistorie, Warm-start, Makromonatsformel und D-0191-Rate, Chronologie-/Kontiguitäts-/Eventprüfungen sowie Savegrenzen `before-start` und `after-day-close`.
- `v4-run-save-regressions.mjs`: Pre-Start- und Tagesabschluss-Roundtrip, wiederholter Restore, RFC-8785-Appendix-B- und UTF-16-Property-Order-Vektoren, Duplicate-Key/escaped Duplicate-Key, ungültige Trailer, unsicheres ganzzahliges JSON-Lexem, V1–V3/Versionsabweichungen, unbekannte Version-Keys, veränderte Hash-/Makro-/Finanzdaten, Eventlücken, Tageszustand, Basket und Finance-Verknüpfung.

Das Utility akzeptiert momentan ausschließlich Makromonatsereignisse. Andere Eventtypen werden fail-closed abgewiesen, da kein V4-Reducer/Run-State existiert. Es wird kein V3-Lauf als V4 gespeichert.

## Review und Grenzen

A04 CP-0620 lieferte die Abnahmecheckliste. A04-Re-Reviews bestätigten PASS für Utility-Prestart/Day-close-Roundtrip, idempotentes Restore, RFC-8785-Testvektoren, strikte JSON-Eingabe, Versions-Allowlist, Basket/Warm-start, Makrokontiguität und D-0191-Finanzbindung. A04 bestätigt Gesamt-NONPASS: kein V4-Run-State und keine V4-HTML/App importiert das Modul; aktive-Browser-Run-Atomizität kann deshalb nicht geprüft werden. Das Restore-API validiert vor der Rückgabe eines Klons, ersetzt aber noch keinen aktiven Spielzustand.

A03 hat T-0142 nach CP-0619 im Dokumentationsumfang PASS bestätigt: Pflicht `executionMode="analysis_only"`, vollständige `rateResult`-Bindung an D-0191 und kein Finanzhandoff aus Sensitivitätsfällen. Ein unabhängiges A09-Re-Review von CP-0619 steht aus. T-0142 bleibt bis A09 offen.

T-0139 bleibt IN_PROGRESS bis MRO-Profil und Save/Replay im echten V4-Lauf integriert sind. T-0136 bleibt IN_PROGRESS: Payroll, Steuerabführung, Kredit/Dispo-Finanzfluss, monetäre Bestände/COGS und vollständige Ledger-/Jahresabstimmung sind nicht durch dieses Utility umgesetzt.

## Prüfungen und Arbeitsstand

- `node --check prototype/v4/v4-run-save.js`: PASS.
- `node --check prototype/v4/v4-run-save-regressions.mjs`: PASS.
- `node prototype/v4/v4-run-save-regressions.mjs`: PASS.
- `git diff --check` auf den hinzugefügten V4-Dateien und A01-Steuerungsdokumenten: Exit 0; nur konfigurierte LF/CRLF-Hinweise.
- Kein V3-Code geändert. Kein Commit/Push. Vorhandene lokale Änderungen blieben erhalten.

Technische Referenz für JCS: [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html). D-0195 bleibt auf den V4-lokalen JSON-Pfad beschränkt; DB/API/Cloud, Migration und Architektur V0.2/ADR-001–008 bleiben ausgeschlossen bzw. `PROPOSED`.

## Nächster Arbeitsschritt

A02 muss den kleinsten echten V4-Run-State und deterministischen Tages-/Makroübergang bereitstellen, damit Save/Restore an einen echten V4-Lauf und eine Oberfläche angeschlossen werden kann. Danach A01 integriert den Utility-Aufruf in V4-UI; A04 prüft erneut; A09 führt unabhängige Endregressionen aus. Erst dann kann T-0140 neu bewertet werden.