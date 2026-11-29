# A04 – T-0140: V4-Snapshot, Persistenz und Replay (Analyse; keine Freigabe)

**Status:** A04 read-only Analyse; Minimalvertrag vorgeschlagen, Implementierung NONPASS
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A04 – DATABASE
**Ziele/Tickets:** MG-002 / SLG-002.2 / V4 / T-0140; Folgebezug T-0139 und T-0136
**Basis:** CP-0611 / D-0191 / D-0192 / A02 T-0139-Vorschlag

## Ergebnis

V3 enthält wiederverwendbare Konzepte für versionierte Makroprofile, periodische Makrosnapshots, Tagesereignisse, Day-open-Input-Fingerprints und JSON-Save/Restore. Ein V4-kompatibler Save-/Restore-/Replayvertrag für den Vorstart-SPI-Pfad 2025-12 bis 2026-12 ist aber nicht vorhanden. Die vorhandene V3-Struktur kann als fachliche Vorlage dienen; die konkrete V4-Anfangshistorie darf nicht ohne neue, validierte Initial-Condition-Repräsentation in `macro.periods` injiziert werden.

**Bewertung:** Anforderungen konzeptionell umrissen; T-0140 bleibt **NONPASS** für Kompatibilitäts-/Persistenzbeleg. Es gibt keinen Datenbankschema- oder Architekturentscheid.

## Preflight

SHA-256 unmittelbar vor dieser Analyse:

- `AGENTS.md`: `BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7`
- `docs/agent-system/agent-structure.md`: `6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182`
- `docs/agent-system/agent-rights-matrix.md`: `111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A`
- `docs/agent-system/goals.md`: `6A4073A85B409428C7817388C7AF77C3DECAA2147B505161284A2C4D262F76C2`
- `docs/agent-system/ticket-board.md`: `958520F0F8C2B0DD47541A096EA284D537A4E89821874E85082C4579A5121466`
- `docs/agent-system/collaboration-state.md`: `6DB8DB66CA96ADF2BCC16E2756524DCD2B346E8FCB1E7CDB5C277482152F3B49`
- `docs/agent-system/decision-log.md`: `9CF42FE54293163CFBB0D6D9DBCD3697C297C522C0FCE2F547D4E8A81911E588`
- `docs/agent-system/checkpoints/CP-0611.md`: `A1AA39A9DFEDAFCB387E9EB86235E48C4EA3A61A3EB1DB9BDA491264DFF8FD2D`
- A02-Proposal: `E6FF9087EBA859BD1EEB2D3C47EA2EC29F921BC9D8A604712E3E10FA1D2F03E8`
- A03-Finanzvertrag: `AE9BCD30BAF819683920DA081658A2F799C254CBE26BBBE975538BEC9C3C3B42`

Arbeitsbaum bereits umfangreich lokal geändert; A04 hat keine bestehenden Dateien überschrieben oder verworfen.

## Vorhandene, nutzbare Bausteine

- `prototype/v3/run.js:24,126-134,179-180`: `V3_RUN_SAVE_VERSION = V3-RUN-SAVE-2`; JSON-Envelope enthält `runState` und optional `financeState`. Restore verlangt ausdrücklich diese V3-Version und weist unbekannte Versionen ab.
- `prototype/v3/run.js:88-116`: Run-Identität, Start-/Enddatum, Seed und Profilwahl werden beim V3-Start geführt. Der Makrostatus wird aus einer V3-Fixture erzeugt; die Monatsperioden starten leer.
- `prototype/v3-run-macro-fixture.js:62-73`: `profileVersion`, `sourceSnapshotId`, `cycleParameters` sowie Profil-/Szenarioidentität sind als Modellfelder vorhanden. Die konkrete Snapshot-ID ist eine deterministisch abgeleitete V3-Fixture-ID.
- `prototype/v3/run.js:347-359`: Beim ersten V3-Makromonat werden `priorMonthlySpiIndexes` aus den vorhandenen Makroperioden abgeleitet. Ein neu gestarteter Run hat hierfür keine 2026er Vorgeschichte.
- `prototype/v3-run-orchestrator.js:173-195`: Makroperioden werden gegen `macro_month`-Tagesereignisse und den zugehörigen `dayOpenFingerprints` replayvalidiert. Die Anzahl der Makroperioden muss exakt der Zahl der autoritativen Makroereignisse entsprechen; jede Periode braucht genau ein Ereignis, dessen gespeicherte Eingabe mit dem Snapshot-Fingerprint übereinstimmt.
- Run-/Finanzereignisse nutzen bereits Run-ID, Source-ID, Payload-Fingerprint und Replay-Deduplizierung in V3-Finanzpfaden. Das ist ein geeignetes Konzept, belegt aber keine V4-Form oder Vorstart-Makrointegration.

## Konflikt der naiven Übernahme

Die 2025-12 bis 2026-12 SPI-Werte von D-0192 sind Vorstart-Initialbedingungen, keine zwölf real im V4-Lauf durchlaufenen Makroperioden. Werden sie einfach in `macro.periods` eingefügt, stimmen die dort gespeicherten Perioden nicht mit `macro_month`-Tagesereignissen und Day-open-Fingerprints überein; der vorhandene V3-Replayvalidator würde den Zustand voraussichtlich zurückweisen. Werden sie nicht persistiert, kann Restore die Werte nicht verlässlich rekonstruieren. Ebenso ist V3-`sourceSnapshotId` an bekannte Fixtures gebunden; eine abweichende V4-Profil-ID erfüllt diese Validierung nicht ohne eigene Version-/Profilbehandlung.

Deshalb kann weder eine neue 2026er Episode behauptet noch eine V4-Anfangshistorie über den V3-Validator als kompatibel bestätigt werden.

## Minimaler V4-Persistenz-/Replayvertrag (Anforderungsvorschlag)

Die folgenden Felder sind eine logische Vertragsanforderung, keine physische Schemafreigabe. Sie können in einem V4-JSON-Envelope, einem versionierten Run-Profil oder einer später genehmigten Persistenzstruktur liegen; A04 empfiehlt keine Speichertechnologie.

1. **Envelope-/Modellversionen:** `saveVersion`, `runModelVersion`, `macroModelVersion`, `macroBasketVersion`, `financeModelVersion`; unbekannte oder gemischte V3/V4-Kombinationen fail-closed.
2. **Run-Provenienz:** `runId`, `scenarioId`, `seed`, Startdatum, V4-Profil-ID, Datenvintage und Hash der unveränderlichen Startbedingungen.
3. **Synthetische Vorstartbedingungen:** Zeitraum 2025-12 bis 2026-12 einschließlich der ungerundeten SPI-Indexwerte, Einheit/Normierung, Compounding-Parameter und Algorithmus-ID; jedes Element mit `sourceType=synthetic_initial_condition`, `sourceRef`, `formulaId`, `parameterSetId`, `assumptionStatus`, Profil- und Basket-Version. Der Speichervertrag muss die Zugehörigkeit als Initialbedingung von normalen Simulationsevents unterscheiden.
4. **Anfangs-Makrosnapshot:** Vorperioden-SPI-Jahresvergleich `2026-12`, daraus abgeleiteter MRO, `effectiveFrom=2027-01-01`, V4-Dispoquelle nach D-0191, Input-Fingerprint und Regel-/Parameterreferenzen. Der Snapshot ist mit Run-Startdatum und Profil zu binden; er darf nicht wie eine beobachtete EZB-Veröffentlichung aussehen.
5. **Periodenreihe:** Für jeden danach berechneten Monatswert: Periode und Wirksamkeitsdatum, effektiver MRO, `sourceType` observed/synthetic, `sourceRef`, `publishedAt`/`effectiveFrom` bei Beobachtungen, `dataVintage`, SPI-Eingangsperiode/Y-Y-Wert, Input-/Output-Fingerprint, Formel-/Parameterpaket-ID und Basket-Version. Abgeleiteter V4-Dispozins muss auf genau denselben MRO-Snapshot und D-0191 referenzieren.
6. **Ereignisbindung:** Jede simulierte Makroperiode muss genau einem autoritativen Day-open-Eingang und dessen Fingerprint entsprechen. Die Vorstartbedingung muss separat im Run-Startfingerprint gebunden werden, damit sie nicht als zusätzliches Simulationstagesereignis gezählt wird.
7. **Finanzhandoff:** FinanceState speichert als Provenienz die angewandte Rate und Gültigkeitsperiode je Tageszinsberechnung; Tageszins bleibt nach D-0177 Actual/365, ohne Tagesrundung. Ein geänderter künftiger MRO darf bereits entstandene Tageszinsen nicht rückwirkend neu berechnen. Dies ist Provenienz, keine Freigabe zu einer Bank-/Ledgermutation.
8. **Fail-closed-Regeln:** Fehlende Historie, abweichender SPI-Basket/Modellstand, fehlende Quelle, nicht passende Effective Dates, unbekannte Formel-ID, falsche Parameter-ID oder fehlerhafter Fingerprint erzeugt `PENDING`/Load-Reject; niemals Nullzins oder stillen Forward-fill.

## Save/Restore-/Replay-Abnahmeassertions für spätere Umsetzung

Diese Assertions sind Akzeptanzanforderungen; A04 hat sie **nicht ausgeführt**.

- Save unmittelbar vor dem ersten Simulationstag und nach Monatsgrenzen; Restore reproduziert byte-/kanonisch gleiches Startbedingungs- und Makrohash.
- Gleicher Run, gleiches Seed, gleiche Profil-/Basket-/Datenvintage reproduzieren jeden MRO-Wert, Effektivtag, Quelltyp und Tageszinsinput identisch.
- Die 2027 Monatsreihe hat für jeden Monat genau eine y/y-Referenz aus demselben Monat 2026; Vorstartwerte werden nicht als Tagesereignisse oder Bilanzposten gezählt.
- Beobachtete Zinsänderungen werden nur ab offiziellem Wirksamkeitstag angewandt; nachträglich geänderte Quellvintages ändern einen gespeicherten Run nicht.
- Replay desselben Source-Event/Run-Fingerprints ist idempotent; dieselbe ID mit geändertem Payload wird abgelehnt.
- Fehlervektoren: fehlender SPI-Vormonat; manipuliertes Indexelement; falscher Datenvintage; falsches `sourceType`; Formel-/Parameter-ID unbekannt; Basket-Version abweichend; MRO-Effektive-Date vor/nach Inputperiode verschoben; doppelte oder fehlende Makroperiode; geänderte Day-open-Fingerprint; fehlender Vorstart-Fingerprint; Save-Version unbekannt; FinanceState gehört zu anderer Run-ID.
- Ein fehlender oder ungültiger Finanzsatz bleibt Pending und erzeugt keine stillschweigende 0-Zins-Buchung.

## Freigabegrenzen und nächste Zuständigkeit

- **Keine vorhandenen V4-Felder nachgewiesen:** Aus dem Checkout lässt sich kein V4-Snapshotformat oder kompatibler V4-Restorevalidator ableiten. Der V3-Envelope kann diese Anforderung nicht automatisch erfüllen.
- **Schema-/Architekturbedarf:** Wenn der V4-Run-/Startzustand, Snapshotfingerprint oder Saveformat diese Felder nicht tragen kann, ist vor jeder Implementierung ein separates Architektur-/Schemafreigabeticket erforderlich. Keine Felder oder Migration hier genehmigt.
- **Nächster Adressat:** A01 aktualisiert T-0140 nach Bedarf und entscheidet über einen separaten Freigabe-/Implementierungsauftrag. Danach A04 prüft die genehmigte Form; A09 erstellt unabhängig Save/Restore-/Replaytests.

## Prüfstatus

- Nur statische/read-only Code- und Dokumentprüfung; keine Dateien außerhalb dieser neuen A04-Notiz und CP-0612 geändert.
- Keine Tests ausgeführt; keine Schema-, Architektur-, Runtime- oder Datenbankfreigabe.
- Kein Commit oder Push.

