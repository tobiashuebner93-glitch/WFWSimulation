# A01 – T-0137 Windows-CI-Pilot eingerichtet (CP-0700)

**Status:** CI-/Tauri-Gerüst lokal angelegt; erster Windows-Runnerlauf noch ausstehend  
**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Goal/Ticket:** MG-002 / SLG-002.6 / T-0137  
**Datum:** 2026-11-18  
**Autor:** A01 – MASTER_ORCHESTRATOR  
**Mitwirkende:** A10 Readinessbefund, A11 Tauri-Plattformvorschlag, Nutzerentscheidung D-0232  
**Fachreview:** nicht ausgeführt  
**Unabhängige QA:** nicht ausgeführt  
**Browser-/Gerätetest:** nicht ausgeführt  
**Vorgänger:** CP-0699  
**Branch / HEAD:** `main` / `63c4550ffe93b38d3c12461d792aca7662215371`; `main...origin/main` beim Preflight. Arbeitsbaum bereits breit verändert (250 Statuszeilen); alle vorhandenen Änderungen blieben erhalten.

## Auftrag und Entscheidung

Der Nutzer bestätigte am 18.11.2026 Tauri mit WebView2 Evergreen, Windows 11 x64 primär und Windows 10 22H2 nur als optionalen Kompatibilitätstest (D-0232). Auf die Rückfrage zum fehlenden lokalen Rust/MSVC-Toolchain empfahl A01 langfristig Windows CI für reproduzierbare Builds; der Nutzer beauftragte daraufhin die Einrichtung von Windows CI. Es wurden keine lokalen Buildwerkzeuge installiert.

## Umsetzung

- Neue minimale Rust-/Tauri-Hülle unter `prototype/desktop/`, mit Tauri 2.12.6, Tauri CLI 2.12.4 und Rust 1.90.0 als versionierten Toolchainankern. Der Runner erzeugt Cargo.lock und legt es zusammen mit dem Executable als Artifact ab; der Lock muss nach dem ersten CI-Lauf geprüft und ins Repository übernommen werden, bevor transitive Abhängigkeiten als vollständig fixiert gelten.
- `prepare-frontend.mjs` sammelt nur die statische V3-Startseite und deren rekursiv importierte Runtime-Module in einen generierten, ignorierten `dist/`-Ordner. Der Tauri-Fensterpfad ist `v3/run.html`; andere Prototypdateien, Tests und Dokumente werden nicht in dieses Frontend kopiert.
- `.github/workflows/tauri-windows-pilot.yml` baut unter `windows-2022` ein x64-Test-Executable. Manuell, bei PRs und bei passenden Änderungen auf `main` auslösbar. Das Artifact wird 14 Tage gespeichert.
- Der Build verwendet `--no-bundle`: kein MSI/Installer, kein SteamPipe-Upload, keine Veröffentlichung. Das Test-Executable ist nur ein Pilotartefakt und keine Release-/Supportfreigabe.
- `.gitignore` schließt den generierten Frontend-Ordner und Rust-Buildausgaben aus.

## Verifikation und Grenzen

PASS: Frontend-Stager-Syntaxprüfung; Stagerlauf sammelte 32 Module sowie `run.html` und `run.css`; Tauri-Konfiguration und Cargo-/Rust-TOML syntaktisch geparst; `git diff --check` Exit 0 ohne Whitespacefehler. Es gab Zeilenendenhinweise für bereits veränderte Dateien.

Nicht ausgeführt: Windows-Rust-Build, GitHub-Actions-Runner, Artifact-Download/-Start, RAM-/CPU-Vergleich, Win11-Gerätetest, optionaler Win10-Test, MSI-/Installerpaket oder Steam. Die lokale Umgebung stellt weder `cargo` noch `npm` oder einen Workflow-YAML-Linter bereit. Ein YAML-Paketparser war in Python ebenfalls nicht installiert; der Workflow wurde deshalb in diesem Lauf nicht maschinell geparst.

Die tatsächliche Ausführung setzt voraus, dass diese Workflowänderungen in einen GitHub-Commit gelangen und GitHub Actions für das Repository aktiviert ist. Rust-Toolchain und direkte Tauri-Versionen sind gepinnt; transitive Abhängigkeiten sind bis zur Übernahme des vom Runner erzeugten Cargo.lock noch nicht repositoryseitig fixiert. Der Build wurde nicht gestartet und es gab keinen Commit oder Push.

## Geänderte Dateien

- `.github/workflows/tauri-windows-pilot.yml`
- `.gitignore`
- `prototype/desktop/Cargo.toml`
- `prototype/desktop/build.rs`
- `prototype/desktop/prepare-frontend.mjs`
- `prototype/desktop/rust-toolchain.toml`
- `prototype/desktop/src/main.rs`
- `prototype/desktop/tauri.conf.json`
- `docs/architecture/a01-t0137-windows-ci-bootstrap-cp0700.md`
- `docs/agent-system/ticket-board.md`
- `docs/agent-system/collaboration-state.md`
- `docs/agent-system/checkpoints/CP-0700.md`

## Autorisierungsgrenzen

- Desktop-Hülle/CI-Pilot: durch D-0232 entschieden; keine Installer- oder Releasefreigabe.
- Domain-/Finanzereignisse: nicht betroffen.
- Persistenz/Schema: nicht betroffen.
- Finanzmutation: nicht betroffen.
- Release/Steam: nicht freigegeben.

## Preflight-Digest

SHA-256:

| Datei | Hash |
|---|---|
| `AGENTS.md` | `BD9FCB3DE9082E716E2DB0D5B59F824B43B8E1007FDB2BA759DDC591A83A45F7` |
| `docs/agent-system/agent-structure.md` | `6AEC63F774DD47A4396249B006F40843A4C65F53484AD5CB0BAD27EE34688182` |
| `docs/agent-system/agent-rights-matrix.md` | `111373DC950C41DD4191B62A36CACAB730A2E8E34BE757AB55D83D608CC7650A` |
| `docs/agent-system/goals.md` | `530F60E7A98A159D5E7F368503E29D9BBC53B825FE5E8F0D44632A52AC9D5DC3` |
| `docs/agent-system/ticket-board.md` | `143B7032E81D8C3DCCB1E87D50FF20B1A0EE71A5C788A032AE8E493B203995E3` |
| `docs/agent-system/collaboration-state.md` | `9BE08F8C436D442B6815019354D3790F0126161F016C8DD8897035AE7862AFF5` |
| `docs/agent-system/decision-log.md` | `71B61E6891FF6C6AE2BE16449C043C48F399DB90ED906BC0796F91D44C83A7F4` |

