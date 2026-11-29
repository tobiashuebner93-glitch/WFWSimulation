# A02 – T-0142 V4-Profilvertrag: deterministische Sensitivität und echte Unsicherheit

**Status:** A02-Profilvorschlag an A01; kein Runtime-/Schema-/Architekturentscheid
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A02 – SIMULATION
**Goal / Tickets:** MG-002 / SLG-002.2 / V4 / T-0142; Bezug T-0139/T-0136
**Bezug:** CP-0611, D-0102, D-0163, D-0191, V3-Projektor `prototype/v3-macro-simulation.js`

## Befund: aktueller V3-Vertrag

Die aktuelle V3-Profilsemantik ist im Projektor Pflichtfeldverhalten, nicht bloß UI-Konvention:

- `validateMroRule(rule)` verlangt `formulaId`, `parameterSetId`, `sourceRef`, endliche `referenceMroPctPA`, `coefficient`, `referenceInflationPct`, einen ganzzahligen nichtnegativen `lagPeriods` und zwingend `uncertaintyBand.low/base/high` als endliche Zahlen.
- `assertSource(record, ...)` verlangt dieselbe endliche `low/base/high`-Struktur für allgemeine Makroquellen.
- Der MRO-Rechner wertet die affine Formel deterministisch aus. Er klont `uncertaintyBand` in den Projektionseintrag; er sampelt daraus keine Zufallswerte und wendet keine Wahrscheinlichkeiten an. Die Validatoren prüfen weder `low ≤ base ≤ high` noch Abdeckungswahrscheinlichkeit, Quantile, Verteilung, Kalibrierungsstichprobe oder Konfidenzniveau. Daher ist die V3-Dreierstruktur **kein belegtes probabilistisches Intervall**.
- `makeFinancingHandoff` gibt ohne MRO-Level sofort `null` zurück. Bei vorhandenem MRO-Level benötigt es `mro.uncertaintyBand` oder ersatzweise `newCreditRequest.uncertaintyBand`, jeweils mit endlichen `low/base/high`. Dieser Fallback ersetzt keinen fehlenden MRO-Wert und definiert ebenfalls keine Wahrscheinlichkeitssemantik.
- Die Regressionen versehen synthetische Quellen und T-0071-Stressfixtures mit konkreten Tripeln (z. B. ±0,25 pp). Das sind explizite Testdaten, keine statistisch kalibrierten Bänder oder Produktparameter.

Damit lässt sich die Pflichtfeldsemantik eindeutig belegen: Ein V4-Profil ohne echtes Band kann nicht unverändert in den V3-Validator übergeben werden. V3 wird für dieses Ticket nicht geändert.

## V4-Vorschlag: getrennte Profilobjekte

A02 empfiehlt eine neue, explizit versionierte V4-Profilrepräsentation, unabhängig von der serialisierten V3-Regel. Die folgenden Namen sind konzeptionelle Felder eines Vorschlags, keine Schemafreigabe.

```json
{
  "profileContractVersion": "v4-mro-profile-v1",
  "rateRule": {
    "formulaId": "a02.v4.mro.inflation-affine-monthly.v1",
    "parameterSetId": "v4-mro-synthetic-baseline-2026-11-v1",
    "referenceMroPctPA": 2.65,
    "coefficient": 0.50,
    "referenceInflationPct": 2.00,
    "lagPeriods": 1,
    "unit": "% p.a.",
    "sourceRef": "synthetic-scenario:V4-MRO-affine"
  },
  "sensitivityCases": {
    "kind": "deterministic_sensitivity",
    "executionMode": "analysis_only",
    "inputVariable": "inflationYoyPct",
    "unit": "% y/y",
    "probabilities": null,
    "cases": [
      { "caseId": "inflation-1pct", "inputValue": 1.0 },
      { "caseId": "inflation-2pct", "inputValue": 2.0 },
      { "caseId": "inflation-3pct", "inputValue": 3.0 }
    ]
  },
  "uncertaintyModel": null,
  "uncertaintyBand": null
}
```

**V4-Profilvalidierung (Vorschlag):** `sensitivityCases.executionMode` ist ein Pflichtfeld und muss exakt `analysis_only` sein. Fehlt es oder enthält es einen anderen Wert, ist das V4-Profil ungültig und wird abgewiesen. Diese Anforderung gilt ausschließlich für das vorgeschlagene V4-Profilformat und ändert V3-Validatoren nicht.

Die drei 1/2/3-%-Fälle sind einzelne deterministische Eingabevektoren für `Inflation_y/y`. Sie liefern gemäß D-0191 die bekannten Rechenergebnisse, aber **keine Eintrittswahrscheinlichkeit**:

| Fall-ID | Inflationseingabe | MRO-Ausgabe | V4-Dispo-Ausgabe |
|---|---:|---:|---:|
| `inflation-1pct` | 1,00 % | 2,15 % p. a. | 7,65 % p. a. |
| `inflation-2pct` | 2,00 % | 2,65 % p. a. | 8,15 % p. a. |
| `inflation-3pct` | 3,00 % | 3,15 % p. a. | 8,65 % p. a. |

Die IDs benennen nur Rechenfälle („niedrigerer/eingestellter/höherer Inflationseingang“); sie sind keine Quantile, Prognoseintervalle, Best-/Base-/Worst-case-Wahrscheinlichkeiten oder Konfidenzbänder. Kein Sensitivitätsfall setzt `uncertaintyBand`.
### Nichtbuchender RateResult- und Finance-Handoff-Vertrag

Ein deterministischer Basislauf kann einen nichtbuchenden `rateResult` als Finanzreferenz bereitstellen. Er ist ausdrücklich keine Buchung, kein Cashflow, kein Angebot, keine Kreditkondition für neue Verträge und keine Vertragsannahme:

```json
{
  "resultId": "V4-RATE|run|scenario|2027-01",
  "rateKind": "dispo_total",
  "ratePctPA": 8.15,
  "mroRatePctPA": 2.65,
  "appliedSpreadPp": 5.50,
  "appliedDecisionId": "D-0191",
  "unit": "% p.a.",
  "period": "2027-01",
  "effectiveFrom": "2027-01-01",
  "sourceType": "derived_scenario",
  "profileContractVersion": "v4-mro-profile-v1",
  "profileId": "v4-mro-synthetic-base",
  "profileVersion": "v1",
  "formulaId": "a02.v4.mro.inflation-affine-monthly.v1",
  "parameterSetId": "v4-mro-synthetic-baseline-2026-11-v1",
  "runId": "run-id",
  "scenarioId": "scenario-id",
  "sourceSnapshotId": "macro-snapshot-id",
  "mroInput": {
    "ratePctPA": 2.65,
    "unit": "% p.a.",
    "sourceType": "synthetic_scenario",
    "sourceRef": "official-anchor-carried-as-synthetic",
    "effectiveFrom": "2027-01-01",
    "dataVintage": "2026-11-14"
  },
  "laggedInflationInput": {
    "inflationYoyPct": 2.0,
    "unit": "% y/y",
    "period": "2026-12",
    "sourceType": "synthetic_initial_condition",
    "sourceRef": "scenario:v4:mro-warm-start:2026-12",
    "sourceSnapshotId": "macro-snapshot-2026-12",
    "dataVintage": "v4-mro-synthetic-baseline-2026-11-v1",
    "lagPeriods": 1
  },
  "accountingClass": "information_plan",
  "financeEffect": "none"
}
```

Die Kennungen oben veranschaulichen die erforderliche Provenienz; ihr wörtliches ID-Format ist keine Schemafestlegung. Für einen beobachteten MRO muss `mroInput` die tatsächliche EZB-Quelle, den Veröffentlichungsstand und das amtliche `effectiveFrom` enthalten. Das synthetische Beispiel darf nie als beobachteter Januar-2027-MRO erscheinen. `rateResult` wird nur im aktiven Basislauf erzeugt, nicht für `sensitivityCases`. `rateKind=dispo_total` und `appliedDecisionId=D-0191` kennzeichnen den Gesamt-Dispozins. `sourceType=derived_scenario` bezeichnet die zusammengesetzte Rate; `mroInput.sourceType` hält separat fest, ob der MRO beobachtet oder synthetisch ist. Der Gesamtzinssatz darf wegen des angewendeten synthetischen Aufschlags nie als `observed` bezeichnet werden.

Ein buchungsfähiger täglicher Zinshandoff ist ein separates, von A03 verantwortetes Finanzereignis. Er ist für das Wirksamkeitsdatum nur zulässig, wenn alle folgenden Angaben vorhanden und validiert sind: (1) aktive V4-Dispovertrags-ID und -Version mit ausdrücklicher D-0191-Bindung; (2) tatsächlich gezogener Dispo-Tagesanfangsbestand in ganzzahligen Cent; (3) gültiges, nicht `PENDING` gesetztes `rateResult`, das an diesem Tag wirksam ist. Fehlen Vertrag oder Tagesbestand, gibt es **keinen buchungsfähigen Handoff**. Bei Principal null entsteht kein Zinsereignis. Das `rateResult` selbst ändert weder Bank noch Principal, offene Posten, Angebot oder Vertragsstatus. Nur ein ausdrücklich autorisiertes und von A03 berechnetes Finanzereignis darf in D-0177s tägliche/monatliche Buchungsfolge eingehen.

`analysis_only` cases may not emit `rateResult` for contract use, Finance-Handoff, offer/credit conditions, contract acceptance, postings, bank changes, or cashflows. Any UI or consumer must preserve this execution mode and reject those side-effect paths. Their outputs are comparisons of deterministic inputs and formula outputs only.

## Vertrag für ein echtes probabilistisches Band

Solange kein kalibriertes oder ausdrücklich definiertes probabilistisches Modell freigegeben ist, bleiben `uncertaintyModel` und `uncertaintyBand` `null` bzw. als nicht modelliert gekennzeichnet. Das verhindert, dass Szenarioextreme wie scheinbare Risiken gerendert werden.

Ein späteres V4-`uncertaintyBand` darf nur aus einem benannten probabilistischen Modell hervorgehen und muss mindestens folgende Provenienz tragen:

- Modell-/Versions-ID und Parameterpaket;
- Zielgröße und Einheit (beispielsweise MRO in `% p.a.`) sowie Prognosehorizont/Referenzperiode;
- Verteilung oder explizite Quantilmethode; bei Quantilen auch die tatsächlichen, sortierten Wahrscheinlichkeitsniveaus `p` und die dazugehörigen Werte;
- Daten-/Kalibrierungsquelle, Vintage, Stichproben-/Kalibrierungsfenster und bekannte Modellgrenzen;
- Zufallsseed/Generatorversion, sofern Simulation tatsächlich Zufallszahlen verwendet, oder Hinweis auf deterministische Quantilberechnung.

Das Feld darf nicht allein deshalb „probabilistisch“ heißen, weil es drei Werte `low/base/high` enthält. Falls ein Modell nur einen plausiblen Bereich ohne Wahrscheinlichkeit liefert, ist das ein **deskriptiver Szenariobereich** mit eigenem Typ, nicht `uncertaintyBand`.

## V3-Kompatibilitätsgrenze und Integrationsvorschlag

- V3 bleibt unverändert: Seine bestehenden Profile müssen weiterhin die Pflichtfelder erfüllen. `uncertaintyBand` darf dort nicht entfernt, `null` gesetzt oder durch die 1/2/3-%-Sensitivitätsfälle ersetzt werden.
- V4 erhält `profileContractVersion=v4-mro-profile-v1` und getrennte Felder für Regelparameter, deterministische Sensitivitätsläufe und echtes probabilistisches Modell/Band.
- Ein V4-Profil darf nicht direkt als V3-Profil validiert oder serialisiert werden. Falls V4 dieselbe Rechenfunktion nutzen soll, muss Integration eine reine Formel-/Inputgrenze verwenden, die keine falsche V3-Profilsemantik erzwingt; A02/A04/A09 müssen das vor Implementierung prüfen. Dieses Dokument genehmigt weder einen Adapter noch ein Schema.
- Wenn eine V4-Funktion oder Finanzierungskondition zwingend ein Band benötigt, muss sie bei `uncertaintyBand=null` klar `not_modelled`/`PENDING` setzen. Sie darf nicht 1/2/3 % als Band missverstehen.

## A02-Handoff

**A01 – nächster Adressat:** den vorgeschlagenen getrennten V4-Profilvertrag für die Zielausarbeitung übernehmen oder ändern. Der Nutzer hat D-0191-Zinsformel bestätigt; aus T-0142 folgt keine neue Nutzerentscheidung.

Danach:

- **A04** prüft die Versionierung/Persistenz- und Restoretrennung von V3- und V4-Profilen.
- **A03** bestätigt, dass Sensitivitätsfälle `analysis_only` bleiben und nichtbuchende `rateResult`-Referenzen nur bei aktivem Dispovertrag, Tagesprincipal und gültigem RateResult in einen separaten A03-Finanzprozess übergehen. Sensitivitäten lösen weder Finanzhandoff noch Angebots-/Kreditkonditionen oder Vertragsannahme aus.
- **A09** prüft die Semantiktrennung und sicherheitsrelevante Validator-/Missing-Field-Gates unabhängig.

Keine Änderung an V3, Code, Schema, Architektur oder Buchungen; keine Tests ausgeführt; kein Commit/Push.

## Quellen im Repository

- `prototype/v3-macro-simulation.js`: `assertSource`, `validateMroRule`, `makeMro`, `makeFinancingHandoff`.
- `prototype/v3-macro-simulation-regressions.mjs`: explizit markierte synthetische Eingaben/Tripel; deterministische MRO-Formel-Fixtures.
- `docs/simulation/a02-t0139-mro-zukunftspfad-vorschlag.md`: V4-MRO-Basisformel und 1/2/3-%-Sensitivitätsrechnung.

## A01-Entscheidung D-0194

A01 übernimmt als logischen V4-Vertrag `v4-mro-profile-v1` die Trennung von Regelparametern, deterministischen Sensitivitätsfällen und optionaler echter Unsicherheit. Die Fälle 1/2/3 % bleiben Sensitivitäten ohne Wahrscheinlichkeit; `uncertaintyBand` ist bis zu einem methodisch belegten Modell nicht modelliert. V3 bleibt unverändert. Keine physische Schema-/Runtimefreigabe.
