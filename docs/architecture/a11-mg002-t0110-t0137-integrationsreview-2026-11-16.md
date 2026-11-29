# A11 – Integrationsreview Daten, Events und Windows/Steam

**Status:** Architekturreview abgeschlossen; offene Ticketgates bleiben offen
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Agent/Autor/Ausführung:** A11 – TECHNICAL_ARCHITECT
**Goal/Tickets:** MG-002 / SLG-002.5, SLG-002.6 / T-0110, T-0137; Architekturbeitrag zu T-0136, T-0139, T-0143
**Datum:** 2026-11-16
**Start-/Zielprofil:** aktueller V3-Browserlauf und separater V4-Makro-/JSON-Spielstandpfad → später installierbarer Windows-/Steam-Kandidat; keine Plattformentscheidung
**Vorgänger:** CP-0650 letzter im aktuellen Status als bestätigt bezeichneter CP; CP-0651/0652 liegen als Entwürfe vor
**Branch/HEAD:** `main` / `63c4550ffe93b38d3c12461d792aca7662215371`

## Preflight und Prüfgrenze

Ein aktueller A01-Preflight-Digest für dieses konkrete Ticketpaket lag nicht vor. Der CP-0652-Digest ist bei Goals, Ticketboard und Collaboration State nicht mehr aktuell. AGENTS.md, Agentenstruktur, Rechtematrix sowie die geänderten relevanten Goal-/Ticket-/Status-/Entscheidungsabschnitte wurden neu gelesen; dazu Architektur V0.2, T-0110-Inventar, V4-/Steam-Roadmap, A02-Integrationsbericht, A03-Eventvertrag, A04-V4-Savevertrag, CP-0635/0639/0641/0651/0652 und aktuelle V4-Einstiegspunkte. Git-Status und HEAD wurden geprüft. Vor diesem Bericht enthielt der Arbeitsbaum 187 geänderte oder ungetrackte Pfade; bestehende Änderungen wurden nicht bearbeitet. Der getrackte Diff umfasste 42 Dateien mit 2.260 Einfügungen und 550 Löschungen, zusätzlich ungetrackte Artefakte.

| Control Plane | SHA-256 vor diesem Bericht |
|---|---|
| `AGENTS.md` | `BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7` |
| `docs/agent-system/agent-structure.md` | `6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182` |
| `docs/agent-system/agent-rights-matrix.md` | `111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A` |
| `docs/agent-system/goals.md` | `530F60E7A98A159D5E7F368503E29D9BBC53B825FE5E8F0D44632A52AC9D5DC3` |
| `docs/agent-system/ticket-board.md` | `D0263A359B3B1E91EAAC89FEAA4D65F6382A83E0280663A731A0F57370D5C404` |
| `docs/agent-system/collaboration-state.md` | `2A6CC45642796CAB076D03EB625F3DA462C7C5F05CA228D0E502025B642DA163` |
| `docs/agent-system/decision-log.md` | `7B53D6397E60AE17ED6CFCF9CD6EB0804F6683F8528EA44314E72EABC2043B38` |

Dieser Bericht ist ein Review der vorliegenden Dokumente und ausgewählter Codegrenzen, kein ausgeführter End-to-End-, Installations- oder Finanztest. Ein PASS einer Teilprüfung wird nicht auf ein Gesamtticket übertragen.

## System- und Datenverantwortung

Die vorgeschlagene Architektur V0.2 kann die derzeitigen V3-/V4-Pfade aufnehmen: Application/Run orchestriert Commands und Tagesübergänge; A02 ist Quelle für operative und Makroereignisse, Kalender, Mengen und Run-State; A03 ist alleinige Finanzautorität für Nebenbücher, Bank, Kosten, Ergebnis und künftige Journalbuchungen; A04 verantwortet Save-/Restore-Integrität und einen späteren Persistenzentwurf; A05 zeigt freigegebene Projektionen und reicht Aktionen weiter. Lernfortschritt aus T-0109 bleibt vom Company-Run-Save getrennt. A10 verantwortet Build/Distribution, nicht fachliche Ereignissemantik. Diese Zuordnung entspricht den vorgeschlagenen V0.2-Grenzen, erteilt ihnen aber keine Freigabe.

Die aktuelle V4-Grenze ist besonders eng: `prototype/v4/v4-run-kernel.js` verwendet `runState.macroInputsByPeriod` als eine Eingabequelle, erzeugt geordnete `macro_month`-Events und nichtbuchende Rate-Referenzen. `prototype/v4/v4-run-save.js` bindet Versionen, Run-/Profilidentität, Initialbedingungen, geschlossene Tagesgrenzen, Ereignisfolge und Fingerprints an `V4-RUN-SAVE-1`; Restore weist unpassende Daten fail-closed zurück. `prototype/v4/run.js` exportiert/importiert derzeit lokale JSON-Dateien. D-0195/0196 autorisieren genau diesen V4-Browserpfad, keine Datenbank, Cloud oder allgemeine Save-Kompatibilität. Der V4-Kernel darf aus einem Makroindikator keine Bank- oder Ledgerbewegung ableiten; ein finanzieller Effekt benötigt den A03-Vertrag mit eigenem Beleg und autorisiertem Übergang.

## Konkrete Risiken und minimale Auflagen je Ticket

| Ticket / Status | Integrationsrisiko | Minimale Schnittstellenauflage und Nachweis |
|---|---|---|
| **T-0110 – PARTIAL** | Das A11-Inventar vom 05.11. bildet einen älteren V3-Working-Tree ab. Seine Hashes und einzelne offene T-0109-Nachweise sind durch spätere CPs überholt. Ein Abschluss allein aus der alten Matrix würde aktuelle Event-, Restore- und Liefergrenzen übergehen. | A11 aktualisiert die sechs V3-Deliverables gegen aktuelle Byte-/Buildidentität: je Aktion autoritativer Zustand, Source-/Event-ID, Datum/Periode, finanzielle Wirkung oder explizites No-Posting, Persistenzort, Dedupe/Replay und D-0171-Autorisierungsebene. T-0109-Inquiry-Fortschritt bleibt separat von Company-Save und wird mit CP-0641/0651 neu eingeordnet. A02/A03 prüfen ihre Fachzeilen, A04 Save-/Persistenzgrenze, A10 Manifest/Lieferartefakte, A09 die fertige Matrix unabhängig. Keine V4-Schemagenehmigung aus V3-Inventar ableiten. |
| **T-0136 – IN_PROGRESS** | Operative A02-Fakten, A03-Subledgerereignisse und ein möglicher GL-Spiegel können dieselbe Leistung oder Zahlung doppelt zählen. Test-only D-0197-Werte könnten als produktive Payroll/COGS erscheinen; unbekannte Rechts-/Kostenquellen könnten zu Null werden. | Für jede Finanzwirkung genau eine verantwortliche A03-Verarbeitungsstelle und einen referenzierten, unveränderlichen Quellvorgang festhalten: Run-/Source-/Beleg-ID, wirksames Datum, Periode, Betrag in Cent, Währung/Steuerstatus, Regelversion, Status und Dedupe-Schlüssel. A02 liefert operative Evidenz ohne Finanzsaldo; A03 trennt Leistung, Rechnung, OP, Zahlung und GL-Spiegel. D-0179-Spiegel darf Bank/AP nicht erneut ausführen. Fehlende Payroll-/Steuer-/COGS-/BAB-/Darlehensquellen bleiben `PENDING`, D-0197 bleibt isolierte non-posting Testfixture. A03/A04/A09 prüfen Roll-forward, Restore und Monatsabschluss vor V4-M2–M8-Claim. |
| **T-0139 – IN_PROGRESS** | Ein MRO-/SPI-Wert mit falschem Wirksamkeitsdatum, Datenstand oder Warenkorb kann nach Restore einen anderen Dispozins erzeugen. Eine Rate-Referenz könnte fälschlich als Zinszahlung behandelt werden. | Makroübergabe bindet SourceType/-Ref, Datenstand, beobachtete Periode, `effectiveFrom`, Verarbeitungsdatum, SPI-Warenkorbversion, Profil-/Formel-/Parametersatzversion und Input-/Outputfingerprint. Fehlende oder unpassende Werte bleiben `PENDING`; keine stille Fortschreibung. Der nichtbuchende Ratensatz wird erst durch A03 mit Principal, Tagesdatum und D-0177/0191–0193 zu einem belegten Finanzvorgang. A04 verifiziert Save/Replay, A03 die Finanzsemantik, A09 den unabhängigen deterministischen Fall. |
| **T-0143 – IN_PROGRESS** | Eine zweite Makroinputkopie oder ein ungebundener UI-State würde Live-Lauf und Save/Restore auseinanderlaufen lassen; ein partieller Tag könnte als abgeschlossener Save erscheinen. Der CP-0635-Fix deckt den bekannten Doppelkopiepfad, seine Reviewgates sind noch offen. | Genau `runState.macroInputsByPeriod` bleibt die laufwirksame Eingabequelle. Tagesöffnung/-abschluss, `currentDate`, `lastClosedDate`, Run-/Profil-ID, `macro_month`-Eventfolge und Fingerprints müssen nach Restore dieselbe Verarbeitung ergeben. Save nur vor Start oder nach abgeschlossenem Tag gemäß D-0195/0196; atomare Ablehnung fehlerhafter Eingaben. V4 importiert keine V3-Run-Engine und der Kernel mutiert keinen A03-Finanzsaldo. A03-Fachreview, A04-Grenzreview und A09-QA des aktuellen Deltas bleiben nötig; T-0140-PASS ersetzt sie nicht. |
| **T-0137 – IN_PROGRESS, NOT READY** | Der Browser-JSON-Download beweist weder einen dauerhaften Windows-Speicherort noch Update-/Recovery-Verhalten. Ein Host könnte fachliche Regeln duplizieren, Saves im Installationsordner verlieren oder Steam-Cloud-Synchronisierung mit halbfertigen/inkompatiblen Runs mischen. Im Checkout fehlt ein belegter Windows-Installationsbuild samt SteamPipe-/Clean-Install-Nachweis. | Vor dem Windows-Prototyp eine schmale Hostgrenze für Datei-Auswahl, lokalen Save-Ort, atomaren Export/Import, Fehlerbehandlung und Wiederanlauf beschreiben; Domain-/Event-/Finance-Regeln bleiben im bestehenden Anwendungskern. Save-Version, Provenienz, geschlossene Tagesgrenze und fail-closed Restore gelten unabhängig vom Host. Offline-/Cloud-Scope, Update-/Migration, Pfad-/Benutzertrennung und Backup/Recovery sind als offene Produkt-/Plattformfragen zu kennzeichnen. A10 prüft reproduzierbaren Build, Launch-/Depotkonfiguration und Clean Install am exakten Artefakt; A05/A04/A09/A12 prüfen Hostbedienung, Save/Restore und Rückwärtsverträglichkeit. Keine Wrapper-, Framework- oder Steam-Cloud-Entscheidung aus diesem Review. |

**Steam-Anschluss:** Die offiziellen Steamworks-Unterlagen beschreiben Launch-Optionen, Depots und hochgeladene Builds als SteamPipe-Konfiguration; Valve prüft, ob ein beworbenes Betriebssystem startet und Store-Features im eingereichten Build vorhanden sind. Steam Cloud kann über konfigurierten Datei-Sync oder API angebunden werden; daraus folgt keine Pflicht, Cloud für WFWSimulation zu wählen. Diese Plattformangaben stützen das spätere A10-Gate, nicht eine heutige technische Auswahl. Quellenstand dieses Reviews: 2026-11-16. [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading), [Review Process](https://partner.steamgames.com/doc/store/review_process), [Steam Cloud](https://partner.steamgames.com/doc/features/cloud).

## Bewertung und Übergabe

**Architekturbefund:** Kein grundlegender Bruch zwischen V0.2 und den vorliegenden V3-/V4-Slices. Die unmittelbaren Risiken liegen in unvollständig gebundenen Event-/Finanzübergaben, veraltender T-0110-Evidenz und einer noch nicht spezifizierten Desktop-Save-/Hostgrenze. T-0137 bleibt NOT READY. T-0136/0139/0143 bleiben von ihren genannten Fach-, Persistenz- und unabhängigen QA-Gates abhängig. Keine Entscheidung über Datenbank, Schema, Windows-Framework, Steam-Cloud oder Release wurde getroffen.

**Nächster Adressat A01:** T-0110 mit aktuellen Byte-/Eventbelegen an A11 und die getrennten A02/A03/A04/A10/A09-Reviews routen; für T-0136/0139/0143 die oben benannten Event-/Save-/Finanzgates seriell einholen; für T-0137 A10/A05/A04 eine S0-Entscheidungsvorlage zu Host und Save-Ort erstellen lassen und erst danach eine Plattformentscheidung an den Nutzer geben. A01 führt den nächsten Checkpoint und hält überlappende Schreibpfade getrennt.

## Prüfrollen und Autorisierung

- **Mitwirkende:** keine in diesem Review.
- **Fachreview:** A11-Eigenreview durchgeführt; A02/A03/A04/A10-Reviews dieses Berichts nicht ausgeführt.
- **Unabhängige QA:** nicht ausgeführt. Vorliegende Ticket-/CP-Teilreviews wurden nur als Quellen gelesen.
- **Browser-/Gerätetest:** nicht ausgeführt.
- **Git-Verifikation:** Branch/HEAD, Status und Diff-Zusammenfassung gelesen; kein Commit/Push. Nach Erstellung nur dieser neuen Berichtsdatei erfolgt ein Whitespace-/Statuscheck.
- **Nicht geprüft:** vollständiger V3-/V4-Lauf, Finance-Reconciliation, Windows-Installation, Steamworks-Partnerkonto, Store-/Buildreview und Save-/Cloud-Verhalten in einer Windows-Hülle.

| Autorisierungsebene | Status / D-ID | Entscheidungsbefugte Rolle und Nachweisgrenze |
|---|---|---|
| Domain-/Eventvertrag | `PROPOSED` für diese ticketübergreifenden Auflagen; bestehende begrenzte D-IDs bleiben unberührt | A02/A03 für Fachverträge, Nutzer für Produktentscheidungen; dieser Bericht validiert nur Grenzen |
| Runtime/API | `N/A` für Review; `NEIN` für neue Umsetzung | Zuständige A02/A03/A05-Rollen und separates Ticket; kein neuer API-Vertrag genehmigt |
| Persistenz/Schema | `NEIN`; D-0195/0196 gelten nur für V4-lokalen JSON-Pfad | A04-Vorschlag und gesonderte Nutzer-/Architekturfreigabe nötig; keine DB-/Cloud-Freigabe |
| Produktive Finanzmutation | `NEIN`; D-0179/0191–0193 begrenzen vorhandene Konzepte | A03-Fachautorität, einschlägige explizite Freigabe und Reconciliation; kein Posting durch Review |
| Release | `NEIN` | A10/A09/A01-Gates und finale Nutzerfreigabe; Steam NOT READY |

Architektur V0.2 und ADR-001 bis ADR-008 bleiben `PROPOSED`. Dieser Review schließt kein Ticket.
