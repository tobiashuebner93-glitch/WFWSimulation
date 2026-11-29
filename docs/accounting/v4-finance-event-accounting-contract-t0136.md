# V4-Finanzvertrag: Ereignis-, Perioden- und Abstimmungsgrenzen

**Status:** A03-Arbeitsentwurf zur Review; dokumentarisch, keine Runtime- oder Freigabeänderung  
**Stand:** 2026-11-13  
**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Goal/Ticket:** MG-002 / SLG-002.2 / T-0136; Übergaben T-0069, T-0116, T-0119, T-0120, T-0123  
**Profil/Entscheidungen:** V3-Startprofil ab 04.01.2027; finanzielle Eröffnung 01.01.2027; D-0173–D-0180, ergänzend D-0166/D-0168/D-0170; V4-Übernahme von D-0180 nach D-0233  
**Quellenbasis:** A02 T-0118 Finanzquell- und Periodenmapping; A03 T-0116 Finanzdomain-Vertrag; A09 Reviews T-0117 und T-0120/T-0123/T-0125/T-0126  
**Änderungsgrenze:** Dieses Dokument ist ein fachlicher Event-/Abstimmungsvertrag. Keine Code-, Datenbank-, Schema-, Architektur-, produktive Buchungs- oder Releasefreigabe.

## Zweck und Leitregeln

Dieser Vertrag ordnet vorhandene Ereignisquellen den belegbaren Finanzwirkungen zu. Er trennt operative Simulation, Nebenbücher und ein etwaiges Hauptbuchjournal. Eine Bestellung ist kein Wareneingang; Wareneingang ist keine Rechnung; eine Rechnung ist keine Zahlung; ein gebuchter Vorgang ist nicht automatisch eine gesetzliche Erklärung oder Steuerzahlung.

- Das wirksame Ereignisdatum bestimmt grundsätzlich die Simulationsperiode `YYYY-MM`. Gesetzliche Melde- und Fälligkeitstermine sind zusätzliche, eigene Quellenwerte; sie werden nicht aus dem Spielkalender abgeleitet. Ein Spiel-Arbeitstag ist nicht automatisch ein gesetzlicher Bankarbeitstag.
- Fehlende oder widersprüchliche Quelle, Betrag, Bemessungsgrundlage, Vertragsmerkmal oder Rechtsparameter bleibt `PENDING`, niemals 0, Restwert oder geschätzter Betrag.
- Exakte Wiederholung derselben autorisierten Quelle ist wirkungsneutral; widersprüchliche Nutzlast unter derselben Quelle wird fail-closed abgewiesen. Korrektur erfolgt durch nachvollziehbares Gegen-/Korrekturereignis, nicht durch Umschreiben des Ursprungsbelegs.
- Jede vorgeschlagene Journalzeile muss in Cent Soll = Haben erfüllen. Ein GL-Spiegel darf dieselbe operative Zahlung nicht ein zweites Mal ausführen.

## Event-zu-Accounting-Vertrag

| Nr. / Geschäftsereignis | Datum und Periode | Erforderliche Quell-Evidenz | Bestehende bzw. vorgeschlagene Nebenbuch-/Postinggrenze | Abgleich / Status |
|---|---|---|---|---|
| 1. Eröffnung | Szenario-Eröffnung 01.01.2027; Monat 2027-01 | Run-ID, D-0233-Übernahme von D-0180, Bankbetrag 10.000,00 €, Eigenkapitalgegenposition 10.000,00 € | D-0233 bestätigt D-0180 als V4-Szenarioquelle. Vorgeschlagene Journalabbildung: Soll Bank / Haben Inhabereinlage. Keine Bewertung von Werkbank oder Handwerkzeug. | Opening genau einmal je Run; Bank = Einlage = 10.000,00 €. Das isolierte T-0136-Finanznebenbuch enthält derzeit kein Eigenkapitalkonto und belegt weder vollständiges Hauptbuch noch Jahresabschluss. Save/Restore darf kein zweites Opening erzeugen. |
| 2. Auftrag, Leistung, Kundenrechnung | Vertrags-/Leistungs-/Rechnungsdatum jeweils aus der gebundenen Quelle; Periode zum jeweiligen wirksamen Datum | Auftragssnapshot, Gegenpartei, abgenommene Leistung, Rechnungs-ID, Netto, SimTAX, Brutto, Policy-/Quellreferenz | Der vorhandene Pfad erkennt Leistung, erstellt vereinfachte D-0166-Szenariorechnung und Forderung. Vorgeschlagener Journalspiegel: Forderung an Erlös und separate SimTAX-Szenariokomponente. SimTAX ist keine gesetzliche Umsatzsteuer. | Betrag der Rechnung stimmt mit unveränderlichem Vertragssnapshot und Beleg überein; Leistung wird nicht doppelt als Zahlung/Erlös gezählt. Gesetzliche USt-/Vorsteuerbuchung aus diesem Szenariopfad ist nicht belegt. |
| 3. Kundeneingang und Disporückführung | Eingangsdatum; Periode dieses Datums. Gesetzliche Zahlungs-/Bankwerktage getrennt, falls einschlägig. | Receipt-ID, Kunde, Rechnungs-/Auftragsbezug, Betrag, Datum, Run-/Source-ID; ggf. gepaarte Dispo-Tilgung | Begrenztes AR-/Bank-Ereignis ist vorhanden. D-0168: Forderung sinkt, Bank steigt, kein zweiter Erlös. D-0177: bestehende Disposchuld wird nach dem Eingang zuerst zurückgeführt; danach eigene Zahlungen des Tages. | Bank, offene AR und Dispo-Principal stimmen centgenau mit Eventfolge überein. Der Receipt und seine Tilgung müssen kausal gepaart und replay-idempotent sein. |
| 4. Lieferantenbeschaffung und Wareneingang | Bestellung: `orderedAt`; physischer Zugang: akzeptiertes `currentDate`; beide periodisiert nach jeweiligem Datum | Supplier-/Quote-/Order-/Shipment-ID, Preis-Snapshot, Mengen-/Einheitenbeleg, Movement-ID, accepted receipt, Rechnungs-ID und invoice date | D-0173 erlaubt synthetische Anbieterprofile; deren Preisanker sind Szenarioannahmen, keine aktuellen Marktangebote. Zugang verändert physische Menge. D-0174 erlaubt nach akzeptiertem Wareneingang isolierten Kreditoren-OP aus expliziter Rechnungsevidence. | Bestellte, angenommene und fakturierte Menge/Quelle müssen verbunden und nachvollziehbar sein. Wareneingang allein ändert keine Bank und beweist noch keinen bewerteten Bestand. |
| 5. Lieferantenrechnung, AP und Zahlung | Rechnungsdatum ist Fälligkeitsanker (14 Kalendertage gemäß D-0173); AP-OP gehört zum Rechnungsdatum. Zahlung steht in ihrer eigenen Periode. | Rechnung mit Lieferant, Bestellung/Bestellposition, Wareneingang, Betrag in Cent, Währung, Steuerstatus, Fälligkeit, Zahlreferenz und Autorisierung | Bestehendes isoliertes AP-Subledger: Rechnung erzeugt einen OP; nur separates autorisiertes Zahlungsevent mindert den OP und Bank. D-0179 erlaubt dafür einen deduplizierten GL-Spiegel, keine erneute operative Zahlung. | AP-OP = Rechnung minus ausgeführte Zahlung; Bankabgang nur einmal und am tatsächlichen Zahlungstag. Vollzahlung-/Liquiditätsregeln bleiben maßgeblich. Unbekannter Steuerstatus bedeutet keine angenommene Vorsteuer. |
| 6. Personal, Payroll und Entnahmen | Arbeits-/Abwesenheitsbeleg hat Arbeitstag und Periode; Abrechnung/Fälligkeit folgt eigenem Vertrags- und Rechtskalender | D-0175 fordert Beschäftigungsvertrag, genehmigte tatsächlich geleistete Zeit, Abwesenheit, Person sowie gültige Steuer-/SV-Merkmale und Jahresparameter | Geplante Stunden und `simulated_actual`-Arbeitsblöcke sind keine genehmigten Lohnabrechnungs-Istzeiten. Payroll-OPs und einzelne Netto-/Abführungszahlungen sind erst nach belegter Abrechnung zu erzeugen. Inhaberentnahme bleibt vom Personalaufwand getrennt. | Bruttoaufwand wird durch Netto, Lohnsteuer, Arbeitnehmerbeiträge und sonstige belegte Abzüge ausgeglichen; Arbeitgeberbeiträge separat. Quellen/Parameter fehlen derzeit: Payroll bleibt `PENDING`; keine Pauschalwerte oder Bankmutation. |
| 7. Gesetzliche Steuern und SimTAX | Steuerartenspezifischer Bemessungs-, Melde-, Fälligkeits- und Zahlungszeitraum aus Rechtsquelle; SimTAX folgt eigenem D-0165/66-Szenario | Steuerart, Rechts-/Parameterstand, Bemessungsgrundlage, Abrechnungs-/Meldebeleg, OP, separate autorisierte Zahlung | D-0176 trennt echte USt/Vorsteuer, Payroll-Abgaben und sonstige Steuerarten von SimTAX. Ein Steuer-OP entsteht erst aus nachgewiesener Berechnung/Meldung; Bank sinkt nur bei separater ausgeführter Abführung. | Steuer-OP je Steuerart und Periode stimmt mit Quelle und Zahlung überein. SimTAX darf nicht als gesetzliche Steuerzahlung oder Rechtskonformitätsnachweis dargestellt werden. Unbekannte Lieferantensteuermerkmale blockieren die betroffene Steuerkontierung. |
| 8. Dispo-Draw, Zins und Quartalslimit | Draw-/Rückzahlungsdatum ist Wirksamkeitsdatum; Tageszins nach D-0177 wird monatlich abgerechnet; Limit wird zum Quartalsbeginn aus belegter Bilanzsumme des Vorquartals neu berechnet | Ausdrückliche Draw-Autorisierung, Fehlbetrag, freier Rahmen, Draw-/Repayment-ID, Tagesstände, wirksamer MRO-Stand und belegte Quartalsabschluss-Bilanzsumme | D-0177: Draw manuell und höchstens im freien Rahmen; Kundeneingang-first-Tilgung; Actual/365, keine Tagesrundung, Monatszins einmalig auf Cent runden. D-0191: V4-Dispozins = wirksamer MRO + 5,50 Prozentpunkte. D-0192 definiert den synthetischen V4-MRO-Basispfad und Warm-start, wenn keine amtliche Rate vorliegt. Zinsbelastung erst bei belegtem ausgeführtem Abgang. | Principal, Tageszinssumme, Monatszins und Quartalslimit sind getrennte Kontrollen. Fehlt ein belegter oder ausdrücklich synthetischer MRO-Wert, SPI-Vorperiodenwert oder passender Warenkorb-/Snapshotstand, bleibt der betroffene Zinsbetrag `PENDING`. Das genehmigte V4-Basisprofil ist in D-0192 festgelegt, aber noch nicht in Runtime/Persistenz integriert. D-0190: bei Limitunterschreitung keine Zwangstilgung; weitere Ziehungen gesperrt. D-0193: signierter Monatsbetrag; positiv Aufwand/Belastung, negativ Ertrag/Gutschrift, null ohne Mutation; einmalig auf Cent (`half away from zero`). D-0194: Sensitivität getrennt von echtem Unsicherheitsband. T-0120 belegt nur statische Teilpfade; vollständiger Lauf und Verhaltenstest sind offen. |
| 9. Darlehensdienst | Vertragsfälligkeit und tatsächlicher Zahlungstag getrennt; Periode nach wirksamem Eventdatum | Abgeschlossener Darlehensvertrag, Zins-/Tilgungsplan, Restschuld, Fälligkeit, Zahlungsfreigabe und Beleg | V3-Start nach D-0180 enthält kein Darlehen. Kein Kapital- oder Zinsfluss ist für den Start zu erzeugen. Künftige Investitionsfinanzierung ist erst mit belegtem Vertrag modellierbar. | Bei fehlendem Darlehensvertrag und Tilgungsplan: kein Schuld-/Zinsbetrag erfinden; Darlehensdienst `N/A` für den belegten Start bzw. sonst `PENDING`. |
| 10. Materialwert, Verbrauch, WIP, Fertigware, COGS | Physische Mengenbewegungen nach Bewegungsdatum; Wert-/Ergebnisperiode erst gemäß belegter Bewertungs-/Kostenquelle | Belegter Eröffnungswert, Rechnungs-Nettobetrag, Steuerstatus, zurechenbare Nebenkosten, Mengenbewegung, Verbrauch, gegebenenfalls genehmigte BAB-/Kostenpoolquelle | E3 gleitender Durchschnitt für belegte Rohmaterialwerte; D-0170 FIFO für belegte Fertigwarenlose. D-0178 untersagt Ersatz-/Pauschalverteilung: ohne spätere BAB-/Kostenpoolbasis bleiben WIP, bewertete Fertigware und COGS `PENDING`. | Menge Anfang + Zugänge − Verbrauch = Ende. Wertabgleich nur für vollständig belegte E3-Layer. Eine physische Bewegung, Angebotskalkulation oder Planzeit allein ist kein COGS. Pflicht-PENDING blockiert vollständigen Herstellkosten-/Jahresreconciliation-PASS. |
| 11. Kostenstellen/BAB und Monatsabschluss | Kosten entstehen am belegten Vorgangsdatum; Kostenstellen-/Abschlussperiode gemäß später freigegebenem V4-Kostenvertrag | Ursprungsbeleg, Kostenpool, Kostenart/-stelle/-träger, Verteilungstreiber, zugelassene Zuordnungsregel | V4-M6/M7 verlangen Rückführbarkeit auf Ursprungsbelege sowie nachvollziehbare dynamische Umlage. Dieser Vertrag definiert keine neuen Schlüssel, Konten oder Rundungsregel über bestehende Bestätigung hinaus. | Umlagen schließen je Pool centgenau; Journal Soll = Haben; Bank Opening + Eingänge − Ausgänge = Closing; AR/AP/Payroll/Steuer/Dispo stimmt je Nebenbuch; Bilanz/Ergebnis/Cash stammen aus derselben Periode. Nicht belegte Flüsse bleiben sichtbar `PENDING` und verhindern den vollständigen M8-PASS. |
| 12. Save, Restore, Replay und Korrektur | Originalperiode bleibt unverändert; Korrektur erhält eigenes Wirksamkeitsdatum und Referenz auf Ursprung | Run-ID, Source-ID, Payload-Fingerprint, Rule-/Parameterstand, gespeicherte Journal-/Nebenbuchsalden, Restore-/Replay-Nachweis | T-0123: Opening-Integrityguard ist statisch reviewed; der Tamper-/Replay-/Restore-Verhaltenstest fehlt. D-0179 sieht Journalspiegel vor, autorisiert jedoch kein Schema oder Runtime/API. | Identische Eingaben reproduzieren dieselben Salden/Hashes ohne Doppelbuchung. Manipulierte oder fehlende Quellen fail-closed. Test/Beleg fehlt aktuell; kein Verhalten-PASS behaupten. |

## Rechtliche Vorgaben und Spielkonventionen getrennt

| Thema | Rechtlich belegbare Leitplanke (amtliche Quelle) | Bestehende Spiel-/Szenarioentscheidung | Grenze dieses Vertrags |
|---|---|---|---|
| Aufzeichnungen/Abschluss | HGB §§ 238, 242 regeln für die jeweils erfassten Kaufleute Buchführung und Jahresabschluss. | D-0180 modelliert eine ausdrücklich synthetische Eröffnung des Einzelunternehmens. | Rechtsform, Kaufmannseigenschaft, Schwellen, Ausnahmen und Anwendbarkeit sind vor Release je Profil zu prüfen. Kein allgemeiner Bilanz-Compliance-Claim. |
| Bewertungsbestandteile | HGB § 255 legt gesetzliche Maßstäbe für Anschaffungs-/Herstellungskosten fest. | E3-Gleitender Durchschnitt, D-0170-FIFO und D-0178-`PENDING` begrenzen die Spielverarbeitung. | Kein Ersatz für die Prüfung zulässiger Bewertungswahlrechte, konkreter Anschaffungskosten, Steuerbilanz oder vollständiger Herstellkosten. |
| Lohnsteuer / Sozialversicherung | EStG § 41a und SGB IV § 23 enthalten voneinander getrennte Anmeldungs-/Fälligkeitsregeln; letzterer knüpft unter anderem an Bankarbeitstage. | Monatliche Spielperioden und Vertragsdaten sind nur Perioden-/Szenarioangaben. | Keine einheitliche Monatsendfälligkeit für alle Abgaben unterstellen. A08 muss die aktuelle Rechtsfassung und konkrete Parameter vor Release prüfen. |
| Kredit / Dispo | BGB § 488 macht Darlehenspflichten vertragsabhängig; daraus ergibt sich kein allgemeiner Dispozins oder Zwangstilgungsautomatismus bei Limitänderung. | D-0177 setzt Limit, Ziehung, Rückführung und Zinszeitmethode; D-0190 regelt bestehende Limitüberschreitung; D-0191 legt für die betriebliche V4-Finanzierung ausdrücklich MRO + 5,50 Prozentpunkte als Szenariozins fest. D-0192 setzt den synthetischen, unkalibrierten SPI-Inflationspfad fest. | Synthetischer V4-Parameter für eine betriebliche Finanzierung im Spielprofil, kein persönliches Bankangebot. „Kleingewerbe“ allein legt den Status nach §§ 13/14 BGB nicht fest. A08 hat Quellenabgrenzung am 2026-11-14 PASS mit Releasehinweis geprüft; vor Release bleibt die Anwendbarkeit zu kontrollieren. Ein künftiges Verbraucherdarlehen braucht eigenes Gate (BGB § 504, EGBGB Art. 247 §§ 15–16). V1/V3 bleiben unberührt. |
| SimTAX | Keine Rechtsregel; es ist keine gesetzliche Steuerermittlung. | D-0165/66: 19 % je ausgewiesener Position, Rundung auf Cent je Position. | Von echter Umsatzsteuer, Vorsteuer und Steuerzahlung strikt trennen. |
| Lieferantenprofile / Zahlungsziel | Zahlungsziel ist hier keine allgemeine Branchen- oder gesetzliche Standardfrist, sondern Vertrags-/Szenariodetail. | D-0173: drei synthetische Profile; 14 Kalendertage ab Rechnungsdatum. | Profile sind keine aktuellen Marktangebote oder universelle Branchenpreise. |

## Entschiedene Nutzerfragen

- **Dispozins:** Am 2026-11-14 wurde mit D-0191 **MRO + 5,50 Prozentpunkte** für V4 bestätigt. Der jeweils amtlich wirksame MRO gilt ab seinem Wirksamkeitsdatum. D-0177 bestimmt tägliche Actual/365-Berechnung ohne Tagesrundung und monatliche Aggregation mit einmaliger Cent-Rundung. Ohne belegten oder ausdrücklich synthetischen MRO-Wert bleibt der Zeitraum `PENDING`.
- **Quartalslimit:** D-0190 bestätigt: Eine bereits gezogene Schuld bleibt trotz abgesenktem Limit bestehen; neue Ziehungen sind bis zu erneut verfügbarem Rahmen gesperrt. Keine automatische Zwangstilgung oder Sofortfälligkeit.

Keine weitere Nutzerentscheidung zur V4-Dispozinsformel oder zur Limitunterschreitung ist offen. D-0191 ändert D-0023 nur für den V4-Dispozins; V1/V3 bleiben historisch unverändert. D-0108/D-0109 FKQ-Zielzinskurve bleibt davon getrennt.

Payroll-Vertrag, tatsächliche Lohnzeit, gesetzliche Parameter, Lieferantensteuerstatus, Nebenkostenverteilung und Kosten-/BAB-Zuordnungen werden nicht als Nutzerentscheidungen gebündelt: zuerst müssen A02/A08/A03 konkrete vorhandene Quellen oder fallbezogene Optionen belegen. Ein fehlender Wert bleibt `PENDING`.
## Nächste Arbeit / Reviewrouting

- **Nächster Adressat: A04 – T-0140 V4-Persistenz/Replay.** Einen versionierten V4-Startzustand mit getrennt gebundener synthetischer Vorhistorie im vorhandenen Browser-Speicher-/Restorepfad konkretisieren und integrieren; bei unvermeidbarer Schema-/Architekturänderung das getrennte Gate vorbereiten. Danach A09 unabhängige Runtime-/Replayprüfung.
- **A08 Rechts-/Quellenreview: PASS mit Releasehinweis** vom 2026-11-14. Vor Release Rechtsstand erneut prüfen; bei Verbraucherdarlehensprofil BGB §504/EGBGB Art.247 §§15–16 anwenden.
- Dispoentscheidungen D-0190–D-0194 sind dokumentiert. T-0141 und T-0142 bestehen das Dokumentreview; T-0140, T-0139 und T-0136 bleiben wegen fehlender V4-Save/Restore/Replay- und Laufzeitnachweise NONPASS. Keine allgemeine Releasefreigabe.
- Nach Freigabe des Domainvertrags: A04 Restore-/Persistenzanforderungen fachlich abgleichen; A03 aktualisiert nur seine vertragliche Spezifikation. Runtime, Schema und Architektur benötigen jeweils separate Freigabe.

## Agentenreviews T-0139 / D-0192 (2026-11-14)

- **A03 – Finance: PASS mit offenen Integrationsgates.** Formel, Prozent-/Prozentpunkteinheiten, D-0177-Tages-/Monatsmechanik und Buchungsgrenze sind auf Vertragsebene stimmig. Vor Finanzbuchungen bleiben negative Zinsfälle durch D-0193 auf Vertragsebene geregelt; bei SPI-y/y unter −3,3 % wird MRO negativ, unter −14,3 % auch der Dispozins. Finanzruntime-/Buchungstest steht aus. Das V3-Profil verlangt `uncertaintyBand`; D-0194 definiert für V4 ein getrenntes logisches Profil, in dem D-0192-Sensitivitäten ausdrücklich kein Unsicherheitsband sind. Profilimplementierung und unabhängiges Review stehen aus.
- **A04 – Persistenz/Replay: NONPASS.** Belegt ist nur V3-RUN-SAVE-2, kein V4-Format. V3-Replay verlangt Makroereignisse/Fingerprints und lehnt willkürliche Vorstart-Snapshot-IDs ab. V4-SPI-/Makro-Warm-start muss erst versioniert, gespeichert und replaybar gemacht werden.
- **A08 – Rechts-/Quellenreview: PASS mit Releasehinweis.** BGB §488 bestimmt keinen universellen MRO-Aufschlag; ECB-MRO und 2%-Ziel sind korrekt abgegrenzt. V4-Profil benennt betriebliche Finanzierung. „Kleingewerbe“ ist allein kein Statuskriterium; bei künftigem Verbraucherdarlehen BGB §504 und EGBGB Art.247 §§15–16 erneut prüfen.
- **A09 – unabhängige QA: NONPASS für T-0139-Abschluss.** Formel, Einheiten, 2027-Jahresvergleiche, Provenienz und `PENDING` sind dokumentarisch PASS. Save/Restore/Replay und Profilkompatibilität sind NONPASS; negative Grenzfälle bleiben offen. A09 weist außerdem auf den historischen „A01 entscheidet“-Status im A02-Vorschlag hin, den CP-0610/D-0192 inzwischen überholt.
## Historischer A01-Koordinierungsstand – CP-0606 (vor D-0192)

Der folgende damalige offene Stand wurde durch D-0192 und CP-0610/CP-0611/CP-0615 überholt. Die genaue MRO-Formel und die V4-Szenarioparameter sind inzwischen dokumentiert; A08 hat die Rechts-/Quellenabgrenzung PASS mit Releasehinweis bewertet, A09 hat T-0139 nachrevidiert und bestätigt die Dokumentationsgates. Dieser Absatz bleibt ausschließlich als Herkunftshinweis erhalten; aktuelle Gate- und Reviewstatus stehen im Agentenreviewabschnitt und Ticketboard.
## Autorisierung und Prüfnachweis

- Autor/Ausführung: A03 – ACCOUNTING_FINANCE.
- Mitwirkende: A02 T-0118 – Quellen-/Periodenmapping, A03 vorhandener T-0116-Vertrag.
- A03-Finanzreview am 2026-11-14: PASS für Formel, D-0177-Mechanik und Buchungsgrenze; Negativzins-Domainvertrag D-0193 anschließend angenommen. A04-Persistenzreview: NONPASS; V4-Persistenz/Replay nicht belegt.
- A09 unabhängiges Dokumentreview (Re-Review 2026-11-14): T-0141/T-0142 PASS im Dokumentationsumfang; T-0139/T-0140/T-0136 NONPASS wegen fehlender V4-Persistenz/Replay und Runtimeintegration.
- Softwaretests/Browser-/Gerätetest: nicht ausgeführt; Dokumentationsauftrag.
- Domain-/Eventvertrag: Vorschlag zur Review, keine neue Nutzerentscheidung.
- Runtime/API: NEIN. Schema/Persistenz: NEIN. Produktive Finanzmutation: NEIN. Architekturfreigabe: NEIN. Release: NEIN.
- `PENDING`-Status ist kein Nullbetrag, keine Buchungsfreigabe und kein Gate-PASS.

## Amtliche Rechtsquellen

Amtliche Quellen durch A01 am 2026-11-14 gezielt nachgeprüft; A08 muss vor V4-Release Rechtsstand und Anwendbarkeit unabhängig bestätigen.

- [HGB § 238 – Buchführungspflicht](https://www.gesetze-im-internet.de/hgb/__238.html)
- [HGB § 242 – Pflicht zur Aufstellung](https://www.gesetze-im-internet.de/hgb/__242.html)
- [HGB § 255 – Bewertungsmaßstäbe](https://www.gesetze-im-internet.de/hgb/__255.html)
- [EStG § 41a – Anmeldung und Abführung der Lohnsteuer](https://www.gesetze-im-internet.de/estg/__41a.html)
- [SGB IV § 23 – Fälligkeit](https://www.gesetze-im-internet.de/sgb_4/__23.html)
- [BGB § 488 – Vertragstypische Pflichten beim Darlehensvertrag](https://www.gesetze-im-internet.de/bgb/__488.html)
- [BGB § 504 – eingeräumte Überziehungsmöglichkeit](https://www.gesetze-im-internet.de/bgb/__504.html)
- [EGBGB Art. 247 § 15 – Unterrichtungen bei Zinsanpassungen](https://www.gesetze-im-internet.de/bgbeg/art_247__15.html)
- [EGBGB Art. 247 § 16 – Überziehungsmöglichkeiten](https://www.gesetze-im-internet.de/bgbeg/art_247__16.html)
- [EZB – Offizielle Leitzinsen (MRO-Wirksamkeitsdaten)](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html)

Keine individuelle Rechts-/Steuerberatung oder allgemeine Rechtskonformitätsfreigabe.

## A03-Nachtrag – Januar-2027-Makroereignis ohne Finanzbuchung

**Stand:** 2026-11-16; Read-only-Abgleich der A02-Übergabe an A03, T-0136.

Das Januar-2027-Makroereignis erzeugt eine an Run und Periode gebundene Dispozinsreferenz. Es ist selbst **kein Finanzereignis**. Für diesen Fall erwartet A03 daher keinen Finanzbeleg und keine Finanzmutation. Die erwartete Wirkung auf Bankbestand, Dispo-Principal, Forderungen und Verbindlichkeiten ist jeweils **0**; die Makro-/Rate-Referenz allein verändert auch nicht das Ergebnis. Das ist ein belegter Nichtbuchungsfall und kein Nachweis einer V4-Finanzintegration oder eines T-0136-Monatsabschlusses.

Die V4-RateRef aus D-0191/D-0192 ist von einer späteren Zinsberechnung und -buchung getrennt. Für eine solche spätere Buchung fehlen laut Übergabe mindestens aktive Dispovertrags-ID, gezogener Tagesanfangsbestand, autorisiertes Zinsereignis sowie der von A03 bestimmte Betrag und das Belegdatum. Diese Voraussetzungen bleiben `PENDING`; aus einer RateRef allein werden weder Principal noch Zinsbetrag, Buchungsdatum oder Cashwirkung abgeleitet.

| Gate für diesen Fall | Ergebnis | Beleg/Grenze |
|---|---|---|
| Run-/Periodenbindung der RateRef | PASS, nur als Makro-/Rate-Referenz | A02 T-0139/T-0143-Übergabe; keine Finanzbuchung |
| Finanzbeleg und Saldenänderung | PASS als erwartete Nullwirkung dieses Nichtbuchungsfalls | Bank, Principal, AR und AP unverändert; kein Finanzbetrag zu erwarten |
| Zinsbuchung / Ergebnis- und Cashwirkung | PENDING | Vertrags-ID, gezogener Tagesanfangsbestand, autorisiertes Zinsereignis, A03-Betrag und Belegdatum fehlen |
| V4-Finanzintegration / T-0136-Monatsabschluss | PENDING | Dieser Makrofall enthält kein Finanzquellereignis und ersetzt keinen Finanz-Roll-forward |

Für einen späteren Integrationsnachweis müssen A02 und A03 einen tatsächlich vorgesehenen Finanzquellvorgang mit Ereignis-ID, Wirksamkeitsdatum und Periode konkret belegen. Bis dahin werden keine fehlenden Buchungsparameter angenommen. A02 konnte seinen Git-Status nicht verifizieren; der lokale Git-Status wurde separat von A03 geprüft und ist kein A02-Ausführungsnachweis.

## A01-Nachtrag – D-0224-Fach- und Rechtsreview zum Forderungsausfall

**Stand:** 2026-11-16; A03-Finanzreview und A08-Rechtsquellenreview, read-only. Dies ist ein Reviewnachtrag, keine Buchungs-, Steuer-, Runtime- oder Implementierungsfreigabe.

### Getrennte V4-Szenario- und Rechtsbefunde

- **V4-Szenariovertrag:** D-0220–D-0223 legen den endgültigen Zahlungsausfall auf den bei Rechnungserstellung bestimmten Zahlungstag, schließen eine spätere Zahlung für die Rechnung aus und verlangen die Ausbuchung der offenen Forderung als Forderungsverlust. D-0224 verlangt zusätzlich eine SimTAX-Korrektur der auf der Rechnung ausgewiesenen SimTAX. Der simulierte Ausfall ist nicht automatisch eine gesetzliche Feststellung der Uneinbringlichkeit.
- **Gesetzliche Umsatzsteuer:** § 17 Abs. 1 und Abs. 2 Nr. 1 UStG knüpft die Berichtigung an eine Änderung der Bemessungsgrundlage, insbesondere an die Uneinbringlichkeit des vereinbarten Entgelts. Der UStAE, Abschnitt 17.1, konkretisiert dies anhand der objektiven Durchsetzbarkeit und tatsächlichen Umstände. Eine bloße Spielmarkierung „endgültiger Zahlungsausfall“ genügt nicht als Nachweis des gesetzlichen Tatbestands.
- **Rechtlicher Zeitpunkt/Periode:** Die gesetzliche Berichtigung gehört grundsätzlich in den Besteuerungszeitraum, in dem die Änderung/Uneinbringlichkeit eintritt; eine spätere Vereinnahmung wird im Zeitraum ihres tatsächlichen Eingangs erneut berücksichtigt. Der konkrete Eintritt hängt vom Einzelfall ab. Das bestimmt nicht automatisch die Periodenregel der separaten SimTAX-Spielgröße.
- **Rechtlicher Betrag:** Bei vollständiger Uneinbringlichkeit wird die auf die Änderung entfallende Steuer berichtigt; bei teilweiser Uneinbringlichkeit anteilig. Eine spätere vollständige oder teilweise Zahlung führt nach § 17 Abs. 2 Nr. 1 Satz 2 UStG zu einer erneuten Berichtigung für den vereinnahmten Betrag. Das ist eine Aussage zur gesetzlichen Umsatzsteuer, keine SimTAX-Berechnungsregel.

### Historischer Finanzreviewstand CP-0686 – durch D-0225 überholt

Im Reviewstand CP-0686 hielt A03 die vollständige negative Korrektur des ursprünglichen gerundeten Rechnungs-SimTAX-Betrags als Arbeitshypothese fest. Die damalige Aussage, Höhe und Ereignisperiode seien noch zu bestätigen, wurde anschließend durch die ausdrückliche Nutzerentscheidung D-0225 festgelegt. Aktuell gilt ausschließlich die nachfolgende D-0225-Regel. Die historische Hypothese wird nicht als eigenständige oder zusätzliche Regel verwendet.

### Ereignis- und Belegevidenz für eine spätere Integration

Als fachliche Evidenzkette, nicht als Schemafestlegung, sind zu binden: unveränderlicher Rechnungs-/Auftragssnapshot und Rechnungsreferenz; Rechnungsdatum/-periode, Netto, ursprüngliche gerundete SimTAX und Brutto; gespeicherter Zahlungstag und rungebundene Ausfallereignis-ID mit Wirksamkeitsdatum/-periode; Nachweis des offenen Forderungssaldos; referenzierte Ausbuchung und Verlust; separat referenzierte SimTAX-Korrektur mit Betrag, Datum, Periode und Regelversion. Für reale gesetzliche USt wären zusätzlich die objektiven Tatsachen zur (Teil-)Uneinbringlichkeit und etwaige spätere Verwertung/Zahlung zu belegen. Der V4-Szenariopfad behauptet diese reale Rechtsdokumentation nicht.

### Quellen und Grenzen

- [UStG § 17 – Änderung der Bemessungsgrundlage](https://www.gesetze-im-internet.de/ustg_1980/__17.html)
- [BMF Umsatzsteuer-Anwendungserlass, Stand 31.12.2025, Abschnitt 17.1](https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Umsatzsteuer/Umsatzsteuer-Anwendungserlass/Umsatzsteuer-Anwendungserlass-31-12-2025.pdf?__blob=publicationFile&v=3)

**Status zum damaligen CP-0686-Stand:** D-0224 war bestätigt; genaue SimTAX-Berechnung und -Periodenzuordnung waren zu diesem Zeitpunkt offen. Diese Zwischenstandsaussage ist durch die spätere Nutzerentscheidung D-0225 unten überholt. Keine Forderungs- oder Steuerbuchung wurde vorgenommen. T-0136 bleibt IN_PROGRESS; T-0150s Käuferentscheidungs-/Browsergates sind unabhängig.

**Prüfrollen:** Autor/Integration: A01. Mitwirkende und Finanzreview: A03 (read-only). Rechtsquellenreview: A08 (read-only, amtliche Quellen). Unabhängige QA, Implementierung, Tests und Browser-/Gerätetest: nicht ausgeführt.

**Autorisierung zum damaligen CP-0686-Stand:** Domain-/Eventvertrag: D-0220–D-0224; exakte SimTAX-Betrags-/Periodenregel war damals offen. Diese Zwischenstandsaussage ist durch D-0225 unten überholt. Runtime/API: NEIN. Persistenz/Schema: NEIN. Produktive Finanzmutation: NEIN. Architektur: NEIN/PROPOSED. Release: NEIN.

## A01-Nachtrag – Nutzerentscheidung D-0225 zur SimTAX-Ausfallkorrektur

**Stand:** 2026-11-16; Nutzerbestätigung nach A03-Finanzreview und A08-Rechtsquellenreview.

Bei dem in V4 als endgültig modellierten vollständigen Forderungsausfall wird gemäß D-0225 der gesamte ursprünglich gerundete SimTAX-Betrag der Rechnung negativ korrigiert. Wirksamkeitstag ist der bei Rechnungserstellung bestimmte Ausfalltag; die SimTAX-Korrektur wird der Periode dieses Ereignistags zugeordnet. Der Ausfall und die Korrektur müssen die ursprüngliche Rechnung, deren Run-/Source-Referenz, den gespeicherten Zahlungstag und die ursprüngliche SimTAX-Berechnung referenzieren. Dies ergänzt die Evidenzliste oben; es ist keine Schemafestlegung.

Die Regel ist ausschließlich eine V4-Simulationsregel. Sie überträgt nicht den gesetzlichen USt-Berichtigungszeitpunkt auf SimTAX und behauptet nicht, dass ein simulierter Ausfall den Rechtsbegriff der Uneinbringlichkeit erfüllt. § 17 UStG und UStAE 17.1 bleiben davon getrennte Rechtsquellen. Keine Buchung oder Implementierung wird dadurch freigegeben.

**Autorisierung:** Domain-/Eventvertrag: D-0220–D-0225; die SimTAX-Höhe und -Periode sind nun bestätigt. Runtime/API: NEIN. Persistenz/Schema: NEIN. Produktive Finanzmutation: NEIN. Architektur: NEIN/PROPOSED. Release: NEIN.






