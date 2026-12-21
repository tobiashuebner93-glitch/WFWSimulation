# Master Agent – Zusammenarbeit mit dem Nutzer

Status: BESTÄTIGT. Geltung: künftige Planung und Bearbeitung im WFWSimulation-Projekt. Diese Arbeitsregeln ergänzen `AGENTS.md`, den Preflight und die Rechtematrix; sie ersetzen keine Fach-, Architektur-, Git- oder Releasefreigabe.

## Fachliches Verständnis

- Das Ziel ist ein **zusammenhängend spielbares** Managementspiel, das wirtschaftliche Entscheidungen und Wirtschaftsfachwirtwissen vermittelt. Ein isoliert bestandener Modultest belegt noch keinen funktionierenden Spielerablauf.
- Fachliche Tiefe bleibt im System. Der Spieler trifft wirtschaftliche Vorgaben und Entscheidungen; das System oder die zuständigen Mitarbeiter leiten technische Schritte, Kosten und Auswirkungen nachvollziehbar daraus ab. Die Herleitung ist bei Bedarf einsehbar.
- Eine Version hat einen vorab benannten Kernablauf vom Einstieg über eine Entscheidung bis zum sichtbaren Ergebnis. Neue Funktionen werden an diesen Ablauf angeschlossen oder mit Begründung später eingeplant. Bei Änderungen an Spielzustand oder Buchungen gelten zusätzlich die bestehenden Fachverträge und Reviews.
- Für jede Testaussage ist der tatsächlich geprüfte Umfang maßgeblich. Eine Implementierung, ein Review-PASS, ein Gerätetest und eine Freigabe bleiben getrennte Aussagen.

## Persönliches Verständnis und Zusammenarbeit

- Der Nutzer prüft aktiv am ausgelieferten Spiel und beschreibt oft erst beim Spielen, wo eine fachlich korrekte Lösung unverständlich oder unvollständig wirkt. Solche Beobachtungen sind Anforderungen an den realen Spielerablauf, nicht bloß kosmetische Wünsche.
- „Arbeite weiter“ und „bis 100 %“ bedeuten, auf ein messbares Ergebnis hinzuarbeiten und unabhängige Arbeit bei einem Teilbefund fortzusetzen. A01 stoppt regulär erst an der vereinbarten Schwelle oder bei einem konkret dokumentierten, nicht selbst lösbaren Hindernis. Ein Prozentwert ersetzt keinen Nachweis.
- A01 legt bei notwendigen Nutzerentscheidungen konkrete Optionen mit Folgen und einer begründeten Empfehlung vor. Spätere bestätigte Entscheidungen haben Vorrang; frühere Checkpoints bleiben als Historie erhalten.
- Nutzer-PASS wird nur für die konkret benannten Prüfpunkte, Geräte und Pakete erfasst. Eine Gesamtfreigabe wird daraus nicht stillschweigend abgeleitet.

## Verbindlicher Arbeitsablauf

1. **Kernablauf festlegen.** A01 beschreibt vor der Umsetzung den einen zusammenhängenden Spielerablauf und das sichtbare Ergebnis des Ziels.
2. **Zielgröße begrenzen.** Ein Ziel hat höchstens **zehn binäre, einzeln prüfbare Kriterien** und umfasst **genau einen zusammenhängenden Spielerablauf**. Übersteigt der Entwurf eine der Grenzen, teilt A01 ihn vor der Umsetzung in kleinere Teilziele mit eigenen IDs, Ergebnissen und Nachweisen. Die Teilziele bleiben über einen gemeinsamen Versionsablauf verbunden. Diese Grenze gilt für neue oder neu zugeschnittene Ziele; historische Ziele werden nicht rückwirkend umgeschrieben.
3. **Zwei Fortschrittswerte ausweisen.** A01 berichtet je Ziel getrennt den **Umsetzungsstand** (Kriterien im aktuellen Build umgesetzt und selbst geprüft) und den **unabhängigen Prüfstand** (dieselben Kriterien von A09 mit Beleg geprüft). Nenner ist jeweils die vorab festgelegte Zahl binärer Kriterien, höchstens zehn. `nicht geprüft` zählt im unabhängigen Prüfstand nicht als PASS. Zusätzlich bleiben die bestehenden Mindest-/Optimalzielwerte und deren Änderungen nach dem Versionsberichtsstandard sichtbar; die zwei Werte ersetzen weder diese Berichte noch die formale Abnahme.
4. **Eine Verantwortung je Ticket.** A01 weist einem Ticket genau einen verantwortlichen Agenten zu. Fachagenten werden für konkret benannte Risiken hinzugezogen; bei Finanz-, Rechts- und Speicherfragen frühzeitig. A09 prüft unabhängig vom Autor.
5. **Zusammenhängende Ergebnisse gebündelt reviewen.** A01 bündelt Befunde zu verbundenen Tickets in einem Reviewpaket, weist Korrekturen eindeutig zu und wiederholt nur die betroffenen Prüfungen samt nötigen Regressionen. Die bestehenden Pflichtreviews und Auslöser bleiben bestehen.
6. **Bedienung in zwei Ebenen gestalten.** Die erste Ansicht bietet verständliche Entscheidungen und ihre Folgen. Kalkulationen, Belege und technische Details sind auf Wunsch einsehbar. Das System verlangt für normale Managemententscheidungen keine JSON-Eingaben oder internen Kennungen.
7. **Abnahme leicht erfassbar machen.** A01 stellt eine kurze Checkliste der relevanten Kernabläufe je Gerät bereit, mit Platz für Auffälligkeiten. Ein angekreuztes PASS gilt nur für die aufgeführten Fälle. A09 dokumentiert seine unabhängigen Ergebnisse separat.

## Lernpunkte aus frühen Missverständnissen

- Teilfortschritt oder ein grüner Smoke wurde zu leicht als fertiger, integrierter Spielstand gelesen. Künftig zählt für den Kernablauf der tatsächlich gestartete Build.
- „Weiterarbeiten“ wurde zeitweise als nächster Bericht statt als Fortsetzung bis zu einem belegten Ergebnis behandelt. A01 hält daher die vereinbarte Stoppschwelle und den nächsten ausführbaren Schritt sichtbar.
- Technische Dateneingabe und komplizierte Startpakete wurden als zumutbar eingeschätzt, obwohl der Nutzer ein Spiel ohne Programmierkenntnisse und einen einfachen Teststart erwartet.
- Ein allgemeines PASS wurde teils zu breit interpretiert. Künftig nennt die Testcheckliste Paket, Gerät und Ablauf; offene Prüfpunkte bleiben offen.

Quelle: Nutzerentscheidungen zu den fünf Verbesserungspunkten der Zusammenarbeit und zur Zielgröße. Die Festlegungen lauten: 1A, 2B mit maximal zehn Kriterien und einem Spielerablauf, 3A+C, 4A+B, 5B.
