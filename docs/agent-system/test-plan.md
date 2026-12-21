# Testplan – Gründerkurs

Stand: 20.12.2026. Die [Auswertung der alten Berichte](test-report-analysis-2026-12-20.md) begründet die Prioritäten. `PASS`, `NONPASS` und `nicht geprüft` werden je Test, Buildhash und Plattform getrennt erfasst. Tests laufen auf dem tatsächlichen Änderungsstand; alte Berichtstitel sind kein Ersatz für einen neuen Nachweis.

## Muss · höchste Priorität

| Auslöser | Prüfung | Bestehen |
|---|---|---|
| Jede Quelländerung vor Commit | `git diff --check`, Syntax/Import der geänderten Module, gezielte Tests für alle berührten Fachregeln und der aktuelle Kernregressionssatz | Keine neuen Fehler; bekannte Altfehler separat mit Ticket, Baseline und Änderungseinfluss dokumentiert. |
| Änderung an Spielzustand, Tageswechsel, Save oder Import | Gültiger Lauf → speichern → vollständig schließen → laden → gleicher fachlicher Zustand; identischer Replay wirkt einmal; manipulierte ID/Quelle/Version/Datum und widersprüchlicher Replay werden ohne Zustandsänderung abgewiesen | Keine verlorenen oder doppelten Events; sechs Plätze und „Fortsetzen“ bleiben getrennt. |
| Änderung an Auftrag, Produktion oder Finanzwirkung | Auftrag → Arbeitsschritte → Lieferung/Bestellerabnahme → Rechnung → Zahlung; negative Reihenfolge, Storno/Neuplanung, Wochenende/Monatsgrenze sowie centgenauer Ergebnis-/Cash-/Ledgerabgleich | Keine vorzeitige Fertigware, Rechnung oder Zahlung; keine doppelte Buchung; gleiche Werte in Fachansicht und Ledger. |
| Änderung an Oberfläche oder Startweg | Aktueller Browser-Einstieg mit Kernaktion, Fehlermeldung und Zurückweg; keine verdeckte Fachfunktion; bei Paketänderung frischer Paketbau, Manifest-/ZIP-Hash und Start aus entpacktem Paket | Spiel startet tatsächlich; dokumentierter Einstieg führt ohne Entwicklerwerkzeuge zum Menü und zur Entscheidung. |
| Release-/Downloadfreigabe | A09 prüft unabhängig das konkrete ausgelieferte Paket und seine Quellbindung; kritische Befunde werden nach Fix erneut geprüft | Keine ungeklärten Blocker; ungetestete Plattformen werden nicht als PASS ausgewiesen. |

## Soll · mittlere Priorität

| Auslöser | Prüfung | Bestehen |
|---|---|---|
| Gemeinsamer Runtime-/Schnittstellenwechsel | Mehrere Fachmodule mit gleichem Tages-/Monatstakt, Quellen-IDs und Save/Restore gemeinsam durchlaufen | Fachereignisse und Perioden bleiben nach Replay gleich; keine stillen Defaults für unbekannte Quellen. |
| Änderung an Kalender, Markt, Kosten oder Jahresabschluss | Instrumentierter Zwölfmonatslauf mit mindestens positivem und negativem Szenario, Monatsabschlüssen und nachvollziehbarem Fehlerprotokoll | Kein Drift, keine negativen Bestandswerte ohne Regel, keine unbelegten Buchungen. Reine Dokument- oder Iconänderungen lösen ihn nicht aus. |
| Navigation, Layout oder Eingabeverfahren geändert | 390×844, 768×1024 und Desktop; Touch, Tastaturfokus und Rückkehr zum Ausgangsdatensatz | Alle Kernbereiche erreichbar, kein abgeschnittener Pflichtknopf; mindestens ein echter Browserlauf. |
| Testpaket oder Speicherort geändert | Zwei verschiedene Stände in getrennten Slots, Neustart, Überschreiben-Abbruch, beschädigter Stand, Wechsel des Ursprungs | Kein stiller Spielstandverlust; Migration nur mit belegter Regel, sonst klare Grenze und Exportweg. |
| Fachliche Rechts-/Steuerregel geändert | A08/A03 prüfen aktuelle Quelle, Gültigkeitstag, Beispiel und Auswirkungen auf Spieltext, Rechnung und Tests | Gesetzesregel und ausdrücklich synthetische Spielregel getrennt. |

## Kann · niedrige Priorität

| Anlass | Prüfung | Nutzen |
|---|---|---|
| Größere Versions- oder Architekturänderung | Vollständige historische V1–V3-Suite zusätzlich zum aktuellen Gate | Erkennt Nebenwirkungen; die sieben unter T-0204 dokumentierten Altfehler sind getrennt zu bewerten. |
| Gezielte Performancearbeit | Mehrere Jahresläufe, CPU-/RAM-Profile und Vergleich mit gleicher Last/gleichem Gerät | Verbesserungen messbar; nicht nach jeder kleinen UI- oder Dokuänderung nötig. |
| Vor Nutzertest oder nach unscharfer Rückmeldung | Exploratives A12-Browserszenario, Screenshots und physischer Gerätetest | Findet Bedienprobleme, die automatisierte Assertions nicht abdecken. |

## Nachweisformat

Für jeden Lauf: Test-ID, Quelle/Commit und Buildhash, Plattform/Browser, Startzustand/Seed, tatsächlich ausgeführte Schritte, PASS/NONPASS/nicht geprüft, Dauer und Fundstelle. Bei NONPASS zuerst zwischen neuem Produktfehler, vorbestehender Regression, fehlendem Testzugriff und überholter Erwartung unterscheiden. Ein günstiger grüner Test bleibt im Muss-Gate; nur ein teurer, nachweislich stabiler Test darf auf Änderungsauslöser oder Versionsgate rücken.

## Pflege im Review-/Retro-Zyklus

A09 nutzt den [Testplan-Skill](../../.agents/skills/wfw-a09-test-plan/SKILL.md). In jeder nach `AGENTS.md` ausgelösten Retro prüft A09, ob die seit der letzten Planprüfung beobachteten Fehler, Laufzeiten und Auslassungen eine Änderung der Priorität oder Auslöser rechtfertigen. Nach Commit und Push reicht eine Delta-Prüfung; bei jedem 250. CP wird der Zeitraum insgesamt analysiert. A09 meldet A01 den Befund und die vorgeschlagene Änderung samt Nachweis. A01 holt für Änderungen der Muss-/Soll-/Kann-Regeln oder Release-Gates eine Ja/Nein/Gegenvorschlag-Antwort des Nutzers ein. Nach Bestätigung passt A09 den dynamischen Plan an; sonst wird `keine Änderung` dokumentiert. Die Prüfung erzeugt keine zusätzlichen Retro-Läufe und verändert keine eingefrorenen CP/MCP-Dateien.
