# Gründerkurs 0.141 · Build und Freigabe

Der Ordner `simulation/` enthält den thematisch gegliederten Quellstand. Der aktuelle Einstieg liegt in [app](../simulation/app/index.html), die zentrale Versionsnummer in [version.mjs](../simulation/app/version.mjs). Der Paketbau erzeugt weiterhin den URL-Pfad `/build-0.14/` auf Port 8414, damit vorhandene lokale Spielstände im gleichen Browserprofil erreichbar bleiben. Historische Pfade in bestätigten Checkpoints beziehen sich auf ihren jeweiligen Commit. Die Agentenprofile liegen unter [agents](../agents/). Die neuen öffentlichen Testdownloads mit Direktstart liegen auf einem fest benannten Commit; die früheren Pakete bleiben unter ihren alten URLs erreichbar.

## Beide Pakete lokal erzeugen

Unter Windows x64 mit PowerShell 7 und dem .NET-Framework-Compiler das [offizielle Node.js-Archiv](https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip) außerhalb des Quellbaums entpacken. Im Repository ausführen

```powershell
./simulation/app/package-test-builds.ps1 -Output ../test-0.141 -NodeDistribution ../node-v24.24.0-win-x64
```

Der Paketbau prüft die fest hinterlegten Hashes von Laufzeit und Lizenz. Er baut die Webdateien einmal und übernimmt sie in beide Pakete. Das Windows-Paket startet per GUI-EXE mit dem eingebetteten Kompass-Icon. Das Mobilpaket enthält einen direkt im Browser öffnenden HTML-Einstieg; der getrennte HTTPS-Startweg über `web/` bleibt möglich. Der frühere Tauri-Pilot ist ein gesonderter technischer Test.

## Freigabe

Die beiden Plattformseiten verlinken feste, abgenommene Pakete; kein automatischer Wechsel auf den neuesten Commit. Eine URL zum Spielen ist separat zu prüfen. Die alten ZIPs liegen auf Commit `7c946307c3f3d0587cb9f16256836ec3fab69473`, die neuen Direktstart-ZIPs auf `782f776cbb0ec4e758b47d9d82816da9a9063a80` im getrennten Zweig `test-downloads-0.141`. Der Nutzer meldete PASS und gab Commit und Push frei. Dies ist ein öffentlicher Testdownload, kein finales Spielrelease.

Beim Abnahmetest jede Plattform einzeln mit Testerrechten prüfen. Von der Projektübersicht zur Plattform navigieren, Download starten, Prüfsumme abgleichen, öffnen, Betrieb anlegen, Entscheidung speichern, Browser vollständig schließen und fortsetzen. Zusätzlich einen bestehenden Platz aus 0.14 im selben Profil laden.

## Direktstart nach der thematischen Umsortierung

Das neue Mobilpaket enthält im ZIP-Stamm `00-GRUENDERKURS-STARTEN.html`: einen einzelnen eingebetteten Spieleinstieg ohne lokale Laufzeit oder Webserver. Das Windowspaket enthält `00-START-HIER.txt`, die weiterhin enthaltene `Gründerkurs starten.exe` und die eingebettete Laufzeit. Beide stammen aus demselben Webbuild. Die Mobildatei wurde unter Edge lokal auf den Hauptmenüstart geprüft. Der Nutzer meldete PASS für das Paket, ohne im letzten Bericht die Geräte- und Speicherfälle einzeln auszuweisen; diese unabhängigen Nachweise bleiben offen. Ein lokaler Dateistart verwendet einen anderen Speicherursprung als die HTTPS-Fassung. Alte Spielstände werden nicht automatisch übernommen und bleiben unverändert.

A09 prüfte den korrigierten Paketinhalt unabhängig. Die zunächst fehlende, aber im gemeinsamen Manifest genannte `serve.mjs` liegt nun auch im Mobilpaket; ihr Hash stimmt in beiden ZIPs mit dem Manifest überein. Neue Download-Hashes: Mobil `1fd9cf49c0f33aab1db71989eb71663e4ecb387a82c1a706567ebe8953c14ab9`, Windows `3c74bb7ed80ae1f78243a5a874354c62cc9561c712694d41234ff64643d27299` (SHA-256).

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
