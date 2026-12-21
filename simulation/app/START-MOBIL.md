# Gründerkurs – Mobil-Testpaket

Interner Testbuild – kein finales Spielrelease

## Direkt auf iPhone und iPad starten

1. ZIP in der Dateien-App entpacken.
2. Im entpackten Ordner **00-GRUENDERKURS-STARTEN.html** antippen und in einem aktuellen Browser öffnen. Auf iPhone und iPad kann dafür „Teilen“ → „In Edge öffnen“ nötig sein.
3. Ein neues Spiel beginnen oder einen Spielstand laden. Beim nächsten Mal dieselbe Startdatei im selben Browser öffnen.

Die Startdatei enthält das Spiel und braucht weder Node.js noch einen Server. Der lokale Dateispeicher ist vom Browser abhängig. Vor einem Browserwechsel oder dem Löschen des Pakets den Spielstand unter „Einstellungen“ exportieren. Spielstände der HTTPS-Version werden nicht automatisch in die lokale Datei übernommen; sie bleiben am bisherigen Ursprung erhalten.

Für einen dauerhaft gleichen Speicherursprung kann der Ordner `web/` weiterhin unverändert über eine vertrauenswürdige HTTPS-Spieladresse bereitgestellt werden. Dies ist ein getrennter Startweg.
