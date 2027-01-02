---
name: wfw-browser-handoff
description: Bei Übergaben von Browserbefunden zwischen A12, A05 und A09 einen beobachteten Zustand reproduzieren.
---

# Browserübergabe

A12, A05, A09 · WFWSimulation. AGENTS.md und agents/agent-rights-matrix.md gelten. Ergebnisse an A01.

Übernimm die Paketidentität aus wfw-testbuild-check. Vergleiche ausgelieferte Dateien und Startweg. Nenne Browser, Profil, Route, Ausgangsstand, Handlung, Soll, Ist und Beleg. Für einen Abzweig den Zustand unmittelbar vor der Entscheidung erfassen. Bei anderer Buildkennung einen getrennten Fall anlegen.

Der Empfänger reproduziert den Ablauf in einem isolierten Profil oder nennt die genaue Grenze. Prüfe sichtbare Meldungen, fehlende oder gesperrte Aktionen und den nächsten zulässigen Schritt. A09 prüft unabhängig. Browser- und Gerätebelege getrennt führen.

## Testumgebung vor dem Start

Prüfe Port, Serverantwort und ausgelieferte Dateien. Reserviere einen eigenen Port und ein isoliertes Profil pro Fall. Bei Neustart das Prozessende abwarten und dasselbe Profil weiterverwenden. Vor einer Spielaktion prüfen, ob der erwartete Bildschirm sichtbar ist. Protokolliere den letzten erfolgreichen Schritt und unterscheide Steuerungsabbruch, Prüferfehler und Spielabweichung. Bei einem Abbruch ohne Spielprüfung bleibt das Ergebnis offen. Prüfe mit dem gleichen Paket erneut und belege den tatsächlichen Fehler. Ein Timeout allein belegt keinen Portkonflikt.
