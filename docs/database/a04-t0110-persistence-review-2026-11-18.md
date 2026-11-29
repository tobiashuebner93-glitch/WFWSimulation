# A04 – T-0110 Persistenzreview (2026-11-18)

**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Basis:** Branch `main`, HEAD `63c4550ffe93b38d3c12461d792aca7662215371`; Working Tree mit umfangreichen vorhandenen Änderungen. Nur lesender Review, keine Produktdatei geändert.

## Ergebnis

**A04-Rollensicht: NONPASS für die Aktualität der T-0110-Matrix; Persistenzgrenzen überwiegend korrekt als begrenzt/PENDING beschrieben.** Der Bericht ist nicht abnahmefähig, bevor der Materialbestellungs-/Receiptabschnitt den aktuellen Quote- und Rechnungsevidenzpfad abbildet. Daraus folgt keine Schema-, Datenbank- oder Persistenzfreigabe.

## Befunde je Deliverable

1. **Kundenauftrag – PARTIAL/PERSISTENZBELEG:** `prototype/v3/run.js` `createRunSaveEnvelope`/`restoreRunSaveEnvelope` (ca. Zeilen 126/179) serialisieren den validierten Run samt optionalem laufgebundenen Finance-State. Shared-Run-Events und Tages-Fingerprints binden Auftrag/Vertrag; der Bericht grenzt fehlende vollständige GL-/Serverpersistenz korrekt ab.
2. **Materialbestellung/Receipt – NONPASS/DOKUMENTATION VERALTET:** `prototype/v3-run-orchestrator.js` `placeV3RunInternationalMaterialOrder`/`receiveV3RunInternationalMaterialShipment` (ca. 969–1000) speichern einen Lieferanten-Quote-Snapshot und erzeugen beim Receipt eine ausdrücklich `pending_non_posting` Lieferanten-Rechnungsevidenz. Run-Validierung prüft Order/Shipment/Receipt/Invoice-Kardinalitäten und Bindungen (ca. 442ff.); `restoreRunSaveEnvelope` gleicht Lieferanten-OPs/Finanzevents gegen diese Run-Quelle ab (`prototype/v3/run.js` ca. 199–225). Die A11-Matrix behauptet dagegen in Beschaffungs-/Replayabschnitt, es gebe im Pfad weder akzeptierten Quote-/Preis-/Terms-Snapshot noch Rechnungsevidenz und „keinen Supplier-Invoice-API“-Beleg. Korrektur nötig: Quote-/Invoice-Evidenz ist vorhanden, aber Receipt allein bucht nicht; AP-/Zahlungsevents sind getrennte Finance-State-Events.
3. **Eigenprodukt – PARTIAL:** Company Run/JSON Save enthält Produktstate und Quellenereignisse; `validateV3RunState` prüft Events gegen Produktaktionen. Die A11-Aktionsmatrix differenziert korrekt zwischen idempotenten und nicht idempotenten Aktionen. Keine atomare Gesamttransaktion oder DB-Persistenz daraus ableiten.
4. **Dashboard-Lernen – PASS im Codeumfang:** Antwortqueue/Trace/Effekt sind rungebunden und werden mit dem Run-Envelope gespeichert/restauriert; Lernvalidierung läuft über die Run-State-Validierung. Kein Datenbankclaim.
5. **T-0109 Inquiry-Übung – PARTIAL:** `prototype/v3/run.js` (ca. 793–810) speichert je Run-/Anfrage-Schlüssel in `localStorage`, mit In-Memory-Fallback. Damit keine dauerhafte Speicherung bei Storageausfall; separates Spielstands-Backup/Restore ist nicht vorgesehen. Klick→Reload-Anzeige bleibt mangels Browsernachweis PENDING.
6. **Makro/Außenwirtschaft – PASS im Codeumfang:** Monatsereignisse tragen IDs/Fingerprints; `prototype/v3-macro-simulation.js` validiert Historie und replayt Snapshots aus kanonischen Eingaben. Shared-Run-Validator bindet Makro-Snapshots an Day-open-Quellen (`prototype/v3-run-orchestrator.js`, ca. 169–248). Engere Projektor-Dedupe und fehlende allgemeine Persistenzfreigabe weist A11 zutreffend aus.

## Nächster Schritt

A11/A01 korrigiert den Materialbestellungs-/Receiptteil und aktualisiert Manifest/Belegstellen für Quote-Snapshot, nichtbuchende Rechnungs-Evidenz sowie getrennte AP-/Zahlungsbelege. Danach A04 gezielter Re-Review und A09 unabhängiger Matrixreview. T-0110 bleibt insgesamt `IN_PROGRESS/PARTIAL`, bis zusätzlich A02/A03/A10-Reviews und der T-0109-Klick-/Reloadbeleg vorliegen.

`git diff --check` wurde für dieses Dokument nicht als Produkt-/Releaseprüfung ausgeführt; kein Test, Commit oder Push.
