# A02-Fachbericht – MG-002 / SLG-002.2 Simulations- und Integrationsgates

**Status:** Fachprüfung und gezielte Regressionen ausgeführt; offene Cross-Agent-/Browsergates bleiben sichtbar.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A02 – SIMULATION
**Tickets:** T-0112, T-0129, T-0131, T-0133, T-0135, T-0139, T-0142, T-0143; Fachbeitrag T-0069/T-0136
**Datum:** 2026-11-16
**Branch/HEAD:** `main` / `63c4550ffe93b38d3c12461d792aca7662215371`
**Vorgänger-CP:** CP-0651 (unbestätigter A06-Entwurf; zuletzt bestätigter CP-0650)

## Delta und Gate-Befund

| Gate | A02-Befund | Regression / verbleibende Grenze |
|---|---|---|
| T-0112 Auftrags-/Produktmanagement | Der Managementvertrags-/Angebotspfad hat keine technischen JSON-Eingaben; kommerzielle Bedingungen werden im angenommenen Snapshot gebunden. | `node prototype/v3/t0112-commercial-terms-regressions.mjs` PASS. Das ist kein positiver aktueller Browser-Zuschlag-/Vertragssnapshotnachweis; T-0112 bleibt gemäß Ticketboard PARTIAL, A05/A12/A01-Folgebeleg erforderlich. |
| T-0129 Tagesübergang | Fortlaufender Tagescursor und Restore sind reproduzierbar. | `node prototype/v3-t0129-continuous-day-regressions.mjs` PASS: 31 Tagesübergänge, Monatsgrenze, JSON-Restore. Unabhängiger Browserzugriff/Re-Review bleibt offen. |
| T-0131 Produktführung | Geführte Produktinputs, Teamvorschlag, synthetische Grenzen und Katalogangebot sind testbar; Alternativwerkstoff bleibt Spielanker ohne Produktions-/Finanzwirkung. | `node prototype/v3-t0131-guided-product-regressions.mjs` PASS. Kalibrierung, vollständiger Katalogverkaufs-/Lernpfad und Rollenreviews bleiben offen; kein Kalibrierungswert wird hier ergänzt. |
| T-0133 Produktionsmethoden | Drei synthetische, reproduzierbare Methodenvergleiche und Tabellencontainment sind belegt. | `node prototype/v3-t0133-method-comparison-regressions.mjs` PASS inkl. Offline-Assetidentität; kein Istkosten/BAB/COGS-Nachweis. Unabhängiger responsiver Browserreview bleibt offen. |
| T-0135 Segmentierung | 10 h lassen sich über zulässige Tagesblöcke segmentieren; Tageslimit, Wochenende, Krankheit/Reservierung, Vorgänger-/Verspätungsfolge, Mengenwirkung und Einmaligkeit werden geprüft. | `node prototype/v3-t0135-segmentation-regressions.mjs` und `node prototype/v3-t0135-run-save-regressions.mjs` PASS. Damit ist der gezielte Code-/Save-Regressionstest belegt, nicht A09-Review oder Browserabnahme. |
| T-0139 MRO-Zeitpfad | D-0192 liefert eine deterministische synthetische Eingabehistorie und eine explizite Lücke-zu-PENDING-Regel; echte Beobachtungen bleiben quellen-/wirksamkeitsgebunden. | Die Kernelregressionen belegen Basispfad, Monats-Lag, fehlendes SPI → PENDING und signierte Sätze ohne Bank-/Ledgerwirkung. A04-Persistenz-/Replay-Review und A09-Abschlussreview bleiben getrennte Gates. |
| T-0142 Profilvertrag | D-0194 trennt V4-Regelparameter, deterministische Sensitivität und nicht modellierte Unsicherheit; V4-Profil ist nicht das V3-Profil. | Profilvorschlag und Kernel-/Save-Regressions sind konsistent. Keine physische Schema-/Architekturfreigabe und keine echten probabilistischen Bänder. A04/A03/A09-Abgrenzungsreviews sind nicht durch A02 ersetzt. |
| T-0143 V4-Kernel/Profilintegration | Eigenständiger V4-Kernel öffnet/schließt Tage, führt Werktagcursor, Makroperiode, Event-/Input-/Outputfingerprints und nichtbuchende D-0191-RateRefs. V4-Dateien importieren keine V3-Run-Engine. | Kernel-, Save-/Restore- und UI-Load-Handler-Regressions PASS (siehe Befund unten). Kein tatsächlicher visueller Browser-/Gerätetest; kein Finance-/Datenbank-/Cloud-State. A04/A09/A01-Review bleibt nötig. |

## T-0069 – implementierte und ausgelöste Ereignisflüsse für A03

**A02-operative Quellen** (im gemeinsamen V3-Run, nicht gleichbedeutend mit Finanzbuchungen):

1. Angebotsabgabe und echte Marktentscheidung sind getrennte, replaygebundene Run-Ereignisse. Erst die belegte Annahme führt zu einem Auftrag/`pending_non_posting`-Finance-Handoff; Angebot/Annahme allein erzeugen keine Leistung, Rechnung oder Zahlung.
2. Ein validierter Kundenarbeitsplan reserviert Ressourcen. `customer_operation_completed` (Datum, Arbeitsgang-/Auftragsreferenz) löst den einmaligen physischen Materialverbrauch und `simulated_actual`-Zeitbeleg aus.
3. `customer_delivery` ist ein eigenes Run-Ereignis. `customer_acceptance_decision` ist ein nachgelagertes, separates Ereignis mit `accept`/`reject` und Kunden-/Vertretungsreferenzen. `getV3RunCustomerEvidence` projiziert diese vorhandenen Fakten read-only; fehlende Rechnungs-/Zahlungsereignisse bleiben null. Operativer Abschluss ist damit nicht automatisch Finanzabschluss.
4. `supplier_invoice_evidence` entsteht im Run nur nach Warenzugang und wird mit Versand, Bewegung, Quote und Preis-Snapshot validiert. Es ist Quellbeleg, noch keine Bank-/GL-/Steuer-/Bestandsbuchung.

**A03-Finanzruntime** (ausdrücklich aufgerufene und in Tests ausgelöste Finanzereignisse):

- `recordV3CustomerPerformance`: akzeptiert einen A03-autorisierten Leistungs-/Kundenabnahmebeleg mit explizitem Betrag; erzeugt `recognized-performance` und Forderung/Erlös einmal. Betrag, Performance-/Abnahme-/Effektivdatum kommen als Pflichtinput; A02 leitet sie nicht finanziell her.
- `recordV3ScenarioInvoiceFromCustomerEvidence` / `recordV3Invoice`: gesondertes Rechnungsereignis; D-0166-Szenariorechnung ergänzt die SimTAX-Komponente zur Forderung, ohne Umsatz doppelt zu erzeugen. Es ist ein A03-Aufruf, keine automatische A02-Tagesphase.
- `processV3ScenarioCustomerReceiptsDue` bzw. `recordV3CustomerPayment`: Kundeneingang ist ein getrenntes Finanzereignis am Zahlungstag; Forderung sinkt und Bank steigt. Zahlungszeitpunkt/Trigger bleibt von Leistung und Rechnung getrennt.
- `recordV3SupplierInvoiceFromRunEvidence`: A03-AP-OP nach validiertem Wareneingang plus Rechnungsbeleg; `supplier-invoice-ap` bewirkt keine Bankzahlung.
- `recordV3SupplierPayment`: eigener Vollzahlungs-/Bankeffekt; ein etwaiger Dispozugsbeleg ist separat gekoppelt. Ereignisreihenfolge und automatische Aufrufintegration sind A03-/A01-Integrationsgegenstand, nicht aus A02-Tagesreihenfolge abgeleitet.
- Die FinanceRuntime-Regression ordnet gleichdatierte Kundeneingänge vor Dispo-Rückführung und vor Lieferantenzahlungen entsprechend dem bestehenden Runtime-Vertrag. Das ist Finanzruntime-Verhalten, keine neue A02-Tie-Break-Regel.

**T-0069-Jahresfixture klar abgegrenzt:** `prototype/v3-t0069-finance-scenario.js` leitet aus abgeschlossenen Run-/Finanzquellen einen isolierten synthetischen Journalspiegel nach D-0197 ab (Payroll-/Kostenpool, belegte Materialbewegung, Kundenlieferungs-COGS und Produktdispatch-Rechnung/-Eingang). Das T-0069-Finanzprofil trägt `scope: annual-smoke-test-only` und `legalStatus: synthetic-not-statutory`; es mutiert den operativen FinanceState nicht. Kein Jahresvollständigkeitsclaim: D-0186 begrenzt das Gate auf tatsächlich implementierte/ausgelöste Flüsse, D-0188 erlässt den erneuten Zwölfmonats-Smoke ausdrücklich. Das ist an A03 als Trennung zwischen Run-Quellereignis, Runtime-Finanzereignis und Testjournal zu übergeben.

## T-0139/T-0143 – deterministische Eingabe, Zustand, Wiederherstellung

- `createV4MacroRun` bindet `scenarioId`, `seed`, festen Start `2027-01-01`, Profilversion und SPI-Warenkorbversion in Run-ID/Profilzustand. Der Seed ist Identitäts-/Fingerprintbestandteil; der geprüfte Makropfad zieht keine Zufallszahlen.
- D-0192-Initialzustand: synthetische SPI-Vorgeschichte (Basis 2027-01=100, 2 % p.a.), Januar-Warm-start 2 % y/y; resultierendes MRO 2,65 % p.a. und Dispo 8,15 % p.a. nach D-0191. Diese Zahlen sind bereits D-0192-Szenariowerte, keine neue A02-Entscheidung.
- Folgemonate benötigen explizite SPI-Eingaben mit Basket, Lag-/Vergleichsperioden, Indizes, Quelle und Datenstand; fehlende/ungültige Werte setzen Monat und Folgepfad auf `PENDING`, nicht Null oder Forward-fill. Monatsoutput trennt `effectiveFrom` (Monatsanfang) von `processingDate`/`occurredAt` (erster Werktag).
- Tagesöffnung und -abschluss sind explizite Zustandsübergänge. `currentDate` zeigt nach Abschluss auf nächsten Werktag, `lastClosedDate` hält den geschlossenen Tag. Geordnete `macro_month`-Events, RateRefs und Tages-/Makro-Fingerprints werden wiederhergestellt und replayvalidiert.
- Save envelope `V4-RUN-SAVE-1` erlaubt nur vor Start oder nach Tagesabschluss. Restore prüft strikte JSON-/Versionshülle, Run-/Profil-/Initialbedingungen, Chronologie, Eventreferenzen und Fingerprints fail-closed. Der UI-Load-Handler testet echten registrierten Datei-Inputpfad mit atomarer Zurückweisung ungültiger Dateien; keine visuelle Browserabnahme wurde in diesem Auftrag ausgeführt.

## Ausgeführte Regressionen

Alle fokussierten Läufe lieferten Exit 0:

- `node prototype/v3/t0112-commercial-terms-regressions.mjs`
- `node prototype/v3-t0129-continuous-day-regressions.mjs`
- `node prototype/v3-t0131-guided-product-regressions.mjs`
- `node prototype/v3-t0133-method-comparison-regressions.mjs`
- `node prototype/v3-t0135-segmentation-regressions.mjs`
- `node prototype/v3-t0135-run-save-regressions.mjs`
- `node prototype/v3-run-orchestrator-regressions.mjs`
- `node prototype/v3-finance-runtime-regressions.mjs`
- `node prototype/v3-t0069-finance-scenario-regressions.mjs`
- `node prototype/v3-t0148-short-replay-smoke.mjs` (vier Profile, identische Wiederholung je Profil; 30 Tage, zwei Perioden, 118 Events/Lauf)
- `node prototype/v4/v4-run-kernel-regressions.mjs`
- `node prototype/v4/v4-run-save-regressions.mjs`
- `node prototype/v4/v4-run-ui-load-regressions.mjs`

Die T-0069-Finanzfixture meldete PASS, ausgeglichenes Testjournal; D-0197-Scope bleibt synthetisch/non-posting. Die V4-Suites deckten Pre-Start-/After-close-Restore, Werktag-/Monatsübergang, Warm-start, fehlende Inputs, Input-/Outputfingerprints, signierte Negativzinsen ohne Cash-/Ledgerwirkung und fail-closed Restore ab.

## Offene Übergaben (keine Annahmen festschreiben)

**An A03 – Finanz/Eventintegration:** bitte die oben genannten tatsächlichen A02-Run-Quellen gegen T-0136/A03-Vertrag und T-0069-Finance-Rollforward prüfen. Noch fachlich/integrierend zu klären sind tatsächliche A02→A03-Aufrufpunkte und tägliche Reihenfolge, Leistungs-/Abnahme- und Rechnungsdatum für konkrete Verträge, automatische vs. explizite Auslösung der Zahlungsereignisse sowie welche D-0197-Testjournalpfade jemals außerhalb der isolierten Fixture zulässig wären. Letzteres ist keine von diesem Bericht erteilte Erlaubnis.

**An A04 – Persistenz/Restore:** V4-Run-State-/Save-Hülle und Pflichtfingerprints mit T-0140-Entwurf gegenprüfen; klären, welche persistente Laufidentität/Profil-/Initialdaten bei zukünftiger Persistenz benötigt werden. Keine Schema- oder Persistenzfreigabe aus den lokalen JSON-Roundtrips ableiten.

**An A01:** Cross-Agent-Reviews und Browser-/Gerätetests den jeweiligen Tickets zuordnen; Ticketstatus nicht allein wegen A02-Test-PASS schließen. D-0186/D-0188, D-0191–D-0194 und D-0197 bleiben unverändert.

## Nachweisrollen und Autorisierung

- **Autor/Ausführung:** A02 – Fachprüfung, Quellpfadabgleich und Regressionen.
- **Mitwirkende:** keine in diesem Lauf.
- **Fachreview:** A02-Eigenprüfung; A03/A04-Re-Review erforderlich.
- **Unabhängige QA:** A09 in diesem Lauf nicht ausgeführt.
- **Browser-/Gerätetest:** nicht ausgeführt.
- **Git-Verifikation:** Ausgangsbranch `main`, HEAD wie oben; Arbeitsbaum vor dieser Lieferung 184 Status-Einträge mit zahlreichen fremden/geänderten V3-, Governance- und V4-Artefakten; keine davon verworfen oder überschrieben. `git diff --check` für getrackte Änderungen PASS (vor Erstellung); beide neuen, ungetrackten Dokumente separat auf nachgestellte Leerzeichen geprüft: PASS. Kein Commit/Push.

| Autorisierungsebene | Status | Rolle / Beleg |
|---|---|---|
| Domain-/Eventvertrag | PROPOSED / bestehende D-IDs unverändert | A02 beschreibt Ist-Flüsse; neue Regeln bedürfen A01/Nutzer bzw. A03-Fachentscheidung. |
| Runtime/API | N/A für Bericht; bestehender lokaler Prototyp bleibt unfreigegeben | Kein API-/Runtimefreigabeschritt beantragt. |
| Persistenz/Schema | NEIN | A04-Review erforderlich; keine Schemaänderung. |
| Produktive Finanzmutation | NEIN | A03 bleibt allein zuständig; Jahresfixture bleibt isoliert/non-posting. |
| Release | NEIN | Kein Release/Commit/Push. |



