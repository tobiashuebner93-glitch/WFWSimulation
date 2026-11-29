# A01 – T-0069 synthetische Finanzannahmen V1 (Entscheidungsvorlage)

**Status:** BESTÄTIGT FÜR T-0069-TESTS gemäß D-0197; kein Rechts-/Release-PASS  
**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Goal/Tickets:** MG-002 / SLG-002.2 / V4-Übergabe T-0069, T-0116, T-0119, T-0077  
**Stand:** 2026-11-15  
**Vorgänger:** CP-0641; Finanz-Gap-Refresh A03  
**Scope:** ausschließlich versionierter synthetischer Jahres-Smoke-Fixture; keine Aussage über tatsächliche Rechtskonformität, Marktpreise oder die Wirtschaft eines realen Betriebs.

## Ausgangspunkt

Der Nutzer hat der Verwendung versionierter synthetischer Payroll-Werte für den Jahres-Smoke und am 2026-11-15 auch die konkreten Werte dieses Profils bestätigt. D-0197 begrenzt deren Reichweite. D-0178/D-0182 bleiben für die operative V3-Produkt-/FinanceRuntime maßgeblich. Dieses Profil darf nur in einem ausdrücklich markierten, isolierten T-0069-Testadapter verwendet werden und deutet historische V3-Entscheidungen oder reale Finanzdaten nicht rückwirkend um.

## Vorgeschlagene Annahmen `T0069-FINANCE-SYN-2027-V1`

### Payroll

- Ein synthetischer Produktionsmitarbeiter mit einem befristeten Testvertrag; die tatsächlich abgeschlossenen, quellengebundenen Arbeitsstunden stammen aus dem Jahres-Run.
- Bruttolohn: **20,00 €/Stunde**.
- Synthetischer Arbeitnehmerabzug: **12 %** des Bruttos; synthetischer Arbeitnehmer-Sozialbeitrag: **20 %**.
- Synthetischer Arbeitgeberbeitrag: **20 %** zusätzlich zum Brutto.
- Die Abzüge sind ausdrücklich `scenario_withholding`/`scenario_social_contribution`, keine gesetzliche Lohnsteuer- oder Sozialversicherungsberechnung. Es werden keine Lohnsteuerklasse, Kirchensteuer, Kindermerkmale, Beitragsbemessungsgrenzen oder echten 2027-Sätze behauptet.
- Lohnaufwand wird monatsweise aus abgeschlossener Istzeit abgegrenzt; Netto und die synthetischen Verbindlichkeiten werden getrennt geführt. Ein genauer Zahlungs-/Abführungstermin ist nicht festgelegt. Der T-0069-Testadapter erzeugt daher keine Payroll-Cash-/Abführungsevents; die Verbindlichkeiten bleiben im Testjournal offen und stimmen mit dem aufgelaufenen Aufwand überein.

### Vorräte, BAB und COGS

- Eröffnungsbestand bleibt gemäß D-0180 **0 €**. Jede Testmenge wird erst durch eine separate synthetische Lieferantenrechnungs-/Wareneingangsquelle angelegt.
- Rohmaterial: gleitender Durchschnitt (E3); Materialausgabe an WIP verwendet den am Belegdatum geltenden Durchschnitt. Fertigwarenlose werden nach D-0170 FIFO geführt.
- Direkte Arbeitskosten folgen aus abgeschlossener Istzeit × 20,00 €/h plus 20 % synthetischem Arbeitgeberanteil. Planzeit und Angebotskosten sind ausgeschlossen.
- Maschinen-/Energiekosten: **3,00 €/produktiver Maschinenstunde** als synthetischer Kostensatz.
- **Messgrenze des T-0069-Fixtures:** Das Runmodell liefert keine eigenständige Maschinenlaufzeit-Evidence. Der Adapter verwendet deshalb die abgeschlossene Operationsdauer als synthetischen Maschinenzeit-Proxy, nur für den begrenzten Smoke. Das ist kein Nachweis realer oder separat erfasster Maschinenstunden.
- Monatlicher Produktionsgemeinkostenpool: **850,00 €** (600,00 € Raumkosten, 150,00 € Energie-Grundlast, 100,00 € Wartung/Verschleiß). Es wird nach belegten produktiven Maschinenstunden auf produzierende Kostenträger verteilt; ungenutzter Pool verbleibt als Periodenaufwand. Umlage und Rundungsrest werden centgenau nachvollziehbar gespeichert.
- WIP entsteht nur aus belegten Material-, Istlohn- und zuordenbaren Maschinen-/Gemeinkosten. Fertigstellung überführt WIP in Fertigwaren; Versand entnimmt FIFO-Kosten als COGS. Keine Kostenquelle darf doppelt als Periodenaufwand und Bestand/COGS erscheinen.

### Hauptbuch und Abschluss

- Logische Konten statt Kontonummern: Bank, Eigenkapital, Kundenforderungen, Erlös, SimTAX-Verbindlichkeit, Lieferantenverbindlichkeiten, Rohmaterialbestand, WIP, Fertigwaren, Personalaufwand/Abgrenzung, synthetische Payroll-Abzüge, Produktionsgemeinkosten, COGS und Privatentnahme.
- Jedes Journalpaar bindet Run, Source-Event-ID, Datum, Periode, Szenario-/Regelversion, Gegenkonto und Idempotenzschlüssel. Wiederholung derselben Quelle ist No-op; abweichender Payload mit gleicher ID wird fail-closed abgewiesen.
- Eröffnung: Bank 10.000,00 € an Eigenkapital 10.000,00 € gemäß D-0180. Privatentnahme bleibt Eigenkapitalbewegung, nicht Aufwand.
- Payroll, Beschaffung, Produktionsausgabe, WIP-/Fertigwarenüberführung, Kundenrechnung/Zahlung, COGS und Zahlungsabführung erhalten getrennte, ausgeglichene Journale. Die Journalprojektion darf kein operatives Cash- oder Subledgerereignis ein zweites Mal ausführen.
- Monats- und Jahreskontrollen: Soll=Haben, Bankrollforward gegen das operative Bank-Subledger, Lohn-/AP-/AR-Kontrollkonten gegen Nebenbücher, Mengen- und Wertrollforward für Material/WIP/Fertigwaren, COGS gegen ausgelieferte FIFO-Lose, Opening=Vorjahresclosing sowie identische Replay-/Restore-Hashes.

## Grenzen

Die Werte sind Testannahmen, keine rechtsverbindliche Lohnabrechnung, kein amtlicher 2027-Rechtsstand und keine Marktpreisbeobachtung. Ein erfolgreicher Jahres-Smoke belegt die modellierte Testpipeline und ihre Abstimmung, nicht Rechtskonformität, echte Solvenz oder reale Kosten. Das 2027er Rechts-/Payrollprofil muss vor einem Produktrelease separat nach D-0161 aktualisiert werden.

**Bestätigte Nutzung:** Diese feste Version ist als synthetische, nichtrechtliche T-0069-Fixture freigegeben. Die Parameter dürfen ausschließlich im isolierten Testadapter genutzt werden; gesetzliche Payrollfelder bleiben getrennt und außerhalb dieses Testclaims. Die operative V3-FinanceRuntime erhält dadurch keinen COGS-/BAB-PASS.
