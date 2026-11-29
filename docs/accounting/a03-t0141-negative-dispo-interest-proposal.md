# A03 – T-0141: Finanzielle Behandlung negativer synthetischer Dispozinsen (Vorschlag)

| Feld | Wert |
|---|---|
| Status | Fachvorschlag an A01; nicht freigegeben, nicht implementiert |
| Adressat | A01 – MASTER_ORCHESTRATOR |
| Agent | A03 – ACCOUNTING_FINANCE |
| Goal/Ticket | MG-002 / SLG-002.2 / V4 / T-0141; Bezug T-0136/T-0139 |
| Entscheidungsbasis | D-0177, D-0191, D-0192, CP-0611 |
| Stand | 2026-11-14 |
## 1. Preflight

Kontroll- und Fachquellen wurden vor der Arbeit geprüft. SHA-256-Fingerprints:

- `AGENTS.md`: `BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7`
- `docs/agent-system/agent-structure.md`: `6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182`
- `docs/agent-system/agent-rights-matrix.md`: `111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A`
- `docs/agent-system/ticket-board.md`: `958520F0F8C2B0DD47541A096EA284D537A4E89821874E85082C4579A5121466`
- `docs/agent-system/collaboration-state.md`: `6DB8DB66CA96ADF2BCC16E2756524DCD2B346E8FCB1E7CDB5C277482152F3B49`
- `docs/agent-system/decision-log.md`: `9CF42FE54293163CFBB0D6D9DBCD3697C297C522C0FCE2F547D4E8A81911E588`
- `docs/agent-system/checkpoints/CP-0611.md`: `DC500D359FE5F5CE6D606D5A2A78F2B9DCE81836A2DF4511639DBBD256971B8A`
- `docs/agent-system/checkpoints/CP-0612.md` (A04): `E1910F10E6A7496CFF6664C8C0BE03C0419B4C3F60F5DD6F87ECBF0FDFE97A10`
- A02 proposal SHA-256: `E6FF9087EBA859BD1EEB2D3C47EA2EC29F921BC9D8A604712E3E10FA1D2F03E8`
- A03 finance contract SHA-256: `AE9BCD30BAF819683920DA081658A2F799C254CBE26BBBE975538BEC9C3C3B42`
- Existing working-tree changes were preserved.

CP-0613 had not yet appeared in the checkpoint directory at this preflight; no assumption is made about its content. The checkout already contained extensive unrelated local changes. None were discarded.

## 2. Mathematische Grundlage aus bestätigten Regeln

Für jeden Simulationstag `d` gilt nach D-0191/D-0192:

```text
r_d (% p. a.) = MRO_d (% p. a.) + 5,50 Prozentpunkte
interest_d (EUR) = drawnPrincipal_d (EUR) × (r_d / 100) / 365
```

D-0177/D-0191 bestimmen tägliche Actual/365-Berechnung, keine Tagesrundung und monatliche Aggregation mit einmaliger Cent-Rundung. Der maßgebliche Dispo-Hauptbetrag und der wirksame Zinssatz des Tages sind als Quelle je Tag zu erhalten. MRO-Sprung oder synthetischer Monatssatz wirken nur ab dem ausgewiesenen Wirksamkeitsdatum; vergangene Tage werden nicht rückwirkend neu bewertet.

**Vorzeichen: mathematische Konsequenz.** `r_d > 0` ergibt positiven Zinsaufwand/Belastung; `r_d = 0` ergibt null; `r_d < 0` ergibt einen negativen Rechenbetrag. D-0191 sagt `MRO + 5,50 pp` und D-0192 ergänzt ausdrücklich keine Untergrenze. Daher darf ein negativer Gesamtzins nicht in null umgewandelt werden, ohne D-0191/D-0192 zu ändern.

Die affine D-0192-Formel ergibt:

- `MRO = 0 %` bei `Inflation_y/y = −3,30 %`; der Dispozins bleibt dann **+5,50 %**.
- **Dispozins = 0 %** bei `MRO = −5,50 %`, entsprechend `Inflation_y/y = −14,30 %` unter D-0192.
- Nur unterhalb dieses zweiten Schwellenwerts ist der Dispozins negativ. Ein negativer MRO allein bedeutet somit noch keine Gutschrift.

## 3. Vorgeschlagene Monatsverarbeitung

Dies ist ein **A03-Vertragsvorschlag**, keine bereits bestätigte Produkt-/Buchungsentscheidung:

1. Für jeden Tag mit belegtem gezogenem Principal und gültiger Quellenrate `r_d` den signierten Tagesbetrag bilden. Principal in ganzen Cent; Zinssatz als kanonischer Dezimalwert in Prozent p. a. Keine Rundung auf Tagescent.
2. Über alle Tage des tatsächlichen Kalendermonats signiert summieren. Falls ein Satz im Monat wechselt, werden die Tagessätze mit ihren jeweils effektiven MROs angesetzt; eine Teilmonatssumme wird nicht separat gerundet. Der Betrag gehört zum Monat der tatsächlichen Simulationstage, nicht zu einem geplanten/verschobenen Ursprungsdatum.
3. Monatsbetrag einmal auf Cent runden. Empfohlene symmetrische Szenarioregel: kaufmännisch `half away from zero` (z. B. +0,005 EUR → +0,01 EUR; −0,005 EUR → −0,01 EUR). D-0177 bestimmt „auf Cent“, aber nicht ausdrücklich die Tie-Break-Rundungsart; deshalb ist `half away from zero` hier noch ein Vorschlag.
4. Ergebnis als **ein signierter Monatssammelposten** ausweisen. `+` ist Belastung, `−` ist Gutschrift, `0` ist kein Geldfluss. Fehlende tägliche MRO-/SPI-/Principal-Quelle ergibt `PENDING`, niemals null.
5. Abrechnungsperioden-/Source-Snapshot und Tagesliste mit Formel-/Parameter-ID, Datum, effektivem MRO, Dispozinssatz, gezogenem Principal, Tageszähler und ungerundetem Tagesbetrag speichern. Der Monatsabschluss muss replay-idempotent sein; eine Gutschrift darf nicht zusätzlich als Principalzahlung und als Bankgutschrift doppelt gezählt werden.

**Geld- und Ergebniswirkung als empfohlene Behandlung:** Positiver Monatsbetrag belastet das Bankguthaben bzw. erhöht einen negativen Bank-/Disposaldo und belastet Zinsaufwand. Negativer Monatsbetrag wird als Zinsgutschrift auf dasselbe Bankkonto abgebildet: Bankbestand steigt bzw. negativer Saldo wird kleiner; Ergebnis erhält Zinsertrag oder eine gesondert festgelegte Aufwandsminderung. Empfehlung für eine eindeutige P&L ist ein separater Zinsertrag. Der Kreditbetrag wird nicht als separater, zweiter Rückzahlungs-Event verändert; die Bankgutschrift verändert jedoch den Nettobank-/Überziehungssaldo ab dem Buchungstag. `0,00 €` erzeugt weder Belastung noch Gutschrift.

Die Empfehlung `negative Zinsen als Gutschrift/Zinsertrag` folgt der vorzeichenbehafteten Rechnung, ist aber **eine zusätzliche Spiel-/Vertragsannahme**. Die Formel allein bestimmt keine Bilanzkonten, Gutschriftmechanik, Ergebniszeile oder Verbuchung. Sollte das Spiel einen negativen Gesamtzins nicht gutschreiben, wäre der fachlich korrekte Zustand bis zu einer abweichenden Vertragsregel `PENDING`, nicht stillschweigend null.

## 4. Handrechenbare Kontrollvektoren

Jeweils konstante gezogene Hauptforderung **1.000,00 €** während **31 Tagen**, keine Tilgung und keine weiteren Ein-/Ausgänge im betrachteten Zeitfenster. Tageszins ungerundet; Monatsbetrag einmal centgerundet (empfohlene Rundung `half away from zero`):

| MRO p. a. | Dispo nach D-0191 | Ungerundete 31-Tage-Summe | Vorgeschlagener Monatsposten | Wirkungsvorschlag |
|---:|---:|---:|---:|---|
| 0,00 % | +5,50 % | +4,6712328767 € | **+4,67 €** | Bankabgang / Zinsaufwand |
| −5,50 % | 0,00 % | 0,0000000000 € | **0,00 €** | kein Cash- und kein Ergebnisposten |
| −6,50 % | −1,00 % | −0,8493150685 € | **−0,85 €** | Bankgutschrift / Zinsertrag (zusätzliche Produktannahme) |
| −5,49 % | +0,01 % | +0,0084931507 € | **+0,01 €** | Bankabgang / Zinsaufwand |
| −5,51 % | −0,01 % | −0,0084931507 € | **−0,01 €** | Bankgutschrift / Zinsertrag (zusätzliche Produktannahme) |

Vektoren prüfen Vorzeichenwechsel und Cent-Rundung, nicht Markt-/EZB-Plausibilität. In realem Lauf wird das Principal je Simulationstag eingesetzt; ein 31-Tage-Monat mit konstantem Principal dient nur als einfacher Kontrollfall.

## 5. Offene technische und fachliche Grenzen

- D-0177 bestimmt nicht ausdrücklich die Tagesstands-Konvention innerhalb eines Tages und die Position des Monatsendposts relativ zu anderen Monatsendereignissen. Die bestehende Ereignisreihenfolge muss maßgeblich sein; A02/A03 müssen vor Runtime-Implementierung den ausgewählten Tagesstand belegen.
- D-0177 sagt nur „Cent-Rundung“; die empfohlene symmetrische Rundungsart braucht Übernahme in den Finanzvertrag. Kein tägliches oder pro Zinssatzsegment getrenntes Runden.
- Die exakte Zahlpräzision/serialisierte Repräsentation des aus SPI abgeleiteten Zinssatzes ist nicht durch dieses Proposal festgelegt. Eine spätere Implementierung muss die Rate deterministisch und ohne Tagesrundung reproduzieren; A04/A09 müssen Snapshot, Replay und Hash-Grenze mitprüfen.
- D-0191/D-0192 lassen keine Zinsuntergrenze zu. Eine negative Gutschrift ist hier empfohlen, aber noch nicht freigegeben. Ohne diese Produktannahme darf ein negativer Gesamtzins nicht als gebuchter Cashflow umgesetzt werden.
- Die V4-Dispo- und Monatsabschlussbuchungen bleiben bis zu separater Implementierungsfreigabe nicht autorisiert.

## 6. A03-Empfehlung an A01

Für den V4-Szenariopfad wird empfohlen: den signierten täglichen Zinsbetrag ohne Zwischenrundung zu bilden, Monatsbeträge vorzeichengetreu einmal mit `half away from zero` auf Cent zu runden, positive Werte als Belastung und negative Werte als explizite Bankgutschrift/Zinsertrag zu verbuchen. Das erhält D-0191s mathematische Formel ohne versteckten Floor und macht die Auswirkungen erklärbar. Vor Übernahme der signierten Ergebnis-/Cashbehandlung ist eine ausdrückliche Governanceentscheidung erforderlich; dieser Bericht fragt den Nutzer nicht und nimmt keine Entscheidung vor.

Nächster Adressat: **A01** zur Entscheidung über Rundungsmodus und negative Zinsgutschrift; danach A09 unabhängige Grenzfall-/Reconciliation-Prüfung und gegebenenfalls A02/A04 für Ereignisreihenfolge und Replay. T-0141 bleibt bis zur Übernahme und Review offen.



## A01-Entscheidung D-0193

A01 übernimmt den signierten Monatsnettobetrag als V4-Szenariokonvention: positiv Belastung/Zinsaufwand, negativ Bankgutschrift/Zinsertrag, null keine Mutation; Tageswerte nach Actual/365 ungerundet, monatlich einmalig auf Cent, halber Cent vom Nullpunkt weg. D-0193 ist keine Rechts-/Bankpraxisbehauptung und autorisiert keine Implementierung oder Buchung.
