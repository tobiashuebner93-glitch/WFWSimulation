# A12 – Unabhängiger V5-M2-Browserreview – PASS (2026-11-30)

**STATUS:** PASS – unabhängiger Browser-Retest nach Korrektur; alle geforderten V5-M2-Pfade PASS
**ADRESSAT:** A01 – MASTER_ORCHESTRATOR
**AGENT:** A12 – BROWSER_PLAYTEST
**MASTER GOAL:** MG-002
**SECOND-LEVEL GOAL:** V5 / Recht und Steuern
**RELEVANTE TICKETS:** T-0154; V5-M2; Beitrag zu M8/T-0155 nur soweit die Vertragsroute betroffen ist
**AUFGABE:** Kauf- und Werkpfad bis Rechnung, Gegenangebot, Fristablauf und Bestellerabnahme unabhängig im Browser prüfen

## Preflight-Digest

- **Mindestfortschritt:** Nutzer bestätigte „Vorgeschlagene Schwelle übernehmen“. Messschwelle: Kauf bis Rechnung, Werk bis Rechnung, Gegenangebot und Fristablauf jeweils mit Belegstatus; Bestellerabnahme separat ausgewiesen. Jeder Punkt erhält PASS oder NONPASS mit Grund. Schwelle erreicht.
- **Datum / Start-/Zielprofil:** 2026-11-30; feste Szenarien R01-01 (Katalogkauf) und R02-01 (Werkreparatur), vollständige Browserläufe bis Rechnungsbeleg.
- **Vorgänger:** CP-0801 (ENTWURF), auf CP-0800 aufbauend. CP-0801 vermerkt, dass die unabhängige Browserabnahme von M2 weiterhin offen ist.
- **Entscheidungen / Abhängigkeiten:** D-0246 lokaler V5-Fallspielstand; D-0247 separater Steuerpfad; D-0161 Rechtsaktualitäts-/Registerprüfung offen. T-0154 IN_PROGRESS. CP-0800 ist A01s eigener Desktopnachweis und ersetzt diesen unabhängigen A12-Lauf nicht.
- **Branch/HEAD:** `main` / `65e4fd1516d27075569b11ea310dcd99154b9321`.
- **Repositorystatus:** 84 Status-Einträge; umfangreiche vorhandene Control-Plane-, V4- und untracked V5-Arbeiten. Nichts davon wurde verworfen oder geändert.
- **Betroffene Pfade:** nur dieser A12-Bericht neu; geprüfte lokale Assets unter `prototype/v5/` und gemeinsam genutztes CSS `prototype/v4/run.css`.
- **Control-Plane-SHA-256 (verifizierter aktueller Stand):**

| Datei | SHA-256 |
|---|---|
| `AGENTS.md` | `AB7B6C0A0327DD08C9CE97BC9697FC7AB5202118C5D58F0D3ABEE03F0E2FE0EB` |
| `docs/agent-system/agent-structure.md` | `DAED6A2EABB6A71DB996E2F74C86B324F8F16EC84B0A13181187FA1318237B1B` |
| `docs/agent-system/agent-rights-matrix.md` | `D308D3D22F4F698FF50E57725B40D7C4AE51EA819DAA6D7E0901CF7B5311C784` |
| `docs/agent-system/goals.md` | `586A98849E93B19FB1482821982CF12C87D401154FA9F9FC2C6C39224FE9ED20` |
| `docs/agent-system/ticket-board.md` | `983DD0CC0CC3C61BA0DBE0414182E533C32902DB6111E6D8A0AE11C86253CC4E` |
| `docs/agent-system/collaboration-state.md` | `13A0C7B1236CB4DE222BA267509C87D303DB88EB3373290DB89BADFECBBE7E07` |
| `docs/agent-system/decision-log.md` | `B34226B766DCB8E734297C2507FEB9B1464160578D98AB0EF93366ECF91A1F01` |

## Route- und Buildidentität

- **Vorgesehene Datei:** `prototype/v5/contract-case.html`.
- **IAB-Bindung / tatsächlich getestete Route:** ChatGPT In-App-Browser, `http://127.0.0.1:57385/prototype/v5/contract-case.html`, Seitentitel `V5 · Kauf- und Werkverträge`. Seite und dynamische Aktionsoberfläche wurden geladen.
- **Vorherige Routenversuche:** `http://127.0.0.1:8765/prototype/v5/contract-case.html` und `http://localhost:8765/prototype/v5/contract-case.html` liefen in Timeouts. Die direkte `file://`-Route wurde zuvor durch Browserrichtlinie gesperrt; nach Bereitstellung der Nutzer-HTTP-Route waren keine Umgehungsversuche nötig.
- **Getesteter Quellstand:** Branch/HEAD `main` / `65e4fd1516d27075569b11ea310dcd99154b9321`; die lokalen SHA-256 unten stimmen mit CP-0800s Assetmanifest überein. Die tatsächlich ausgelieferten HTTP-Antwortbytes wurden nicht separat heruntergeladen oder gehasht; daher wird kein separater Paket-/Deployhash behauptet.

| Lokale Datei (nicht als ausgeliefert bestätigt) | SHA-256 |
|---|---|
| `prototype/v5/contract-case.html` | `906904D121AD67CFC2FCBA1115FB07C190B4810B848453A0742122775FF64055` |
| `prototype/v5/contract-case-ui.mjs` – Stand vor A05-Korrektur | `D6796B093E9A1D436BE4EAD069FC142A39A7EB251EC1631FED3C4EF397A77055` |
| `prototype/v5/contract-case-ui.mjs` – Retest-Stand nach A05-Korrektur | `529161A174EF9569BAA34BF652245B7E4026DF32D81DCD3219299E01A533B17F` |
| `prototype/v5/contract-case.mjs` | `85BB4AE827BFF4A978BD27934A3434C783523FCEB52278F2234F0913EDC29DA4` |
| `prototype/v4/run.css` | `A5DAB2F6DDAFE0C031467019DCABF069319BC58FD94460625D8722F98FBFF580` |

## Erstlauf vor der A05-Korrektur

|---|---|---|
| Prüfkriterium | Ergebnis | Beobachtung |
|---|---|---|
| R01-01 Kauf: Angebot bis Lieferschein/Rechnungsbeleg | **PASS** | Angebot A-001 unverändert angenommen; UI zeigte `contract:A-001`, `order:A-001`, danach `LS-R01-01`, schließlich `AR-R01-01`. Endstatus „Rechnungsevidenz erstellt“, 10 vorhandene Winkel, 120,00 € netto. |
| R02-01 Werk: Angebot bis Abnahme/Rechnungsbeleg | **PASS** | A-002 angenommen; `contract:A-002`, `order:A-002`; Funktionstest `FT-R02-01`; Bestellerbeleg `AB-R02-01`; Rechnungsbeleg `AR-R02-01`, 300,00 € netto. Endstatus „Rechnungsevidenz erstellt“. |
| R01-N01 geänderte Menge / Gegenangebot | **PASS** | „Acht Stück als Gegenangebot vorschlagen“ führte zu „Gegenangebot benötigt vollständige Konditionen“ ohne Vertrag/Auftrag. Leeres Preisfeld blieb durch native Pflichtfeldvalidierung gesperrt. Mit ausdrücklich synthetischem UI-Testpreis 100,00 € netto entstand ein offenes Gegenangebot; Verkäuferannahme band 8 Stück/100,00 € an `contract:A-001-G`/`order:A-001-G`. Der Preis ist nur ein temporärer Testeingabewert, keine Produktannahme. |
| R01-N02 verspätete Annahme nach Fristablauf | **NONPASS** | Klick „Am 21. Januar annehmen“ zeigte: „Das Angebot ist abgelaufen. Die verspätete Annahme gilt als neuer Antrag. Es ist noch kein Vertrag geschlossen.“ Danach blieb der sichtbare Status jedoch „Offenes Angebot“ und dieselben Aktionen waren erneut vorhanden. Spezifikation R01-N02 erwartet `EXPIRED`; sichtbarer terminaler Ablaufzustand fehlt. Kein Vertrag/Auftrag wurde erzeugt. |
| R02-N01 Auftragnehmer versucht eigene Abnahme | **PASS** | UI wies ab: „Nur der Besteller darf die Werkleistung abnehmen.“ Status blieb „Werk zur Abnahme vorgelegt“, kein Abnahmebeleg erschien. |
| R02-P2 Bestellerabnahme des belegten Tests | **PASS** | „Abnahme durch Besteller erfassen“ führte zu „Durch den Besteller abgenommen“ und `AB-R02-01`, referenziert `FT-R02-01`; erst danach wurde Rechnungsbeleg angeboten. |

Visuell geprüft: Einstiegsseite und Werkpfad-Endzustand per Browser-Screenshot; die Seite zeigte Karten, Auswahl und Belegliste. Es wurde kein Screenshot als Repositorydatei gespeichert. Beim Retest waren Browserlogs abrufbar; während der geprüften Sitzung wurden **keine Warnungen oder Fehler** ausgegeben. Keine explizite Responsive-Viewportmessung, kein Save/Restore und kein physisches Gerät geprüft.

### Finding F1 – abgelaufenes Angebot bleibt im offenen UI-Zustand

- **Schweregrad:** mittel; blockiert M2-N5 für den Fristablauf, erzeugt im geprüften Pfad aber keinen Vertrag/Auftrag.
- **Reproduktion:** R01 neu starten → „Angebot erfassen“ → „Am 21. Januar annehmen“.
- **Erwartet:** R01-N02 dokumentiert `Abgewiesen/EXPIRED`; kein Vertrag/Auftrag aus A-001.
- **Beobachtet:** Fehlermeldung erklärt den Fristablauf und verhindert Vertrag/Auftrag. UI bleibt „Offenes Angebot“ und zeigt dieselben Aktionen erneut.
- **Technische Ursache aus Quellpfad:** Modell kennt den Event `OfferExpired`, der `state.status`/`offer.status` auf `EXPIRED` setzt. Der UI-Schritt dispatcht nur `OfferAccepted` vom 21.01.; der Guard wirft. Der UI-Handler zeigt die Fehlermeldung, speichert keinen Ablauf-Event und rendert den Zustand daher weiterhin als `OFFERED`.
- **Vorgeschlagene Akzeptanz:** Der R01-N02-Szenarioschritt erfasst den bestehenden Szenariouhr-Event `OfferExpired` mit 21.01.; UI zeigt `EXPIRED`, entfernt die alten A-001-Aktionen und behält null Vertrag/Auftrag/Rechnung. Unveränderte Annahme und vollständiges Gegenangebot bleiben unverändert PASS.

## Unabhängiger A12-Retest nach A05-Korrektur

Am 2026-11-30 wurde dieselbe bereitgestellte Route erneut im ChatGPT In-App-Browser aufgerufen: `http://127.0.0.1:57385/prototype/v5/contract-case.html`, Titel `V5 · Kauf- und Werkverträge`. Browseransicht und dynamische Zustände wurden visuell per Screenshot und funktional über Browseraktionen/DOM geprüft. Lokaler Repository-HEAD blieb `65e4fd1516d27075569b11ea310dcd99154b9321` (`main`); die UI-Korrektur ist uncommitted. Der Hash der lokalen UI-Datei ist oben ausgewiesen. HTTP-Antwortbytes wurden nicht separat gehasht; deshalb wird kein separater Deployhash behauptet.

| Prüfkriterium | Retest | Beobachtung |
|---|---|---|
| R01-N02 verspätete Annahme nach Fristablauf | **PASS** | „Am 21. Januar annehmen“ führte zu Status „Angebot abgelaufen“ und zur verständlichen Meldung. Annahme-/Gegenangebotsaktionen waren entfernt; unter Belege blieb nur A-001 mit 10 Stück/120,00 € netto. Kein Vertrag, Auftrag oder Rechnungsbeleg sichtbar. |
| R01-01 Kauf bis Rechnungsbeleg | **PASS** | A-001 unverändert angenommen; `contract:A-001`, `order:A-001`, `LS-R01-01`, `AR-R01-01`; 10 Winkel, 120,00 € netto. |
| R01-N01 Gegenangebot | **PASS** | Gegenangebot mit 8 Stück und ausdrücklich synthetischem Testpreis 100,00 € netto blieb bis zur Verkäuferannahme ohne Vertrag; danach `contract:A-001-G` und `order:A-001-G` mit den geänderten Konditionen. |
| R02 Werk bis Rechnung und Bestellerabnahme | **PASS** | A-002 → `contract:A-002`/`order:A-002` → `FT-R02-01`. Auftragnehmer-Selbstabnahme wurde mit „Nur der Besteller darf die Werkleistung abnehmen.“ abgewiesen, ohne Abnahmebeleg. Anschließend Bestellerabnahme `AB-R02-01` und Rechnungsbeleg `AR-R02-01`, 300,00 € netto. |
| Browserkonsole | **PASS** | Abfrage der verfügbaren Browserlogs nach dem Retest ergab keine `error`- oder `warn`-Einträge. |

**Bewertung:** Der zuvor festgestellte Ablauf-UI-Befund ist im unabhängigen Browser-Retest behoben. A02 bestätigte die bestehende Eventsemantik read-only als Fachreview-PASS. A09-unabhängige QA wurde nicht ausgeführt. Keine Responsive-Viewportmessung, kein Save/Restore und kein physisches Gerät geprüft; damit ist nur der hier definierte V5-M2-Umfang abgenommen.

## Nächster Schritt an A01

**A01:** M2-Beleg und Korrektur als PASS in CP-0803/T-0154 dokumentieren. T-0154 bleibt wegen der übrigen Ticketarbeit IN_PROGRESS. Für diesen M2-Teil ist kein weiterer Browserlauf erforderlich.

## Nachweisrollen und Autorisierung

- **Autor/Ausführung:** A12 – Preflight, Kontrollhash-/Quellassetablesung und unabhängige Browserbedienung im bereitgestellten HTTP-Tab.
- **Mitwirkende:** keine.
- **Fachreview:** nicht ausgeführt.
- **Unabhängige QA:** nicht ausgeführt.
- **Browser-/Gerätetest:** unabhängiger In-App-Browser-Retest PASS für M2; Konsole ohne Warnungen/Fehler. Responsive-Viewport/physisches Gerät nicht geprüft.
- **Git-Verifikation:** `main`, HEAD und Arbeitsbaumstatus gelesen; keine Produktdateien, kein Commit/Push. Dieser Bericht wurde nach dem Browserlauf aktualisiert.
- **Domain-/Eventvertrag:** N/A für den Blockerbericht; keine Regel geändert.
- **Runtime/API:** N/A; keine Runtime geändert.
- **Persistenz/Schema:** N/A; nicht geprüft/geändert.
- **Produktive Finanzmutation:** NEIN.
- **Release:** NEIN.

**NÄCHSTER SCHRITT:** A01 übernimmt M2-PASS in CP-0803/T-0154; restliche T-0154-Arbeit fortsetzen.
