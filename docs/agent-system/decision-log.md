# Decision Log – WFWSimulation

## D-0001 – Agent Control Plane

Status: PROPOSED

Die Agentenstruktur, Goals, Tickets, Worklogs und Checkpoints werden zentral im Repository dokumentiert.

Jeder Agent einschließlich A01 muss den Preflight durchführen.

---

## D-0002 – Checkpoint-Regel

Status: PROPOSED

Nach maximal drei eigenständigen Agentenarbeiten ist ein dauerhafter Checkpoint verpflichtend.

Bei kritischen Ereignissen erfolgt der Checkpoint sofort.

---

## D-0003 – OpenTycoonOS

Status: PROPOSED

OpenTycoonOS wird zunächst nur als Referenz betrachtet.

Keine Kernabhängigkeit.

---

## D-0004 – Accounting

Status: PROPOSED

Accounting ist die fachliche Autorität für Journal, Ledger und finanzielle Auswertungen.

---

## D-0005 – AI State Mutation

Status: PROPOSED

AI darf lesen, analysieren und Commands vorschlagen.

AI darf kritischen autoritativen State nicht direkt verändern.

---

## D-0006 – Simulation / Accounting

Status: PROPOSED

Simulation und Accounting werden als getrennte fachliche Verantwortungsbereiche behandelt.

---

## D-0007 – Industry Modules

Status: PROPOSED

Branchenlogik wird vom allgemeinen Business-Simulationskern getrennt.

---

## D-0008 – Learning / Exam

Status: PROPOSED

Learning und Exam werden als getrennte Domänen geführt.

---

## D-0009 – Determinismus

Status: PROPOSED

Simulationen sollen durch Seed, Commands, Regelversionen und Modulversionen reproduzierbar sein.

---

## D-0010 – Verbindliche Produktentscheidungen Maschinenbau-MVP

Status: APPROVED (Nutzerentscheidung; keine Architekturfreigabe)
Quelle: Nutzerauftrag vom 2026-09-26, nach A11-Konsolidierung
Bezug: MG-000 / SLG-000.2

Für die erste Fassung des operativen Maschinenbau-MVP gilt:

- Auftragsabwicklung erfolgt vollständig. Teilfertigung, Teillieferung, Teilrechnung und Teilzahlung sind nicht Teil von V1; spätere Erweiterung bleibt vorgesehen.
- Ein Betriebsabrechnungsbogen (BAB) gehört zu V1. Statische Werte und vereinfachte Kostenverteilung sind zulässig. Spätere Versionen können Kosten genauer berechnen und Kosten, Gewinn, Provision sowie weitere unternehmenssteuerungs- und IHK-relevante Größen ergänzen.
- Rechnungen und Buchhaltung stellen Beträge differenziert dar; ein einziger Gesamtbetrag genügt nicht.
- Forderungen und Verbindlichkeiten entstehen gemäß vertraglicher Vereinbarung. Kaufverträge können mehrere Zahlungsoptionen unterstützen. Zahlungsziele, Vorschüsse und Nachzahlungen sind langfristig vorgesehen; V1 darf die für den MVP erforderlichen Vertragsvarianten begrenzen, muss Erweiterbarkeit ermöglichen.
- Das Startunternehmen hat gemieteten Raum, eine Maschine, drei Mitarbeiter und 50.000 Euro Startbudget. Weitere notwendige Startparameter bestimmen A02 und A03 fachlich.
- Das langfristige Ziel umfasst prüfungsrelevante Bereiche für Wirtschaftsfachwirt IHK und später Betriebswirt IHK. IHK-Lernmodule und Prüfungssimulation gehören nicht zum operativen Maschinenbau-MVP, sollen architektonisch später integrierbar bleiben.
- A04 darf das fachliche und technische Datenmodell einschließlich Entitäten, Beziehungen, Status, Feldern, Constraints und Persistenzmodell konkretisieren. Dabei müssen die fachlichen Vorgaben von A02 (Simulation), A03 (Accounting/Finance) und A11 (Architektur/Systemgrenzen) berücksichtigt werden. Offene Produktentscheidungen dürfen nicht stillschweigend verändert werden.

Diese Nutzerentscheidung legt Produktumfang und fachliche Leitplanken fest. Sie genehmigt weder Architektur V0.2 noch ADR-001 bis ADR-008 und entscheidet keine weiterhin offenen Finanz-, Steuer-, Zeit- oder Prozessdetails.
---

## D-0011 – Nutzerbestätigter V1-Arbeitskalender

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerbestätigung „übernehmen“ vom 2026-10-25 zur A01-Entscheidungsvorlage T-0008
Bezug: MG-000 / SLG-000.2 / D-0010 / CP-0032

Für V1 gelten Montag bis Freitag als Arbeitstage. Die nominelle Wochenkapazität von 40 Stunden je Beschäftigtem wird gleichmäßig mit 8 Stunden je Arbeitstag aufgelöst; die CNC-Kapazität von 40 operativen Stunden je Woche wird ebenfalls mit 8 Stunden je Arbeitstag aufgelöst. Samstag und Sonntag sind arbeitsfrei. Gesetzliche Feiertage werden in V1 mangels festgelegten Unternehmensstandorts nicht berücksichtigt. Ein auf ein Wochenende fallender Termin wird auf den nächsten Arbeitstag verschoben. Die F3-Frist umfasst fünf Arbeitstage ab dem Tag nach vollständiger Lieferung; der Liefertag zählt nicht.

Diese Entscheidung bestimmt den V1-Arbeitskalender. Sie legt weder einen Unternehmensstandort noch eine Feiertagsliste fest und entscheidet nicht die noch offenen Anker und Tageszählungsregeln für vertragliche 14-/30-Tage-Zahlungsziele. Sie ändert D-0010 nicht und genehmigt weder Architektur noch Implementierung.
---

## D-0012 – Verbindliches Kommunikationsrouting

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerauftrag vom 2026-10-25
Bezug: MG-000 / SLG-000.1 / T-0001

Alle Agentenantworten und Rückfragen werden an A01 – MASTER_ORCHESTRATOR adressiert. Fachagenten richten Rückfragen nicht direkt an den Nutzer. A01 bündelt notwendige Rückfragen und stellt sie dem Nutzer gesammelt. Aus jeder Antwort, die keine weitere Nutzerklärung erfordert, leitet A01 den nächsten nötigen Auftrag ab und erstellt ihn mit ausdrücklich benanntem Adressaten, Goal-/Ticketbezug, Aufgabe und erwartetem Ergebnis. Ist kein weiterer Arbeitsschritt erforderlich, dokumentiert A01 den Abschluss statt einen künstlichen Auftrag anzulegen. Abhängige Folgeaufträge warten auf erforderliche Nutzerantworten; unabhängige Arbeit darf fortgesetzt werden.

---

## D-0013 – Fristanker für Kundenforderungen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / CP-0035

Für Kundenforderungen gilt als maßgeblicher Fristanker der spätere Zeitpunkt aus Rechnung und Leistungsereignis. Maßgebliches Leistungsereignis ist die tatsächliche Leistung; besteht die Leistung nur aus Lieferung, gilt das Lieferdatum. Der Nutzer hat ergänzend festgelegt: „Die Abnahme ist Bedingung für das Wirksamwerden, wird jedoch nicht berücksichtigt, sofern kein rechtlicher Anspruch geltend gemacht werden soll. dieser wird also nur bei einem Ereignis bzw. bei einer Lernkarte berücksichtigt.“ Diese Festlegung betrifft ausschließlich Kundenforderungen und entscheidet weder Fristanker noch Zähltage für Lieferantenverbindlichkeiten.

---

## D-0014 – Fristanker für Lieferantenverbindlichkeiten in V1

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / D-0013

Für V1 gilt bei pünktlicher Lieferung das Rechnungsdatum als Fristanker für Lieferantenverbindlichkeiten. Eine spätere Vertragsausgestaltung kann je nach Vereinbarung einen anderen Anker, darunter das Wareneingangsdatum, bestimmen. Für die V1-Ausgangsannahme pünktlicher Lieferungen wird das Rechnungsdatum verwendet. Diese Entscheidung bestimmt weder, ob das Zahlungsziel in Kalender- oder Arbeitstagen gezählt wird, noch ob der Ankertag mitzählt oder ob 14 oder 30 Tage gelten.

---

## D-0015 – Kalenderzählung für Kunden-Zahlungsziele

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / D-0013

Für Kundenforderungen werden die vereinbarten 14-/30-Tage-Zahlungsziele in V1 als Kalendertage gezählt. D-0011s Wochenendverschiebung auf den nächsten Arbeitstag bleibt für einen berechneten Wochenendtermin maßgeblich. Diese Entscheidung betrifft nicht die Zählweise für Lieferantenverbindlichkeiten und legt nicht fest, ob der Ankertag mitzählt oder Tag 1 am Folgetag beginnt.

---

## D-0016 – Kalenderzählung für Lieferanten-Zahlungsziele

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / D-0014 / D-0015

Für Lieferantenverbindlichkeiten werden die vereinbarten 14-/30-Tage-Zahlungsziele in V1 als Kalendertage gezählt. D-0011s Wochenendverschiebung auf den nächsten Arbeitstag gilt für einen berechneten Wochenendtermin. Diese Entscheidung legt nicht fest, ob der Ankertag mitzählt oder Tag 1 am Folgetag beginnt.

---

## D-0017 – Ankertag ist Tag 1 bei Zahlungszielen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0013 bis D-0016

Für Kundenforderungen und Lieferantenverbindlichkeiten gilt der jeweilige Ankertag als Tag 1 des vereinbarten Zahlungsziels. Die Zahlungsziele werden gemäß D-0015 und D-0016 in Kalendertagen gezählt. Der daraus berechnete Wochenendtermin wird gemäß D-0011 auf den nächsten Arbeitstag verschoben; Feiertage bleiben in V1 unberücksichtigt. Für ein Ziel von N Tagen ergibt sich damit zunächst Ankerdatum + (N−1) Kalendertage, vor einer etwaigen Wochenendverschiebung.

---

## D-0018 – AGB-Zahlungsziel für Kundenforderungen in V1

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0013 / D-0015 / D-0017

Für Kundenforderungen gilt in V1 gemäß AGB ein Zahlungsziel von 14 Kalendertagen. Einzelvereinbarungen mit Kunden sind möglich und können dem Spieler bei kundenspezifischen Sonderwünschen die Möglichkeit höherer Margen eröffnen. Die konkrete abweichende Zahlungsfrist und eine etwaige Margenformel sind damit nicht festgelegt. Fristanker, Ankertagszählung und Wochenendverschiebung richten sich nach D-0013, D-0017 und D-0011.

---

## D-0019 – Zahlungsziel für individuelle Kundenvereinbarungen in V1

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0018 / D-0013 / D-0015 / D-0017

Die konkrete V1-Alternative zum AGB-Standardziel von 14 Kalendertagen ist bei individueller Kundenvereinbarung ein Zahlungsziel von 30 Kalendertagen. Der Ankertag zählt gemäß D-0017 als Tag 1; Fristanker und Wochenendverschiebung richten sich nach D-0013 und D-0011. Eine Margenformel oder automatische Margenerhöhung ist damit nicht festgelegt.

---

## D-0020 – Standardzahlungsziel für Lieferantenverbindlichkeiten in V1

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0014 / D-0016 / D-0017 / D-0011

Für Lieferantenverbindlichkeiten gilt in V1 standardmäßig ein Zahlungsziel von 30 Kalendertagen. Abweichungen sind in Ereignissen oder Dauerverträgen möglich. Bei der V1-Ausgangsannahme pünktlicher Lieferungen gilt gemäß D-0014 das Rechnungsdatum als Fristanker. Der Ankertag zählt gemäß D-0017 als Tag 1; Wochenendtermine werden gemäß D-0011 auf den nächsten Arbeitstag verschoben. Konkrete abweichende Konditionen sind nicht festgelegt.

---

## D-0021 – Spielerwahl bei fälligen eigenen Verbindlichkeiten und Dispositionskredit

Status: APPROVED (Nutzerentscheidung; Zinssatzreferenz teilweise offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0020

Wenn eigene Rechnungen zur Zahlung anstehen, soll der Spieler auswählen, welche Rechnungen zuerst bezahlt werden. Als weitere Option wird die Nutzung eines Dispositionskredits angeboten. Der Zinssatz des Dispositionskredits liegt 8 Basispunkte über dem durchschnittlichen Zinssatz; Bezugsgröße und Ermittlung dieses Durchschnittszinssatzes sind noch offen. Regeln für Kredite, Maximalverschuldung und Insolvenz müssen separat geprüft werden. Diese Entscheidung legt weder Kreditrahmen noch automatische Nutzung, Zahlungs-/Tilgungsregeln oder Insolvenzfolgen fest.

---

## D-0022 – Jährliche individuelle Bankverzinsung und Unternehmensaufschlag

Status: APPROVED (Nutzerentscheidung; Dispositionskreditzins durch D-0023 präzisiert)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021

Zu Spielbeginn und danach einmal jährlich wird mit der Bank ein individueller Zinssatz vereinbart. Dieser basiert auf dem EZB-Zinssatz zuzüglich eines individuellen Aufschlags, der sich nach Eigenkapitalquote, Bilanzsumme und Zahlungsmoral des Unternehmens richtet. Als Mittelwert gilt EZB-Zinssatz + 3 Prozentpunkte; der individuelle Aufschlag liegt je nach Unternehmensbewertung zwischen 0,5 und 5,5 Prozentpunkten über dem EZB-Zinssatz. Welcher konkrete EZB-Referenzsatz und welche Bewertungsformel gelten, sind nicht festgelegt.

---

## D-0023 – Dispositionskreditzins relativ zum individuellen Unternehmenszinssatz

Status: APPROVED (Nutzerklarstellung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021 / D-0022

Der Zinssatz des Dispositionskredits liegt 8 % über dem individuell vereinbarten Unternehmenszinssatz aus D-0022. Diese Klarstellung präzisiert und ersetzt die zuvor in D-0021 genannte Angabe „8 Basispunkte über dem durchschnittlichen Zinssatz“. Sie legt keinen Kreditrahmen oder weitere Kredit-, Tilgungs-, Maximalverschuldungs- oder Insolvenzregeln fest.

---

## D-0024 – Wöchentlicher Retry bei fehlgeschlagener eigener Zahlung

Status: APPROVED (Nutzerentscheidung; Ende/Anzahl der Wiederholungen offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021

Nach einem fehlgeschlagenen Zahlversuch für eine eigene Verbindlichkeit erfolgt ein weiterer Zahlungsversuch nach einer Woche. Anzahl, Ende und genauer Bezugspunkt der wiederholten Wochenfrist sind noch offen. Der Versuch bleibt ein Vollzahlungsversuch mit den bestehenden Liquiditätsregeln; es wird keine Teilzahlung oder negative Liquidität abgeleitet.

---

## D-0025 – Niederlage nach acht fehlgeschlagenen Zahlversuchen

Status: APPROVED (Nutzerentscheidung; Zählbeginn offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0024

Nach achtmaligem Scheitern gilt das Spiel als verloren. Ob der erste fehlgeschlagene Fälligkeitsversuch bereits zu diesen acht Versuchen zählt oder acht Wiederholungen nach dem ersten Fehlschlag gemeint sind, ist noch zu klären.

---

## D-0026 – Acht Retry-Fehlschläge nach dem ersten Fehlversuch

Status: APPROVED (Nutzerklarstellung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0024 / D-0025

Die acht Fehlschläge aus D-0025 sind acht Wiederholungsversuche nach dem ersten fehlgeschlagenen Fälligkeitsversuch. Der erste Fehlschlag zählt nicht zu den acht Wiederholungen. Die Wiederholungsversuche liegen gemäß D-0024 jeweils eine Woche auseinander; nach dem achten fehlgeschlagenen Wiederholungsversuch gilt das Spiel als verloren.

---

## D-0027 – Erste Zahlungserinnerung nach zehn Kalendertagen

Status: APPROVED (Nutzerentscheidung; weitere Mahnstufen offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0024 bis D-0026

Die erste Zahlungserinnerung für eine eigene, nicht bezahlte Verbindlichkeit wird zehn Kalendertage nach dem ersten fehlgeschlagenen Zahlversuch ausgelöst. Weitere Mahnfristen, Schwellen und Wirkungen sind nicht festgelegt.

---

## D-0028 – Formelle Mahnung 14 Kalendertage nach Zahlungserinnerung

Status: APPROVED (Nutzerentscheidung; Spielregel, keine behauptete gesetzliche Frist)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0027

Die formelle Mahnung wird 14 Kalendertage nach der ersten Zahlungserinnerung ausgelöst, sofern die eigene Verbindlichkeit bis dahin nicht bezahlt ist. Dies ist eine V1-Spielregel. § 286 BGB schreibt keinen festen 14-Tage-Abstand zwischen Erinnerung und Mahnung vor. Weitere Eskalationsfristen und finanzielle Wirkungen bleiben offen.

---

## D-0029 – Keine Eskalation bis Pfändung oder Liquidation in V1

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0027 / D-0028

Nach der formellen Mahnung gibt es in V1 keine weitere Eskalation bis Pfändung oder Liquidation. Solche Ereignisse sollen erst in einer späteren Version hinzukommen. D-0029 legt keine Gebühren oder sonstigen Rechts-/Finanzfolgen für V1 fest.

---

## D-0030 – Annuitätendarlehen für die Maschine

Status: APPROVED (Nutzerentscheidung; Zahlungsplanparameter offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0010

Das Maschinendarlehen ist ein gleichbleibendes Annuitätendarlehen. Restlaufzeit, Annuitätenhöhe, Zahlungstermine, Tilgungsbeginn und konkrete Zinsberechnung bleiben offen; die ursprüngliche zehnjährige Finanzierung legt diese Parameter nicht fest.

---

## D-0031 – Sieben Jahre Restlaufzeit des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung; Zahlungsrhythmus und Termine offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030

Zum Simulationsstart am 01.01.2027 beträgt die verbleibende Laufzeit des gleichbleibenden Annuitätendarlehens sieben Jahre. Die konkrete Anzahl und Frequenz der Raten sowie erste und letzte Zahlungstermine werden dadurch nicht weiter spezifiziert.

---

## D-0032 – Monatliche Annuitätenzahlung des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung; erster Zahlungstermin offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 / D-0031

Die Annuität des Maschinendarlehens wird monatlich gezahlt. Das Datum der ersten Rate, die monatlichen Zahlungstage und die Annuitätenhöhe sind nicht festgelegt.

---

## D-0033 – Annuitätenfälligkeit am letzten Geschäftstag des Monats

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0032 / D-0011

Die monatliche Annuität des Maschinendarlehens ist jeweils am letzten Geschäftstag des Monats fällig. Für V1 gelten gemäß D-0011 Montag bis Freitag als Arbeitstage; gesetzliche Feiertage werden nicht berücksichtigt. Daraus ergibt sich für den ersten Simulationsmonat Januar 2027 der Freitag, 29.01.2027, als erster Monatsletzter-Arbeitstag. Die Rate und Zinsberechnung bleiben offen.

---

## D-0034 – Zinszeitbasis des Maschinendarlehens nach 30/360

Status: APPROVED (Nutzerentscheidung; 30/360-Variante offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0033

Der nominale Jahreszins des Maschinendarlehens wird nach der 30/360-Methode zeitanteilig berechnet. Die konkrete Monatsend-Variante dieser Methode und die Bezugsbasis innerhalb der Zinsperiode bleiben offen.

---

## D-0035 – Deutsche Zinsmethode 30E/360 für das Maschinendarlehen

Status: APPROVED (Nutzerentscheidung, konkretisiert durch verlinkte Methode)
Quelle: Nutzerantwort und Verweis auf die Deutsche Zinsmethode vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0034

Für die Zinsberechnung des Maschinendarlehens gilt die deutsche Zinsmethode 30E/360. Die Zinsperiode wird mit 30 Tagen je Monat und 360 Tagen je Jahr berechnet; der 31. wird als 30. behandelt. Für Februar gelten die in der verlinkten Methodenbeschreibung genannten Enddatumsregeln. Die Zinsbezugsbasis innerhalb der Periode bleibt offen. Quelle: [Deutsche Zinsmethode 30E/360](https://www.zinsen-berechnen.de/zinsmethoden/deutsche-zinsmethode.php).

---

## D-0036 – Verzinsung der laufenden Restschuld des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung; Rundungsregel offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0035

Verzinst wird das Restschuldsaldo des Maschinendarlehens. Die Rundungsregel für periodische Zinsbeträge bleibt offen.

---

## D-0037 – Kaufmännische Rundung der monatlichen Darlehenszinsen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0036

Die monatlich berechneten Zinsbeträge des Maschinendarlehens werden kaufmännisch auf Cent gerundet. Die Behandlung eines möglichen Rundungsrests in der Schlussrate bleibt offen.

---

## D-0038 – Rundungsrest in der Schlussrate des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0037

Ein durch die kaufmännische Cent-Rundung verbleibender Rundungsrest wird in der letzten Darlehensrate bezahlt. Die letzte Rate wird damit um den verbleibenden Restbetrag ausgeglichen. Dies legt keine weiteren Darlehensparameter fest, insbesondere weder Zinssatzbindung noch Behandlung einer nicht zahlbaren Rate.

---

## D-0039 – Fester Darlehenszinssatz während der Restlaufzeit

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0038

Der nominale Darlehenszinssatz von 5 % p.a. gilt während der siebenjährigen Restlaufzeit fest. Die Entscheidung legt keine Zinszahlungstermine und keine Behandlung einer nicht zahlbaren Rate fest.

---

## D-0040 – Darlehenszinsen gemeinsam mit der Monatsrate zahlen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0039

Die Darlehenszinsen werden zusammen mit der monatlichen Annuitätenrate gezahlt. Die Regel bestimmt keinen abweichenden Zinsstichtag innerhalb der Zinsperiode und keine Behandlung einer nicht zahlbaren Rate.

---

## D-0041 – Zinsstichtag am Tag vor der nächsten Darlehensrate

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0040

Für das maßgebliche Restschuldsaldo der Zinsperiode gilt der Kalendertag unmittelbar vor der nächsten Darlehensrate als Stichtag. Die Zinsen werden gemäß D-0040 zusammen mit dieser Monatsrate gezahlt.

---

## D-0042 – Verzug und Verwertung bei ausbleibenden Maschinenraten

Status: APPROVED (Nutzerentscheidung; Erlösdefizit und Detailauslegung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0041

Für das Maschinendarlehen tritt mit einer bei Fälligkeit nicht gezahlten Rate unmittelbar Verzug ein. Die Bedienung der Rate wird danach wöchentlich erneut versucht. Sind insgesamt drei Raten nicht gezahlt, wird die Maschine gepfändet und zum dann aktuellen Marktwert liquidiert. Der Erlös wird zur Tilgung des Darlehens verwendet; ein verbleibender Überschuss wird dem Geschäftskonto gutgeschrieben. Offen bleibt, was bei einem Erlös unterhalb der offenen Darlehensschuld geschieht. Diese Regel betrifft den Maschinenkredit und ändert nicht die allgemeine V1-Mahnregel für Lieferanten-/Gläubigerverbindlichkeiten D-0029.

---

## D-0043 – Erlösdefizit nach Verwertung des Maschinenpfands

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0042

Wenn der Marktwert der gepfändeten und liquidierten Maschine den offenen Darlehenssaldo nicht deckt, erlischt die verbleibende Restschuld. Die Maschine gilt als von der Bank für diesen Kredit akzeptiertes Pfand. D-0043 schließt das in D-0042 offene Erlösdefizit.

---

## D-0044 – V1-Wirtschaftssystem mit statischen Preisen und Wertentwicklung

Status: APPROVED (Nutzerentscheidung; konkrete Preis- und Nutzungsdauerwerte offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0042 / D-0043

Das Spiel soll ein Hintergrund-Wirtschaftssystem simulieren und relevante Ressourcen sowie Produkte nachverfolgen. Marktpreise für Rohstoffe sollen grundsätzlich auf Preisen einer geeigneten offiziellen oder vergleichbaren Quelle beruhen (beispielsweise finanzen.net). In V1 werden statische Zahlen mit einer linearen jährlichen Preissteigerung von 2 % verwendet; Produkte werden damit je Jahr linear 2 % teurer. Maschinen und andere Güter verlieren anteilig gemäß ihrer festen Nutzungsdauer an Wert. Für den Marktwert einer Maschine bei Verwertung ist ein jährlich um 2 % aktualisierter Neupreis abzüglich des Wertverlusts aus bereits laufender Nutzung maßgeblich. Die genaue Rechenformel, konkrete Basispreise und Nutzungsdauern sind noch offen. Es wird keine Live-Marktdatenintegration beschlossen.

---

## D-0045 – Gesamtnutzungsdauer der vorhandenen CNC-Maschine

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044

Die geplante Gesamtnutzungsdauer der vorhandenen CNC-Fräsmaschine beträgt 16 Jahre. Gemäß A02-Spezifikation ist die Maschine am Simulationsstart acht Jahre alt; daraus ergibt sich rechnerisch eine verbleibende geplante Nutzungsdauer von acht Jahren. Der festgelegte Eröffnungsbuchwert von 40.000 € bleibt davon unberührt; die genaue Marktwert- und Abschreibungsberechnung ist noch offen.

---

## D-0046 – Ursprünglicher Anschaffungswert als CNC-Basispreis

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 / D-0045

Der in der A02-Spezifikation dokumentierte ursprüngliche Anschaffungswert von 120.000 € gilt als statischer V1-Basispreis der CNC-Fräsmaschine für die jährliche lineare Preissteigerung von 2 %. Die genaue Verrechnung dieser Preisentwicklung mit dem Wertverlust über die Nutzungsdauer bleibt offen.

---

## D-0047 – Formel für den inflationsangepassten CNC-Neupreis

Status: APPROVED (Nutzerentscheidung; Nutzungswertminderung bleibt offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 bis D-0046

Der jährliche Neupreis der CNC wird mit `120.000 € × 1,02^(aktuelles Jahr − Startjahr)` berechnet. Diese Formel bestimmt den inflationsangepassten Neupreis auf Basis des statischen CNC-Basispreises; sie legt nicht fest, wie der Wertverlust aus der bisherigen Nutzung von acht Jahren und der geplanten Gesamtnutzungsdauer von 16 Jahren davon abzuziehen ist. Der Eröffnungsbuchwert von 40.000 € bleibt davon getrennt.

---

## D-0048 – 50 % Nutzungswertverlust der CNC zum Simulationsstart

Status: APPROVED (Nutzerentscheidung; zukünftiger Verlauf der Wertminderung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 bis D-0047

Für die vorhandene CNC wird zum Simulationsstart ein Nutzungswertverlust von 50 % angesetzt: Von der geplanten Gesamtnutzungsdauer von 16 Jahren sind acht Jahre bereits genutzt. Damit beträgt der auf die bisherige Nutzung entfallende Anteil 8/16. In Verbindung mit D-0047 ergibt sich zum Start ein Marktwertansatz von 50 % des inflationsangepassten Neupreises. Der Bilanzbuchwert von 40.000 € bleibt getrennt. Eine zeitliche Fortschreibung der Nutzungswertminderung nach Simulationsstart ist mit dieser Festlegung nicht weiter bestimmt.

---

## D-0049 – Verbleibender Nutzungsanteil als Restwertfaktor

Status: APPROVED (Nutzerentscheidung; Bezugswert des Anschaffungswerts offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 bis D-0048

Der Nutzungsfaktor zur Restwertermittlung lautet `(maximale Nutzungsdauer − genutzte Dauer) / maximale Nutzungsdauer`. Der Faktor ist höchstens 1 und wird mit dem Anschaffungswert multipliziert, um den Restwert zu berechnen. Für die CNC mit 16 Jahren maximaler Nutzungsdauer und acht bereits genutzten Jahren beträgt er zum Simulationsstart 0,5. Welcher Anschaffungswert als Multiplikator gilt (statische Basis von 120.000 € oder gemäß D-0047 jährlich fortgeschriebener Neupreis), ist noch zu klären. Eine Untergrenze bei Überschreiten der maximalen Nutzungsdauer wurde nicht festgelegt.

---

## D-0050 – Restwertberechnung auf Grundlage des Anschaffungspreises

Status: APPROVED (Nutzerentscheidung; Verhältnis zur jährlichen Preisfortschreibung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0047 bis D-0049

Der Restwertfaktor aus D-0049 wird immer auf Grundlage des Anschaffungspreises berechnet. Für die CNC ist der dokumentierte ursprüngliche Anschaffungspreis 120.000 €. Noch offen ist, ob und wie die jährliche Preisfortschreibung aus D-0047 zusätzlich in den Verwertungsmarktwert einfließt. Eine Untergrenze bei Überschreiten der maximalen Nutzungsdauer bleibt ebenfalls ungeklärt.

---

## D-0051 – Keine Preisfortschreibung im Restwert der CNC

Status: APPROVED (Nutzerentscheidung; Untergrenze bei Nutzungsdauerüberschreitung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0047 bis D-0050

Der Restwert wird ausschließlich aus dem ursprünglichen Anschaffungspreis und dem Restwertfaktor berechnet: `120.000 € × ((16 − genutzte Dauer) / 16)` für die vorhandene CNC. Die jährliche Preisfortschreibung des Neupreises gemäß D-0047 fließt nicht in diesen Restwert ein. Bei einer Nutzung über die maximale Nutzungsdauer hinaus wurde keine Untergrenze festgelegt.

---

## D-0052 – Restwertuntergrenze von 0 €

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0049 bis D-0051

Der Restwert der CNC wird bei 0 € begrenzt. Damit wird ein rechnerischer negativer Restwert bei Erreichen oder Überschreiten der maximalen Nutzungsdauer auf 0 € gesetzt.

---

## D-0053 – SimTAX-Bemessungsbasis je Rechnungsposition

Status: APPROVED (Nutzerentscheidung; Rundungsdetails und Anwendungsbereich teilweise offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / SimTAX-V1-Regeln

Als Bemessungsbasis für SimTAX wird je Rechnungsposition der bestätigte Positionswert vor SimTAX verwendet. Der Nutzer hat damit keine separate Bemessungsbasis je Position eingeführt. Steuersatz 19 % und Rundung je Position mit anschließender Summierung bleiben gemäß bisherigen Festlegungen bestehen; Rundungsdetails bei exakt halbem Cent und weiterer Anwendungsbereich bleiben offen.

---

## D-0054 – Kaufmännische Rundung bei halben Centbeträgen für SimTAX

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053

SimTAX-Beträge werden bei exakt halben Centbeträgen kaufmännisch gerundet. Die Rundung erfolgt gemäß den bestehenden Festlegungen je Rechnungsposition; anschließend werden die gerundeten Positionsbeträge summiert.

---

## D-0055 – SimTAX auf den Positionsgesamtbetrag anwenden

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053 / D-0054

SimTAX wird je Rechnungsposition auf den Positionsgesamtbetrag angewendet. Der Betrag wird je Position kaufmännisch auf Cent gerundet; anschließend werden die gerundeten Positionsbeträge summiert. Es erfolgt keine getrennte Steuerberechnung und Rundung pro einzelner Einheit.

---

## D-0056 – Geltungsbereich von SimTAX bei externer Rechnungsstellung

Status: APPROVED (Nutzerentscheidung; weitere Belegarten nicht pauschalisiert)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053 bis D-0055

SimTAX wird bei jeder externen Rechnungsstellung verwendet. Bei Steuerzahlungen und innerbetrieblichen Ausgleichen wird keine Steuer berechnet. Diese Aussage definiert keine pauschale SimTAX-Behandlung für eingehende externe Rechnungen.

---

## D-0057 – Rechnungskorrektur durch referenzierte SimTAX-Umkehr

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053 bis D-0056

Bei einer Rechnungskorrektur wird der ursprünglich gerundete SimTAX-Betrag referenziert umgekehrt; die Korrektur wird separat ausgewiesen. Die alternative Neuberechnung einer negativen Korrekturposition nach der normalen Positionsregel wird nicht verwendet.

---

## D-0058 – SimTAX-Saldo und Steuerzahlung

Status: APPROVED (Nutzerentscheidung; Abrechnungszeitraum und konkrete Zahlungsmechanik offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053 bis D-0057

SimTAX wird als getrennte Rechnungskomponente mit eigener Simulationssaldo-Sicht geführt, damit Vorsteuer und Umsatzsteuer gegengerechnet werden können. Die Zahlung des resultierenden Saldos soll sich nach den Grundsätzen des UStG und der AO richten. Konkreter Abrechnungszeitraum, Fälligkeit und Zahlungsablauf sind nicht festgelegt; diese Dokumentation trifft keine eigenständige Aussage zur rechtlichen Ausgestaltung oder Konformität.

---

## D-0059 – Gesetzlicher Abrechnungszeitraum für den SimTAX-Saldo

Status: APPROVED (Nutzerentscheidung; erforderliche Unternehmensparameter und genaue Zahlungsmechanik offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0058

Der Abrechnungszeitraum für den SimTAX-Saldo soll nach dem UStG bestimmt werden. Es wird kein fester Simulationszeitraum durch A01 ausgewählt. Die konkreten Eingangsparameter für die gesetzliche Periodenbestimmung sowie die Zahlungsmechanik gemäß den genannten gesetzlichen Grundsätzen sind noch zu bestimmen; diese Entscheidung allein behauptet keine rechtliche Konformität.

---

## D-0060 – Fiktiver Wochenumsatz im Vorjahr 2026

Status: APPROVED (Nutzer-Szenariowert; steuerlicher Vorjahresbetrag nicht bestimmt)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0059

Für das dem Simulationsstart vorangehende Kalenderjahr 2026 wird fiktiv ein Umsatz von 5.000 € je Woche angenommen. Die Aussage legt weder fest, ob der Umsatz netto oder brutto gemeint ist, noch den für die Periodenbestimmung maßgeblichen Steuerbetrag nach Gegenrechnung der Vorsteuer. Der wöchentliche Umsatz wird deshalb nicht als Steuerwert ausgegeben.

---

## D-0061 – Fiktiver maßgeblicher Umsatzsteuerbetrag 2026

Status: APPROVED (Nutzer-Szenariowert)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0059 / D-0060

Für das Kalenderjahr 2026 wird im Unternehmensstartprofil ein fiktiver maßgeblicher Umsatzsteuerbetrag von 49.400 € angesetzt. Der Wert dient als Vorjahresparameter für die vom Nutzer gewünschte Bestimmung des SimTAX-Abrechnungszeitraums gemäß UStG. Er ist ein vorgegebener Szenariowert; aus dem fiktiven Wochenumsatz D-0060 wird er nicht abgeleitet. Die konkrete Zahlungsmechanik bleibt gemäß D-0058/D-0059 gesondert zu behandeln.

---

## D-0062 – MGK-Zuschlagssatz im V1-BAB

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / A03-P0-Finanzparameter

Im V1-BAB beträgt der Zuschlag für Materialgemeinkosten (MGK) 15 % der Materialeinzelkosten (MEK). Der Satz stammt aus dem früheren A03-Arbeitsvorschlag und wurde vom Nutzer ausdrücklich übernommen. Weitere BAB-Sätze, Kostenstellen, Zuordnungen und konkrete Kostenwerte sind dadurch nicht festgelegt.

---

## D-0063 – FGK-Zuschlagssatz im V1-BAB

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / A03-P0-Finanzparameter

Im V1-BAB beträgt der Zuschlag für Fertigungsgemeinkosten (FGK) 100 % der Fertigungslöhne. Der Satz stammt aus dem früheren A03-Arbeitsvorschlag und wurde vom Nutzer ausdrücklich übernommen. Weitere BAB-Sätze, Kostenstellen, Zuordnungen und konkrete Kostenwerte sind dadurch nicht festgelegt.

---

## D-0064 – Vw/Vt-GK-Zuschlagssatz im V1-BAB

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / A03-P0-Finanzparameter

Im V1-BAB beträgt der Zuschlag für Verwaltungs- und Vertriebsgemeinkosten (Vw/Vt-GK) 10 % der Herstellkosten. Der Satz stammt aus dem früheren A03-Arbeitsvorschlag und wurde vom Nutzer ausdrücklich übernommen. Weitere Kostenstellen, Zuordnungen, konkrete Kostenwerte und laufende Aufwendungen sind dadurch nicht festgelegt.

---

## D-0065 – Monatliche Bruttolohnsumme im V1-Startprofil

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / A02-Startprofil / D-0063

Die monatliche Bruttolohnsumme des Personals im V1-Startprofil beträgt 10.400 €. Dieser Wert ist die Gesamtlohnbasis. Die Zuordnung auf Rollen, Arbeitgebergesamtkosten und der Anteil, der als Fertigungslöhne für die FGK-Bemessung gilt, bleiben gesondert zu klären.

---

## D-0066 – Rollenbasis für Fertigungslöhne im V1-BAB

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0063 / D-0065 / A02-Startprofil

Als Fertigungslöhne für den 100-%-FGK-Zuschlag gemäß D-0063 zählen in V1 die Bruttolöhne von MA-CNC (3.800 € pro Monat) und MA-PROD (3.100 € pro Monat), zusammen 6.900 € pro Monat. MA-AV zählt nicht zu dieser Fertigungslöhne-Basis. Arbeitgebergesamtkosten und ihre Einbeziehung bleiben offen.

---

## D-0067 – Arbeitgebergesamtkosten im V1-Personalaufwand

Status: APPROVED (Nutzerentscheidung; Höhe offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0065 / D-0066

Im V1-Personalaufwand sollen Arbeitgebergesamtkosten zusätzlich zu den bestätigten monatlichen Bruttolöhnen berücksichtigt werden. Betrag und Berechnungsregel sind noch nicht festgelegt und werden nicht von A01 ergänzt.

---

## D-0068 – Arbeitgeberkostenzuschlag auf die Bruttolohnsumme

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0065 bis D-0067

Für das V1-Startprofil werden Arbeitgebergesamtkosten zusätzlich in Höhe von 21 % der monatlichen Bruttolohnsumme angesetzt. Bei 10.400 € Bruttolohnsumme entspricht dies rechnerisch 2.184 € zusätzlichen Arbeitgeberkosten pro Monat und insgesamt 12.584 € Personalaufwand pro Monat einschließlich Bruttolöhnen. Die Entscheidung legt keine gesetzliche oder lohnartenbezogene Aufschlüsselung fest.

---

## D-0069 – Arbeitgeberkosten in der FGK-Bemessungsbasis

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0063 / D-0066 / D-0068

Die Arbeitgeberkosten von 21 % werden für MA-CNC und MA-PROD in die Fertigungslöhne-Basis des FGK-Zuschlags einbezogen. Auf Basis der monatlichen Bruttolöhne von 6.900 € ergibt sich eine FGK-Bemessungsbasis von 8.349 € (6.900 € × 1,21). Bei einem FGK-Satz von 100 % beträgt der daraus resultierende monatliche FGK-Zuschlag ebenfalls 8.349 €. Die Arbeitgeberkosten von MA-AV sind nicht Teil dieser FGK-Basis.

---

## D-0070 – Zuordnung des MA-AV-Personalaufwands zum Vw/Vt-GK-Pool

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0064 bis D-0068

Der Personalaufwand von MA-AV wird dem Vw/Vt-GK-Pool zugeordnet. Bei 3.500 € monatlichem Bruttolohn und 21 % Arbeitgeberkosten entspricht dieser Anteil rechnerisch 4.235 € pro Monat. Er wird als Bestandteil des Vw/Vt-GK-Pools geführt und nicht als separate zusätzliche Kostenposition neben diesem Pool angesetzt. Der bestätigte Zuschlagssatz von 10 % auf Herstellkosten gemäß D-0064 bleibt bestehen.

---

## D-0071 – CNC-Abschreibung im V1-BAB

Status: APPROVED (Nutzerentscheidung; Methode und Betrag offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0063 / D-0069

Die CNC-Abschreibung wird in V1 als Fertigungsgemeinkosten im BAB berücksichtigt. Abschreibungsbasis, Methode, Zeitraum und Betrag sind noch nicht festgelegt. Die gesonderte Restwert-/Verwertungsregel aus D-0044 bis D-0052 legt diese Buchabschreibung nicht automatisch fest.

---

## D-0072 – Inflationsangepasste Wiederbeschaffungskosten im BAB

Status: APPROVED (Nutzerentscheidung; Betrachtungszeitraum und Umlegung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 / D-0046 / D-0047 / D-0071

Bei der BAB-Kalkulation der CNC sollen die Kosten für die Neubeschaffung eines Geräts einschließlich der Inflationsrate für den maßgeblichen Betrachtungszeitraum berücksichtigt werden. Für die CNC gelten der dokumentierte Basispreis von 120.000 € und die jährliche Preissteigerung von 2 % gemäß D-0046/D-0047 als vorhandene Bezugspunkte. Betrachtungszeitraum, Umlegung auf Periodenkosten und konkrete BAB-Berechnung bleiben offen; die Buchabschreibung ist damit noch nicht vollständig bestimmt.

---

## D-0073 – Gesamtnutzungsdauer als Inflationszeitraum der CNC-Wiederbeschaffung

Status: APPROVED (Nutzerentscheidung; Umlegung und konkrete BAB-Berechnung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0046 / D-0047 / D-0071 / D-0072

Für die inflationsangepasste Wiederbeschaffungsbasis der CNC im BAB wird die gesamte Nutzungsdauer angesetzt. Gemäß D-0045 beträgt diese 16 Jahre. Die acht verbleibenden Nutzungsjahre sind nicht der maßgebliche Inflationszeitraum. Bei 2 % jährlicher Preissteigerung und dem Basispreis von 120.000 € ergibt sich für den Wiederbeschaffungswert nach diesem Zeitraum die Bezugsformel 120.000 € × 1,02^16. Wie dieser Wert auf BAB-Periodenkosten umgelegt wird und wie die CNC-Buchabschreibung konkret berechnet wird, bleibt offen.

---

## D-0074 – Monatliche Verteilung des CNC-Wiederbeschaffungswerts im BAB

Status: APPROVED (Nutzerentscheidung; Rundungsregel für den Monatsbetrag offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 bis D-0047 / D-0071 bis D-0073

Der inflationsangepasste CNC-Wiederbeschaffungswert wird anteilig auf einen Monat der gesamten Nutzungsdauer verteilt. Bei 16 Jahren Gesamtnutzungsdauer gemäß D-0045 entspricht dies 192 Monaten. Der monatliche BAB-Bezugsbetrag lautet daher `(120.000 € × 1,02^16) / 192`. Eine Rundungsregel für den Monatsbetrag und die vollständige Buchabschreibungsbehandlung sind damit nicht festgelegt.

---

## D-0075 – Aufrunden des monatlichen CNC-BAB-Bezugsbetrags

Status: APPROVED (Nutzerentscheidung; Rundungsgenauigkeit offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0071 / D-0073 / D-0074

Der monatliche CNC-BAB-Bezugsbetrag wird für die Kalkulation immer aufgerundet. Auf welche Genauigkeit bzw. Einheit (z. B. Cent oder volle Euro) aufgerundet wird, ist noch nicht festgelegt.

---

## D-0076 – Aufrundung des monatlichen CNC-BAB-Betrags auf volle Euro

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0071 / D-0074 / D-0075

Der monatliche CNC-BAB-Bezugsbetrag wird stets auf den nächsten vollen Euro aufgerundet. Grundlage ist der Monatsbetrag `(120.000 € × 1,02^16) / 192` gemäß D-0074. Die vollständige bilanzielle Buchabschreibungsbehandlung bleibt davon getrennt offen.

---

## D-0077 – Separate bilanzielle Buchabschreibung der CNC

Status: APPROVED (Nutzerentscheidung; Methode und Berechnungsparameter offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-25
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0071 / D-0074 bis D-0076

V1 führt zusätzlich zur kalkulatorischen BAB-Kostenbasis eine separate bilanzielle Buchabschreibung der CNC. Diese ist getrennt von der inflationsangepassten und auf volle Euro aufgerundeten BAB-Kostenbasis zu behandeln. Methode, Abschreibungsbasis, Beginn, Restlaufzeit, Restwert und Periodenbetrag sind noch offen.

---

## D-0078 – Abschreibungsmethode für laufende und neue Anschaffungen

Status: APPROVED (Nutzerentscheidung; AfA-Tabellenposition der CNC und konkrete Beträge offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0071 / D-0077

Für laufende Anschaffungen gilt die lineare Abschreibungsmethode nach der AfA-Tabelle des Bundesministeriums der Finanzen. Die Abschreibungsmethode für Neuanschaffungen wird einmal im Jahr festgelegt. Welche AfA-Tabellenposition und Nutzungsdauer für die bestehende CNC anzusetzen sind, sowie Abschreibungsbasis, Beginn und konkrete Periodenbeträge, bleiben offen und werden nicht durch A01 festgelegt.

---

## D-0079 – Spielerwahl der Abschreibungsmethode für Neuanschaffungen

Status: APPROVED (Nutzerentscheidung; auswählbare Methoden offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0078

Die jährliche Festlegung der Abschreibungsmethode für Neuanschaffungen ist eine Spielerentscheidung. Welche konkreten Methoden dem Spieler zur Auswahl stehen, ist noch nicht festgelegt.

---

## D-0080 – Korrigierte Spielerwahl und Methodenmenü für Abschreibungen

Status: APPROVED (Nutzerentscheidung; GWG-Auswahlmechanik und Anwendungsgrenzen offen)
Quelle: Nutzerkorrektur im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0078 / D-0079

Die vorangehende Festlegung einer jährlichen Abfrage wird korrigiert: Die Abfrage zur Abschreibungsmethode erfolgt nur zu Spielbeginn. Danach kann der Spieler die Methode in einem Menü für zukünftige Neuanschaffungen ändern. Für Neuanschaffungen sollen lineare AfA, degressive AfA und die beiden GWG-Verfahren angeboten werden: Sofortabzug im Anschaffungsjahr und Sammelposten. Die GWG-Grenzen und -Voraussetzungen sind bei der Anwendung zu berücksichtigen.

Rechtsstandsnotiz zum 2026-10-26, keine zusätzliche Produktentscheidung: § 6 Abs. 2 EStG sieht den Sofortabzug für abnutzbare, bewegliche und selbständig nutzbare Anlagegüter bis 800 € (maßgeblicher Wert vermindert um enthaltene Vorsteuer) vor. § 6 Abs. 2a EStG sieht den Sammelposten für Wirtschaftsgüter über 250 € bis 1.000 € vor, mit Auflösung zu je einem Fünftel im Bildungsjahr und den folgenden vier Wirtschaftsjahren; die Regel ist für die betreffenden Wirtschaftsgüter eines Wirtschaftsjahrs einheitlich anzuwenden. Zwischen den Schwellen besteht ein Überschneidungsbereich, dessen Spielerauswahl noch geklärt werden muss. Quellen: [§ 6 EStG](https://www.gesetze-im-internet.de/estg/__6.html), [BMF-Hinweise zu GWG und Sammelposten](https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2024-09-02-anlage-EUER-2024.pdf?__blob=publicationFile&v=5).

Die zeitliche Anwendbarkeit der degressiven AfA im Spiel sowie die konkrete GWG-Auswahlmechanik im Überschneidungsbereich werden nicht durch A01 festgelegt. Zum geprüften Rechtsstand ist die degressive AfA für bewegliche Anlagegüter für Anschaffungen nach dem 30.06.2025 und vor dem 01.01.2028 zugelassen, mit gesetzlicher Obergrenze von 30 % bzw. dem Dreifachen des linearen AfA-Satzes. D-0078 bleibt für laufende Anschaffungen bestehen: lineare AfA nach BMF-AfA-Tabelle.

---

## D-0081 – Einheitliche GWG-Auswahl je Wirtschaftsjahr

Status: APPROVED (Nutzerentscheidung; Wirksamkeitszeitpunkt einer Menüänderung offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0080

Für den GWG-Überschneidungsbereich über 250 € bis einschließlich 800 €, in dem Sofortabzug und Sammelposten möglich sind, wird die Auswahl einheitlich je Wirtschaftsjahr getroffen. Sie gilt für alle betreffenden Wirtschaftsgüter dieses Wirtschaftsjahrs; sie wird nicht je einzelner Anschaffung unterschiedlich gewählt. Wie eine Menüänderung zeitlich wirksam wird, bleibt offen.
---

## D-0082 – Wirksamkeit einer GWG-Menüänderung ab dem Folgejahr

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0080 / D-0081

Eine Änderung der im Menü gewählten GWG-Methode wird stets ab dem nächsten Wirtschaftsjahr wirksam. Damit bleibt die nach D-0081 festgelegte einheitliche Anwendung je Wirtschaftsjahr gewahrt; ein Methodenwechsel innerhalb des laufenden Wirtschaftsjahrs findet nicht statt.
---

## D-0083 – Degressive AfA auch nach dem dokumentierten gesetzlichen Zeitraum

Status: APPROVED (Nutzerentscheidung; keine Aussage zur steuerrechtlichen Zulässigkeit)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0080

Die degressive AfA soll im Spiel auch in späteren Spieljahren nach dem derzeit dokumentierten gesetzlichen Zeitraum als vereinfachte Spielregel angeboten werden. Diese Produktregel behauptet keine steuerrechtliche Zulässigkeit der degressiven AfA für Anschaffungen außerhalb des im Entscheidungslog dokumentierten Rechtszeitraums. Weitere Berechnungsparameter werden damit nicht festgelegt.
---

## D-0084 – Degressive AfA mit gesetzlicher Satzbegrenzung

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0080 / D-0083

Der jährliche degressive AfA-Satz beträgt höchstens den niedrigeren Wert aus 30 % und dem Dreifachen des für das Wirtschaftsgut geltenden linearen AfA-Satzes. Er wird auf den jeweiligen Restbuchwert angewendet. Zusammen mit D-0083 gilt diese Begrenzung im Spiel auch nach dem dokumentierten gesetzlichen Zeitraum als vereinfachte Spielregel; daraus wird keine steuerrechtliche Zulässigkeit außerhalb des gesetzlichen Zeitraums abgeleitet. Rechtsgrundlage für die Begrenzung im dokumentierten gesetzlichen Zeitraum: § 7 Abs. 2 EStG ([amtlicher Gesetzestext](https://www.gesetze-im-internet.de/estg/__7.html)).
---

## D-0085 – BMF-AfA-Tabelle maßgeblich für die bestehende CNC

Status: APPROVED (Nutzerentscheidung; konkrete Tabellenposition und Restdauer offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0077 / D-0078

Für die separate lineare bilanzielle Buchabschreibung der bestehenden CNC ist die einschlägige Nutzungsdauer laut BMF-AfA-Tabelle für den CNC-Maschinentyp maßgeblich, nicht automatisch die in D-0045 festgelegte betriebliche Gesamtnutzungsdauer von 16 Jahren. Die konkrete Tabellenposition, steuerliche Restnutzungsdauer, Abschreibungsbasis und Periodenbeträge sind noch nicht bestimmt und müssen fachlich abgeglichen werden. Die kalkulatorische BAB-Kostenbasis bleibt davon getrennt.
---

## D-0086 – Anschaffungskosten abzüglich bisheriger AfA als CNC-Buchbasis

Status: APPROVED (Nutzerentscheidung; konkreter AfA-Verlauf bleibt fachlich abzugleichen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0077 / D-0078 / D-0085

Bemessungsgrundlage für die weitere bilanzielle Buchabschreibung der bestehenden CNC sind die ursprünglichen Anschaffungskosten von 120.000 € abzüglich der bereits erfolgten AfA. Der in der Eröffnungsbilanz ausgewiesene Buchwert von 40.000 € bleibt der dokumentierte Buchstand zum Simulationsstart. Der konkrete bisherige AfA-Verlauf und die daraus folgende Restnutzungsdauer gemäß einschlägiger BMF-AfA-Tabelle sind fachlich abzugleichen; daraus wird hier kein zusätzlicher AfA-Betrag abgeleitet.
---

## D-0087 – Abschreibungstermin für vorhandene und neue AfA-Gegenstände

Status: APPROVED (Nutzerentscheidung; Umfang der Regel entsprechend Rechtsvorgaben offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / D-0077 / D-0078 / D-0085 / D-0086

Für alle bei Spielstart bereits im Unternehmen befindlichen AfA-Gegenstände ist der Abschreibungstermin der erste Arbeitstag des zweiten Quartals. Für Neuanschaffungen richtet sich der Abschreibungszeitpunkt nach den jeweils geltenden gesetzlichen Regelungen. Diese Festlegung bestimmt keinen konkreten BMF-AfA-Tabelleneintrag und keine Periodenbeträge.
---

## D-0088 – AfA-Termin erfasst die AfA des laufenden Wirtschaftsjahrs

Status: APPROVED (Nutzerentscheidung; Höhe gemäß BMF-AfA-Tabelle fachlich offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0085 bis D-0087

Am ersten Arbeitstag des zweiten Quartals wird für die bei Spielstart vorhandenen AfA-Gegenstände die AfA des laufenden Wirtschaftsjahrs erfasst. Die Höhe und die AfA-Historie der bestehenden CNC sind weiterhin nach der einschlägigen BMF-AfA-Tabelle fachlich zu bestimmen.
---

## D-0089 – CNC-Anschaffungsdatum auf 01.01.2019 angepasst

Status: APPROVED (Nutzerentscheidung / Szenariodatum)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0045 / D-0048 / D-0085 bis D-0088

Der Anschaffungszeitpunkt der bestehenden CNC wird auf den 01.01.2019 angepasst, damit ihre Nutzungszeit zum Simulationsstart am 01.01.2027 genau acht Jahre beträgt. Damit sind D-0045s acht bereits genutzte Jahre und D-0048s 50-%-Nutzungswertverlust zum Start konsistent. Die lineare Buchabschreibung bleibt gemäß D-0085/D-0086 von der betriebswirtschaftlichen Wertverlustregel getrennt.

---

## D-0090 – Stahl-Anfangsmenge im V1-Startprofil

Status: APPROVED (Nutzerentscheidung / Szenariowert)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / A02-Startprofil / CP-0115

Für den V1-Unternehmensstart am 01.01.2027 beträgt die Anfangsmenge des Stahlbestands 2.000 kg. Diese Entscheidung bestätigt ausschließlich die Menge. Der Eröffnungswert bzw. die E3-Start-WAP-Basis von 6.400 € (entsprechend 3,20 €/kg laut A02-Vorschlag), Preisbasis einschließlich Bezugskosten/SimTAX und Rundungsregeln bleiben offen.

---

## D-0091 – Stahl-Eröffnungswert aus Vorjahresschluss

Status: APPROVED (Nutzerentscheidung; Berechnungs-/Übergabeprozess offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0090 / CP-0116

Der Wert des bestätigten Stahl-Anfangsbestands von 2.000 kg wird aus dem Schlusswert des Vorjahres übernommen, der im Wirtschaftssimulationstool berechnet wird. Der A02-Vorschlag von 6.400 € bzw. 3,20 €/kg ist damit nicht als bestätigter Eröffnungswert festgelegt. Noch offen sind insbesondere, wie der Vorjahresschluss erzeugt und an das Startprofil übergeben wird sowie die Bewertungs-/Preisbestandteile einschließlich Bezugskosten und SimTAX.

---

## D-0092 – Begrenzter V1-Produktumfang mit späterer Branchenerweiterung

Status: APPROVED (Nutzerentscheidung; konkrete V1-Produktliste offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0044 / CP-0116

Die V1-Simulation soll nur eine Auswahl von Produkten enthalten, die für den Test der Simulation erforderlich ist. Der Produktbestand soll später erweiterbar sein, damit auch weitere Branchen spielbar werden. Welche Produkte in die konkrete V1-Auswahl gehören und nach welchen Kriterien „für den Test erforderlich“ bestimmt wird, bleibt offen.

---

## D-0093 – Vorjahresschluss als bereitgestellter Startwert

Status: APPROVED (Nutzerentscheidung; Datenquelle und konkrete Werte offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0091 / D-0092 / CP-0117

Das Vorjahr wird nicht als vorgeschaltete Simulation im Spiel durchgerechnet. Der für den Unternehmensstart benötigte Vorjahresschluss wird als Startwert bereitgestellt. Ein passender Agent soll realistische Ausgangsdaten ermitteln oder aus aktuellen Marktdaten ableiten; die übernommenen Werte werden danach festgeschrieben. Die zuständige Fachrolle, konkrete Datenquelle, Bezugsstichtag, Umfang der zu erhebenden Werte und Auswahl der V1-Testprodukte sind noch offen. Es werden keine Marktwerte mit dieser Entscheidung behauptet.

---

## D-0094 – A02-Materialauswahl als V1-Basis

Status: APPROVED (Nutzerentscheidung; zusätzliche Warengruppen und konkrete Werte offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0092 / D-0093 / CP-0118

Die bestehende A02-Auswahl – Stahl, Aluminium und Norm-/Zukaufteile – wird als Basis des V1-Simulationsumfangs übernommen. Zusätzlich sollen weitere Warengruppen für die Simulation geprüft werden. Die vom Nutzer ausdrücklich genannten Kandidaten sind Schmierstoffe, Transportleistung, Strom, Wasser, Energieträger, Kunststoffe und Telekommunikation. Diese Kandidaten und weitere Vorschläge sind erst nach Auswahl durch den Nutzer Teil des V1-Umfangs; Preise, Mengen und Bewertungsregeln werden hier nicht festgelegt.

---

## D-0095 – Auswahl der V1-Warengruppen

Status: APPROVED (Nutzerentscheidung; Untergliederung der Norm-/Zukaufteile weiter offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0092 / D-0094 / CP-0119

Als V1-Auswahl bestätigt sind die A02-Basisgruppen Stahl, Aluminium und Norm-/Zukaufteile sowie alle in CP-0118 nummerierten Kandidaten 4 bis 25: Schmierstoffe; Transport-/Frachtleistungen; Strom; Wasser/Abwasser; Energieträger; Kunststoffe; Telekommunikation; Schneidwerkzeuge/Wendeschneidplatten; Kühlschmierstoffe/Bearbeitungsemulsionen; Schleifmittel/Trennscheiben; Verbindungselemente; Hydraulik-/Pneumatikkomponenten; Elektromotoren/elektrische Antriebskomponenten; Lager/Wellen/mechanische Normkomponenten; Dichtungen/technische Elastomere; Schweißzusatzwerkstoffe/Schutzgase; Verpackungsmaterialien; Oberflächenbehandlung/Beschichtung; Maschinenwartung/Ersatzteile; Reinigungs-/Betriebsstoffe; Arbeitsschutz/PSA; Abfall-/Entsorgungsleistungen. Preise, Mengen, Quellen und Buchungs-/Bestandsbehandlung sind nicht dadurch festgelegt.

Die A02-Spezifikation führt Norm-/Zukaufteile bislang nur als Sammelposten (1.000 Stück; 56 Stück Gesamtbedarf der drei Startaufträge) und nennt keine Einzelbestandteile. Welche konkreten Standard- oder Kaufteile unter Gruppe 3 mitlaufen bzw. zusätzlich abgebildet werden sollen, bleibt offen.

---

## D-0096 – Norm-/Zukaufteile einzeln statt als Durchschnittspreis-Sammelposten

Status: APPROVED (Nutzerentscheidung; konkreter Artikelkatalog und Werte offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / T-0010 / D-0095 / CP-0120

Die Gruppe Norm-/Zukaufteile soll unter anderem Schrauben, Muttern und Teile anderer Hersteller umfassen. Ein einzelner aggregierter Sammelposten mit Durchschnittspreis ist für die erste spielbare Version nicht sinnvoll und muss davor ersetzt werden. A02 soll die bestehende Spezifikation später erneut prüfen und für einen Spielstart brauchbar überarbeiten. Konkrete Artikel, Artikelmengen, Preise und Accounting-/Bewertungsregeln werden damit nicht festgelegt.

---

## D-0097 – SimTAX-Voranmeldungszeitraum und Fälligkeit nach gesetzlicher Regel

Status: APPROVED (Nutzerbestätigung zum Lösungsvorschlag)
Quelle: Nutzerbestätigung im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0059 / D-0061 / CP-0121

Für SimTAX V1 wird bei dem bestätigten fiktiven Vorjahressteuerbetrag von 49.400 € der Kalendermonat als Voranmeldungszeitraum verwendet. Voranmeldung und Vorauszahlung sind am zehnten Tag nach Ablauf des jeweiligen Kalendermonats fällig; fällt dieser Tag auf Samstag, Sonntag oder gesetzlichen Feiertag, gilt der nächstfolgende Werktag. Eine Dauerfristverlängerung wird im V1-Modell nicht unterstellt. Das bildet den gesetzlichen Standard gemäß dem Rechtsstand vom 2026-10-26 für die Simulation ab und stellt keine Behauptung dar, dass SimTAX echte Umsatzsteuer ist. Quellen: [§ 18 UStG](https://www.gesetze-im-internet.de/ustg_1980/__18.html), [§ 108 AO](https://www.gesetze-im-internet.de/ao_1977/__108.html), [§§ 46–47 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__46.html).

## D-0098 – BMF-AfA-Branchentabelle für die bestehende CNC

Status: APPROVED (Nutzerentscheidung; AfA-Verlauf und Eröffnungsbuchwert fachlich abzugleichen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0085 bis D-0089 / CP-0121

Für die bestehende CNC-Fräsmaschine wird die BMF-AfA-Tabelle Maschinenbau als Referenz zugrunde gelegt; sie nennt für CNC-/NC-Fräsmaschinen sieben Jahre Nutzungsdauer. Dies bestätigt die Tabellenwahl, nicht die tatsächliche AfA-Historie oder einen neuen Buchwert. Der bestätigte Eröffnungsbuchwert von 40.000 € und der Anschaffungswert von 120.000 € abzüglich bisheriger AfA müssen fachlich mit der Tabellenreferenz abgeglichen werden. Die kalkulatorische BAB-Kostenbasis bleibt getrennt.
---

## D-0099 – Eröffnungsbuchwert der CNC aus Sieben-Jahres-AfA abgeleitet

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0085 / D-0086 / D-0089 / D-0098

Der Eröffnungsbuchwert der bestehenden CNC wird aus der linearen AfA über die bestätigte siebenjährige BMF-Referenzdauer abgeleitet. Bei Anschaffung am 01.01.2019 sind zum Simulationsstart 01.01.2027 sieben volle AfA-Jahre abgeschlossen; der daraus abgeleitete Eröffnungsbuchwert beträgt 0 €. Dies ersetzt den zuvor dokumentierten Szenario-Eröffnungsbuchwert von 40.000 € für diese Maschine. Die zugrundeliegende AfA-Historie ist die lineare Verteilung der 120.000 € Anschaffungskosten über sieben Jahre; es wird kein zusätzlicher Restwert unterstellt.
---

## D-0100 – Hauptrefinanzierungssatz als EZB-Basis für Unternehmenszinsen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0023 / CP-0047

Als EZB-Referenz für den individuellen Unternehmenszinssatz wird der Hauptrefinanzierungssatz (MRO) verwendet. Der bereits bestätigte individuelle Unternehmensaufschlag wird auf diese Referenz angewendet; Mittelwert +3 Prozentpunkte und Spanne +0,5 bis +5,5 Prozentpunkte bleiben gemäß D-0022 unverändert. Den drei EZB-Leitzinsen ist keine einheitliche, rechtlich vorgeschriebene Bankkreditreferenz zugeordnet; dies ist die Nutzerwahl für das Spiel. Stichtag der jährlichen Referenzwertübernahme und die Bewertungsformel für den individuellen Aufschlag bleiben offen. Quelle für die drei EZB-Leitzinsen und ihre unterschiedlichen Funktionen: [EZB: offizielle Leitzinsen](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.de.html).
---

## D-0101 – MRO-Stichtag am 1. Januar des Spieljahrs

Status: APPROVED (Nutzerentscheidung; Zukunftssimulation des EZB-Satzes offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0100

Für die jährliche Unternehmenszinsvereinbarung gilt der am 1. Januar des jeweiligen Spieljahrs geltende EZB-Hauptrefinanzierungssatz (MRO). Wenn das Spiel über die verfügbaren realen EZB-Zinsdaten hinausläuft, soll der MRO für die Zukunft simuliert werden. Die Methode zur Erzeugung künftiger MRO-Werte ist offen; es wird weder ein konstanter Satz noch ein bestimmter Prognose- oder Zufallsprozess unterstellt. Quelle für veröffentlichte Sätze und Wirksamkeitsdaten: [EZB: offizielle Leitzinsen](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.de.html).
---

## D-0102 – Künftiger MRO-Pfad orientiert sich an Inflationsrate

Status: APPROVED (Nutzerentscheidung; Inflations- und Zinsmodell in V2 zu erarbeiten)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0100 / D-0101

Für Spieljahre ohne verfügbare reale EZB-Daten soll der simulierte MRO-Satz sich an der Inflationsrate orientieren. Die Inflationsrate selbst und die konkrete Überführungsregel von Inflation zu MRO sind in V2 fachlich zu erarbeiten. Für V1 werden keine künftigen MRO-Werte, keine Inflationswerte und keine Formel ergänzt.
---

## D-0103 – Fremdkapitalquote als V1-Faktor des individuellen Zinsaufschlags

Status: APPROVED (Nutzerentscheidung; Zuordnung innerhalb des Schwellenbereichs offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0100 bis D-0102

Für V1 soll die Fremdkapitalquote den individuellen Zinsaufschlag beeinflussen: Bei einer Fremdkapitalquote unter 15 % gilt das untere Ende des Aufschlagsbereichs (+0,5 Prozentpunkte); bei 90 % Verschuldung gilt das obere Ende (+5,5 Prozentpunkte). Weitere Einflussfaktoren sollen in V2 erarbeitet werden. Eine allgemeingültige rechtliche oder betriebswirtschaftliche Formel zur Zuordnung zwischen den Grenzen besteht nicht; die Zwischenwerte und genaue Berechnung bleiben offen. Der Mittelwert +3 Prozentpunkte bleibt als bisheriger D-0022-Szenariomittelwert dokumentiert, bis seine Einbindung in die nutzergewählte Fremdkapitalquote-Regel geklärt ist.
---

## D-0104 – Exponentielle Fremdkapitalquote-Zinszuordnung mit 40-%-Anker

Status: APPROVED (Nutzerentscheidung; konkrete exponentielle Kurvenform offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0103

Der individuelle Zinsaufschlag soll mit der Fremdkapitalquote exponentiell steigen. Bei 40 % Fremdkapitalquote soll der Aufschlag +3 Prozentpunkte betragen. Zusammen mit D-0103 gelten unter 15 % +0,5 Prozentpunkte und bei 90 % +5,5 Prozentpunkte. Die Bestätigung legt die Ankerwerte und die gewünschte exponentielle Form fest, aber noch keine eindeutige mathematische Funktion. Eine beschränkte, zum oberen Grenzwert abflachende exponentielle Kurve wäre mit diesen Ankern vereinbar; ob dies gemeint ist, muss der Nutzer noch bestätigen. Weitere Bonitätsfaktoren bleiben V2-Arbeit.
---

## D-0105 – Beschränkt-abflachende Exponentialkurve für Zinsaufschlag bestätigt

Status: APPROVED (Nutzerentscheidung zur Kurvenart; konkrete Formel und Werte außerhalb des Bereichs offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0103 / D-0104

Der Nutzer bestätigt für die Zuordnung des V1-Zinsaufschlags zur Fremdkapitalquote eine beschränkte, zum oberen Grenzwert abflachende Exponentialkurve. Zusammen mit D-0103/D-0104 gelten als Anker: unter 15 % Fremdkapitalquote +0,5 Prozentpunkte, bei 40 % +3 Prozentpunkte und bei 90 % +5,5 Prozentpunkte. Die konkrete mathematische Formel sowie das Verhalten oberhalb von 90 % sind nicht festgelegt. Weitere Bewertungsfaktoren bleiben V2-Arbeit.
---

## D-0106 – Fremdkapitalquote als Fremdkapital zu Gesamtkapital

Status: APPROVED (Nutzerbestätigung einer gängigen betriebswirtschaftlichen Kennzahlendefinition)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0022 / D-0103 bis D-0105

Für die Zinsaufschlagsberechnung gilt: Fremdkapitalquote = Fremdkapital / Gesamtkapital × 100; Gesamtkapital wird dabei als Bilanzsumme angesetzt. Dies ist die gängige betriebswirtschaftliche Kennzahlendefinition und keine gesetzlich vorgegebene Zinsberechnungsformel. Quelle: [Haufe – kapitalbezogene Kennzahlen](https://www.haufe.de/id/beitrag/eigenkapital-im-abschluss-nach-hgb-und-estgkstg-6-kapitalbezogene-kennzahlen-HI1691300.html).
---

## D-0107 – Normierte Exponentialformel für V1-Zinsaufschlag

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0103 bis D-0106

Für die V1-Berechnung des individuellen Zinsaufschlags gilt folgende normierte, beschränkt-abflachende Exponentialformel. Sei q die Fremdkapitalquote in Prozent und φ = (1 + √5) / 2; k = ln(φ) / 25. Für 15 ≤ q ≤ 90 gilt: Z(q) = 0,5 + 5 × (1 − exp(−k × (q − 15))) / (1 − exp(−75k)) Prozentpunkte. Für q < 15 gilt der Aufschlag +0,5 Prozentpunkte. Die Formel ergibt +3 Prozentpunkte bei q = 40 und +5,5 Prozentpunkte bei q = 90. Verhalten bei q > 90 bleibt offen. Weitere Bonitätsfaktoren sind V2-Arbeit.
---

## D-0108 – Separater 100-%-FKQ-Zielzins; D-0023 bleibt unverändert

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerbestätigung im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0023 / D-0103 bis D-0107 / CP-0133

Bei 100 % Fremdkapitalquote beträgt der Zielzins der FKQ-Aufschlagskurve den am jeweiligen 1. Januar geltenden EZB-Hauptrefinanzierungssatz zuzüglich 8 Prozentpunkten. Dieser FKQ-Zielwert ist getrennt vom Dispozins zu behandeln. D-0023 bleibt unverändert: Der Dispozins beträgt 8 % mehr als der individuell vereinbarte Unternehmenszinssatz. Bei 90 % FKQ gilt gemäß D-0107 weiterhin EZB-MRO +5,5 Prozentpunkte; der Übergang von 90 % auf 100 % ist noch festzulegen.
---

## D-0109 – Stückweise Exponentialkurve bis 100 % Fremdkapitalquote

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerbestätigung im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0107 / D-0108 / CP-0135

Die in CP-0135 vorgeschlagene Erweiterung wird für den V1-Zinsaufschlag bestätigt. Sei q die Fremdkapitalquote in Prozent, φ=(1+√5)/2 und k=ln(φ)/25. Für 15≤q≤90 gilt D-0107: `Z(q)=0,5+5×(1−exp(−k×(q−15)))/(1−exp(−75k))` Prozentpunkte. Für 90<q≤100 gilt: `Z(q)=5,5+2,5×(exp(k×(q−90))−1)/(exp(10k)−1)` Prozentpunkte. Bei q<15 gilt +0,5 Prozentpunkte. Damit gelten +3 bei 40 %, +5,5 bei 90 % und +8 bei 100 %. Der Steigungsknick bei 90 % ist akzeptiert. Der Zins beträgt EZB-MRO plus Z(q); D-0023 bleibt als eigenständige Dispozinsregel unverändert. Weitere Bonitätsfaktoren sind V2-Arbeit.
---

## D-0110 – Kunden-Zahlungseingang zum vertraglichen Fälligkeitstag

Status: APPROVED (Nutzerentscheidung; spätere Ereignisprofile bleiben möglich)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0013 bis D-0020 / CP-0137

Für V1 gilt der vertragliche Fälligkeitstag zugleich als tatsächlicher vollständiger Kunden-Zahlungseingang, sofern kein ausdrücklich festgelegtes Verspätungsereignis eintritt. Kundeneingänge bleiben unabhängig von der eigenen Liquidität. Diese Produktregel legt keine allgemeine reale Zahlungswahrscheinlichkeit fest; spätere Ereignisse dürfen abweichendes Zahlungsverhalten einführen.
---

## D-0111 – Entstehung eigener Lieferantenverbindlichkeiten bei Leistungseingang

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / CP-0139

In V1 wird eine Verbindlichkeit für Material bei akzeptiertem Wareneingang und für Fremdleistungen bei bestätigter Leistung erfasst. Die Lieferantenrechnung bestätigt anschließend Betrag und Fälligkeit. Diese Produktregel legt nicht fest, dass die Rechnung rechtlich bedeutungslos wäre oder dass sie für die Fälligkeit entbehrlich ist. Der Kaufvertrag begründet die Zahlungspflicht des Käufers (§ 433 Abs. 2 BGB); der Jahresabschluss hat Schulden vollständig zu enthalten (§ 246 Abs. 1 HGB). Ob einzelne Vertrags- oder Leistungsumstände im Einzelfall einen anderen Zeitpunkt erfordern, ist nicht durch diese vereinfachte V1-Regel entschieden.

Quellen: [§ 433 BGB](https://www.gesetze-im-internet.de/bgb/__433.html), [§ 246 HGB](https://www.gesetze-im-internet.de/hgb/__246.html).
---

## D-0112 – Kundenforderung und vereinfachter Auftragserlös bei Rechnung

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0013 / CP-0140

In V1 entsteht eine Kundenforderung und der vereinfachte Auftragserlös bei Ausstellung/Freigabe einer Kundenrechnung für eine erbrachte bzw. nach Produktregel abrechenbare Leistung, entsprechend der bisherigen A03-Arbeitsregel. Angebot, Auftragsannahme und Lieferung allein erzeugen dadurch nicht automatisch eine Forderung. Dies ist eine Produktregel für den MVP und keine allgemeine Aussage zur handels- oder steuerrechtlichen Umsatzrealisierung; die Rechnung muss auf die zugrunde liegende Leistung bzw. Lieferung referenzieren.

Rechtliche Abgrenzung: Fälligkeit und Anspruchsentstehung hängen von Vertragsart und Umständen ab; HGB § 252 enthält unter anderem das Realisationsprinzip für Gewinne. Diese Vorschriften werden nicht durch die vereinfachte Produktregel ersetzt. Quellen: [§ 252 HGB](https://www.gesetze-im-internet.de/hgb/__252.html), [§ 433 BGB](https://www.gesetze-im-internet.de/bgb/__433.html), [§ 641 BGB](https://www.gesetze-im-internet.de/bgb/__641.html).
---

## D-0113 – SimTAX-Vorsteuer auf qualifizierte Lieferantenrechnungen

Status: APPROVED (Nutzerentscheidung; Sonderfälle außerhalb der V1-Regel bleiben offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0053 bis D-0058 / CP-0141

Für V1 wird SimTAX auch auf eingehenden externen Lieferantenrechnungen als Vorsteuer-Simulationssaldo berücksichtigt, aber nur, wenn die zugrunde liegende Lieferung oder Leistung für das Unternehmen von einem anderen Unternehmer ausgeführt wurde, eine ordnungsgemäße Rechnung vorliegt und die Steuer für diese Leistung gesetzlich geschuldet sowie nach der V1-Abbildung abzugsfähig ist. Der gesonderte SimTAX-Saldo wird mit dem Umsatzsteuer-Simulationssaldo verrechnet. Die gesetzlichen Voraussetzungen des Vorsteuerabzugs hängen unter anderem von §§ 14, 14a und 15 UStG ab; besondere Fallgruppen, Ausschlüsse und Aufteilungen werden durch diese Produktregel nicht vollständig modelliert. SimTAX bleibt ein Spielwert, keine echte Steuerabrechnung.

Quelle: [§ 15 UStG](https://www.gesetze-im-internet.de/ustg_1980/__15.html).
---

## D-0115 – SimTAX-Erklärungsberichtigung nach § 153 AO

Status: APPROVED (Nutzerentscheidung; Auslöser im Spiel bleibt offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0097 / D-0114 / CP-0143

Die V1-Simulation soll § 153 AO für SimTAX-Erklärungen sachgerecht abbilden. Wird nachträglich vor Ablauf der Festsetzungsfrist erkannt, dass eine abgegebene Erklärung unrichtig oder unvollständig ist und dadurch eine Steuerverkürzung möglich ist oder eingetreten ist, muss die Simulation eine unverzügliche Anzeige und erforderliche Berichtigung vorsehen. „Unverzüglich“ wird nicht in eine selbst erfundene feste Tagesfrist umgerechnet. Diese Regel betrifft die Berichtigung abgegebener Steuererklärungen und entscheidet nicht allgemein, ob eine interne Buchungsperiode geschlossen oder wieder geöffnet wird. Wie und wodurch der Fehler im Spiel erkannt wird, bleibt als Spielmechanik offen. SimTAX ist eine Spielsimulation und ersetzt keine steuerliche Beratung.

Quelle: [§ 153 AO](https://www.gesetze-im-internet.de/ao_1977/__153.html).
---

## D-0116 – Erkennung fehlerhafter SimTAX-Erklärungen nur durch Ereignisse

Status: APPROVED (Nutzerentscheidung; konkrete Ereignisse offen)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0115 / CP-0144

In V1 werden Fehler in bereits abgegebenen SimTAX-Erklärungen ausschließlich durch Ereignisse erkannt. Sobald ein solches Ereignis die Kenntnis eines relevanten Fehlers auslöst, gelten die in D-0115 dokumentierten Bedingungen und die Pflicht zur unverzüglichen Anzeige und Berichtigung. Welche konkreten Ereignisse dies auslösen und welche Fehler sie offenlegen, bleibt offen.
---

## D-0117 – Allgemeiner Buchungsperiodenabschluss in V1

Status: APPROVED (Nutzerentscheidung; Korrekturablauf durch D-0119 festgelegt)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0115 / CP-0145

V1 enthält einen allgemeinen Buchungsperiodenabschluss. Das Periodenintervall wird durch D-0118 festgelegt; der Umgang mit nichtsteuerlichen Buchungsfehlern nach Abschluss wird durch D-0119 bestimmt. § 153 AO gilt gesondert für erkannte fehlerhafte Steuererklärungen.
---

## D-0118 – Zwölfmonatiges V1-Geschäftsjahr mit Kalenderjahresende

Status: APPROVED (Nutzerentscheidung; alternatives Wirtschaftsjahr nur mögliche V2-Prüfung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0117 / CP-0146

V1 nutzt ein zwölfmonatiges Geschäftsjahr, das mit dem Kalenderjahr endet. Ein alternatives Wirtschaftsjahr kann in V2 geprüft werden; es ist keine V1-Regel. Das entspricht der in §§ 240 Abs. 2 und 242 HGB vorgesehenen jährlichen Abschlusslogik und der Höchstdauer eines Geschäftsjahrs von zwölf Monaten, ohne daraus abzuleiten, dass das HGB für alle Unternehmen zwingend das Kalenderjahr vorschreibt.

Quellen: [§ 240 HGB](https://www.gesetze-im-internet.de/hgb/__240.html), [§ 242 HGB](https://www.gesetze-im-internet.de/hgb/__242.html).
---

## D-0119 – Nichtsteuerliche Korrekturen nach Abschluss im Folgejahr

Status: APPROVED (Nutzerentscheidung für V1; in V2 neu zu bewerten)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0115 bis D-0118 / CP-0147

Wird ein nichtsteuerlicher Buchungsfehler erst nach dem Jahresabschluss erkannt, wird die Korrektur in V1 im neuen Steuerjahr erfasst: Der Vorsteuer-Simulationssaldo wird gutgeschrieben und der Umsatzsteuer-Simulationssaldo neu belastet. Dies ändert die abgeschlossene Vorjahresperiode nicht. Die Regel ist in V2 neu zu bewerten. Sie ersetzt nicht D-0115/D-0116: Erkennt ein Ereignis einen Fehler in einer bereits abgegebenen SimTAX-Erklärung, sind die dort dokumentierten Voraussetzungen und die unverzügliche Anzeige/Berichtigung nach § 153 AO separat einzuhalten.

Rechtsabgrenzung für die unveränderte Nachvollziehbarkeit von Buchungen: [§ 146 Abs. 4 AO](https://www.gesetze-im-internet.de/ao_1977/__146.html). Die Folgejahresbehandlung ist die Produktregel des Nutzers, keine allgemeine Rechtsregel.
---

## D-0114 – Keine Vorsteuer-Ausnahmen oder anteiligen Abzüge in V1

Status: APPROVED (Nutzerentscheidung; Behandlung bleibt außerhalb des V1-Umfangs)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-26
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0113 / CP-0142

V1 simuliert keine Vorsteuer-Sonderfälle, Ausschlüsse oder anteiligen Abzüge. Die in D-0113 genannten Voraussetzungen bilden den vereinfachten V1-Filter; Fälle mit nur teilweiser oder ausgeschlossener Abzugsfähigkeit liegen außerhalb von V1. Dies ist eine Scope-Entscheidung und keine Aussage, dass die realen Einschränkungen nach § 15 UStG nicht gelten.

Quelle zur rechtlichen Abgrenzung: [§ 15 UStG](https://www.gesetze-im-internet.de/ustg_1980/__15.html).
---

## D-0120 – Kundeneingänge vor eigenen Auszahlungen am selben Simulationstag

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021 / D-0110 / CP-0155 / CP-0160

Wenn am selben wirksamen Simulationstag Kundeneingänge und eigene fällige Rechnungen zusammentreffen, werden in V1 zuerst alle fälligen Kundeneingänge vollständig und ohne eigenes Cash-Gate gebucht. Danach werden die eigenen fälligen Vollzahlungsversuche in der vom Spieler bestimmten Reihenfolge mit Liquiditätsprüfung ausgeführt. Kundeneingänge können dadurch die für eigene Zahlungen verfügbare Liquidität am selben Tag erhöhen. Die Regel verändert weder Fälligkeitstage noch die bestätigten Retry-/Mahnfolgen.

Dies ist eine deterministische Produktkonvention für V1. BGB §§ 675s, 675t und 675n sowie EPC-SCT-Regeln legen keine allgemeine Reihenfolge solcher unabhängigen taggleichen Kontovorgänge fest. Recherche: [A08-Recherche](a08-same-day-zahlungsreihenfolge-recherche.md).

---

## D-0121 – Erster tatsächlicher Zahlungstermin des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0033 / CP-0160

Die erste tatsächliche monatliche Annuitätenzahlung ist am 29.01.2027 fällig. Danach gilt der letzte Arbeitstag jedes Monats. Bei sieben Jahren Restlaufzeit und monatlicher Zahlung umfasst der Plan 84 Monatsraten bis Dezember 2033. Die Rate ist durch die spätere Nutzerentscheidung D-0122 festgelegt.

---

## D-0122 – Monatliche Annuitätenrate des Maschinendarlehens

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0030 bis D-0041 / D-0121 / CP-0161

Für die konstante monatliche Maschinenrate wird der nominale Jahreszins durch zwölf geteilt. Bei 24.000 € Hauptschuld, 84 Monatsraten und 5 % / 12 Periodenzins beträgt die regelmäßige Annuität **339,21 €**. Für die Ratenrechnung wird jede Monatsrate als eine volle Monatsperiode (30/360 = 1/12) behandelt; ein gesonderter kurzer Eröffnungszinszeitraum wird nicht angesetzt und eine Wochenendverschiebung verändert den Monatsfaktor nicht. Monatliche Zinsanteile werden auf Cent gerundet und die Schlussrate gleicht den dadurch verbleibenden Rundungsrest aus. Die ersten 83 Raten betragen 339,21 €, die 84. Schlussrate 339,57 €. Fälligkeit und Zins-/Tilgungsaufteilung folgen D-0033 bis D-0041; erste Fälligkeit 29.01.2027 gemäß D-0121.

---

## D-0123 – Quartalsweise Anpassung des Dispositionskredit-Höchstbetrags

Status: APPROVED (Nutzerentscheidung; Berechnungsstichtag und Wirksamkeitszeitpunkt durch D-0124 präzisiert)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021 bis D-0023 / CP-0163

Der Höchstbetrag des Dispositionskredits beträgt 10 % der Bilanzsumme und wird einmal pro Quartal aktualisiert. D-0124 präzisiert die Bilanzsumme zum Ende des Vorquartals als Berechnungsbasis und den ersten Tag des Folgequartals als Wirksamkeitsbeginn. Der nicht gezogene Kreditrahmen ist kein Zahlungsmittel und keine zusätzliche Passivposition; tatsächlich gezogene Beträge erhöhen Liquidität und Darlehensverbindlichkeit. Ziehungsentscheidung, Zinsanfall/-buchung und Rückführungsreihenfolge bleiben offen. Diese Festlegung ist eine Produktregel, keine allgemeine gesetzliche Kreditrahmenvorgabe.

---

## D-0124 – Stichtag und Wirksamkeit der quartalsweisen Kreditrahmenberechnung

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0123 / CP-0165

Der Höchstbetrag von 10 % der Bilanzsumme wird anhand der Bilanzsumme zum Ende des Vorquartals berechnet und gilt ab dem ersten Tag des folgenden Kalenderquartals. Für den Simulationsstart am 01.01.2027 wird mangels eines vorangegangenen Simulationsquartals die Eröffnungsbilanzsumme zum 01.01.2027 als Ausgangsbasis verwendet. Bei 55.300 € Bilanzsumme ergibt das für den Start einen Höchstbetrag von 5.530 €. Diese Berechnung ändert nicht die 30.000 € Eröffnungsliquidität oder den separaten 20.000-€-Restfinanzierungsrahmen. Ziehungs- und Rückführungsregeln bleiben offen.

---

## D-0125 – Manuelle Dispositionskreditziehung zur Deckung eines Zahlungsfehlbetrags

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0021 / D-0123/24 / CP-0168

Reicht die verfügbare Liquidität am Fälligkeitstag nicht für eine eigene fällige Vollzahlung, kann der Spieler manuell eine Dispositionskreditziehung in Höhe genau des Fehlbetrags wählen. Die Ziehung ist nur möglich, wenn der Fehlbetrag den noch freien Kreditrahmen nicht überschreitet. Bei ausreichendem Rahmen erhöht die Ziehung die Liquidität und die Darlehensverbindlichkeit um denselben Betrag; anschließend wird die Rechnung vollständig bezahlt. Es gibt keinen automatischen Draw. Lehnt der Spieler ab oder reicht der freie Kreditrahmen nicht aus, scheitert der Vollzahlungsversuch vollständig; Teilzahlung und negative Liquidität bleiben ausgeschlossen. Zinszeitpunkt/-periodik und Rückführung bleiben offen.

---

## D-0126 – Automatische Rückführung des Dispositionskredits aus Kundeneingängen

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0110 / D-0120 / D-0123 bis D-0125 / CP-0171

Geht eine Kundenzahlung ein, wird eine bestehende gezogene Dispositionskreditschuld automatisch zuerst zurückgeführt. Die Rückführung entspricht höchstens dem niedrigeren Betrag aus Kundeneingang und offener Disposchuld. Ein danach verbleibender Betrag steht als freie Liquidität zur Verfügung. Die Rückführung vermindert Zahlungsmittel und Dispositionskreditverbindlichkeit; die Kundenzahlung vermindert zugleich die Forderung. Diese Tilgung erfolgt vor den eigenen Zahlungsversuchen desselben wirksamen Simulationstags gemäß D-0120. Andere Zahlungseingänge sind von dieser Entscheidung nicht erfasst. Zinszeitpunkt/-periodik und die Rückführung außerhalb von Kundeneingängen bleiben offen.

---

## D-0127 – Tägliche Berechnung und monatliche Belastung des Dispositionszinses

Status: APPROVED (Nutzerentscheidung)
Quelle: Nutzerantwort im A01-Entscheidungsdialog vom 2026-10-27
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0123 bis D-0126 / CP-0174

Der Dispositionszins wird täglich berechnet und am Monatsende einmalig als Sammelposten belastet. Zusammen mit D-0126 gilt: Kundeneingänge reduzieren zuerst die gezogene Disposchuld; der für jeden Tag maßgebliche gezogene Saldo ist die Grundlage der täglichen Berechnung. Tageszählbasis, Rundungszeitpunkt, exakte Reihenfolge der Zinsbuchung gegenüber anderen Finanzereignissen am Monatsende sowie Rückführung aus anderen Eingangstypen bleiben offen. Es wird kein Zinssatz ergänzt.

---

## D-0128 – V1-Anfangsbestand und marktbezogene Materialpreis-Basis

Status: APPROVED (Nutzerentscheidung für den V1-Szenariostart)
Quelle: Nutzerauftrag vom 2026-10-27: Anfangsvorräte für die ersten drei Aufträge festlegen und Preise nach aktuellen Marktpreisen als Basisstand fixieren.
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0090 bis D-0096 / D-0123/24 / CP-0180

Für V1 bleiben 2.000 kg Stahl gemäß D-0090 erhalten. Aluminium wird auf 100 kg und Norm-/Zukaufteile werden auf 60 Stück gesetzt. Die drei Startaufträge benötigen zusammen 172 kg Stahl, 90 kg Aluminium und 56 Stück; nach vollständigem Materialverbrauch verbleiben 1.828 kg, 10 kg und 4 Stück.

Die Preisbasis zum 27.10.2026 lautet: S235JR-Rundstahl blank 1,63 €/kg netto, Aluminium EN AW-5754 H111 3 mm 9,20 €/kg netto, Schraube DIN 933, Festigkeit 10.9, M10 × 30 mm 0,57 €/Stück netto (Preisstaffel 1–99 Stück). Quellen, Abrufdatum und Abgrenzungen sind in [Materialpreis-Basisstand](../market-data/material-price-baseline-2026-10-27.md) dokumentiert. Diese Händlerreferenzpreise sind feste V1-Startwerte, keine verbindlichen Angebote oder historischen Belege; das bestehende 2-%-Jahrespreismodell gilt ab 2028 weiter.

Für den spielbaren V1-Eröffnungsbestand wird daraus ein Gesamtwert von 4.214,20 € angesetzt. Damit werden der frühere V1-Gesamtposten von 12.800 € und der Bezug des Stahlwerts auf einen bereitgestellten Vorjahresschluss für diesen Prototyp ersetzt; D-0090s Stahlmenge von 2.000 kg bleibt bestehen. Die sonstigen Eröffnungssalden bleiben unverändert, daher betragen Bilanzsumme und Eigenkapital-Restposition 46.714,20 € bzw. 15.214,20 €. Der Dispo-Höchstbetrag zum Start beträgt nach D-0123/24 folglich 4.671,42 € (10 % der neuen Eröffnungsbilanzsumme). Bank 30.000 €, Lieferantenverbindlichkeiten 7.500 €, Maschinendarlehen 24.000 € und der außerhalb der Bilanz geführte Restbudgetrahmen 20.000 € ändern sich nicht.

Diese aktuelle Händlerpreis-Basis ist eine ausdrückliche Spielvereinfachung und keine bestätigte HGB-Anschaffungskostenbewertung. Der Prototyp darf daraus keine reale oder prüfungsfähige Handelsbilanz ableiten.

## D-0129 – Deterministische Ereignis- und Periodenzuordnung für V1

Status: APPROVED (A01-V1-Modellkonvention unter dem ausdrücklichen Nutzerauftrag, offene Entscheidungen für die spielbare V1 selbst zu lösen)
Quelle: Nutzerauftrag vom 2026-10-27, nicht eindeutig geklärte V1-Entscheidungen eigenständig und wahrscheinlichkeitsbasiert festzulegen
Bezug: MG-000 / SLG-000.2 / T-0008 / D-0011 / D-0120 bis D-0128 / CP-0182

Am selben wirksamen Simulationstag werden zuerst Kundeneingänge verarbeitet und bestehende Disposchuld daraus gemäß D-0126 zurückgeführt. Danach wird die vertragliche Maschinenrate versucht; anschließend folgen eigene Lieferanten- und sonstige fällige Verbindlichkeiten in der Spielerreihenfolge. Für jeden eigenen Zahlungsvorgang gilt Vollzahlung mit Liquiditäts-Gate und gegebenenfalls manuellem Dispoabruf gemäß D-0125. Der Zahlungsstatus wird vor an diesem Tag fälliger Erinnerung/Mahnung aktualisiert; eine Mahnung wird nicht ausgelöst, wenn der Posten an diesem Tag vollständig bezahlt wurde. Bei der Maschinenverwertung zählen drei verschiedene fällige Monatsraten, die nach den vorgesehenen Versuchen unbezahlt bleiben (D-0042/43).

Ein nach Wochenendverschiebung wirksames Ereignis gehört zum Monat und Geschäftsjahr seines tatsächlichen Simulationsdatums, auch wenn das geplante Datum im Vormonat lag. Der Dispozins wird täglich auf dem tatsächlich gezogenen Saldo nach Actual/365 berechnet, ohne tägliche Rundung; die Summe des Monats wird einmalig auf Cent gerundet und als Monatssammelposten gebucht. Dies ist eine vereinfachte V1-Konvention; sie behauptet keine universelle Bankbuchungspraxis und ändert weder die rechtlichen Fälligkeiten noch die bestätigten Zahlungsziele.

Für die spielbare V1 wird SimTAX als eigener, fest terminierter Simulationsposten nach den priorisierten betrieblichen Verbindlichkeiten versucht. Der Spieler kann diesen Steuerposten nicht in der Lieferantenreihenfolge umsortieren. Das setzt weder eine echte steuerrechtliche Vollberechnung noch eine allgemeine gesetzliche Rangfolge aller Gläubiger um.

---

## D-0130 – Vertragswerte nach Angebotsannahme fixieren

Status: APPROVED (V1-Produktkonvention aus Nutzer-Playtestauftrag)
Bezug: MG-001 / SLG-001.1 / T-0022 / CP-0190

Preis und Zahlungsziel werden bei Annahme eines Angebots in den Auftragsdaten fixiert. Die Oberfläche erlaubt nach Annahme keine einseitige Änderung; eine spätere Vertragsänderung durch beiderseitige Vereinbarung wird in V1 nicht modelliert. Der kundenspezifische CNC-Fertigungsauftrag wird im Spiel als Werklieferungsvertrag nach § 650 BGB behandelt, für den grundsätzlich Kaufrecht gilt. Die Einordnung hängt im Einzelfall von Vertragsgegenstand und Vereinbarung ab. Die automatische Abnahme nach fünf Arbeitstagen ist eine Spielregel und keine pauschale Rechtsaussage zur Abnahme nach § 640 BGB.

## D-0131 – Standortwechsel als einzige Flächenänderung

Status: APPROVED (V1-Szenariokonvention aus Nutzer-Playtestauftrag)
Bezug: MG-001 / SLG-001.1 / T-0022 / CP-0190

Lager-, Büro-, Personal- und Werkstattflächen sowie Maschinenplätze sind an ein Gebäude gebunden und können nur durch Umzug in ein anderes Miet- oder Kaufobjekt geändert werden. Kaufpreise, Mieten und Gebäudegrößen sind illustrative Szenariowerte und keine aktuellen Immobilienangebote. Ein gekaufter Standort wird in V1 zum angesetzten Kaufwert bilanziert und bei Umzug zum selben Szenariobuchwert verkauft; Abschreibung, Nebenkosten, Finanzierung und rechtliche Gebäudeprüfung sind nicht simuliert.

## D-0132 – Ausbildungsplatz erfordert ausbildungsgeeignete Person

Status: APPROVED (V1-Szenariokonvention aus Nutzer-Playtestauftrag)
Bezug: MG-001 / SLG-001.1 / T-0022 / CP-0190

Ein Ausbildungsplatz kann erst besetzt werden, wenn eine beschäftigte Person die Weiterbildung „Ausbildereignung (AEVO)“ abgeschlossen hat und am Standort Kapazität besteht. Dies ist der V1-Nachweis für die im Spiel vorausgesetzte Eignung, keine vollständige Abbildung der gesetzlichen Ausnahmen und Eignungstatbestände. Maßgeblich sind BBiG §§ 27–30. Vorhandene Beschäftigte gelten im Startprofil als ausgebildete Fachkräfte und erhalten Weiterbildung; ein Ausbildungsverhältnis erzeugt erst nach Abschluss eine zusätzliche Fachkraft.

## D-0133 – Urlaub geplant versus tatsächlich genommen

Status: APPROVED (V1-Korrektur nach Nutzer-Playtest)
Bezug: MG-001 / SLG-001.1 / T-0022 / CP-0190

Vorgemerkte Urlaubstage werden erst am jeweiligen Arbeitstag als tatsächlich genommen gezählt. Jahreskontingent, Statistik und Personalverfügbarkeit unterscheiden damit Planung und tatsächlichen Verbrauch. Die V1-Planannahme beträgt 20 Arbeitstage pro Jahr bei Fünf-Tage-Woche, entsprechend mindestens 24 Werktagen bei gesetzlicher Sechs-Tage-Umrechnung gemäß BUrlG § 3.

## D-0134 – Feiertagskalender für den rechtsorientierten V1-Prototyp

Status: APPROVED (V1-Prototypkonvention unter dem ausdrücklichen Nutzerauftrag, Feiertage und geltendes Recht für den spielbaren Jahreslauf zu berücksichtigen)
Bezug: MG-001 / SLG-001.1 / T-0023 / CP-0178/0179 / D-0011

D-0011 bleibt als ursprüngliche Kernregel unverändert: Feiertage waren dort mangels Standortkalender unberücksichtigt. Für den später ausdrücklich beauftragten V1-Prototyp gilt vorsorglich die Vereinigungsmenge der im Code hinterlegten gesetzlichen Feiertage deutscher Länder als arbeitsfrei und als einheitliche Spielkalenderbasis für Simulationstag-Verschiebungen. Mangels konkretem Betriebsort ist dies eine konservative V1-Konvention, kein standortspezifischer Rechtsbefund und keine Aussage zum tatsächlich maßgeblichen Feiertagsort. Arbeitszeit an Sonn- und gesetzlichen Feiertagen ist nach ArbZG § 9 grundsätzlich untersagt, soweit keine gesetzliche Ausnahme greift; der Prototyp plant deshalb an den hinterlegten Feiertagen keine Beschäftigten ein. Tatsächliche gesetzliche oder vertragliche Fristenden bleiben vom einschlägigen Ort und der konkreten Regel abhängig; BGB § 193 und für steuerliche Fristen AO § 108 gelten jeweils in ihrem Anwendungsbereich. Die einheitliche Kalenderfunktion ist allein eine V1-Spielvereinfachung. Die Fünf-Arbeitstage-Abnahme bleibt ausdrücklich eine V1-Spielregel, keine allgemeine Rechtsfolge.

Quellen: [ArbZG § 9](https://www.gesetze-im-internet.de/arbzg/__9.html), [BGB § 193](https://www.gesetze-im-internet.de/bgb/__193.html), [AO § 108](https://www.gesetze-im-internet.de/ao_1977/__108.html).


## D-0135 – Fest verhandelte Zeitarbeitskonditionen

Status: APPROVED (V1-Modellkonvention aus Nutzeranforderung; Preisstufen als Szenariowerte)
Quelle: Nutzeranforderung vom 2026-10-27
Bezug: MG-001 / SLG-001.1 / T-0025

Vor dem ersten Zeitarbeitseinsatz wird ein fester Agenturvertrag gewählt. Der Vertrag enthält einen Grundpreis je Monat mit mindestens einer Buchung und einen Preis je gebuchter Arbeitsstunde. V1 bietet drei illustrative Verhandlungspakete: Flexibel (0 € Grundpreis/Monat, 55 €/h), Ausgewogen (120 €/Monat, 43 €/h) und Hohe Auslastung (300 €/Monat, 31 €/h). Damit sinkt der Stundenpreis mit steigendem Grundpreis; der Grundpreis wird im Nutzungsmonat einmalig berechnet. Einmal vereinbarte Konditionen bleiben fest und werden in jeder Einsatzbuchung gespeichert. Die Beträge sind Spielangebote, keine aktuellen Marktpreise oder rechtliche Tarifaussagen. Bestehende Spielstände ohne Agenturvertrag behalten ihre bisherige V1-Kondition von 45 €/h ohne Grundpreis.


## D-0136 – Selektive Konkurrenzangebote und Zuschlagsentscheidung

Status: APPROVED (V1-Modellkonvention zur Umsetzung der Nutzeranforderung)
Quelle: Nutzeranforderung vom 2026-10-27
Bezug: MG-001 / SLG-001.1 / T-0026 / CP-0195

Historischer Stand zu CP-0195, vor D-0137: Je Monat wurde eine synthetische Kundenanfrage ausgewertet. D-0137 ersetzt diese Frequenz durch eine wöchentliche Anfrage am ersten Arbeitstag der Woche. Im aktuellen V1-Stand hängt die Einladung deterministisch von Ruf, fortgeschriebenem relativem Preisprofil und Kapazitätsbelastung ab. Pro Anfrage werden nur ein oder zwei der drei Wettbewerber als Bieter ausgewählt; Auswahl und Quote sind reproduzierbar. Der Vergleich zeigt Netto-Angebot, Reputation und modellierte Lieferzeit. Nach Einreichung des eigenen Preises gewinnt die höchste gewichtete Kombination aus Reputation und Preisvorteil; eine Kundenbindungs-Komponente fließt ergänzend in den Spielerscore ein. Der gewählte eigene Preis wird in das künftige Einladungspreisprofil übernommen.

Die V1-Formel ist deterministisch: Einladungswahrscheinlichkeit = auf 18–92 % begrenzter Wert aus 50 + 0,7 × (eigener Ruf − durchschnittliche Konkurrenzqualität) + 35 × (durchschnittlicher Konkurrenzpreisindex − eigener Preisindex) − Kapazitätsabzug 9 bei mehr als fünf aktiven generierten, noch nicht ausgelieferten Aufträgen. Der Wettbewerber-Score lautet 0,3 × Reputation + 70 / Preisindex, zuzüglich reproduzierbarer Beteiligungsstreuung bis 5 Punkte; Gebote liegen um bis zu ±4 % um den jeweiligen Preisindex. Der Zuschlags-Score des Spielers lautet 0,3 × Ruf + 70 / eigenem relativen Angebotspreisindex + 0,1 × Kundenbeziehung; bei Wettbewerbern entfällt der nur für den eigenen Betrieb verfügbare Beziehungsbonus. Nach einem eigenen Gebot wird der Preisindex als 80 % vorheriger Index + 20 % neues Verhältnis aus Angebotspreis und Referenzpreis fortgeschrieben und auf 0,75–1,35 begrenzt. Diese Formeln und Spannen sind ausschließlich Spielmechanik. Die fiktiven Wettbewerberwerte sind weder reale Firmenangebote noch repräsentative Branchen- oder Marktdaten. Keine externe Rechts- oder Preisbehauptung wird damit getroffen.


## D-0137 – Wöchentlicher Marktanfragerhythmus

Status: APPROVED (V1-Modellkonvention zur Umsetzung des Nutzerfeedbacks)
Quelle: Nutzeranforderung vom 2026-10-27
Bezug: MG-001 / SLG-001.1 / T-0027 / CP-0196; ergänzt D-0136

Die bisher monatliche Verteilung wird auf eine Kundenanfrage pro Simulationswoche erhöht. Die Anfrage geht am ersten Arbeitstag der Woche in den Marktfluss. Die Auswahl des Betriebs und der ein bis zwei Konkurrenzbieter sowie der Zuschlag richten sich weiter nach D-0136. Bei mehr als fünf aktiven generierten, noch nicht ausgelieferten Aufträgen wirkt weiterhin der dokumentierte Kapazitätsabzug auf die Einladung; der Wochenrhythmus erzeugt daher mehr Auswahl, aber keine uneingeschränkte Auftragsannahme. Es ist eine V1-Szenarioannahme, keine Marktprognose.



## D-0138 – Kundenbindung als stärkerer Zuschlagsfaktor kalibrieren

Status: APPROVED (A01-V1-Kalibrierung als Reaktion auf den Jahres-Smoke; keine neue Nutzerentscheidung)
Bezug: MG-001 / SLG-001.1 / T-0027 / CP-0196; ergänzt D-0136

Der Zuschlags-Score des eigenen Betriebs verwendet 0,2 × Kundenbeziehung statt 0,1 × gemäß der ursprünglichen D-0136-Implementierung. Motivation: Bei normalen, kostenbasierten Angebotspreisen verlor der Betrieb im integrierten Jahreslauf sämtliche 25 erhaltenen Angebote, obwohl isolierte Marktregressionen funktionierten. Die höhere Gewichtung lässt bestehende Kundenbindung als Wettbewerbsvorteil wirken, ohne kostendeckende Preise pauschal unter den Referenzpreis zu drücken. Konkurrenzscores bleiben unverändert. Die Kalibrierung ist eine V1-Szenarioannahme und keine empirisch bestimmte Marktwirkung.

## D-0139 – Lernfallfolgen vom aktiven Unternehmenskonto trennen

Status: APPROVED (A01-V2-Umsetzungskonvention unter der delegierten Entscheidungsbefugnis des Nutzers; 2026-10-28)
Quelle: Nutzerauftrag zur Erstellung von Multiple-Choice-Ereignissen mit Unternehmensauswirkungen; Konkretisierung durch A01 nach Agentenreview
Bezug: MG-002 / SLG-002.3 / SLG-002.4 / T-0032

Die 450 Lernfälle stellen eigenständige, originäre Unternehmenssituationen dar. Antwortfeedback erklärt die plausiblen Auswirkungen der gewählten Handlungsoption auf das Fallunternehmen (z. B. Kosten, Liquidität, Lieferfähigkeit, Absatz, Risiko oder Zusammenarbeit). Die Antwort verändert den produktiven Jahres-Spielstand und dessen Accounting-/Ledger-State nicht. Eine spätere Überführung von Lernfällen in aktive Spielereignisse mit dauerhaften Auswirkungen benötigt einen eigenen Simulationsauftrag, kontrollierte Engine-Commands, Fachreview und Regressionsabdeckung. Diese Trennung ist eine V2-Konvention, keine allgemeine didaktische oder rechtliche Regel.
## D-0140 – Marketingkampagnen und Lieferantenpräferenz als V1-Szenariomechanik

Status: APPROVED (A01-Szenariokonvention unter delegiertem Nutzerauftrag; 2026-10-28)
Quelle: Nutzerauftrag, MG-002 / T-0031; fachlicher Cross-Review A11/A09

Die Simulation bietet zwei einmalige Kampagnen als illustrative Optionen: „Gezielte Kundenansprache“ kostet 650 € und erhöht die Einladungswahrscheinlichkeit der nächsten Marktchance um 8 Prozentpunkte; „Fachmesse und Direktvertrieb“ kostet 1.100 € und erhöht sie um 14 Prozentpunkte. Die Chance ist auf höchstens 96 % gedeckelt. Eine Kampagne wird bei der nächsten Marktchance verbraucht, auch wenn daraus keine Einladung entsteht. Kosten werden einmalig durch Finance als Cash-Ausgabe oder offene Betriebskosten erfasst und im Monatsabschluss als Marketingaufwand gezeigt. Die Werte sind keine empirischen Werbewirkungen, realen Marktpreise oder Rechtsvorgaben.

Der Spieler kann je Material einen geeigneten bevorzugten Lieferanten einstellen. Die Präferenz wirkt nur auf neue Fehlbestandsbestellungen und lässt bereits ausgelöste Bestellungen unverändert. Modellierte Lieferzeit, Lieferzuverlässigkeitsaufschlag und Szenariopreise bleiben maßgeblich; individuelle, reale Lieferantenangebote werden nicht behauptet. Der Mechanismus ist eine transparente Spielannahme.

## D-0141 – Agenturpersonalpools und spielwirksame Tageslernfragen

Status: APPROVED (A01-Umsetzung unter dem ausdrücklichen Playtestauftrag; 2026-10-28)
Quelle: Nutzeranforderung, MG-002 / T-0034

Zeitarbeitskräfte werden aus einem festen, fiktiven Personalpool der vereinbarten Agentur gebucht. Die Buchung wählt Qualifikation, Kopfzahl und Dauer: ein Arbeitstag, fünf Arbeitstage oder 20 Arbeitstage. Maßgeblich sind Simulationsarbeitstage einschließlich des im Spiel verwendeten Feiertagskalenders; liegt das Simulationsdatum arbeitsfrei, beginnt die Buchung am nächsten Arbeitstag. Vor Annahme prüft das Spiel passende verfügbare Poolmitglieder und die Arbeitsplatzkapazität für jeden gebuchten Tag. Die Personen erscheinen in der gewöhnlichen Personalplanung und werden dort Aufträgen zugewiesen; die Buchung selbst bindet sie an keinen Auftrag. Agenturprofile, Fähigkeiten, Motivation und Preise sind Modellannahmen, keine echten Agenturangebote oder arbeitsrechtliche Freigabe.

Beschäftigte und Poolkräfte erhalten je einen aktuellen Kompetenzstand und ein individuelles Entwicklungslimit für Fach-, Methoden-, Sozial- und Individualkompetenz. Maschinen- und Ausbilderqualifikationen werden getrennt als Berechtigungsmerkmale geführt. Weiterbildung und richtige Lernantworten dürfen Kompetenzstände nicht über das Entwicklungslimit erhöhen. Die Arbeitsleistung reagiert begrenzt und deterministisch auf Kompetenz und Motivation.

Auf der Übersichtsseite können pro Simulationsdatum höchstens fünf Multiple-Choice-Antworten abgegeben werden. Richtige und falsche Antworten lösen kleine sichtbare Änderungen an Ruf, Mitarbeiterkompetenz oder Motivation aus; sie erzeugen keine direkten Finanz-, Steuer- oder Ledgerbuchungen. Diese V2-Spielmechanik ersetzt für die aktive tägliche Frage den älteren Nichtmutationsgrundsatz aus D-0139; D-0139 bleibt für die separaten Lernfall-Erklärungen und Prüfungsbibliothek im Übrigen bestehen. Wirkungen sind didaktische Szenarioheuristiken, keine psychometrische oder empirische Aussage.

## D-0142 – V2-Neustartprofil, Marktberichte und BAB

Status: APPROVED (A01-Umsetzungskonvention unter dem ausdrücklichen Nutzerauftrag; 2026-10-28)
Quelle: Nutzerauftrag, MG-002 / SLG-002.2 / T-0035

Neue Spielstände beginnen im Szenariojahr 2019 als Einpersonen-Einzelunternehmen (Kleingewerbe-Szenario), mit 10.000 € Bankbestand, leerem Lager, gemieteter Münchner Garage, Werkbank und Baumarkt-Handwerkzeug. Bestehende Spielstände behalten ihr jeweiliges Startprofil. Die 2019er Preise, Flächen, Nachfrage, Mieten, Lebenshaltungskosten und Gründungsaufwände sind Modellannahmen und keine historischen Angebote oder Steuerberatung. Eine GmbH benötigt im Spiel 25.000 € Stammkapital, davon mindestens 12.500 € eingezahlt, zuzüglich einer modellierten Gründungsgebühr; eine UG benötigt voll eingezahltes Kapital und eine modellierte Gründungsgebühr. Die gesetzlichen UG-Rücklagen sind als Spielanforderung zu berücksichtigen, nicht als frei verfügbares Geld. Die Anzeige verwendet den Begriff Kleingewerbe nur als Unternehmensszenario; dies ist keine eigene Gesellschaftsform.

An jedem ersten Arbeitstag der Woche werden im V2-Profil drei Marktchancen erzeugt. Einladung und Loswahrscheinlichkeit reagieren auf Unternehmensruf, Preisposition und Kapazität. Ein Teil der Chancen wird absichtlich deutlich unter den modellierten Kosten angeboten, damit Deckungsbeiträge aktiv beurteilt werden müssen. Einzelpreise von Konkurrenzangeboten werden nicht offengelegt. Das Postfach enthält Monatsberichte mit dem Mittelwert aller drei Konkurrenzprofile sowie einer modellierten Spanne für kleine, mittlere und große Aufträge. Diese Wettbewerbswerte sind Szenarioheuristiken.

Standortwahl zeigt zehn Mietobjekte und zehn separate Kaufobjekte auf einer schematischen München-Umlandkarte. Kauf, Kreditverhandlung und Grundschuldszenario sind getrennte Abläufe. Maschinenmiete benötigt passende Flächen und Fachqualifikation; Standort-, Lieferanten-, Personal-, Markt- und BAB-Wirkungen sind dynamische Spielmodelle. Der BAB wird aus gebuchten Monatskosten, tatsächlichen Raum-/Maschinenanteilen und protokollierten Arbeits-/Maschinenstunden abgeleitet. Privatentnahmen werden als Entnahme und nicht als betrieblicher Aufwand behandelt. Diese Regeln sind weder ein prüfungsfähiger Abschluss noch eine Rechts-/Steuer- oder Marktauskunft.
## D-0143 – V2-Anfragekalender, Angebotsantwort und Werkzeugbestand

Status: APPROVED (A01-Umsetzungskonvention unter dem ausdrücklichen Nutzerauftrag; 2026-10-28)
Quelle: Nutzeranforderung, MG-002 / T-0036

Im 2019er V2-Profil entstehen Kundenanfragen an drei innerhalb der fünf Arbeitstage je Woche rotierenden Werktagen. Wochenenden und im Spiel geführte Feiertage erzeugen keine Anfragen. Die Rotation macht Eingangstage planbar und verhindert einen festen wöchentlichen Bündelungstag. Unbeantwortete Anfragen sind drei bis fünf Kalendertage verfügbar; die Dauer ist pro generierter Anfrage reproduzierbar festgelegt. Nach Einreichung eines Nettoangebots und Zahlungsziels wartet der Kunde ein bis drei Kalendertage. Der spätere Ausgang wird bis zum Entscheidungstag nicht vorweggenommen oder als Vertrag verbucht. Die Preis-/Rufbewertung bleibt Szenariomodell; Einzelpreise der Konkurrenz werden nicht offengelegt. Der Legacy-/2027-Ablauf bleibt bei sofortiger Entscheidung.

Generierte Fertigungsaufträge zeigen erforderliche Fähigkeiten. CNC zählt nur dann als verfügbar, wenn eine Person sowohl CNC-Kompetenz als auch die für CNC-01 geführte Maschinenberechtigung hat. Fehlende Anforderungen werden rot ausgewiesen. Das Datum in der Oberfläche wird gelb hervorgehoben, wenn der Reststundenbedarf offener Produktionsaufträge die verfügbare Tageskapazität aus einsatzfähigem Stammpersonal und heutigen Zeitarbeitsstunden übersteigt. Das ist ein grober Arbeitslastindikator, keine garantierte Terminprognose.

Der Baumarkt bleibt für fehlmengenbedingte Material-Notbeschaffung verfügbar und kann je Material als bevorzugter Lieferant gesetzt werden. Zusätzlich werden dort drei fiktive Werkzeuge tageweise vermietet. Mietkosten werden als Betriebskosten erfasst; die Rückgabe erfolgt zum gespeicherten Arbeitstag. Der Inventarreiter unterscheidet tatsächlich geführte Materialbestände, Arbeitsmittel und Maschinen; Computer ohne Anfangsbestand werden als nicht vorhanden ausgewiesen. Fristen, Preise, Materialien und Leihkonditionen sind Spielannahmen, keine realen Händlerangebote.
## D-0144 – Auftragsgebundener Werkzeugverleih und Maschinenskills

Status: APPROVED (A01-Umsetzungskonvention unter dem ausdrücklichen Nutzerauftrag; 2026-10-28)
Quelle: Nutzeranforderung, MG-002 / T-0037

Die Baumarkt-Werkzeugauswahl ist auf Spezialwerkzeuge begrenzt, die ein angenommener, noch offener Auftrag im aktuellen Profil verlangt. Der Katalog zeigt diese Werkzeuge nur dann an, wenn der Bedarf besteht. Eine Buchung umfasst genau ein Gerät; das Zahlenfeld bestimmt ausschließlich die Mietdauer in Arbeitstagen. Der Arbeitsgang kann an einem Tag ohne gemietetes, verfügbares Werkzeug nicht fortschreiten. Mietpreis und Gerätekatalog sind Spielannahmen.

Mietmaschinen führen die benötigten Fachskills und Maschinenberechtigungen als Daten. Die Inventaransicht zeigt beide Anforderungen an. Die CNC-Produktion verlangt im Modell CNC-Kompetenz und CNC-01-Berechtigung. Das Logo in der Kopfzeile führt jederzeit zur Übersichtsansicht.
## D-0145 – Lagerbelegung, Beschaffungsvorlauf und Versandfertigwaren

Status: APPROVED (A01-Umsetzungskonvention unter dem ausdrücklichen Nutzerauftrag; 2026-10-28)
Quelle: Nutzeranforderung, MG-002 / T-0038

Rohmaterial und Fertigware belegen gemeinsam die verfügbare Lagerfläche. Dashboard und Inventar zeigen belegte sowie maximale Kapazität in m²; im Lager werden Stahl, Aluminium und Zukaufteile einzeln geführt. Fertigware bleibt nach Produktionsabschluss als V2-Status `VERSANDBEREIT` eingelagert. Erst die Aktion „Auftrag aus Lager versenden“ setzt das Versanddatum, gibt Fertigwarenfläche frei und startet die Abnahmefrist. Eine Fertigung, die den verbleibenden Platz überschreiten würde, wartet. Ein überfülltes Lager verzögert angelieferte Bestellungen, bis Fläche frei wird.

Das V2-Lieferantenmodell unterscheidet lokale Baumarkt-Sofortversorgung und Onlinebestellung. Der Baumarkt ist teurer, hat null Lieferzeit und endliche Materialbestände. Onlinebestellungen nutzen Mindestmengen, mehrtägige Werktags-Lieferzeiten, feste Versandkosten je Materialposition und ein reproduzierbares Verzögerungsrisiko. Ist Baumarktbestand erschöpft, wird der Rest online bezogen. Die Bestell-/Liefer-/Versandwerte sind Spielheuristiken und keine realen Händlerangebote oder Marktpreisbehauptungen. Der Legacy-Spielpfad behält seinen bisherigen automatischen Versand.

## D-0146 – Profilabhängige Preisfortschreibung und quartalsweise Dispo-Basis

Status: APPROVED (A01-Korrektur zur Umsetzung bestehender Produktentscheidungen; 2026-10-28)
Quelle: Cross-Agent-Review zu T-0039; D-0123, D-0124, D-0128 und D-0142

Für das V2-Startprofil 2019 beginnt die modellierte jährliche Preisfortschreibung im Januar 2020. Für das Legacy-V1-Startprofil 2027 bleibt das bestätigte Preisniveau im Startjahr unverändert; die Fortschreibung beginnt im Januar 2028. Das übernimmt bestehende, profilgebundene Annahmen und ist keine Marktprognose.

Das quartalsweise Dispolimit gilt ab dem ersten Tag eines Quartals und verwendet den Zustand zum Ende des Vorquartals (zum Simulationsstart die Eröffnungsbasis). Die vereinfachte Aktivabasis umfasst Bankcash, offene Forderungen, aktuellen Rohmaterialbestand zu aktuellen Szenariopreisen, den direkt-materialbezogenen Wert noch nicht ausgelieferter Aufträge, gekaufte Immobilien und den Buchwert gekaufter Betriebsausstattung. Der Prototyp bildet keinen vollständigen HGB-Abschluss und keine historische Durchschnittsbewertung dieser Limitbasis ab.

Materialeinkäufe mit modelliertem Lieferantenbeleg belasten Cash in Höhe von Nettoaufwand plus positionsweise berechneter SimTAX; der Kosten-/Materialaufwand bleibt netto und Vorsteuer wird separat verrechnet. Der ungezogene Disporahmen bleibt außerhalb der Zahlungsmittel. Es wird kein zusätzliches Nutzerproduktentscheidungsrecht aus dem Review abgeleitet.

## D-0147 – Tagesfragen- und Prüfungsmodus mit gemeinsamer Inhaltsbibliothek

Status: APPROVED für gemeinsame Bibliothek, getrennte Spielwirkungen und Auswahlregeln; Kernstufen und 90 Ergänzungen durch A09 geprüft (T-0041/CP-0224). Redaktionelle Einordnung, keine psychometrische/IHK-Kalibrierung.
Quelle: Nutzerauftrag T-0041; A09-Review vom 2026-10-29; [Lernfragenstufen und Wiederholung](../learning/lernfragen-schwierigkeitsstufen-und-wiederholung.md)

Dashboard und Prüfungs-/Übungsmodus ziehen Fälle aus derselben WBQ-/HSQ-Bibliothek. Das Mengenziel beträgt 20 Fälle je Stufe und Fach. A09s redaktionelle Denkoperations-Zuordnung der 450 Kernfälle ist am 2026-10-29 eingearbeitet; die Laufzeit prüft 20/15/15 Kernfälle pro Fach und erreicht mit Ergänzungen 20/20/20. A09 hat alle 90 Ergänzungen nach der dokumentierten Nacharbeit unabhängig geprüft und PASS erteilt (T-0041/CP-0224). Tages- und Prüfungsmodus besitzen weiterhin getrennte Sitzungen und lokale Lernfortschrittsschlüssel. Nur Antworten im Dashboard können innerhalb des Fünf-Antworten-Tageslimits kleine modellierte Ruf-, Kompetenz- oder Motivationswirkungen auslösen; sie erzeugen keine Buchungen. Prüfungsantworten verändern weder Spiel- noch Finanzzustand. Die Tagesauswahl wird je Simulationsdatum aus unterschiedlichen Bereichen/Stufen gemischt, wiederholt keinen Fall am selben Datum und bevorzugt fällige Wiederholungen. Alle Fragen und Wirkungen bleiben didaktische Szenarioannahmen; die Einstufung ist nicht psychometrisch kalibriert.

## D-0148 – Standortwechsel bei laufender grundpfandrechtlicher Szenariosicherheit

Status: APPROVED (A01-Sicherheitskonvention zur bereits modellierten Darlehensbesicherung; 2026-10-28)
Quelle: Cross-Agent-Review zu T-0039; vorhandene Immobilienkredit- und Grundschuldmechanik

Solange ein Immobiliendarlehen eine Grundschuld-Szenariosicherheit am aktuellen Standort führt und eine Restschuld besteht, ist der Verkauf dieses Standorts im Spiel gesperrt. Der Umzug kann nach vollständiger Tilgung fortgesetzt werden. Eine Ablösung aus Verkaufserlös, Zustimmung des Kreditgebers oder ein Sicherheitenwechsel ist nicht simuliert. Die Sperre ist eine konservative Produktvereinfachung und keine allgemeine Rechtsaussage über jede Immobilienveräußerung.

## D-0149 – V2-Arbeitsplatzausstattung, Verschleiß und Anschaffungsfinanzierung

Status: APPROVED (A01-Umsetzungskonvention aus Nutzerauftrag; fachlicher Review/QA bleibt Ticketarbeit)
Quelle: Nutzerauftrag vom 2026-10-28; [EStG § 7](https://www.gesetze-im-internet.de/estg/__7.html), [EStG § 6](https://www.gesetze-im-internet.de/estg/__6.html), [BMF AfA-Tabellen](https://www.bundesfinanzministerium.de/Web/DE/Themen/Steuern/Steuerverwaltungu-Steuerrecht/Betriebspruefung/AfA_Tabellen/afa_tabellen.html?7de29e68_page=2&cd6c62dc_page=8), [AfA-Tabelle AV](https://www.bundesfinanzministerium.de/Content/DE/Standardartikel/Themen/Steuern/Weitere_Steuerthemen/Betriebspruefung/AfA-Tabellen/Ergaenzende-AfA-Tabellen/AfA-Tabelle_AV.pdf)
Bezug: MG-002 / SLG-002.2 / T-0040 / CP-0217

Die Arbeitsplatzbereiche Büro/Beschaffung, Werkstatt und Lager/Versand erhalten jeweils mindestens drei Ausstattungskategorien mit je zehn kaufbaren Varianten. Szenariowerte für Gerätepreise, Verschleiß, Effektstärken und Nutzungsdauern sind keine aktuellen Marktangebote oder empirischen Produktivitätsdaten. Zustand/Verschleiß wird unabhängig vom steuerlichen Buchwert geführt. Der Prototyp behandelt Anschaffungen bis einschließlich 800 € als sofort abzugsfähige GWG-Szenariooption; darüber wird linear nach einer passenden angenommenen Nutzungsdauer abgeschrieben. Mietgegenstände werden nicht als eigenes Anlagevermögen abgeschrieben. Materialbestände werden verbraucht und sind keine AfA-Anlagegüter. EStG § 6 enthält außerdem eine optionale Sammelpostenregel für selbständig nutzbare bewegliche Anlagegüter zwischen 250 € und 1.000 €; der Prototyp simuliert diese Wahl derzeit nicht. Das Modell ist kein Steuerprogramm und deckt Einzelfallvoraussetzungen, Vorsteuer, Poolwahl, Nutzungsanteile, tatsächliche Nutzungsdauer oder vollständige Bilanzierung nicht ab.

Ein Ratenkauf ist eine eigene, illustrative Finanzierung und keine Leasingoption. Nur Spezialwerkzeuge können im zusätzlichen Ausstattungskatalog gemietet werden. Ratenkauf wird angeboten, wenn der Preis das Bankguthaben übersteigt und der Fehlbetrag in den freien Rahmen passt. Der Höchstrahmen greift die bestehende quartalsweise 10-%-Finanzierungsentscheidung auf; bestehende gezogene Dispo-, Immobilien- und Ausstattungsschulden werden auf diesen vereinfachten Rahmen angerechnet. Vertragszins 8 % p. a. und 12 Monatsraten sind Spielwerte. Diese Verschuldungs-/Kreditregel behauptet keine bankübliche Kreditwürdigkeitsprüfung und setzt keine rechtliche Kreditobergrenze.

## D-0150 – Aufgabenrechte von A12 Browser Playtest

Status: APPROVED (A01-Governancekonvention im Rahmen des ausdrücklichen Nutzerauftrags; 2026-10-29)
Quelle: Nutzerauftrag zur Einrichtung eines Browser-Playtest-Agenten; T-0042 / CP-0219

A12 – BROWSER_PLAYTEST ist für explorative visuelle und funktionale Prüfungen im Browser sowie reproduzierbare Übergaben von Spielsituationen an den Nutzer zuständig. A09 behält automatisierte Qualitätssicherung, Testabdeckung und Release-Gates. A12 darf den lokalen Browser in isolierten Testprofilen bedienen und QA-Artefakte, Screenshots sowie separate Test-Speicherstände/Fixtures erstellen. A12 darf keinen Produktcode, keine Simulations-/Finanzregeln, keinen autoritativen oder persönlichen Spielstand und keine Schema-/Architekturentscheidung verändern; ebenso sind Commit, Push, Merge und Deployment ausgeschlossen. Wenn ein Testzustand eine Änderung am Produkt oder einen Debug-Importpfad erfordert, beantragt A12 einen separaten, adressierten Auftrag an A01. Nutzer-Rückfragen und Testübergaben laufen ausschließlich über A01. Diese Rollenkonvention erteilt keine Architekturfreigabe.

## D-0151 – V2-Arbeitsblöcke, Beschaffung und vorzeitige Kreditablösung

Status: APPROVED (A01-Szenariokonvention unter dem laufenden Nutzerauftrag; 2026-10-29)
Quelle: Nutzerauftrag zu Personalplanung, Inventar, Lagerbeschaffung und Krediten
Bezug: MG-002 / SLG-002.2 / T-0045 / CP-0225

Produktionsaufträge werden in geordnete Arbeitsgänge zerlegt. Mitarbeiterzuweisungen per Drag-and-drop gelten für den jeweiligen Tagesplan; der Engine-Index verhindert, dass ein Folgeschritt vor Abschluss seines Vorgängers arbeitet. Nach vollständigem Auftragsabschluss steht verbleibende Tageskapazität für den nächsten Auftrag zur Verfügung. Nicht passende, kranke, beurlaubte oder in Weiterbildung befindliche Beschäftigte können nicht zugewiesen werden. Werkbank/Spannmittel erfüllt im Szenario die passende einfache Spannmittelanforderung, aber ersetzt weder CNC-Maschine noch CNC-Berechtigung.

Manueller Baumarkteinkauf bindet je nach Menge 1 bis 4 Arbeitsstunden; Material geht nach Abschluss des Einkaufsblocks in den Bestand. Onlinebestellungen beachten je Lieferant die Mindestmenge, eine modellierte Lieferzeit von 4 bis 6 Arbeitstagen sowie das vorhandene Verspätungsrisiko. Eine eingetroffene Lieferung wird erst nach einem 0,5-Stunden-Warenannahmeblock zum verfügbaren Bestand. Versandfertige Aufträge benötigen einen 1-Stunden-Versandblock mit PACK-Kompetenz. Die Arbeitszeiten sind Szenarioannahmen.

Online-Lieferanten bieten Mengenrabatte von 2 %, 4 % und 7 % ab modellierten Schwellen 250, 500 und 1.000 Mengeneinheiten. Zusätzlich ist ein persönlicher Beziehungsrabatt von bis zu 8 % ab Beziehungswert 60 möglich; vorhandene Zuverlässigkeitsaufschläge und Versandkosten bleiben wirksam. Das sind illustrative Spielwerte, keine beobachteten Händlerkonditionen.

Für das V2-Profil verwendet die nächste Auftragsreferenz einen Stückwert von 180 € zuzüglich eines deterministischen Zuschlags von 0 bis 90 €. Der Lieferzielhorizont beträgt 12 bis 20 Arbeitstage. Beide Werte sind balancierte Szenariowerte und keine Marktpreisbehauptung oder Lieferzeitgarantie.

Aktive Kredite werden nur mit positivem Saldo angezeigt. Vorzeitige Ablösung bucht das verbleibende Kapital aus ausreichendem Bankguthaben; die Simulation setzt dabei keine Vorfälligkeitsentschädigung an. Reale Kreditverträge können andere Ablösebeträge und Bedingungen vorsehen. Dies ist keine Aussage zu gesetzlichen Kündigungsrechten.

## D-0152 – Einheitlicher Neustart für 2019- und 2027-Profil

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-10-30)
Quelle: Nutzerauftrag „das 2019er darf außer dem Starttag nicht vom 2027er abweichen“
Bezug: MG-002 / SLG-002.2 / T-0049 / CP-0230

Neue Spielstände der Profile 2019 und 2027 verwenden denselben Betriebs-, Personal-, Inventar-, Auftrags-, Markt-, Raum-, Finanz- und Regelstand. Der einzige beabsichtigte Unterschied ist das Startdatum (2019-01-01 bzw. 2027-01-01); jahresabhängige Simulationseffekte laufen relativ zum jeweiligen Startdatum. Beide Profile beginnen als Einzelunternehmen in derselben gemieteten Garage mit 10.000 € Bankguthaben, leerem Lager, ohne Forderungen, Verbindlichkeiten, Darlehen, Maschinen oder Aufträge sowie mit dem Inhaber als einziger Arbeitskraft und derselben Grundwerkbank/Handwerkzeugausstattung.

Die früheren 2027-Neustartannahmen mit 30.000 € Bankbestand, OP, Vorratswerten, CNC-Maschine, Maschinendarlehen und drei Beschäftigten bleiben historische Fach-/Teststände und gelten nicht für neu angelegte Spiele. Legacy-Regressions dürfen diese Daten nur über ausdrücklich benannte Test-Fixtures initialisieren; sie sind keine alternative produktive 2027-Neustartvariante. Dieser Beschluss gleicht die Neustartprofile an und ändert keine Architektur oder Datenbankschemata.

## D-0153 – Tagesbelastung von Beschäftigten und Inhaber

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-10-30)
Quelle: Nutzerantwort nach Durchsicht der Empfehlungen aus dem manuellen Jahrestest
Bezug: MG-002 / SLG-002.2 / T-0050

Die Belastung wird relativ zu acht Stunden dargestellt: 8 h = 100 %, 10 h = 125 %. Angestellte und Zeitarbeitskräfte können im V2-Szenario höchstens zehn Stunden an einem Arbeitstag eingesetzt werden. Nur der Spieler als Inhaber darf die Zehnstundengrenze überschreiten; die V2-Szenariogrenze beträgt zwölf Stunden bzw. 150 %. Für jede am selben Tag geleistete Inhaberstunde oberhalb von zehn sinkt seine Motivation um 1,5 Prozentpunkte; die Überlast wird im Ereignisprotokoll ausgewiesen. Die CNC bleibt auf acht operative Stunden je Arbeitstag begrenzt.

Die Tageshöchstgrenze ist keine vollständige Abbildung des Arbeitszeitrechts. Für Beschäftigte gelten daneben die gesetzlichen Ausgleichszeiträume und Ruhezeitvorgaben; diese V2-Regel allein weist keine rechtliche Konformität des Dienstplans nach. Sie ändert weder historische V1-Kernwerte noch Schema oder Architektur.

## D-0154 – Automatische Tagesplanung auf 100 % begrenzen

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-10-30)
Quelle: Nutzeranweisung zur automatischen Arbeitsplanung
Bezug: MG-002 / SLG-002.2 / T-0050 / CP-0234

Die automatische Tagesplanung weist jeder Person höchstens acht Arbeitsstunden zu (100 %). Arbeit oberhalb dieses Umfangs darf nur durch eine explizite manuelle Tageszuweisung des Spielers oder einer Führungskraft freigegeben werden. Bei einer solchen manuellen Freigabe gelten die Obergrenzen aus D-0153: höchstens zehn Stunden für Beschäftigte und Zeitarbeit; der Inhaber kann bis zwölf Stunden gehen, mit Motivationsabzug oberhalb von zehn Stunden. Die CNC-Kapazität bleibt acht Stunden je Arbeitstag. Eine allgemeine manuelle Zuweisung ist die bewusste Mehrarbeitsfreigabe für diesen Tag; unzugewiesene Restarbeit bleibt automatisch auf 100 % begrenzt.

## D-0155 – Review-, Retro- und Analysefrequenz

Status: APPROVED (ausdrückliche Nutzeranweisung; 2026-10-30)
Quelle: Nutzeranweisung zur Reviewfrequenz nach Bestätigung CP-0257
Bezug: MG-002 / Control Plane / CP-0258–CP-0259

Gebündelte Review, Retro und Analyse finden nach jedem 250. CP statt: CP-0250, CP-0500, CP-0750 usw. Die CP-Nummerierung wird nicht zurückgesetzt. Zusätzlich wird nach jedem erfolgreichen Commit und nach jedem erfolgreichen Push eine Review/Retro ausgelöst. Zwischen diesen Auslösern wird keine Analyse allein wegen eines einzelnen CP oder Arbeitsauftrags angefragt. Diese spätere Regel ersetzt die ältere Routineformulierung, nach jedem Arbeitsauftrag eine Analyse anzubieten. Frühere bestätigte CPs und MCPs bleiben unverändert; die aktuelle Nutzeranweisung gilt für die zukünftige Ablauffrequenz.

## D-0156 – SimTAX-Vorsteuer auf V2-Inventaranschaffungen

Status: A01-Szenarioregel unter der ausdrücklichen Nutzerdelegation, fehlende Entscheidungen selbst zu treffen; 2026-10-30
Quelle: T-0040-Umsetzung und A03-Review des Code-/Entscheidungsabgleichs
Bezug: MG-002 / SLG-002.2 / T-0040 / D-0113 / D-0149 / CP-0253 / CP-0260

Für im V2-Katalog gekaufte Betriebsausstattung wird die modellierte SimTAX von 19 % auf den Nettokatalogpreis als separater Vorsteuer-Simulationsbetrag in der jeweiligen Monatsperiode erfasst. Cash bzw. finanzierter Kaufpreis ist brutto; Anlagen-/GWG-Basis und Buchwert bleiben netto. Ein periodenübergreifender SimTAX-Guthabensaldo wird nach der vorhandenen V2-Periodenlogik fortgeschrieben. Dies ist eine ausdrücklich begrenzte, didaktische Szenarioregel. Sie bildet keine vollständige Prüfung von Steuerstatus, ordnungsgemäßer Rechnung, Vorsteuerabzugsberechtigung, Ausschlüssen, Nutzungsanteilen oder tatsächlicher Umsatzsteuer ab und erteilt keine Steuerfreigabe. D-0149 bleibt historisch unverändert; D-0156 präzisiert die spätere V2-Implementierung nur für Inventaranschaffungen. D-0113 bleibt maßgeblich für deren V1-Scope.

## D-0157 – Auftraggeber entscheidet über die Abnahme; Dispo als Bankposition darstellen

Status: APPROVED (ausdrückliche Nutzeranweisung nach Browser-Test; 2026-10-30)
Quelle: Nutzer-Testfeedback zur Abnahme und Bank-/Dispoanzeige
Bezug: MG-002 / SLG-002.2 / T-0057 / CP-0261

Die Abnahme einer gelieferten Leistung ist eine Entscheidung des Auftraggebers/Empfängers. Die Auftragnehmer-Oberfläche darf weder eine Abnahme erklären noch eine Zurückweisung im Namen des Kunden auslösen. Der bestehende F3-Prüfzeitraum von fünf Arbeitstagen bleibt bestehen; dessen automatische Folge wird als auftraggeberseitiges Simulationsereignis protokolliert. Eine Kundenablehnung ist ebenfalls als Kundenereignis zu führen. Die automatische F3-Szenarioregel wird dadurch nicht als allgemeine Rechtsfolge dargestellt.

Für die Finanzanzeige ist die Bankposition Bankguthaben minus gezogener Dispo. Ein negativer Betrag wird mit Minuszeichen und roter Hervorhebung angezeigt. Der vereinbarte Disporahmen steht klein direkt unter der Bankposition; genutzter und noch freier Rahmen werden dort ergänzend ausgewiesen. Verfügbare Liquidität einschließlich freier Kreditlinie bleibt als separate Kennzahl erkennbar. Buchungs-/Finanzierungslogik und Ledger werden durch diese Anzeige nicht geändert.

## D-0158 – Zeitarbeitsbuchung bis Rückgabe und mehrere Tagesblöcke

Status: APPROVED (ausdrückliche Nutzeranweisung; 2026-10-30)
Quelle: Browser-Testfeedback zur Agentur-Personalplanung und Mitarbeiter-Zeitleiste
Bezug: MG-002 / SLG-002.2 / T-0059 / CP-0263

Nicht gebuchte Mitarbeiterprofile der Zeitarbeitsagenturen werden in der Spieloberfläche verborgen. Angezeigt werden nur gebuchte Kräfte. Eine Buchung beginnt am nächsten Arbeitstag, falls der Buchungstag arbeitsfrei ist, und bleibt bis zur ausdrücklichen Rückgabe über den Knopf am Mitarbeiter aktiv. Die Buchung ist nicht an einen Auftrag gebunden. Das bestehende Agenturmodell berechnet Stunden für aktive Einsatztage und den vereinbarten Grundpreis für aktive Monate.

Die Tagesplanung erlaubt mehr als eine manuelle Tätigkeit pro Mitarbeiter und Arbeitstag. Zusätzliche Tätigkeiten werden in der Reihenfolge der Zuweisung an die Tagessequenz angehängt. Verfügbarkeits-, Qualifikations-, Abhängigkeiten- und Tagesstundenprüfungen gelten weiter; automatische Planung bleibt auf 8 Stunden begrenzt, manuelle Planung auf die bestehende persönliche Obergrenze. Die manuelle Kapazität wird nicht durch parallele Belegung derselben Person vervielfacht.

## D-0159 – Fragenkatalog abgenommen; Pflicht-Lernereignisse außerhalb V2

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-10-30)
Quelle: Nutzerbestätigung im Gespräch: „Die aktuelle Spielversion funktioniert und ist von mir abgenommen“; „Die Fragen nehme ich hiermit ab“; spätere Lernereignisse sind Teil der größeren Vision, nicht V2.
Bezug: MG-002 / SLG-002.4 / T-0061 / CP-0265

Der aktuelle Fragenkatalog ist vom Nutzer abgenommen. Die Sammlung bleibt ein fortlaufend gepflegter Bestandteil des Spiels. Später gemeldete Qualitätsmängel werden als normale Inhaltswartung bearbeitet und machen die bestätigte Fragenabnahme nicht rückwirkend ungültig. Eine neue Version des Katalogs kann regulär erneut geprüft und verbessert werden.

Lernfragen, die als verpflichtende Ereignisse erscheinen und beantwortet werden müssen, bevor der Simulationsarbeitstag fortschreitet, gehören zur größeren Spielvision. Sie sind ausdrücklich kein Abnahmekriterium und kein Blocker für V2. Damit wird weder festgelegt, in welche spätere Version diese Funktion fällt, noch wie sie konkret umgesetzt wird.

Die Nutzerbestätigung des Gerätebelegs für das aktuelle iPhone-/iPad-Testpaket ist in CP-0265 festgehalten; sie ist eine Abnahmebeobachtung, keine zusätzliche Produktregel.

## D-0160 – V2-Preissemantik und Phase-8-Finanzreihenfolge

Status: A01-Szenariokonvention unter der ausdrücklichen Nutzerdelegation, nicht eindeutig beantwortete Produktentscheidungen selbst zu treffen; 2026-10-30
Quelle: Bestehende Nutzerentscheidungen zur Rangfolge der Kundeneingänge (D-0120), zu SimTAX (D-0053–0059/D-0113–0114) und die spätere Delegation: unklare Implementierungsentscheidungen für V1/V2 selbst nach der wahrscheinlichsten, branchenplausiblen Lösung treffen.
Bezug: MG-002 / SLG-002.2 / T-0062 / CP-0267–0268

Diese Konvention gilt nur für das V2-Garagenprofil und die dort neu entstehenden Geschäfte. Sie ändert keine V1-Regel, keinen historischen Legacy-Spielstand und keine reale Steuer-/Rechtsaussage.

**Betragssemantik:** Der im Angebot eingegebene und nach Annahme vertraglich fixierte Kundenpreis ist ein Nettoszenario-Preis. Die Rechnung weist den Nettopreis und die nach den bestehenden SimTAX-Regeln separat berechnete 19-%-SimTAX aus; der Bruttobetrag ist der Zahlbetrag. Der Einzelpreis im Simulationskatalog für Lieferanten ist ebenfalls ein Nettoszenario-Preis. Eine SimTAX-Vorsteuerkomponente wird nur bei den bereits nach D-0113/D-0114 beziehungsweise D-0156 modellierten qualifizierten Rechnungsarten ergänzt. Die App behauptet damit weder einen bestimmten Steuerstatus (einschließlich § 19 UStG) noch tatsächliche Steuerkonformität; diese Begrenzung bleibt sichtbar.

**Finanzereignisse:** Am wirksamen Simulationstag werden Finanzereignisse genau einmal in Phase 8 gebucht; bei Wochenendverschiebung bestimmt der wirksame Tag die Periode. Die Reihenfolge lautet:

1. Fällige Kundeneingänge ohne eigenes Liquiditäts-Gate; je Eingang wird eine gezogene Disposchuld gemäß D-0126 zuerst bis höchstens zur Höhe des Eingangs zurückgeführt.
2. Fällige feste Raten mit Vollzahlungs-/Cash-Gate in stabiler Priorität: Maschinendarlehen, Immobiliendarlehen, Anlagen-/Ausstattungsraten. Innerhalb derselben Kategorie gilt Fälligkeit, dann stabile Vertrags-ID.
3. Sonstige fällige/erneut fällige eigene Betriebsposten in der gespeicherten Spielerreihenfolge; Gleichstände werden nach Fälligkeit und stabiler Posten-ID aufgelöst.
4. Fällige SimTAX-Zahlungen als eigene, nicht umsortierbare Position nach der bestehenden Periodenlogik.
5. Erst nachdem alle Zahlungen versucht wurden, folgen Erinnerung, formelle Mahnung und Statusfortschreibung für weiterhin offene Posten. Am selben wirksamen Tag vollständig bezahlte Posten erhalten keine neue Erinnerung/Mahnung.
6. Der tägliche Dispozins wird nach der bestehenden Zinsregel abgegrenzt; monatliche Belastung bleibt nach D-0127/D-0129.

Kein Teilzahlungsversuch, keine automatische Dispoziehung und keine neue Strafe entstehen aus dieser Konvention. Der manuelle exakte Abruf nach D-0125 bleibt auf ausdrücklich unterstützte fällige eigene Rechnungen beschränkt; er wird nicht auf Immobilien- oder Anlagenraten erweitert. Kreditartspezifische Retry-/Verwertungsfolgen bleiben unverändert; keine Folge wird neu erfunden. Statusverarbeitung ist technisch von Zahlungsversuchen zu trennen, damit die festgelegte Reihenfolge tatsächlich gilt.

D-0129 bleibt der V1-Vertrag; D-0160 ergänzt ausschließlich V2. Diese Szenarioreihenfolge ist keine allgemeine Bank-, Branchen-, Rechts- oder Gesetzesrangfolge.

## D-0161 – Aktuelle Rechtslage und versionsübergreifendes Rechtsrahmenregister

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-10-31)
Quelle: Nutzeranweisung im Gespräch; Rechtsrahmenregister [docs/legal/legal-framework-register.md](../legal/legal-framework-register.md)

Für rechtlich relevante Spielregeln und Produktentscheidungen gilt jeweils die aktuelle Rechtslage zum dokumentierten Prüf- bzw. Release-Stichtag, unabhängig vom simulierten Start-/Wirtschaftsjahr des Profils. Historische Szenarien übernehmen kein historisches Recht, außer ein ausdrücklich als historischer Rechtsfall gekennzeichnetes Lern-/Spielereignis dokumentiert den damaligen Rechtsstand.

Alle bisherigen und zukünftigen rechtlich relevanten Entscheidungen werden zentral im Rechtsrahmenregister mit D-ID/Ticket, aktueller Primärquelle, Rechtsstand, Prüfdatum, Geltungsbereich, Spielregel/Abweichung und Impactpfad geführt. Vor Abschluss jeder Version ist das gesamte Register auf Aktualität zu prüfen. Bei Rechtsänderungen werden vor Release alle betroffenen Spezifikationen, Decision-Log-Stellen, Simulation/Accounting/UI, Lerninhalte, Tests und Releasebelege aktualisiert; A08 dokumentiert Quellen und Auswirkungen, die Fachrollen setzen Updates um, A09 prüft das Gate. Nutzer- oder Agentenentscheidungen überschreiben geltendes Recht nicht. Vereinfachungen werden als Spielregeln gekennzeichnet und nicht als Rechtskonformität ausgegeben.
## D-0162 – V3-Kalkulationsbasis, BAB-Rundung und Kennzahlenperiode

Status: APPROVED (ausdrückliche Nutzerbestätigung aller sechs Vorschläge; 2026-10-31)
Quelle: Nutzerantwort auf die sechs nummerierten Entscheidungspunkte in [A01-Entscheidungsübersicht T-0067](a01-t0067-v3-entscheidungsuebersicht.md): „1. ja 2. ja 3. ja 4. ja 5. ja 6. ja“
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0063 / T-0065 / T-0066 / T-0067 / CP-0277–CP-0278

Für V3 gilt:

1. `R` in Angebots- und Produktkalkulation ist der Nettoplanpreis. Eine SimTAX-Komponente wird nicht in `R` einbezogen. D-0160 bleibt auf V2 beschränkt; diese Entscheidung erweitert weder V1 noch V2 und trifft keine Steuer-/Rechnungsentscheidung für andere Versionen.
2. DB I zieht ausschließlich ausdrücklich als variabel klassifizierte Einzelkosten ab. Direkte Arbeits- und Maschinenkosten werden getrennt ausgewiesen. Zusätzlich wird das Ergebnis nach direkten Einzelkosten angezeigt. Nicht als variabel klassifizierte direkte Kosten werden nicht stillschweigend in DB I abgezogen.
3. BAB-Rechnungen behalten intern ihre Dezimalpräzision. Veröffentlichte Währungswerte werden centgenau dargestellt; erforderliche Restcent werden nach dem Verfahren der größten ungerundeten Restfraktion verteilt. Bei gleichem Rest entscheidet die stabile Kostenstellen-ID aufsteigend. Verteilungssummen müssen auf die Ausgangskosten abstimmen.
4. Bei Einreichung eines Angebots werden die verwendete Kosten- und BAB-Version als Kalkulationssnapshot festgehalten. Nicht angenommene Entwürfe dürfen bei geänderten Sätzen neu berechnet werden. Nach Annahme bleiben der Vertragspreis und der zugehörige Snapshot unveränderlich; Plan-Ist-Abweichungen werden separat ausgewiesen. Dies genehmigt kein Schema und keine Architektur.
5. Ein Gesamt-DB-I von −0,01 € bis einschließlich +0,01 € gilt als „centnah“. Betrag und Vorzeichen bleiben sichtbar. Außerhalb dieses Intervalls wird aus dieser Entscheidung keine weitere prozentuale Warnschwelle abgeleitet.
6. Operative Angebots-, Kosten- und Ergebniskennzahlen werden Kalendermonaten zugeordnet. Jahreswerte bilden Summe bzw. Abschluss der zwölf Kalendermonate. Cash und offene Posten werden zusätzlich als Stichtagswerte ausgewiesen. Makroperioden bleiben durch diese Regel unverändert.

Die Entscheidung betrifft ausschließlich die dokumentierte V3-Kalkulations- und Kennzahlensicht.
 Sie erzeugt keine Buchungen oder Finanzwerte, setzt keine konkreten Kosten-/Marktparameter fest und ist keine Schema-, Architektur-, Steuer- oder Rechtsfreigabe.

## D-0163 – V3-MRO, Rechtsformumfang und Zusammenschlüsse

Status: APPROVED (ausdrückliche Nutzerantwort auf drei gebündelte A01-Fragen; 2026-10-31)
Quelle: Nutzerantwort: „1. ja, 2. gmbh & Co. KG soll noch in V3 spielbar sein. AG, eG und GmbH aA sollen in die Zielliste als noch zuzuordnen aufgenommen und zur Entscheidung vor Releas V3 markiert werden. 3. ja“
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0063 / T-0064 / V3-15 / V3-20 / V3-21 / D-0100–D-0102 / D-0161

1. **MRO-Zukunftspfad:** D-0102s inflationsorientierter simulierter MRO-Zukunftspfad gilt auch für V3, wenn keine realen EZB-Daten für den betreffenden Zeitraum vorliegen. Die konkrete Szenarioformel, Verzögerung und Unsicherheit sind von A02/A08 als Modellparameter transparent festzulegen. Ein MRO-Indikator löst keinen automatischen Reset bestehender Kreditverträge aus. Bestehende V1-/V2-Verträge und V2-Scope D-0160 bleiben unverändert.
2. **V3 spielbare Rechtsformen:** Der Umfang wird um die **GmbH & Co. KG** erweitert; sie muss als spielbarer V3-Fall berücksichtigt und quellengeprüft werden.
3. **Weitere Rechtsformkandidaten:** **AG, eG und „GmbH aA“** werden in der Zielliste als noch zuzuordnende Kandidaten geführt. Ihre Aufnahme in den V3-Spielumfang ist vor dem V3-Release ausdrücklich zu entscheiden; diese Entscheidung ist nicht vorweggenommen. Die Schreibweise „GmbH aA“ ist vor einer rechtlichen Zuordnung zu klären, da die amtlichen Rechtsformbezeichnungen unter anderem „GmbH“, „AG“ und „Kommanditgesellschaft auf Aktien (KGaA)“ unterscheiden. A08 soll die gemeinte Form mit A01 klären und keine neue Rechtsformbezeichnung erfinden.
4. **Unternehmenszusammenschlüsse:** V3 umfasst spielbare Kooperationsfälle (mindestens gemeinsamer Einkauf/Arbeitsgemeinschaft) und Konzentrationsfälle (mindestens Anteilserwerb/Unternehmenskauf). Gesetzliche Verschmelzungen nach UmwG werden nicht in diesen V3-Spielumfang aufgenommen und bleiben spätere Folgearbeit.
5. D-0161 gilt unverändert: Es ist der aktuelle Rechtsstand zum Prüf-/Releasezeitpunkt anzuwenden, nicht automatisch der historische Rechtsstand des Spieljahres.

Die konkreten Übergangs- und Rechtsformfolgen müssen vor V3-Release quellengeprüft sein. Diese Entscheidung genehmigt keine pauschale Rechtskonformität, keine Steuer-/Rechtsberatung und keine Architektur- oder Schemaänderung.
## D-0164 – Klarstellung „GmbH aA“ als GmbH & Co. KGaA

Status: APPROVED (ausdrückliche Nutzerklarstellung; 2026-10-31)
Quelle: Nutzerantwort auf die A01-Rückfrage: „Ja, GmbH & Co. KGaA“
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0064 / V3-20 / D-0163

Die in D-0163 zunächst wörtlich als „GmbH aA“ erfasste noch zuzuordnende Rechtsform meint **GmbH & Co. KGaA**. Sie wird in der V3-Zielliste unter dieser Bezeichnung als zusätzlicher Kandidat geführt. Wie bei AG und eG ist vor V3-Release ausdrücklich zu entscheiden, ob sie in den V3-Spielumfang aufgenommen wird. Die Klarstellung erweitert nicht die bereits bestätigte V3-Spielbarkeit der GmbH & Co. KG. A08 prüft die konkrete gesellschaftsrechtliche Ausgestaltung und Primärquellen; keine Rechts-/Steuerfreigabe wird durch die Zielaufnahme vorweggenommen.
## D-0165 – V3 vorläufige Steuerkomponente und einheitliches Zahlungsziel

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-10-31)
Quelle: Nutzerantwort auf die A01-Einzelfragen zu V3-Rechnungs-/Steuer- und Fälligkeitsregeln: „1. 19% bis V5 2. 14 tage für alle, bis Rechnungsstellung separat betrachtet wird.“
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0069 / D-0013–D-0020 / D-0157 / D-0161–D-0162

1. Für die V3-Simulation wird bis zur erneuten Prüfung im Rahmen von V5 eine Steuerkomponente von 19 % auf steuerpflichtige Umsätze als vorläufige Szenarioregel verwendet. Sie bleibt getrennt vom Nettoplanpreis `R` nach D-0162 und ist in Angebot, Rechnung, Forderung und Zahlung nur dann auszuweisen bzw. zu berücksichtigen, wenn der Umsatz im Szenario steuerpflichtig ist. Das ist keine Behauptung, dass jeder Betrieb oder Umsatz zwingend 19 % unterliegt; Rechtsform, Kleinunternehmerregelung, Steuerbefreiungen und abweichende Steuersätze sind durch diese Zwischenregel nicht modelliert und vor V5 gesondert zu prüfen.
2. Bis die Rechnungsstellung separat fachlich ausgearbeitet ist, gilt für alle V3-Kunden- und Lieferantenposten ein einheitliches Zahlungsziel von 14 Kalendertagen. Die bisher dokumentierten Fälligkeitsanker, Ankertagszählung und Wochenendverschiebung werden dadurch nicht verändert. Die Regel entscheidet weder, wann eine Leistung abrechenbar ist, noch wann eine Rechnung auszustellen ist; Rechnungsausstellung, Bemessungsgrundlage, Steuerstatus und konkrete Fälligkeit bleiben als getrennte Ereignisse sichtbar.
3. Diese V3-Zwischenregeln ersetzen für V3 abweichende 30-Tage-Standardziele, soweit sie auf Kunden- oder Lieferantenposten angewandt würden. Sie ändern V1/V2 nicht und genehmigen keine Schema-/Architekturänderung. A03 muss die Finance-Brücke so begrenzen, dass keine steuerliche oder fälligkeitsspezifische Buchung ohne ausdrücklich vorliegende Rechnungs-, Status- und Datumsdaten entsteht.

Rechtsbezug: UStG § 12 (Regelsteuersatz für steuerpflichtige Umsätze) und § 19 (Kleinunternehmerregelung); siehe amtliche Primärtexte im Rechtsrahmenregister. Die 19-%-V3-Szenarioregel bleibt ausdrücklich vereinfacht.
## D-0166 – Vereinfachte V3-Rechnung aus abgeschlossenem Auftrag

Status: APPROVED (A01-Szenarioannahme gemäß Nutzerauftrag, bei fehlender Festlegung die wahrscheinlichste spielbare Lösung zu wählen; 2026-10-31)
Quelle: Ableitung aus D-0162 (`R` als Nettoplanpreis; SimTAX außerhalb von `R`), D-0157 (Kunden-/Empfängerentscheidung), D-0165 (19-%-V3-Szenarioregel und 14 Kalendertage), A02-T-0069-Evidenz-Handoff und A08-Rechtsreview.
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0069 / D-0013–D-0017 / D-0112 / D-0157 / D-0162 / D-0165

Für den einfachen V3-Szenariopfad gilt bis zur separaten Rechnungsmodellierung:

1. Ein Auftrag wird erst abrechenbar, wenn die Fertigungs-/Lieferleistung im Run belegt und die positive Kunden- bzw. bevollmächtigte Empfängerentscheidung nach D-0157 vorliegt. Verkäufer oder Auftragnehmer dürfen die Kundenentscheidung nicht auslösen.
2. Nach dieser positiven Entscheidung wird eine einzelne vereinfachte Rechnungsposition über den unveränderten, angenommenen Nettoplanpreis `R` erzeugt. Der Nettopreis wird nicht neu berechnet oder geändert. Für diesen V3-Standardmodus gilt diese Position als steuerpflichtig und erhält die 19-%-Szenariokomponente nach D-0165; Steuerbefreiungen, ermäßigte/0-%-Umsätze und §19-Kleinunternehmerstatus sind nicht modelliert und dürfen nicht als geltendes Recht für jeden Betrieb dargestellt werden.
3. Das Rechnungsdatum ist das Datum des belegten positiven Kundenentscheids. Die Kundenfälligkeit wird anhand des späteren Datums aus belegter Leistung und Rechnungsdatum bestimmt; Ankertagszählung und Wochenendverschiebung folgen D-0013–D-0017. Damit beträgt das V3-Zahlungsziel 14 Kalendertage unter D-0165. Diese Ereignisfolge ist eine vereinfachte Produktregel und keine allgemeine handels-/steuerrechtliche Aussage über Abnahme, Rechnungslegung oder Umsatzrealisierung.
4. Rechnung, Steuerkomponente, Bruttoforderung, Zahlungseingang und Cash bleiben separate Finanzereignisse. Diese Entscheidung allein erzeugt keine Buchung. Supplier-Invoice-/Payment-Verarbeitung folgt den bestehenden Lieferantenankern; die Rate für Supplier-Payables bleibt 14 Kalendertage gemäß D-0165.

D-0112 gilt weiterhin ausdrücklich nur für V1; D-0166 definiert den eng begrenzten V3-Pfad neu. V1/V2 werden nicht geändert. Keine Schema-/Architekturfreigabe.
## D-0167 – Leistungsdatum für V3-Szenario-Rechnungen

Status: APPROVED (A01-Szenariokonvention nach A02-Cross-Review; 2026-10-31)
Quelle: A02-Choreografie trennt `performanceDate`, `deliveryDate` und `acceptanceDate`; A02-Belegprojektion liefert für jeden abgeschlossenen Arbeitsgang ein datiertes Abschlussereignis. A02-Cross-Review CP-0318-Vorbereitung stellte fest, dass D-0166 das konkrete Leistungsdatum nicht auswies.
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0069 / D-0013–D-0017 / D-0157 / D-0165–D-0166

Für den begrenzten V3-Szenario-Rechnungspfad gilt als Leistungsdatum das Datum des zuletzt abgeschlossenen, im Vertragssnapshot geforderten Fertigungsarbeitsgangs. Das Lieferdatum und das Datum der positiven Kunden-/bevollmächtigten Empfängerentscheidung bleiben separate Ereignisdaten und werden nicht als Leistungsdatum umetikettiert. Das Rechnungsdatum bleibt nach D-0166 das Datum der positiven Kundenentscheidung. Der Kunden-Fälligkeitsanker ist das spätere Datum aus dem belegten letzten Arbeitsgangabschluss und dem Rechnungsdatum; 14 Kalendertage, Ankertagszählung und Wochenendverschiebung folgen D-0013–D-0017 und D-0165.

Dies ist eine eng begrenzte Spiel-/KLR-Periodisierung. Sie behauptet keine allgemeine gesetzliche Definition des Leistungszeitpunkts, ändert keine Vertrags-/Abnahmeregel und erzeugt allein keine Buchung. Fehlt ein belegtes Abschlussdatum für einen vertraglich geforderten Arbeitsgang, bleibt die Rechnung `pending/non-posting`.
## D-0168 – V3-Basisregel für tatsächliche Kundenzahlung

Status: APPROVED (A01-Szenariokonvention im Rahmen des Nutzerauftrags, offene Entscheidungen selbst mit der wahrscheinlichsten spielbaren Lösung zu schließen; 2026-10-31)
Quelle: D-0110 (vom Nutzer bestätigter vollständiger Kundeneingang am Fälligkeitstag ohne eigenes Cash-Gate, bisher ausdrücklich V1), D-0120 (Kundeneingang vor eigenen Zahlungsversuchen desselben Tages), Nutzerbestätigung D-0165 (14 Kalendertage für alle V3-Kunden-/Lieferantenposten), V3-06 (End-to-End-Auftrag einschließlich Zahlung).
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0069 / D-0110 / D-0120 / D-0165–D-0167

Als einfacher V3-Basisfall wird eine offene D-0166-Szenario-Rechnung am vertraglichen Fälligkeitstag vollständig bezahlt. Der Kundeneingang wird ohne Gate durch den eigenen Bankbestand erfasst, erhöht Bank/Cash und vermindert die Bruttoforderung; er erzeugt keinen zweiten Erlös. Bereits gezogene eigene Liquiditätslinien werden nach den dafür einschlägigen Nutzerregeln behandelt. Bei zeitgleichen Vorgängen ist der Kundeneingang vor eigenen Zahlungsversuchen desselben wirksamen Tages verfügbar.

Bis zu einem ausdrücklich modellierten Verspätungs-/Ausfallereignis wird keine Zahlungsmoralwahrscheinlichkeit, Teilzahlung, Mahnung oder Kundenausfall erfunden. Rechnungen mit Fälligkeit nach dem Simulationsende bleiben offen; Zahlung wird weder vor Fälligkeit noch rückwirkend bei Run-Restore gebucht. Ereignis-ID und Quellenreferenz müssen stabil/replay-sicher sein. Dies ist eine vereinfachte V3-Spielkonvention, keine reale Zahlungsgarantie, kein Branchenmittel und keine Rechtsfolge. V1/V2 bleiben unverändert; D-0168 erweitert D-0110 ausschließlich für den D-0166-V3-Basisfall.

## D-0169 – Synthetischer V3-Nachfragekanal aus Makroaktivität

Status: A01-Szenariokonvention nach ausdrücklicher Nutzervorgabe, offene V3-Entscheidungen eigenständig spielbar zu schließen; 2026-10-31
Quelle: Nutzerauftrag zur fortgesetzten eigenständigen V3-Bearbeitung; A08-Makroquellen-/Eignungsreview und A02-T-0063-Simulationsvertrag; A11-Reassessment CP-0338. Öffentliche Quellen liefern aggregierte Reihen, keine Münchner Einzelgebotsdaten oder firmenspezifischen Nachfrageelastizitäten.
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0063 / T-0065 / T-0069 / D-0161–D-0168

Für den gemeinsamen V3-Szenariolauf gilt als ausdrücklich **synthetische, nicht empirisch kalibrierte Spielannahme** ein begrenzter Nachfragekanal:

1. `demandIndex = 100 + activityGapPct`.
2. `demandFactor = clamp(demandIndex / 100, 0.90, 1.10)`.
3. Die Basis beträgt fünf synthetische Marktanfragen je Simulationswoche. Die erwartete Wochenmenge ist `5 × demandFactor`; der ganzzahlige Wert wird seed-stabil durch floor plus Bernoulli-Ziehung des Restes bestimmt.
4. Neutrale Aktivitätslücke oder fehlende Markt-Exposition führt zu Faktor 1.0 und damit zum unveränderten Basispfad. Dieselbe Run-ID/Seed/Modellversion und dieselben Inputs müssen dieselbe Anfragefolge erzeugen.
5. `activityGapPct`, Faktor, angewandte Kappung und erzeugte Anfragen bleiben im Makro-/Markttrace mit Szenario- und Modellversion sichtbar. Der Wert von fünf Anfragen, die 1:1-Übertragung und die ±10-%-Kappung sind reine V3-Szenarioparameter; sie sind weder Branchenwerte noch Rechts-, Wirtschaftsprognose oder empirische Kalibrierung.
6. Der Nachfragekanal verändert keine individuellen Angebotspreise, Vertragspreise, Kosten, Kapazitäten, Buchungen, Steuern, Forderungen, Verbindlichkeiten oder Cash. Eine Makroänderung selbst erzeugt stets 0,00 € Finanzwirkung. Jede spätere monetäre Wirkung bedarf eines getrennten, autorisierten Vertrags-/Leistungs-/Finanzereignisses gemäß A03.

Die Konvention gilt nur in V3 und nur nach bestandenen A02-Regressionen sowie fachlichem A03-Nichtbuchungsreview und unabhängiger A09-Prüfung. V1/V2, reale Marktbehauptungen und öffentliche Datenquellen bleiben unverändert. Es wird keine Architektur- oder Schemafreigabe erteilt.
## D-0170 – FIFO-Spielbewertung eigener Fertigwaren (V3)

Status: APPROVED (ausdrückliche Nutzerbestätigung der A03-Empfehlung; 2026-11-01)
Quelle: A03-Empfehlung in der T-0066-Entscheidungsvorlage; Nutzerantwort „Ich folge der Empfehlung von A03“.
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0066 / D-0162 / D-0170

Für den nichtbuchenden V3-Spiel-KLR-Pfad eigener Fertigprodukte gilt FIFO je Produkt/SKU: die zuerst hergestellten, belegten Fertigwarenlose werden zuerst versandt und bewertet. Sortierung erfolgt nach Produktionsdatum, dann stabiler Losfolge und Los-ID. Teilentnahmen verteilen den verbleibenden Loswert centgenau; Rundungsreste verbleiben im Los und werden bei seiner letzten Entnahme vollständig aufgelöst.

Ein bewertetes Los verlangt explizite Quellenreferenzen für Materialkosten, direkte Fertigungsarbeit, Maschinenleistung und Fertigungsgemeinkosten sowie die abgeschlossenen Produktionszuweisungen und die Produktionsmenge. Entwicklungsaufwand wird nicht in den Fertigwarenwert eingerechnet. Fehlen belegte Werte oder decken bewertete FIFO-Lose die Versandmenge nicht, bleibt COGS `pending`; der physische Versand wird dadurch nicht verhindert. Der Versandwertabgang und COGS müssen mengen- und centgenau übereinstimmen.

Diese V3-Konvention erzeugt keine Erlös-, Steuer-, Cash- oder Hauptbuchbuchung und ist keine Freigabe einer handelsrechtlichen Bilanzbewertung. HGB §255 nennt Material-/Fertigungskosten und angemessene Fertigungsgemeinkosten als Herstellungskostenbestandteile; §256 erlaubt FIFO/LIFO für gleichartige Vorräte unter GoB-Voraussetzungen, ordnet FIFO aber nicht allgemein an. Die Umsetzung ersetzt keine Prüfung der Anwendbarkeit im konkreten Unternehmen. V1/V2 bleiben unverändert.

Amtliche Quellen: https://www.gesetze-im-internet.de/hgb/__255.html und https://www.gesetze-im-internet.de/hgb/__256.html.

## D-0171 – Governance-Nachweise aus CP-0500

Status: APPROVED (ausdrückliche Nutzerbestätigung, 2026-11-05)
Quelle: Nutzerantwort auf Governance-Vorschläge 1–3 und separate Einfrierungsfrage zu CP-0500/MCP: „1. ja“; zuvor bestätigte Vorschläge 2 und 3 sowie Freeze ebenfalls „ja“.
Bezug: MG-002 / T-0097–T-0108 / CP-0500 / MCP-2026110401

1. Quellen-/Fragenkorpora erhalten vor Review ein versioniertes Pfadmanifest mit Auswahlregel, Dateitypen, Ausschlüssen, Nenner, SHA-256 und Disposition je Quelle. Lesbarkeit/OCR, Inhaltsabdeckung, Kompetenzmapping und Nutzungsrechte bleiben getrennte Gates. Korpusänderungen erzeugen eine neue Manifestversion.
2. CP/MCP und Abschlussberichte weisen Autor, Mitwirkende, Fachreview und unabhängige QA getrennt aus. Nicht ausgeführte Prüfungen sind ausdrücklich markiert; A01-Selbstreview gilt nicht als unabhängige QA.
3. Für jedes Deliverable werden Domain-/Eventvertrag, Runtime/API, Schema/Persistenz, produktive Finanzmutation und Release getrennt mit Status, D-ID oder `NEIN/PROPOSED`, autorisierender Rolle und Beleg erfasst. Ein Review oder eine technische Umsetzung begründet keine fehlende Freigabe; die Dokumentation schafft keine neue Autorität.
4. CP-0500 und MCP-2026110401 sind nach Abschluss der A02–A12-Schlussreviews und ausdrücklicher Nutzerbestätigung am 2026-11-05 eingefroren. Spätere Änderungen oder Erkenntnisse werden ausschließlich in einem neuen CP dokumentiert; historische Dateien bleiben unverändert.

## D-0172 – Nutzungsfreigabe für bereits extrahierte T-0084-Analyseergebnisse

Status: APPROVED (ausdrückliche Nutzerfreigabe; 2026-11-05)
Quelle: Nutzeranweisung: „Ich erteile dir die Lizenz für die extrahierten Ergebnisse, da die originalen Dateien bereits gelöscht sind.“
Bezug: MG-002 / SLG-002.1 / T-0084 / Manifest v1–v3 / CP-0501

Der Nutzer autorisiert die interne Projektnutzung der bereits vorhandenen, nicht wortgetreuen extrahierten Analyseergebnisse aus den T-0084-Berichten: abstrakte Themen-/Kompetenzcluster, Antworttiefenrubrik, Qualitätsbefunde und Kandidaten-Crosswalks. Die Freigabe deckt keine Wiederherstellung, Öffnung, Verbreitung oder weitere Extraktion aus den ursprünglichen Prüfungsdateien ab. Die 129 Originaldatensätze bleiben als gelöscht und für Originaldatei-Projektnutzung nicht freigegeben klassifiziert.

Aus den Analyseergebnissen dürfen eigenständig formulierte Lernmaterialien und Redaktionskriterien abgeleitet werden. Originalfragen, Antworten, Lösungen oder charakteristische Zahlen-/Antwortkombinationen werden nicht übernommen oder rekonstruiert. Die Freigabe begründet keine Aussage über Rechte Dritter an den ursprünglichen Prüfungsdateien und keine Prüfungsgewichtung, Vollabdeckung, Rechtsstand- oder IHK-Kalibrierung.

Für aktuelle Rechtsinhalte sind weiterhin aktuelle amtliche Quellen zu prüfen. Diese Entscheidung ist eine eng begrenzte Nutzerautorisierung für vorhandene abgeleitete Analyseartefakte; sie ändert nicht die Disposition der Originaldateien in den historischen Manifestversionen.

## D-0173 – V3-Lieferantenprofile und getrennte Invoice-/Payment-Evidence

Status: APPROVED (ausdrückliche Nutzerentscheidungen; 2026-11-07)
Quelle: Nutzerantworten zu A03s T-0077-Entscheidungsvorlage: Option „B – drei Profile“, Übernahme der vorgeschlagenen Testwerte, Rechnungsdatum als Anker für 14 Tage und Bankänderung erst durch ein separates ausgeführtes Zahlungsevent.
Bezug: MG-002 / T-0069 / T-0077 / D-0128 / D-0165 / D-0166

Für den V3-Beschaffungsszenariopfad werden drei synthetische Lieferantenprofile modelliert. D-0128 dient ausschließlich als ausdrücklich gekennzeichneter Rechenanker für diese Szenarioangebote; die Werte sind keine aktuellen Händlerangebote oder V3-Marktbeobachtungen und ändern die historische D-0128-/V1-Aussage nicht.

- Lokaler Händler: Materialanker B × 1,20; am selben Simulationstag verfügbar, begrenzte Menge, keine Mindestmenge, 0 € Fracht.
- Onlinehändler: B × 0,95; 5 Kalendertage Lieferzeit, 7,50 € Fracht je Bestellung, keine Mindestmenge. Ein zusätzliches Verzögerungsrisiko wird erst wirksam, wenn seine Höhe als eigener Seed-Parameter festgelegt ist.
- Großhandel: B × 0,88; 8 Kalendertage Lieferzeit, Mindestmenge 100 kg für Halbzeug bzw. 100 Stück für Normteile, 0 € Fracht.

Eine angenommene Lieferantenofferte friert Preis, Menge/Einheit, Fracht, Liefer- und Zahlungsbedingungen als unveränderliche Vertrags-/Bestellquelle ein. Wareneingang bleibt ein physisches Mengenereignis und erzeugt für sich weder Rechnung noch AP-Saldo oder Cashwirkung. Nach akzeptiertem Wareneingang darf ein separates Rechnungsevidenzereignis mit ausdrücklich gespeichertem Rechnungsbetrag, Währung, Steuerstatus, Rechnungstag und Belegreferenzen erzeugt werden. Es bleibt zunächst nichtbuchend. Das bestätigte Zahlungsziel beträgt 14 Kalendertage; der explizite Rechnungstag ist der Fristanker. Das konkrete Datum muss als Rechnungsdatum im Ereignis stehen; es wird nicht aus bloßem Bestelldatum oder Angebot abgeleitet.

Bank/Cash ändert sich nur durch ein separates, autorisiertes und ausdrücklich ausgeführtes Zahlungsevent mit Rechnung/AP-Referenz, Zahlungstag, Betrag, Währung und Quellenbeleg. Bestellung, Wareneingang und Rechnungsnachweis allein verändern den Bankbestand nicht. Diese Entscheidung genehmigt keine automatische Fälligkeitsexekution, Teilzahlung, neue Kontierung, Steuerbuchung, Schema-/Architekturänderung oder allgemeine Finanzfreigabe. Bestehende Liquiditätsregeln und erforderliche A03-Fachreviews bleiben anwendbar.

Alle Preisaufschläge/-abschläge, Lieferzeiten, Fracht- und Mindestmengen sind synthetische und reproduzierbare V3-Szenarioparameter. Sie sind nicht als Branchenwerte oder Marktpreisbehauptungen auszugeben. V1/V2 bleiben unverändert.
## D-0174 – Isolierter V3-Lieferanten-OP und Zahlungsausgleich

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-11-07)
Quelle: Nutzerantwort auf A03-Finanzreview zu D-0173: „Ja – isolierter AP-Subledger“.
Bezug: MG-002 / T-0069 / T-0077 / D-0165 / D-0173

Als eng begrenzte V3-Finanzbrücke darf eine nach akzeptiertem Wareneingang erzeugte, explizite Lieferantenrechnungsevidenz einen isolierten Kreditoren-OP im Supplier-AP-Subledger erzeugen. Der offene Betrag ist der centgenau gespeicherte Rechnungsbetrag; Lieferant, Rechnung, Bestellung, Bestellzeile und Wareneingang müssen über stabile Referenzen gebunden sein. Das Rechnungsdatum ist nach D-0173 der Anker für 14 Kalendertage.

Nur ein separates, autorisiertes und ausdrücklich ausgeführtes Zahlungsevent darf den Bankbestand mindern. Es muss denselben Kreditoren-OP centgenau reduzieren und Rechnung, Lieferant, Betrag, Währung, Zahlungstag und Quellenreferenz binden. Eine Teilzahlung, automatische Zahlung oder Zahlung ohne ausreichenden verfügbaren Betrag ist durch diese Entscheidung nicht erlaubt; bestehende V3-Liquiditätsregeln gelten. Replay/Dedupe muss idempotent sein; wiederholtes Zahlungsevent darf AP oder Bank nicht erneut verändern.

Diese schmale Subledgerbrücke erzeugt keine Hauptbuch-/GL-, Steuer-, Materialbestands-, Inventarwert-, Aufwand- oder COGS-Buchung und keine umfassende Bilanzfreigabe. Rechnungsnachweis/OP und ausgeführte Zahlung bleiben getrennte Ereignisse. V1/V2 bleiben unverändert. Vor Abschluss des Slices sind A03 Finanzreview sowie A09 Replay-/Restore-/Periodenreview erforderlich.
## D-0175 – V3-Payroll aus belegter Arbeitsleistung

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „1. ja“.
Bezug: MG-002 / T-0069 / T-0077 / D-0152 / D-0171

Die V3-Payroll wird aus genehmigten, tatsächlich geleisteten Arbeitszeiten und den jeweiligen Vertrags- und gültigen Rechtsparametern aufgebaut. Bruttoaufwand, Nettoauszahlung, einbehaltene Lohnsteuer, Arbeitnehmer-Sozialbeiträge und Arbeitgeberbeiträge bleiben getrennte Beträge/Verbindlichkeiten. Inhaberentnahmen eines Einzelunternehmens sind keine Payroll und kein Lohnaufwand. Für erforderliche, aber fehlende Vertrags-, Zeit-, Steuer- oder Beitragsdaten werden keine Pauschalwerte erfunden; der betroffene Abrechnungslauf bleibt PENDING. Payroll-Auszahlungen und Abführungen benötigen jeweils eigene autorisierte Zahlungsevents.

## D-0176 – V3-Steuerarten und Abführung getrennt führen

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „2. ja“.
Bezug: MG-002 / T-0069 / T-0077 / D-0165–D-0168 / D-0171 / D-0173

SimTAX nach D-0165/66 bleibt als ausdrücklich gekennzeichnete Szenariokomponente von realen Steuerarten getrennt. Gesetzliche Steuerarten, Payroll-Abgaben, Erklärungs-/Fälligkeitsperioden und ausgeführte Zahlungen erhalten getrennte Quellen, Events und Salden. Unbekannter Lieferantensteuerstatus erzeugt keinen angenommenen Vorsteuerbetrag; der betroffene Wert bleibt PENDING. Der rechtliche Referenzstand wird vor jedem V-Release anhand aktueller amtlicher Quellen geprüft und mit Quelle, Wirksamkeit und Modellversion geführt. Steuerzahlungen ändern Bank erst durch ein eigenes ausgeführtes Zahlungsevent. Das ist keine pauschale rechtliche Freigabe jeder Steuerbehandlung.

## D-0177 – V3-Dispositionsrahmen und Zinsfluss

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „3. ja“.
Bezug: MG-002 / T-0069 / T-0077 / D-0123–D-0129 / D-0152 / D-0171

Für V3 werden die bestätigten D-0123–D-0129-Dispoentscheidungen auf das neue Startprofil übertragen: Kreditrahmen 10 % der Bilanzsumme, einmal pro Quartal anhand des Schlussstands des Vorquartals, wirksam ab dem ersten Tag des Folgequartals; für den Start gilt die belegte Eröffnungsbilanz. Draws bleiben manuell, exakt in Höhe eines zulässigen Fehlbetrags und auf den freien Rahmen begrenzt; es gibt keinen automatischen Abruf. Kundeneingänge führen gezogene Disposchuld zuerst zurück, bevor eigene Zahlungen des Tages ausgeführt werden. Dispozins wird täglich auf dem gezogenen Saldo nach Actual/365 berechnet, ohne Tagesrundung, und als Monatsbetrag einmalig auf Cent gerundet belastet. Draw, Rückzahlung und Zinsbelastung sind getrennte Events. Ungenutzter Rahmen ist weder Zahlungsmittel noch Schuld. V3-Startbilanz nach D-0180 beträgt 10.000 €; daher ist der anfängliche Rahmen 1.000 €, sofern keine neuen belegten Eröffnungspositionen hinzukommen. D-0129s übrige V1-Ereignisregeln gelten nur, soweit sie nicht außerhalb dieser Dispo-/Zinsregeln liegen und bereits separat für V3 bestätigt sind.

## D-0178 – COGS bis zur BAB-/Kostenpoollösung PENDING

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „4. B“.
Bezug: MG-002 / T-0069 / T-0077 / T-0067 / D-0170 / D-0171

V3 verwendet bis zur späteren BAB-/Kostenpoollösung keine Ersatz- oder Pauschalverteilung, um WIP, Fertigwarenherstellungskosten oder COGS vollständig zu bewerten. Eigene Fertigwarenversände folgen weiterhin der FIFO-Spielkonvention aus D-0170; ist die notwendige Istkostenbasis mangels BAB/Kostenpoolzuordnung nicht vollständig belegt, bleiben bewertete WIP-/Fertigwarenwerte und COGS PENDING. Der physische Produktions-/Versandfluss kann fortgesetzt und separat ausgewiesen werden, aber er belegt keinen finanziellen Jahresabschluss. Rohmaterialzugänge dürfen nur mit belegten Rechnungsdaten bewertet werden; die bestätigte E3-Methode des gleitenden Durchschnitts bleibt erhalten. Keine Werte werden aus Angebotsplänen als Istkosten abgeleitet.

## D-0179 – Separater V3-Hauptbuch-Postingpfad

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „5. ja“.
Bezug: MG-002 / T-0069 / T-0077 / D-0171 / D-0173 / D-0174

Ein separates, ausdrücklich autorisiertes GL-Posting darf nach fachlicher Kontierungsfreigabe dieselben D-0174-AP-/Zahlungsreferenzen als Quelldaten spiegeln. D-0174 selbst bleibt unverändert: seine Evidence-Events erzeugen weiterhin nur den isolierten AP-/Bank-Subledger und keine GL-, Steuer-, Bestands-, Aufwands- oder COGS-Zeilen. Ein GL-Mirror ist ein separates, dedupliziertes Postingereignis; er darf AP-/Bank-Cashflow weder erneut operativ ausführen noch doppelt zählen. Für jede Buchung gilt Soll = Haben auf Cent. Kontenrahmen, Eventkontierung, Storno-/Korrekturregeln, Kontrollkonten und Periodenabschluss sind vor Runtime-Buchung durch A03 zu spezifizieren und zu reviewen. Diese Entscheidung genehmigt den Domain-Postingpfad, nicht Schema, Runtime, Migration oder Release.

## D-0180 – Monetärer Eröffnungsstand des V3-Einzelunternehmens

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-08)
Quelle: Nutzerantwort auf A01s T-0077-Lösungspakete: „6. ja“.
Bezug: MG-002 / T-0069 / T-0077 / D-0152 / D-0171

Die 10.000 € Startbank des V3-Einzelunternehmens werden als Inhabereinlage/Eigenkapital der Szenarioeröffnung belegt. Die Grundwerkbank und Handwerkzeuge bleiben bis zu einer gesondert belegten Wertfeststellung außerhalb der monetären Eröffnungsbilanz; sie bleiben als physische Startausstattung im Spiel vorhanden. Nach D-0152 bestehen bei Runstart ansonsten keine Forderungen, Vorräte, Verbindlichkeiten, Darlehen, Maschinen oder Aufträge. Damit ist die monetäre Szenarioeröffnungsbilanz 10.000 € Bank = 10.000 € Eigenkapital. Sie ist eine transparente Spielannahme und keine Bewertung real vorhandener Vermögensgegenstände oder Steuer-/Bilanzberatung.

## D-0181 – Kein auswählbarer 2019-Start in V3

Status: APPROVED (ausdrückliche Nutzerentscheidung; 2026-11-08)
Quelle: Nutzeranweisung „Lösche den 2019 Start als Option.“
Bezug: MG-002 / SLG-002.2 / T-0119 / D-0152

Für das aktuelle V3-Spiel ist ausschließlich das bestätigte Startprofil mit operativem Simulationsbeginn am 04.01.2027 und finanzieller Eröffnung zum 01.01.2027 auswählbar. Ein 2019-Startprofil wird im V3-Startdialog und in der Run-API nicht angeboten oder angenommen. D-0152 bleibt als historische Entscheidung erhalten; diese Entscheidung ändert weder V1/V2 noch archivierte Läufe und Reports.

## D-0182 – Runtime/API-Implementierung von T-0119

Status: APPROVED (ausdrückliche Nutzerbestätigung „t-0119 ja“; 2026-11-08)
Quelle: Nutzerantwort auf A01s Freigabefrage zu T-0119
Bezug: MG-002 / SLG-002.2 / SLG-002.5 / T-0116 / T-0119 / T-0077 / T-0069 / D-0174–D-0180 / D-0181

A01 darf den durch T-0119 abgegrenzten V3-Runtime-/API-Slice und die zugehörige lokale Run-Save-/Restore-Versionierung umsetzen. D-0174 bleibt operative AP-/Bankquelle; der D-0179-Hauptbuchpfad bleibt ein separates, dedupliziertes Journalmirror. Nur durch bestehende D-IDs und A03s Vertragsbericht explizit belegte Beträge, Daten und Kontierungsregeln dürfen verarbeitet werden. Fehlende Payroll-, Steuer-, Zins-, Kreditrahmen-Fortschreibungs-, Materialwert-, WIP-, Fertigwaren- und COGS-Quellen müssen als PENDING erhalten bleiben. Diese Freigabe ändert keine fachliche Regel und genehmigt weder Datenbankschema/Migration noch produktive Buchungen, allgemeine Rechts-/Steuerfreigabe oder V3-Release.

## D-0183 – V3-Unterweisung und besondere Beauftragung für Arbeitsmittel

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-09)
Quelle: Nutzerantwort auf A01-Vorschlag zu T-0114: „1. ja“.
Bezug: MG-002 / SLG-002.2 / T-0114 / T-0119 / ArbSchG § 12 / BetrSichV § 12 / TRBS 1116

Im V3-Spiel ist die simulationsinterne Unterweisung ein hartes Gate vor der ersten Nutzung des jeweiligen Arbeitsmittels durch die jeweilige Person. Sie wird mindestens jährlich sowie nach relevanten sicherheitsbezogenen Änderungen wieder fällig. Bei Arbeitsmitteln mit besonderen Gefährdungen ist zusätzlich eine dokumentierte, auf Arbeitsmittel und Tätigkeit begrenzte Beauftragung erforderlich. Das Gate gilt auch für Leiharbeitskräfte. Unterweisung, berufliche Qualifikation und besondere Beauftragung bleiben getrennte Voraussetzungen.

Für die Simulation werden folgende ausdrücklich synthetische Arbeitsplanwerte verwendet: 1,0 geplante Arbeitsstunde für die Ersteinweisung je Person und Arbeitsmittelrevision; 0,5 geplante Arbeitsstunde für eine jährliche oder anlassbezogene Wiederholung. Diese Dauern sind Spielparameter und keine gesetzlich vorgeschriebenen Mindestzeiten. In-Game-Nachweise ersetzen keine reale Gefährdungsbeurteilung, Unterweisung, Befähigung oder Beauftragung. Rechtsstand ist vor jedem V-Release gemäß D-0161 erneut zu prüfen.

## D-0184 – V3-Kundengegenangebot mit einer Verhandlungsrunde

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-09)
Quelle: Nutzerantwort auf A01-Vorschlag zu T-0115: „2. ja“.
Bezug: MG-002 / SLG-002.2 / T-0115 / BGB §§ 145–150

Die kundenseitige Preisverhandlung in V3 verwendet genau eine Gegenangebotsrunde. Dies ist eine synthetische und reproduzierbare Spielannahme, kein Marktpreis- oder Branchenwert. Für Referenzpreis `R` in Cent und das bereits vorhandene Segmentgewicht `w` im Intervall 0 bis 1 gelten centgenau:

- Annahmegrenze `A = round(R × (1 + (1 − w) × 0,10))`.
- Gegenangebotsgrenze `M = round(R × (1 + (1 − w) × 0,25))`.
- Bei Spielerpreis `P ≤ A` folgt die bestehende 1–3-Kalendertage-Entscheidung.
- Bei `A < P ≤ M` legt der Kunde genau ein Gegenangebot zum Preis `A` vor. Die Spielerfrist beträgt 3 Kalendertage. Eine spätere Antwort nach Fristablauf erzeugt keinen Vertrag.
- Bei `P > M` lehnt der Kunde ab. Nach fristgerechter Spielerrevision wird eine Annahme bei `P2 ≤ A` oder Ablehnung bei `P2 > A` innerhalb der bestehenden 1–3-Kalendertage-Taktung entschieden; es gibt keine zweite Gegenrunde.

Jede Gegenofferte ist ein neues Angebot. Nur die Annahme unveränderter Vertragsbedingungen schließt den Auftrag; bis dahin entstehen kein Auftrag und keine Finanzbuchung. Mit Annahme werden Preis und Leistungsumfang als unveränderlicher Vertragssnapshot gespeichert. Konkurrenzgebote und deren Einzelpreise werden nicht offengelegt. Die Spielregel ist vor V-Releases auf Aktualität und Rechtswirkung gemäß D-0161 zu prüfen.
## D-0185 – Sofortige Annahme des exakten Kundengegenpreises
Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-09; „Ja“ zu A01s Ja/Nein/Gegenvorschlag-Frage)
Bezug: MG-002 / SLG-002.2 / T-0115 / D-0184 / BGB §§ 145–150

Diese spätere Entscheidung präzisiert und ersetzt D-0184 ausschließlich für den Fall, dass der Spieler ein vom Kunden abgegebenes Gegenangebot zum exakt gleichen Preis und mit unveränderten Vertragsbedingungen fristgerecht annimmt: Der Vertrag kommt unmittelbar mit Eingang dieser Spielerannahme zustande; eine weitere Kundenentscheidung oder 1–3-tägige Verzögerung entfällt.

Ein Spielerpreis unterhalb des Kunden-Gegenpreises ist keine Annahme dieses Gegenangebots, sondern ein neues Spielerangebot. Dafür bleibt die bestehende Kundenentscheidung innerhalb von 1–3 Kalendertagen bestehen. Ein Preis oberhalb des Kunden-Gegenpreises wird abgelehnt. Einmalige Gegenrunde, Drei-Kalendertage-Frist, unveränderte übrige Vertragsbedingungen, Preis-/Leistungssnapshot bei Annahme und das Verbot von Auftrag/Finanzwirkung vor Vertragsschluss bleiben gemäß D-0184 bestehen.

## D-0186 – Begrenzung des T-0069-V3-Mindestgates auf implementierten Finanzumfang

Status: APPROVED (ausdrückliche Nutzerbestätigung; 2026-11-09)
Quelle: Nutzerantwort auf A01s T-0069-Gatefrage: „1.“ (V3-Gate auf umgesetzten Umfang begrenzen)
Bezug: MG-002 / SLG-002.2 / T-0069 / T-0074 / T-0077 / T-0080 / D-0178 / CP-0555

Für die V3-Mindestabnahme von T-0069 müssen sämtliche im geprüften V3-Build tatsächlich implementierten und im Jahreslauf ausgelösten Finanzflüsse quellengebunden, periodenrichtig und centgenau abgestimmt werden. Nicht implementierte oder durch eine bestätigte Entscheidung vertagte Bereiche dürfen weder durch Nullwerte noch durch angenommene Werte ersetzt werden; sie bleiben im Lauf und Abschlussbericht ausdrücklich PENDING und außerhalb des V3-Gateumfangs. Insbesondere bleiben monetäre WIP-/Fertigwarenbewertung und COGS gemäß D-0178 bis zur BAB-/Kostenpoollösung PENDING. Payroll, gesetzliche Steuerabführung, Finanzierung/Dispo, Zinsen und vollständiger GL-/Jahresabschluss zählen nur dann zum aktiven Gateumfang, wenn sie im geprüften V3-Build tatsächlich implementiert und im Lauf ausgelöst sind; andernfalls sind sie als ausstehender Umfang sichtbar zu führen.

Ein PASS belegt weder vollständige Finanzbuchhaltung noch Jahresgewinn, Solvenz oder einen vollständigen Jahresabschluss. Wirtschaftliche Aussagen sind auf die nachweislich abgestimmten Flüsse zu begrenzen. Für G3/T-0074 und G7/T-0077 muss A03 den konkreten implementierten Ereignisumfang feststellen und fachlich abgleichen; A09 prüft unabhängig Abdeckung, Reproduzierbarkeit und Statuskennzeichnung. Die bestehende Gate-Matrix ist auf abweichende/veraltete G-Nummer-Bezeichnungen zu prüfen. Diese Entscheidung ändert keine fachlichen Buchungsregeln, Runtime-, Schema- oder Releasefreigabe.

## D-0187 – Synthetischer, nichtbuchender Wirtschaftlichkeitstest für T-0074/G3

Status: APPROVED (ausdrückliche Nutzerbestätigung „Ja“ zu A01s Vorschlag; 2026-11-09)
Quelle: Nutzerfreigabe für den ausdrücklich synthetischen G3-Testfall.
Bezug: MG-002 / SLG-002.2 / T-0069 / T-0074 / D-0162 / D-0178 / D-0186

Für den isolierten T-0074-Testlauf gelten folgende synthetische Annahmen:

- variable operative Szenariokosten: 35 % des je Kalendermonat belegten Netto-Umsatzes; Rundung pro Monat auf Cent;
- fixe operative Szenariokosten: 1.200,00 € je Monat;
- Privatentnahme: 1.800,00 € je Monat, separat von den operativen Kosten.

Der Netto-Umsatz wird ausschließlich aus den im Lauf quellengebunden abgestimmten `recognizedRevenueCents` übernommen. Das Ergebnis dieser Rechnung ist eine nichtbuchende Szenarioauswertung für T-0074, kein Istkosten-, Marktpreis-, Steuer-, Solvenz- oder Jahresabschlussnachweis. Die Privatentnahme ist keine Betriebsausgabe. Ein nach Privatentnahme ausgewiesener Szenarioüberschuss ist kein Bankbestand und keine Liquiditätsprognose.

Die Annahmen verändern keinen Runtime-Finanzzustand und erzeugen keine Cash-, Bank-, Forderungs-, Verbindlichkeits-, Steuer-, Bestands-, WIP-, Fertigwaren-, COGS-, BAB- oder Ledgerwirkung. D-0178 und D-0186 bleiben unverändert. `positive_operating_result` bzw. `negative_operating_result` bezeichnen ausschließlich das Vorzeichen des synthetischen Szenario-Betriebsergebnisses; sie bedeuten nicht rechtliche oder betriebswirtschaftliche Feststellung von Tragfähigkeit, Insolvenz oder Solvenz. G3 bleibt reviewpflichtig.


Review-Nachtrag D-0187 (2026-11-09): Das Szenario weist zusätzlich break_even aus, wenn das Betriebsergebnis exakt 0 Cent beträgt. Dieser Status wurde nach A03-/A09-Review ergänzt; keine Änderung an den Annahmen oder Nichtbuchungsgrenzen.

## D-0188 – V3-Release ohne erneuten Zwölfmonats-Smoke

Status: APPROVED – ausdrücklicher Nutzerauftrag vom 10.11.2026.
Quelle: „Auf ein 12 Monats Smoke verzichte ich aktuell … Nach Commit und Push der V3 Version müssen wir uns dem Performanceproblem widmen.“
Bezug: V3-12 / T-0069 / T-0074 / T-0080 / D-0186 / D-0187.

Der erneute vollständige 12-Monats-Smoke blockiert den aktuellen V3-Release nicht. Der Prüfschritt wird als WAIVED (vom Nutzer erlassen), niemals als ausgeführt/PASS dokumentiert. Historische Jahres- und partielle Laufnachweise bleiben mit ihren Grenzen erhalten. Kurze gezielte Regressionen, Browser-/Mobilprüfung, Rechtsaktualitätsprüfung und sonstige Mindestziele bleiben erforderlich. D-0186/D-0187 sowie sämtliche Finanz-/COGS-/BAB-/GL-Grenzen bleiben maßgeblich. Weitere Performancearbeit wird als T-0127 nach Commit und Push der validierten V3 fortgesetzt. Andere Produkt-/Releaseentscheidungen sind hierdurch nicht beantwortet.

## D-0189 – Zusätzliche Rechtsformen in V6

Status: APPROVED – ausdrückliche Nutzerantwort „Ja – V6 zuordnen“ am 10.11.2026.
Bezug: D-0163/D-0164, V3-20, V6 Unternehmensführung.

AG, eG, KGaA und GmbH & Co. KGaA werden V6 Unternehmensführung zugeordnet. Die GmbH & Co. KG bleibt im spielbaren V3-Scope. Die frühere Pflicht, diese Versionszuordnung vor V3-Release zu entscheiden, ist damit erfüllt; es wird keine Umsetzung der zusätzlichen Rechtsformen in V3 behauptet. V6 erfordert ihre quellengeprüfte und spielbare Ausgestaltung einschließlich Haftung, Geschäftsführung, Vertretung und Kapitalanforderungen.

## D-0190 – Behandlung einer Dispo-Limitunterschreitung

Status: APPROVED (ausdrückliche Nutzerantwort „2. a“; 2026-11-14)
Bezug: MG-002 / SLG-002.2 / T-0120 / T-0136 / D-0177

Bei der quartalsweisen Neuberechnung des Dispositionsrahmens bleibt eine bereits gezogene Schuld bestehen, auch wenn sie das neue Limit übersteigt. Es erfolgt keine automatische Zwangstilgung und keine automatische sofortige Fälligkeit. Solange der ausstehende Dispo-Hauptbetrag nicht unter dem aktuellen Limit liegt, sind weitere Ziehungen gesperrt. Fällt er unter das Limit, ist eine spätere ausdrücklich autorisierte Ziehung höchstens bis zum dann freien Rahmen möglich. Bestehende Zinsberechnung und Rückführungsreihenfolge richten sich nach D-0177, sobald der fehlende variable Zinssatz bestätigt ist.

Dies ist eine synthetische Spielregel, kein Bankvertrag oder allgemeiner Rechtsgrundsatz. Sie genehmigt keine Runtime-, Schema-, Architektur- oder produktive Buchungsänderung.
## D-0191 – Variabler Dispozins im V4-Szenario

Status: APPROVED – ausdrückliche Nutzerantwort „MRO + 5,50 Prozentpunkte“ am 2026-11-14.
Bezug: MG-002 / SLG-002.2 / V4 / T-0120 / T-0136 / D-0177 / D-0190.

Für den V4-Dispositionskredit gilt der jeweils wirksame EZB-Hauptrefinanzierungssatz (MRO) zuzüglich 5,50 Prozentpunkten. Eine Änderung des MRO wirkt ab dem amtlichen Wirksamkeitsdatum. Die Regel ist eine ausdrücklich gewählte synthetische Spielannahme und kein individuelles Bankangebot oder allgemeiner Marktzins. D-0177 bleibt für manuelle Ziehung, Limit, tägliche Actual/365-Berechnung, fehlende Tagesrundung und einmalige monatliche Cent-Rundung maßgeblich. Fehlt für einen Simulationstag ein belegter MRO-Wert oder ein ausdrücklich gekennzeichneter synthetischer Szenariowert, bleibt der betroffene Zins `PENDING`; es wird weder null noch ein Ersatzwert angenommen.

D-0191 gilt nur für V4 und ersetzt D-0023 ausschließlich für den V4-Dispozins. V1/V3 und ihre historischen Regeln bleiben unverändert. Die MRO-basierte FKQ-Zielzinskurve aus D-0108/D-0109 ist ein getrennter Mechanismus und wird nicht verändert. D-0190 bleibt für eine Limitunterschreitung maßgeblich.

Diese Entscheidung autorisiert keine Runtime-, Schema-, Architektur- oder Buchungsänderung. Die dokumentierte Regel muss vor Implementierung fachlich, rechtlich und unabhängig geprüft werden.

## D-0192 – Synthetischer MRO-Basispfad für V4

Status: APPROVED als V4-Szenarioannahme durch A01 am 2026-11-14 im Rahmen des Nutzerauftrags, Entscheidungsfragen eigenständig zu lösen; ausdrücklich keine persönliche Nutzerentscheidung über die einzelnen Makrokoeffizienten.
Bezug: MG-002 / SLG-002.2 / V4 / T-0139 / T-0136 / D-0102 / D-0163 / D-0177 / D-0191.

Für das V4-Basisszenario gilt bei fehlenden amtlichen EZB-Werten die deterministische, inflationsorientierte Modellform `MRO_synth(t) = 2,65 % + 0,50 × (Inflation_y/y(t−1) − 2,00 %)`. Der V4-Dispozins folgt D-0191: `MRO_synth + 5,50 Prozentpunkte`. Ein abgeschlossener Kalendermonat Lag gilt; synthetische Monatssätze werden jeweils ab dem ersten Tag des Folgemonats wirksam. Vorhandene amtliche EZB-Beobachtungen werden mit Quelle, Datenstand und offiziellem Wirksamkeitsdatum verwendet und bleiben von späteren Datenständen rückwirkungsfrei getrennt.

Die synthetischen Parameter sind: Referenzanker 2,65 % MRO (letzter am 2026-11-14 geprüfter amtlicher Stand, wirksam ab 2026-09-16), 0,50 lineare Steigung und 2,00 % Inflationsreferenz. Der 2%-Referenzwert orientiert sich am mittelfristigen EZB-Inflationsziel; die affine Reaktion ist unkalibriert und keine EZB-Prognose. Als V4-Warm-start wird eine normalisierte SPI-Indexvorgeschichte mit `SPI(2027-01)=100` und effektiver Ausgangsinflation von 2,00 % p.a. bis 2026-12 verwendet (`g=(1+0,02)^(1/12)`). Diese Vorgeschichte ist eine synthetische Anfangsbedingung, keine historische Preis- oder Inflationsbeobachtung. Sie ermöglicht für 2027 einen gleichmonatigen 12-Monats-SPI-Vergleich.

Parameterkennungen: `formulaId=a02.v4.mro.inflation-affine-monthly.v1`, `parameterSetId=v4-mro-synthetic-baseline-2026-11-v1`. Fehlende SPI-Eingaben, falscher Warenkorbstand oder nicht reproduzierbare Vorgeschichte führen für den betroffenen Zeitraum zu `PENDING`; kein Nullwert, Forward-fill, stiller Ersatz oder rückwirkender Zinsreset. Januar 2027 ergibt im Basisszenario synthetisch MRO 2,65 % und V4-Dispo 8,15 % p.a. Keine Kappung/Untergrenze wird ergänzt.

Dies ist eine unkalibrierte V4-Szenarioannahme, kein allgemeiner Marktsatz, Bankangebot oder Rechtsgrundsatz. V1/V3 und die FKQ-Zielzinskurve D-0108/D-0109 bleiben unverändert. Die Entscheidung genehmigt weder Laufzeitcode, Schema/Persistenz, Buchungen noch Release. A03/A04/A08/A09 müssen Finanzgrenzen, Persistenz/Replay, Rechtsabgrenzung und unabhängige Reproduzierbarkeit vor einer Implementierung reviewen.

## D-0193 – Signierte monatliche Dispozinsabrechnung bei negativen Sätzen

Status: APPROVED als V4-Szenariokonvention durch A01 am 2026-11-14 gemäß Nutzerauftrag, Entscheidungsfragen eigenständig zu lösen; keine gesonderte Nutzerantwort.
Bezug: MG-002 / SLG-002.2 / V4 / T-0141 / T-0136 / D-0177 / D-0191 / D-0192.

Der wirksame Dispozins bleibt nach D-0191 und D-0192 `MRO + 5,50 Prozentpunkte` ohne zusätzlich erfundenen Floor. Tagesbeträge werden mit Vorzeichen nach Actual/365 auf dem gezogenen Hauptbetrag gebildet und ungerundet im Monatslauf summiert. Der signierte Monatsnettobetrag wird genau einmal auf Cent gerundet; exakte halbe Cent werden vom Nullpunkt weg gerundet (`half away from zero`).

Ein positiver Monatsnettobetrag ist Zinsaufwand und wird als separat belegtes Monatszinsereignis belastet. Ein negativer Monatsnettobetrag wird als Zinsertrag und korrespondierende Bankgutschrift abgebildet. Ein gerundeter Betrag von null erzeugt keine Finanzmutation. Der Makro-/MRO-Indikator allein erzeugt niemals eine Bankbewegung. Der Monatssaldo folgt den wirksamen Tageszinssätzen; MRO-Änderungen ändern keine bereits entstandene Tagesabgrenzung rückwirkend.

Dies ist eine V4-Spiel-/Vertragsannahme, keine allgemeine Rechts- oder Bankpraxisbehauptung. Die Gutschrift benötigt im späteren V4-Finanzpfad einen Beleg, Quellen-/Periodenreferenz und Replay-/Dedupe-Schutz. Keine Runtime-, Schema- oder Buchungsfreigabe.

## D-0194 – V4-MRO-Profil trennt Sensitivität von Unsicherheit

Status: APPROVED als logischer V4-Profilvertrag durch A01 am 2026-11-14 gemäß Nutzerauftrag, Entscheidungen eigenständig zu operationalisieren; keine gesonderte Nutzerantwort.
Bezug: MG-002 / SLG-002.2 / V4 / T-0142 / T-0139 / T-0136 / D-0192.

V4-MRO verwendet einen eigenständig versionierten logischen Profilvertrag `v4-mro-profile-v1`, getrennt vom V3-Profilvalidator. Regelparameter (`rateRule`), deterministische Eingabesensitivitäten (`sensitivityCases`) und ein echtes Unsicherheitsmodell sind getrennte Felder. Die festen 1/2/3-%-Inflationsfälle sind Rechen-/Sensitivitätsvektoren ohne Wahrscheinlichkeiten; sie dürfen nicht als `uncertaintyBand` oder Konfidenzintervall gerendert werden. Solange kein benanntes probabilistisches Modell samt Verteilung/Quantilmethode und Kalibrierungsprovenienz freigegeben ist, bleiben `uncertaintyModel` und `uncertaintyBand` nicht modelliert (`null`).

V3-Pflichtfelder und Laufzeitsemantik bleiben unverändert. Ein V4-Profil darf nicht ungeprüft durch den V3-Validator oder V3-Save-/Restorepfad laufen. Bei einem späteren Profil, das ein echtes Unsicherheitsband benötigt, aber keines definiert, gilt klar `not_modelled`/`PENDING`; kein Sensitivitätsersatz. Diese Entscheidung genehmigt keine physische Schema-, Architektur- oder Laufzeitänderung.

## D-0195 – V4-only lokaler JSON-Spielstandvertrag

Status: APPROVED durch A01 am 2026-11-14 gemäß Nutzerauftrag, offene Umsetzungsentscheidungen eigenständig zu lösen. Geltung ausschließlich V4/T-0140; keine Nutzerantwort zu dieser technischen Detailentscheidung.
Bezug: MG-002 / SLG-002.2 / V4 / T-0140 / T-0139 / T-0136 / D-0191–D-0194 / CP-0618.

Für den Browserprototyp darf A04 einen lokalen JSON-Speicherpfad `V4-RUN-SAVE-1` implementieren. Unterstützte Versionskennungen sind exakt `V4-RUN-1`, `v4-mro-profile-v1`, `a02.v4.mro.inflation-affine-monthly.v1` und `V4-FINANCE-1`; der SPI-Warenkorb muss als konkrete, ausgewählte Profilversion gespeichert und gegen genau dieses Profil geprüft werden. Ein Save ist nur vor Simulationsbeginn oder nach vollständig abgeschlossenem Tagesabschluss zulässig. Teilweise ausgeführte Tage werden zurückgewiesen.

Das Envelope trennt `initialConditions` (synthetische SPI-Vorhistorie und MRO-Warm-start) vom normalen, geordneten Laufereignisprotokoll. Restore validiert Versionen, IDs, Provenienz, Reihenfolge, Eingabe-/Ausgabefingerprints und Replayresultate fail-closed; der aktuell offene Spielstand bleibt bei Fehlern unverändert. V1–V3-Dateien werden mit verständlicher Versionsmeldung abgewiesen; es gibt keine Migration, und V3 bleibt unverändert. Geltungsbereich ist allein lokale JSON-Datei-Export-/Importfunktion im V4-Browserprototyp, ohne Datenbank, API, Cloud oder Synchronisierung.

Für kanonische Hash-Eingaben gilt RFC 8785 JCS (`JCS-RFC8785`) plus SHA-256 anstelle der im A04-Entwurf noch unvollständig definierten Eigenkennung `WFWSIM-CJSON-1`. Parser müssen doppelte JSON-Objektnamen und ungültige/außerhalb des I-JSON-Profils liegende Werte zurückweisen. Fingerprints erkennen unbeabsichtigte Beschädigung und Inkonsistenz; sie sind keine Signatur, Authentisierung oder Anti-Cheat-Garantie. JCS-Referenz: https://www.rfc-editor.org/rfc/rfc8785.html.

Diese Entscheidung genehmigt ausschließlich den logischen V4-Dateivertrag und seine Implementierung in einem isolierten V4-Savemodul samt gezielten Save/Restore/Replay- und Fehlerfallregressionen. Sie genehmigt keine Datenbank-/Tabellenänderung, API, Cloudpersistenz, V1–V3-Kompatibilität oder allgemeine Architekturfreigabe; Architektur V0.2 und ADR-001–008 bleiben `PROPOSED`. A04 muss vor Fertigmeldung ein ausführbares, fingerprint-konsistentes Fixture und die Grenzfallprüfungen liefern; A09 prüft unabhängig. T-0140, T-0139 und T-0136 bleiben bis zu diesen Nachweisen offen.
## D-0196 – V4 Save-Cursor nach Tagesabschluss

Status: APPROVED durch A01 am 2026-11-14 als technische Persistenzklarstellung zu D-0195 gemäß Nutzerauftrag, Umsetzungsentscheidungen eigenständig zu lösen; keine separate Nutzerantwort.
Bezug: MG-002 / SLG-002.2 / V4 / T-0140 / T-0143 / D-0011 / D-0195.

Bei einem V4-Save vor dem ersten Simulationsschritt gilt: `identity.savedAtSimulationDate = identity.startDate`, `runState.currentDate = identity.startDate`, `runState.lastClosedDate = null`, `activeDay = null` und das normale Eventlog ist leer. Bei einem Save nach Tagesabschluss ist `runState.lastClosedDate` der gerade geschlossene Simulationstag, während `runState.currentDate` und `identity.savedAtSimulationDate` auf den nächsten noch nicht geöffneten Arbeitstag zeigen. `identity.lastClosedDate` muss mit `runState.lastClosedDate` übereinstimmen. Der nächste Cursor folgt dem V4-Arbeitskalender nach D-0011 (Montag bis Freitag; Wochenende überspringen); es wird kein aktiver Tag vorweggenommen.

Restore muss denselben geschlossenen Zustand mit dem nächsten Arbeitstags-Cursor reproduzieren. Speichern eines aktiven/teilweise ausgeführten Tages bleibt unzulässig. D-0196 ändert weder V1/V3 noch Saveformatversion, Makroformel, Finanzbuchungen oder Architektur-/Schemaumfang aus D-0195. Es ergänzt ausschließlich die Datumsemantik für V4 `V4-RUN-SAVE-1` vor Integration.

## D-0197 – Synthetisches T-0069-Payroll-/Kostenprofil für Jahresprüfung

Status: APPROVED durch ausdrückliche Nutzerbestätigung am 2026-11-15: „Vorschlag übernehmen“.
Bezug: MG-002 / T-0069 / T-0077 / T-0116 / T-0119 / T-0136 / D-0175–D-0187 / D-0180 / D-0186.

Nur für einen versionierten, isolierten T-0069-Testlauf `T0069-FINANCE-SYN-2027-V1` gelten die bestätigten synthetischen Parameter: 20,00 € Brutto je abgeschlossener simulierter Arbeitsstunde; 12 % synthetischer Arbeitnehmerabzug; 20 % synthetischer Arbeitnehmer- und 20 % Arbeitgeber-Sozialbeitrag; 3,00 € je produktiver Maschinenstunde; 850,00 € monatlicher Testkostenpool, verteilt centgenau nach belegten produktiven Maschinenminuten. Payroll und diese Produktionskosten müssen an abgeschlossene, eindeutige Quellen und Perioden gebunden sein. Rohmaterial wird im Test mit E3 aus belegten Zugängen bewertet; Fertigwarenabgänge folgen FIFO. Nicht zuordenbare Poolreste bleiben Periodenkosten.

Diese Werte sind ausdrücklich weder gesetzliche Lohn-/Sozialabgabensätze noch Marktpreise, amtliche 2027-Werte oder eine finale dynamische BAB-Regel. Sie dürfen nur als beschriftete T-0069-Smokeannahmen in einem isolierten nicht-postenden Testadapter verwendet werden. Die operative V3-Produkt-/FinanceRuntime, D-0178 und frühere Entscheidungen bleiben unverändert; reguläre Produktkosten/COGS bleiben außerhalb dieses Fixtures `PENDING`. Ein Journalspiegel muss ausgeglichen, dedupliziert, periodenrichtig und gegen die jeweiligen Nebenbuch-/Belegsalden geprüft werden. Der Spiegel darf kein operatives Cash- oder Bestandsereignis ein zweites Mal ausführen. Gesetzliche Steuerabführung, reale Payroll-Compliance, Kontenrahmenfreigabe und vollständige Releasefreigabe sind nicht erteilt.

## D-0198 – Automatische Käuferentscheidung für Katalog-Produktangebote

Status: APPROVED durch ausdrückliche Nutzerbestätigung am 2026-11-16: automatische Entscheidung nach fünf Arbeitstagen; Kundenvorgaben als Entscheidungsgrundlage; sämtliche zehn unten genannten Angebotsmerkmale sind einzubeziehen.
Bezug: MG-002 / SLG-002.2 / T-0150.

Nach Abgabe eines Katalog-Produktangebots trifft der Simulator die Käuferentscheidung automatisch nach fünf Arbeitstagen. Die Entscheidung berücksichtigt Kundenanforderungen zu Preis, Liefertermin, Menge, Produktspezifikation, Qualität, Abnahmekriterien, Zahlungsbedingungen, Lieferbedingungen, Anbieterpräferenz und Angebotsgültigkeit.

Diese Bestätigung legt weder konkrete Kundenvorgaben und Schwellen noch Prioritäten, Gewichtungen, Konfliktauflösung oder Annahme-/Ablehnungsformel fest. Diese Details bleiben für T-0150 offen und sind fachlich auszuarbeiten, bevor das automatische Ergebnis implementiert oder als Browsergate abgenommen wird. D-0198 dokumentiert eine Produktregel, erteilt aber keine Runtime-, Persistenz-, Architektur- oder Releasefreigabe.

## D-0199 – Erster V4-Finanzquellfall: Kundenverkauf bis Zahlung

Status: BESTÄTIGT durch Nutzer am 2026-11-16 als Priorisierung für die Spezifikation des ersten T-0136-Finanzquellfalls.
Bezug: MG-002 / SLG-002.2 / T-0136.

Als erster V4-Finanzquellfall soll ein Kundenverkauf bis zum Zahlungseingang spezifiziert werden. Die Auswahl priorisiert den Fall zur fachlichen Ausarbeitung von Quellereignis, Ereignis-ID, Datum/Periode und A02→A03-Übergabe.

Diese Priorisierung definiert keine neue Käuferentscheidung, Leistungs-/Abnahmeregel, Rechnungs- oder Zahlungsfrist, Buchungslogik, Betrag, Startwert oder Runtime-/Persistenzverhalten. D-0198 und alle übrigen bestätigten Regeln bleiben maßgeblich; nicht belegte Angaben bleiben offen. Keine Implementierungs-, Finanzbuchungs-, Schema- oder Architekturfreigabe.

## D-0200 – Auftragssnapshot nach positiver Katalogkäuferentscheidung

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0198 / D-0199.

Eine positive automatische Käuferentscheidung nach D-0198 erzeugt unmittelbar einen verbindlichen Auftragssnapshot. Dieser Snapshot hält die vom Käufer angenommene Angebotsversion und deren Produkt-, Mengen- und Preisdaten fest.

D-0200 legt weder Produktions-/Bestandsreservierung noch Leistung, Lieferung, Abnahme, Rechnung, Zahlungsbedingung, Fälligkeit oder Finanzwirkung fest. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0201 – Sofortige Bestandsreservierung bei Auftragserstellung

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0200.

Bei Erstellung des verbindlichen Auftragssnapshots nach positiver Käuferentscheidung wird die angebotene Menge sofort im Bestand reserviert.

D-0201 legt keine Behandlung unzureichender Bestände, Beschaffung, Fertigungsplanung, Reservierungsfreigabe, Versand, Eigentumsübergang oder Finanzwirkung fest. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0202 – Fehlbestand und Katalog-/Individualproduktion

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0199–D-0201.

Wenn bei der positiven Käuferentscheidung nicht genügend fertiger Bestand verfügbar ist, wird der Auftrag angelegt, die verfügbare Menge sofort reserviert und die Restmenge als offener Produktionsbedarf geführt. Der Betrieb kann Katalogprodukte laufend auch ohne vorliegende Bestellung produzieren. Individualteile, die auftragsbezogen gefertigt werden, können nicht vorproduziert werden.

D-0202 legt keine Produktionsplanung, Kapazitätspriorität, Fertigstellung-/Lieferreihenfolge, Reservierungsfreigabe, Versandbuchung, Bestandsbewertung oder Finanzwirkung fest. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0203 – Bestandsabgang bei Versand/Lieferung

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0200–D-0202.

Die reservierte Menge geht bei Versand/Lieferung physisch aus dem Fertigwarenbestand ab.

D-0203 bestimmt weder Bestandsbewertung noch Buchung, Eigentumsübergang, Kundenabnahme oder Rechnungszeitpunkt. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0204 – Rechnungszeitpunkt beim V4-Katalogverkauf

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0199–D-0203.

Die Rechnung für den V4-Katalogverkauf wird bei Versand/Lieferung ausgelöst.

D-0204 bestimmt nicht Rechnungsbetrag, SimTAX-Bemessung, Kundenabnahme, Zahlungsziel, Fälligkeit, Zahlungseingang oder Finanzbuchung. Ältere V3-/V1-Zahlungsziele werden dadurch nicht auf V4 übertragen. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0205 – Zahlungsziel für V4-Katalogrechnungen

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0204.

Für eine V4-Katalogrechnung gilt ein Zahlungsziel von 14 Kalendertagen.

D-0205 setzt keinen Fälligkeitstagsanker oder Zählbeginn neu fest, bestimmt keinen tatsächlichen Zahlungseingang und legt keine Finanzbuchung oder Runtime-/Persistenz-/Schema-/Architektur-/Releasefreigabe fest. Bereits bestätigte allgemeine Fristenregeln sind gesondert auf Anwendbarkeit zu prüfen.

## D-0206 – Fälligkeitstagszählung für V4-Katalogforderungen

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0011 / D-0017 / D-0204 / D-0205.

Für die V4-Katalogrechnung wird das Rechnungsdatum als Fristanker verwendet. Der Ankertag zählt als Tag 1 des 14-kalendertägigen Zahlungsziels. Fällt der berechnete Termin auf ein Wochenende, wird er auf den nächsten Arbeitstag verschoben; Feiertage werden dabei nicht berücksichtigt.

D-0206 bestimmt keinen tatsächlichen Zahlungseingang oder Zahlungsverzug und genehmigt keine Finanzbuchungs-/Runtime-/Persistenz-/Schema-/Architektur-/Releaseänderung.

## D-0207 – Kundenverhalten bestimmt tatsächlichen Zahlungseingang

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0205 / D-0206.

Der tatsächliche Zahlungseingang im V4-Katalogverkauf folgt einem Kundenverhaltensmodell und wird nicht pauschal auf den Fälligkeitstag gesetzt.

Modellform, Parameter und mögliche Verspätung bleiben offen. D-0207 legt keine Zahlungsausfall-, Mahn- oder Finanzbuchungsregel fest und genehmigt keine Implementierung, Persistenz, Schema-, Architektur- oder Releaseänderung.

## D-0208 – Feste Kundenprofile für Zahlungstiming

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207.

Das V4-Kundenverhaltensmodell für tatsächliche Zahlungseingänge verwendet feste Kundenprofile.

Anzahl und Definition der Profile sowie konkrete Zahlungstage/-verteilungen, deterministische Umsetzung und Ausfall-/Mahnverhalten bleiben offen. Keine Implementierungs-, Buchungs-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0209 – Kundenprofile für Zahlungstiming in V4

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0208.

Der erste V4-Umfang enthält drei feste Kundenprofile: pünktlich, gelegentlich verspätet und häufig verspätet.

Konkrete Zahlungstage, Verspätungswerte/-verteilungen, Zuordnung von Kunden zu Profilen, Ausfallverhalten und deterministische Parametrisierung bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0210 – Pünktliches V4-Kundenprofil

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0205 / D-0206 / D-0209.

Das pünktliche Kundenprofil zahlt am berechneten Fälligkeitstag der Rechnung.

D-0210 legt die verspäteten Profile, Profilzuordnung, Ausfallverhalten oder Buchungs-/Runtimefreigabe nicht fest.

## D-0211 – Verspätungsintervall des gelegentlich verspäteten Profils

Status: BESTÄTIGT durch Nutzer am 2026-11-16; die Einheit Kalender-/Arbeitstage wurde durch Antwort „Kalendertage“ geklärt.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207–D-0210.

Das Profil „gelegentlich verspätet“ zahlt zwischen Tag 12 und Tag 20 in Kalendertagen nach dem Rechnungsfälligkeitstag.

Verteilung innerhalb des Intervalls, Inklusivität, Profilzuordnung, Verzugs-/Mahn- und Ausfallfolgen bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0212 – Variable Zahlungstage je Rechnung im gelegentlichen Profil

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207–D-0211.

Im Kundenprofil „gelegentlich verspätet“ wird der tatsächliche Zahlungstag je Rechnung variabel aus der bestätigten Spanne von 12 bis 20 Kalendertagen nach Fälligkeit bestimmt.

Wahrscheinlichkeitsverteilung, Endpunktinklusion, Zufalls-/Seed-Regel, Kundenprofilzuordnung und Folgen unbezahlter Rechnungen bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0213 – Gleichverteilung der gelegentlichen Zahlungsverzögerung

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0211 / D-0212.

Für das Profil „gelegentlich verspätet“ sind die Zahlungstage 12 bis 20 Kalendertage nach Fälligkeit gleichverteilt.

Die Anzahl der Tage ist inklusive/exklusive Endpunkte noch zu präzisieren; Zufalls-/Seed-Regel, Profilzuordnung und Ausfallfolgen bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0214 – Verzögerung nicht an den Run-Seed binden

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0211–D-0213.

Die variable, gleichverteilte Verzögerung des Profils „gelegentlich verspätet“ wird nicht an den Run-Seed gebunden.

Wie der einmal bestimmte Zahlungstag gespeichert und bei Save/Restore/Replay stabil gehalten wird, bleibt offen. D-0214 hebt keine V4-Reproduzierbarkeitsanforderung auf und genehmigt keine Implementierung oder Persistenz-/Architekturänderung.

## D-0215 – Einmal bestimmte Zahlungsverzögerung im Run speichern

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0212–D-0214.

Der variable Zahlungstag wird einmalig je Rechnung bestimmt und im Lauf gespeichert, sodass derselbe gespeicherte Lauf bei Restore und Replay denselben Zahlungstag verwendet. Die Auswahl ist nicht an den Run-Seed gebunden.

Speicherort, Ereignis-/ID-Bindung, Samplingzeitpunkt und Endpunktinklusion bleiben offen. Keine Implementierungs-/Persistenz-/Schemafreigabe.

## D-0216 – Inklusive Grenzen der gelegentlichen Verspätung

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0211–D-0215.

Die gleichverteilte Spanne des Profils „gelegentlich verspätet“ umfasst Tag 12 und Tag 20 nach Fälligkeit, also neun mögliche Kalendertage.

Samplingzeitpunkt, Kundenprofilzuordnung und Verhalten des Profils „häufig verspätet“ bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0217 – Häufig verspätetes Kundenprofil

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207–D-0216.

Das Profil „häufig verspätet“ zahlt zwischen 14 und 30 Kalendertagen nach Rechnungsfälligkeit. Die Tage werden wie beim Profil „gelegentlich verspätet“ je Rechnung variabel und gleichverteilt gewählt; beide Grenzen sind eingeschlossen. Die Verzögerung wird nicht an den Run-Seed gebunden und der einmal bestimmte Zahlungstag wird im Lauf gespeichert, damit Restore/Replay ihn beibehält.

Kundenprofilzuordnung, Samplingzeitpunkt, tatsächliche Zahlungs-/Finanzereignisse und Ausfall-/Mahnfolgen bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0218 – Szenariofeste Zuordnung des Kundenprofils

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207–D-0217.

Das Szenario gibt für jeden Kunden fest vor, welches der drei Zahlungsverhaltensprofile gilt.

Samplingzeitpunkt je Rechnung, tatsächliche Zahlungs-/Finanzereignisse und Ausfall-/Mahnfolgen bleiben offen. Keine Implementierungs- oder Finanzbuchungsfreigabe.

## D-0219 – Zahlungstag bei Rechnungserstellung ziehen

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0212–D-0218.

Für Kundenprofile mit variabler Zahlungsverzögerung wird der tatsächliche Zahlungstag bei Rechnungserstellung gezogen und im Lauf gespeichert.

Das spezifiziert nicht den Zufallsalgorithmus oder den tatsächlichen Zahlungseingang, Ausfall-/Mahnfolgen bleiben offen. Keine Runtime-/Persistenz-/Schemafreigabe.

## D-0220 – Zahlungsausfälle im V4-Kundenverhalten

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0207–D-0219.

V4 modelliert Zahlungsausfälle bei insgesamt 2 % aller Rechnungen. Die Ausfallfälle verteilen sich auf die Kundenprofile wie folgt: 60 % „häufig verspätet“, 30 % „gelegentlich verspätet“, 10 % „pünktlich“.

Diese Anteile sind die Verteilung der Ausfallfälle auf Profile; gruppenspezifische Ausfallraten lassen sich ohne Profil-/Rechnungsnenner nicht daraus ableiten. Zeitpunkt, endgültiger/temporärer Charakter, Mahn-/Recoverypfad und Finanzwirkung bleiben offen. Keine Implementierungs- oder Buchungsfreigabe.

## D-0221 – Zahlungsausfall in V4 ist endgültig

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0220.

Ein nach D-0220 modellierter V4-Zahlungsausfall ist endgültig; es erfolgt für diese Rechnung keine spätere Zahlung (Recovery).

Zeitpunkt der Ausfallerkennung, Forderungs-/Ergebniswirkung, Abschreibung, Mahn-/Rechtsprozess und Finanzbuchung bleiben offen. Keine Implementierungs-/Buchungsfreigabe.

## D-0222 – Ausfallereignis am bestimmten Zahlungstag

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0219–D-0221.

Der endgültige Zahlungsausfall tritt am bei Rechnungserstellung bestimmten tatsächlichen Zahlungstag ein.

Forderungs-/Ergebniswirkung und Behandlung von Steuern oder Finanzbuchungen bleiben offen. Keine Implementierungs-/Buchungsfreigabe.

## D-0223 – Endgültiger Zahlungsausfall wird ausgebucht

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0220–D-0222.

Beim endgültigen Zahlungsausfall wird die offene Kundenforderung ausgebucht und als Forderungsverlust im Ergebnis erfasst.

Steuer-/SimTAX-Folge, genaue Beleg-/Buchungssatzgestaltung, Periodenzuordnung und sonstige Finanzbuchungsdetails bleiben offen. Keine steuerliche, Implementierungs-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0224 – SimTAX-Korrektur bei endgültigem Forderungsausfall

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / T-0150 / D-0220–D-0223.

Bei endgültigem Forderungsausfall soll V4 eine SimTAX-Korrektur der auf der Rechnung ausgewiesenen Umsatzsteuer vorsehen.

Rechtlicher Auslöser/Zeitpunkt, Korrekturbetrag, Periode, Beleg- und Buchungsdetails sind durch A03/A08 fachlich und rechtlich zu prüfen; dieser Entscheidungsstand legt sie nicht fest. Keine Rechts-, Steuer-, Implementierungs-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0225 – Höhe und Wirksamkeitsperiode der V4-SimTAX-Ausfallkorrektur

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0220–D-0224.

Bei dem in V4 als endgültig modellierten vollständigen Forderungsausfall wird der gesamte ursprünglich gerundete SimTAX-Betrag der Rechnung negativ korrigiert. Die Korrektur wird am bei Rechnungserstellung bestimmten Ausfalltag wirksam und der Periode dieses Ereignistags zugeordnet.

Diese V4-Regel betrifft ausschließlich SimTAX als Szenariowert. Sie stellt keine gesetzliche Feststellung der Uneinbringlichkeit dar und ändert keine gesetzliche Umsatzsteuerperiode. Keine Buchungs-, Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0226 – Statische Ausfallquote nach Kundenkategorie

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0220–D-0225.

Je 1.000 Rechnungen insgesamt, als gemeinsamer Nenner über alle drei Kundenkategorien, entfallen statisch 12 endgültige Vollausfälle auf „häufig verspätet“, 6 auf „gelegentlich verspätet“ und 2 auf „pünktlich“. Damit bleiben insgesamt 20 von 1.000 Rechnungen (2 %) und die D-0220-Verteilung der Ausfallfälle 60/30/10 erhalten. Die Quoten beziehen sich nicht auf je 1.000 Rechnungen innerhalb jeder einzelnen Kategorie.

Die genaue feste Positionierung der Ausfallrechnungen im Rechnungsstrom sowie das Verhalten bei unvollständigen 1.000er-Blöcken sind noch nicht festgelegt. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0227 – Gleichmäßige statische Verteilung der Ausfälle

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0220 / D-0226.

Die nach D-0226 festgelegten Ausfälle sollen ohne Zufall statisch und innerhalb des jeweiligen Abschnitts möglichst gleichmäßig über den gemeinsamen 1.000-Rechnungs-Nenner verteilt werden. Die Kategoriequoten 12 häufig verspätet, 6 gelegentlich verspätet und 2 pünktlich bleiben dabei erhalten.

Das genaue Verfahren für unvollständige Abschnitte sowie für eine unzureichende Anzahl von Rechnungen einer Kategorie innerhalb eines Abschnitts ist noch nicht festgelegt. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0228 – Proportionale Fortschreibung unvollständiger Ausfallabschnitte

Status: BESTÄTIGT durch Nutzer am 2026-11-16.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0220 / D-0226 / D-0227.

Bei einem unvollständigen Abschnitt mit weniger als 1.000 Rechnungen werden die Ausfallquoten 12/6/2 proportional und deterministisch fortgeschrieben. Nicht ausgeschöpfte Restanteile werden in den nächsten Abschnitt übertragen; an Abschnittsgrenzen wird nicht aufgerundet.

Der Umgang mit zu wenigen Rechnungen einer Kategorie, um die zugehörige Quote zu erfüllen, bleibt offen. Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.

## D-0229 – Nachholung nicht platzierbarer Ausfälle innerhalb derselben Kategorie

Status: BESTÄTIGT durch Nutzer am 2026-11-17.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0220 / D-0226–D-0228.

Wenn in einem Abschnitt ganze Ausfallfälle für eine Kategorie fällig sind, aber nicht genügend Rechnungen dieser Kategorie zur Platzierung vorliegen, werden die nicht platzierbaren Fälle in späteren Abschnitten derselben Kategorie nachgeholt. Es erfolgt keine Umverteilung auf andere Kundenkategorien.

Keine Runtime-, Persistenz-, Schema-, Architektur- oder Releasefreigabe.
## D-0230 – Automatische Käuferentscheidung bei Katalog-Produktangeboten

Status: BESTÄTIGT durch Nutzer am 2026-11-18.
Bezug: MG-002 / SLG-002.2 / T-0150 / D-0198.

Bei einem Katalog-Produktangebot entscheidet der Käufer automatisch nach 1 bis 3 Tagen. Ob er annimmt oder ablehnt, wird durch den Angebotspreis und die Marktpassung beeinflusst.

Diese Regel gilt spezifisch für Katalog-Produktangebote. Sie ersetzt D-0198 hinsichtlich des Fünf-Arbeitstage-Timings nur für diesen Angebotsweg; andere Angebotsarten bleiben von ihren jeweils bestätigten Regeln erfasst. Die deterministische Verteilung der 1–3 Tage und die konkrete Preis-/Marktpassungsbewertung sind durch A02 anhand der bestehenden Simulationsparameter umzusetzen und zu belegen. Keine Finanzbuchungs-, Schema-, Architektur- oder Releasefreigabe.

## D-0231 – Versionierter V4-Run-/Save-Vertrag für T-0136

Status: BESTÄTIGT durch Nutzer am 2026-11-18.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0225–D-0229.

Für T-0136 ist ein eigener, versionierter V4-Run-/Save-Vertrag `V4-RUN-SAVE-2` freigegeben. Er soll die rungebundenen Rechnungs-, gespeicherten Zahlungstags-, endgültigen Forderungsausfall- und SimTAX-Korrekturereignisse sowie replay-validierte Finanznebenbuchstände tragen.

`V4-RUN-SAVE-1` bleibt unverändert; es gibt keine implizite Migration bestehender Saves. V3 und dessen Save-Vertrag bleiben unverändert. Diese Freigabe umfasst keine Datenbankmigration, keine gesetzliche Umsatzsteuer-/Steuerfreigabe und keinen Release. Die konkreten Eventfelder, Reihenfolge, Saldenvalidierung, Idempotenz- und Fail-closed-Regeln sind durch A11/A02/A03/A04 im T-0136-Vertrag zu spezifizieren und zu prüfen.

## D-0232 – T-0137 Tauri-Pilot und Windows-Testmatrix

Status: BESTÄTIGT durch Nutzer am 2026-11-18.
Bezug: MG-002 / SLG-002.5 / T-0137.

Der Windows-Wrapper-Pilot wird mit Tauri und WebView2 Evergreen vorbereitet. Die Testmatrix umfasst Windows 10 22H2 x64 und Windows 11 x64.

Windows 10 22H2 ist in diesem Beschluss ein ausdrücklich gewünschter Kompatibilitätstest. Microsoft hat den regulären Support am 14.10.2025 beendet; daraus folgt keine Zusage, Windows 10 als regulär unterstütztes oder sicheres Releaseziel zu führen. Die endgültige Release-Supportmatrix bleibt ein separates Release-Gate.

Diese Entscheidung autorisiert einen begrenzten Tauri-Pilot, keine SteamPipe-Veröffentlichung, kein Steamworks-Konto-/Store-Onboarding, keinen signierten Release und keine Behauptung, dass die Hülle den Simulations-RAM-Bedarf automatisch senkt. Die Messung von Speicher, CPU, Startzeit und Funktionsregression ist Bestandteil des Piloten.

## D-0233 – V4 übernimmt den monetären Eröffnungsstand aus D-0180

Status: BESTÄTIGT durch Nutzer am 2026-11-19.
Quelle: Nutzerantwort auf A01-Rückfrage zur fehlenden V4-Eröffnungsprovenienz.
Bezug: MG-002 / T-0136 / D-0180 / D-0231.

V4 übernimmt D-0180 als monetäre Szenarioeröffnung mit Startdatum 01.01.2027: Bank 10.000 € und Eigenkapital 10.000 €; Forderungen, Vorräte, Verbindlichkeiten, Darlehen, Maschinen und Aufträge stehen zum Runstart jeweils auf 0 €. Die physische Grundwerkbank und Handwerkzeuge bleiben vorhanden, aber monetär unbewertet und außerhalb dieser monetären Eröffnungsbilanz.

Diese Übernahme gilt als versionierte V4-Szenarioquelle; sie bewertet keine realen Vermögensgegenstände und ist keine Steuer- oder Bilanzberatung. Sie bestätigt weder ein vollständiges Hauptbuch noch weitere Konten, Periodenabschlüsse oder Jahresreconciliation. Diese Gates bleiben für T-0136 gesondert nachzuweisen.

## D-0234 – Synthetische V4-Lohnberechnung für T-0136

Status: APPROVED durch ausdrückliche Nutzerantwort „Ja, nur nicht buchend verwenden“ am 2026-11-19.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0197 / CP-0708.

T-0136 darf die D-0197-Lohnparameter für einen isolierten V4-Testbaustein verwenden. Dieser berechnet je simulierter Iststunde von Beschäftigten 20,00 € brutto, einen synthetischen Arbeitnehmerabzug von 12 % und je 20 % synthetischen Sozialbeitrag für Arbeitnehmer und Arbeitgeber. Die Nutzung gilt für das synthetische 2027-Profil mit `executionMode: analysis_only` und `postingEffect: none`. Der 12-%-Abzug wird als Szenarioabzug geführt. Auszahlung und Abführung bleiben `PENDING`. Die Freigabe beschränkt sich auf die Lohnberechnung.

## D-0235 – Platzierungsbasis für D-0227-Ausfälle

Status: BESTÄTIGT durch Nutzer am 2026-11-22.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0226–D-0229.

Für die möglichst gleichmäßige Platzierung nach D-0227 wird die vollständige gemeinsame 1.000-Rechnungs-Tranche zugrunde gelegt. Die Ausfallzuweisung darf daher vom Profil- und Rechnungsbestand der abgeschlossenen Tranche abhängen und wird über die passenden Rechnungen der jeweiligen Kategorie verteilt. Für unvollständige Tranchen bleiben D-0228s proportionale Fortschreibung und Restübertrag ohne Aufrundung sowie D-0229s Nachholung nicht platzierbarer ganzer Fälle innerhalb derselben Kategorie unverändert. Diese Entscheidung legt die Platzierungsbasis fest, nicht den technischen Algorithmus, Tie-Breaker oder sonstige Runtime-/Persistenzdetails.

## D-0236 – Verarbeitungszeitpunkt bei trancheabhängigem Ausfall

Status: BESTÄTIGT durch Nutzer am 2026-11-22.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0225 / D-0227–D-0229 / D-0235.

Wenn der gespeicherte Zahlungstag vor Abschluss der gemeinsamen 1.000-Rechnungs-Tranche liegt, wird die Endausfallzuweisung und -verarbeitung bis nach Tranchenschluss zurückgestellt. Das gespeicherte Zahlungstag-Datum bleibt `effectiveDate` und bestimmt die Ereignisperiode; das spätere tatsächliche Verarbeitungsdatum ist davon getrennt zu führen. Bereits berechnete Perioden-Rollforwards sind anhand der vollständigen Tranche neu abzuleiten. Diese Regel betrifft die Szenarioverarbeitung und ist keine Aussage zur gesetzlichen Umsatzsteuer.

## D-0237 – Kundenzahlungen nicht bis zum Tranchenschluss zurückstellen

Status: BESTÄTIGT durch Nutzer am 2026-11-22.
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0221 / D-0226–D-0229 / D-0235–D-0236.

Ein vollständiger Kundenzahlungseingang darf nicht allein deshalb bis zum Abschluss der gemeinsamen 1.000-Rechnungs-Tranche zurückgestellt werden, weil die Ausfallzuweisung trancheabhängig ist. Die V4-Ausfallplatzierung muss eine andere Referenz verwenden, die den regulären Zahlungseingang und dessen gespeicherten Zahlungstag wahrt. Diese Entscheidung legt keinen konkreten Alternativalgorithmus fest und ändert weder die D-0226-Quoten noch D-0228/0229.

## D-0238 – Online-Referenz für D-0227-Ausfallplatzierung

Status: BESTÄTIGT durch Nutzer am 2026-11-22 („Online-Glättung“).
Bezug: MG-002 / SLG-002.2 / T-0136 / D-0225–D-0229 / D-0235–D-0237.

Die V4-Ausfallauswahl verwendet eine deterministische Online-Referenz auf Basis des bis dahin bekannten gemeinsamen Rechnungsstroms und einer Glättung der Ausfall-Quotenschuld je Kundenkategorie. Vollständige Kundenzahlungen bleiben am gespeicherten Zahlungstag wirksam und werden nicht bis zum Abschluss einer 1.000er-Tranche zurückgehalten; bereits terminal bezahlte Rechnungen werden nicht nachträglich als Ausfall umgeordnet. Endausfälle werden ebenfalls nicht bis zum Tranchenschluss aufgeschoben.

D-0226s 12/6/2 je 1.000 gemeinsame Rechnungen bleiben die Kategorie-Zielquoten. Wegen der Online-Referenz und der nicht vorher bekannten Profil-/Zahlungsfolge ist die exakte Erfüllung dieser Zahlen je abgeschlossener 1.000er-Tranche nicht garantiert. Nicht ausgeschöpfte oder wegen bereits bezahlter bzw. fehlender passender Rechnungen nicht platzierbare Kategorieanteile werden deterministisch und ausschließlich innerhalb derselben Kategorie weitergeführt; es erfolgt keine Umverteilung auf andere Kategorien. D-0228s proportionale Fortschreibung ohne Aufrundung und D-0229s kategoriereine Nachholung bleiben maßgeblich, soweit A02 sie in der Online-Quotenführung konkretisiert.

D-0238 ersetzt für D-0227 die vollständige abgeschlossene Tranche als Platzierungsreferenz aus D-0235 und die dadurch bedingte verzögerte Ausfallverarbeitung aus D-0236. Das gespeicherte Zahlungstag-Datum bleibt für Zahlung oder endgültigen Vollausfall maßgeblich; bei einem Vollausfall gelten D-0225 und seine Periodenzuordnung. A02 spezifiziert den deterministischen Glättungs-/Abstandsalgorithmus, Rechnungsrang samt Gleichstandsauflösung, Quotenrestführung und Regressionen, bevor die Runtime als bestanden bewertet wird. D-0238 ist eine Produktregel und erteilt keine Runtime-, Persistenz-/Schema-, Architektur-, gesetzliche Steuer- oder Releasefreigabe.

## D-0239 – Drei bestätigte Regeln aus der CP-0750-Retro

**Status:** BESTÄTIGT am 2026-11-28 durch die Nutzerantwort „drei mal Ja“. **Bezug:** P-0750-01, P-0750-02, P-0750-03 aus [MCP-2026112801](checkpoints/MCP-2026112801.md).

1. Grenzfall mit Ausgangsdatum, Auslöser und Wirkung vor zeit- oder periodenabhängigen Nutzerfragen prüfen.
2. Vor der Live-Browserübergabe Route, ausgelieferte Dateien und erforderliche Interaktion verifizieren. Automatisierte Negativtests gehen von einem gültigen aktuellen Stand aus und prüfen Fehlerursache und unveränderten Zustand.
3. Reversible Annahmen markieren und am ersten spielbaren Stand mit der Disposition bestätigt, geändert oder verworfen nachhalten.

Die drei Zustimmungen betreffen die Vorschläge. Die Abschlussbestätigung der Analyse und Archiventscheidungen stehen separat aus. [CP-0752](checkpoints/CP-0752.md).

## D-0240 – CP-0750-Analyse abgeschlossen und Nachweise eingefroren

**Status:** BESTÄTIGT am 2026-11-28. **Quelle:** Nutzerantwort „ich bestätige“ auf die Abschlussfrage nach Einzelreviews und Archivprüfung. **Bezug:** MG-002, CP-0750, MCP-2026112801 und CP-0753.

Die Analyse CP-0501–CP-0750 ist abgeschlossen. CP-0750 und MCP-2026112801 sind mit Bestätigung unveränderliche Historie. Ihre ursprünglichen Kopfzeilen bleiben Teil des eingefrorenen Textstands. Der Abschlussstatus wird hier und in [CP-0754](checkpoints/CP-0754.md) nachgewiesen. Für alle 287 Archivkandidaten gilt die dokumentierte Beibehaltung.

## D-0241 – V4-Lieferantenrechnung per Vollzahlung begleichen

**Status:** BESTÄTIGT. **Bezug:** MG-002 / SLG-002.2 / T-0136. **Quelle:** Nutzerantwort „Ja, so umsetzen (empfohlen)“.

Der Spieler kann eine belegte Lieferantenrechnung per Klick einmalig vollständig begleichen. Die Simulation verarbeitet Kundeneingänge des Tages vor der Liquiditätsprüfung. Nur bei ausreichendem Bankguthaben sinken Bank und Verbindlichkeit um den gespeicherten Nettobetrag der Rechnung. Maßgeblich sind tatsächlicher Zahlungstag und seine Periode. Dispo und Steuerbuchungen gehören nicht zu diesem Szenariopfad.

## D-0242 – Dynamischer V4-BAB aus belegten Istkosten

**Status:** BESTÄTIGT. **Bezug:** MG-002 / SLG-002.2 / T-0136 / V4-M6–M8. **Quelle:** Nutzerantwort „Ja, belegte Istkosten verwenden (Empfehlung)“.

Im freien V4-Lauf erfasst der Spieler belegte Werkstattkosten mit Datum und Betrag sowie tatsächliche Flächenanteile und Fertigungsminuten. V4 verteilt die Kosten centgenau auf Kostenstellen und Aufträge. Nur belegte Fertigungsanteile erhöhen den Loswert. Fehlen notwendige Daten, bleibt der Abschluss offen. Die Entscheidung erteilt keine Freigabe für produktive Buchungen, Datenbankschema, gesetzliche Steuerbehandlung oder Release.

## D-0243 – Werkstattverbindlichkeit und nachträgliche Herstellkosten

**Status:** BESTÄTIGT. **Bezug:** MG-002 / SLG-002.2 / T-0136 / D-0242. **Quelle:** Nutzerantwort „Ja, Verbindlichkeit und getrennte Zahlung (Empfehlung)“.

V4 erfasst einen belegten Werkstattkostenbetrag als Aufwand bzw. Fertigungskosten gegen eine Werkstattverbindlichkeit. Die Bank ändert sich erst durch die gesonderte Vollzahlung. Nachträglich belegte Herstellkosten erscheinen als referenzierte Korrektur im offenen Monat. Bereits abgeschlossene Perioden bleiben erhalten. Die Regel gilt für den V4-Prototyp.

## D-0244 – V4-Finanzumfang für den Jahresvollnachweis beibehalten

**Status:** BESTÄTIGT. **Bezug:** MG-002 / V4-O1 / T-0136. **Quelle:** Nutzerantwort „1. der Umfang soll bestehen bleiben.“

Der Vollnachweis für V4-O1 umfasst alle bereits freigegebenen V4-Buchungen. Operative Lohnzahlungen und -abführungen, gesetzliche Steuerbuchungen und operative Kredit-/Dispo-Buchungen werden für diesen V4-Nachweis nicht vorgezogen. D-0234 bleibt eine isolierte Payroll-Analyse. Nicht gebuchte Flüsse bleiben im Abschlussstatus ausdrücklich offen. Diese Abgrenzung erteilt keine Freigabe für weitere Buchungen und ersetzt keinen Replay- oder Jahresnachweis.

## D-0245 – Mindestfortschritt zu Auftragsbeginn klären

**Status:** BESTÄTIGT am 30.11.2026. **Quelle:** Nutzerauftrag zur Agentenregel und Antwort „Ja – mindestens ein unabhängig geprüftes Ticket“. **Bezug:** AGENTS.md, Agentenstruktur, Rechtematrix, V5-Start.

A01 fragt am Anfang jedes neuen Nutzerauftrags nach einer gewünschten messbaren Stoppgrenze, soweit sie noch nicht ausdrücklich vorliegt. Für den nächsten V5-Umsetzungsauftrag ist mindestens ein unabhängig geprüftes Ticket vereinbart. Dies ist keine allgemeine Mindestanzahl für künftige Aufträge. Siehe CP-0792.

## D-0246 – Lokaler V5-Fallspielstand mit Replay

**Status:** BESTÄTIGT am 30.11.2026. **Quelle:** Nutzerantwort „Ja – lokalen V5-Export/-Import freigeben (empfohlen)“. **Bezug:** V5-M8 / T-0155.

Eigener lokaler JSON-Export und -Import für V5-Rechts-/Steuerfälle mit Fallkennung, Regelversion und Spielerentscheidungen. Import prüft den Kandidaten per Replay vor Übernahme. V4-Spielstände werden nicht migriert. Keine Cloud- oder Datenbankintegration und keine Releasefreigabe.

## D-0247 – Isoliertes V5-Umsatzsteuerprofil und simulierte Abführung

**Status:** BESTÄTIGT am 30.11.2026. **Quelle:** Nutzerantwort „Ja – dieses V5-Profil und die simulierten Buchungen freigeben (empfohlen)“. **Bezug:** V5-M5 / T-0156.

Inlands-B2B, Regelbesteuerung, Sollbesteuerung und 19 % Regelsatz für den konkret geprüften Fall. Nur belegte Beträge werden im getrennten V5-Spielkonto erfasst. Separat ausgelöste simulierte Abführung ändert das Spielbankkonto. Rechtsprüfung des konkreten Betriebsfalls, der Voranmeldungsperiode und der Fälligkeit vor Umsetzung. Getrennt von V4-SimTAX. Kein Zahlungsverkehr außerhalb des Spiels und keine Releasefreigabe.

## D-0248 – Vergleichsreferenz für V13-Leistung

Status: APPROVED · 03.12.2026 · ausdrückliche Nutzerantwort „Ersten vollständig integrierten V13-Build als Referenz freigeben“.

Für V13-M8 wird der erste vollständig integrierte und fachlich geprüfte V13-Build als unveränderliche Leistungsreferenz verwendet. Ein späterer Kandidat wird auf demselben Gerät, in derselben Laufzeit und mit fachlich identischen Eingaben und Endwerten verglichen. Je Seite werden drei frische Läufe gemessen. Der aktuelle Querschnitt und historische Module ohne dieselbe gekoppelte Last bleiben Diagnosebelege. Der Vergleich weist keine Verbesserung gegenüber V1–V12 aus. Die Zielwerte für CPU/RAM und der geprüfte fachliche Umfang bleiben bestehen. Die neue Bewertungsbasis V13-2 ersetzt für M8 und O8 die historische Vollbetriebsreferenz aus V13-1.

## D-0249 – Regulärer V13-Garagenstart

**Status:** BESTÄTIGT. **Quelle:** Nutzerantwort „Ich folge deinen Empfehlungen“ zum Garagenstart und Steuerprofil nach CP-0849.

Der reguläre Betrieb beginnt am 01.01.2027 allein als Inhaber in einer gemieteten Garage mit 10.000 € Bank gegen Eigenkapital, leerem Materiallager und einfacher Werkbank. Einstellungen entstehen im Spielverlauf. Der bisherige Zwei-Personen-Fall bleibt ein technisches Testszenario.

## D-0250 – Regelbesteuerung im regulären V13-Betrieb

**Status:** BESTÄTIGT. **Quelle:** dieselbe Nutzerantwort nach CP-0849.

Für den regulären Betrieb wird das V5-Modell für steuerpflichtige deutsche Inlandsumsätze übernommen: Regelbesteuerung, Sollbesteuerung und 19 % bei Umsätzen zum Regelsatz. Beleganforderungen, Perioden und separate Abführung müssen zum V13-Gründungsfall passen. Die Vorjahressteuer des V5-Bestandsbetriebs gehört nicht zum V13-Startprofil. Die vorhandenen SimTAX-Fälle bleiben technische Vergleichsfälle.

## D-0251 – Dispozins im regulären V13-Betrieb

**Status:** BESTÄTIGT. **Quelle:** Nutzerantwort vom 04.12.2026 „Ja, V13-Modellsatz plus 5,50 Prozentpunkte (empfohlen)“.

Im regulären V13-Betrieb gilt der zum jeweiligen Simulationstag wirksame Modell-Hauptrefinanzierungssatz zuzüglich 5,50 Prozentpunkten. Der Startanker beträgt 2,65 %, daraus ergeben sich 8,15 % p.a. Ab Modellwechsel gilt der neue Satz ab seinem gespeicherten Wirktag. Berechnung täglich nach Actual/365 auf den gezogenen Betrag. Der Monatsbetrag wird gesammelt und einmal gerundet gebucht. Fehlt bei gezogenem Dispo ein Referenzsatz, bleibt die betroffene Zinsabrechnung offen. Die V4-Modellformel bleibt auf ihr historisches Profil beschränkt. Es handelt sich um Spielparameter.

## D-0252 – Separate UG-/GmbH-Gründung in V13

**Status:** BESTÄTIGT am 04.12.2026. **Bezug:** MG-002 / V13-M2 / I13. **Quelle:** Nutzerantwort „Ich folge deiner Empfehlung“ auf die Wahl zwischen separater Gründung und Übertragung des Einzelunternehmens.

Für V13 wird eine UG (haftungsbeschränkt) oder GmbH als eigener Rechtsträger neben dem bestehenden Einzelunternehmen gegründet. Dessen Aufträge, Verträge, Vermögen, Verbindlichkeiten und Salden werden nicht automatisch übertragen. Eine Einbringung oder Übernahme vorhandener Geschäfte ist nicht Bestandteil dieses V13-Gründungspfads. Der Gründungspfad führt Nachweise, Kapital und Vertretung auf Ebene der neuen Gesellschaft. Die Freigabe betrifft den fachlichen Gründungsumfang. Eine gesonderte Freigabe produktiver Finanzbuchungen, Persistenzarchitektur oder Veröffentlichung ist damit nicht erteilt. [CP-0889](checkpoints/CP-0889.md)

## D-0253 – Separates V13-Privatkonto und einmalige Gründungseinlage

**Status:** BESTÄTIGT am 04.12.2026. **Bezug:** MG-002 / V13-M2 / I13 / D-0252. **Quelle:** Nutzerantwort „Separates Privatkonto stimme ich zu.“ zum vorgeschlagenen separaten 15.000-€-Privatkonto.

Der reguläre V13-Spielstand erhält einmalig 15.000 € privates Startguthaben als Spielparameter. Nach dokumentierter notarieller Gründungsvorbereitung kann daraus eine Gründungseinlage in die neue UG oder GmbH gezahlt werden. Eine Ausführung mindert das Privatkonto und erzeugt auf Ebene der neuen Gesellschaft einen verbundenen Eröffnungsbeleg für deren Bank und eingezahltes Kapital. Unterdeckung, Unterschreitung der rechtlichen Mindesteinzahlung und Wiederholung werden gesperrt. Nennkapital und noch ausstehender Anteil bleiben getrennt. Das vorhandene Einzelunternehmen behält seine eigenen Salden, Belege und Aufträge. Der Beschluss ist auf lokale simulierte Gründungsfinanzen begrenzt. [CP-0891](checkpoints/CP-0891.md)

## D-0254 – V13-Zahlungsbedingungen je Vertrag

**BESTÄTIGT · Nutzerwahl 1C · MG-002/V13-M2 · C04/I01/I11/I12/I18.**

14 Kalendertage bleiben Standard. Vor bindender Annahme können Vertragsparteien andere Zahlungsbedingungen vereinbaren, etwa 30 Kalendertage oder Vorkasse. Angebot, Gegenangebot, Annahme und Bindung der Zahlungsbedingung sind getrennt. Fälligkeit, tatsächlicher Zahlungstag und Buchungsperiode bleiben unterscheidbar. Vorkasse benötigt einen eigenen, beleggebundenen Finanzablauf. Diese Entscheidung wählt keine neue allgemeine Fristzählung. Der bisherige Spielstandard zählt bei Tageszielen den Rechnungstag mit und verschiebt Wochenendfälligkeit auf den nächsten Arbeitstag. [CP-0899](checkpoints/CP-0899.md)

## D-0255 – V13-Lieferantenzahlung mit Freigabe je Rechnung

**BESTÄTIGT · Nutzerwahl 2C · MG-002/V13-M2 · C07/I03/I18.**

Eine offene Lieferantenrechnung bleibt standardmäßig manuell zahlbar. Der Spieler kann pro Rechnung eine automatische Vollzahlung bei Deckung freigeben. Kundeneingänge des wirksamen Simulationsdatums werden zuerst verarbeitet. Unterdeckung führt zu keiner Teilzahlung. Offene Rechnungen zeigen Unterdeckung, zehn Kalendertage nach Fälligkeit eine Erinnerung und weitere 14 Kalendertage später eine Mahnung. Der Betrieb läuft weiter. Die Spielmahnstufen sind kein allgemeiner gesetzlicher Verzugsmechanismus. [CP-0899](checkpoints/CP-0899.md)

## D-0256 – V13-Voll- und Teilausfall im regulären Steuerprofil

**BESTÄTIGT · Nutzerwahl 3C · MG-002/V13-M2 · C03/I03/I10/I12.**

Ein belegter endgültiger Forderungsausfall kann vollständig oder teilweise sein. Bereits gezahlte, weiter offene und ausgefallene Beträge sind getrennt nachweisbar. Ein bloßes Zahlungsversäumnis löst keine Ausbuchung oder Umsatzsteuerkorrektur aus. Bei belegter Uneinbringlichkeit wird der betroffene Betrag samt Steueranteil periodengerecht und mit Bezug auf die Ursprungsrechnung korrigiert. Spätere Vereinnahmung braucht einen gesonderten Nachweis und erneute Steuerkorrektur. Fachliche Buchungs- und Rechtsprüfung sind vor Abnahme erforderlich. [CP-0899](checkpoints/CP-0899.md)

## D-0257 – V13-Vertragspersonalkosten und getrennte Lohnübung

**BESTÄTIGT · Nutzerwahl 4A · MG-002/V13-M2 · I10/I14/I20.**

Vertragliche Personalkosten bleiben im regulären Betrieb ergebnis- und auftragswirksam. Die V4-Lohnübung mit Brutto, Netto und Abzügen bleibt ein eigenständiges Lern-/Analytikangebot. Ihr Szenario wird nicht zur operativen Lohnabrechnung oder Abführung im V13-Betrieb. [CP-0899](checkpoints/CP-0899.md)

## D-0258 – V13-Storno bei ausbleibender Vorkasse

**BESTÄTIGT · Nutzerwahl 1A · MG-002/V13-M2 · D-0254.**

Bei ausbleibender vereinbarter Vorkasse bleiben Lieferung und Wareneingang gesperrt. Der Spieler kann nach Ablauf der ausdrücklich vereinbarten Zahlungs- und Abbruchfrist aktiv stornieren, sofern die Stornobedingung Vertragsbestandteil ist. Keine automatische Aufhebung. [CP-0902](checkpoints/CP-0902.md)

## D-0259 – V13-Ausfallnachweis im Postfach und bewusste Buchung

**BESTÄTIGT · Nutzerwahl 2A · MG-002/V13-M2 · D-0256.**

Das Spiel stellt einen eindeutig zugeordneten Ausfallnachweis im Postfach bereit. Der Spieler prüft ihn und bestätigt die Buchung ausdrücklich. Zeitablauf oder Kenntnisnahme allein lösen keine Ausfall- oder Steuerbuchung aus. [CP-0902](checkpoints/CP-0902.md)

## D-0260 – V13-Ausfallnachweis für eine abgeschlossene Periode

**BESTÄTIGT · Nutzerwahl 3A · MG-002/V13-M2 · D-0256.**

Wird ein Nachweis erst nach Abschluss seiner wirksamen Periode verfügbar oder bearbeitet, zeigt V13 den offenen Berichtigungsfall mit der ursprünglichen Periode an. Der bestätigte Abschluss bleibt erhalten. Das vollständige Berichtigungsverfahren folgt separat. Keine Verschiebung in eine beliebige andere Periode und keine automatische Finanzmutation aus dem offenen Fall. [CP-0902](checkpoints/CP-0902.md)

## D-0261 – Operativer V13-Leasingfall mit Kaufoption

**BESTÄTIGT · Nutzerwahl Kaufoption · MG-002/V13-M2 · I17.**

Für die Kompakt-CNC soll ein eigener operativer Leasingfall mit Kaufoption ausgearbeitet werden. Restkaufpreis, Vertragszuordnung, Bilanz- und Steuerfolgen werden anhand der konkreten Vertragsbedingungen erarbeitet. Das bisherige V8-Rechenangebot aus CP-0882 ist eine Quelle für die Vergleichswerte. Die Wahl der Kaufoption entscheidet weder den Restkaufpreis noch die wirtschaftliche Zurechnung oder die Behandlung eines Startbetrags. [CP-0906](checkpoints/CP-0906.md)

## D-0262 – Konditionen des CNC-Leasings mit Kaufoption

**BESTÄTIGT · Nutzerwahl 1A · MG-002/V13-M2 · I17.**

Der eigene V13-Vertragsfall nutzt die Kompakt-CNC, 36 Monate zu 174,22 € netto je Monat, 400,00 € netto als separat belegte Installation und 8.000,00 € netto bei Ausübung der Kaufoption. Während der Nutzungsüberlassung bleibt die marktgängige Maschine wirtschaftlich beim Leasinggeber, der das Restwertrisiko trägt. Rückgabe ist ohne Kaufpflicht möglich. Erst der ausgeübte und belegte Kauf führt zum Anlagenzugang. [CP-0908](checkpoints/CP-0908.md)

## D-0263 – Separater Investitionskredit für die CNC-Kaufoption

**BESTÄTIGT · Nutzerwahl 2C · MG-002/V13-M2 · I17.**

Vor Vertragsende kann der Spieler für eine zu erwartende Finanzierungslücke einen eigenen Investitionskredit anfragen. Kreditangebot und bestätigte Kreditzusage ändern weder Bank noch Schulden. Der separat ausgelöste Kauf erfordert am Optionstag Bankdeckung oder eine passende Zusage und die erneute Deckungs- und Rahmenprüfung. Nur bei erfolgreichem Kauf fließt der benötigte Kreditbetrag. Ohne Kauf erfolgt Rückgabe. [CP-0908](checkpoints/CP-0908.md)


## D-0264 – Schweizer Direktverkauf mit CHF-Rechnung und Zahlung

**BESTÄTIGT · Nutzerwahl „Schweiz und CHF freigeben“ · MG-002/V13-M2 · I07/I19/I22.**

V13 erhält einen Direktverkauf von Standardware aus dem deutschen Betrieb an einen gewerblichen Abnehmer in der Schweiz. Der Spielvertrag verwendet CHF für Angebot, Rechnung und Zahlung. Ausfuhrnachweis und Lieferung binden Menge und Auftrag. Die Werkstatt organisiert den Versand, der Abnehmer führt ein. Erlös, Forderung, Bank und Kursdifferenz werden in EUR mit nachvollziehbaren Kursbelegen erfasst. Der Fall führt keine deutsche Ausgangsumsatzsteuer bei belegter Steuerbefreiung; die Vorsteuer der inländischen Beschaffung bleibt separat. [CP-0910](checkpoints/CP-0910.md)

## D-0265 – Operative inländische Fertigungslizenz im V13-Betrieb

**Status:** BESTÄTIGT am 06.12.2026. **Bezug:** MG-002/V13 M2, I16, V7-LIZ-ERWERB-01. **Quelle:** Nutzerantwort „160 € netto plus 30,40 € Umsatzsteuer (Empfehlung)“ zum Vorschlag des operativen Inlandskaufs.

Die bisherige Fertigungslizenz wird als inländischer V13-Vertragsfall für das dafür bestimmte Teil übernommen, für höchstens zwölf Stück innerhalb von sieben Tagen. Die Gebühr beträgt 160,00 € netto und 30,40 € Umsatzsteuer. V13 bindet die Lizenz an einen Rechnungsbeleg und eine getrennte Zahlung. Die frühere V7-Übung mit ihrem begrenzten Übungsumfang bleibt als Quellfall erhalten. A02/A03 prüfen operative Nutzung, Abgrenzung und Buchungsdetails. [CP-0914](checkpoints/CP-0914.md).

## D-0266 – Monatliche Privatentnahme per Klick in V13

**Status:** BESTÄTIGT am 06.12.2026. **Bezug:** MG-002/V13 M2, I02, D-0142/D-0253. **Quelle:** Nutzerantwort „1C, 2A“, Auswahl 1C.

V13 zeigt den monatlichen Privatbedarf von 1.695 € im Einzelunternehmen und bucht die Entnahme nur auf bewussten Klick. Verfügbar ist höchstens das vorhandene eigene Geschäftsguthaben. Die Entnahme mindert Bank und Eigenkapital. Ein Fehlbetrag erzeugt keine Verbindlichkeit. Der Gründungsprivatbestand nach D-0253 und der Dispo dienen nicht zur Finanzierung der Entnahme. Die Buchung gehört zum Tag der Ausführung und ist pro offenem Monat einmalig. [CP-0917](checkpoints/CP-0917.md)

## D-0267 – Finanzierten Werkstattkauf Garching in V13 umsetzen

**Status:** BESTÄTIGT am 06.12.2026. **Bezug:** MG-002/V13 M2, I02, D-0142/D-0148. **Quelle:** Nutzerantwort „1C, 2A“, Auswahl 2A.

Der vorbereitete Garchinger Werkstattkauf (`site-12`) verwendet 80.000 € Kaufpreis und ein separat verhandeltes Darlehen über 50.000 € zu 6,5 % nominal p.a. und 180 Monaten, besichert durch eine simulierte Grundschuld. Kaufnebenkosten, Aufteilung zwischen Gebäude und Boden und Abschreibung werden quellengebunden abgeleitet und vor operativer Buchungsintegration fachlich geprüft. Die Zustimmung betrifft diesen konkreten Betriebsfall. [CP-0917](checkpoints/CP-0917.md)

## D-0268 – Einmalige Freigabe des V13-M8-RAM-Gates

**Status:** BESTÄTIGT am 15.12.2026. **Bezug:** MG-002/V13 M8, D-0248, CP-0930. **Quelle:** Nutzerauftrag nach Vorlage der Messabweichung: „Dokumentiere das RAM-Budget als bestanden.“

A01 führt das M8-RAM-Gate für Build `0a46343198b7a09e3aac1082e6ea942bf8d9483feb4da10a97cdc0e790e91d9c` als **PASS durch Nutzerfreigabe**. Der Messstatus bleibt **NONPASS**. Die Standardserie ergab 110.325.760 B Spitzen-RSS gegenüber 109.236.224 B, die verschachtelte Kontrollserie 110.227.456 B gegenüber 109.076.480 B. Referenz, Messmethode und O8-Ziele gelten unverändert. Die Ausnahme gilt ausschließlich für diesen V13-Build und ersetzt keinen Gerätebeleg. [CP-0931](checkpoints/CP-0931.md)

## D-0269 – Freigabe des V13-O8-Jahresbudgets für den geprüften Build

16.12.2026 · BESTÄTIGT · MG-002/V13 O8. Nutzerantwort auf CP-0936 und die offengelegte Restabweichung: „Mir reichen die Ergebnisse für ein PASS“.

A01 wertet die Antwort als Freigabe für O8 am geprüften Build `d64fd6268342f762478c572607235406cb52b73c1c2c8ef510b9647149c711e3`. Der 365-Tage-Lauf im Betrieb erreicht 30,10 % weniger Spitzen-RSS, der Betrieb mit Training 29,20 %. Das Trainingsbudget gilt für diesen Build als **PASS durch Nutzerfreigabe**. Seine Messabweichung von 1.369.293 Byte bleibt dokumentiert. Die Freigabe betrifft dieses Abnahmekriterium und diesen Build. Das zusätzliche 60-%-Stretch-Ziel bleibt offen. [CP-0935](checkpoints/CP-0935.md) · [CP-0936](checkpoints/CP-0936.md) · [CP-0937](checkpoints/CP-0937.md)

## D-0270 – A09-Testplan als Skill und regelmäßige Retro-Prüfung

**BESTÄTIGT · Nutzerauftrag vom 20.12.2026 · MG-002/0.141/T-0207.** Der Muss-/Soll-/Kann-Testplan wird als Repository-Skill für A09 verankert. A09 prüft ihn bei den bereits festgelegten Retro-Auslösern: nach jedem 250. CP umfassend, nach erfolgreichen Commits und Pushes als Delta-Check. A09 meldet A01 begründete Änderungen oder `keine Änderung`. Änderungen an Testpflichten, Prioritäten oder Release-Gates werden dem Nutzer als Ja/Nein/Gegenvorschlag vorgelegt und erst nach Bestätigung eingetragen. A09s unabhängige QA und die bestehenden Freigabegrenzen bleiben erhalten. [CP-0949](checkpoints/CP-0949.md)

## D-0271 – Arbeitsweise und Zielgröße des Master Agent

**BESTÄTIGT · Nutzerantworten zur Zusammenarbeit · versionsübergreifend.** A01 plant je neuem oder neu zugeschnittenem Ziel genau einen durchgehend spielbaren Kernablauf mit höchstens zehn binären, einzeln prüfbaren Kriterien. Bei Überschreitung wird vor der Umsetzung in kleinere Teilziele geteilt. Je Ziel werden Umsetzungsstand und unabhängiger A09-Prüfstand getrennt ausgewiesen. Ein Ticket hat einen verantwortlichen Agenten; zusammenhängende Ergebnisse werden gebündelt reviewt. Die erste Spielebene zeigt wirtschaftliche Entscheidungen, Details sind optional einsehbar. Nutzer-PASS wird über eine kurze Checkliste an konkrete Pakete, Geräte und Abläufe gebunden. Die bisherigen Freigabe- und Berichtspflichten bleiben bestehen. [Master Agent](../../agents/Master%20Agent.md) · [CP-0950](checkpoints/CP-0950.md)
