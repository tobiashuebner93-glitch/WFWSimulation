# Goals – WFWSimulation

## Abgeschlossene Master Goals

### MG-000 – Agenten-Governance und technische Grundlage etablieren

Status: COMPLETED

Eine belastbare und nachvollziehbare Control Plane für Agenten, Goals, Tickets, Arbeitsstände, Checkpoints und Architekturentscheidungen wurde etabliert. SLG-000.1, SLG-000.2 und SLG-000.3 sind anhand ihrer dokumentierten Ergebnisse abgeschlossen. Die Architekturprüfung gab weder Architektur V0.2 noch eine ADR frei. Nachweise: [CP-0188](checkpoints/MCP-2026103001.md#cp-0188).

### MG-001 – Browser-V1-Playtestfehler beheben

Status: COMPLETED (2026-10-27; CP-0199)

Die vom Nutzer beim manuellen Spieltest gemeldeten Bedienungs-, Kapazitäts-, Vertrags-, Personal- und Urlaubsfehler wurden behoben und eine erneut testbare Browser-Version gesichert. Die V1-Playtestkorrekturen waren keine Abnahme der weitergehenden Realismus- oder WBQ/HQ-Lernziele. T-0022 wurde nach Nutzerbestätigung der manuellen Prüfung abgeschlossen; T-0028 ist mit CP-0198 abgeschlossen. Nachweise: CP-0190 und CP-0199.

## Goal-Regeln

Vor dem ersten Umsetzungsticket einer neuen Version erhält jedes Mindest- und Optimalziel eine stabile ID, ein messbares Abnahmekriterium, einen erwarteten Nachweis und eine verantwortliche Rolle. A01 dokumentiert die Ausgangsbewertung. Nach jeder A09-Prüfung werden beide Zielgruppen in Prozent und die Veränderungen je Einzelziel in Prozentpunkten ausgewiesen. [Berichtsstandard und aktueller Prozentstand](version-goal-progress.md)

Nur Tickets des aktuellen Master Goals und Second-Level Goals gehören zum aktiven Arbeitskontext. Abgeschlossene Ziele und Tickets bleiben historisch erhalten. Ein Goal darf erst als COMPLETED markiert werden, wenn seine Ergebnisse dauerhaft dokumentiert und geprüft wurden.

---

# V2–V12-Qualitätsziele (MG-002)

Status: IN_PROGRESS
Master Goal: MG-002
Agentenreviews: A01–A12, 2026-10-29
Autoritativer Zielplan: [V2–V12 Zielkarte](v2-v12-goal-map.md)

## Neu gefasstes Gesamtziel

Ein mobil nutzbares, browserbasiertes Wirtschaftsspiel entwickeln, in dem Lernende ein Unternehmen nachvollziehbar führen und Wirtschaftsfachwirt-Kompetenzen auf WBQ-/HQ-Niveau an realen Spielentscheidungen anwenden. Jedes Fach wird als vollständige spielbare Handlungskette in die Unternehmenssimulation integriert; Lernkarten, Tooltips, Übungsfälle und Prüfungsformate vertiefen dieselben Kompetenzen und verweisen wechselseitig auf konkrete Spielkontexte. Regeln, Ereignisse, Kennzahlen und Wirkungen sind nachvollziehbar; Quellen, Recht, fachliche Ableitungen und Szenariovereinfachungen sind getrennt. Kein Anspruch auf Prüfungssiegel, Rechtsberatung oder vollständige Unternehmenssoftware.

Für alle V gilt vor Abschluss ein Rechtsaktualitäts-Gate nach D-0161 und dem [Rechtsrahmenregister](../legal/legal-framework-register.md): aktuelle Rechtslage unabhängig vom Spieljahr prüfen und erkannte Änderungen vor Release in allen betroffenen Regeln, Oberflächen, Lerninhalten und Tests aktualisieren. V2 definiert das Qualitäts- und Lernkontextfundament. Der Fahrplan ordnet V3 Volks- und Betriebswirtschaft einschließlich Gründung, Rechtsformen und Zusammenschlüssen zu; V4 Rechnungswesen, V5 Recht und Steuern, V6 Unternehmensführung; V7 Betriebliches Management, V8 Investition/Finanzierung/Rechnungswesen/Controlling, V9 Logistik, V10 Marketing/Vertrieb, V11 Führung/Zusammenarbeit und V12 fachübergreifende Prüfung/Transfer. V13 führt die abgenommenen Fachmodule zu einem gemeinsamen Betriebsspiel zusammen. Jedes Fach wird als spielbare Handlungskette abgenommen; Lernkarten allein erfüllen kein Fachziel. Der Fragen-/Ereigniskatalog wird versionsübergreifend gepflegt und die Ereignisfragenvision in V12 integriert. Vollständige Kriterien, Fragen-/Ereignisumfang und Agentenbeiträge: [v2-v12-goal-map.md](v2-v12-goal-map.md).

## V2-Qualitätsziel und Abnahmestand
**Status: ABGENOMMEN / RELEASE-COMMITTEE-PASS.** G01–G11 sind für Releasecommit `d18ec35` mit Quellcommit `7a89210` und den darin enthaltenen Paketartefakten belegt. 16 Regressionen, 365-Tage-Jahressmoke, A09-Review und A10-Paketprüfung bestanden. T-0062 ist COMPLETED; der Push nach `origin/main` wurde in CP-0274 dokumentiert. CP-0273 ist der Committee-Nachweis, CP-0274 der spätere Push-/Koordinierungsnachweis.
## Status

- SLG-002.1 – IHK-Rahmen/Kompetenzlandkarte: COMPLETED (CP-0202).
- SLG-002.2 – Erklärbare Unternehmens-/Finanzsimulation: IN_PROGRESS; Jahressolvabilität im aktuellen Jahressmoke bestanden (CP-0253), T-0040 ist abgeschlossen; weitere Fach- und Qualitätsabnahmen bleiben offen.
- SLG-002.3 – Lernkarten/Wiederholung: COMPLETED (CP-0224); die Kartenbibliothek ist noch kein vollständiger Fachprozess.
- SLG-002.4 – Prüfungsübungen und spielbezogene Lernrückblicke: IN_PROGRESS; T-0109 ist für den Inquiry-Einzelfall abgeschlossen (CP-0651), weitere spielgebundene Übungsfälle/Lernrückblicke und vollständige Kompetenzabdeckung bleiben offen. Inhalte nur aus freigegebenen Quellen oder unabhängig entwickelt.
- SLG-002.5 – Daten-, Architektur-, Qualitäts- und Auslieferungsbasis: IN_PROGRESS über T-0110 (Inventarisierung); Architektur, Schema und Persistenz bleiben PROPOSED.
- SLG-002.6 – Windows-/Steam-Early-Access: IN_PROGRESS; Ziel-/Readiness-Roadmap eröffnet, aktueller Status NOT READY; T-0137.

## Release- und Qualitätskriterien

Kein Fachrelease vor Quellen-/Kompetenzprüfung, vollständigem Spielkreislauf, messbarer und rückverfolgbarer Wirkung, plausiblen Übungsaufgaben, Regressionen sowie explorativem mobilem Browserreview. Kein V2-Release-Claim, bis Jahres-Solvabilität und Browser-/Wiederherstellungsgates bestanden sind. V3–V12 sind Zielplanung, keine Behauptung, dass diese Inhalte bereits umgesetzt wurden.

### T-0069 V3-Minimalgate – bestätigte Scope-Grenze (D-0186)

Für den Mindestziel-PASS werden nur Finanzflüsse verlangt, die im geprüften V3-Build tatsächlich implementiert und im Jahreslauf ausgelöst werden; diese müssen vollständig, periodenrichtig und centgenau abgestimmt sein. Nicht implementierte oder bestätigungsgemäß vertagte Flüsse bleiben ausdrücklich PENDING und werden weder als Null noch als bestandener Jahresabschluss ausgegeben. D-0178 hält WIP-/Fertigwarenbewertung und COGS bis zur BAB-/Kostenpoollösung zurück. Payroll, gesetzliche Steuerabführung, Finanzierung/Dispo, Zinsen und vollständiger GL-Abschluss sind sichtbar als ausstehend zu führen, solange sie nicht implementiert und ausgelöst sind. Ein PASS behauptet keine vollständige Finanzbuchhaltung, keinen Jahresgewinn und keine Solvenz. A03 bestimmt den fachlich prüfbaren Umfang; A09 prüft ihn unabhängig. Siehe D-0186.
### V3-Releaseprüfung 10.11.2026 – D-0188

Der Nutzer erlässt den erneuten 12-Monats-Smoke für den aktuellen V3-Release. V3-12/Jahresanteil ist WAIVED und kein neuer PASS. Die übrigen Mindestziele und Rechts-/Browser-/Paketgates bleiben verbindlich. T-0127 bündelt die weitere CPU-/RAM-Optimierung nach Commit/Push. V3-10 (drei Unternehmensausrichtungen, je zwei belegte Kennzahlen und Zielkonflikte) wird vor Abschluss ergänzt; die Rechtsformzuordnung nach D-0163/0164 ist noch zur Nutzerentscheidung vorgelegt. Aktueller Abgleich: CP-0566.

**Fortschreibung D-0189 (10.11.2026):** Nutzer bestätigt AG/eG/KGaA/GmbH & Co. KGaA für V6. Die vor V3 erforderliche Versionszuordnung ist entschieden; GmbH & Co. KG bleibt V3.

**V3-Abnahmestand CP-0566 (10.11.2026):** V3-Mindestumfang validiert mit D-0188-Ausnahme (Jahres-Smoke WAIVED, keine 10/10-Testbehauptung). V3-10/T-0128 ist nach A11-Review und Jan/Feb/März-Kontrolltests PASS; D-0189 geklärt. Vollständige Matrix siehe test-reports/a01-v3-release-validation-cp0566.md. Commit/Push-Verifikation folgt. MG-002 bleibt als versionsübergreifendes Gesamtziel IN_PROGRESS.

## V4 aktiviert – Rechnungswesen und paralleler Steam-Track (2026-11-13)

**V4-Status: IN_PROGRESS.** Rechnungswesen (WBQ) ist die nächste aktive Projektstufe. Die bisherigen offenen V3-/Querschnittsvorgänge werden als Übergaben mit Original-ID fortgeführt; ihre Historie und bisherigen V3-Status bleiben erhalten. Messbare V4-Minimal- und Optimalziele, Ticketzuordnung und Abgrenzungen stehen in [V4-Ziel- und Steam-Roadmap](v4-goal-steam-roadmap.md). T-0135 bis T-0138 sind neue V4-Koordinierungs- und Follow-up-Tickets.

**Paralleles Ziel SLG-002.6 – Windows-/Steam-Early-Access:** Ziel ist ein installierbares Windows-Spiel, das erst mit substanziellem, stabilem und transparent beschriebenem Inhalt in Early Access geht. Aktuelle Bereitschaft: NOT READY; es fehlen Windows-Installations-/Startnachweis, SteamPipe-App/Depot/Launchkonfiguration, Steamworks-Onboarding und Store-/Early-Access-Material. Der Anforderungsabgleich wird nach jeder V oder beim früheren Masterreview erneuert.

## Versionsübergang V4 → V5 (2026-11-30)

V4 erreicht 100 % Mindestziele und 95,5 % Optimalziele, davon fünf volle Nachweise. O2, O3, O4, O5 und O10 bleiben als V4-Qualitätsnacharbeit mit Originalbezug erhalten. Laut V4-Roadmap sind die Optimalziele keine Mindest-Releaseblocker. Der formale V4-Releaseabschluss wartet weiterhin auf das Rechtsaktualitäts-Gate und die separate Veröffentlichung. D-0244 bleibt maßgeblich.

**V5-Status: PLANUNG AKTIV.** Recht und Steuern (WBQ) sind die nächste aktive Fachstufe. Die neue [V5-SMART-Roadmap](v5-goal-roadmap.md) definiert Mindest- und Optimalziele, Zuständigkeiten und Freigaben. Der erste V5-Umsetzungsauftrag hat auf Nutzerwunsch eine Stoppgrenze von mindestens einem unabhängig geprüften Ticket.

## V5-Abnahme und V6-Planung

V5 hat acht von acht Mindestzielen und acht von acht Optimalzielen erreicht. Nachweise [CP-0808](checkpoints/CP-0808.md) und [V5-Fortschritt](v5-goal-progress.md). Der geprüfte Qualitätsstand ist als c4d7961 nach origin/main gepusht. Folgearbeiten einzelner Tickets bleiben im Ticketboard separat sichtbar.

V6 ist als nächste Fachstufe ausgearbeitet. Die [V6-Roadmap](v6-goal-roadmap.md) operationalisiert sieben Mindest- und sieben Optimalziele für Unternehmensführung (WBQ) einschließlich der vier Rechtsformfälle nach D-0189. Startwert je Ziel 0 %. Alle sieben Mindestziele sind unabhängig abgenommen. Auch die sieben Optimalziele sind unabhängig zu 100 % abgenommen. Der Mindestabnahmestand ist als 1370749 auf origin/main gesichert. Der Qualitätsabnahmestand ist als a87ccdf auf origin/main gesichert. [Fortschritt](v6-goal-progress.md) · [CP-0815](checkpoints/CP-0815.md).

## V7 – Betriebliches Management

Die [V7-Roadmap](v7-goal-roadmap.md) definiert neun messbare Mindest- und neun Optimalziele. Der Betriebsspielpfad verbindet Planungsstatistik, Organisation und Personal, IT/Wissensmanagement, Managementtechniken, Produktionssteuerung, Produktverbesserung und Herstellungsrechte. Lernintegration und ein gemeinsamer, reproduzierbarer Abnahmestand ergänzen den Fachumfang. Alle neun Mindestziele sind unabhängig zu 100 % abgenommen. Auch die neun Optimalziele sind unabhängig zu 100 % abgenommen. Der Mindeststand ist als 8fe7a8a auf origin/main gesichert. Der Qualitätsabnahmestand ist als 8c3addf auf origin/main gesichert. [Fortschritt](v7-goal-progress.md) · [CP-0823](checkpoints/CP-0823.md). Der V6-Push ist in [CP-0816](checkpoints/CP-0816.md) dokumentiert.

## V8 – Investition, Finanzierung, betriebliches Rechnungswesen und Controlling

Die [V8-Roadmap](v8-goal-roadmap.md) definiert acht messbare Mindest- und acht Optimalziele mit je fünf Abnahmestufen. Der gemeinsame Werkstattfall verbindet Investitionsvergleich, Kapitalbedarf und Finanzierung mit Buchungsbelegen, dynamischer KLR/BAB, Steuerungsmaßnahmen und Lerntransfer. Bewertungsbasis V8-1. Alle acht Mindestziele und alle acht Optimalziele sind nach Nutzer-Gerätebelegen und unabhängiger A09-Gesamtabnahme zu 100 % erreicht. Der V8-Abnahmestand liegt lokal. [Fortschritt](v8-goal-progress.md) · [CP-0828](checkpoints/CP-0828.md)

## V9 – Logistik

Die [V9-Roadmap](v9-goal-roadmap.md) definiert acht Mindest- und acht Optimalziele mit je fünf Abnahmestufen. Vom Materialbedarf bis zum Kundenrückfluss führt ein Werkstattfall durch Beschaffung, Lager, Fertigungsversorgung, Versand und Rationalisierung. Bewertungsbasis V9-1. Alle acht Mindest- und alle acht Optimalziele sind nach Nutzer-Gerätebelegen und A09-Schlussabnahme zu 100 % erreicht. Der V9-Abnahmestand ist als e8ad6fd auf origin/main gesichert. [Fortschritt](v9-goal-progress.md) · [CP-0833](checkpoints/CP-0833.md)

## V10 – Marketing und Vertrieb

Die [V10-Roadmap](v10-goal-roadmap.md) definiert acht Mindest- und acht Optimalziele mit je fünf Abnahmestufen. Bewertungsbasis V10-1. Der gemeinsame Betriebsfall verbindet Positionierung, Angebot, Marketingbudget, Kundenergebnis, Auslandsgeschäft und Lerntransfer. Alle acht Mindest- und alle acht Optimalziele sind zu 100 % abgenommen. [Fortschritt](v10-goal-progress.md) · [CP-0838](checkpoints/CP-0838.md)

## V13 – Die Fachmodule zu einem durchgängigen Spiel verbinden

V13 ist als Integrationsversion unter MG-002 geplant. Die spielbaren Fachbereiche teilen einen Betrieb, eine Spielzeit, einen versionierten Spielstand und fachlich abgestimmte Daten. Die grafische Navigation öffnet Ansichten dieses Betriebs. Gemeinsame Aufträge, Bestände, Personalentscheidungen und Buchungen sind über durchgängige Belege verbunden. Die Bewertungsbasis V13-2 legt acht Mindest- und acht Optimalziele für den abgenommenen Umfang V1–V12 fest. Die bisherige Offline-Betriebsakte dient als funktionale Referenz. [V13-Roadmap](v13-goal-roadmap.md) · [CP-0847](checkpoints/CP-0847.md)

## V11 – Führung und Zusammenarbeit

Die [V11-Roadmap](v11-goal-roadmap.md) definiert acht Mindest- und acht Optimalziele mit je fünf Abnahmestufen. Bewertungsbasis V11-1. Der Betriebsfall verknüpft Kooperation, Mitarbeitergespräch, Konflikt, Förderung, Ausbildung, Moderation und Präsentation. [Preflight CP-0839](checkpoints/CP-0839.md)

Alle acht V11-Mindestziele und alle acht Optimalziele stehen nach Nutzer-PASS und A09-Schlussabnahme bei 100 %. [Fortschritt](v11-goal-progress.md) · [CP-0842](checkpoints/CP-0842.md)

## V12 – Fachübergreifende Prüfung und Transfer

Die [V12-Roadmap](v12-goal-roadmap.md) definiert acht Mindest- und acht Optimalziele mit je fünf Abnahmestufen. V12 verbindet Fachinhalte in integrierten WBQ-/HQ-Fällen, prüfungsnahen Übungen und Lernereignissen mit Unternehmenswirkung. Die dauerhafte Verknüpfung der Module im gemeinsamen Betrieb wird in V13 abgenommen. [CP-0843](checkpoints/CP-0843.md)

Alle acht Mindest- und alle acht Optimalziele stehen nach der gemeinsamen Geräteprüfung und A09-Schlussabnahme bei 100 %. [CP-0846](checkpoints/CP-0846.md)

## 0.14 – Interner Qualitätsbuild für Gründerkurs

Nach Abschluss von V13 erweitert 0.14 den Einstieg und das lokale Speichern des gemeinsamen Betriebs. Fünf Mindestziele prüfen Speicher, Integrität, Menü, Paket und den behobenen Windows-Icon-Buildfehler. Das Optimalziel prüft den vollständigen Browser-Neustart automatisiert. [Kriterien und Abnahmestand](0.14-quality.md)

## 0.141 – Repository und Downloadwege

T-0202 prüft zwei Builds aus einer Quelle mit unveränderten Speicherplätzen. Acht binäre Mindestkriterien sind je Plattform gleich gewichtet. Die Abnahme erfordert acht bestandene Kriterien. Das ergänzende Qualitätsziel prüft identische Webdateien und das eingebettete App-Icon automatisiert. [Kriterien und Status](../build-0.141.md)
