# A03 – T-0136: Entscheidungsvorlage zur V4-Payroll-Abgrenzung

**Status:** Vorlage an A01; keine neue Nutzerentscheidung und keine Implementierungsfreigabe  
**Adressat:** A01 – MASTER_ORCHESTRATOR  
**Goal/Ticket:** MG-002 / SLG-002.2 / T-0136  
**Stand:** 2026-11-19  
**Quellen:** D-0175, D-0176, D-0197; bestehender isolierter T-0069-Adapter

## 1. Bereits bestätigte Annahmen – derzeit nur für T-0069

D-0197 bestätigt das Profil `T0069-FINANCE-SYN-2027-V1` ausschließlich für einen versionierten, isolierten, nicht-postenden T-0069-Testadapter:

- 20,00 € Brutto je abgeschlossener simulierter Arbeitsstunde;
- 12 % synthetischer Arbeitnehmerabzug (`scenario_withholding` im vorhandenen Adapter), getrennt vom
- 20 % synthetischen Arbeitnehmer-Sozialbeitrag und
- 20 % synthetischen Arbeitgeber-Sozialbeitrag;
- 3,00 € je produktiver Maschinenstunde und 850,00 € monatlicher Gemeinkostenpool sind getrennte Produktionskostenannahmen, keine Payroll-Komponenten.

Der vorhandene T-0069-Adapter zieht bei seiner synthetischen Nettoermittlung den Arbeitnehmerabzug und den Arbeitnehmer-Sozialbeitrag getrennt vom Brutto ab; der Arbeitgeberaufwand umfasst Brutto plus Arbeitgeber-Sozialbeitrag. `scenario_withholding` behauptet weder eine gesetzliche Lohnsteuerart noch einen Rechts- oder Marktwert. D-0197 gestattet keine Nutzung dieses Profils in einer operativen V3-/V4-FinanceRuntime und begrenzt die Verwendung ausdrücklich auf den T-0069-Testadapter.

## 2. Nutzerentscheidung, die T-0136-V4 derzeit blockiert

**Soll das D-0197-Testprofil zusätzlich für einen ausdrücklich isolierten V4-Payroll-Baustein mit `analysis_only`/`postingEffect: none` verwendet werden dürfen?**

- **Ja:** A01 dokumentiert eine neue, eng begrenzte Freigabe. Sie gilt nur für den nicht-postenden V4-Testbaustein; keine gesetzliche Lohnabrechnung, keine operative V4-Buchung und keine SAVE-2-Änderung.
- **Nein:** D-0197 bleibt ausschließlich T-0069 vorbehalten. V4-Payroll benötigt eine separate, belegte Parameterquelle oder bleibt `PENDING`.

Eine Zustimmung zu `analysis_only` würde keine Payroll-Cash- oder Abführungsregel freigeben.

## 3. Zahlungs- und Abführungsgrenze

D-0175 verlangt getrennte autorisierte Vollzahlungsevents für Nettoauszahlung und Abführungen. Die D-0197-Vorlage hält fest, dass kein genauer Zahlungs- oder Abführungstermin bestätigt wurde; der T-0069-Adapter erzeugt deshalb keine Payroll-Cash- oder Abführungsevents und lässt die synthetischen Verbindlichkeiten offen.

Für V4 fehlen damit weiterhin bestätigte Termine/Quellen für Nettoentgelt, Arbeitnehmerabzug, Arbeitnehmer-Sozialbeitrag und Arbeitgeber-Sozialbeitrag. Bis diese separat festgelegt und autorisiert sind, darf ein Payroll-Baustein nur getrennte offene Beträge und einen Status `PENDING` ausweisen. Er darf weder Fälligkeitstage ableiten noch Bank-, Cash- oder Abführungsevents erzeugen.

## 4. Fachliche Trennung und Soll-Ist-Beleg

Ein abgegrenzter Payroll-Slice soll mindestens getrennt ausweisen:

| Größe | Beschreibung |
|---|---|
| Brutto | abgeschlossene, quellengebundene Iststunden × 20,00 € im synthetischen Profil |
| Synthetischer AN-Abzug | `scenario_withholding`; eigene, nicht gesetzlich benannte Abzugsposition |
| AN-Sozialbeitrag | separate synthetische Verbindlichkeit |
| Netto | Brutto abzüglich der beiden synthetischen AN-Positionen, falls V4-Nutzung freigegeben ist |
| AG-Sozialbeitrag | zusätzlicher synthetischer Arbeitgeberaufwand und eigene Verbindlichkeit |
| Arbeitgeberkosten | Brutto + AG-Sozialbeitrag; getrennt von Netto und Arbeitgeber-Cash |
| Cash/Abführung | je Position eigener Status und eigener autorisierter Zahlungstermin; derzeit `PENDING`, ohne Events |

Produktionsmaschinenkosten (3,00 €/Stunde) und Gemeinkosten (850,00 €/Monat) bleiben außerhalb dieses Payroll-Slices. Ihre Verwendung erfordert die jeweiligen quellengebundenen Maschinenzeiten bzw. Kostenpool-Umlage.

## 5. Minimale Regressionen nach Freigabe

1. Nur abgeschlossene, quellengebundene Istzeit wird berücksichtigt; Planstunden, offene Arbeit und Inhaberentnahmen bleiben ausgeschlossen.
2. Für denselben Mitarbeiter und Zeitraum werden D-0197-Satzwerte unverändert an den Profilbeleg gebunden; manipulierte Sätze/Profil-ID und doppelte Quellen werden fail-closed abgewiesen.
3. Stunden, Brutto, getrennte AN-Positionen, Netto, AG-Beitrag und Arbeitgeberkosten stimmen centgenau mit dem festgelegten T-0069-Rechenverfahren überein; Summen- und Rundungsgrenzen werden geprüft.
4. Der Soll-Beleg wird gegen denselben Satz genehmigter Iststunden und dieselbe Profilversion gerechnet; Differenzen werden sichtbar ausgegeben, nicht still korrigiert.
5. Ohne Zahlungs-/Abführungsplan bleiben alle Payroll-Verbindlichkeiten offen, Cash unverändert und Zahlungstermine `PENDING`; keine Cash- oder Bankevent-IDs entstehen.
6. Derselbe Payroll-Source-Satz ist idempotent; doppelte Verarbeitung erzeugt weder doppelte Aufwände noch doppelte Verbindlichkeiten.

**Nicht freigegeben:** V4-Runtimeintegration, SAVE-2/Runformatänderung, gesetzliche Payroll- oder Steuerbehandlung, Payroll-Zahlungs-/Abführungstermine, Hauptbuch- oder Jahresabschluss-PASS.
