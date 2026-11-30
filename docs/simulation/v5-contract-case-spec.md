# V5 R01/R02 – Vertragsfälle und isolierter Szenariokern

**Status:** A02-Entwurf, dokumentarisch; Runtime/API nicht durch diese Datei freigegeben.
**Adressat:** A01 – MASTER_ORCHESTRATOR
**Bezug:** MG-002 / V5 / T-0153 / CP-0794 / M2, R01 und R02
**Quellenbasis:** T-0153-Belege in `docs/legal/v5-recht-steuern-erste-prueffaelle.md` und `docs/legal/v5-recht-steuern-quellen-kompetenzmatrix.md`.

## Zweck und Grenzen

Dieses Dokument beschreibt zwei isolierte, von Hand bedienbare Sollfälle und konkrete Event-Fixtures. Es verändert keine V3-/V4-Laufzeit oder Unternehmenszustände. Event-IDs und Payloads sind Testdaten für einen späteren Szenariokern, keine produktiven IDs oder Persistenz-/Save-Verträge. Keine Forderung, Steuer, Cash-, Subledger- oder Hauptbuchbuchung entsteht.

| Autorisierungsebene | Status | Beleg/Grenze |
|---|---|---|
| Domain-/Eventvertrag | PROPOSED | Vor Aktivierung sind A08-Rechtsprüfung und fachliche Freigabe nötig. |
| Runtime/API | NOT_REQUESTED | A02 darf Engine/Tests nur auf ausdrücklich implementierenden Auftrag ändern; aktuell keine Implementierung. |
| V5 lokaler JSON Export/Import | USER-AUTHORIZED, CASE-SCOPE | A01 meldet Nutzerfreigabe für diese V5-Fälle; kein V4-Migrationspfad und hier kein Export-/Importcode. |
| Persistenz/Schema | N/A | Event-Fixtures sind flüchtige Testinputs, kein produktives Schema. |
| Produktive Finanzmutation | NEIN | Rechnungsobjekte sind nur nichtbuchende Belege. |
| Release | NOT_REQUESTED | Kein Browser-/Geräte- oder Releasebeleg. |

## Gemeinsame Ereignisregeln

1. Auftraggeber/Käufer bzw. Besteller ist die empfangende Kundenseite. Nur die Gegenpartei kann ein Angebot annehmen. Beim Werkfall kann nur der Besteller abnehmen.
2. Konditionen eines Angebots sind ein unveränderlicher Snapshot. Änderungen erzeugen eine neue Angebotsfassung; sie überschreiben weder Angebot noch Auftrag.
3. Nur eine fristgerechte Annahme aller unveränderten Konditionen schließt den Vertrag. Eine geänderte Annahme wird als Gegenangebot behandelt. Vor Annahme des vollständigen Gegenangebots entsteht kein Auftrag. Ein abgelaufenes Angebot kann nicht rückwirkend angenommen werden.
4. Vertrag, Lieferung bzw. Leistung, Abnahme und Rechnungsbeleg sind getrennte Status. Ein Rechnungsbeleg verändert in diesem Prototyp weder Salden noch Steuer-/Finanzstatus.
5. Laufzeitreihenfolge ist pro Testlauf deterministisch. Wiederholtes Absenden desselben Test-Event-IDs darf keinen zweiten Zustandsübergang erzeugen. Die IDs dienen nur der Testnachvollziehbarkeit.

### Eventtypen

| Event | Akteur | Vorbedingung | Wirkung |
|---|---|---|---|
| `OfferIssued` | jeweiliger Anbieter | Vollständige Konditionen | Angebot offen; Frist sichtbar. |
| `OfferAccepted` | Empfänger | Offen, innerhalb Frist, unveränderte Konditionen | Ein Vertrag mit identischem Snapshot. |
| `OfferChanged` | Empfänger | Angebot offen | Original nicht angenommen; Gegenangebotstatus, kein Auftrag. |
| `CounterofferAccepted` | ursprünglicher Anbieter | Vollständiges Gegenangebot offen | Ein Vertrag exakt gemäß Gegenangebot. |
| `OfferDeclined` | Empfänger | Angebot offen | Kein Vertrag. |
| `OfferExpired` | Szenariouhr | Frist verstrichen, keine Annahme | Kein Vertrag aus dieser Angebotsfassung. |
| `DeliveryRecorded` | Auftragnehmer | Kaufvertrag besteht | Lieferbeleg; keine Werkabnahme. |
| `WorkCompletionRecorded` | Auftragnehmer | Werkvertrag besteht | Dokumentierte Leistung zur Prüfung; noch keine Abnahme. |
| `AcceptanceRecorded` | Besteller | Leistung und vereinbarter Test belegt | Abnahmebeleg durch Besteller. |
| `InvoiceEvidenceIssued` | Auftragnehmer | Im Fall erforderliche Vertrags-/Leistungsbelege vorliegen | Nichtbuchender Beleg mit Referenzen; keinerlei Finanzmutation. |

## R01-01 – Kaufvertrag: vorhandene Katalogware

**Fixierte Testdaten aus T-0153:** zehn vorhandene Winkel; 120,00 € netto gesamt; Lieferung am 25.01.2027. Angebot A-001 geht am 18.01.2027 zu und ist bis einschließlich 20.01.2027 bindend. Unveränderte Annahme am 19.01. ist der Positivfall. Eine Antwort „acht Stück“ am 19.01. ist die Gegenprobe; Annahme am 21.01. ist verspätet.

| Test-Event-ID | Datum | Payload/Spieleraktion | Erwarteter Zustand |
|---|---|---|---|
| R01-E01 | 18.01.2027 | `OfferIssued`: A-001, seller=customer, buyer=company, item=10 vorhandene Winkel, total=12000 Cent netto, delivery=25.01.2027, validThrough=20.01.2027 | `OFFERED`; kein Auftrag/Finanzbeleg. |
| R01-E02 | 19.01.2027 | `OfferAccepted`: A-001, acceptedSnapshot exakt gleich Angebots-Snapshot | `CONTRACTED`; genau ein Auftrag mit zehn Stück/12000 Cent/25.01. Snapshot unveränderlich. |
| R01-E03 | 25.01.2027 | `DeliveryRecorded`: Auftrag aus E02, Lieferschein LS-R01-01 | `DELIVERED`; ein Lieferbeleg, keine Abnahme. |
| R01-E04 | 25.01.2027 | `InvoiceEvidenceIssued`: Rechnungsevidenz AR-R01-01 referenziert Auftrag und LS-R01-01, 12000 Cent netto | `INVOICE_EVIDENCE`; keine Forderungs-, Steuer-, Cash- oder Ledgeränderung. |
| R01-N01 | 19.01.2027 | `OfferChanged`: Antwort auf A-001 mit Menge 8 | `COUNTEROFFER_RECEIVED`; A-001 nicht angenommen, kein Auftrag. T-0153 gibt keinen vollständigen geänderten Preissnapshot vor; die Annahme bleibt deshalb gesperrt, bis alle Gegenkonditionen explizit vorliegen. Es wird kein Preis abgeleitet. |
| R01-N02 | 21.01.2027 | `OfferAccepted`: Versuch, A-001 anzunehmen | Abgewiesen/`EXPIRED`; kein Vertrag/Auftrag aus A-001. |

**UI-Ablauf:** Eingang öffnen → Konditionen lesen → „Unverändert annehmen“, „Änderung vorschlagen“ oder „Ablehnen“. Die Acht-Stück-Antwort zeigt klar „Gegenangebot – noch kein Auftrag“. Die ursprüngliche Frist und Angebotsfassung bleiben sichtbar. Lieferschein und Rechnungsbeleg erscheinen erst nach ihren getrennten Schritten.

**Rechtsbezug gemäß T-0153:** BGB §§ 145–150, § 433. Bei herzustellenden beweglichen Sachen muss die Vertragsart, insbesondere Abgrenzung zu § 650 BGB, A08 vor Aktivierung prüfen; dieser Katalogwarefall verallgemeinert die Klassifikation nicht.

## R02-01 – Werkvertrag: Reparatur einer kundeneigenen Maschine

**Fixierte Testdaten aus T-0153:** Reparatur einer kundeneigenen Maschine; A-002 bestimmt einen dokumentierten Funktionstest, 300,00 € netto Festpreis und Fertigstellung am 22.01.2027. Der Testfall sieht unveränderte Annahme, dokumentierte Reparatur und Abnahme durch den Besteller am 22.01. vor. Ein Angebotszugangs-/Annahmedatum ist in den Testdaten nicht festgelegt und wird nicht erfunden.

| Test-Event-ID | Datum | Payload/Spieleraktion | Erwarteter Zustand |
|---|---|---|---|
| R02-E01 | Eingabe im Falllauf | `OfferIssued`: A-002, repair=kundeneigene Maschine, acceptanceEvidence=dokumentierter Funktionstest, price=30000 Cent netto, due=22.01.2027 | `OFFERED`; kein Auftrag oder Finanzbeleg. |
| R02-E02 | Eingabe im Falllauf | Besteller sendet unveränderte Annahme von A-002 | `CONTRACTED`; genau ein Auftrag mit identischem Leistungs-/Preis-/Termin-Snapshot. |
| R02-E03 | 22.01.2027 | Auftragnehmer dokumentiert Reparatur und Funktionstest (`WorkCompletionRecorded`, Beleg FT-R02-01) | `WORK_PRESENTED`; Abnahmeaktion wird nur dem Besteller angeboten. |
| R02-E04 | 22.01.2027 | Besteller nimmt mit Referenz auf FT-R02-01 ab (`AcceptanceRecorded`, Beleg AB-R02-01) | `ACCEPTED`; genau ein Abnahmebeleg, Akteurrolle Besteller. |
| R02-E05 | 22.01.2027 | `InvoiceEvidenceIssued`: AR-R02-01 referenziert Auftrag und AB-R02-01, 30000 Cent netto | `INVOICE_EVIDENCE`; nichtbuchender Beleg, keine Finanzmutation. |
| R02-N01 | 22.01.2027 | Werkstatt/Auftragnehmer versucht, selbst abzunehmen | Abgewiesen; Status und Belege unverändert, keine Rechnungsevidenz aus diesem Klick. |
| R02-N02 | 22.01.2027 | Besteller-Abnahme ohne dokumentierten Funktionstest | Gesperrt; kein Abnahmebeleg und keine fingierte Prüfevidenz. |

**UI-Ablauf:** Auftrag zeigt Leistungsbeschreibung, Funktionstest, Festpreis und Fertigstellung. Auftragnehmer kann „Reparatur und Test dokumentieren“ wählen. Anschließend erhält der Besteller den Abnahmeschritt mit Testbeleg. Auftragnehmer sieht nur, dass eine Entscheidung aussteht; er kann diese nicht selbst auslösen.

**Rechtsbezug gemäß T-0153:** BGB §§ 631, 640 und 641. Unwesentlicher Mangel, fiktive Abnahme und abweichende Fälligkeit werden von diesem Minimalfall nicht entschieden.

## Isolierter bedienbarer Szenariokern

Als spätere Testansicht (nur nach eigenem Implementierungsauftrag) werden die zwei Fälle als Alltagssprache-Karten angeboten. Pro Lauf wird genau ein Fall in einem flüchtigen Szenariozustand geladen. Zeitlinie, Parteien, Angebots-Snapshot, zulässige Aktionen und Belegkette sind sichtbar. Unzulässige Aktionen zeigen den Grund und ändern den Zustand nicht. Ein „Fall zurücksetzen“-Knopf startet denselben Test reproduzierbar neu.

Der von A01 gemeldete lokale V5-JSON-Export/-Import kann später ausschließlich diese V5-Testfälle sichern/wiederherstellen; er darf keine V4-Objekte migrieren oder produktive Buchungen auslösen. Diese Datei legt dafür kein JSON-Saveformat fest. Vor einem entsprechenden Runtimeauftrag ist dessen genaue Grenze separat festzuschreiben.

## Abnahmetests für eine spätere Runtime

Diese Tests sind Spezifikation, nicht ausgeführte Tests oder Runtimefreigabe.

| ID | Prüfschritt | PASS |
|---|---|---|
| R01-P1 | A-001 exakt am 19.01. annehmen | Ein Vertrag/Auftrag; snapshot unverändert. |
| R01-N1 | Menge am 19.01. auf acht ändern | Nur Gegenangebot; kein Auftrag. |
| R01-N2 | A-001 am 21.01. annehmen | Fristbedingte Abweisung; kein Vertrag. |
| R01-P2 | Lieferung 25.01. erfassen | Genau ein LS; keine Abnahme. |
| R02-P1 | A-002 unverändert annehmen und Funktionstest dokumentieren | Auftrag; vor Bestellerentscheidung Status `WORK_PRESENTED`. |
| R02-N1 | Auftragnehmer versucht Abnahme | Abgewiesen; Zustand unverändert. |
| R02-P2 | Besteller nimmt belegten Test am 22.01. ab | Ein Abnahmebeleg, Akteur Besteller. |
| R02-N2 | Abnahme ohne Funktionstestbeleg | Gesperrt; kein Beleg. |
| FIN-N1 | Rechnungsbeleg ausgeben | Kein Cash-, Ledger-, Steuer- oder Subledger-Delta. |
| ISO-N1 | Testlauf exportieren/importieren/zurücksetzen | Nur freigegebener V5-Fallzustand; kein V4-Migrations- oder Buchungseffekt. |

## Übergaben und offene Prüfungen

- **A08:** Rechtsfassung/Geltungsbeginn prüfen; R01-Vertragsart und R02-Tatsachen vor Aktivierung bestätigen.
- **A03:** Bei späterer Finanzintegration separaten Rechnungs-/Forderungs-/Zahlungseventvertrag festlegen; dieser Entwurf gibt keine Buchungsregel vor.
- **A01:** Runtimeauftrag separat beauftragen. Ein Annahmepfad für das R01-Acht-Stück-Gegenangebot braucht einen vollständigen, explizit vorgegebenen Preissnapshot; es wird hier kein Wert erfunden.
- **A09:** Nach Umsetzung Positiv-/Negativtests unabhängig ausführen.
- **A12:** Nach verfügbarer Runtime Browser-/Touchprüfung getrennt durchführen.

**Keine Runtimeimplementierung, kein Schema und keine Finanzbuchung wurden vorgenommen.**
