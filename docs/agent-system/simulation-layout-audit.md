# Inventur und thematische Struktur von `simulation/`

Stand: 20.12.2026 · Basis `main@30f506c5b8917524eda4ae48a1319544f206b39a` · T-0203.

Die [Pfadkarte](simulation-path-migration.json) enthält für jede der 599 damals getrackten Dateien den alten und den neuen Pfad oder `null` für eine Löschung. Genau 592 Dateien bleiben. Im aktuellen `simulation/` liegen nur `README.md` und `package.json` direkt an der Wurzel; die übrigen Quellen sind thematisch in `app`, `game`, `economy`, `accounting`, `finance`, `legal-tax`, `management`, `operations`, `logistics`, `marketing`, `leadership`, `learning`, `workshop`, `tests`, `test-fixtures` und `desktop` gruppiert. Es gibt keinen Versionsordner. Die SHA-256-Inventur des alten Quellordners fand keine bytegleichen Datei-Dubletten.

## Entfallene Dateien

Die beiden früheren Offline-Paketbuilder `build-iphone-package.mjs` und `build-v3-iphone-package.mjs` sowie die fünf generierten Dateien unter `v3-mobile-package/` waren weder Teil des aktuellen 82-Dateien-Webbuilds noch der aktiven 0.141-Paketpipeline. Die alten HTML-/ZIP-Dateien und das Manifest sind am Basiscommit wieder auffindbar. Die fachlichen und responsiven T-0133-Prüfungen bleiben erhalten; nur deren Assertions gegen das entfernte V3-Paket entfielen. Der frühere Werkstattcode und der Tauri-Pilot bleiben wegen vorhandener Tests beziehungsweise Buildabhängigkeiten erhalten.

## Pfad- und Spielstandvertrag

Die Quelle liegt nun in `simulation/app/`; der Build schreibt sie nach `web/build-0.14/`. Der Windows-Server und das Manifest verwenden weiter `/build-0.14/` auf `127.0.0.1:8414`. Der Inhalt der Speicherplatzimplementierung und die lokalen Speicherschlüssel wurden nicht geändert. Die bereits veröffentlichten 0.141-ZIPs sind unverändert. Ein neu aus dieser Struktur lokal erzeugtes, bislang nicht veröffentlichtes Paket besitzt einen anderen Buildhash, weil die Modulpfade im Paket thematisch heißen.

## Prüfung

- 228/228 aktuelle Kernregressionen PASS.
- Jahres-Smoke des früheren Werkstattmodells und T-0020 PASS.
- Windows- und Mobil-ZIP aus derselben Quelle: je 82 Webdateien, Manifest und Dateihashes PASS; der Tauri-Frontend-Pilot wurde in einer isolierten Kopie erzeugt.
- Ein erster Paketbau hatte vier Verweise auf `web/app/` und bestand deshalb den tatsächlichen Modulimport nicht. Die Emission bildet diese Referenzen jetzt auf `web/build-0.14/` ab. A09 prüfte danach beide ZIPs, Manifest und direkten Modulimport unabhängig mit PASS.
- A01 prüfte in einem isolierten Edge-Profil einen 0.14-Spielstand gegen den neuen lokalen Build am gleichen Browserursprung und Pfad. Rohdaten und Betriebsansicht stimmten nach Schließen und Neustart überein. Dies war kein Test auf einem physischen Mobilgerät.
- Die breite Suite hatte zunächst 12 Fehler unter 692 Tests. A09 reproduzierte neun davon auf `main@30f506c`. Drei neue Pfadfehler wurden korrigiert und gezielt nachgetestet. Zwei der neun alten Fehler betrafen veraltete Cache-Token in `economy/run.html`; die Seite wurde mit dem vorhandenen 34-Modul-Graph-Generator aktualisiert und beide Tests bestanden danach. Der erneute vollständige Lauf ergab **685 PASS und sieben NONPASS**; diese sieben entsprechen den vorbestehenden Fällen in T-0204.

Kein Commit, Push oder neuer öffentlicher Testdownload wurde durch T-0203 ausgelöst. Historische Checkpoints bleiben unverändert.
