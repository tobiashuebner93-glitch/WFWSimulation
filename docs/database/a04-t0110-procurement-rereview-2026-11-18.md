# A04 – T-0110 Beschaffungs-/Receipt-Re-Review (2026-11-18)

**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Scope:** Nur korrigierter Materialbestellungs-/Receiptabschnitt; Branch `main`, HEAD `63c4550ffe93b38d3c12461d792aca7662215371`. Preflight: umfangreicher bestehender Working-Tree-Stand; keine vorhandenen Änderungen verworfen oder überschrieben.

## Ergebnis: PASS im begrenzten Persistenzreview

Der vorherige NONPASS zur veralteten Aussage ist für diesen Abschnitt **behoben**. Die korrigierte A11-Matrix stimmt mit den untersuchten APIs überein:

- **D-0173 Quote:** `placeV3InternationalMaterialOrder` speichert den ausgewählten synthetischen Quote als Snapshot (Supplier-/Quote-ID, Annahmezeit, Version, Preis-/Mengenfelder); Order, Shipment und Shared-Run-Event werden validiert und sind über Order-ID sowie Input-Fingerprint replaygebunden.
- **Receipt / Rechnungsevidenz:** `receiveV3InternationalMaterialShipment` erhöht Materialbestand und erzeugt separate Lieferanten-Rechnungsevidenz mit `pending_non_posting`. Ein wiederholter Receipt erzeugt keinen zweiten Receipt-/Invoice-Beleg. Es erfolgt dabei kein AP- oder Bankposting.
- **Save/Restore:** `restoreRunSaveEnvelope` bindet Finance-Lieferanten-OPs an Run-Invoice-Evidence und prüft Quote-/Receipt-Felder, Finance-AP-Quellereignisse sowie ausgeführte Zahlung gegen OP und D-0174-IDs. Die Dokumentation grenzt dies zutreffend als lokalen versionierten JSON-Run-Save/Restore ab.
- **D-0174:** AP-only wird als separates, A03-autorisiertes Finance-Ereignis angelegt. Bank und AP ändern sich erst durch ein eigenes ausdrücklich ausgeführtes, vollständiges Zahlungsevent; keine GL-, Steuer-, Aufwand-, Bestandsbewertungs- oder COGS-Wirkung wird daraus abgeleitet.

## Verbleibende Grenze

Der Code belegt ausschließlich lokalen JSON-Save/Restore samt Validierung. Er belegt **keine** Datenbank, Migration, Serverpersistenz, authentifizierte Manipulationssicherheit, allgemeine Lieferantenbuchführung oder vollständige GL-/Steuer-/Bestands-/COGS-/Jahresreconciliation. Dafür ist keine Schema-/Architekturfreigabe erteilt. T-0110 insgesamt bleibt offen, bis die übrigen Rollenreviews, die aktuelle Traceability-Re-Review und der separate T-0109-Klick-/Reloadbeleg abgeschlossen sind.

**Belege:** `prototype/v3-product-lifecycle.js` (`placeV3InternationalMaterialOrder`, `receiveV3InternationalMaterialShipment`); `prototype/v3-run-orchestrator.js` (Run-Order-/Receipt-Wrapper und Validator); `prototype/v3-finance-runtime.js` (D-0174 AP/payment validator und posting scope); `prototype/v3/run.js` (`createRunSaveEnvelope`, `restoreRunSaveEnvelope`, explizite `recordV3SupplierPayment`).

`git diff --check -- docs/agent-system/a11-t0110-v3-daten-und-aenderungsgrenzen.md` PASS (keine Whitespacefehler). Keine Tests ausgeführt, keine Code-/Schemaänderung, kein Commit/Push.
