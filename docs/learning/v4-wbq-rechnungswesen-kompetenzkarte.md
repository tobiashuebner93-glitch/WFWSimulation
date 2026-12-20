# V4-M1 – Kompetenzkarte für WBQ-Rechnungswesen

**Quellenabgleich:** 27.11.2026. **Bezug:** T-0136, V4-M1 und [übergreifende Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md).

Die fünf öffentlich nachprüfbaren Rahmenpunkte 2.1–2.5 bilden den Nenner dieser Karte. Der IHK-Rahmenstoffplan und die IHK-Prüfungsstruktur bestätigen dieselbe Einteilung. § 4 Abs. 2 WFachwPrV ergänzt den Kompetenzauftrag: dokumentieren, Entscheidungen unterstützen, kontrollieren und aus betrieblichen Zahlen eine begründete Aussage ableiten. Die Spielziele unten sind eigene Ableitungen.

- [§ 4 Abs. 2 WFachwPrV, amtliche Fassung](https://www.gesetze-im-internet.de/wfachwprv/__4.html)
- [Öffentlicher IHK-Rahmenstoffplan, Abschnitt 2](https://www.ihk.de/blueprint/servlet/lipihk24/bridge/5374616/em/document?docId=SW5mb1ZTVEc%3D&eventId=11794)
- [IHK, Strukturierung der WBQ-Prüfung](https://www.ihk.de/blueprint/servlet/resource/blob/2278752/0e1cb2ab1f9d0cf183d19ba6282b4b3b/wirtschaftsfachwirt-data.pdf)
- [DIHK, Rahmenplan mit Lernzielen, Ausgabe 2026](https://www.dihk-verlag.de/wirtschaftsbezogene_qualifikationen_286435.html)

| Rahmenpunkt und Kompetenz | Spielhandlung | Sichtbare Wirkung | Lernhilfe im Werkstattauftrag | Regression |
|---|---|---|---|---|
| **2.1 · Grundlagen.** Dokumentation, Kalkulation und Kontrolle am selben Geschäftsvorfall unterscheiden. | Wareneingang erfassen, Rechnung übernehmen, separat bezahlen. | Der Zugang verändert die Menge, die Rechnung erzeugt die Verbindlichkeit, die Zahlung vermindert Bank und Verbindlichkeit. | `rw-bookkeeping`, `rw-cash-vs-profit`. [Bestand und Zahlung unterscheiden](../../simulation/v4/accounting-case.html#wbq-21). | `v4-wbq-m1-regressions.mjs`, 2.1 |
| **2.2 · Finanzbuchhaltung.** Belege und Buchungssätze nachvollziehen und ihre Auswirkung auf Bilanz und Ergebnis erklären. | Nach Versand fakturieren, pünktliche Zahlung oder Vollausfall bis zum Abschluss verfolgen. | Rechnung erzeugt eine Forderung. Zahlung oder Ausfall löst sie über unterschiedliche Buchungen auf. Gesamt-Soll und Gesamt-Haben sowie beide Bilanzseiten stimmen im Fall ab. | `rw-balance-sheet`, `rw-income-statement`, `rw-bookkeeping`. [Buchungen erklären](../../simulation/v4/accounting-case.html#wbq-22). | `v4-wbq-m1-regressions.mjs`, 2.2 sowie `v4-accounting-order-save-regressions.mjs` |
| **2.3 · Kostenrechnung.** Kostenart, Kostenstelle und Kostenträger unterscheiden und eine Umlage anwenden. | Werkstattkosten, Minutenanteile und Auftragsanteil vorgeben. Material entnehmen, Fertigware herstellen und versenden. | BAB verteilt den Pool. Material und zurechenbare Fertigungskosten gehen zunächst ins Los und beim Versand in die Kosten des Umsatzes. | `rw-cost-types`, `rw-overhead-allocation`, `rw-cost-center`, `rw-cost-object`. [Umlage nachrechnen](../../simulation/v4/accounting-case.html#wbq-23). | `v4-wbq-m1-regressions.mjs`, 2.3 |
| **2.4 · Zahlen auswerten.** Ergebnis, Liquidität und offene Forderungen zusammen beurteilen. | Nach derselben Rechnung den Januarabschluss in Zahlungs- und Ausfallvariante vergleichen und Bank- und Ergebnisbelege aufklappen. | Der Januar-Gewinn ist gleich, die Liquidität und die offenen Forderungen unterscheiden sich durch die Kundenzahlung. Die Februar-Korrektur ist separat sichtbar. | `rw-cash-flow`, `rw-cash-vs-profit`. [Liquidität und Ergebnis beurteilen](../../simulation/v4/accounting-case.html#wbq-24). | `v4-wbq-m1-regressions.mjs`, 2.4 |
| **2.5 · Planungsrechnung.** Vergleichsbasis festlegen, Abweichung berechnen und Ursache anhand der Belege erklären. | Plan-/Ist-Aufgaben A und B beantworten. | Richtige Aussagen zu Vorzeichen, Centbetrag, Vergleichsbasis und Ursache ergeben je Fall vier Bewertungspunkte. | `rw-budget-variance`. [Plan-/Ist-Fälle lösen](../../simulation/v4/accounting-case.html#wbq-25). | `v4-wbq-m1-regressions.mjs`, 2.5 |

## Abgrenzung am 27.11.2026

- Die Ausgabe 2026 mit detaillierten Lernzielen wird vom DIHK angeboten. A08 prüfte auch die öffentliche Leseprobe. Sie enthält ein Inhaltsverzeichnis und eine Stundenempfehlung, aber keine Feingliederung für Rechnungswesen. Der Abgleich deckt alle fünf öffentlich belegbaren Rahmenpunkte ab. Die kostenpflichtige Detailausgabe und historische Originalprüfungsaufgaben wurden nicht ausgewertet.
- Die Karten zeigen repräsentative, selbst entwickelte Spielhandlungen. Weitere Unterthemen wie Abschreibungs-/Bewertungsvarianten, eine vollständige Kennzahlenanalyse und Mehrperiodenplanung sind hier nicht als V4-Umsetzung abgenommen.
- Die Werkstattübung nutzt feste Szenariobelege und SimTAX. Sie bleibt von operativer Buchführung und steuerlicher Behandlung sowie den gesonderten WBQ- und HQ-Bereichen abgegrenzt.

Lokaler Prüfbefehl: `node prototype/v4/v4-wbq-m1-regressions.mjs`.
