---
name: wfw-event-accounting
description: Bei Finanzereignissen, verspäteten Eingängen, Fälligkeiten und Monatswechseln die operative Wirkung mit dem Journal abgleichen.
---

# Ereignis und Buchung

A02, A03, A04 · WFWSimulation. AGENTS.md und agents/agent-rights-matrix.md gelten. Ergebnisse an A01.

A02 ermittelt Ereignisfolge, wirksames Datum, Beleg und Mengen. A03 prüft nach bestätigtem Vertrag Konten, Beträge in Cent, offene Posten, Bank und Buchungsanzahl. Vergleiche vor und nach jedem Schritt. Wiederholungen am gültigen Stand prüfen. Eine abgewiesene Wiederholung muss Zustand und Journal erhalten.

Bei Periodenwechsel geplantes und tatsächliches Datum, Rechnungsanker und Fälligkeit prüfen. Abschluss vor und nach dem Folgeereignis vergleichen. A04 prüft Export, Import und Replay einschließlich vollständiger Projektion. A09 erhält die Belege zur unabhängigen Prüfung. Ungeklärte Buchungsregeln an A01 geben.
