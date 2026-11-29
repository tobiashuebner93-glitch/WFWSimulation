# A03 – T-0149 Finanzereignis-Roll-forward

**Stand:** 2026-11-15  
**Status:** Harness und konkreter Fixturebeleg ausgeführt: PASS; unabhängiges A09-Review PASS (CP-0646)  
**Bezug:** MG-002 / SLG-002.2 / T-0069 G7 / T-0145 / T-0149 / D-0180 / D-0165–D-0168 / D-0173–D-0174 / D-0186 / D-0188

## Umfang und Abgrenzung

Der neue Kurzlauf verwendet den bestehenden V3-Run-Orchestrator und die bestehende FinanceRuntime. Er verarbeitet einen synthetischen, deterministischen Kundenauftrag und einen synthetischen lokalen Materialzugang. Dies ist kein gespeicherter Spielstand, kein 12-Monats-Smoke und kein produktiver Hauptbuchlauf. D-0188s Verzicht auf den vollständigen Jahressmoke bleibt unverändert. Für T-0069/G7 werden die vorhandenen T-0075-Jahresaggregat- und Roll-forward-Assertions mit diesem separaten T-0149-Einzelereignisnachweis zusammen betrachtet; T-0149 allein beweist keine Jahresabdeckung.

Das Ereignisprotokoll enthält den quellgebundenen Eröffnungsstand sowie je Finanzereignis Eventtyp, Runtime-Ereignis-ID, SourceRef, wirksames Datum/Periode, Betrag in Cent und Vorher-/Nachher-Salden für Bank, AR, AP und SimTAX. Die erfasste Nettoerlösgröße bleibt bei der Rechnung unverändert. Das maschinenlesbare Einzelergebnis steht in [a03-t0149-finance-event-rollforward.json](a03-t0149-finance-event-rollforward.json).

## Ausgeführter Lauf

| Ereignis | Wirksam/Periode | Betrag | Vorher → Nachher (Bank / AR / AP / SimTAX, Cent) |
|---|---|---:|---|
| D-0180 Eröffnung (Basiszeile) | 01.01.2027 / 2027-01 | – | 1.000.000 / 0 / 0 / 0 |
| Kundenleistung, D-0166 | 08.01.2027 / 2027-01 | 90.000 netto | 1.000.000 / 0 / 0 / 0 → 1.000.000 / 90.000 / 0 / 0 |
| Kundenrechnung, D-0166 | 08.01.2027 / 2027-01 | 107.100 brutto; 17.100 SimTAX | 1.000.000 / 90.000 / 0 / 0 → 1.000.000 / 107.100 / 0 / 17.100 |
| Lieferantenrechnung, D-0174 | 08.01.2027 / 2027-01 | 392 netto; Steuerstatus unbekannt | 1.000.000 / 107.100 / 0 / 17.100 → 1.000.000 / 107.100 / 392 / 17.100 |
| Kundeneingang, D-0168 | 21.01.2027 / 2027-01 | 107.100 brutto | 1.000.000 / 107.100 / 392 / 17.100 → 1.107.100 / 0 / 392 / 17.100 |
| Ausgeführte Lieferantenzahlung, D-0174 | 21.01.2027 / 2027-01 | 392 | 1.107.100 / 0 / 392 / 17.100 → 1.106.708 / 0 / 0 / 17.100 |

Der Lauf prüft, dass die Rechnung den Nettoerlös nicht nochmals erfasst. FinanceRuntime-Abgleich am 21.01.2027: Erlös 90.000 Cent, Kundeneingang 107.100 Cent, Lieferantenrechnung und -zahlung je 392 Cent, SimTAX-Zugang 17.100 Cent; Schlussbank 1.106.708 Cent, AR 0, AP 0 und SimTAX-Verbindlichkeit 17.100 Cent. Diese Werte gelten nur für den festen Testlauf.

## Nicht ausgelöste oder ausstehende Bereiche

Im Fixture entsteht keine Dispoziehung oder -rückführung; die dortigen Nullsummen beschreiben nur diesen Testlauf. Payroll und Payroll-Cash, gesetzliche Steuerabführung, operativer BAB/COGS, operative Bestandsbewertung, Darlehen/Zinsen sowie vollständiges Hauptbuch und Jahresabschluss bleiben `PENDING` und außerhalb des Belegs. D-0197s nicht-postender Adapter ist nicht Bestandteil dieses Laufs.

## Prüfung und Rollen

- `node prototype/v3-t0149-finance-event-ledger-smoke.mjs` – PASS, Laufzeit ca. 1,2 s.
- Assertions: source-bound akzeptierte Kundenleistung/Rechnung, Rechnungsbetrag und Fälligkeit, Kunden-AR und Eingang, AP aus akzeptiertem Wareneingang, explizite volle Lieferantenzahlung sowie Saldenabgleich zur FinanceRuntime.
- Kein 12-Monats-Smoke ausgeführt.
- **Autor/Ausführung:** A03.
- **Fachreview:** A03-Selbstprüfung der eigenen Implementierung; nicht unabhängig.
- **Unabhängige QA:** A09 PASS im dokumentierten kurzen Fixtureumfang (CP-0646). A09 bestätigte Runtime-/Bericht-/JSON-Abgleich und die explizite Scopegrenze.
- **Browser-/Gerätetest:** nicht ausgeführt.
- **Produktive Finanzmutation / GL:** nicht implementiert oder behauptet.

## Geänderte Dateien

- `prototype/v3-t0149-finance-event-ledger-smoke.mjs`
- `docs/accounting/a03-t0149-finance-event-rollforward.json`
- `docs/accounting/a03-t0149-finance-event-rollforward.md`

T-0145/G7 und T-0069 werden durch diesen Beleg nicht allein abgeschlossen; A09 muss den Event-Roll-forward unabhängig prüfen.
