# V5 O5 – Steuerperioden abgleichen

**Ziel** O5 N2–N4 als vier unabhängige, spielbare Jan–März-Szenarien im durch D-0247 begrenzten Trainingsprofil. **Autor** A03. **Fachreview und unabhängige QA** ausstehend. **Browsernachweis** ausstehend. **Repository** Basis main/7fbd191; Änderungen begrenzt auf quality-vat-Dateien. Keine produktive Mutation oder Veröffentlichungsfreigabe.

Start über quality-vat.html. Je Fall die Belege öffnen und gültige Rechnungen prüfen. Die ungültige Rechnungskopie hat kein Ausstellungsdatum und wird abgewiesen. Dieses Merkmal gilt auch für Kleinbetragsrechnungen nach [§ 33 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__33.html). Die Korrektur braucht zuvor den eigenen Ausgangsrechnungsbeleg. Monatsfreigaben sind aufsteigend möglich. Um den Vortrag zu sehen, alle Monate vor der ersten Zahlung freigeben. Jede Zahlung begleicht genau einen ursprünglichen offenen Monatsbetrag und mindert die Spielbank. Optional folgen Export und Restore im selben Fall.

| Fall | Januar | Februar | März | Referenzkorrektur | Bank nach drei Zahlungen |
|---|---:|---:|---:|---|---:|
| BR Regelbetrieb | 11,40 € | 13,30 € | 19,95 € | BR-KR zu BR-AR-1 im Februar, −1,90 € | 9.955,35 € |
| RE später Rechnungseingang | 19,00 € | 19,00 € | 15,20 € | RE-KR zu RE-AR-2 im März, −3,80 € | 9.946,80 € |
| EM spätere Entgeltminderung | 19,00 € | 13,30 € | 16,15 € | EM-KR zu EM-AR-1 im März, −4,75 € | 9.951,55 € |
| CR Centgrenze | 0,10 € | 0,28 € | 0,39 € | CR-KR zu CR-AR-1 im Februar, −0,01 € | 9.999,23 € |

Bei CR sinkt das Netto von 1,03 € auf 1,01 €. Die Übung rundet den Steuerbetrag je Musterbeleg vor und nach der Minderung auf Cent. Diese Spielkonvention ergibt die Rundungsdifferenz aus 0,20 € ursprünglich minus 0,19 € nach der Minderung. Bei RE liegt die Leistung am 18.01., die Rechnungsstellung am 20.01. und der Eingang am 03.02. Daher entsteht die Vorsteuerbewegung im Februar des Musterfalls. Der Vortrag zeigt den noch unbezahlten Betrag früherer Freigaben. Er ist keine zweite Steuerfestsetzung und wird nicht gegen eine neue Zahllast verrechnet. Späte Zahlungen werden mit ihrem tatsächlichen simulierten Datum gezeigt. Die Übung berechnet dafür keine Säumnisfolgen. Erstattungen, Überschüsse, Jahrestransaktionen und Hauptbuchintegration liegen außerhalb dieser Übung.

**Rechtsbezug, geprüft am 30.11.2026:** Münchner Bestandsbetrieb des V5-Profils, Sollbesteuerung, 19 %, nachgewiesene Vorjahressteuer 12.000 €, keine Dauerfristverlängerung. Daher Monatsperioden. Rechnungsangaben stammen aus vorgeprüften Musterbelegen. § 13 zur Ausgangsperiode, § 15 zum Vorsteuerzugang, § 17 zum wirksamen Minderungszeitpunkt und § 18 zur Monatsperiode und Fälligkeit. Das Ende der März-Frist verschiebt sich vom Samstag 10.04. auf Montag 12.04.2027. [UStG § 13](https://www.gesetze-im-internet.de/ustg_1980/__13.html), [UStG § 15](https://www.gesetze-im-internet.de/ustg_1980/__15.html), [UStG § 17](https://www.gesetze-im-internet.de/ustg_1980/__17.html), [UStG § 18](https://www.gesetze-im-internet.de/ustg_1980/__18.html), [AO § 108](https://www.gesetze-im-internet.de/ao_1977/__108.html), [BayFTG Art. 1](https://www.gesetze-bayern.de/Content/Document/BayFTG-1).

**Reproduktion** `node simulation/legal-tax/quality-vat-regressions.mjs`. Geprüft werden je Szenario die drei Beträge, Korrektur und Referenz, Vortrag, Bankabgang, vollständiger Ausgleich, identisches Replay, fehlende oder unvollständige Belege, doppelte Zahlung und manipulierte Speicherstände. Das bestehende M5-Modul und sein Spielstandformat sind weiterhin separat.
