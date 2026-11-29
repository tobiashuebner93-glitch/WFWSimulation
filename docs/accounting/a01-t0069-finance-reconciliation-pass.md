# A01 – T-0069 synthetischer Finanz- und Jahresprüfbericht

**Stand:** 2026-11-15  
**Status:** A02-Harnessreview, A03-Fachreview und A09-Re-Review PASS im begrenzten synthetischen Testumfang; T-0138-Beleg vollständig  
**Bezug:** MG-002 / SLG-002.2 / T-0069 / T-0138 / D-0197 / CP-0642

## Umfang

Der Nutzer hat die versionierten synthetischen Werte für einen isolierten T-0069-Smoke bestätigt: 20 €/h brutto, 12 % synthetischer Arbeitnehmerabzug, je 20 % synthetischer Arbeitnehmer- und Arbeitgeber-Sozialbeitrag, 3 €/produktive Maschinenstunde und 850 €/Monat synthetischer Gemeinkostenpool. Das ist keine Rechts-/Payroll-Berechnung, kein amtlicher 2027-Wert und keine Freigabe zur Buchung in der operativen V3-FinanceRuntime.

## Durchgeführte Läufe

| Kommando | Ergebnis | Beleggrenze |
|---|---|---|
| `node prototype/v3-t0069-finance-scenario-regressions.mjs` | PASS | Synthetische Payroll-Arithmetik, Arbeitszeitquellen, E3-Verbrauchsbewertung, Produktionskosten und ausgeglichenes Journal im isolierten Adapter. |
| `node prototype/v3-t0075-annual-order-product-flow-smoke.mjs` | PASS; 12 Perioden, 04.01.–31.12.2027; Profil `T0069-FINANCE-SYN-2027-V1` | Testadapter gleicht alle Monats-/Jahreskontrollen, Bank, AP, offene synthetische Payroll-Verbindlichkeiten, Rohmaterial, WIP, Fertigwaren, Kostenkonten und Journal ab. Payroll-Cash bleibt `PENDING`; operative Finanzbuchung bleibt ausdrücklich `pendingFinance=true`. |
| T-0075 Idle-Monatsfixture (im selben Kommando) | PASS; Januar und Februar ohne Arbeits-/Produktionsbelege | Beide Monate erzeugen je 850 € unzugeordneten Periodenkostenpool und eine Monatskontrollzeile. |
| `node prototype/v3-year-smoke.mjs` | PASS; vier synthetische Makroprofile, je 362 Tagesläufe und 12 Monats-Snapshots | Tägliche Replay-/Provenienzassertions; gleiche UPSWING-Eingabe erzeugt denselben vollständigen Run-State. Der Lauf ist nicht-postend und erstellt keine Finanzreconciliation. |

Der erste Wiederholungslauf der Finanzintegration scheiterte an mehrfach verwendeten Quellreferenzen, weil eine simulierte Aktivität mehrere Kostenkomponenten speist. Die Journalquelle wurde daraufhin stabil je Ereignis qualifiziert. Regression und Jahresintegration bestanden nach diesem Fix erneut.

Harness-/Adapter-Prüfsummen des dokumentierten Stands:

| Datei | SHA-256 |
|---|---|
| `prototype/v3-year-smoke.mjs` | `AE776DE6E376EAF9FFF8D15D73B581EE7193046829BF439340A066C9E148BC15` |
| `prototype/v3-t0069-finance-scenario.js` | `4322824B9040E4532DD8278F74A50E4A18D42DBED988179B5572D0E2E2556BCE` |
| `prototype/v3-t0069-finance-scenario-regressions.mjs` | `1DA7E2410B9D12D2545D39D6058E7E76C205CDC00A830EA4D2534040D5771E39` |
| `prototype/v3-t0075-annual-order-product-flow-smoke.mjs` | `D261C0C51551A56AC75E6B363FA0408552C107F6628BB0A2C70DC226496EA828` |

## Finanz-Testkontrollen

Der Adapter erzeugt einen ausgeglichenen, nicht-postenden Journalspiegel mit monatlichen Kontrollen. Für das Testprofil gilt:

- Bankabschluss stimmt mit dem aus Cash-/Zahlungsbelegen abgeleiteten Sollwert überein.
- Kreditoren-OPs stimmen mit dem D-0174-Nebenbuch überein.
- synthetische Payroll-Verbindlichkeiten entsprechen dem aufgelaufenen Testaufwand; mangels bestätigtem Zahlungstermin bleiben sie offen. Es gibt keinen erfundenen Payroll-Cashabfluss.
- Materialmenge und -wert folgen belegten Lieferungen und gleitendem Durchschnitt (E3).
- WIP ist nach Fertigstellung/Abgang vollständig aufgelöst; Fertigwarenbestand und COGS stimmen mit dem Test-FIFO überein.
- alle 12 Monatsperioden werden kontrolliert; Payroll-, Maschinen- und Gemeinkostenkonten stimmen mit den synthetischen Quellen-/Umlagewerten überein.
- Monats- und Jahresjournale sind Soll/Haben ausgeglichen.
- Der Adapter hat `postingEffect: none`; keine operative FinanceRuntime-, Cash-, Lager-, Steuer- oder Hauptbuchmutation wird vorgenommen.

## Dateien

- `prototype/v3-t0069-finance-scenario.js`
- `prototype/v3-t0069-finance-scenario-regressions.mjs`
- `prototype/v3-t0075-annual-order-product-flow-smoke.mjs`
- `docs/accounting/a01-t0069-synthetic-finance-assumptions-v1-proposal.md`
- `docs/agent-system/decision-log.md` (D-0197)
- `docs/agent-system/checkpoints/CP-0642.md`

## Erste Reviewrunde vor den Fixes

| Rolle | Urteil | Ergebnis / Auflage |
|---|---|---|
| A02 Simulation | PASS, begrenzt | Vierprofil-Smoke und T-0075-Integrationsfixture sind getrennte Belege; der Makro-Smoke selbst prüft keine Aufträge/Finanzbuchungen. Kein Browser-/Gerätebeleg. |
| A03 Accounting & Finance | NONPASS | P1: Adapter akzeptiert manipulierte D-0197-Werte bei unveränderter Profil-ID. P1: Bestätigung der Payroll-Zahlungs-/Abführungstermine fehlt. Zahlen-/Journalrechnungen sind im engeren Testscope plausibel; künstliche `synthetic_cost_source`-Gegenbuchung ist kein operatives Voll-GL. |
| A09 unabhängige QA | NONPASS | Bestätigt beide P1-Findings. Zusätzlich P2: Monatsperioden werden aus Produktions-/Zeitbelegen statt sämtlichen Finance-Perioden abgeleitet; P2: Aufwandskonten werden nicht gegen Quellen roll-forward abgeglichen. Im aktuellen Fixture sind 12 Monate vorhanden; daher begrenzen diese P2-Punkte den Adaptervertrag, ohne den engen Fixture-PASS rückwirkend zu verwerfen. |

**Folgeauflagen:** Profilbindung, explizit offenes Payroll-Cash-Timing, Monatsperiodenableitung und Kostenquellen-Rollforwards wurden anschließend bearbeitet.

## Fixstatus und verbleibende Gates

Alle Rechen-/Jahresfunktionen binden nun jedes Profilfeld exakt an die D-0197-Konstante; Regressionen weisen veränderten Lohnsatz, Gemeinkostenpool und Maschinenkostensatz zurück. Payroll wird nur abgegrenzt: Aufwand und offene Verbindlichkeiten werden geprüft, Cash bleibt `PENDING-no-authorized-settlement-schedule`. Die Monatskontrollen umfassen den gesamten Start-Ende-Zeitraum und sämtliche erfassten Finanz-/Quellenperioden; für 2027 wird die volle 12-Monatsabdeckung explizit assertiert. Kostenkonten für Payroll, Maschinen und Fertigungsgemeinkosten werden gegen Quellen-/Umlagewerte abgeglichen.

Die gezielten Regressions- und T-0075-Jahresläufe bestehen. A03-Fixreview und finales A09-Re-Review PASS im begrenzten D-0197-Testscope; alle vier Harness-/Adapterhashes stimmen mit den geprüften Dateien überein. Maschinenminuten werden aus der Operationsdauer abgeleitet: der 3-€/Maschinenstundensatz ist ein synthetischer Zeitproxy, kein separat gemessener Maschinenlaufzeitbeleg. Browser-/Gerätebeleg wurde nicht erzeugt. Der vollständige operative V3-Finanzfluss einschließlich gesetzlicher Payroll/Steuerabführung, operativer Bewertung/COGS, dynamischem BAB und produktivem Hauptbuch ist nicht durch diesen synthetischen Adapter abgeschlossen. D-0188s Waiver und die bisherigen Ticketgrenzen bleiben unberührt.

Es wurde nicht gestaged, committet, gepusht oder deployed.
