# Gründerkurs 0.141 · Build und Freigabe

Der Ordner `simulation/` enthält die frühere Spielstruktur. Der aktuelle Einstieg liegt in [build-0.14](../simulation/build-0.14/index.html). Der URL-Pfad und der Port 8414 bleiben zur Spielstandfortführung stabil. Die angezeigte Versionsnummer stammt aus [version.mjs](../simulation/build-0.14/version.mjs). Historische Pfade in bestätigten Checkpoints beziehen sich auf ihren jeweiligen Commit. Ab 0.141 entspricht `prototype/` dem Verzeichnis `simulation/`. Die Agentenprofile liegen unter [agents](../agents/).

## Beide Pakete lokal erzeugen

Unter Windows x64 mit PowerShell 7 und dem .NET-Framework-Compiler das [offizielle Node.js-Archiv](https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip) außerhalb des Quellbaums entpacken. Im Repository ausführen

```powershell
./simulation/build-0.14/package-test-builds.ps1 -Output ../test-0.141 -NodeDistribution ../node-v24.24.0-win-x64
```

Der Paketbau prüft die fest hinterlegten Hashes von Laufzeit und Lizenz. Er baut die Webdateien einmal und übernimmt sie in beide Pakete. Das Windows-Paket startet per GUI-EXE mit dem eingebetteten Kompass-Icon. Das Mobilpaket benötigt einen HTTPS-Server mit dem entpackten Verzeichnis `web/` als Stamm. Der frühere Tauri-Pilot ist ein gesonderter technischer Test.

## Freigabe

Die beiden Plattformseiten erhalten erst nach Nutzerabnahme und Prüfung der hochgeladenen Dateien fest an die geprüfte Version gebundene Downloadlinks. Vorherigen Link und Versionsangabe bei Fehlern beibehalten. Kein automatischer Wechsel auf den neuesten Commit. Eine URL zum Spielen ist separat zu prüfen. Die Nutzerabnahme für 0.141 liegt als PASS vor. Die ZIP-Dateien liegen ausschließlich im getrennten Git-Zweig `test-downloads-0.141` auf Commit `7c946307c3f3d0587cb9f16256836ec3fab69473`. Die öffentlichen, commitgebundenen URLs antworteten ohne Anmeldung mit HTTP 200 und den erwarteten Dateigrößen. Dies ist ein Testdownload, kein finales Spielrelease.

Beim Abnahmetest jede Plattform einzeln mit Testerrechten prüfen. Von der Projektübersicht zur Plattform navigieren, Download starten, Prüfsumme abgleichen, öffnen, Betrieb anlegen, Entscheidung speichern, Browser vollständig schließen und fortsetzen. Zusätzlich einen bestehenden Platz aus 0.14 im selben Profil laden.

## A09 · Kandidat 6e69ca6d

| Plattform | Build | Download mit Testerrechten | Start über Paket | Spielstand |
|---|---|---|---|---|
| Windows x64 | bestanden | bestanden · A09: anonymer HEAD und vollständiger GET, Hash gleich | Nutzer-PASS für Testpaket; unabhängiger EXE-Start noch nicht geprüft · Webstart in Edge bestanden | bestanden · 0.14 → 0.141 in Edge; Paket-Neustart unabhängig noch nicht geprüft |
| Mobil HTTPS | bestanden | bestanden · A09: anonymer HEAD und vollständiger GET, Hash gleich | Nutzer-PASS für Testpaket; unabhängiger Gerätestart noch nicht geprüft | unabhängiger Geräte- und Migrationsbeleg noch nicht geprüft |

Unabhängig belegte Mindestziele 5/8 (62,5 %, vorher 37,5 %, +25 Prozentpunkte). Qualitätsziel Paketabgleich 1/1 (100 %, unverändert). A09 bestätigte das gleiche Manifest und die 82 Webdateien beider Pakete sowie die vollständig abgerufenen öffentlichen ZIPs mit HTTP 200, richtiger Größe und SHA-256. Der Edge-Test mit isoliertem Profil auf demselben Testursprung verwendete zwei getrennte Browserprozesse. Rohdaten und Betriebsansicht stimmten nach Fortsetzen überein. A01 prüfte die Windows-EXE einschließlich x64-GUI und sechs Icon-Ebenen sowie 228 Regressionen. Der Nutzer meldete PASS zum Testpaket. T-0202 bleibt bis zu den getrennten unabhängigen Start- und Gerätebelegen offen.

| ZIP | SHA-256 |
|---|---|
| Gruenderkurs-0.141-Windows-x64.zip | `f9e98477a9c9958d98cc4766a290c39597d4f61de51c3e77af7bb78e5986de4c` |
| Gruenderkurs-0.141-Mobil-HTTPS.zip | `d90a0b7401adadee2d3d7fc967011fb268d1e9faeaabe2cd0ac34c6eae95a917` |
