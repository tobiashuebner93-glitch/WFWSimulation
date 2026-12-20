# T-0127 – Ergebnis der RAM- und CPU-Optimierung

Stand: 10.11.2026. Git-Basis `main@63c4550`; lokale Änderungen, kein Commit oder Push.

**Abschluss: PASS_OPTIMAL. A09 hat die AP8-Abschluss-QA unabhängig bestanden; T-0127 ist technisch abgeschlossen (CP-0586).**

## Ergebnis bei gleicher Instrumentierung

Die unveränderte freigegebene V3 und der Endkandidat verwenden denselben V3-Runner, Seed, Betriebslastpfad, Zeitraum, Node-/OS-Stand und Optionen. Pro Fenster drei frische serielle Prozesse. Primärmetrik: gesamter Prozess-Peak-RSS als Maximum aus nativem OS-Highwater und externem PeakWorkingSet-Sampler. Kein Phaseausschluss, kein Peakreset. CPU bedeutet Prozesszeit user+system, nicht Task-Manager-Auslastung.

| Fenster | Baseline-Peak Median | Endkandidat-Peak Median | weniger RAM | strenge beobachtete Hülle | weniger CPU-Zeit |
|---|---:|---:|---:|---:|---:|
| 30 Tage | 512,45 MB | 268,50 MB | 47,61 % | mindestens 46,98 % | 27,72 % |
| 90 Tage | 1.919,23 MB | 456,16 MB | 76,23 % | mindestens 76,19 % | 53,56 % |

Das vereinbarte 60%-Optimalgate gilt für den 90-Tage-Hauptfall; der 30-Tage-Fall muss ohne RAMregression bleiben. Beide Kriterien sind erfüllt. Auch die strengere beobachtete Hülle erfüllt im Hauptfall 60%. Das ist kein statistischer Populations- oder physischer iPhone-/iPad-Nachweis.

## Einzelwerte und Streuung

| Fenster | Baseline-Peaks (Bytes) | Kandidaten-Peaks (Bytes) | Streuung B / C |
|---|---|---|---|
| 30 Tage | 507682816 / 512450560 / 530223104 | 269180928 / 268496896 / 267972608 | 4,40 / 0,45 % |
| 90 Tage | 1919229952 / 1933086720 / 1916100608 | 456155136 / 456171520 / 456073216 | 0,89 / 0,02 % |

Die erste V3-30-Tage-Serie streute über 5%. Sie wurde vollständig wiederholt. Die bestätigte Basis enthält alle drei neuen 30-Tage-Läufe und alle drei ursprünglichen stabilen 90-Tage-Läufe. Die Auswahlregel und SHA256 der Ursprungsberichte stehen in [baseline-v3-confirmed](t0127-baseline-v3-confirmed.json). Alle Rohdaten bleiben erhalten; keine Auswahl günstiger Einzelläufe.

## Messmethoden getrennt halten

Mit der ursprünglichen V2-Prüfinstrumentierung bewirkte der damalige AP4/5-Kandidat bereits 38,23% weniger 90-Tage-Peak-RAM (strenge Hülle 38,01%) und 51,24% weniger CPU-Zeit. Dieser unabhängig bestätigte Nachweis bleibt in [Vergleich AP45](t0127-comparison-ap45.json) erhalten. Er umfasst noch nicht die spätere Finanz-Kopieroptimierung.

Das Restprofil zeigte anschließend zusätzliche Spitzen durch riesige kanonische Gesamtstrings des Test-Harnesses. V3 hasht dieselben Bytes inkrementell. A09 prüfte Byte-/SHA-Äquivalenz an 13 realen Zustands-/Envelopeobjekten bei drei Chunkgrößen und einem Randfallkorpus. Alle Assertions, Save-/Restorevalidierungen und Finanzabgleiche bleiben aktiv. Der neue Produktvergleich verwendet diese Instrumentierung auf BEIDEN Seiten.

Unveränderte Baseline unter alter → neuer Instrumentierung: 2.220,80 → 1.919,23 MB Median-Peak, beobachtet 13,58% weniger. Dieser Methodenvergleich wird nicht als Produktcodegewinn verbucht. Die neue 76,23%-Quote verwendet ausschließlich neue Baseline → neuen Endkandidaten.

## Unveränderte Simulation

- 30 Tage: 60 Aufträge, 60 Rechnungen, 40 Kundeneingänge, 492 Runereignisse, 84 Marktanfragen. Statehash `8f32afa4bccc3c3f9f7209f4a857cf15fc6563ae7468fe6522c9233c175ca694` exakt wie in allen vorherigen Methoden/Runtimekandidaten.
- 90 Tage: 180 Aufträge, 180 Rechnungen, 172 Kundeneingänge, 1436 Runereignisse, 186 Marktanfragen. Statehash `41f111223afb11ba45fb2b885d933a026827904f7eb62e0589338f0eb9c984e5` exakt wie in allen vorherigen Methoden/Runtimekandidaten.

Monatsumsatz, Kundeneingänge, SimTAX, Bank und Forderungen sind cent-/periodengleich. Umfang weiterhin begrenzter V3-Finanzslice; kein vollständiges Hauptbuch, COGS oder Jahresabschluss behauptet. D-0188 bleibt gültig: kein erneuter Zwölfmonats-Smoke.

## Änderungen und Prüfungen

- Eigene tief unveränderliche historische Runereignisse teilen, mutable Root-/Fachmodule getrennt halten. Unveränderte Inquiry-Unterbäume wiederverwenden; keine Historie löschen und keine Validatoren abschalten.
- Plain-Data-Kopie erhält immutable primitive Stringwerte und neue mutable Objects/Arrays. Lokale Alias-/Zyklusmap ohne globalen Retainercache; exotische/accessor Graphen konservativ nativ. Scope: validierte interne Daten, keine allgemeine Proxykompatibilität.
- Anwendung auf Run-, Markt-, Produkt- und fachlich geprüfte Finanz-Kopiergrenzen sowie Save/Restore. Keine Fingerprint-, Feld-, Kontierungs-, Rundungs-, Perioden- oder Formatänderung.
- In-Memory-Historie von Run/Envelope/Restore ist readonly. Veränderbare Negativtestdaten zuvor JSON/structuredClone-kopieren. Mutable importierte Daten werden nicht eingefroren oder geteilt.
- Zusätzlich bestehende Fehler behoben: `commitmentsJson` wurde durch vorzeitiges Defaultarray ignoriert; Offline-Logo führte zu404; Logo im gestarteten Spiel setzte den Lauf zurück; langer Finanzstatus erzeugte Smartphone-Überlauf. Vorhandene Fachregeln nicht gelockert.

DataClone-, History-, Save-/Restore-, Run-, Markt-, Produkt-, Kosten-, Finance-/Ledger-, Monatsgrenzen-, Replay-/Tamper- und UI-Regressionsprüfungen bestehen. A03 führte die fünf geforderten Finanz-/Restoretests selbst aus, A09 unabhängig dieselben Deltaprüfungen. A11 prüfte Kopier-/Historiengrenzen statisch.

## Browser und Testpaket

Echter In-App-Browser: Live-Tageslauf und Endpaket gestartet, Save/JSON-Datei/Load, Datum zurückgesetzt und danach weitergespielt; Logo wechselt ohne Neustart zum Büro. Smartphone390×844 und Tablet768×1024, feste Reiter bedienbar, kein horizontaler Dokumentüberlauf, keine Konsolenfehler. Kein physisches iOS-/Safari- oder Geräte-RAMtesting. Der letzte Artefaktneubau entfernt nur eine zusätzliche EOF-Leerzeile der bereits visuell geprüften CSS.

- [Aktuelles iPhone-/iPad-ZIP](../../../simulation/v3-mobile-package/werkstatt-v3-iphone-ipad.zip)
- [Paketmanifest](../../../simulation/v3-mobile-package/werkstatt-v3-mobile-manifest.json): 33 Quellhashes, 31 Module, vier ZIP-Mitglieder; A10 unabhängig PASS. Working-Tree-Build auf Basis63c4550, kein Commit-/Pushbeleg.
- [Smartphonebeleg](browser/t0127-final-package-phone.jpg) und [Tabletbeleg](browser/t0127-final-package-tablet.jpg).

## Reproduktion und Provenienz

- [V3-Endvergleich](t0127-comparison-final-v3.json), [Baseline](t0127-baseline-v3-confirmed.json), [Endkandidat](t0127-candidate-final-v3.json), jeweilige Raw-stdout-Dateien im selben Ordner.
- [Exakter Quellenpatch ZIP](t0127-final-v3-source-patch.zip), [Manifest](t0127-final-v3-post-review-sources.json), [Reproduktionsmetadaten](t0127-final-v3-reproduction.json). Baseline: Gitarchive63c4550 plus NUR Runner/Hashhelper; Kandidat: kompletter Patch. ZIP erhält gemessene Bytes unabhängig von Git-CRLF.
- Node v24.22.1, OS Microsoft Windows NT 10.0.26300.0, Optionen --expose-gc, --max-old-space-size=8192; externer250msSampler und nativeOSHighwater; Watchdog6GiB,600s/30Tage,1800s/90Tage.
- Alle 39 statistischen Läufe sind erhalten. V1-Tagesreihe fehlte wegen CRLF-Instrumentierungsfehler; primäre Peaks und Hashes gültig. Spätere V2-/V3-Reihen vollständig.
- V1-TEMP-Runner wurde nach seiner Serie durchV2 ersetzt; nicht als fortdauerndfrozen behaupten. Originalbytefolge ist unabhängig bytegenau rekonstruiert und [Base64-gesichert](fixtures/t0127-memory-workload-v1.mjs.b64), Hash im [Recoverybeleg](t0127-v1-runner-recovery.json).
- Frühere vorbereitete `final-v3-sources.json` war vor UI-Korrekturen und wurde nicht gemessen. Maßgeblich ist `final-v3-post-review-sources.json`. Große Heapsnapshots bleiben TEMP; kompakte Profilberichte liegen hier.

## Nachweisrollen und Grenzen

Autor/Ausführung: A01/A02/A05 durch primären Agenten. Fachreview: A03 Finance (eigene Tests), A11 technische Kopiergrenzen. Unabhängige QA: A09 Daten-/Hash-/Gate-/Finanzprüfungen; AP8-Abschlussprüfung PASS (CP-0586). Buildreview: A10 eigenständig CRC/Hashes/Graph. Browserausführung: A01. Keine physische Geräteprüfung, keine reale Finanztransaktion, keine Schema-/Architekturfreigabe, kein neuer12Monatslauf, kein Commit/Push.
