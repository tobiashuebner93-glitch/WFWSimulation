# Gebündelter Browserlauf für T-0146 und T-0150

A12 verwendet je Prüfung denselben Build auf Desktop, Tablet (768 × 1024) und Smartphone (390 × 844). Im Bericht stehen Commit und Hashes der ausgelieferten HTML-, CSS- und JavaScript-Dateien. Beim Mobilpaket kommt der Hash des Standalone-HTML hinzu.

1. Einen frischen Lauf für die Startansicht und Navigation verwenden. Alle Bereiche öffnen und unerreichbare Aktionen sowie Überlauf erfassen.
2. Auf jedem Viewport dieselben geprüften Ausgangsspielstände für Kataloganfrage, Produktion und offene Rechnung laden. Im Bericht je Spielstand Pfad, SHA-256 und erwarteten Ausgangszustand festhalten. Für den ersten Durchlauf ohne vorhandene Spielstände einmal speichern und diese Dateien für die weiteren Durchläufe wiederverwenden.
3. Angebot bis Käuferentscheidung, Planung bis Abnahme und Rechnung bis Zahlung prüfen. Vor Zahlung speichern, den Eingang beobachten, laden und denselben Zahlungseingang genau einmal erneut beobachten.
4. Je Schritt Viewport, Ausgangsspielstand, tatsächliches Ergebnis, Browserkonsole und PASS/NONPASS dokumentieren. Bei NONPASS den kürzesten Wiederholungsweg und den passenden Spielstand an A01 geben. A09 prüft anschließend die integrierten Nachweise.

Der V4-Beispielrechnungsfall aus T-0136 hat einen eigenen Spielstand und Prüfbericht.
