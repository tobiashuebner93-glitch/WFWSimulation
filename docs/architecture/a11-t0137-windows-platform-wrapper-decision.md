# A11 – T-0137: Windows-Plattform- und Hüllenentscheidung

**Status:** Nutzer bestätigte Pilot A/Tauri am 2026-11-18. Pilotmatrix: Windows 11 x64 als primäre Zielplattform; Windows 10 22H2 ausschließlich optionaler Kompatibilitätstest, keine Supported-Release-Aussage. Kein Installer-/Steam-Release freigegeben.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Goal/Ticket:** MG-002 / SLG-002.6 / T-0137
**Autor:** A11 – TECHNICAL_ARCHITECT
**Mitwirkende:** A10 Readinessbefund, A01 Preflight
**Fachreview / unabhängige QA:** nicht ausgeführt
**Browser-/Gerätetest:** nicht ausgeführt
**Datum:** 2026-11-18

## Entscheidung in einem Satz

Der Nutzer hat **Tauri als Pilot-Hülle** mit Microsoft WebView2 Evergreen ausgewählt. Die bestätigte Pilotmatrix ist **Windows 11 x64 primär plus Windows 10 22H2 als optionaler Kompatibilitätstest**. Windows 10 22H2 erhält dadurch keine Supported-Release-Aussage. Der Browser-/PWA-Pfad bleibt für Mobil- und schnelle Browser-Tests bestehen. Die tatsächliche Speichernutzung muss ein identischer Pilotlauf messen: Tauri reduziert nicht automatisch den Arbeitsspeicherbedarf der Simulationslogik.

## Ausgangslage

A10 hat T-0137 mit **NOT READY** bewertet: Im Checkout fehlen ein Windows-Installations-/Startartefakt, eine SteamPipe-App-/Depot-/Launchkonfiguration und ein Clean-Install-/Steam-Client-Nachweis. Die vorhandenen Workflows betreffen Tests und das Mobile-Paket. prototype/package.json enthält nur test:year. Steamworks-Konto-, App-ID- und Store-Seitennachweise fehlen ebenfalls. A10 hat keine externen Steamworks-Einstellungen geändert.

Die vorhandene Laufzeit ist eine statische HTML-/CSS-/JavaScript-Anwendung mit nativen ES-Modulen, dazu einem selbst erzeugten mobilen Offline-HTML-Paket. In prototype gibt es zurzeit keinen PWA-Service-Worker oder Manifest, keine Electron-Abhängigkeit, keine Tauri-Konfiguration und keine Windows-Buildpipeline. Die Plattformauswahl ist also ein neuer, isolierter Desktop-Lieferpfad um die bestehende Weboberfläche.

**Windows-Supportstatus:** Microsoft weist Windows 10 Version 22H2 für Home/Pro und Enterprise/Education seit dem **14.10.2025** als End of Support aus; reguläre Sicherheitsupdates endeten. Windows 10 kann deshalb nicht als primäre, regulär unterstützte Zielplattform empfohlen werden. Ein freiwilliger Windows-10-Kompatibilitätstest ist möglich. Eine ausdrückliche Windows-10-Unterstützung wäre nur als begrenzte Supportaussage mit gesonderter Prüfung des konkreten ESU-Programms oder der jeweils geltenden LTSB/LTSC-Lebenszyklen zu erwägen; Microsoft weist darauf hin, dass LTSB/LTSC eigene Lebenszyklen haben und nicht vom allgemeinen Windows-10-ESU-Programm umfasst sind. [Microsoft: Windows 10 reaching end of support](https://learn.microsoft.com/en-us/lifecycle/announcements/windows-10-end-of-support), [Microsoft: Windows 10 ESU](https://learn.microsoft.com/windows/whats-new/enable-extended-security-updates).

SteamPipe verlangt App-/Depotkonfiguration und mindestens eine Windows-Launchoption mit ausführbarem Pfad; Windows ist keine eigene Steam-API-Integration. Die Steamworks-API ist nicht zwingend Voraussetzung zum Vertrieb. Der Steam Overlay wird bei vielen über Steam gestarteten Spielen automatisch eingebunden. Für Erfolge, Cloud-Saves oder weitere Steam-Funktionen wäre ein späteres, gesondertes API-Integrationsgate nötig. [SteamPipe – Uploading to Steam](https://partner.steamgames.com/doc/sdk/uploading?language=english), [Steamworks API Overview](https://partner.steamgames.com/doc/sdk/api?language=english), [Steam Overlay](https://partner.steamgames.com/doc/features/overlay)

## Vergleich

| Kriterium | PWA / Offline-HTML | Electron | Tauri |
|---|---|---|---|
| Windows-Installierbarkeit | Edge/Chromium kann installierbare Webanwendungen anbieten; für Installationspromotion gelten Manifestkriterien, und Edge kann auch Websites ohne Manifest als App installieren. Für Offlinebetrieb muss ein Service Worker die nötigen Dateien cachen. Die aktuelle App hat weder Manifest noch Service Worker. Eine SteamPipe-Launchoption für eine reine Web-URL würde einen Browser und Netz voraussetzen; ein lokaler App-Launcher wäre eine zusätzliche Hülle. [Microsoft PWA installation](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/webappmanifests), [Microsoft service workers/offline](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/how-to/) | Baut ein eigenes Windows-Programm samt Installer; Electron Forge liefert einen dokumentierten Paketierungsweg. SteamPipe kann die gepackten App-Dateien mit einer Startoption ausliefern. [Electron packaging](https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging), [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading?language=english) | Kann Windows-Installer als MSI oder Setup-EXE erzeugen und nutzt WebView2 als Weboberfläche. Für Steam ist ein installierbarer Kandidat mit SteamPipe-Dateien und ausführbarem Startpfad nötig; ob der erzeugte Installer oder ein portabler Build eingesetzt wird, muss ein A10-Pilot verifizieren. [Tauri Windows Installer](https://v2.tauri.app/distribute/windows-installer/), [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading?language=english) |
| Steam-Integration | Keine native Steamworks-Brücke im aktuellen Code. Ein exe-Launcher oder Desktop-Container bliebe nötig. | Native Desktop-IPC und Node-Ökosystem machen eine Brücke prinzipiell möglich; Steamworks SDK offiziell unterstützt C++, für JS ist eine geprüfte Brücke zusätzlich auszuwählen. | Webview und Rust/native-Kommandos; eine Steamworks-Brücke wäre zusätzlich zu entwickeln oder zu übernehmen. Da Steamworks API für den Vertrieb nicht erforderlich ist, kann die erste Steam-Version ohne Achievements/Cloud/Overlay-Steuerung starten; Overlay selbst ist separat im Steam-Client zu testen. |
| Ressourcenbedarf | Keine separate Chromium-Kopie, wenn die App im vorhandenen Browser läuft. In der Regel niedrigster zusätzlicher Installationsaufwand; der Browserprozess bleibt vorhanden. Der Simulationsspeicher und die aktuelle Browser-RAM-Belastung verschwinden damit nicht. | Liefert Electron einschließlich Chromium und Node.js mit; Chromium nutzt mehrere Prozesse. Das bringt voraussichtlich die höchste Runtime-/Paketbasis der drei Optionen. Es gibt hier keine gemessenen Spielwerte, deshalb ist das ein Architekturvergleich, kein Benchmark. [Electron package](https://www.electronjs.org/docs/latest/tutorial/tutorial-first-app), [Electron process model](https://www.electronjs.org/docs/latest/tutorial/process-model) | Nutzt auf Windows WebView2. Evergreen teilt den Runtimebestand mit anderen WebView2-Anwendungen; Microsoft nennt geteilten Speicherplatz und mögliche Vorteile für Speicher und Leistung. Eine feste WebView2-Version kann hingegen rund 100–250 MB zusätzlich belegen. Ein geteilter Renderer heißt nicht, dass die Spiel- oder Simulationslogik weniger Speicher verbraucht. [Microsoft Evergreen vs Fixed](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/evergreen-vs-fixed-version), [Tauri Windows installer modes](https://v2.tauri.app/distribute/windows-installer/) |
| Wartung | Bestehende Web-Codebasis direkt nutzbar; nur Manifest, Service Worker, Cache-Versionierung und Offline-/Browserunterschiede neu betreiben. Änderungen können über Pages ausgeliefert werden; der installierte Client hängt an Browsercache und Origin. | Bestehende Web-Codebasis direkt nutzbar; JavaScript/Node-Tooling ist verbreitet. Zusätzlich müssen Electron-, Chromium- und Node-Versionen, Verpackung, Signierung und ein Updatepfad gepflegt werden. SteamPipe sollte im Steam-Build alleiniger Updatekanal sein, damit keine zweite Auto-Update-Quelle konkurriert. [Electron updating](https://www.electronjs.org/docs/latest/tutorial/updates) | Web-Codebasis direkt nutzbar; zusätzlich Rust, Cargo/MSVC-Toolchain, Tauri-CLI und WebView2-Kompatibilität. Windows-11-x64-Installation ist das primäre Pilotgate; der bestätigte optionale Windows-10-Kompatibilitätstest muss klar von Supportfreigabe und Supportanspruch getrennt dokumentiert werden. Update entweder über SteamPipe oder separat signierten Tauri-Updater, nicht beide im Steam-Kanal. [Tauri prerequisites](https://tauri.app/start/prerequisites/), [Tauri updater](https://v2.tauri.app/plugin/updater/) |
| Sicherheit und Updates | Browser-Origin-/PWA-Sandbox; Service-Worker-Caches müssen versionsfest invalidiert werden. Keine direkte Desktop-Dateisystem-/Steam-API ohne zusätzliche Hülle. | Mehr Fähigkeiten als eine Website; Electron fordert aktuelle Versionen, Kontextisolation, Sandbox, restriktive Navigation/IPC und CSP. Ein eigener Updater ist verfügbar, aber Steam-Build sollte Updates über SteamPipe beziehen. [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [Electron updater](https://www.electronjs.org/docs/latest/tutorial/updates) | Kleine, granular definierbare Capabilities für WebView-Zugriffe; Rust-Kommandos müssen minimal freigeschaltet und geprüft werden. Updater-Artefakte sind signiert; SteamPipe bleibt als einziger Steam-Updatekanal einfacher. [Tauri capabilities](https://v2.tauri.app/security/capabilities/), [Tauri updater](https://v2.tauri.app/plugin/updater/) |
| Passung zur vorhandenen Codebasis | Beste Option für Browser-/Mobiltest; dafür ist Steam-Installierbarkeit in der aktuellen Form am schwächsten. | Funktioniert gut mit JavaScript, aber fügt den umfangreichsten Desktop-Runtime- und Sicherheitswartungsblock hinzu. | Lässt vorhandene Frontendmodule direkt weiterlaufen und ergänzt einen isolierten Rust-/WebView2-Desktoprahmen; zusätzlicher Toolchain-Aufwand, aber passend zum Ressourcen- und Installationsziel. |

### Grenzen des Ressourcenvergleichs

Die Projektvorgabe zur RAM- und CPU-Reduktion betrifft vor allem die Simulations- und Datenverarbeitung. Keine der drei Hüllen behebt algorithmische Allokationen oder große Spielzustände. Eine Entscheidung nur nach allgemeinem Framework-Ruf wäre unzuverlässig. Vor Festlegung der optimalen Plattform ist ein fairer Pilot mit gleichem Startstand, gleichem Laufprofil und gleicher Messmethode erforderlich: Kaltstart, Leerlauf, typische Tagesaktion, Tagesabschluss sowie 30-Tage-Lauf; jeweils Prozess-RAM, gesamter Arbeitsspeicher, CPU-Zeit, Paketgröße und Startzeit. Der bereits bestehende RAM-Plan T-0127 sollte den konkreten Messablauf liefern.

## Empfehlung für A01

1. **Tauri ist als Windows-/Steam-Pilot ausgewählt.** Es nutzt die existierende Weboberfläche weiter und vermeidet eine mitgelieferte Chromium-/Node-Kopie. Die Auswahl ist kein Beleg für eine RAM- oder CPU-Verbesserung; diese wird im Pilot gemessen.
2. **PWA bleibt parallel bestehen** für Browser, iPhone/iPad und schnelle Testverteilung; sie ersetzt T-0137 nicht, solange keine verlässlich installierbare Windows-Steam-Hülle vorliegt.
3. **Electron ist die Ausweichoption**, falls JavaScript-only-Tooling und ein ausgereifter Node-/Installerpfad wichtiger werden als Runtimegewicht. Security-/Updatepflege und tatsächlicher Speicherverbrauch wären strenger zu messen.
4. **Kein Steamworks-API-Zwang im ersten Installationspilot.** Erst SteamPipe-Installation, Start, Beenden, Save/Restore und Update auf einem privaten Branch belegen. Danach entscheiden, ob Achievements, Cloud-Saves oder weitere Steam-Funktionen geschäftlich/spielerisch nötig sind.
5. **Bestätigte Pilotmatrix:** Windows 11 x64 ist die primäre Zielplattform. Windows 10 22H2 ist nur als optionaler Kompatibilitätstest vorgesehen und keine unterstützte Releaseplattform. Die konkrete unterstützte Windows-11-Version legt A10 vor dem Installationsbuild anhand des aktuellen Microsoft-Lebenszyklus fest. Eine spätere begrenzte Windows-10-Unterstützung braucht getrennte Prüfung der konkreten ESU-/LTSC-Bedingungen und ausdrücklich formulierte Supportgrenzen.

## Nutzerentscheidung – bestätigt

Am 2026-11-18 hat der Nutzer Option A gewählt: Tauri-Pilot, WebView2 Evergreen, Windows 11 x64 als primäre Zielplattform und Windows 10 22H2 als optionaler Kompatibilitätstest ohne Supported-Release-Aussage. Die Wahl der Desktop-Hülle und Pilotmatrix ist damit entschieden; eine weitere Plattformauswahl ist nicht offen.

Die Entscheidung autorisiert den gekapselten Prototyp-/Messlauf. Installer, SteamPipe-Upload, Steam-App-/Storeanlage, öffentliche Tests oder Veröffentlichung benötigen weiterhin ihre eigenen Ticketgates und Kontoinhaber-Aktionen.

## Nachweise und Quellen

**A10-Readiness:** NOT READY; kein Windows-Installationsbuild, keine SteamPipe-/Depotdateien, keine App-ID und kein Clean-Install-/Steam-Test nachgewiesen. Details: docs/agent-system/a10-t0113-t0137-readiness-2026-11-16.md und A10-Rückmeldung 2026-11-18.

**Lokaler Preflight:** Branch main, HEAD 63c4550ffe93b38d3c12461d792aca7662215371. Arbeitsbaum bereits stark verändert; Status 243 Zeilen beim Lesen, bestehende Änderungen erhalten. Keine Code-/Workflow-/Ticket-/CP-Änderung. Zielpfade: nur diese neue Datei unter docs/architecture.

**Control-Plane-SHA-256:**

| Datei | Hash |
|---|---|
| AGENTS.md | BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7 |
| docs/agent-system/agent-structure.md | 6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182 |
| docs/agent-system/agent-rights-matrix.md | 111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A |
| docs/agent-system/goals.md | 530F60E7A98A159D5E7F368503E29D9BBC53B825FE5E8F0D44632A52AC9D5DC3 |
| docs/agent-system/ticket-board.md | BA4C4ED902256567464A43C4B0704702612371CD89FF6B39B1E5CAAD36F87A61 |
| docs/agent-system/collaboration-state.md | 70699EFB75D18B421D6CAD8EDB71528FD8B7486563CCC15F5C1F1CA140CD49C7 |
| docs/agent-system/decision-log.md | 999900B76B6AB81B60AE27206D1974527B943FEB135437A1EA7D2159496BACAC |

- [Microsoft: Windows 10 reaching end of support](https://learn.microsoft.com/en-us/lifecycle/announcements/windows-10-end-of-support) — Windows 10 22H2 regulär end of support am 14.10.2025.
- [Microsoft: Windows 10 Extended Security Updates (ESU)](https://learn.microsoft.com/windows/whats-new/enable-extended-security-updates) — ESU ist separat zu prüfen; LTSB/LTSC folgen eigenen Lebenszyklen und sind nicht Teil des allgemeinen ESU-Programms.

### Offizielle Primärquellen

- [SteamPipe: App-/Depot-/Launch- und Buildbereitstellung](https://partner.steamgames.com/doc/sdk/uploading?language=english)
- [Steamworks API: API ist für den Vertrieb nicht zwingend erforderlich](https://partner.steamgames.com/doc/sdk/api?language=english)
- [Steam Overlay: Verhalten bei über Steam gestarteten Anwendungen](https://partner.steamgames.com/doc/features/overlay)
- [Microsoft Edge: PWA-Installationskriterien und Windows-Browserunterstützung](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/webappmanifests)
- [Microsoft Edge: Service Worker und Offline-Caching für PWAs](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/how-to/)
- [Tauri v2: Windows-Installer und WebView2-Installationsoptionen](https://v2.tauri.app/distribute/windows-installer/)
- [Tauri v2: Windows-Voraussetzungen und WebView2](https://tauri.app/start/prerequisites/)
- [Microsoft: WebView2 Evergreen-/Fixed-Version, Speicher- und Updateeigenschaften](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/evergreen-vs-fixed-version)
- [Electron: Paketierung und mitgelieferte Runtime](https://www.electronjs.org/docs/latest/tutorial/tutorial-first-app)
- [Electron: Chromium-Multiprozessmodell](https://www.electronjs.org/docs/latest/tutorial/process-model)
- [Electron: Sicherheitsleitlinien](https://www.electronjs.org/docs/latest/tutorial/security)
- [Electron: Auto-Update-Pfad](https://www.electronjs.org/docs/latest/tutorial/updates)
- [Tauri: Capability-/Permission-Grenzen](https://v2.tauri.app/security/capabilities/)
- [Tauri: signierter Updater](https://v2.tauri.app/plugin/updater/)

**Ausgeführt:** Read-only Repository-Preflight und gezielte Primärquellenrecherche; kein Framework-Build, kein Installer, kein Steam-Konto, kein Upload und kein Gerätetest.
