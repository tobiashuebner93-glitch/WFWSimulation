---
name: wfw-testbuild-check
description: Bei internen Testpaketen Build, Download, Start und Fortsetzen je Plattform nachvollziehen.
---

# Paketprüfung

A10, A09 · WFWSimulation. AGENTS.md und agents/agent-rights-matrix.md gelten. Ergebnisse an A01.

Prüfe die tatsächliche Paketquelle und den vorgesehenen Startweg. Vergleiche Archivhash, entpackte Dateien, Manifest, Launcher und ausgelieferten Einstieg, soweit vorhanden. Protokolliere je Plattform Download, Paketinhalt, Start und Fortsetzen mit eigenem Ergebnis. Für Fortsetzen einen gültigen Stand speichern, Prozess schließen, neu starten und Fachwerte vergleichen. Nutzerbeleg, Emulation und eigener Gerätetest getrennt ausweisen.

Übergib Buildkennung, Startweg, Profil, Spieltag, Ereigniszahl und fachliche Ausgangswerte an wfw-browser-handoff. Bei abweichender Kennung einen eigenen Prüffall anlegen, auch bei gleicher Versionsanzeige. Fehlende Nachweise bleiben offen.
