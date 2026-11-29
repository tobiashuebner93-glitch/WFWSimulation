# V4 – Rechnungswesen und Steam-Early-Access-Ziel (Arbeitsentwurf)

**Stand:** 2026-11-13 · **Status:** V4 aktiviert, Zieldefinition IN_PROGRESS · **Repo-Basis:** `main` / `63c4550ffe93b38d3c12461d792aca7662215371` · **Arbeitsbaum:** vorbestehende Änderungen erhalten

## 1. Ausgangslage und Übernahme aus V3

Der bestehende Fahrplan definiert V4 als WBQ-Rechnungswesen, hatte aber bislang keine messbaren V4-Minimal- oder Optimalziele. V3 ist im freigegebenen Mindestumfang abgeschlossen; dies wird nicht rückwirkend geändert. Offene Vorgänge aus dem bisherigen Arbeitsstand werden als **V4-Übergaben** mit Original-ID, Herkunft und Status fortgeführt. Ein Übergang ändert weder den historischen V3-Befund noch schließt er offene Gates.

Aktuelle offene Übergaben laut aktivem Ticketstand und nachfolgenden CPs: **T-0069, T-0109, T-0110, T-0111, T-0112, T-0113, T-0116, T-0119, T-0120, T-0123, T-0129, T-0131, T-0132 und T-0133.** Bei T-0069 bleibt T-0080 (unabhängige Abschlussprüfung) als offenes Untergate. T-0074 ist als V3-Jahreslauf gemäß D-0188 ausdrücklich WAIVED und wird nicht erneut als PASS behauptet. T-0075 bleibt COMPLETED gemäß CP-0513; der spätere Hash-/Belegdrift öffnet das Ticket nicht wieder. T-0138 verfolgt eine neue, sauber gebundene Jahresbelegprüfung. T-0077, T-0114 und T-0127 sind laut jüngeren Nachweisen abgeschlossen; ältere gegenteilige Ticketboard-Zeilen gelten als historische Zwischenstände. T-0130 ist abgeschlossen; T-0134 bleibt V7-Backlog. D-0188 bleibt für den früheren V3-Jahres-Smoke unverändert.

Die V4-Übergabe fasst die offenen Querschnittsthemen nicht sämtlich zu Rechnungswesen-Inhalten um: Finanz-/Perioden-/Reconciliation-Arbeiten bleiben V4-Kern; Daten-/Lern-/UI-/Veröffentlichungs- und Produktionsaufgaben behalten fachliche Herkunft und sind V4-Eingangs- oder Releasegates, sofern sie für die gemeinsame lauffähige Version nötig sind. Produktionsausbau bleibt inhaltlich mit V7/V9 verknüpft.

## 2. V4-Ziel

**V4 (WBQ-Rechnungswesen):** Der Spieler führt Belege und Geschäftsvorfälle durch einen nachvollziehbaren betrieblichen Rechnungswesen-Zyklus. Finanzbuchhaltung, Kosten- und Leistungsrechnung, Bestands-/Ergebniswirkungen, Monatsauswertung und einfache Planungsrechnung beruhen auf denselben Quellen, Zeiträumen und Rundungsregeln. Lernende können Abweichungen finden, berechnen und erklären. Lernkarten und Tooltips vertiefen dieselben Fälle, ersetzen die Spielhandlungen nicht.

**Abgrenzung:** V4 schafft keine Architektur- oder Schemafreigabe. Es werden keine fehlenden Beträge erfunden und `pending` wird nicht als Null interpretiert. Aktuelle Rechts-/Steuerfragen durchlaufen das Rechtsaktualitäts-Gate; steuerliche Detailregeln liegen mit V5, fortgeschrittene Mehrperiodensteuerung mit V8. Testzustände und synthetische Annahmen werden sichtbar von gebuchten Fakten getrennt.

### V4-Zielergänzung – Katalogkalkulation und Wiederverkauf

V4 umfasst zusätzlich einen nachvollziehbaren Katalogverkaufsfall mit zwei Produktarten: vom Betrieb selbst eingekaufte und weiterverkaufte Waren sowie selbst hergestellte Produkte. Bei der Katalogzusammenstellung stellt das Spiel die für eine Handelskalkulation beziehungsweise Industriekalkulation notwendigen, quellengebundenen Produkt- und Kosteninformationen bereit. Der Spieler ermittelt den Listenpreis ausdrücklich selbst. Eine als Popup nutzbare Taschenrechnerfunktion unterstützt die Kalkulation.

Für automatische Käuferentscheidungen nach D-0198 gilt ein expliziter Mengenrabatt vom Spieler ermittelten Listenpreis: 1–9 Stück = 0 %, ab 10 Stück = 5 %, ab 50 Stück = 15 %, ab 100 Stück = 20 %. Die für D-0198 benannten zehn Angebotsmerkmale bleiben zu berücksichtigen; konkrete Kundenvorgaben, Bewertungslogik, Schwellen und Konfliktauflösung bleiben offen. Diese Ergänzung erweitert den funktionalen V4-Zielumfang, ändert aber nicht rückwirkend V4-M1–M10 und erteilt keine Implementierungs-, Finanz-, Schema- oder Architekturfreigabe. Detaillierte Anforderungen und Ticketzuordnung sind vor Implementierung gesondert zu präzisieren.

## 3. Messbares Minimalziel (10 binäre Gates)

V4-Minimalziel ist **10/10 PASS**. Jedes Gate hat ein prüfbares Artefakt und unabhängige QA; ein fehlender Browser-/Fachnachweis ist NONPASS.

M1 ist für die fünf veröffentlichten Rahmenpunkte 2.1–2.5 nach A08-Quellenprüfung und unabhängiger A09-QA bestanden. Die [V4-Kompetenzkarte WBQ-Rechnungswesen](../learning/v4-wbq-rechnungswesen-kompetenzkarte.md) verlinkt die Lernhilfen und Regressionen und grenzt die Detailausgabe ab. Beleg: [CP-0740](checkpoints/CP-0740.md).

M9 ist im Werkstattfall mit drei wirksamen Eingaben und je einer korrekt erklärten positiven und negativen Abweichung bestanden. A06, A09 und der Desktop-Browserlauf sind in [CP-0742](checkpoints/CP-0742.md) belegt.

| ID | Binäres Gate – PASS nur wenn … | Federführung / Review |
|---|---|---|
| V4-M1 | Eine aktuelle WBQ-Rechnungswesen-Kompetenzkarte jeden Rahmenpunkt einem Spielschritt, einer Wirkung, Lernhilfe und Regression zuordnet; Quellenstand und Ausschlüsse datiert sind. | A06; A08 Quellen; A09 QA |
| V4-M2 | Jeder berücksichtigte Finanzbeleg/-vorgang eine eindeutige ID, Herkunft, Datum, Periode, Betrag in Cent und Status besitzt; Replay/Duplikate erzeugen keine Doppelwirkung. | A03; A02 Ereignisse; A04 Persistenzreview |
| V4-M3 | Buchungen nach dem festgelegten Konten-/Soll-Haben-Vertrag ausgeglichen sind; Hauptbuchsaldo und Kontrollsummen je Testlauf exakt abstimmen. | A03; A09 unabhängig |
| V4-M4 | Eröffnungswerte, Forderungen, Verbindlichkeiten, Zahlungseingänge/-ausgänge und Bankbestände aus ihren Belegen periodenrichtig fortgeschrieben und nach Save/Restore unverändert rekonstruiert werden. | A03; A02/A04; A09 |
| V4-M5 | Mindestens ein Material-/Fertigwarenfluss eine dokumentierte Bewertungsregel, Mengenbewegung, Verbrauch/Abgang und zugehörigen Kosten-/Ergebnisbezug vollständig und ohne Doppelzählung abbildet. | A03; A02; A09 |
| V4-M6 | Kostenarten, Kostenstellen und Kostenträger im spielbaren Fall sichtbar voneinander abgegrenzt und auf ursprüngliche Belege/Kostenpools zurückführbar sind. | A03; A05 UI; A06 Lernbezug |
| V4-M7 | Ein dynamischer BAB Primärkosten nachvollziehbar auf Hilfs-/Hauptkostenstellen und Kostenträger verrechnet; Umlagen schließen je Kostenpool centgenau auf dessen Ausgangsbetrag. | A03; A05; A09 |
| V4-M8 | Mindestens ein vollständiger Monatsabschluss vom Quellvorgang über Buchungs-/Kostenbelege zu Bilanz, Ergebnis- und Cashsicht abstimmt; nicht implementierte Flüsse ausdrücklich `pending` bleiben. | A03; A02; A09 |
| V4-M9 | Spieler erfasst/bestätigt mindestens drei wesentliche Rechnungswesen-Eingaben und erklärt je eine positive sowie negative Plan-/Ist-Abweichung. Pro Fall stimmen 4/4 Punkte: Vorzeichen, Centbetrag, Vergleichsbasis und ursächliche Einflussgröße. | A03; A05; A06/A07; A09 |
| V4-M10 | Der abgeschlossene Ablauf deterministisch speicher-/ladbar ist, fokussierte Regressionen PASS sind, A09 unabhängig reviewt und A12 den Desktop-/Tablet-/Mobil-Kernpfad visuell und funktional belegt. | A04/A09/A12; A10 Paketnachweis |

## 4. Messbares Optimalziel (10 binäre Gates)

Optimalziel ist **10/10** zusätzlich zu V4-M1–M10; es ist kein Mindest-Releaseblocker, solange sämtliche Minimalgates bestanden sind.

| ID | Binäres Optimal-Gate – PASS nur wenn … | Federführung |
|---|---|---|
| V4-O1 | Ein reproduzierbarer 12-Monatslauf in mindestens drei klar beschriebenen Szenarien Monatsabschlüsse identisch wiederholt und dieselben Quell-, Hauptbuch-, Kosten-, Bilanz-, Ergebnis- und Cashsummen liefert. | A02/A03; A09 |
| V4-O2 | Drilldown vom Abschlusskennwert bis zu Ursprungsbeleg, Buchung, Konto, Periode, Kostenpool und Kostenträger ohne verlorene oder doppelte Beträge funktioniert. | A03/A04; A09 |
| V4-O3 | Korrekturen nach Periodenabschluss als nachvollziehbare Gegen-/Korrekturvorgänge mit Historie statt stiller Überschreibung abgebildet werden. | A03/A04; A08 Recht; A09 |
| V4-O4 | Mehrere Kostenstellen und Kostenträger, ungenutzte Kapazität und Verrechnungssätze in einer verständlichen Mehrstufen-BAB-Analyse verglichen werden können. | A03; A05; A06 |
| V4-O5 | Kosten-/Leistungsrechnung Plan, Ist, Abweichung und Ursache über mehrere Monate vergleichbar ausweist und Konsequenzen einer Managementmaßnahme messbar macht. | A03; A02; A09 |
| V4-O6 | Bewertungs- und Rundungsentscheidungen durch unabhängige Grenzfallvektoren (Centgrenzen, Retouren, Periodengrenzen, Null-/Negativfälle) abgestimmt sind. | A03; A09 |
| V4-O7 | Ein vollständiger Wiederanlauf nach Save/Restore und Datenmanipulationsversuch denselben legitimen Abschluss reproduziert und veränderte/unvollständige Belege fail-closed ablehnt. | A04; A09 |
| V4-O8 | Kernberichte und Eingaben in Desktop, Tablet und Smartphone ohne Funktionsverlust, abgeschnittene Navigation oder nicht bedienbare Tabellen/Dialogs genutzt werden können. | A05; A12 |
| V4-O9 | Lernkarten/Übungen aus demselben Rechnungswesenfall Grundwissen, Aufbauwissen und Transferwissen abprüfen und auf die konkrete Geschäftsentscheidung zurückführen. | A06/A07; A09 |
| V4-O10 | Vor dem V4-Benchmark werden Hardware/Runner, Zahl frischer Läufe und numerische Budgets unveränderlich im Ticket festgehalten; über drei frische 12-Monatsläufe bleiben Median-CPU höchstens 5 % über der gemessenen V4-Baseline und Peak-RSS höchstens auf Höhe der Baseline, ohne OOM; A09 reproduziert die Bilanz-/Centresultate. | A09; A10; A02/A03 |

## 5. V4-Zuweisung und Reihenfolge

1. **T-0136 – V4 Rechnungswesen: Ziel- und Implementierungspaket**, A03 federführend; A02 Ereignis-/Periodenübergabe, A04 Save/Restore, A05 Spieloberfläche, A06/A07 Kompetenz/Lernfälle, A08 Quellen/Rechtsaktualität, A09 unabhängige Gates, A10 Paketierung, A12 Browserreview.
2. Bestehende Finanzübernahmen **T-0069/T-0116/T-0119/T-0120/T-0123** zuerst in einen konsistenten Quell- und Periodenvertrag bringen; D-0188 bleibt Historie und wird nicht in einen fälschlichen Jahres-PASS umgedeutet. T-0075 ist abgeschlossen; ein neuer, versionierter Jahresbeleg ist T-0138.
3. **T-0135 – Produktionsschritte über Tageskapazität planbar machen** (Erkenntnis aus dem Nutzerbefund), A02 federführend; A05 UI, A03 Kosten-/Mengenintegrität, A09 Regression/Review, A12 visueller Re-Review. T-0135 ist V4-Übernahme-/Produktionsabhängigkeit und zugleich Vorarbeit für V7/V9.
4. Übrige offene IDs T-0109/T-0110/T-0111/T-0112/T-0113/T-0129/T-0131/T-0132/T-0133 werden als V4-Übergaben mit ihren bestätigten Originalzuständigkeiten fortgeführt; kein vorhandener Review wird als Ersatz für einen noch fehlenden Browserbeleg gewertet.

## 6. Befund Produktionsserie (A02-Codeprüfung, 2026-11-13)

Die aktuelle Produktkonzeptlogik setzt für eine Serie von 100 Stück `Math.ceil(quantity / 10)`, also 10 Gesamtstunden. `planV3ProductStep` weist den ganzen Schritt aber genau einer Person, einer Maschine und einem Datum zu und lehnt ihn ab, sobald dieser Block deren Tageskapazität von 8 Stunden überschreitet. Zusätzlich verhindert die eindeutige Zuweisung desselben `stepId` eine zweite Zuweisung am Folgetag. Die 8-Stunden-Schranke ist erwartetes Kapazitätsverhalten; der Defekt ist, dass der Gesamtaufwand als unteilbarer Tagesblock modelliert ist. Die Regressionen belegen den 8-Stunden-Cap, enthalten jedoch keinen 10h-über-zwei-Tage-Grenzfall.

T-0135 soll Gesamtaufwand/Restaufwand über planbare Tagesblöcke verteilen. Jeder Block prüft Tageskapazität, Qualifikation, Maschine, Abwesenheit und Vorgänger. Serienabschluss, Materialverbrauch und Fertigwarenzugang müssen einmalig bzw. anhand expliziter Teilmengen idempotent erfolgen; der Spieler sieht Gesamtstunden, Tagesverteilung und Restmenge. Keine Erhöhung des täglichen Mitarbeiterlimits.

## 7. Paralleles Ziel SLG-002.6 – Windows-/Steam-Early-Access

**Ziel:** Aus der browserbasierten Simulation eine eigenständig installierbare, wartbare Windows-Spielversion entwickeln und erst veröffentlichen, wenn der tatsächlich ausgelieferte Build eine substanzielle, stabile und transparente Early-Access-Erfahrung bietet. Steam ist eine parallele Produkt-/Lieferlinie; sie ersetzt V4–V12-Fachziele nicht.

### Readiness Stand heute

**NOT READY.** A10s Repo-Prüfung fand keine nachgewiesene Windows-EXE/MSI/Launcher-, SteamPipe-Depot-/Launchkonfiguration oder Steam-App-ID. Vorhandene HTML-/Mobilpakete belegen keine installierbare Steam-Version. Ebenfalls nicht nachgewiesen: Steamworks-Onboarding, Store-Seite, aktueller Gameplay-Trailer, vollständige Early-Access-Q&A, Windows-Clean-Install-Test oder Valve-Freigaben. Es wurde kein Steam-Konto geöffnet, keine Gebühr bezahlt und kein Produkt angelegt.

### Steam-Minimalziele (Release-Sperren)

1. Windows-Distributionsform und unterstützte Windows-Versionen sind nach Plattform-/Architekturreview festgelegt; Installation, Start, Beenden, Update und Entfernen funktionieren auf einer sauberen Windows-Umgebung.
2. SteamPipe-App/Depot/Launchoptionen und private Testbranch sind mit einem installierten Build verifiziert; keine Geheimnisse oder lokalen Pfade sind im Artefakt enthalten.
3. Jede auf der Store-Seite beworbene Plattform startet und jede beworbene Funktion ist im eingereichten Build vorhanden.
4. Der Build bietet einen vollständigen, nachvollziehbaren Spielkreislauf mit ausreichendem aktuellem Inhalt; es ist kein bloßes Technikdemo und nicht ausschließlich zur Finanzierung gedacht.
5. Spieler können Spielstände sichern und nach Update/Fehler wiederherstellen; bekannte Versions-/Datenrisiken sind vorab beschrieben.
6. Steamworks-Partner-Onboarding, rechtliche Identitäts-/Bank-/Steuerangaben und Produktdeposit sind durch den verantwortlichen Kontoinhaber abgeschlossen; Kosten-/Kontoverantwortung wird separat bestätigt.
7. Storepage, Capsule, nur echte Gameplay-Screenshots und Gameplay-Trailer entsprechen dem lieferbaren Build; Rechte an Code, Medien, Schriftarten, Marken und Lerninhalten sind geklärt.
8. Early-Access-Q&A erklärt aktuellen Umfang, offene Entwicklung, groben Zeitrahmen ohne unhaltbare Fertigstellungsversprechen, Preisstrategie und Feedbackkanäle vollständig.
9. Content Survey, Preis, Länder-/Sprachangaben und Alters-/Inhaltskennzeichnungen sind ausgefüllt und konsistent; anwendbare Rechtsfragen sind im Rechtsrahmenregister geprüft.
10. Storepage und Build bestehen Valves vorgeschriebene Reviews; Coming-Soon-Zeit und erste Veröffentlichungswartezeit sind abgelaufen; Testplan, Support- und Community-Kommunikation stehen.

### Steam-Optimalziele

- Steam-Beta-Branches für internes QA und freiwilligen Nutzertest; reproduzierbarer Release-/Rollback- und Patchprozess.
- Installations-/Save-/Update-/Recoverytests auf mehreren repräsentativen Windows-Konfigurationen; definierte Mindest-/Empfehlungshardware, FPS-/RAM-/CPU-Budget und Kompatibilitätshülle.
- Barrierearme Eingabe/Skalierung, vollständige Tastaturbedienung, DPI-/Fenstergrößenprüfung, Controller nur wenn als Feature beworben.
- Transparenter Community-Feedbackzyklus, bekannte-Probleme-Liste, regelmäßige Statusmeldungen und jährliche Überprüfung/Erneuerung der Early-Access-Angaben.
- A09-Releaseaudit und A12 explorativer Windows-/Steam-Browser-/Gerätetest am exakten Kandidatenbuild; alle kritischen Findings behoben.

### Roadmap und laufender Abgleich

| Phase | Liefernachweis | Indikative Zuständigkeit |
|---|---|---|
| S0 – Plattformentscheidung | Vergleich WebView-/Desktophülle, Offlinebedarf, Update/Save-Sicherheit, Kosten/Lizenzen; Entscheidungsvorlage, keine Architekturfreigabe durch Dokumentation | A11 führt; A05/A10; A01 koordiniert |
| S1 – Windows-Prototyp | installierbarer Kandidat, sauberer Start/Beenden/Save/Restore, Hardwarebudget | A05 führt; A10 Packaging; A02/A03 Funktion |
| S2 – Steam-Testpipeline | App-/Depot-/Launchvdf, private Branch, SteamPipe-Upload und clean install | A10 führt; A05/A09 |
| S3 – Early-Access-Produkt | tragfähiger Inhalt, Preis-/Scope-/Supportplanung, Trailer/Store-Material/Q&A, Rechts-/Rechteprüfung | A01/A05 führen; A08/A06/A09/A12 |
| S4 – Review und Releasegate | Steam-Store-/Buildreview PASS, Coming-Soon-Frist und Wartezeit erfüllt, offene kritische Fehler 0, Nutzerfreigabe | A10/A09; A12; finale Freigabe Nutzer |

Die Fenster für saubere Windows-Installation/Update/Entfernung sind zusätzliche Projektqualitätsziele; Steam verlangt nicht dieses spezielle Verpackungsformat. Steam-Anforderungstand wird **nach jeder V und beim Masterreview** aktualisiert – der frühere dieser beiden Zeitpunkte löst den Abgleich aus. Das Register erhält Quelle, Abrufdatum, Änderungsauswirkung, betroffene Build-/Store-/Rechtsstellen und erneute Prüferrolle. Nach tatsächlichen Steamworks-Zugängen werden variable Gebühren/Fristen vor Ausführung erneut geprüft.

## 8. Offizielle Steam-Quellen (nachgeprüft 2026-11-14)

- **Steam Direct / Onboarding:** Produktgebühr 100 USD pro Produkt; für die ersten Releases gilt eine 21-tägige Wartezeit ab Gebührenzahlung, bevor das Spiel veröffentlicht werden kann. Die öffentliche Coming-Soon-Seite muss mindestens zwei Wochen vor Release live sein. Die Steuerdatenprüfung kann bis zu 30 Tage dauern; das ist eine mögliche Onboarding-Dauer und nicht die separate Release-Wartefrist. [Steamworks Onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding?language=english), [Steam Direct Fee](https://partner.steamgames.com/doc/gettingstarted/appfee)
- **Early Access:** Der Build muss bereits ein spielbares Alpha-/Beta-Produkt darstellen und für den aktuellen Preis einen eigenständigen Wert liefern. Early Access ist kein reines Crowdfunding und erfordert transparente Antworten zu aktuellem Inhalt, offenen Arbeiten und Feedbackkanälen. Ein Gameplay-Trailer ist mindestens erforderlich. [Early Access](https://partner.steamgames.com/doc/store/earlyaccess)
- **Reviews:** Store-Präsenz und Build haben getrennte Checklisten. Die Store-Seite muss vor dem Build zur Review eingereicht sein. Typische Reviewzeit ist 3–5 Geschäftstage; Valve empfiehlt mindestens 7 Geschäftstage Vorlauf. Jeder auf der Store-Seite aufgeführte unterstützte OS-Build muss starten, und beworbene Funktionen müssen im eingereichten Build vorhanden sein. [Review Process](https://partner.steamgames.com/doc/store/review_process), [Release Process](https://partner.steamgames.com/doc/store/releasing)
- **SteamPipe:** Erforderlich sind mindestens eine Launch-Option, passend konfigurierte Depots und ein hochgeladener Build; für die tatsächliche Upload-/Publish-Aktion braucht es Steamworks-Konto und passende Berechtigungen. [SteamPipe Uploading](https://partner.steamgames.com/doc/sdk/uploading?language=english)

Die Fristen sind Plattformanforderungen, keine Zusage eines konkreten Review-/Release-Datums. Steuerverifikation, App-Wartefrist, Coming-Soon-Dauer und Reviewvorlauf sind verschiedene Vorgänge und dürfen nicht additiv oder synonym missverstanden werden. Vor S4 und erneut vor tatsächlichen Steamworks-Aktionen wird der aktuelle Stand geprüft.
## 9. Ticketanlage

- **T-0135 – IN_PROGRESS** Produktionsserie in tageskapazitätsgerechte Blöcke teilen; 10h/8h-Aufteilung, Krankheit/volle Kapazität, verspätete Wiederplanung, einmalige Material-/Fertigwarenwirkung und echter V3-Run-Save/Restore sind regressiert. Unabhängige QA und Browseransicht bleiben offen.
- **T-0136 – IN_PROGRESS** V4-Zieldefinition 10/10 minimal und 10/10 optimal samt Agenten-Routing ist abgeschlossen; A03 führt die Umsetzung, A01 koordiniert Ownership/Abnahme und offene Übergaben.
- **T-0137 – IN_PROGRESS (Readiness NOT READY)** Steam-Roadmap/Anforderungsbaseline und initiale Readiness-Matrix sind dokumentiert; A10 führt technische Verteilung, A11 Plattformreview; A01 koordiniert; A08/A05/A09/A12/A06 liefern Teilprüfungen.
- **T-0138 – PENDING** Neue V4-Jahresbeleg-/Harness-Provenienzprüfung für T-0069; A02 erstellt frischen Scope/Runbeleg und A09 prüft unabhängig, A03 begrenzt Finanzclaims. T-0075 bleibt historisch COMPLETED und wird nicht wiedereröffnet.
- **T-0140 – COMPLETED** V4-only Save/Restore/Replay und Browserimport: A04/A09-Code-Reviews PASS; sichtbarer Dateidialog im Browser geöffnet; fortgeschrittener JSON-Spielstand geladen; ungültiger Import fail-closed bei unverändertem Lauf. CP-0639. T-0143-Kernelreview bleibt separat offen.
- **T-0143 – IN_PROGRESS** Eigenständiger V4-Makro-Run-Kernel; A02-Implementierung und A01-Browserintegration liegen vor. V4-Save/Restore-/Replayregressionen PASS; aktueller A01-Integrationsfix speichert und liest Makroinputs nur aus dem Run-State. A03/A04/A09-Review dieses Deltas bleibt offen.
