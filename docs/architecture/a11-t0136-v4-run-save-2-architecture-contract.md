# A11 – T-0136: Architekturvertrag V4-RUN-SAVE-2

**Status:** Architekturvertrag zu D-0231 dokumentiert; Umsetzung noch ausstehend.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Goal/Ticket:** MG-002 / SLG-002.2 / T-0136
**Autor:** A11 – TECHNICAL_ARCHITECT
**Mitwirkende:** A02 (V4-Quellflussanalyse), A03 (Finanzreview), A04 (Persistenzreview)
**Unabhängige QA:** A09-Contract-Review PASS mit Auflage am 2026-11-18; die Auflage ist in Abschnitt 3 präzisiert. Ein Re-Review der Textkorrektur ist noch nicht ausgeführt.
**Browser-/Gerätetest:** nicht ausgeführt.

## 1. Geltungsbereich

D-0231 gibt für T-0136 einen eigenen versionierten V4-Run-/Save-Vertrag V4-RUN-SAVE-2 frei. Er trägt rungebundene Rechnungs-, gespeicherte Zahlungstags-, endgültige Forderungsausfall- und SimTAX-Korrekturereignisse sowie replay-validierte Finanznebenbuchstände.

Diese Freigabe betrifft den lokalen V4-Run-/Save-Vertrag. Sie ist keine Datenbankmigration, keine V3-Änderung, keine gesetzliche Umsatzsteuer- oder Steuerfreigabe und keine Releasefreigabe.

Der bestehende Stand V4-RUN-SAVE-1 / V4-RUN-1 / V4-FINANCE-1 bleibt unverändert. Dieser Vertrag dokumentiert den Zielumfang; Rechnungs- und Ausfallquellruntime, Nebenbuchintegration und SAVE-2-Validator sind noch nicht implementiert.

## 2. Versionierungsgrenze

- Das neue Format erhält die Kennung V4-RUN-SAVE-2 mit explizit passenden Run- und Finanzmodellversionen.
- V4-RUN-SAVE-1 bleibt unverändert und wird nur durch seinen bestehenden Validator geladen.
- Es gibt keine implizite Migration. Eine spätere Migration zwischen SAVE-1 und SAVE-2 benötigt ein eigenes, versioniertes Gate und fail-closed Tests.
- V3-Run-, Save- und Finanzverhalten bleiben unverändert.
- Die Ablage bleibt eine lokale Browser-JSON-Sicherung. Kein Server-, Cloud-, Datenbank-, Mehrgeräte- oder Authentizitätsclaim.

## 3. Ereignisvertrag

Jedes Ereignis wird an genau einen Run gebunden und enthält mindestens:

| Feld | Zweck |
|---|---|
| runId | Erzeugender V4-Lauf |
| eventId | Stabile, innerhalb des Runs eindeutige Identität |
| eventType | Versionierter Typ |
| simulationDate | Wirksamer Simulationstag |
| periodId | Periode abgeleitet aus dem Wirksamkeitstag |
| sequence | Stabiler Ordnungsindex für denselben Tag |
| sourceRef | Unveränderlicher Auftrag-, Rechnungs- oder Ausfallbezug |
| payload | Typgeprüfte Ereignisdaten |

Die Folge ist chronologisch und deterministisch. Am selben Tag prüft der Validator den stabilen sequence-Wert und die fachlichen Abhängigkeiten: Rechnung vor fixiertem Zahlungstag; Rechnung und gespeicherter Zahlungstag vor dem Fälligkeitsergebnis; endgültiger Vollausfall vor SimTAX-Korrektur. Je Rechnung gibt es am gespeicherten Zahlungstag genau ein terminales Zahlungsausgangsereignis: entweder einen vollständigen Zahlungseingang über den gesamten Bruttobetrag oder den endgültigen Vollausfall. Beide Ereignisse sind gegenseitig exklusiv; Teilzahlungen und mehrere Zahlungseingangsereignisse je Rechnung gehören nicht zum bestätigten T-0136-Scope. Der Vollausfall tritt nach D-0221/D-0222 am gespeicherten Zahlungstag ein und schließt jede spätere Zahlung aus. Nur auf den Vollausfall folgt die SimTAX-Korrektur. Doppelte oder widersprüchlich geordnete Ereignisse werden abgelehnt. Die Makroereignisse behalten ihre 1:1-Prüfung gegen die Makroperioden; diese Beschränkung gilt nicht für alle Eventtypen gemeinsam.

Erforderliche Eventtypen:

1. **invoice_issued:** stabile invoiceId und orderId, Kundenprofilkategorie, Rechnungsdatum/-periode sowie unveränderlicher Netto-, ursprünglich gerundeter SimTAX- und Bruttobetrag in Cent einschließlich Rundungsregel-ID.
2. **payment_day_fixed:** einmalig bei Rechnungserstellung festgelegter und gespeicherter tatsächlicher Zahlungstag sowie Profil-/Auswahlregelreferenz; Restore und Replay ändern ihn nicht.
3. **customer_full_payment_received:** einmaliger vollständiger Zahlungseingang über exakt den Rechnungsbruttobetrag am gespeicherten Zahlungstag; referenziert Rechnung und Eingangstag. Danach darf für dieselbe Rechnung kein final-default-Ereignis folgen.
4. **receivable_final_default:** endgültiger Vollausfall der referenzierten Rechnung am gespeicherten Zahlungstag. Für diese Rechnung ist danach keine Zahlung zulässig.
5. **simtax_default_correction:** einmalige Korrektur mit Referenz auf Rechnung und Ausfallereignis, ursprünglichen Steuerbetrag, Wirksamkeitstag/-periode und Regelversion. Der Betrag ist exakt negativ gleich dem ursprünglich gerundeten SimTAX-Betrag.

D-0221–D-0225 bestimmen den terminalen Ausgang und dessen Folgen: vollständige Zahlung oder endgültiger Vollausfall am gespeicherten Tag, nie beide; Teilzahlungen sind ausgeschlossen. D-0226–D-0229 verlangen einen gemeinsamen Rechnungsnenner für die 12/6/2-Quoten, statische möglichst gleichmäßige Verteilung, proportionalen Restübertrag und Nachholung innerhalb derselben Kategorie. SAVE-2 muss eine versionierte Auswahl-/Quotenregel mit stabilen Zählern, Resten und Nachholständen binden oder diese Werte vollständig und deterministisch aus der gebundenen Rechnungsfolge rekonstruieren. Die konkrete Auswahlalgorithmus-Version ist Teil des Runvertrags; dieser Architekturvertrag führt keinen zusätzlichen Algorithmus ein.

## 4. Replay-validierte Finanznebenbücher

SAVE-2 kann berechnete Salden als abgeleitete Snapshots enthalten, nicht als frei editierbare Buchungsquelle. Für T-0136 sind mindestens zu binden:

- unveränderlicher Opening-Fingerprint und Finanzmodellversion;
- Forderungsbestand (AR), SimTAX sowie Forderungsverlust-/Ergebnisstände;
- Stichtag und Periode des Saldos sowie letzter angewendeter Eventcursor;
- Quellenreferenz und eindeutige Idempotenz-/Dedupe-Kennung je Veränderung.

Der Validator rekonstruiert Salden aus Opening-Werten und gültigen Ereignissen und vergleicht sie mit Snapshots. Er lehnt unbekannte Quellen, veränderte Rechnungsbeträge, falsche Perioden, doppelte Ereignisse, Ausfall vor dem gespeicherten Zahlungstag, Zahlung nach endgültigem Ausfall, mehrfache SimTAX-Korrekturen und nicht centgenaue Korrekturen fail-closed ab.

A03s Finanzgrenze: Rechnungserstellung erzeugt die Bruttoforderung. Beim endgültigen Ausfall wird die Forderung vollständig ausgebucht und der Forderungsverlust gemäß D-0223 im Ergebnis erfasst. Die SimTAX-Korrektur wird separat referenziert und verändert Bank oder AR nicht nochmals. Gesetzliche Umsatzsteuer nach § 17 UStG ist davon getrennt; ein simulierter Ausfall ist kein Rechtsnachweis der Uneinbringlichkeit.

## 5. Integritätsgrenze

SHA-256- und kanonische JSON-Fingerprints prüfen die innere Konsistenz zwischen Run, Quellenereignissen, Finanzsnapshot und Save-Umschlag. Sie beweisen nicht, wer einen lokalen Spielstand erstellt hat, und schützen nicht gegen eine Person, die sowohl den Spielstand als auch dessen Hashes ändern kann. Es wird keine serverseitige Signatur behauptet.

Restore übernimmt erst nach vollständiger Validierung einen Zustand. Fehlerhafte Ereignisse oder abweichende Salden brechen ohne Teilmutation ab.

## 6. Autorisierung

| Ebene | Status | Grenze |
|---|---|---|
| Domain-/Eventvertrag | D-0225–D-0229 bestätigt; D-0231 gibt den versionierten V4-Vertragsumfang frei | A02/A03 konkretisieren den ausführbaren Vertrag gemäß bestätigten Regeln |
| Runtime/API | D-0231 deckt die V4-T-0136-Umsetzung des Run-/Save-Vertrags ab | Noch nicht implementiert oder getestet |
| Persistenz/Save | Lokaler, versionierter V4-SAVE-2-Vertrag freigegeben | Keine DB-, Servermigration oder implizite SAVE-1-Migration |
| Finanzmutation | Keine allgemeine Buchhaltungs-/Steuerfreigabe | Nur D-0225–D-0229-konforme V4-Simulationsereignisse; A03 muss Finanzwirkung prüfen |
| Release | Nicht freigegeben | Erfordert alle nicht erlassenen T-0136-Gates und unabhängige QA |

## 7. Übergabe und Akzeptanz

1. **A02:** deterministischen V4-Rechnungs-, Zahlungstags-, Zahlungsausfallquellfluss und die D-0226–D-0229-Auswahlbindung umsetzen; Quell-/Eventregressionen.
2. **A03:** Forderungs-, Ergebnis- und SimTAX-Nebenbuchwirkung aus den gebundenen Quellen umsetzen und centgenau abstimmen.
3. **A04:** SAVE-2-Validator, Save/Restore/Replay und Fail-closed-/Idempotenzregressionen implementieren; SAVE-1 und V3 unverändert lassen.
4. **A09:** unabhängige Prüfung von Quelle, Finanzabgleich, Manipulation, Duplikaten, Restore und Replay.
5. **A01:** Ticketgates erst nach PASS aller nicht erlassenen Anforderungen und Reviews schließen.

**Iststand:** Der V4-Kernel erzeugt derzeit keine Kundenrechnung oder endgültige Ausfallquelle. V4-RUN-SAVE-1 akzeptiert nur Makroereignisse. A03 hat keinen V4-Forderungs-/SimTAX-/Ergebnisledger; A04 hat noch keinen SAVE-2-Validator. Implementierung und Tests stehen aus.

## 8. Preflight- und Nachweisstand

Arbeitsauftrag: MG-002 / SLG-002.2 / T-0136; Zielprofil lokales V4-Run/Save. Vorgängerbelege: CP-0689 bis CP-0697. Branch main, HEAD 63c4550ffe93b38d3c12461d792aca7662215371; Arbeitsbaum stark verändert, Fremdänderungen erhalten.

Control-Plane-SHA-256 beim Preflight:

| Datei | SHA-256 |
|---|---|
| AGENTS.md | BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7 |
| docs/agent-system/agent-structure.md | 6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182 |
| docs/agent-system/agent-rights-matrix.md | 111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A |
| docs/agent-system/goals.md | 530F60E7A98A159D5E7F368503E29D9BBC53B825FE5E8F0D44632A52AC9D5DC3 |
| docs/agent-system/ticket-board.md | D308D529A3F56804C14335D3853A34A0EC877CF646972183A3A3561BF6F68614 |
| docs/agent-system/collaboration-state.md | 5E73086AB4FBAB8178CEC1F84F80866706D651210EBA9D8002DBAF835C93086F |
| docs/agent-system/decision-log.md (before D-0231 entry) | 0520C4920815CE293C99970B9F9E50039508AD6DD37D3F8B17FF14A29A029479 |

Current Contract-SHA-256 at preflight: 366035A58585A1C8EE24BFA8AAE5D64443C44665B369844CA07902A1AD7D4AED. A01 added D-0231 during this task; it was read and verified before this document was written.

**Tests, code changes, schema changes, commit/push:** none.
**Git diff check:** to be run after writing this document.

## 9. A09-Auflage – exklusiver Zahlungsausgang je Rechnung

A09 erteilte für den Contract-Review PASS mit der Auflage, den terminalen Zahlungsausgang je Rechnung ausdrücklich exklusiv festzulegen. Diese Auflage ist durch die Änderung von Abschnitt 3 behoben: Am gespeicherten Zahlungstag entsteht je Rechnung entweder ein vollständiger Zahlungseingang in Höhe des Bruttobetrags oder ein endgültiger Vollausfall; Teilzahlungen und die Kombination beider Ausgänge sind ausgeschlossen. Der Ausfall schließt spätere Zahlung aus; nur dieser Ausgang löst die SimTAX-Korrektur aus. Die Regel stützt sich auf D-0221–D-0225 und fügt keine neue Zahlungsverhaltensentscheidung hinzu.

A09-Re-Review des Korrekturtexts: nicht ausgeführt. Die dokumentierte Auflage ist im Architekturtext inhaltlich umgesetzt; ein erneuter QA-PASS für diese Änderung wird nicht behauptet.

**Follow-up-Preflight:** main@63c4550ffe93b38d3c12461d792aca7662215371; vorhandener Dirty Tree erhalten. Nach D-0231 aktualisierte Control-Plane-Prüfsummen: decision-log SHA-256 999900B76B6AB81B60AE27206D1974527B943FEB135437A1EA7D2159496BACAC; ticket-board F409443F4D91CF28C2F5A5B4C35D3A649379B6F38A8D4A8444B89414A4555A63; collaboration-state 70699EFB75D18B421D6CAD8EDB71528FD8B7486563CCC15F5C1F1CA140CD49C7. AGENTS, Agentenstruktur, Rechtekarte und Goals unverändert gegenüber dem vorherigen Preflight.
## Aktueller Implementierungsstand – T-0136, Nachtrag zu CP-0700 (2026-11-18)

Dieser additive Nachtrag aktualisiert den Status des ursprünglichen Vertragsentwurfs. Die in den Abschnitten 1, 6 und 7 festgehaltene Aussage, Source, Finanzledger und SAVE-2 seien noch nicht implementiert, beschreibt den Stand bei Erstellung des Vertrags und ist für den heutigen Status überholt. Die früheren Abschnitte bleiben als Historie unverändert.

### Technischer Stand und Review

- **A02 – Rechnungsquelle:** `prototype/v4/v4-run-invoice-source.js` erzeugt rungebundene Rechnungs-, gespeicherte Zahlungstags-, Vollzahlung-, Vollausfall- und SimTAX-Korrekturereignisse; die D-0226–D-0229-Quoten-/Nachholregeln sind an die Folge gebunden. Regression: `prototype/v4/v4-run-invoice-source-regressions.mjs`.
- **A03 – Finanznebenbuch:** `prototype/v4/v4-t0136-finance-ledger.js` replayt Rechnung, Forderung, vollständigen Zahlungseingang oder endgültigen Vollausfall, Ergebnis-/Verlustwirkung und SimTAX. Die SimTAX-Korrektur ändert Bank und Forderung nicht erneut; gesetzliche Umsatzsteuer wird nicht gebucht. Regression: `prototype/v4/v4-t0136-finance-ledger-regressions.mjs`.
- **A04 – SAVE-2:** `prototype/v4/v4-run-save-2.js` bindet SAVE-1-Makrostate, Rechnungsquelle, Opening-Fingerprint und Finance-Ledger in einem separaten V4-RUN-SAVE-2-Umschlag. Restore validiert erst alle Streams und Replays; SAVE-1 und V3 bleiben getrennt. Regression: `prototype/v4/v4-run-save-2-regressions.mjs`.
- **A09 – unabhängige technische QA:** PASS im geprüften Source-/Ledger-/SAVE-2-Harness-Scope. A09 führte die Rechnungsquellen-, Finanzledger- und SAVE-2-Regressionen sowie Syntaxprüfungen aus. Geprüft wurden unter anderem Restore-/Replay-Idempotenz, Deduplizierung, Lücken, falsche Reihenfolge, Datum und Centbeträge, Cross-Run-Bindung, Hashabweichung, terminale Exklusivität und fail-closed Verhalten ohne Teilmutation.

### Verbleibende Grenzen und Status

**Die technische QA ist kein Nachweis einer realen Eröffnungsbuchung.** Das SAVE-2-Fixture verwendet die synthetische Referenz `fixture:opening-bank-balance` und einen Testsaldo. A03 hat keine autoritative V4-Eröffnungsquelle oder einen realen Opening-Beleg bestätigt. Der Validator belegt die interne Fingerprint-/Ledgerbindung, nicht die Herkunft oder Richtigkeit des Quellbelegs.

Ein vollständiger Hauptbuch- und Jahresabgleich ist mit diesen Modulen nicht belegt. Das isolierte Nebenbuch deckt keine vollständige Payroll-, Steuerabführungs-, Darlehensdienst-, Bestandsbewertungs-/COGS- oder Jahresabschlussintegration ab. Browser-/Geräteprüfung und Releasefreigabe wurden nicht ausgeführt; gesetzliche Umsatzsteuerkorrektur wird nicht freigegeben.

**T-0136 bleibt IN_PROGRESS/PARTIAL.** Die Source-, Finance- und SAVE-2-Technik besteht die geprüften Regressionen und A09-QA innerhalb des beschriebenen Harness-Scope. Die autoritative Eröffnungsbasis sowie vollständiger Hauptbuch-/Jahresabgleich bleiben offene Fachgates. Es werden keine Buchungs-, Steuerrechts-, Schema-, Browser- oder Releasefreigabe behauptet.

**Ausführungsnachweise:** `node prototype/v4/v4-run-invoice-source-regressions.mjs`, `node prototype/v4/v4-t0136-finance-ledger-regressions.mjs`, `node prototype/v4/v4-run-save-2-regressions.mjs`, `node prototype/v4/v4-run-save-regressions.mjs` und `node prototype/v4/v4-run-kernel-regressions.mjs` PASS im aktuellen Checkout. A09 unabhängiger Review ist separat dokumentiert; A09 konnte Git-Status/HEAD in seiner Umgebung nicht unabhängig prüfen. A01 verifizierte den aktuellen Checkout `main@63c4550ffe93b38d3c12461d792aca7662215371` mit umfangreichem vorhandenen Arbeitsbaum. Kein Commit oder Push.
