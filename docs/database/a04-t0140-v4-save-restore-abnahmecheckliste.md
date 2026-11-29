# A04 – T-0140 Abnahme-Checkliste für V4 Save/Restore

**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A04 – DATABASE
**Status:** Review-Checkliste; Implementierung und Tests noch nicht geprüft
**Freigabe:** D-0195; ausschließlich lokaler V4-Browserpfad

## Integrationsgrenze

Im Checkout liegt noch kein V4-Run-State und keine V4-Laufzeit. Die Checkliste prüft ein neu isoliertes V4-Modul samt executable Fixture. Sie erlaubt weder die Ausgabe eines V3-Runs unter V4-Kennung noch Änderungen an V3, Datenbank, API, Cloud oder allgemeiner Architektur.

## PASS-Kriterien

### 1. Format und Versionen
- [ ] Save enthält exakt `format=wfwsimulation.browser-save` und `saveVersion=V4-RUN-SAVE-1`.
- [ ] Allowlist ist exakt: `V4-RUN-1`, `v4-mro-profile-v1`, `a02.v4.mro.inflation-affine-monthly.v1`, `V4-FINANCE-1`, `JCS-RFC8785`.
- [ ] Ein konkreter SPI-Basket-Identifier wird aus dem ausgewählten Profil übernommen und an jeder Bindungsstelle verglichen.
- [ ] V1–V3-Saves, insbesondere `V3-RUN-SAVE-2`, werden mit verständlichem Fehler und ohne Migration abgewiesen.
- [ ] Keine veraltete `WFWSIM-CJSON-1` Hashkennung bleibt aktiv.

### 2. JCS, SHA-256 und strikte JSON-Eingabe
- [ ] Canonicalisierung besteht RFC-8785-Testvektoren für Schlüsselreihenfolge, Unicode/UTF-16, Strings und Zahlendarstellung; SHA-256-Bytes werden über UTF-8 gebildet.
- [ ] Doppelte JSON-Namen werden vor Objektbildung erkannt, einschließlich äquivalenter escaped Namen wie `"a"` und `"\\u0061"`.
- [ ] Ungültiges JSON, trailing content, nicht endliche Werte, unsichere Integer, lone surrogates und Werte außerhalb I-JSON werden fail-closed abgewiesen.
- [ ] Jede Komponentensumme schließt genau ihr eigenes Fingerprintfeld aus; Envelope-Fingerprint schließt nur das eigene Envelope-Feld aus.
- [ ] Dokumentation sagt klar: Hashes belegen keine Signatur/Authentizität und verhindern kein absichtliches Editieren mit Neuberechnung.

### 3. Startbedingungen und Provenienz
- [ ] Save ist nur `before-start` ohne Laufereignisse oder `after-day-close` mit `activeDay=null` und konsistentem Schließdatum möglich.
- [ ] Halb ausgeführte Tageszustände werden abgewiesen.
- [ ] `initialConditions` ist vom normalen geordneten Eventlog getrennt und wird nicht als `macro_month`-Event gezählt.
- [ ] SPI-Vorhistorie umfasst lückenlos genau 2025-12 bis 2026-12, ist an Formel/Parameter/Vintage/Basket gebunden und passt zu den freigegebenen synthetischen Fixture-Werten.
- [ ] Warm-start 2026-12 und erster normaler Monat sind reproduzierbar; Daten fehlen niemals stillschweigend als 0 oder per Forward-Fill.
- [ ] `observed`, `synthetic_initial_condition`, `synthetic_scenario` und abgeleitete Gesamt-Disporate bleiben semantisch getrennt. Observed erfordert Quelle, Vintage und Wirksamkeitsdatum; abgeleitete Rate erfindet keine beobachtete Herkunft.

### 4. Eventlog und Replay
- [ ] Event-ID und Idempotency-Key sind eindeutig; doppelte, fehlende, umgeordnete oder cross-run Events schlagen fehl.
- [ ] Jeder `macro_month` ist lückenlos mit genau einem passenden Projektionseintrag, Basket, Input-/Output-Fingerprint und Initial-Conditions-Fingerprint verbunden.
- [ ] Replay desselben Fixtures erzeugt deterministisch dieselben Projektionen und Fingerprints.
- [ ] Mutierte Werte bei unverändertem Fingerprint sowie mutierte Werte mit nur teilweise erneuerten Fingerprints werden abgewiesen.
- [ ] `analysis_only`-Sensitivitätsfälle erzeugen keine Finance-, Vertrags-, Angebots-, Buchungs- oder Cash-Side-Effects.
- [ ] Eine `PENDING`/fehlende MRO-Eingabe bleibt explizit pending; sie wird weder als Nullzins gespeichert noch in Finanzreferenzen überführt.

### 5. Atomarer Import und echte Roundtrips
- [ ] Export → Dateiinhalt → Import/Restore besteht für mindestens einen Pre-Start- und einen Tagesabschluss-Spielstand.
- [ ] Wiederholtes Restore desselben Spielstands ist idempotent und behält dieselben Run-/Event-/Finance-Identitäten.
- [ ] Restore baut den Kandidatenzustand isoliert auf und publiziert ihn erst nach vollständiger Validierung.
- [ ] Test für jeden Importfehler vergleicht den vorherigen aktiven Run byte-/deep-equal nach dem Fehler; es darf kein Teilzustand verändert sein.
- [ ] Der Fixture-Spielstand ist ausführbar und fingerprint-konsistent, nicht nur ein JSON-Beispiel mit Platzhaltern.

### 6. Browsergrenze und Regression
- [ ] Save/Import nutzt lokale Browserdatei-Funktionen; keine Netzwerk-, DB-, Cloud- oder Synchronisierungsanfrage.
- [ ] V3-Testbasis und V3-Dateien bleiben unverändert; Regressionen weisen dies nach.
- [ ] Testausgabe benennt jeden Fehlerfall explizit, einschließlich unbekannter Version, tamper, Duplikate, falscher Basket, Quellenwechsel, halber Tag und aktiver Run unverändert.
- [ ] A09 erhält anschließend das implementierte Modul, Fixture und Testprotokoll für unabhängigen Review.

## A04-Reviewurteil derzeit

**NONPASS / REVIEW AUSSTEHEND:** Die Vertragsfreigabe D-0195 und diese Kriterien liegen vor, aber es gibt derzeit noch keinen V4-Run-State bzw. keinen zu prüfenden Implementierungskandidaten. Das ist kein Befund über eine fehlerhafte Umsetzung. A01 liefert zunächst das isolierte Utility/Fixture im erlaubten Umfang; danach kann A04 dieses konkrete Delta anhand der Checkliste reviewen.
