# A02 – T-0139 MRO-Zukunftspfad (Vorschlag; Handoff an A01)

**Status:** A02-Fachvorschlag erstellt; noch keine Regel-/Releasefreigabe
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A02 – SIMULATION
**Master Goal / Second-Level Goal:** MG-002 / SLG-002.2
**Ticket:** T-0139; Finanzintegration T-0136
**Bezug:** D-0102, D-0163, D-0177, D-0191, CP-0606

## Versionierte Regelkennung und V4-Warm-start

**Vorschlagskennungen:**

- `formulaId`: `a02.v4.mro.inflation-affine-monthly.v1`
- `parameterSetId`: `v4-mro-synthetic-baseline-2026-11-v1`
- SPI-Indexversion/Basket: derselbe versionierte SPI-Warenkorb wie im jeweiligen V4-Lauf; die Vorgeschichte erfindet keine Komponentenpreise.

Damit die monatliche Dispozinsbildung nicht wegen fehlender Start-Historie ab Februar `PENDING` wird, wird die V4-Szenario-Eröffnung mit einer synthetischen SPI-Indexvorgeschichte initialisiert. Das ist eine künstliche Anfangsbedingung, keine beobachtete Inflation, kein HICP und keine historische Marktpreisreihe.

**Normierung und Compounding:**

- Der erste Simulationsmonat `2027-01` erhält den normalisierten synthetischen Startindex `SPI=100,000000`.
- Die Ausgangsrate beträgt konstant 2,00 % effektiv pro Jahr bis einschließlich `2026-12`. Daraus folgt der monatliche Compounding-Faktor `g=(1+0,02)^(1/12)=1,0016515813019202` (rund `0,16515813 %` je Monat).
- Für alle Vorperioden `m` wird deterministisch `SPI_m = 100 / g^d` gebildet, wobei `d` die Zahl der Monatswechsel von `m` bis `2027-01` ist. Die Reihe wird nicht aus Einzelwaren- oder Komponentenpreisen abgeleitet.
- Rundung auf sechs Dezimalstellen dient ausschließlich der Anzeige der Tabelle. Berechnung und gespeicherte Seed-Werte verwenden volle IEEE-754-Zahlpräzision bzw. eine später spezifizierte deterministische Dezimalrepräsentation; die gerundeten Anzeigenwerte dürfen nicht als Eingabe zurückgerechnet werden.

| Periode | Distanz `d` bis 2027-01 | synthetischer SPI-Index |
|---|---:|---:|
| 2025-12 | 13 | 97,877563 |
| 2026-01 | 12 | 98,039216 |
| 2026-02 | 11 | 98,201135 |
| 2026-03 | 10 | 98,363323 |
| 2026-04 | 9 | 98,525778 |
| 2026-05 | 8 | 98,688501 |
| 2026-06 | 7 | 98,851493 |
| 2026-07 | 6 | 99,014754 |
| 2026-08 | 5 | 99,178285 |
| 2026-09 | 4 | 99,342086 |
| 2026-10 | 3 | 99,506158 |
| 2026-11 | 2 | 99,670500 |
| 2026-12 | 1 | 99,835114 |
| 2027-01 | 0 | 100,000000 |

Die Reihe enthält die zwölf monatlichen Vorperioden Januar–Dezember 2026 plus den Vergleichsanker Dezember 2025. Sie liefert sowohl `Inflation_y/y(2026-12)=100×(SPI_2026-12/SPI_2025-12−1)=2,00 %` für den Januar-MRO als auch für jeden Simulationsmonat 2027 einen 12-Monats-Vergleich gegen denselben Monat 2026. `SPI_2027-01=100` ist der künstliche Index-Startpunkt; alle späteren 2027-Indizes kommen aus dem laufenden V4-SPI.

**Startwirkung:** Der Makro-Startzustand enthält einen synthetischen Snapshot `2026-12` mit der obigen Indexreihe und `Inflation_y/y=2,00 %`, `sourceType=synthetic_initial_condition`, `sourceRef=scenario:v4:mro-warm-start:2026-12`. Wegen eines abgeschlossenen Monats Lag verwendet Januar 2027 ausschließlich diesen Wert:

```text
MRO(2027-01-01) = 2,65 % + 0,50 × (2,00 % − 2,00 %) = 2,65 % p. a. (synthetisch)
V4-Dispo(2027-01-01) = 2,65 % + 5,50 pp = 8,15 % p. a. (synthetisch)
```

Die 2,65 % sind am 01.01.2027 ein synthetischer Referenzanker aus dem letzten am 14.11.2026 geprüften EZB-Datenstand (offiziell wirksam ab 16.09.2026), kein beobachteter Januarwert.

**Übergang danach:** Für Februar bis Dezember 2027 wird `Inflation_y/y` des jeweils zuletzt vollständig simulierten Monats verwendet. Jeder Vergleich nimmt die synthetische SPI-Vorperiode desselben Kalendermonats 2026 und den echten Simulations-SPI des korrespondierenden Monats 2027. Die künstliche Vorhistorie wird nicht fortgeschrieben oder zur Veränderung der 2027er SPI-Werte verwendet. Ab 2028 wird die y/y-Rate vollständig aus tatsächlichen simulierten SPI-Werten der zwei entsprechenden Spielmonate berechnet. Wenn ein benötigter 2027er Simulationswert fehlt oder der SPI-Modell-/Basket-Stand nicht übereinstimmt, wird der abhängige MRO/Dispozins `PENDING`; es gibt kein Forward-fill und keine Ersetzung durch den Startanker.
## Ergebnis in Kürze

Der Dispozins bleibt nach bestätigtem D-0191 `MRO + 5,50 Prozentpunkte`. Für den MRO selbst schlage ich eine versionierte, inflationsorientierte Szenarioregel vor. Sie übernimmt die bereits vorhandene affine Modellform aus `prototype/v3-macro-simulation.js`, hebt aber ausdrücklich keine bisherige Fixture zu einem empirisch kalibrierten EZB-Verhalten hoch.

**Vorschlagsformel für synthetische Perioden:**

```text
MRO_synth(t) = 2,65 % + 0,50 × (Inflation_y/y(t−1) − 2,00 %)
Dispo(t)     = MRO_synth(t) + 5,50 Prozentpunkte
```

`Inflation_y/y` ist der im Spiel aus dem synthetischen Preisindex (SPI) berechnete Jahresvergleich, keine gemessene nationale HICP-Rate. Die 2 % sind der symmetrische mittelfristige EZB-Inflationszielwert und dienen hier nur als Referenzanker. Die Koeffizienten 2,65 % und 0,50 sind **synthetische Modellparameter**: 2,65 % ist der letzte von der EZB veröffentlichte MRO-Stand, wirksam ab 16.09.2026; 0,50 ist bereits als unkalibrierter Modellkoeffizient in der bestehenden affine-fixture-Form genutzt. Weder Anker noch Koeffizient sind eine Prognose der EZB oder ein Marktangebot für 2027.

| synthetische Vorperioden-Inflation | synthetischer MRO | V4-Dispo nach D-0191 |
|---:|---:|---:|
| 1,00 % | 2,15 % p. a. | 7,65 % p. a. |
| 2,00 % | 2,65 % p. a. | 8,15 % p. a. |
| 3,00 % | 3,15 % p. a. | 8,65 % p. a. |

Die drei Zeilen sind transparente Sensitivitätsfälle und keine Wahrscheinlichkeits- oder Konfidenzintervalle. Für diesen Vorschlag werden weder Kappung noch Untergrenze ergänzt; D-0191s einfache Addition bleibt sichtbar. A03 muss den Fall eines synthetisch negativen MRO-/Dispozinses bei den Finanzgrenzen beurteilen, bevor eine Buchungsimplementierung erfolgt.

## Quellen- und Datentrennung

1. **Beobachtet:** Für Datumswerte, zu denen die offizielle EZB-Reihe einen MRO mit Wirksamkeitsdatum veröffentlicht hat, wird genau dieser Wert verwendet. Speicherung/Übergabe mindestens mit `sourceType=observed`, `sourceRef`, `effectiveFrom`, `publishedAt`, `observedPeriod`, `dataVintage`, Wert und Einheit `% p.a.`. Es wird nicht auf spätere Veröffentlichungen zurückgeschrieben.
2. **Synthetisch:** Ab dem letzten verfügbaren offiziellen Wirksamkeitsdatum werden Werte nach der oben markierten Regel gebildet. Übergabe mindestens mit `sourceType=synthetic_scenario`, `formulaId`, `parameterSetId`, `scenarioId`, Inflationseingang, Referenzanker, Koeffizient, Lag, Daten-/Regelvintage und Einheit. Diese Rate ist keine beobachtete EZB-Entscheidung.
3. **Start des V4-Profils:** Die zuletzt am 14.11.2026 überprüfte EZB-Tabelle führt MRO 2,65 % ab 16.09.2026; für den 01.01.2027 gibt es in dieser Tabelle noch keinen amtlichen Zinsentscheid. 2,65 % darf ab dem ersten synthetischen Tag daher nur als **synthetischer Startanker aus dem Datenstand 14.11.2026** gelten, nicht als beobachteter Januarwert.
4. **Startinitialisierung:** Die synthetische SPI-Vorhistorie 2025-12 bis 2026-12 erzeugt für den neutralen Start `Inflation_y/y(2026-12)=2,00 %`; damit kann der MRO für jeden Monat 2027 mit einem 12-Monats-Vergleich gegen die synthetische 2026er Periode initialisiert werden.
5. **Fehlende Inflation nach Start:** Fehlt ein tatsächlicher 2027er SPI-Monatswert, ist die Basket-/Modellversion inkonsistent oder fehlt für eine Periode die synthetische/echte Vergleichsperiode, werden MRO/Dispo für den betroffenen Zeitraum `PENDING`; weder 0 %, Referenzanker noch Vorperiodenwert werden weitergetragen.

## Lag, Update und Reproduzierbarkeit

- **Lag:** ein abgeschlossener Kalendermonat. Der Zustand `2026-12` wird einmalig mit der synthetischen SPI-Vorhistorie geladen. Für Januar 2027 verwendet MRO ausschließlich dessen y/y-Wert von 2,00 %; ab Februar wird `Inflation_y/y` des vollständig abgeschlossenen Simulationsmonats `t−1` verwendet. Dadurch wird keine gleichzeitige SPI-/MRO-Wirkung behauptet.
- **Wirksamkeit:** Ein synthetischer Monatssatz gilt ab dem ersten Kalendertag des Monats `t`; ein beobachteter EZB-Satz ab dem amtlichen `effectiveFrom`. Tageszins nach D-0177 verwendet am jeweiligen Simulationstag den Satz, der dann wirksam ist.
- **Unveränderlichkeit:** Pro Lauf werden Modellversion, Parameterpaket, Seed, Quellenvintage und Inflations-Snapshot gespeichert. Dieselben Inputs müssen denselben MRO-Pfad ergeben. Ein Seed beeinflusst den MRO nicht, solange die Formel deterministisch ist; er bleibt als Run-Provenienz erhalten.
- **Vertrag:** Neue MRO-Werte beeinflussen nur den variablen V4-Dispo nach D-0191 ab ihrem Wirksamkeitsdatum. Bereits entstandene Tageszinsen werden nicht rückwirkend neu berechnet. Feste oder anders indexierte Darlehen sowie V1/V3 bleiben unverändert.
- **Finanzgrenze:** Die Makroprojektion selbst erzeugt keine Ziehung, Zinsbuchung, Zinszahlung oder Bankmutation. A03 erhält nur den effektiven Tageszinssatz als Eingabe in den D-0177-Finanzpfad.

## Prüfbarkeit der bestehenden Vorarbeit

`prototype/v3-macro-simulation.js` enthält bereits den Formeltyp `referenceMroPctPA + coefficient × (Inflation_y/y − referenceInflationPct)`, einen expliziten Lag, `sourceType`, `sourceRef`, `parameterSetId` und `synthetic_uncalibrated`. Die Regressionen nutzen dafür ausschließlich gekennzeichnete Fixtures. Der Vorschlag ersetzt die Testwerte nicht heimlich durch Produktdefaults; seine Parameter müssen als eigenes, versioniertes Szenario-Profil eingeführt und separat reviewt werden.

## Implementierungsgrenze der vorhandenen SPI-/Makromodelle

Der statische SPI-Code `calculateV3SpiPeriod` bildet `Inflation_y/y` aus dem aktuellen SPI-Index geteilt durch den zwölf Positionen zurückliegenden Index; bei weniger als zwölf Vorperiodenwerten liefert er `null`. Die vorgeschlagene Indexfolge ist mathematisch ausreichend, um für alle 2027er Monate den gleichen Monat des Vorjahres zu vergleichen, sofern der Lauf dieselbe Basket-/Modellversion verwendet.

Der vorhandene MRO-Projektor mit `lagPeriods: 1` liest zusätzlich den `spi.yearOverYearInflation`-Wert des vorherigen Makro-Snapshots. Für Januar 2027 braucht er folglich einen synthetischen `2026-12`-Snapshot mit `2,00 %` y/y; die reine SPI-Indexliste allein initialisiert diesen MRO-Lag nicht. Das Repository belegt derzeit keinen freigegebenen V4-Persistenz-/Restorepfad, der einen solchen Start-Snapshot übernimmt. Der Vorschlag verlangt daher **keine neue Feldstruktur** und behauptet keinen Runtime-PASS: Eine Umsetzung muss den Seed auf das bereits gültige Snapshot-/Replayformat abbilden und A04/A09 prüfen. Wenn das bestehende Format den Vorstart-Snapshot nicht sicher aufnehmen kann, bleibt der betroffene MRO bis zur autorisierten Integrationslösung `PENDING`.
## A02-Einschätzung und Handoff

- **Fachliche Eignung für D-0102:** erfüllt als inflationsorientierter, deterministischer und offengelegter Szenariopfad.
- **Freigabestatus:** VORSCHLAG. Kein bestätigter Produktparameter außer dem D-0191-Spread. Der 2%-Anker ist an das EZB-Ziel angelehnt, aber der Abbildungsschritt (lineare Steigung 0,50) ist eine synthetische Annahme.
- **Nächster Adressat: A01.** Entscheidet, ob diese expliziten synthetischen Parameter in V4 als Szenario-Startprofil übernommen oder weiter kalibriert werden.
- Danach **A08** prüft die Quellen-/Rechtsabgrenzung; **A03** bestätigt, dass bei jeder wirksamen MRO-Änderung nur ab diesem Tag Tageszinsen entstehen und der monatliche D-0177-Sammelbetrag centgenau ist; **A09** prüft deterministische Reproduktion, Pending-Verhalten, Datumsgrenzen und Ausschluss rückwirkender Mutationen.
- **Keine Nutzerfrage** wurde erstellt; die offene Nutzerentscheidung zur Zinsspreadformel ist durch D-0191 beantwortet. Die verbleibende Unsicherheit sind Modellparameter für eine als synthetisch ausgewiesene Wirtschaftsprojektion.
- Keine Runtime-/Schema-/Buchungsänderung, kein Commit/Push.

## Quellen

- [EZB: offizielle Leitzinsen und Wirksamkeitsdaten](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html) – am 14.11.2026 geprüft; jüngste dort ausgewiesene MRO-Änderung: 2,65 % ab 16.09.2026.
- [EZB: Strategieerklärung 2025](https://www.ecb.europa.eu/mopo/strategy/strategy-review/ecb.strategyreview202506_strategy_statement.en.html) – symmetrisches 2%-Inflationsziel über mittlere Sicht. Die Strategie betont zugleich kontextabhängige Reaktionen sowie Lags und Unsicherheit; diese einfache affine Regel behauptet daher keine Abbildung tatsächlicher EZB-Entscheidungen.
- Repository-Vorarbeit: `docs/simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md`, `docs/simulation/a02-t0063-arbeitsbericht.md`, `prototype/v3-macro-simulation.js`, `prototype/v3-macro-simulation-regressions.mjs`.

## A01-Übernahme D-0192 (2026-11-14)

CP-0610/D-0192 hat diesen A02-Vorschlag als unkalibriertes V4-Basisszenario übernommen. Der vorherige Status „A01 entscheidet“ war der Handoff-Stand bei Erstellung; aktuell gelten die Folge-Reviews in CP-0611. Die Übernahme ist keine EZB-Prognose und keine Laufzeit-/Schema-/Buchungsfreigabe. A03/A04/A08/A09-Gates und D-0192 bleiben maßgeblich.
