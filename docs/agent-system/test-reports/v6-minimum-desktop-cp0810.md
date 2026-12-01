# V6 Mindestabnahme – Desktop-Prüfprotokoll

**Basis** main/c4d7961 mit lokalem V6-Diff. **Ausführung** A01 im In-App-Browser, lokale HTTP-Route /prototype/v6/index.html. **Fachbeiträge** A02/A03/A08. **Unabhängige QA** separat auszuweisen. **Testprofil** feste, wiederholbare Übungsfälle.

| Ziel | Sichtbare Prüffolge und Ergebnis |
|---|---|
| M1/M4 | Zwei frische Läufe mit jeweils drei Zyklen Januar bis März. Je Monat Terminpriorität oder Qualitätsprüfung wählen, Monat abschließen, Terminreserve wählen. Beide zeigen drei abgeschlossene Zyklen sowie Ziel, Maßnahme, Zuständigkeit, Plan und Ist. Termintreue Terminpfad Januar/Februar/März 95/100/100 %, Qualitätspfad 85/90/95 %. Januar im Qualitätspfad Plan 90 %, Ist 85 %, Abweichung −5 Prozentpunkte. MASS-2027-01 verweist auf IST-2027-01. Regression weist die Gegenmaßnahmenwirkung gesondert nach. |
| M2 | Zentrale Variante AU-620 auswählen, Tom als abwesend erfassen, unberechtigte Freigabe versuchen, die drei Aufgaben zuweisen, freigeben und abschließen. SPERRE-620 ohne Freigabewirkung, SO-620 für Lina und drei ER-620-Abschlussbelege sichtbar. Dezentrale Variante und ihre abweichenden Freigabezuständigkeiten in der Regression belegt. |
| M3 | Lernbeleg PE-623 öffnet direkt die Weiterbildung. Buchung zeigt 240 Minuten und 180,00 €. Nach Teilnahme TE-623 bleibt nur Materialtransport. Erst KN-623 ergänzt Maßprüfung. Delegation, Rückmeldung und Gegenoptionen laufen in der Regression. |
| M5 | Je Form die unzulässige und zulässige Option gespielt. V6-AG-KAP-01 lehnt 40.000 € ab und erlaubt Vorbereitung mit 50.000 €. V6-EG-REG-01 sperrt zwei Mitglieder und prüft dritte Mitgliedschaft samt drei Erklärungen. V6-KGAA-SATZ-01 verlangt Mitwirkung der Komplementärin. V6-GCKGAA-ORG-01 sperrt die GmbH-Geschäftsführung auf KGaA-Seite und erlaubt den Aufsichtsrat im belegten Sonderfall. Keine Konzern- oder Finanzmutation. |
| M6 | Alle sechs Aufgaben je einmal falsch und richtig beantwortet. Jedes Feedback zeigt eine betriebliche Folge. PE-623 öffnet den passenden Unterfall. Drei WBQ-Teilbereiche und Planungsquerschnitt durch Test belegt. |
| M7 | Die drei Zustände wurden auf der Desktopseite erzeugt. Gemeinsamer Export/Import, Neustart, unveränderte Projektion, Manipulation und Dubletten sind im Integrationsskript belegt. Der Versuch, die Download-Datei in der Browsersteuerung zu übernehmen, endete ohne bestätigten Dateidialog. Desktop-Datei-Restore separat nachzuholen. |

Keine Konsolenfehler im protokollierten Durchlauf. Die Entscheidungen bleiben im lokalen V6-Spielstand und haben keinen Einfluss auf reale Abschlüsse, Zahlungen oder Qualifikationen.

## Annahmen zur späteren Bestätigung

- Start Januar 2027, drei Monatszyklen, pro Monat 160 verfügbare Stunden sowie 20 fällige und geprüfte Aufträge.
- Ausfall einer Fertigungskraft im festen Auftragsfall AU-620. Variante und Nachweise bestimmen Freigabe und Vertretung.
- Kurs im Mai, zwei Einheiten zu je 120 Minuten und 180 € simulierte Kosten. Nur dokumentierter Abschluss erzeugt die interne Kompetenz.
- Rechtsformfälle bleiben getrennte Entscheidungsvorgänge mit festen Sachverhalten. Simulierte Zustände werden lokal exportiert und importiert, ohne Migration der V5-Spielstände.

## SHA-256 der Browserdateien

- index.html BDE64C636DA6D0C5908A2F098E46AF6030728E708D015A1026840BA2771BD3EA
- leadership-cycle.mjs 6E9C3927E53806F717CE800A0499C117C2C109935ADDF930D7476F39F1275444
- leadership-learning.mjs 0C0907EE73DBB5568A33C702522D8162E6374CEEC75925D3C57E19B240D6C6A2
- leadership-run.mjs 57B680E9897B07FCD427E1C850C4833FC8734E76CAD87091F67A517D9C6DFDFD
- leadership-ui.mjs B8F81D0E79EFE4ECC0F16FCE1DAEE4F00EE6B5A1B8D58E2C7B44FF216A9B5D49
- legal-forms.mjs 9F2E97E36A8B6046B02C5A9951634C142CEE83C47BAF193F72F32C5E0DA13672
- organization.mjs 265035F198175037CBA71DD3616C3950AB36F47BE72CF1EA1AD443DB7739741E
- run.css A5DAB2F6DDAFE0C031467019DCABF069319BC58FD94460625D8722F98FBFF580
- v4-run-save.js DC5252006F6305C50074FC56460534AEC3AC1E8FBEE227A41A7C563651E2EFB5
- case-save.mjs 5CDDD7A33D157D326D5562198A88CF6EEDB722E88BD55536BA3364CCAB0FA5A5

## Gerätepaket – Quellabgleich

A01 hat das für den Gerätetest bereitgestellte ZIP gegen den Arbeitsbaum geprüft. Alle zehn Quellhashes sowie der SHA-256 der HTML-Datei stimmen mit dem Manifest im ZIP überein. Die HTML-Datei enthält acht eingebettete JavaScript-Module und keine externe Skriptquelle. Damit ist der verteilte Build dem geprüften Quellstand zugeordnet. Die Ausführung auf physischen Geräten steht aus.

Ergänzung zum Desktop-Restore: Der Import des mit dem aktuellen Exporter erzeugten Prüfstands zeigte „Spielstand wiederhergestellt“ und den gesperrten Beleg V6-GCKGAA-ORG-01. Der native Exportdialog blieb unbelegt. [CP-0811](../checkpoints/CP-0811.md)

Das direkt aus der Paket-HTML geladene Replay-Modul wurde zusätzlich in Node ausgeführt. Es erzeugte aus dem Desktop-Prüfstand dieselbe Projektion wie das unverpackte Modul und exportierte den Spielstand byteidentisch. Dieser Nachweis prüft die tatsächlich eingebettete Programmlogik.
