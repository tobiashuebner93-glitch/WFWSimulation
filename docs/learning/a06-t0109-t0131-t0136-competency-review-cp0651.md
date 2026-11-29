# A06 – Fachbeitrag T-0109, T-0131 und T-0136 (CP-0651)

**Status:** T-0109: A06 Fachbewertung PASS, A09 unabhängiger Berichts- und aktueller Implementierungsreview PASS; als definierter Inquiry-Einzelfall abgeschlossen. Keine Abnahme der vollständigen Prozesskette. T-0131/T-0136: Lernbeitrag und Abgrenzung dokumentiert, keine Ticketabnahme.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent:** A06 – IHK_LEARNING
**Datum:** 2026-11-16
**Master Goal / Second-Level Goal:** MG-002 / SLG-002.4; Beitrag zu T-0131 und T-0136
**Tickets:** T-0109; T-0131; T-0136
**Vorgänger-CP:** CP-0650; Arbeitsbasis `main` / `63c4550ffe93b38d3c12461d792aca7662215371`
**Start-/Zielprofil:** T-0109: offener, fristgerechter Kundenanfrage-Datensatz; neutrale Übung ohne Angebotsabgabe oder Unternehmensmutation. T-0131: geführte Produkt-/Marktentscheidung mit explizit synthetischen Modellannahmen. T-0136: V4-Rechnungswesen-Monatsabschluss und Plan-Ist-Lernen aus belegten Werten.

## Preflight-Digest und Arbeitsgrenze

CP-0650 enthielt einen Digest, aber die Hashes von `ticket-board.md` und `collaboration-state.md` weichen vom aktuellen Stand ab. Daher wurden die aktuellen Abschnitte zu T-0109/T-0131/T-0136 und die einschlägigen V4-/Lernquellen direkt erneut gelesen. Die übrigen Digest-Hashes stimmen.

| Feld | Stand vor Bearbeitung |
|---|---|
| Branch / HEAD | `main` / `63c4550ffe93b38d3c12461d792aca7662215371` |
| Arbeitsbaum | 181 bestehende Status-Einträge; 42 getrackte Änderungen und umfangreiche ungetrackte Checkpoints/Artefakte bereits vorhanden. Keine davon verworfen oder übernommen. |
| Änderungen dieses Auftrags | A06-Bericht und CP-0651; A01-Statusfortschreibung in Ticketboard, Collaboration-State und Goal-Status zur begrenzten T-0109-Abschließung. |
| Kontrollhashes | `AGENTS.md` BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7; `agent-structure.md` 6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182; `agent-rights-matrix.md` 111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A; `goals.md` 6A4073A85B409428C7817388C7AF77C3DECAA2147B505161284A2C4D262F76C2; `ticket-board.md` 45C3C098C3D8B83C14C2661FB90494C656F7391AC8433540555E2186484D3B02; `collaboration-state.md` AFF107B03136747C97694C46FAB135170DF832762B732E5C4BAAAE02F0CBC197; `decision-log.md` 7B53D6397E60AE17ED6CFCF9CD6EB0804F6683F8528EA44314E72EABC2043B38. |
| Relevante Entscheidungen | keine neue D-ID; bestehende Grenzen aus D-0147/D-0159/D-0162 sowie T-0131 synthetischer Rezepturanker und T-0136/D-0186/D-0188/D-0197 bleiben unverändert. |
| Abhängigkeiten / offen | T-0109: A09-Berichtsreview und aktueller Einzelfall-Endreview PASS; definierter Einzelfall abgeschlossen, kein Browserhash-/Mobilmatrixanspruch. T-0131: A02/A03/A08/A09/A12, Produktkatalogverkauf und Kalibrierung bleiben offen. T-0136: A03 führt; Implementierungs-, Beleg-, Save/Restore-, A09- und A12-Gates bleiben offen. |

## Quellenmanifest v1

**Auswahlregel:** ausschließlich die im Auftrag genannten Fälle/Tickets und ihre direkt maßgeblichen Spezifikationen, Kompetenzzuordnungen, aktuellen Implementierung sowie den vorhandenen Prüfungsrahmen-Auditbericht. Keine Prüfungsoriginale werden geöffnet oder übernommen. **Dateitypen:** Markdown, JSON, JavaScript. **Ausschlüsse:** gesamter restlicher Prüfungsquellenkorpus, übrige Eventfragen und nicht einschlägige V3/V4-Codepfade. **Nenner:** 8 ausgewählte Dateien; alle acht wurden im benötigten Umfang gelesen. Dieses Manifest belegt keine Gesamtkorpusabdeckung, OCR-/Lesbarkeitsprüfung, Lizenzklärung oder psychometrische Validierung.

| Quelle | SHA-256 | Einzeldisposition |
|---|---|---|
| `docs/learning/t-0068-v3-prozesslernobjekt.json` | BA2E8B2330C34EF563C62FC28BAC60A915507D77734CE998A011D074196D6C45 | T-0109 Prozessziel, acht Schritte und Erfolgsmerkmale als fachlicher Sollmaßstab gelesen. |
| `prototype/v3/inquiry-practice.js` | 51C6AC5C9FDA5DA4627FCA30A8885DF25721A5E20F0384E034EEA0DF480DDE22 | Implementierte Frage, Optionen, Schlüssel, Feedback, Eligibility und Nichtmutationshinweis geprüft. |
| `docs/learning/t-0068-v3-kompetenz-und-lernzuordnung.md` | 4DF10B2FB78D1D228FCED2557926AF567D24803D1F6BE7F9E04A2A9F29D51245 | Abgleich auf V3-03/06/07/08/11 und bestehende Zuordnungen. |
| `docs/learning/wirtschaftsfachwirt-kompetenzlandkarte.md` | A45C76A9164BC970758911F8904996CBCE955319C85F56C919EFC101F5D5DF19 | ID-Abgleich für WBQ/HQ Kompetenzbezeichnungen. |
| `docs/learning/a06-a07-hq-wq-pruefungskorpus-audit-cp0491.md` | DCF18159FE3F9363EED01243A69E6A425C173F4E011699E0421583077824132B | Bestätigte Fragenbasis und Abdeckungs-/Rechtegrenzen geprüft; keine Änderung/Erweiterung dieser Basis. |
| `docs/agent-system/a01-browser-feedback-ticket-package-cp0587.md` | 18ACB09FAA82804F3A6F9A43D50B2291326A93216A6468081CDE7B5DD31D81D4 | T-0131 Ziel, Annahmen und Akzeptanzumfang gelesen. |
| `docs/accounting/v4-finance-event-accounting-contract-t0136.md` | 41B86F0E02E949A0F6601E9390D10EBE948230CC5077148895AA211810300975 | T-0136 Finanz-/Eventgrenzen, PENDING-Fälle und A03-Verantwortung geprüft. |
| `docs/agent-system/v4-goal-steam-roadmap.md` | D68F19521279EE5F876A4701F6A3640170D166ECCE85CBBF1A9D4DDFD24805CD | V4-M1–M10, O4/O5/O9 und Ticketrouting geprüft. |

**Externe Normreferenzen (außerhalb des Acht-Dateien-Manifests):** WFachwPrV § 4, [amtliche Seite](https://www.gesetze-im-internet.de/wfachwprv/__4.html); WFachwPrV § 5, [amtliche Seite](https://www.gesetze-im-internet.de/wfachwprv/__5.html). Die offiziellen Seiten des Bundesministeriums der Justiz/Bundesamts für Justiz wurden am 2026-11-16 abgerufen und die zitierten Qualifikationsbereiche gegen ihren aktuellen Seiteninhalt geprüft. Sie zählen nicht zum lokalen Dateikorpus und sind daher nicht im SHA-256-Dateimanifest oder dessen Nenner enthalten.

## Fachliche Bewertung

### T-0109 – Anfrage vor Angebotsentscheidung

**Fachliche Abschlussbewertung: PASS für den implementierten Einzelübungsfall; kein Gesamtabschluss des Tickets.** Die Frage „Welche Prüfung ist vor einer Angebotsentscheidung … sinnvoll?“ ist mit den vier sichtbaren Antwortoptionen eindeutig lösbar: A ist die einzige fachlich tragfähige Antwort. Status und Frist, geforderte Fähigkeiten, Kapazität und Auftragsgröße werden geprüft; Segment/Größe bleiben Kontext statt Auftrag, sicherer Umsatz oder Zuschlagsgarantie. Die drei Distraktoren decken drei klar unterscheidbare Fehlvorstellungen ab: Anfrage=Auftrag/Umsatz (B), positive Kalkulation ersetze Ressourcen-/Fristprüfung (C), Kontext garantiere Zuschlag (D). Das Feedback korrigiert den jeweils zentralen Denkfehler.

**Kompetenzmapping:** Primär ist das Prozesslernziel V3-06 / `vw-value-chain`: Anfrage und späteren Auftrag als getrennte Prozesszustände einordnen und unzulässige Übergänge erkennen. Sekundär berührt der Fall V3-03 / `vw-market-demand` und V3-08: Angebots-/Kundenentscheidung und Nachfragekontext einordnen. Das entspricht den WFachwPrV-Lernkontexten „Volks- und Betriebswirtschaft“ (§ 4 Abs. 1: Zusammenwirken betrieblicher Funktionen) und Marketing/Vertrieb (§ 5 Abs. 4, insbesondere Vertriebsmanagement). Der Fall belegt eine vorgelagerte Prüfung im Kunden-/Vertriebsprozess; er übt keinen umfassenden Einsatz marketingpolitischer Instrumente, nicht die gesamte Vertriebskompetenz und ist kein IHK-Prüfungsitem.

**Lernwirkung und Reichweite:** geeignet als formatives Abruf-/Fehlerkorrekturtraining für einen frühen Entscheidungspunkt in einem realen Anfragekontext. Das Musterfeedback ist kriterienspezifisch und der gespeicherte Versuch an Anfrage/Quellrevision gebunden. Der Lernstatus ist getrennt vom Unternehmenslauf; der dokumentierte Browserpfad und Integritätsschutz belegen den vorgesehenen Lernfluss, nicht Lernzuwachs, dauerhafte Kompetenz oder psychometrische Güte. Das Prozesslernobjekt beschreibt acht Schritte bis Zahlung. Der implementierte Fall deckt nur `identify_inquiry` ab; die übrigen Schritte (Kalkulation, Angebot, Kundenentscheidung, Planung, Lieferung/Abnahme, Rechnung/Zahlung) sind damit nicht fachlich abgenommen.

**Abgenommene Fragenbasis:** unverändert. Der 540-Fragen-Bestand und die darin dokumentierten Kompetenz-IDs bleiben Referenz; der Audit stellt ausdrücklich keine Vollabdeckung oder gleichmäßige Prüfungsgewichtung fest. Diese eigens formulierte Prozessübung stammt aus internem Lernmaterial, nicht aus einer lizenzierten Prüfungsfrage. A06 nimmt keine neue Frage, ID oder Korpusquelle in die abgenommene Fragenbasis auf.

### T-0131 – Markt- und Produktentscheidung

Der Lernbeitrag soll die Managemententscheidung mit **WFachwPrV § 5 Abs. 4** (Marketingplanung, Marketinginstrumentarium/Marketing-Mix und Vertriebsmanagement) sowie ergänzend V3-03/V3-04/V3-08 verknüpfen. Lernende sollen Segment-/Kundennutzen, Zielpreis und Qualitätsziel gegen einen begründeten Preiskorridor und eigene Ressourcen abwägen; aus Anfragen oder Durchschnittspreisen darf weder sicherer Absatz noch individueller Marktpreis abgeleitet werden. Ein Werkstoff-/Zeit-/Qualitätsvorschlag ist als synthetischer Spielanker zu kennzeichnen und darf nicht als gemessene reale Rezeptur, Kostenbasis oder IHK-Aussage gelehrt werden.

**Lernstatus:** Beitrag auf Kompetenzebene PASS, Ticket-Lernwirkung nur teilweise belegbar. Derzeitige Vorschau/Guard lehrt Unsicherheit und Bestätigung, aber solange vollständiger Katalogverkauf, reale Mengen-/Kostenkalibrierung und Reviews offen sind, gibt es keinen vollständigen Spiel-zu-Lern-Rückblick für die gesamte Produktentscheidung. Keine Änderung der Fragenbasis empfohlen; bei späterer Erweiterung sind vorhandene Kompetenzen zu verlinken und neue eigenständige Übungsitems separat zu versionieren.

### T-0136 – Rechnungswesen und Controlling-Lernziele

**A06-Schnittstelle:** V4-M1 (Kompetenzkarte ↔ Spielschritt/Wirkung/Lernhilfe/Regression), V4-M6 (Kostenart/Kostenstelle/Kostenträger und Belegbezug), insbesondere V4-M9 (mindestens drei wesentliche Rechnungswesen-Eingaben und je eine positive/negative Plan-Ist-Abweichung; 4/4: Vorzeichen, Centbetrag, Vergleichsbasis, ursächliche Einflussgröße). Für das Optimalziel sind V4-O4 (Kostenstellen/Kostenträger, ungenutzte Kapazität und Verrechnungssätze vergleichen), O5 (Plan/Ist/Ursache und messbare Managementfolge über Monate) sowie O9 (Grund-, Aufbau- und Transferaufgaben aus demselben Rechnungswesenfall) die relevanten Lernziele.

**Kompetenzmapping:** WFachwPrV § 5 Abs. 2 verlangt das Verständnis von Controlling als Unternehmenssteuerungsinstrument und die Kosten-/Leistungsrechnung; § 4 Abs. 2 verankert Rechnungswesen als Dokumentations-, Entscheidungs- und Kontrollinstrument sowie die Auswertung betriebswirtschaftlicher Zahlen und Planungsrechnung. In der bestehenden Landkarte sind `wfprv5-2-controlling` (Soll-Ist-Abweichungen erkennen und Steuerungsmaßnahmen begründen) und `wfprv5-2-kostenrechnung` (Kosten- und Leistungsinformationen auswerten) direkte Ziele.

**Didaktische Qualitätsbedingung:** keine Abweichungsaufgabe ohne ausgewiesene Plan- und Ist-Basis, Zeitraum/Einheit, Vorzeichenkonvention und belegte Ursache. Lernende sollen zuerst die Differenz korrekt berechnen, anschließend Mengeneffekt, Preis-/Satzwirkung oder Kapazitäts-/Verrechnungseffekt anhand der vorhandenen Belege trennen und eine verhältnismäßige Maßnahme begründen. Ein positiver/negativer Gesamtbetrag allein begründet weder Ursache noch Maßnahme. Fehlende Kosten-, Payroll-, Steuer-, Bestands- oder COGS-Daten bleiben `PENDING`; kein Nullwert und kein erfundener Ersatz. V4-Testannahmen (einschließlich D-0197) sind als isoliert/synthetisch zu labeln und nicht als Istbetrieb oder allgemeingültige Kostenregel zu lehren.

## A09-Handoff und Ergebnisgrenzen

**A09-Berichtsreview:** unabhängige read-only QA PASS auf allen fünf Kriterien nach Korrekturen. A09 verifizierte den Hash der geprüften Berichtsfassung (`DF87324BC3A9412A3339D964A0F36C62DD0AA68C64653EC90215ABF7DFA38357`) sowie Quellenmanifest und externe Normreferenzen. Der nachfolgende QA-Vermerk wurde danach ergänzt.

**A09-T-0109-Endreview:** aktuelles Modul/Regression/Browsernachweise PASS im definierten Einzelfallumfang. A09 führte `node prototype/v3/a07-t0109-inquiry-practice-regressions.mjs` aus, Exit 0. Zustands-/Finanzinvarianz, Eligibility, Feedback und Localstorage-Tamperabwehr PASS. CP-0514 bindet ältere Browserbytes; für den Post-Fix-Pfad sind CP-0636/0638/0641 einschlägig, ohne exakte aktuelle Assethashes. A09 führte keinen neuen Browser-/Gerätetest aus. A09 empfiehlt den Ticketabschluss für den Inquiry-Einzelfall; exakte Server-Asset-Provenienz wäre ein zusätzliches, nicht verlangtes Gate.

**Autor:** A06 – IHK_LEARNING. **Mitwirkende:** A01 – Koordination/Statusabschluss; keine weiteren. **Ausführung:** A06 Dokumenten-/Kompetenzprüfung; A09 führte separat die fokussierte Regression aus. **Fachreview:** A06 in eigener Fachrolle; gilt nicht als unabhängige Abnahme. **Unabhängige QA:** A09 PASS für Bericht und definierten T-0109-Einzelfall inkl. aktuellem Modul/Regression/Evidenzreview. **Browser-/Gerätetest:** A09 führte keinen neuen Lauf aus; vorhandene CP-0636/0638/0641 Browserbelege berücksichtigt, exakte aktuelle Assethashes nicht belegt; kein Mobilgerätetest. **Git-Verifikation:** Branch/HEAD und vorbestehender Status geprüft; Änderungen nicht committet.

## Autorisierungsnachweis

| Ebene | Status | D-ID / Entscheider / Nachweis |
|---|---|---|
| Domain-/Eventvertrag | N/A für diesen reinen Lernreview | Keine Domain-/Eventregel geändert. |
| Runtime/API | N/A | Keine Laufzeitänderung. |
| Persistenz/Schema | N/A | Keine Persistenzänderung. |
| Produktive Finanzmutation | N/A | Kein Finanzzustand berührt; PENDING-Grenzen ausdrücklich beibehalten. |
| Release | N/A | Kein Release oder Commit freigegeben. |

**Offene Punkte:** keine weiteren T-0109-Gates für den definierten Inquiry-Einzelfall; kein Anspruch auf Prozessvollständigkeit oder mobile Geräteevidenz. T-0131 und T-0136 behalten ihre übrigen Implementierungs-, Quellen-, Finanz-, QA- und Browsergates.
