# Gründerkurs – Simulationsquellen

Der aktuelle Spieleinstieg liegt unter [app/](app/). [game/](game/) verbindet die Fachmodule zu einem gemeinsamen Betrieb. Der Paketbau kopiert die App-Dateien in das bisherige Ausgabeverzeichnis `web/build-0.14/`. Diese URL und Port 8414 bleiben für bestehende lokale Spielstände stabil. Die Quelldateien liegen nicht mehr in Versionsordnern.

| Bereich | Inhalt |
|---|---|
| [app/](app/) | Hauptmenü, lokale Speicherplätze, Web- und Windows-Paketbau |
| [game/](game/) | Gemeinsamer Spielzustand, Tageslauf und Oberfläche |
| [economy/](economy/) | Makroökonomie, Markt und Preisindizes |
| [accounting/](accounting/) | Buchungen, Kostenstellen und Monatsabschluss |
| [finance/](finance/) | Finanzierung und Investitionsrechnung |
| [legal-tax/](legal-tax/) | Verträge, Recht und Steuerfälle |
| [management/](management/) | Unternehmensführung und Rechtsformen |
| [operations/](operations/) | Produktion, Werkzeuge, Ausstattung und Produkte |
| [logistics/](logistics/) | Beschaffung, Lager und Versand |
| [marketing/](marketing/) | Marktansprache und Vertrieb |
| [leadership/](leadership/) | Führung, Team und Ausbildung |
| [learning/](learning/) | Fragen, Lernereignisse und Prüfung |
| [workshop/](workshop/) | Frühere Werkstattoberfläche als historische Referenz |
| [tests/](tests/) | Fachregressionen, Fixtures und frühere Smoke-Protokolle |
| [desktop/](desktop/) | Getrennter Tauri-Windows-Pilot |

Die [Pfadkarte](../docs/agent-system/simulation-path-migration.json) ordnet jede der 599 vorgefundenen Git-Dateien zu und benennt die sieben entfernten, generierten Altpakete. Historische Nachweise beziehen sich auf die damaligen Git-Commits. Die aktuell veröffentlichten 0.141-Testpakete werden durch diese reine Quellordneränderung nicht ersetzt.

## Prüfen

Im Repository-Stamm:

```powershell
$tests = Get-ChildItem simulation/game/*regressions.mjs,simulation/app/*regressions.mjs | Where-Object Name -ne 'browser-regressions.mjs'
node --test @($tests.FullName)
node simulation/app/build.mjs ../gruenderkurs-web-test
```

Der Webbuild schreibt `manifest.json` und `web/` in ein neues Verzeichnis außerhalb von `simulation/`. Der Paketbau und die Freigabe stehen in der [Bauanleitung](../docs/build-0.141.md). Der frühere Werkstattfall bleibt unter [workshop/](workshop/) als Referenz erreichbar.
