// Generated verbatim from docs/learning/t-0068-v3-ereignisfragen-katalog-entwurf.md. Do not edit item text here.
export const V3_EVENT_CATALOG_VERSION = 'T-0068-EVT-50-2026-10-31';
export const V3_EVENT_CATALOG = Object.freeze([
  {
    "id": "EVT-001",
    "competenceIds": [
      "vw-business-cycle"
    ],
    "competenceText": "`vw-business-cycle`",
    "context": "Makro-Snapshot (Phase, Übergangsgrund, Nachfrageindikator)",
    "sourceRefs": "T68-S1/T68-S2/T68-S3",
    "difficulty": "Grundwissen.",
    "question": "Ein synthetischer Makro-Snapshot zeigt: Produktionsindex +1 % nach vier Rückgängen, weiterhin unter Trend; passende Anfragen +8 %, aber die Angebotsannahmequote sinkt. Welche Einordnung folgt?",
    "options": {
      "A": "Die Produktionswende beweist eine breite Erholung; der Betrieb sollte die Angebotsmenge sofort dauerhaft erhöhen.",
      "B": "Weil der Index noch unter Trend liegt, bleibt die Nachfrage zwingend rückläufig; die höheren Anfragen sind für die Planung bedeutungslos.",
      "C": "Die höhere Anfragezahl kann direkt als Auftragszuwachs verwendet werden, da die sinkende Annahmequote nur die Konkurrenz betrifft.",
      "D": "Die Signale sind gemischt: Anfragevolumen und Produktionslage getrennt verfolgen und den Rückgang der Annahmequote als betrieblichen Faktor untersuchen."
    },
    "correctOption": "D",
    "explanation": "Die Fallwerte zeigen gegenläufige Entwicklungen und erlauben keine eindeutige Phasenfestlegung; Anfrage, Annahmequote und Makroindikator sind getrennte Größen.",
    "companyEffect": "**Unternehmenswirkung (nur Erklärtext):** unterstützt vorsichtige Kapazitätsplanung statt sicherer Absatzannahme.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "1. **EVT-001 · `vw-business-cycle` · Makro-Snapshot (Phase, Übergangsgrund, Nachfrageindikator) · T68-S1/T68-S2/T68-S3 · Grundwissen.** Ein synthetischer Makro-Snapshot zeigt: Produktionsindex +1 % nach vier Rückgängen, weiterhin unter Trend; passende Anfragen +8 %, aber die Angebotsannahmequote sinkt. Welche Einordnung folgt? A Die Produktionswende beweist eine breite Erholung; der Betrieb sollte die Angebotsmenge sofort dauerhaft erhöhen. B Weil der Index noch unter Trend liegt, bleibt die Nachfrage zwingend rückläufig; die höheren Anfragen sind für die Planung bedeutungslos. C Die höhere Anfragezahl kann direkt als Auftragszuwachs verwendet werden, da die sinkende Annahmequote nur die Konkurrenz betrifft. D Die Signale sind gemischt: Anfragevolumen und Produktionslage getrennt verfolgen und den Rückgang der Annahmequote als betrieblichen Faktor untersuchen. **Lösung D.** Die Fallwerte zeigen gegenläufige Entwicklungen und erlauben keine eindeutige Phasenfestlegung; Anfrage, Annahmequote und Makroindikator sind getrennte Größen. **Unternehmenswirkung (nur Erklärtext):** unterstützt vorsichtige Kapazitätsplanung statt sicherer Absatzannahme. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-002",
    "competenceIds": [
      "vw-business-cycle"
    ],
    "competenceText": "`vw-business-cycle`",
    "context": "Makro-Snapshot und Kapazitätsstatus",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Die Anfragen wachsen, aber die Maschine hat bis zum gewünschten Termin nur 14 freie Stunden. Ein neuer Auftrag benötigt 10 Stunden; ein zweiter benötigt 8 Stunden. Beide haben positiven Deckungsbeitrag. Welche Angebotsentscheidung ist am besten begründet?",
    "options": {
      "A": "Beide Aufträge zusagen, weil ihr Deckungsbeitrag positiv ist; die Engpassstunden lassen sich nach Annahme verteilen.",
      "B": "Den Auftrag mit dem höheren Umsatz wählen, ohne den benötigten Maschinenstunden oder den bereits zugesagten Terminen Gewicht zu geben.",
      "C": "Beide Anfragen ablehnen, bis zusätzliche Maschinenkapazität dauerhaft beschafft ist.",
      "D": "Die 14 freien Stunden mit den Auftragsanforderungen abgleichen und Preis, Termin oder Annahme so wählen, dass Kapazitäts- und Ergebnisfolgen berücksichtigt sind."
    },
    "correctOption": "D",
    "explanation": "Zusammen benötigen die Aufträge 18 Stunden und überschreiten die verfügbare Kapazität um 4 Stunden. Ein positiver Deckungsbeitrag allein löst den Engpass nicht.",
    "companyEffect": "**Wirkung:** macht Termin- und Kostenrisiken sichtbar.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "2. **EVT-002 · `vw-business-cycle` · Makro-Snapshot und Kapazitätsstatus · T68-S2/T68-S3 · Aufbauwissen.** Die Anfragen wachsen, aber die Maschine hat bis zum gewünschten Termin nur 14 freie Stunden. Ein neuer Auftrag benötigt 10 Stunden; ein zweiter benötigt 8 Stunden. Beide haben positiven Deckungsbeitrag. Welche Angebotsentscheidung ist am besten begründet? A Beide Aufträge zusagen, weil ihr Deckungsbeitrag positiv ist; die Engpassstunden lassen sich nach Annahme verteilen. B Den Auftrag mit dem höheren Umsatz wählen, ohne den benötigten Maschinenstunden oder den bereits zugesagten Terminen Gewicht zu geben. C Beide Anfragen ablehnen, bis zusätzliche Maschinenkapazität dauerhaft beschafft ist. D Die 14 freien Stunden mit den Auftragsanforderungen abgleichen und Preis, Termin oder Annahme so wählen, dass Kapazitäts- und Ergebnisfolgen berücksichtigt sind. **Lösung D.** Zusammen benötigen die Aufträge 18 Stunden und überschreiten die verfügbare Kapazität um 4 Stunden. Ein positiver Deckungsbeitrag allein löst den Engpass nicht. **Wirkung:** macht Termin- und Kostenrisiken sichtbar. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-003",
    "competenceIds": [
      "vw-economic-indicators"
    ],
    "competenceText": "`vw-economic-indicators`",
    "context": "Anfrageeingänge nach Datum/Segment",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetischer Indikator sinkt im August gegenüber Juli um 6 %. Im Vorjahr sank er im selben Zeitraum um 5 %; die saisonbereinigte Reihe zeigt im aktuellen Jahr −1 %. Welche Auswertung ist am aussagekräftigsten?",
    "options": {
      "A": "Den unbereinigten Rückgang von 6 % als zusätzliche Konjunkturabschwächung gegenüber dem Vorjahr werten.",
      "B": "Den Vorjahreswert als alleinige Referenz verwenden und die saisonbereinigte Reihe ignorieren.",
      "C": "Saisonvergleich und saisonbereinigte Reihe zusammen betrachten. Bei der eigenen Auftragslage prüfen, ob sich die Kundenmischung verändert hat.",
      "D": "Nur die saisonbereinigte Monatsrate heranziehen und aus −1 % unmittelbar eine Rezessionsphase ableiten."
    },
    "correctOption": "C",
    "explanation": "Der Vorjahresvergleich zeigt ein ähnliches saisonales Muster; die bereinigte Reihe weist auf eine kleinere Veränderung hin. Daraus allein folgt jedoch keine vollständige Phasenbestimmung.",
    "companyEffect": "**Wirkung:** verhindert überstürzte Vertriebsreaktionen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "3. **EVT-003 · `vw-economic-indicators` · Anfrageeingänge nach Datum/Segment · T68-S2/T68-S3 · Aufbauwissen.** Ein synthetischer Indikator sinkt im August gegenüber Juli um 6 %. Im Vorjahr sank er im selben Zeitraum um 5 %; die saisonbereinigte Reihe zeigt im aktuellen Jahr −1 %. Welche Auswertung ist am aussagekräftigsten? A Den unbereinigten Rückgang von 6 % als zusätzliche Konjunkturabschwächung gegenüber dem Vorjahr werten. B Den Vorjahreswert als alleinige Referenz verwenden und die saisonbereinigte Reihe ignorieren. C Saisonvergleich und saisonbereinigte Reihe zusammen betrachten. Bei der eigenen Auftragslage prüfen, ob sich die Kundenmischung verändert hat. D Nur die saisonbereinigte Monatsrate heranziehen und aus −1 % unmittelbar eine Rezessionsphase ableiten. **Lösung C.** Der Vorjahresvergleich zeigt ein ähnliches saisonales Muster; die bereinigte Reihe weist auf eine kleinere Veränderung hin. Daraus allein folgt jedoch keine vollständige Phasenbestimmung. **Wirkung:** verhindert überstürzte Vertriebsreaktionen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-004",
    "competenceIds": [
      "vw-business-cycle"
    ],
    "competenceText": "`vw-business-cycle`",
    "context": "Kosten-/Kapazitätsanzeige",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Grundwissen.",
    "question": "Die Auftragsmenge fällt im Monat von 100 auf 70 Stück; die vereinbarte Miete bleibt 2.000 €. Variable Kosten betragen unverändert 40 € je Stück. Welche Aussage zur Mietbelastung je Stück trifft zu?",
    "options": {
      "A": "Sie sinkt von 20 € auf 14 €, weil mit weniger Aufträgen weniger Mietfläche genutzt wird.",
      "B": "Sie bleibt 20 €, weil der Mietvertrag unverändert ist und Fixkosten je Stück konstant bleiben.",
      "C": "Die monatliche Miete steigt im gleichen Verhältnis wie die Stückkosten auf rund 2.857 €.",
      "D": "Sie steigt von 20 € auf rund 28,57 €; die monatliche Fixmiete bleibt aber unverändert."
    },
    "correctOption": "D",
    "explanation": "2.000/100 = 20 € je Stück; 2.000/70 ≈ 28,57 €. Die monatliche Fixmiete bleibt gleich, aber ihre Verteilung je Stück steigt.",
    "companyEffect": "**Wirkung:** lenkt auf Liquidität und Kapazitätsnutzung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "4. **EVT-004 · `vw-business-cycle` · Kosten-/Kapazitätsanzeige · T68-S2/T68-S3 · Grundwissen.** Die Auftragsmenge fällt im Monat von 100 auf 70 Stück; die vereinbarte Miete bleibt 2.000 €. Variable Kosten betragen unverändert 40 € je Stück. Welche Aussage zur Mietbelastung je Stück trifft zu? A Sie sinkt von 20 € auf 14 €, weil mit weniger Aufträgen weniger Mietfläche genutzt wird. B Sie bleibt 20 €, weil der Mietvertrag unverändert ist und Fixkosten je Stück konstant bleiben. C Die monatliche Miete steigt im gleichen Verhältnis wie die Stückkosten auf rund 2.857 €. D Sie steigt von 20 € auf rund 28,57 €; die monatliche Fixmiete bleibt aber unverändert. **Lösung D.** 2.000/100 = 20 € je Stück; 2.000/70 ≈ 28,57 €. Die monatliche Fixmiete bleibt gleich, aber ihre Verteilung je Stück steigt. **Wirkung:** lenkt auf Liquidität und Kapazitätsnutzung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-005",
    "competenceIds": [
      "vw-economic-indicators"
    ],
    "competenceText": "`vw-economic-indicators`",
    "context": "Aktivitäts-/Trendindikator",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetischer Aktivitätsindex steigt von 96 auf 98; sein Trendwert liegt bei 100. Welche Aussage trennt Veränderung und Niveau korrekt?",
    "options": {
      "A": "Der Index wächst, also ist die Wirtschaft bereits über dem Trend und im Boom.",
      "B": "Der Index liegt unter dem Trend, also muss seine Veränderungsrate negativ sein.",
      "C": "Der Index ist gestiegen, liegt aber noch unter dem Trend; Richtung und Niveau geben unterschiedliche Informationen.",
      "D": "Der Abstand von 2 Punkten zum Trend misst direkt den Rückgang gegenüber der Vorperiode."
    },
    "correctOption": "C",
    "explanation": "Der Index nimmt zu, bleibt aber unter dem Trendwert. Veränderungsrichtung und Niveau sind verschiedene Informationen.",
    "companyEffect": "**Wirkung:** bremst unbelegte Preis-/Absatzannahmen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "5. **EVT-005 · `vw-economic-indicators` · Aktivitäts-/Trendindikator · T68-S2/T68-S3 · Aufbauwissen.** Ein synthetischer Aktivitätsindex steigt von 96 auf 98; sein Trendwert liegt bei 100. Welche Aussage trennt Veränderung und Niveau korrekt? A Der Index wächst, also ist die Wirtschaft bereits über dem Trend und im Boom. B Der Index liegt unter dem Trend, also muss seine Veränderungsrate negativ sein. C Der Index ist gestiegen, liegt aber noch unter dem Trend; Richtung und Niveau geben unterschiedliche Informationen. D Der Abstand von 2 Punkten zum Trend misst direkt den Rückgang gegenüber der Vorperiode. **Lösung C.** Der Index nimmt zu, bleibt aber unter dem Trendwert. Veränderungsrichtung und Niveau sind verschiedene Informationen. **Wirkung:** bremst unbelegte Preis-/Absatzannahmen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-006",
    "competenceIds": [
      "vw-economic-indicators"
    ],
    "competenceText": "`vw-economic-indicators`",
    "context": "Makro-Snapshot mit Quelle/Szenariokennzeichen",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Ein Frühindikator steigt drei Monate. Die Produktionsreihe ist noch schwach; die eigene Anfragezahl steigt, die qualifizierte Auslastung liegt bereits bei 92 %. Welche Anpassung der Planung ist am tragfähigsten?",
    "options": {
      "A": "Ein Erholungsszenario ergänzen, bestätigte Aufträge und Ist-Daten getrennt halten und die Engpasskapazität vor neuen Zusagen prüfen.",
      "B": "Die Kapazität im Basisplan dauerhaft erweitern, weil drei positive Frühindikator-Monate den späteren Auftragszuwachs bestätigen.",
      "C": "Den Anfrageanstieg als gesicherten Umsatz verwenden und die Produktionsreihe erst bei einer weiteren Abschwächung berücksichtigen.",
      "D": "Jede Anpassung bis zu stärkeren Produktionsdaten unterlassen und die erhöhte Auslastung bei der Angebotsplanung ausblenden."
    },
    "correctOption": "A",
    "explanation": "Ein Frühindikator stützt ein Szenario, aber weder die Auftragsrealisierung noch zusätzliche Kapazität. Bei bereits hoher Auslastung ist der Engpass vor Zusagen zu prüfen.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "6. **EVT-006 · `vw-economic-indicators` · Makro-Snapshot mit Quelle/Szenariokennzeichen · T68-S2/T68-S3 · Transferwissen.** Ein Frühindikator steigt drei Monate. Die Produktionsreihe ist noch schwach; die eigene Anfragezahl steigt, die qualifizierte Auslastung liegt bereits bei 92 %. Welche Anpassung der Planung ist am tragfähigsten? A Ein Erholungsszenario ergänzen, bestätigte Aufträge und Ist-Daten getrennt halten und die Engpasskapazität vor neuen Zusagen prüfen. B Die Kapazität im Basisplan dauerhaft erweitern, weil drei positive Frühindikator-Monate den späteren Auftragszuwachs bestätigen. C Den Anfrageanstieg als gesicherten Umsatz verwenden und die Produktionsreihe erst bei einer weiteren Abschwächung berücksichtigen. D Jede Anpassung bis zu stärkeren Produktionsdaten unterlassen und die erhöhte Auslastung bei der Angebotsplanung ausblenden. **Lösung A.** Ein Frühindikator stützt ein Szenario, aber weder die Auftragsrealisierung noch zusätzliche Kapazität. Bei bereits hoher Auslastung ist der Engpass vor Zusagen zu prüfen. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-007",
    "competenceIds": [
      "vw-exchange-rate"
    ],
    "competenceText": "`vw-exchange-rate`",
    "context": "Wechselkurs-/Expositionswert",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein importiertes Teil kostet 1.000 USD. Die Umrechnung wird je Bestellung neu vorgenommen; der Kurs steigt von 1,10 auf 1,15 USD je Euro. Gebühren und Fremdwährungspreis bleiben gleich. Um wie viel sinkt der Euro-Einkaufspreis ungefähr?",
    "options": {
      "A": "Um 39,53 €, denn 1.000/1,10 € minus 1.000/1,15 € beträgt rund 39,53 €.",
      "B": "Um 41,32 €, wenn 4,55 % des alten Eurobetrags als Kostenrückgang angesetzt werden.",
      "C": "Um 50,00 €, weil die Kursdifferenz von 0,05 mit dem Fremdwährungsbetrag multipliziert wird.",
      "D": "Um 43,48 €, wenn die Kursdifferenz durch den neuen Kurs geteilt und auf 1.000 USD angewandt wird."
    },
    "correctOption": "A",
    "explanation": "Der Eurobetrag sinkt von etwa 909,09 € auf 869,57 €. Die Differenz beträgt rund 39,53 €; die anderen Optionen wenden die Kursänderung auf eine falsche Basis an.",
    "companyEffect": "**Wirkung:** Anlass, Kalkulationsannahmen zu prüfen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "7. **EVT-007 · `vw-exchange-rate` · Wechselkurs-/Expositionswert · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Ein importiertes Teil kostet 1.000 USD. Die Umrechnung wird je Bestellung neu vorgenommen; der Kurs steigt von 1,10 auf 1,15 USD je Euro. Gebühren und Fremdwährungspreis bleiben gleich. Um wie viel sinkt der Euro-Einkaufspreis ungefähr? A Um 39,53 €, denn 1.000/1,10 € minus 1.000/1,15 € beträgt rund 39,53 €. B Um 41,32 €, wenn 4,55 % des alten Eurobetrags als Kostenrückgang angesetzt werden. C Um 50,00 €, weil die Kursdifferenz von 0,05 mit dem Fremdwährungsbetrag multipliziert wird. D Um 43,48 €, wenn die Kursdifferenz durch den neuen Kurs geteilt und auf 1.000 USD angewandt wird. **Lösung A.** Der Eurobetrag sinkt von etwa 909,09 € auf 869,57 €. Die Differenz beträgt rund 39,53 €; die anderen Optionen wenden die Kursänderung auf eine falsche Basis an. **Wirkung:** Anlass, Kalkulationsannahmen zu prüfen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-008",
    "competenceIds": [
      "vw-exchange-rate"
    ],
    "competenceText": "`vw-exchange-rate`",
    "context": "Angebotsannahmen/Materialpreis",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Ein Auftrag benötigt zehn importierte Teile zu je 80 USD. Im Kalkulationssnapshot gilt 0,90 €/USD; vor Ablauf des Angebots wird für eine Sensitivität 0,94 €/USD angenommen. Gebühren bleiben gleich. Welcher zusätzliche Euro-Einkaufsaufwand ergibt sich in diesem Szenario?",
    "options": {
      "A": "28,80 €, weil die Änderung von 4 % auf den bisherigen Eurobetrag von 720 € angewandt wird.",
      "B": "30,08 €, wenn die Kursdifferenz von 0,04 auf den neuen Eurobetrag angewandt wird.",
      "C": "0 €, weil eine Wechselkursänderung erst nach Zahlung in einer Kalkulation berücksichtigt werden darf.",
      "D": "32,00 €, weil der gleiche Mengenbedarf bei 0,04 € Mehrkosten je USD insgesamt 800 USD umfasst."
    },
    "correctOption": "D",
    "explanation": "Zehn Teile zu 80 USD ergeben 800 USD; 800 × (0,94−0,90) €/USD = 32 €. Das ist eine Sensitivitätsannahme, keine Buchung oder Marktprognose.",
    "companyEffect": "**Wirkung:** schützt die Einschätzung des Beitrags.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "8. **EVT-008 · `vw-exchange-rate` · Angebotsannahmen/Materialpreis · T68-S2/T68-S3/T68-S4 · Transferwissen.** Ein Auftrag benötigt zehn importierte Teile zu je 80 USD. Im Kalkulationssnapshot gilt 0,90 €/USD; vor Ablauf des Angebots wird für eine Sensitivität 0,94 €/USD angenommen. Gebühren bleiben gleich. Welcher zusätzliche Euro-Einkaufsaufwand ergibt sich in diesem Szenario? A 28,80 €, weil die Änderung von 4 % auf den bisherigen Eurobetrag von 720 € angewandt wird. B 30,08 €, wenn die Kursdifferenz von 0,04 auf den neuen Eurobetrag angewandt wird. C 0 €, weil eine Wechselkursänderung erst nach Zahlung in einer Kalkulation berücksichtigt werden darf. D 32,00 €, weil der gleiche Mengenbedarf bei 0,04 € Mehrkosten je USD insgesamt 800 USD umfasst. **Lösung D.** Zehn Teile zu 80 USD ergeben 800 USD; 800 × (0,94−0,90) €/USD = 32 €. Das ist eine Sensitivitätsannahme, keine Buchung oder Marktprognose. **Wirkung:** schützt die Einschätzung des Beitrags. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-009",
    "competenceIds": [
      "vw-globalization"
    ],
    "competenceText": "`vw-globalization`",
    "context": "Auslandsnachfrageindikator und Kundensegment",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Ein Branchenbericht meldet steigende Auslandsaufträge. Der Betrieb verkauft nur im Inland, bezieht aber 40 % seines Materials zu einem USD-Preis. Welche erste Übertragung auf die eigene Planung ist sachgerecht?",
    "options": {
      "A": "Den Nachfragebericht nicht als eigenen Absatzanstieg übernehmen; stattdessen die eigene Importkosten- und Wechselkursexposition prüfen.",
      "B": "Den berichteten Nachfrageanstieg proportional auf den eigenen Umsatz übertragen, weil dieselbe Branche betroffen ist.",
      "C": "Keine betriebliche Exposition annehmen, da das Unternehmen selbst keine Auslandsaufträge fakturiert.",
      "D": "Die Veränderung als realisierten Umsatz ansetzen und danach die Materialquote unverändert lassen."
    },
    "correctOption": "A",
    "explanation": "Die fehlenden Auslandsumsätze schließen einen Kostenkanal über importierte Inputs nicht aus. Ein Branchenaggregat ist aber keine firmeneigene Absatzprognose.",
    "companyEffect": "**Wirkung:** vermeidet unbegründete Absatzprognosen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "9. **EVT-009 · `vw-globalization` · Auslandsnachfrageindikator und Kundensegment · T68-S2/T68-S3/T68-S4 · Transferwissen.** Ein Branchenbericht meldet steigende Auslandsaufträge. Der Betrieb verkauft nur im Inland, bezieht aber 40 % seines Materials zu einem USD-Preis. Welche erste Übertragung auf die eigene Planung ist sachgerecht? A Den Nachfragebericht nicht als eigenen Absatzanstieg übernehmen; stattdessen die eigene Importkosten- und Wechselkursexposition prüfen. B Den berichteten Nachfrageanstieg proportional auf den eigenen Umsatz übertragen, weil dieselbe Branche betroffen ist. C Keine betriebliche Exposition annehmen, da das Unternehmen selbst keine Auslandsaufträge fakturiert. D Die Veränderung als realisierten Umsatz ansetzen und danach die Materialquote unverändert lassen. **Lösung A.** Die fehlenden Auslandsumsätze schließen einen Kostenkanal über importierte Inputs nicht aus. Ein Branchenaggregat ist aber keine firmeneigene Absatzprognose. **Wirkung:** vermeidet unbegründete Absatzprognosen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-010",
    "competenceIds": [
      "vw-value-chain"
    ],
    "competenceText": "`vw-value-chain`",
    "context": "Materialvoraussetzung/Arbeitsschritt-Blockgrund",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein importiertes Teil mit 4 Tagen Verspätung blockiert zwei Aufträge. Auftrag 1 benötigt 2 Teile und ist in 3 Tagen fällig; Auftrag 2 benötigt 1 Teil und ist in 7 Tagen fällig. Ein kompatibles Ersatzteil ist verfügbar, aber 15 % teurer. Was sollte zuerst bewertet werden?",
    "options": {
      "A": "Das Ersatzteil für beide Aufträge bestellen, damit keine neue Terminabstimmung nötig wird.",
      "B": "Bestand und kritische Arbeitsschritte erfassen, Terminfolgen je Auftrag sowie Ersatzteilkosten vergleichen und danach Zusagen prüfen.",
      "C": "Beide Aufträge bis zur Lieferantenbestätigung stoppen, weil ein Ersatzteil die ursprüngliche Materialplanung verändert.",
      "D": "Das Ersatzteil sofort für den früheren Auftrag freigeben, ohne zu prüfen, ob die Menge genügt oder der Mehrpreis tragbar ist."
    },
    "correctOption": "B",
    "explanation": "Der erwartete Wareneingang ist noch kein Bestand; erst Eingang, Menge und zeitlicher Bedarf sind für die Auftragsplanung zu prüfen.",
    "companyEffect": "**Wirkung:** verbessert Engpass- und Terminprüfung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "10. **EVT-010 · `vw-value-chain` · Materialvoraussetzung/Arbeitsschritt-Blockgrund · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Ein importiertes Teil mit 4 Tagen Verspätung blockiert zwei Aufträge. Auftrag 1 benötigt 2 Teile und ist in 3 Tagen fällig; Auftrag 2 benötigt 1 Teil und ist in 7 Tagen fällig. Ein kompatibles Ersatzteil ist verfügbar, aber 15 % teurer. Was sollte zuerst bewertet werden? A Das Ersatzteil für beide Aufträge bestellen, damit keine neue Terminabstimmung nötig wird. B Bestand und kritische Arbeitsschritte erfassen, Terminfolgen je Auftrag sowie Ersatzteilkosten vergleichen und danach Zusagen prüfen. C Beide Aufträge bis zur Lieferantenbestätigung stoppen, weil ein Ersatzteil die ursprüngliche Materialplanung verändert. D Das Ersatzteil sofort für den früheren Auftrag freigeben, ohne zu prüfen, ob die Menge genügt oder der Mehrpreis tragbar ist. **Lösung B.** Der erwartete Wareneingang ist noch kein Bestand; erst Eingang, Menge und zeitlicher Bedarf sind für die Auftragsplanung zu prüfen. **Wirkung:** verbessert Engpass- und Terminprüfung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-011",
    "competenceIds": [
      "vw-inflation"
    ],
    "competenceText": "`vw-inflation`",
    "context": "SPI und Inputkostenannahme getrennt",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Der Verbraucherpreisindex steigt im Szenario um 2 %. Das konkrete Stahlangebot bleibt unverändert bei 3 €/kg; der Betrieb benötigt 20 kg für einen Auftrag. Welche Stahlkostenänderung ist aus diesen Angaben abzuleiten?",
    "options": {
      "A": "Die Stahlkosten steigen um 2 %, weil der Verbraucherpreisindex auch betriebliche Inputpreise abbildet.",
      "B": "Keine Änderung des Angebots-Stahlpreises ist belegt; die kalkulierten 60 € bleiben auf Basis des genannten Angebots unverändert.",
      "C": "Die Stahlkosten steigen automatisch auf 61,20 €, weil der Indexanstieg auf den Auftragswert wirkt.",
      "D": "Die Materialposition wird durch den Index ersetzt und muss bis zum nächsten Monatsbericht aus der Kalkulation genommen werden."
    },
    "correctOption": "B",
    "explanation": "Der Verbraucherpreisindex ist kein individueller Stahlpreis. Aus dem unveränderten konkreten Angebot ergeben sich weiter 20 × 3 € = 60 €.",
    "companyEffect": "**Wirkung:** verhindert falsche Materialkostenannahmen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "11. **EVT-011 · `vw-inflation` · SPI und Inputkostenannahme getrennt · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Der Verbraucherpreisindex steigt im Szenario um 2 %. Das konkrete Stahlangebot bleibt unverändert bei 3 €/kg; der Betrieb benötigt 20 kg für einen Auftrag. Welche Stahlkostenänderung ist aus diesen Angaben abzuleiten? A Die Stahlkosten steigen um 2 %, weil der Verbraucherpreisindex auch betriebliche Inputpreise abbildet. B Keine Änderung des Angebots-Stahlpreises ist belegt; die kalkulierten 60 € bleiben auf Basis des genannten Angebots unverändert. C Die Stahlkosten steigen automatisch auf 61,20 €, weil der Indexanstieg auf den Auftragswert wirkt. D Die Materialposition wird durch den Index ersetzt und muss bis zum nächsten Monatsbericht aus der Kalkulation genommen werden. **Lösung B.** Der Verbraucherpreisindex ist kein individueller Stahlpreis. Aus dem unveränderten konkreten Angebot ergeben sich weiter 20 × 3 € = 60 €. **Wirkung:** verhindert falsche Materialkostenannahmen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-012",
    "competenceIds": [
      "vw-scarcity"
    ],
    "competenceText": "`vw-scarcity`",
    "context": "Bestand/Bestellung/Arbeitsschrittstatus",
    "sourceRefs": "T68-S1/T68-S2/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Ein Auftrag mit Termin in 3 Tagen benötigt 8 kg Material; ein zweiter mit Termin in 8 Tagen benötigt 6 kg. Auf Lager sind 9 kg. Nachbestellung: Mindestmenge 10 kg, Lieferzeit 5 Tage, ausreichende Liquidität ist nicht bestätigt. Welche Entscheidungsvorbereitung ist sinnvoll?",
    "options": {
      "A": "Die 9 kg vollständig dem frühesten Auftrag geben, ohne die Folgen für den zweiten Auftrag oder die Lieferoptionen abzuwägen.",
      "B": "Sofort 10 kg bestellen und die Bestellung als für beide Termine verfügbaren Bestand einplanen.",
      "C": "Die 9 kg nach Bedarfsschlüssel aufteilen und beide Liefertermine zunächst als gesichert behandeln.",
      "D": "Fehlmengen und Termine je Auftrag ermitteln, Mindestmenge/Lieferzeit und Liquidität prüfen und anschließend Priorisierung oder Terminoptionen vergleichen."
    },
    "correctOption": "D",
    "explanation": "Die erste Lieferung deckt 8 kg, die zweite hätte zunächst nur 1 kg und 5 kg Fehlmenge. Eine fünf Tage späte Mindestmenge ist für den 3-Tage-Termin zu spät; die Liquiditätsannahme ist offen.",
    "companyEffect": "**Wirkung:** unterstützt begründete Priorisierung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "12. **EVT-012 · `vw-scarcity` · Bestand/Bestellung/Arbeitsschrittstatus · T68-S1/T68-S2/T68-S3/T68-S4 · Transferwissen.** Ein Auftrag mit Termin in 3 Tagen benötigt 8 kg Material; ein zweiter mit Termin in 8 Tagen benötigt 6 kg. Auf Lager sind 9 kg. Nachbestellung: Mindestmenge 10 kg, Lieferzeit 5 Tage, ausreichende Liquidität ist nicht bestätigt. Welche Entscheidungsvorbereitung ist sinnvoll? A Die 9 kg vollständig dem frühesten Auftrag geben, ohne die Folgen für den zweiten Auftrag oder die Lieferoptionen abzuwägen. B Sofort 10 kg bestellen und die Bestellung als für beide Termine verfügbaren Bestand einplanen. C Die 9 kg nach Bedarfsschlüssel aufteilen und beide Liefertermine zunächst als gesichert behandeln. D Fehlmengen und Termine je Auftrag ermitteln, Mindestmenge/Lieferzeit und Liquidität prüfen und anschließend Priorisierung oder Terminoptionen vergleichen. **Lösung D.** Die erste Lieferung deckt 8 kg, die zweite hätte zunächst nur 1 kg und 5 kg Fehlmenge. Eine fünf Tage späte Mindestmenge ist für den 3-Tage-Termin zu spät; die Liquiditätsannahme ist offen. **Wirkung:** unterstützt begründete Priorisierung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-013",
    "competenceIds": [
      "vw-interest-rate"
    ],
    "competenceText": "`vw-interest-rate`",
    "context": "EZB-/MRO-Snapshot und neue Kreditanfrage",
    "sourceRefs": "T68-S2/T68-S3/T68-S4/D-0163",
    "difficulty": "Transferwissen.",
    "question": "Die EZB erhöht einen Leitzins. Ein Betrieb prüft einen neuen variabel verzinsten Kredit; ein bestehender Kreditvertrag hat einen festgeschriebenen Satz bis zum Jahresende. Welche Planung passt zu den Angaben?",
    "options": {
      "A": "Neue Angebote mit Verzögerung und Risikoaufschlag prüfen; den bestehenden Festzins bis zu seinem vertraglichen Anpassungstermin unverändert lassen.",
      "B": "Den neuen Leitzins direkt auf beide Kreditraten übertragen, weil sich beide Finanzierungskosten am Geldmarkt orientieren.",
      "C": "Bei neuen Angeboten ausschließlich den Leitzins verwenden und Bonität sowie Sicherheiten erst nach Vertragsabschluss prüfen.",
      "D": "Jede Finanzierungsentscheidung bis zur vollständigen Marktanpassung aussetzen, auch wenn ein konkretes Angebot vorliegt."
    },
    "correctOption": "A",
    "explanation": "Der neue Kredit hängt von Marktangebot und betrieblichem Risiko ab; der bestehende Festzins folgt hier dem ausdrücklich genannten Vertragstermin.",
    "companyEffect": "**Wirkung:** neue Finanzierungsszenarien berücksichtigen, ohne Altvertrag zu ändern.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0163, D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "13. **EVT-013 · `vw-interest-rate` · EZB-/MRO-Snapshot und neue Kreditanfrage · T68-S2/T68-S3/T68-S4/D-0163 · Transferwissen.** Die EZB erhöht einen Leitzins. Ein Betrieb prüft einen neuen variabel verzinsten Kredit; ein bestehender Kreditvertrag hat einen festgeschriebenen Satz bis zum Jahresende. Welche Planung passt zu den Angaben? A Neue Angebote mit Verzögerung und Risikoaufschlag prüfen; den bestehenden Festzins bis zu seinem vertraglichen Anpassungstermin unverändert lassen. B Den neuen Leitzins direkt auf beide Kreditraten übertragen, weil sich beide Finanzierungskosten am Geldmarkt orientieren. C Bei neuen Angeboten ausschließlich den Leitzins verwenden und Bonität sowie Sicherheiten erst nach Vertragsabschluss prüfen. D Jede Finanzierungsentscheidung bis zur vollständigen Marktanpassung aussetzen, auch wenn ein konkretes Angebot vorliegt. **Lösung A.** Der neue Kredit hängt von Marktangebot und betrieblichem Risiko ab; der bestehende Festzins folgt hier dem ausdrücklich genannten Vertragstermin. **Wirkung:** neue Finanzierungsszenarien berücksichtigen, ohne Altvertrag zu ändern. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0163, D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-014",
    "competenceIds": [
      "vw-interest-rate"
    ],
    "competenceText": "`vw-interest-rate`",
    "context": "EZB-Snapshot/Finanzierungsplan",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Grundwissen.",
    "question": "Ein Leitzins sinkt. Der Betrieb hat einen Festzinskredit ohne Anpassung bis Jahresende und erhält nächste Woche ein Angebot für eine neue Investition. Welche Aussage passt?",
    "options": {
      "A": "Der Festzinskredit sinkt sofort im gleichen Verhältnis wie der Leitzins.",
      "B": "Das neue Angebot wird automatisch zum niedrigeren Leitzins vergeben, ohne individuelle Prüfung.",
      "C": "Die Investition ist allein wegen der Leitzinssenkung wirtschaftlich, auch wenn ihr Ertrag unverändert bleibt.",
      "D": "Neue Konditionen können sich mit Verzögerung ändern; das konkrete Angebot und die Vertragsregeln sind maßgeblich."
    },
    "correctOption": "D",
    "explanation": "Eine Leitzinsänderung verändert nicht automatisch einen Festzinskredit; neue Angebote hängen von Risiko, Vertrag und Marktangebot ab.",
    "companyEffect": "**Unternehmenswirkung:** hält Finanzierungsplanung an konkreten Konditionen und Tragfähigkeit gebunden.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "14. **EVT-014 · `vw-interest-rate` · EZB-Snapshot/Finanzierungsplan · T68-S2/T68-S3/T68-S4 · Grundwissen.** Ein Leitzins sinkt. Der Betrieb hat einen Festzinskredit ohne Anpassung bis Jahresende und erhält nächste Woche ein Angebot für eine neue Investition. Welche Aussage passt? A Der Festzinskredit sinkt sofort im gleichen Verhältnis wie der Leitzins. B Das neue Angebot wird automatisch zum niedrigeren Leitzins vergeben, ohne individuelle Prüfung. C Die Investition ist allein wegen der Leitzinssenkung wirtschaftlich, auch wenn ihr Ertrag unverändert bleibt. D Neue Konditionen können sich mit Verzögerung ändern; das konkrete Angebot und die Vertragsregeln sind maßgeblich. **Lösung D.** Eine Leitzinsänderung verändert nicht automatisch einen Festzinskredit; neue Angebote hängen von Risiko, Vertrag und Marktangebot ab. **Unternehmenswirkung:** hält Finanzierungsplanung an konkreten Konditionen und Tragfähigkeit gebunden. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-015",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "hypothetischer öffentlicher Beschaffungsimpuls → Nachfrageindikator → passende Marktanfrage",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Eine Kommune erhöht in einem synthetischen Szenario die Beschaffung für ein Produktsegment um 8 %. Der Betrieb kann das Produkt liefern, hat aber weder eine Ausschreibung noch einen Zuschlag. Was darf in die firmeneigene Absatzplanung eingehen?",
    "options": {
      "A": "Den bisherigen Umsatz des Betriebs um 8 % erhöhen, da die kommunale Nachfrage im Segment wächst.",
      "B": "Die Maßnahme als Marktimpuls beobachten und passende Ausschreibungen/Anfragen getrennt von eigenen bestätigten Aufträgen planen.",
      "C": "Die kommunale Ausgabenerhöhung als Zahlungseingang an den Betrieb berücksichtigen.",
      "D": "Den Angebotspreis um 8 % erhöhen, weil zusätzliche öffentliche Nachfrage den Marktpreis entsprechend steigert."
    },
    "correctOption": "B",
    "explanation": "Ein Beschaffungsimpuls kann Marktchancen eröffnen, aber daraus folgen weder eine konkrete Anfrage noch ein Zuschlag oder ein festes Preiswachstum.",
    "companyEffect": "**Wirkung:** Marktchance beobachten ohne Umsatz vorwegzunehmen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "15. **EVT-015 · `vw-public-policy` · hypothetischer öffentlicher Beschaffungsimpuls → Nachfrageindikator → passende Marktanfrage · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Eine Kommune erhöht in einem synthetischen Szenario die Beschaffung für ein Produktsegment um 8 %. Der Betrieb kann das Produkt liefern, hat aber weder eine Ausschreibung noch einen Zuschlag. Was darf in die firmeneigene Absatzplanung eingehen? A Den bisherigen Umsatz des Betriebs um 8 % erhöhen, da die kommunale Nachfrage im Segment wächst. B Die Maßnahme als Marktimpuls beobachten und passende Ausschreibungen/Anfragen getrennt von eigenen bestätigten Aufträgen planen. C Die kommunale Ausgabenerhöhung als Zahlungseingang an den Betrieb berücksichtigen. D Den Angebotspreis um 8 % erhöhen, weil zusätzliche öffentliche Nachfrage den Marktpreis entsprechend steigert. **Lösung B.** Ein Beschaffungsimpuls kann Marktchancen eröffnen, aber daraus folgen weder eine konkrete Anfrage noch ein Zuschlag oder ein festes Preiswachstum. **Wirkung:** Marktchance beobachten ohne Umsatz vorwegzunehmen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-016",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "Nachfrage-/Kapazitätsanzeige",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Eine hypothetische Nachfrageförderung bringt eine Anfrage über 12 Maschinenstunden. Bis zum gewünschten Termin sind 8 qualifizierte Stunden frei; andere Aufträge sind zugesagt. Wie groß ist die Kapazitätslücke und was folgt daraus?",
    "options": {
      "A": "Keine Lücke, weil eine Fördermaßnahme zusätzliche Nachfrage und damit automatisch verfügbare Ressourcen schafft.",
      "B": "Es fehlen 4 Stunden; vor Zusage sind Verschiebung, Kapazitätsoption und deren Kosten gegeneinander abzuwägen.",
      "C": "Es fehlen 12 Stunden, denn bereits zugesagte Arbeit kann nicht von der verfügbaren Kapazität abgezogen werden.",
      "D": "Es fehlen 8 Stunden, weil nur der freie Kapazitätswert und nicht der neue Bedarf maßgeblich ist."
    },
    "correctOption": "B",
    "explanation": "12 benötigte minus 8 freie Stunden ergeben eine Lücke von 4 Stunden. Der Nachfrageimpuls hebt die Kapazitätsgrenze nicht auf.",
    "companyEffect": "**Wirkung:** Angebot und Termin mit Ressourcen abgleichen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "16. **EVT-016 · `vw-public-policy` · Nachfrage-/Kapazitätsanzeige · T68-S2/T68-S3/T68-S4 · Transferwissen.** Eine hypothetische Nachfrageförderung bringt eine Anfrage über 12 Maschinenstunden. Bis zum gewünschten Termin sind 8 qualifizierte Stunden frei; andere Aufträge sind zugesagt. Wie groß ist die Kapazitätslücke und was folgt daraus? A Keine Lücke, weil eine Fördermaßnahme zusätzliche Nachfrage und damit automatisch verfügbare Ressourcen schafft. B Es fehlen 4 Stunden; vor Zusage sind Verschiebung, Kapazitätsoption und deren Kosten gegeneinander abzuwägen. C Es fehlen 12 Stunden, denn bereits zugesagte Arbeit kann nicht von der verfügbaren Kapazität abgezogen werden. D Es fehlen 8 Stunden, weil nur der freie Kapazitätswert und nicht der neue Bedarf maßgeblich ist. **Lösung B.** 12 benötigte minus 8 freie Stunden ergeben eine Lücke von 4 Stunden. Der Nachfrageimpuls hebt die Kapazitätsgrenze nicht auf. **Wirkung:** Angebot und Termin mit Ressourcen abgleichen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-017",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "synthetische Arbeitsmarktpolitik und betriebliche Qualifikationswirkung",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein öffentlich angekündigtes Weiterbildungsprogramm könnte einen Zuschuss ermöglichen. Der Betrieb hat drei Beschäftigte; nur eine Person benötigt die geförderte Qualifikation. Welche Wirkung darf vor Teilnahme und Förderentscheidung angesetzt werden?",
    "options": {
      "A": "Die mögliche Wirkung von Voraussetzungen, Teilnahme und passender Qualifikation abhängig machen; Ankündigung und Ressource getrennt führen.",
      "B": "Die erwartete Produktivitätssteigerung für alle drei Beschäftigten in den Basisplan übernehmen.",
      "C": "Den Zuschuss als sichere Lohnkostensenkung ansetzen, sobald der Antrag vorbereitet ist.",
      "D": "Die Zahl der Programmplätze als gleichwertig mit bereits erworbenen Qualifikationen behandeln."
    },
    "correctOption": "A",
    "explanation": "Eine Ankündigung, tatsächliche Teilnahme, Förderentscheidung und mögliche Qualifikationswirkung sind getrennte Schritte.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "17. **EVT-017 · `vw-public-policy` · synthetische Arbeitsmarktpolitik und betriebliche Qualifikationswirkung · T68-S2/T68-S3 · Aufbauwissen.** Ein öffentlich angekündigtes Weiterbildungsprogramm könnte einen Zuschuss ermöglichen. Der Betrieb hat drei Beschäftigte; nur eine Person benötigt die geförderte Qualifikation. Welche Wirkung darf vor Teilnahme und Förderentscheidung angesetzt werden? A Die mögliche Wirkung von Voraussetzungen, Teilnahme und passender Qualifikation abhängig machen; Ankündigung und Ressource getrennt führen. B Die erwartete Produktivitätssteigerung für alle drei Beschäftigten in den Basisplan übernehmen. C Den Zuschuss als sichere Lohnkostensenkung ansetzen, sobald der Antrag vorbereitet ist. D Die Zahl der Programmplätze als gleichwertig mit bereits erworbenen Qualifikationen behandeln. **Lösung A.** Eine Ankündigung, tatsächliche Teilnahme, Förderentscheidung und mögliche Qualifikationswirkung sind getrennte Schritte. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-018",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "Tarifereignis als hypothetische externe Maßnahme; Lohnannahme",
    "sourceRefs": "T68-S2/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein ausdrücklich hypothetisches Tarifereignis sieht für eine bestimmte Beschäftigtengruppe eine Erhöhung von 4 % vor. Drei Beschäftigte sind betroffen, zwei nicht; alle verdienen 20 €/h und leisten im Szenario 160 Stunden pro Monat. Welche monatliche Mehrkostenannahme gilt für die betroffene Gruppe?",
    "options": {
      "A": "640 €, wenn alle fünf Beschäftigten einbezogen werden: 5 × 160 × 20 € × 0,04.",
      "B": "38,40 €, wenn 4 % irrtümlich als 4 ‰ angesetzt werden: 3 × 160 × 20 € × 0,004.",
      "C": "384 €, denn 3 × 160 × 20 € × 0,04.",
      "D": "9.600 €, wenn statt der Erhöhung der vollständige Monatslohn der betroffenen Gruppe angesetzt wird: 3 × 160 × 20 €."
    },
    "correctOption": "C",
    "explanation": "Die betroffene Gruppe umfasst drei Personen; die Erhöhung wird als 4 % des Monatslohns von 9.600 € berechnet, also 384 €. Die falschen Werte zeigen jeweils eine andere Bezugsgröße oder einen Prozent-/Promillefehler.",
    "companyEffect": "**Wirkung:** betroffene Personalkosten für künftige Kalkulationen erkennen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "18. **EVT-018 · `vw-public-policy` · Tarifereignis als hypothetische externe Maßnahme; Lohnannahme · T68-S2/T68-S4 · Aufbauwissen.** Ein ausdrücklich hypothetisches Tarifereignis sieht für eine bestimmte Beschäftigtengruppe eine Erhöhung von 4 % vor. Drei Beschäftigte sind betroffen, zwei nicht; alle verdienen 20 €/h und leisten im Szenario 160 Stunden pro Monat. Welche monatliche Mehrkostenannahme gilt für die betroffene Gruppe? A 640 €, wenn alle fünf Beschäftigten einbezogen werden: 5 × 160 × 20 € × 0,04. B 38,40 €, wenn 4 % irrtümlich als 4 ‰ angesetzt werden: 3 × 160 × 20 € × 0,004. C 384 €, denn 3 × 160 × 20 € × 0,04. D 9.600 €, wenn statt der Erhöhung der vollständige Monatslohn der betroffenen Gruppe angesetzt wird: 3 × 160 × 20 €. **Lösung C.** Die betroffene Gruppe umfasst drei Personen; die Erhöhung wird als 4 % des Monatslohns von 9.600 € berechnet, also 384 €. Die falschen Werte zeigen jeweils eine andere Bezugsgröße oder einen Prozent-/Promillefehler. **Wirkung:** betroffene Personalkosten für künftige Kalkulationen erkennen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-019",
    "competenceIds": [
      "vw-productivity"
    ],
    "competenceText": "`vw-productivity`",
    "context": "Personal-Qualifikationsnachweis und freigegebener Arbeitsschritt",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Eine Beschäftigte schließt eine für den Arbeitsschritt erforderliche Zusatzqualifikation nachweislich ab. Der nächste Auftrag benötigt diese Qualifikation; die Standardzeit wurde bisher nicht neu gemessen. Welche Planung ist korrekt?",
    "options": {
      "A": "Qualifikationsnachweis bei der Person erfassen und sie dem passenden Schritt zuordnen; Zeitersparnis erst nach Beobachtung ansetzen.",
      "B": "Die Qualifikation für alle Beschäftigten freischalten, da der Betrieb nun über das Wissen verfügt.",
      "C": "Die geplante Bearbeitungszeit sofort pauschal kürzen, auch wenn Aufgabe und Ausstattung gleich bleiben.",
      "D": "Die Qualifikation als Ersatz für jede zusätzliche Maschinen- und Sicherheitsvoraussetzung verwenden."
    },
    "correctOption": "A",
    "explanation": "Der Nachweis ermöglicht die Zuordnung der betreffenden Person; eine Zeitwirkung ist davon getrennt zu messen.",
    "companyEffect": "**Wirkung:** macht Qualifikationsstatus planbar, ohne pauschale Leistungssteigerung zu behaupten.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "19. **EVT-019 · `vw-productivity` · Personal-Qualifikationsnachweis und freigegebener Arbeitsschritt · T68-S2/T68-S3 · Aufbauwissen.** Eine Beschäftigte schließt eine für den Arbeitsschritt erforderliche Zusatzqualifikation nachweislich ab. Der nächste Auftrag benötigt diese Qualifikation; die Standardzeit wurde bisher nicht neu gemessen. Welche Planung ist korrekt? A Qualifikationsnachweis bei der Person erfassen und sie dem passenden Schritt zuordnen; Zeitersparnis erst nach Beobachtung ansetzen. B Die Qualifikation für alle Beschäftigten freischalten, da der Betrieb nun über das Wissen verfügt. C Die geplante Bearbeitungszeit sofort pauschal kürzen, auch wenn Aufgabe und Ausstattung gleich bleiben. D Die Qualifikation als Ersatz für jede zusätzliche Maschinen- und Sicherheitsvoraussetzung verwenden. **Lösung A.** Der Nachweis ermöglicht die Zuordnung der betreffenden Person; eine Zeitwirkung ist davon getrennt zu messen. **Wirkung:** macht Qualifikationsstatus planbar, ohne pauschale Leistungssteigerung zu behaupten. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-020",
    "competenceIds": [
      "vw-externality"
    ],
    "competenceText": "`vw-externality`",
    "context": "hypothetische Umweltmaßnahme und Energieannahme",
    "sourceRefs": "T68-S2/T68-S3/D-0161",
    "difficulty": "Transferwissen.",
    "question": "Ein fiktives Szenario bepreist Maschinenemissionen. Maschine A verursacht 10 Einheiten zu 2 € je Einheit und kann für 100 € auf 4 Einheiten je Auftrag reduziert werden; Maschine B ist nicht betroffen. Es gibt keine Angaben zu Absatz oder Preisweitergabe. Welche Schlussfolgerung ist begründet?",
    "options": {
      "A": "Die Umrüstung lohnt sich sicher, weil die laufende Belastung je Auftrag um 12 € sinkt und damit alle Umstellungskosten ausgeglichen sind.",
      "B": "Bei A sinkt die angenommene Belastung um 12 € je Auftrag; für die Amortisation fehlen Auftragszahl und Zeithorizont, B ist nicht betroffen.",
      "C": "Die gesamten Produktionskosten aller Maschinen sinken um 12 € je Auftrag.",
      "D": "Die Maßnahme reduziert den Verkaufspreis automatisch um 12 € je Auftrag."
    },
    "correctOption": "B",
    "explanation": "Bei A sinkt die Belastung je Auftrag von 20 € auf 8 €, also um 12 €. Ohne Auftragszahl und Zeitraum lässt sich die Umrüstung nicht als amortisiert bewerten.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0161; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "20. **EVT-020 · `vw-externality` · hypothetische Umweltmaßnahme und Energieannahme · T68-S2/T68-S3/D-0161 · Transferwissen.** Ein fiktives Szenario bepreist Maschinenemissionen. Maschine A verursacht 10 Einheiten zu 2 € je Einheit und kann für 100 € auf 4 Einheiten je Auftrag reduziert werden; Maschine B ist nicht betroffen. Es gibt keine Angaben zu Absatz oder Preisweitergabe. Welche Schlussfolgerung ist begründet? A Die Umrüstung lohnt sich sicher, weil die laufende Belastung je Auftrag um 12 € sinkt und damit alle Umstellungskosten ausgeglichen sind. B Bei A sinkt die angenommene Belastung um 12 € je Auftrag; für die Amortisation fehlen Auftragszahl und Zeithorizont, B ist nicht betroffen. C Die gesamten Produktionskosten aller Maschinen sinken um 12 € je Auftrag. D Die Maßnahme reduziert den Verkaufspreis automatisch um 12 € je Auftrag. **Lösung B.** Bei A sinkt die Belastung je Auftrag von 20 € auf 8 €, also um 12 €. Ohne Auftragszahl und Zeitraum lässt sich die Umrüstung nicht als amortisiert bewerten. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0161; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-021",
    "competenceIds": [
      "vw-sustainable-business"
    ],
    "competenceText": "`vw-sustainable-business`",
    "context": "hypothetische Förderoption/Investitionsplan",
    "sourceRefs": "T68-S2/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetischer Förderfall sieht nach Bewilligung 1.000 € Zuschuss vor. Der Antrag ist vollständig eingereicht, aber es gibt noch keinen Bescheid; das Projekt kostet 5.000 €. Wie sollte die Basis-Liquiditätsplanung behandelt werden?",
    "options": {
      "A": "Die 1.000 € ab Antragstellung als sicheren Zufluss einsetzen und nur den Rest finanzieren.",
      "B": "Im Basisfall 5.000 € Finanzierungsbedarf zeigen und einen separaten Bewilligungsfall mit möglichem 1.000-€-Zufluss ausweisen.",
      "C": "Den Antrag als Forderung buchen und den Zahlungstermin mit dem Projektbeginn gleichsetzen.",
      "D": "Das Projekt nur beginnen, wenn die Zwischenfinanzierung bereits die spätere Förderung berücksichtigt."
    },
    "correctOption": "B",
    "explanation": "Ohne Bewilligung ist der Zuschuss kein sicherer Zufluss; Basisfall und separates Förderszenario bleiben unterscheidbar.",
    "companyEffect": "**Wirkung:** schützt die Liquiditätsplanung vor einer ungesicherten Finanzierung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "21. **EVT-021 · `vw-sustainable-business` · hypothetische Förderoption/Investitionsplan · T68-S2/T68-S4 · Aufbauwissen.** Ein synthetischer Förderfall sieht nach Bewilligung 1.000 € Zuschuss vor. Der Antrag ist vollständig eingereicht, aber es gibt noch keinen Bescheid; das Projekt kostet 5.000 €. Wie sollte die Basis-Liquiditätsplanung behandelt werden? A Die 1.000 € ab Antragstellung als sicheren Zufluss einsetzen und nur den Rest finanzieren. B Im Basisfall 5.000 € Finanzierungsbedarf zeigen und einen separaten Bewilligungsfall mit möglichem 1.000-€-Zufluss ausweisen. C Den Antrag als Forderung buchen und den Zahlungstermin mit dem Projektbeginn gleichsetzen. D Das Projekt nur beginnen, wenn die Zwischenfinanzierung bereits die spätere Förderung berücksichtigt. **Lösung B.** Ohne Bewilligung ist der Zuschuss kein sicherer Zufluss; Basisfall und separates Förderszenario bleiben unterscheidbar. **Wirkung:** schützt die Liquiditätsplanung vor einer ungesicherten Finanzierung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-022",
    "competenceIds": [
      "vw-market-demand"
    ],
    "competenceText": "`vw-market-demand`",
    "context": "hypothetischer Haushaltstransfer → Nachfrageindikator → Kundenanfrage",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetisches Modell setzt 100 Haushalte mit je 50 € Transfer an; 60 % werden ausgegeben, 20 % davon entfallen auf das relevante Produktsegment, und der Betrieb erzielt modellhaft 10 % Segmentanteil. Welche mögliche Nachfrage ergibt die Modellkette für den Betrieb?",
    "options": {
      "A": "3.000 €, weil alle Ausgaben der Haushalte dem Betrieb zufließen können.",
      "B": "600 €, weil der Segmentanteil der gesamten Ausgaben dem Betrieb zugeordnet wird.",
      "C": "60 € mögliche modellierte Nachfrage; sie ist eine Szenarioannahme und kein realisierter Zahlungseingang.",
      "D": "5.000 €, weil der Transferbetrag selbst die Nachfrage des Betriebs bildet."
    },
    "correctOption": "C",
    "explanation": "100 × 50 € × 60 % × 20 % × 10 % = 60 €. Der Wert ist modellierte mögliche Nachfrage, nicht Umsatz oder sichere Wirkung.",
    "companyEffect": "**Wirkung:** erläutert den Nachfragekanal ohne Umsatz vorwegzunehmen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "22. **EVT-022 · `vw-market-demand` · hypothetischer Haushaltstransfer → Nachfrageindikator → Kundenanfrage · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Ein synthetisches Modell setzt 100 Haushalte mit je 50 € Transfer an; 60 % werden ausgegeben, 20 % davon entfallen auf das relevante Produktsegment, und der Betrieb erzielt modellhaft 10 % Segmentanteil. Welche mögliche Nachfrage ergibt die Modellkette für den Betrieb? A 3.000 €, weil alle Ausgaben der Haushalte dem Betrieb zufließen können. B 600 €, weil der Segmentanteil der gesamten Ausgaben dem Betrieb zugeordnet wird. C 60 € mögliche modellierte Nachfrage; sie ist eine Szenarioannahme und kein realisierter Zahlungseingang. D 5.000 €, weil der Transferbetrag selbst die Nachfrage des Betriebs bildet. **Lösung C.** 100 × 50 € × 60 % × 20 % × 10 % = 60 €. Der Wert ist modellierte mögliche Nachfrage, nicht Umsatz oder sichere Wirkung. **Wirkung:** erläutert den Nachfragekanal ohne Umsatz vorwegzunehmen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-023",
    "competenceIds": [
      "vw-productivity-capital"
    ],
    "competenceText": "`vw-productivity-capital`",
    "context": "Investitionsplan/Kapazität",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Eine Förderannahme verbessert im Modell die mögliche Finanzierung einer Maschine. Lieferung und Installation dauern zusammen zwei Monate; eine Qualifikation fehlt noch. Ein Auftrag wäre in drei Wochen fällig. Was darf die kurzfristige Lieferplanung ansetzen?",
    "options": {
      "A": "Die Maschinenstunden ab Finanzierungszusage einplanen, weil die Finanzierung den Erwerb ermöglicht.",
      "B": "Die neue Kapazität erst nach Beschaffung, Installation und nötiger Qualifikation berücksichtigen; den Auftrag vorher separat prüfen.",
      "C": "Den Auftrag sofort zusagen und die Qualifikation während der bereits begonnenen Produktion ergänzen.",
      "D": "Die erwartete Produktivität der Maschine in den Basisplan aufnehmen, sobald der Lieferant einen Termin nennt."
    },
    "correctOption": "B",
    "explanation": "Vor Lieferung, Installation und benötigter Qualifikation stehen die Maschinenstunden kurzfristig noch nicht zur Verfügung.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "23. **EVT-023 · `vw-productivity-capital` · Investitionsplan/Kapazität · T68-S2/T68-S3 · Transferwissen.** Eine Förderannahme verbessert im Modell die mögliche Finanzierung einer Maschine. Lieferung und Installation dauern zusammen zwei Monate; eine Qualifikation fehlt noch. Ein Auftrag wäre in drei Wochen fällig. Was darf die kurzfristige Lieferplanung ansetzen? A Die Maschinenstunden ab Finanzierungszusage einplanen, weil die Finanzierung den Erwerb ermöglicht. B Die neue Kapazität erst nach Beschaffung, Installation und nötiger Qualifikation berücksichtigen; den Auftrag vorher separat prüfen. C Den Auftrag sofort zusagen und die Qualifikation während der bereits begonnenen Produktion ergänzen. D Die erwartete Produktivität der Maschine in den Basisplan aufnehmen, sobald der Lieferant einen Termin nennt. **Lösung B.** Vor Lieferung, Installation und benötigter Qualifikation stehen die Maschinenstunden kurzfristig noch nicht zur Verfügung. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-024",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "Politikmaßnahme, Ziel und Wirkungsrichtung",
    "sourceRefs": "T68-S2",
    "difficulty": "Aufbauwissen.",
    "question": "Ein hypothetisches Maßnahmenpaket enthält einen befristeten Haushaltstransfer und eine Weiterbildungsförderung; es soll Nachfrage kurzfristig stützen und Qualifikationen mittelfristig verbessern. Welche Auswertung überträgt die beiden Wirkungskanäle korrekt?",
    "options": {
      "A": "Kundenanfragen/Absatzsignale und Teilnahme/Qualifikationsfortschritt getrennt beobachten; ein einzelner kurzfristiger Umsatzwert belegt nicht beide Wirkungen.",
      "B": "Nur den Absatz im ersten Monat prüfen, da eine Veränderung alle späteren Qualifikationseffekte mit abbildet.",
      "C": "Nur die Teilnahme messen und daraus ableiten, dass die Endnachfrage kurzfristig ebenfalls steigt.",
      "D": "Die Maßnahmen als Geldpolitik einordnen, weil sie öffentliche Mittel enthalten."
    },
    "correctOption": "A",
    "explanation": "Der Fall gibt zwei unterschiedliche Wirkungshorizonte vor; Nachfrageindikatoren und Qualifikationsfortschritt sind getrennt zu beobachten.",
    "companyEffect": "**Wirkung:** verhindert doppelte oder falsche Zuschreibung wirtschaftspolitischer Wirkungen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "24. **EVT-024 · `vw-public-policy` · Politikmaßnahme, Ziel und Wirkungsrichtung · T68-S2 · Aufbauwissen.** Ein hypothetisches Maßnahmenpaket enthält einen befristeten Haushaltstransfer und eine Weiterbildungsförderung; es soll Nachfrage kurzfristig stützen und Qualifikationen mittelfristig verbessern. Welche Auswertung überträgt die beiden Wirkungskanäle korrekt? A Kundenanfragen/Absatzsignale und Teilnahme/Qualifikationsfortschritt getrennt beobachten; ein einzelner kurzfristiger Umsatzwert belegt nicht beide Wirkungen. B Nur den Absatz im ersten Monat prüfen, da eine Veränderung alle späteren Qualifikationseffekte mit abbildet. C Nur die Teilnahme messen und daraus ableiten, dass die Endnachfrage kurzfristig ebenfalls steigt. D Die Maßnahmen als Geldpolitik einordnen, weil sie öffentliche Mittel enthalten. **Lösung A.** Der Fall gibt zwei unterschiedliche Wirkungshorizonte vor; Nachfrageindikatoren und Qualifikationsfortschritt sind getrennt zu beobachten. **Wirkung:** verhindert doppelte oder falsche Zuschreibung wirtschaftspolitischer Wirkungen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-025",
    "competenceIds": [
      "vw-economic-indicators"
    ],
    "competenceText": "`vw-economic-indicators`",
    "context": "Produktivitätstrend und konjunkturelle Nachfrage",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Arbeitsproduktivität steigt über mehrere Jahre von 3 auf 4 Stück je Arbeitsstunde; die Nachfrage sinkt in den letzten zwei Monaten. Welche Kennzahlenauswertung hilft, ob Wachstum die Nachfragebewegung kompensiert hat?",
    "options": {
      "A": "Die beiden Raten addieren und das Ergebnis als Netto-Unternehmenswachstum interpretieren.",
      "B": "Die Nachfrage um 1 Stück je Stunde korrigieren, damit beide Größen dieselbe Einheit haben.",
      "C": "Produktivität und Nachfrage getrennt nach Bezugsgröße und Zeitraum betrachten; aus 4 Stück je Stunde folgt noch keine zusätzliche Absatzmenge.",
      "D": "Den zweimonatigen Nachfragerückgang auf mehrere Jahre übertragen und mit der Produktivitätsänderung verrechnen."
    },
    "correctOption": "C",
    "explanation": "Produktivität beschreibt Output je Input; Nachfrage beschreibt Absatz-/Marktbedarf. Der eine Wert kann den anderen nicht direkt kompensieren.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "25. **EVT-025 · `vw-economic-indicators` · Produktivitätstrend und konjunkturelle Nachfrage · T68-S2/T68-S3 · Aufbauwissen.** Arbeitsproduktivität steigt über mehrere Jahre von 3 auf 4 Stück je Arbeitsstunde; die Nachfrage sinkt in den letzten zwei Monaten. Welche Kennzahlenauswertung hilft, ob Wachstum die Nachfragebewegung kompensiert hat? A Die beiden Raten addieren und das Ergebnis als Netto-Unternehmenswachstum interpretieren. B Die Nachfrage um 1 Stück je Stunde korrigieren, damit beide Größen dieselbe Einheit haben. C Produktivität und Nachfrage getrennt nach Bezugsgröße und Zeitraum betrachten; aus 4 Stück je Stunde folgt noch keine zusätzliche Absatzmenge. D Den zweimonatigen Nachfragerückgang auf mehrere Jahre übertragen und mit der Produktivitätsänderung verrechnen. **Lösung C.** Produktivität beschreibt Output je Input; Nachfrage beschreibt Absatz-/Marktbedarf. Der eine Wert kann den anderen nicht direkt kompensieren. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-026",
    "competenceIds": [
      "vw-value-chain"
    ],
    "competenceText": "`vw-value-chain`",
    "context": "hypothetischer Arbeitskonflikt und Arbeitsschritt-Verfügbarkeit",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "In einem hypothetischen Tarifkonflikt fallen 2 von 10 qualifizierten Wochenstunden für einen Engpassschritt aus. Ein Auftrag benötigt 6 Stunden bis Freitag; nach dem Ausfall sind bis Freitag 5 Stunden frei. Welche Aussage ist richtig?",
    "options": {
      "A": "Der Auftrag ist termingerecht, weil die Gesamtkapazität des Betriebs zehn Stunden beträgt.",
      "B": "Eine ungelernt verfügbare Ersatzkraft kann die fehlende Stunde ohne weitere Prüfung ersetzen.",
      "C": "Der Auftrag muss automatisch abgesagt werden, weil ein Tarifkonflikt keine Umplanung zulässt.",
      "D": "Es fehlt eine qualifizierte Stunde; vor einer Zusage sind geeignete Ersatzkapazität oder eine Terminoption zu prüfen."
    },
    "correctOption": "D",
    "explanation": "6 benötigte minus 5 verfügbare qualifizierte Stunden ergeben eine Lücke von 1 Stunde; daraus folgt zunächst ein Prüf- oder Verhandlungsbedarf.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "26. **EVT-026 · `vw-value-chain` · hypothetischer Arbeitskonflikt und Arbeitsschritt-Verfügbarkeit · T68-S2/T68-S3 · Transferwissen.** In einem hypothetischen Tarifkonflikt fallen 2 von 10 qualifizierten Wochenstunden für einen Engpassschritt aus. Ein Auftrag benötigt 6 Stunden bis Freitag; nach dem Ausfall sind bis Freitag 5 Stunden frei. Welche Aussage ist richtig? A Der Auftrag ist termingerecht, weil die Gesamtkapazität des Betriebs zehn Stunden beträgt. B Eine ungelernt verfügbare Ersatzkraft kann die fehlende Stunde ohne weitere Prüfung ersetzen. C Der Auftrag muss automatisch abgesagt werden, weil ein Tarifkonflikt keine Umplanung zulässt. D Es fehlt eine qualifizierte Stunde; vor einer Zusage sind geeignete Ersatzkapazität oder eine Terminoption zu prüfen. **Lösung D.** 6 benötigte minus 5 verfügbare qualifizierte Stunden ergeben eine Lücke von 1 Stunde; daraus folgt zunächst ein Prüf- oder Verhandlungsbedarf. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-027",
    "competenceIds": [
      "vw-sustainable-business"
    ],
    "competenceText": "`vw-sustainable-business`",
    "context": "Produktkalkulation/Ressourcenannahme",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Für 100 Stück kostet Variante X je Stück 2 € mehr, spart aber 0,4 kg Material; Material kostet 3 €/kg. Kundennachfrage und weitere Kosten sind noch unbekannt. Welche Aussage ist korrekt?",
    "options": {
      "A": "Die Materialersparnis beträgt 120 € und übersteigt damit die 200 € Mehrkosten.",
      "B": "Die Materialersparnis beträgt 120 €; die direkten Mehrkosten bleiben vor weiteren Effekten 80 €.",
      "C": "Die Variante senkt die direkten Gesamtkosten um 80 €, weil 0,4 kg je Stück eingespart werden.",
      "D": "Die 80 € Mehrkosten beweisen, dass die Variante unwirtschaftlich ist, unabhängig von Kundenanforderungen und Zeitraum."
    },
    "correctOption": "B",
    "explanation": "Die Materialersparnis beträgt 100 × 0,4 kg × 3 € = 120 €; die Mehrkosten 100 × 2 € = 200 €. Direkt ergibt sich ein Mehrbetrag von 80 €, bevor weitere Effekte berücksichtigt werden.",
    "companyEffect": "**Wirkung:** macht Kosten-/Ressourcenzielkonflikt sichtbar.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "27. **EVT-027 · `vw-sustainable-business` · Produktkalkulation/Ressourcenannahme · T68-S2/T68-S3/T68-S4 · Transferwissen.** Für 100 Stück kostet Variante X je Stück 2 € mehr, spart aber 0,4 kg Material; Material kostet 3 €/kg. Kundennachfrage und weitere Kosten sind noch unbekannt. Welche Aussage ist korrekt? A Die Materialersparnis beträgt 120 € und übersteigt damit die 200 € Mehrkosten. B Die Materialersparnis beträgt 120 €; die direkten Mehrkosten bleiben vor weiteren Effekten 80 €. C Die Variante senkt die direkten Gesamtkosten um 80 €, weil 0,4 kg je Stück eingespart werden. D Die 80 € Mehrkosten beweisen, dass die Variante unwirtschaftlich ist, unabhängig von Kundenanforderungen und Zeitraum. **Lösung B.** Die Materialersparnis beträgt 100 × 0,4 kg × 3 € = 120 €; die Mehrkosten 100 × 2 € = 200 €. Direkt ergibt sich ein Mehrbetrag von 80 €, bevor weitere Effekte berücksichtigt werden. **Wirkung:** macht Kosten-/Ressourcenzielkonflikt sichtbar. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-028",
    "competenceIds": [
      "vw-public-policy"
    ],
    "competenceText": "`vw-public-policy`",
    "context": "Makroereignis mit Beschluss-, Wirkungsdatum und Finanzmonat",
    "sourceRefs": "T68-S2/T68-S3/T68-S4",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetisches Politikereignis wird am 15. Januar angekündigt, gilt ab 1. April und verändert laut Szenario einen Indikator ab dem zweiten Quartal. Welcher Periodenbezug ist für die Auswertung passend?",
    "options": {
      "A": "Ankündigung im Januar, Wirksamkeit ab April und Indikatorwirkung ab dem zweiten Quartal getrennt dokumentieren.",
      "B": "Den gesamten Effekt dem Januar zuordnen, weil die Ankündigung zuerst erfolgt.",
      "C": "Die Wirkung im April als Finanzbuchung erfassen, obwohl kein Geschäftsvorfall des Betriebs vorliegt.",
      "D": "Die Makroperiode immer dem Buchungsmonat des Unternehmensabschlusses gleichsetzen."
    },
    "correctOption": "A",
    "explanation": "Ankündigung, im Szenario benanntes Wirksamkeitsdatum und Indikatorwirkung liegen in unterschiedlichen Zeitpunkten und sind getrennt zu führen.",
    "companyEffect": "**Wirkung:** schützt Perioden- und Buchungsabgrenzung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "28. **EVT-028 · `vw-public-policy` · Makroereignis mit Beschluss-, Wirkungsdatum und Finanzmonat · T68-S2/T68-S3/T68-S4 · Aufbauwissen.** Ein synthetisches Politikereignis wird am 15. Januar angekündigt, gilt ab 1. April und verändert laut Szenario einen Indikator ab dem zweiten Quartal. Welcher Periodenbezug ist für die Auswertung passend? A Ankündigung im Januar, Wirksamkeit ab April und Indikatorwirkung ab dem zweiten Quartal getrennt dokumentieren. B Den gesamten Effekt dem Januar zuordnen, weil die Ankündigung zuerst erfolgt. C Die Wirkung im April als Finanzbuchung erfassen, obwohl kein Geschäftsvorfall des Betriebs vorliegt. D Die Makroperiode immer dem Buchungsmonat des Unternehmensabschlusses gleichsetzen. **Lösung A.** Ankündigung, im Szenario benanntes Wirksamkeitsdatum und Indikatorwirkung liegen in unterschiedlichen Zeitpunkten und sind getrennt zu führen. **Wirkung:** schützt Perioden- und Buchungsabgrenzung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-029",
    "competenceIds": [
      "vw-inflation"
    ],
    "competenceText": "`vw-inflation`",
    "context": "SPI-Version/Wägung",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Grundwissen.",
    "question": "Ein synthetischer Preisindex nutzt Gewichte von 30 % für Gut A und 70 % für Gut B. Beide Preise steigen um 5 %. Welcher gewichtete Beitrag stammt von Gut B?",
    "options": {
      "A": "1,5 Prozentpunkte, weil der gemeinsame Anstieg durch zwei Güter geteilt wird.",
      "B": "3,5 Prozentpunkte, weil 70 % × 5 % = 3,5 Prozentpunkte.",
      "C": "5 Prozentpunkte, weil jeder gleich hohe Preiszuwachs vollständig zählt.",
      "D": "70 Prozentpunkte, weil das Gewicht direkt den Indexbeitrag darstellt."
    },
    "correctOption": "B",
    "explanation": "Der gewichtete Beitrag von Gut B ist 0,70 × 5 % = 3,5 Prozentpunkte. Bei derselben Preisänderung ist sein Beitrag wegen des höheren Gewichts größer.",
    "companyEffect": "**Wirkung:** erklärt Indexkomponenten.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "29. **EVT-029 · `vw-inflation` · SPI-Version/Wägung · T68-S2/T68-S3 · Grundwissen.** Ein synthetischer Preisindex nutzt Gewichte von 30 % für Gut A und 70 % für Gut B. Beide Preise steigen um 5 %. Welcher gewichtete Beitrag stammt von Gut B? A 1,5 Prozentpunkte, weil der gemeinsame Anstieg durch zwei Güter geteilt wird. B 3,5 Prozentpunkte, weil 70 % × 5 % = 3,5 Prozentpunkte. C 5 Prozentpunkte, weil jeder gleich hohe Preiszuwachs vollständig zählt. D 70 Prozentpunkte, weil das Gewicht direkt den Indexbeitrag darstellt. **Lösung B.** Der gewichtete Beitrag von Gut B ist 0,70 × 5 % = 3,5 Prozentpunkte. Bei derselben Preisänderung ist sein Beitrag wegen des höheren Gewichts größer. **Wirkung:** erklärt Indexkomponenten. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-030",
    "competenceIds": [
      "vw-inflation"
    ],
    "competenceText": "`vw-inflation`",
    "context": "SPI-Monatsstände",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetischer Spielpreisindex steigt von 102,0 auf 103,0. Welche Monatsrate ergibt sich näherungsweise?",
    "options": {
      "A": "Rund 0,98 %, berechnet als (103/102−1)×100.",
      "B": "1,00 %, weil ein Indexpunkt stets genau einem Prozent entspricht.",
      "C": "Rund 0,97 %, wenn die Differenz durch den neuen Indexstand 103 geteilt wird.",
      "D": "2,00 %, weil der vorherige Indexstand 102 als Prozentbasis entfällt."
    },
    "correctOption": "A",
    "explanation": "Die Rate lautet (103/102−1)×100 ≈ 0,98 %. 1,00 ist die Punktdifferenz; 103 als Nenner ist nicht der Vorperiodenbezug.",
    "companyEffect": "**Wirkung:** verhindert falsche Preisannahmen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "30. **EVT-030 · `vw-inflation` · SPI-Monatsstände · T68-S2/T68-S3 · Aufbauwissen.** Ein synthetischer Spielpreisindex steigt von 102,0 auf 103,0. Welche Monatsrate ergibt sich näherungsweise? A Rund 0,98 %, berechnet als (103/102−1)×100. B 1,00 %, weil ein Indexpunkt stets genau einem Prozent entspricht. C Rund 0,97 %, wenn die Differenz durch den neuen Indexstand 103 geteilt wird. D 2,00 %, weil der vorherige Indexstand 102 als Prozentbasis entfällt. **Lösung A.** Die Rate lautet (103/102−1)×100 ≈ 0,98 %. 1,00 ist die Punktdifferenz; 103 als Nenner ist nicht der Vorperiodenbezug. **Wirkung:** verhindert falsche Preisannahmen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-031",
    "competenceIds": [
      "vw-inflation"
    ],
    "competenceText": "`vw-inflation`",
    "context": "SPI und angenommener Angebots-Snapshot",
    "sourceRefs": "T68-S2/T68-S3/T68-S4/D-0162",
    "difficulty": "Transferwissen.",
    "question": "Ein Kunde hat ein Angebot über 2.000 € angenommen; der Kalkulationssnapshot wurde dabei gespeichert. Danach steigt ein betrieblicher Inputpreisindex im Szenario um 5 %. Eine Indexklausel gibt es nicht. Welche Folge ergibt sich für den angenommenen Preis?",
    "options": {
      "A": "Den vereinbarten Preis um 100 € erhöhen, weil der Kostenindex gestiegen ist.",
      "B": "Den Auftrag rückwirkend aufheben, da der ursprüngliche Kalkulationssnapshot nicht mehr aktuell ist.",
      "C": "Der angenommene Vertragspreis bleibt 2.000 €; tatsächliche Kostenabweichungen sind separat zu analysieren.",
      "D": "Den Indexanstieg als zusätzlichen Umsatz von 100 € erfassen."
    },
    "correctOption": "C",
    "explanation": "Ohne vereinbarte Anpassungsgrundlage verändert ein späterer Kostenindex nicht rückwirkend den angenommenen Preis; die Kostenwirkung ist eine getrennte Analyse.",
    "companyEffect": "**Wirkung:** hält Preisindex und Vertrag auseinander.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0162, D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "31. **EVT-031 · `vw-inflation` · SPI und angenommener Angebots-Snapshot · T68-S2/T68-S3/T68-S4/D-0162 · Transferwissen.** Ein Kunde hat ein Angebot über 2.000 € angenommen; der Kalkulationssnapshot wurde dabei gespeichert. Danach steigt ein betrieblicher Inputpreisindex im Szenario um 5 %. Eine Indexklausel gibt es nicht. Welche Folge ergibt sich für den angenommenen Preis? A Den vereinbarten Preis um 100 € erhöhen, weil der Kostenindex gestiegen ist. B Den Auftrag rückwirkend aufheben, da der ursprüngliche Kalkulationssnapshot nicht mehr aktuell ist. C Der angenommene Vertragspreis bleibt 2.000 €; tatsächliche Kostenabweichungen sind separat zu analysieren. D Den Indexanstieg als zusätzlichen Umsatz von 100 € erfassen. **Lösung C.** Ohne vereinbarte Anpassungsgrundlage verändert ein späterer Kostenindex nicht rückwirkend den angenommenen Preis; die Kostenwirkung ist eine getrennte Analyse. **Wirkung:** hält Preisindex und Vertrag auseinander. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0162, D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-032",
    "competenceIds": [
      "vw-inflation"
    ],
    "competenceText": "`vw-inflation`",
    "context": "SPI-Zeitreihe",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein synthetischer Preisindex steht bei 110,0; die Vorperiodenrate war 2 %, die neue Rate ist positiv 1 %. Welcher neue Indexstand passt näherungsweise?",
    "options": {
      "A": "109,0, weil eine sinkende Inflationsrate das Preisniveau senkt.",
      "B": "110,0, weil eine niedrigere Rate keine Preisänderung bedeutet.",
      "C": "111,1, weil das Preisniveau bei positiver 1-%-Rate weiter steigt, aber langsamer.",
      "D": "112,2, weil die alte Rate zur neuen Rate addiert wird."
    },
    "correctOption": "C",
    "explanation": "110,0 × 1,01 = 111,1. Eine sinkende positive Inflationsrate bedeutet langsamer steigende Preise, nicht automatisch ein sinkendes Preisniveau.",
    "companyEffect": "**Wirkung:** bessere Kostenplanung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "32. **EVT-032 · `vw-inflation` · SPI-Zeitreihe · T68-S2/T68-S3 · Aufbauwissen.** Ein synthetischer Preisindex steht bei 110,0; die Vorperiodenrate war 2 %, die neue Rate ist positiv 1 %. Welcher neue Indexstand passt näherungsweise? A 109,0, weil eine sinkende Inflationsrate das Preisniveau senkt. B 110,0, weil eine niedrigere Rate keine Preisänderung bedeutet. C 111,1, weil das Preisniveau bei positiver 1-%-Rate weiter steigt, aber langsamer. D 112,2, weil die alte Rate zur neuen Rate addiert wird. **Lösung C.** 110,0 × 1,01 = 111,1. Eine sinkende positive Inflationsrate bedeutet langsamer steigende Preise, nicht automatisch ein sinkendes Preisniveau. **Wirkung:** bessere Kostenplanung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-033",
    "competenceIds": [
      "vw-price-elasticity"
    ],
    "competenceText": "`vw-price-elasticity`",
    "context": "Segmentannahme und Angebotskalkulation",
    "sourceRefs": "T68-S1/T68-S3/T68-S4",
    "difficulty": "Transferwissen.",
    "question": "Für ein synthetisches Segment gilt: Bei 100 € Verkaufspreis, 60 € variablen Stückkosten und 10 Stück beträgt die angenommene Menge; eine Preissenkung auf 90 € erhöht die Menge modellhaft um 20 %. Welcher Deckungsbeitrag ergibt sich danach?",
    "options": {
      "A": "480 €, weil 12 Stück weiterhin den alten Stückbeitrag von 40 € liefern.",
      "B": "360 €, weil 12 Stück × (90−60 €) je Stück gerechnet werden.",
      "C": "240 €, weil eine Preissenkung von 10 % die Menge um 20 % senkt.",
      "D": "1.080 €, weil Umsatz nach der Preissenkung der relevante Deckungsbeitrag ist."
    },
    "correctOption": "B",
    "explanation": "Nach der Preisänderung beträgt der Stückbeitrag 30 € und die Menge 12; 12 × 30 € = 360 €. Die angenommene Preisreaktion ist eine Modellheuristik, keine empirisch allgemeine Elastizität.",
    "companyEffect": "**Wirkung:** begrenzt unprofitable Rabattentscheidungen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "33. **EVT-033 · `vw-price-elasticity` · Segmentannahme und Angebotskalkulation · T68-S1/T68-S3/T68-S4 · Transferwissen.** Für ein synthetisches Segment gilt: Bei 100 € Verkaufspreis, 60 € variablen Stückkosten und 10 Stück beträgt die angenommene Menge; eine Preissenkung auf 90 € erhöht die Menge modellhaft um 20 %. Welcher Deckungsbeitrag ergibt sich danach? A 480 €, weil 12 Stück weiterhin den alten Stückbeitrag von 40 € liefern. B 360 €, weil 12 Stück × (90−60 €) je Stück gerechnet werden. C 240 €, weil eine Preissenkung von 10 % die Menge um 20 % senkt. D 1.080 €, weil Umsatz nach der Preissenkung der relevante Deckungsbeitrag ist. **Lösung B.** Nach der Preisänderung beträgt der Stückbeitrag 30 € und die Menge 12; 12 × 30 € = 360 €. Die angenommene Preisreaktion ist eine Modellheuristik, keine empirisch allgemeine Elastizität. **Wirkung:** begrenzt unprofitable Rabattentscheidungen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md) · [T68-S4: A03 V3-Finanzvertrag und D-0162](../accounting/a03-v3-finanzschnittstellenpaket-t0063-t0065-t0066-t0067.md). **Nutzerentscheidung:** D-0147, D-0162. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-034",
    "competenceIds": [
      "vw-market-segmentation"
    ],
    "competenceText": "`vw-market-segmentation`",
    "context": "Anfrage-Segment/Anforderungen und Kapazität",
    "sourceRefs": "T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein Kunde fragt 12 qualifizierte Maschinenstunden bis Freitag an. Bis dahin sind 8 Stunden frei; ein späterer Termin ab Dienstag wäre möglich. Welche Angebotsoption behandelt den Engpass am saubersten?",
    "options": {
      "A": "Die 12 Stunden zum Wunschtermin bestätigen, weil der Kunde Lieferzeit stärker gewichtet als den Preis.",
      "B": "Den Engpass von 4 Stunden offenlegen und entweder den späteren Termin anbieten oder eine geprüfte Kapazitätsoption kalkulieren.",
      "C": "Die fehlenden 4 Stunden automatisch durch eine Preiserhöhung ausgleichen, ohne die Kapazität zu verändern.",
      "D": "Die Anfrage als Auftrag einplanen und die freien 8 Stunden dem Auftrag vollständig zuordnen."
    },
    "correctOption": "B",
    "explanation": "12 benötigte minus 8 freie Stunden ergeben eine Lücke von 4 Stunden. Preis und Termin lassen sich verhandeln, aber ein höherer Preis schafft nicht selbst Kapazität.",
    "companyEffect": "**Wirkung:** verhindert ungeeignete Zusagen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "34. **EVT-034 · `vw-market-segmentation` · Anfrage-Segment/Anforderungen und Kapazität · T68-S3 · Aufbauwissen.** Ein Kunde fragt 12 qualifizierte Maschinenstunden bis Freitag an. Bis dahin sind 8 Stunden frei; ein späterer Termin ab Dienstag wäre möglich. Welche Angebotsoption behandelt den Engpass am saubersten? A Die 12 Stunden zum Wunschtermin bestätigen, weil der Kunde Lieferzeit stärker gewichtet als den Preis. B Den Engpass von 4 Stunden offenlegen und entweder den späteren Termin anbieten oder eine geprüfte Kapazitätsoption kalkulieren. C Die fehlenden 4 Stunden automatisch durch eine Preiserhöhung ausgleichen, ohne die Kapazität zu verändern. D Die Anfrage als Auftrag einplanen und die freien 8 Stunden dem Auftrag vollständig zuordnen. **Lösung B.** 12 benötigte minus 8 freie Stunden ergeben eine Lücke von 4 Stunden. Preis und Termin lassen sich verhandeln, aber ein höherer Preis schafft nicht selbst Kapazität. **Wirkung:** verhindert ungeeignete Zusagen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-035",
    "competenceIds": [
      "vw-market-structure"
    ],
    "competenceText": "`vw-market-structure`",
    "context": "synthetischer Marktbericht nach Größenklasse und Fallzahl",
    "sourceRefs": "T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein Bericht enthält drei modellierte Angebote für dieselbe Auftragsgröße: 900 €, 1.000 € und 1.600 €. Welche Auswertung und Schlussfolgerung ist rechnerisch korrekt?",
    "options": {
      "A": "Mittelwert 1.166,67 €; der hohe Wert ist ohne Zusatzbeleg als ungültig zu streichen und der Mittelwert neu mit 950 € anzusetzen.",
      "B": "Median 1.000 €; dies ist der Mittelwert der drei Angebote und zugleich der beobachtete typische Wert.",
      "C": "Mittelwert 1.166,67 €; bei drei Fällen ist er repräsentativ für alle Wettbewerber und daher als Marktpreis zu verwenden.",
      "D": "Mittelwert 1.166,67 € und Median 1.000 €; beides beschreibt nur diese drei synthetischen Fälle, nicht automatisch den Gesamtmarkt."
    },
    "correctOption": "D",
    "explanation": "Der Mittelwert ist (900 + 1.000 + 1.600)/3 = 1.166,67 €, der Median 1.000 €. Der höhere Einzelwert beeinflusst den Mittelwert; die kleine synthetische Fallzahl begründet keine Repräsentativität.",
    "companyEffect": "**Wirkung:** fördert vorsichtige Interpretation statt Scheingenauigkeit.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "35. **EVT-035 · `vw-market-structure` · synthetischer Marktbericht nach Größenklasse und Fallzahl · T68-S3 · Aufbauwissen.** Ein Bericht enthält drei modellierte Angebote für dieselbe Auftragsgröße: 900 €, 1.000 € und 1.600 €. Welche Auswertung und Schlussfolgerung ist rechnerisch korrekt? A Mittelwert 1.166,67 €; der hohe Wert ist ohne Zusatzbeleg als ungültig zu streichen und der Mittelwert neu mit 950 € anzusetzen. B Median 1.000 €; dies ist der Mittelwert der drei Angebote und zugleich der beobachtete typische Wert. C Mittelwert 1.166,67 €; bei drei Fällen ist er repräsentativ für alle Wettbewerber und daher als Marktpreis zu verwenden. D Mittelwert 1.166,67 € und Median 1.000 €; beides beschreibt nur diese drei synthetischen Fälle, nicht automatisch den Gesamtmarkt. **Lösung D.** Der Mittelwert ist (900 + 1.000 + 1.600)/3 = 1.166,67 €, der Median 1.000 €. Der höhere Einzelwert beeinflusst den Mittelwert; die kleine synthetische Fallzahl begründet keine Repräsentativität. **Wirkung:** fördert vorsichtige Interpretation statt Scheingenauigkeit. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-036",
    "competenceIds": [
      "vw-market-demand"
    ],
    "competenceText": "`vw-market-demand`",
    "context": "Reputation/Anfrage/Seed",
    "sourceRefs": "T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Ein kontrollierter Vergleich nutzt dieselben Marktbedingungen und Seedwerte. Nach einer Rufsteigerung steigt die Zahl passender Einladungen, die Zuschlagsquote bleibt gleich. Welche Modellwirkung passt zu diesem Ergebnis?",
    "options": {
      "A": "Die höhere Einladungszahl als Beleg für eine höhere Zuschlagsquote werten, obwohl diese im Vergleich gleich blieb.",
      "B": "Den Einladungsanstieg einem allgemeinen Nachfrageimpuls zuschreiben, obwohl die Marktbedingungen im Vergleich konstant gehalten wurden.",
      "C": "Der Ruf kann die Chance auf passende Anfragen/Einladungen beeinflussen; er garantiert keinen Zuschlag oder Preis.",
      "D": "Aus der unveränderten Zuschlagsquote schließen, dass der Ruf keinerlei Marktmatching beeinflusst."
    },
    "correctOption": "C",
    "explanation": "Der beobachtete Unterschied betrifft Einladungen; aus unveränderter Zuschlagsquote folgt keine automatische Umsatz- oder Preiswirkung.",
    "companyEffect": "**Wirkung:** potentielle Marktchance, kein Umsatzversprechen.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße.",
    "sourceText": "36. **EVT-036 · `vw-market-demand` · Reputation/Anfrage/Seed · T68-S3 · Aufbauwissen.** Ein kontrollierter Vergleich nutzt dieselben Marktbedingungen und Seedwerte. Nach einer Rufsteigerung steigt die Zahl passender Einladungen, die Zuschlagsquote bleibt gleich. Welche Modellwirkung passt zu diesem Ergebnis? A Die höhere Einladungszahl als Beleg für eine höhere Zuschlagsquote werten, obwohl diese im Vergleich gleich blieb. B Den Einladungsanstieg einem allgemeinen Nachfrageimpuls zuschreiben, obwohl die Marktbedingungen im Vergleich konstant gehalten wurden. C Der Ruf kann die Chance auf passende Anfragen/Einladungen beeinflussen; er garantiert keinen Zuschlag oder Preis. D Aus der unveränderten Zuschlagsquote schließen, dass der Ruf keinerlei Marktmatching beeinflusst. **Lösung C.** Der beobachtete Unterschied betrifft Einladungen; aus unveränderter Zuschlagsquote folgt keine automatische Umsatz- oder Preiswirkung. **Wirkung:** potentielle Marktchance, kein Umsatzversprechen. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147. **Szenario:** synthetischer Lernfall; keine empirische Effektgröße."
  },
  {
    "id": "EVT-037",
    "competenceIds": [
      "vw-scarcity"
    ],
    "competenceText": "`vw-scarcity`",
    "context": "verfügbare Kapazität/Anforderungsprofil",
    "sourceRefs": "T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Eine Anfrage braucht 6 qualifizierte Stunden bis Freitag. Für die Woche sind 8 qualifizierte Stunden disponibel; 3 davon liegen nach dem Kundentermin. Frühere Zusagen belegen 2 der verbleibenden 5 Stunden. Wie viele qualifizierte Stunden bleiben für die Anfrage?",
    "options": {
      "A": "6 Stunden, weil 8 disponierte Stunden größer als der Bedarf sind.",
      "B": "3 Stunden, weil 5 Stunden vor dem Termin liegen und 2 davon bereits zugesagt sind.",
      "C": "5 Stunden, weil nur die nach dem Termin liegenden Stunden abgezogen werden.",
      "D": "8 Stunden, weil die nach dem Termin liegenden Stunden vorgezogen werden können."
    },
    "correctOption": "B",
    "explanation": "Von 8 freien Stunden liegen nur 5 vor Freitag; davon sind 2 bereits zugesagt. Für die Anfrage bleiben 3 qualifizierte Stunden.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "37. **EVT-037 · `vw-scarcity` · verfügbare Kapazität/Anforderungsprofil · T68-S3 · Aufbauwissen.** Eine Anfrage braucht 6 qualifizierte Stunden bis Freitag. Für die Woche sind 8 qualifizierte Stunden disponibel; 3 davon liegen nach dem Kundentermin. Frühere Zusagen belegen 2 der verbleibenden 5 Stunden. Wie viele qualifizierte Stunden bleiben für die Anfrage? A 6 Stunden, weil 8 disponierte Stunden größer als der Bedarf sind. B 3 Stunden, weil 5 Stunden vor dem Termin liegen und 2 davon bereits zugesagt sind. C 5 Stunden, weil nur die nach dem Termin liegenden Stunden abgezogen werden. D 8 Stunden, weil die nach dem Termin liegenden Stunden vorgezogen werden können. **Lösung B.** Von 8 freien Stunden liegen nur 5 vor Freitag; davon sind 2 bereits zugesagt. Für die Anfrage bleiben 3 qualifizierte Stunden. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-038",
    "competenceIds": [
      "vw-market-demand"
    ],
    "competenceText": "`vw-market-demand`",
    "context": "Nachfrage- und Angebotsverschiebung im Auftragsmarkt",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "In einer synthetischen Auftragsklasse steigen passende Anfragen um 20 %, während Wettbewerber 10 % ihrer Kapazität als nicht verfügbar melden. Es gibt keine Daten zu Preisen, Ersatzanbietern oder Zuschlägen. Welche Schlussfolgerung ist zulässig?",
    "options": {
      "A": "Der eigene Zuschlag steigt um genau 10 %, da Nachfrage minus Kapazität die Marktanteilsänderung ergibt.",
      "B": "Der Marktpreis muss um 20 % steigen, weil die Anfragezahl in gleicher Höhe zunimmt.",
      "C": "Die 20 % mehr Anfragen sind bereits zusätzliche Käufe; Wettbewerberkapazität beeinflusst nur spätere Perioden.",
      "D": "Die Signale sprechen für mögliche Marktanspannung; Preis und realisierte Menge lassen sich ohne Anbieterreaktionen, Substitute und Zuschläge nicht beziffern."
    },
    "correctOption": "D",
    "explanation": "Anfragen und gemeldete Kapazität sind Hinweise, aber kein vollständiges Marktgleichgewicht und kein gesicherter Zuschlag.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "38. **EVT-038 · `vw-market-demand` · Nachfrage- und Angebotsverschiebung im Auftragsmarkt · T68-S2/T68-S3 · Aufbauwissen.** In einer synthetischen Auftragsklasse steigen passende Anfragen um 20 %, während Wettbewerber 10 % ihrer Kapazität als nicht verfügbar melden. Es gibt keine Daten zu Preisen, Ersatzanbietern oder Zuschlägen. Welche Schlussfolgerung ist zulässig? A Der eigene Zuschlag steigt um genau 10 %, da Nachfrage minus Kapazität die Marktanteilsänderung ergibt. B Der Marktpreis muss um 20 % steigen, weil die Anfragezahl in gleicher Höhe zunimmt. C Die 20 % mehr Anfragen sind bereits zusätzliche Käufe; Wettbewerberkapazität beeinflusst nur spätere Perioden. D Die Signale sprechen für mögliche Marktanspannung; Preis und realisierte Menge lassen sich ohne Anbieterreaktionen, Substitute und Zuschläge nicht beziffern. **Lösung D.** Anfragen und gemeldete Kapazität sind Hinweise, aber kein vollständiges Marktgleichgewicht und kein gesicherter Zuschlag. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-039",
    "competenceIds": [
      "vw-competition-entry"
    ],
    "competenceText": "`vw-competition-entry`",
    "context": "Markteintritt in ein wachsendes Segment",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Ein Segment verzeichnet steigende Anfragen, aber etablierte Anbieter, hohe Qualitätsanforderungen und zunächst begrenzte eigene Kapazität. Was sollte vor einem Markteintritt verglichen werden?",
    "options": {
      "A": "Segmentpotenzial mit Wettbewerbsintensität, Eintrittsanforderungen, eigener Ressourcenausstattung und mehreren Nachfrage-/Kostenvarianten abgleichen.",
      "B": "Den bisherigen Marktpreis unterbieten, ohne die Angebotsbedingungen der Wettbewerber zu untersuchen.",
      "C": "Nur die Wachstumsrate des Segments, da sie die künftige Marktposition bestimmt.",
      "D": "Die gesamte Segmentnachfrage als realistisch erreichbaren eigenen Absatz ansetzen."
    },
    "correctOption": "A",
    "explanation": "Ein wachsender Markt garantiert weder Zugang noch einen bestimmten Marktanteil; Ressourcen und Wettbewerb begrenzen den Eintritt.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "39. **EVT-039 · `vw-competition-entry` · Markteintritt in ein wachsendes Segment · T68-S2/T68-S3 · Transferwissen.** Ein Segment verzeichnet steigende Anfragen, aber etablierte Anbieter, hohe Qualitätsanforderungen und zunächst begrenzte eigene Kapazität. Was sollte vor einem Markteintritt verglichen werden? A Segmentpotenzial mit Wettbewerbsintensität, Eintrittsanforderungen, eigener Ressourcenausstattung und mehreren Nachfrage-/Kostenvarianten abgleichen. B Den bisherigen Marktpreis unterbieten, ohne die Angebotsbedingungen der Wettbewerber zu untersuchen. C Nur die Wachstumsrate des Segments, da sie die künftige Marktposition bestimmt. D Die gesamte Segmentnachfrage als realistisch erreichbaren eigenen Absatz ansetzen. **Lösung A.** Ein wachsender Markt garantiert weder Zugang noch einen bestimmten Marktanteil; Ressourcen und Wettbewerb begrenzen den Eintritt. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-040",
    "competenceIds": [
      "vw-price-elasticity"
    ],
    "competenceText": "`vw-price-elasticity`",
    "context": "Preisreaktion im Kundensegment",
    "sourceRefs": "T68-S3/T68-S2",
    "difficulty": "Aufbauwissen.",
    "question": "In einem Kundensegment wird eine hohe Preisempfindlichkeit als Modellannahme ausgewiesen. Welche Angebotsentscheidung nutzt diese Information angemessen?",
    "options": {
      "A": "Die höchste mögliche Menge unabhängig von der gewählten Preisposition als zugesichert einplanen.",
      "B": "Den Preis stets senken, sobald das Segment als preissensibel markiert ist.",
      "C": "Die Segmentannahme auch für andere Kundengruppen übernehmen, ohne sie zu prüfen.",
      "D": "Preis, plausible Mengenreaktion und Unsicherheit gemeinsam vergleichen und die Annahme nicht als sichere Absatzprognose behandeln."
    },
    "correctOption": "D",
    "explanation": "Preisempfindlichkeit beschreibt eine mögliche Mengenreaktion, keine sichere Zuschlags- oder Gewinnwirkung.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "40. **EVT-040 · `vw-price-elasticity` · Preisreaktion im Kundensegment · T68-S3/T68-S2 · Aufbauwissen.** In einem Kundensegment wird eine hohe Preisempfindlichkeit als Modellannahme ausgewiesen. Welche Angebotsentscheidung nutzt diese Information angemessen? A Die höchste mögliche Menge unabhängig von der gewählten Preisposition als zugesichert einplanen. B Den Preis stets senken, sobald das Segment als preissensibel markiert ist. C Die Segmentannahme auch für andere Kundengruppen übernehmen, ohne sie zu prüfen. D Preis, plausible Mengenreaktion und Unsicherheit gemeinsam vergleichen und die Annahme nicht als sichere Absatzprognose behandeln. **Lösung D.** Preisempfindlichkeit beschreibt eine mögliche Mengenreaktion, keine sichere Zuschlags- oder Gewinnwirkung. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-041",
    "competenceIds": [
      "vw-company-form"
    ],
    "competenceText": "`vw-company-form`",
    "context": "Geschäftsidee, Marktprüfung und Ressourcenbedarf",
    "sourceRefs": "T68-S1/T68-S3/T68-S5",
    "difficulty": "Aufbauwissen.",
    "question": "Eine Gründungsidee erhält erste Anfragen; erwartete Ausrüstung kostet 8.000 €, Eigenmittel sind 5.000 €, Wiederholungsnachfrage ist ungeprüft. Welche nächste Prüfung ist am besten begründet?",
    "options": {
      "A": "Segment und Wiederholungsnachfrage sowie Ressourcen/Kapitalbedarf in einem vorsichtigen Szenario zusammenführen, bevor die Tragfähigkeit bewertet wird.",
      "B": "Nur die Größe des Zielsegments prüfen; bei genügend Nachfrage entsteht der Kapitalbedarf aus späteren Umsätzen.",
      "C": "Die ersten Anfragen als gesicherten Auftragsbestand behandeln und die Rechtsform danach auswählen.",
      "D": "Die fehlenden 3.000 € als sicher finanzierbar annehmen, weil die Geschäftsidee bereits Kundeninteresse erzeugt."
    },
    "correctOption": "A",
    "explanation": "Erste Anfragen belegen weder wiederkehrende Nachfrage noch die Finanzierung der Ausstattung; beide müssen in der Tragfähigkeitsprüfung zusammengeführt werden.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 (Prüfungsrahmen, keine Geschäftsdatenquelle)](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "41. **EVT-041 · `vw-company-form` · Geschäftsidee, Marktprüfung und Ressourcenbedarf · T68-S1/T68-S3/T68-S5 · Aufbauwissen.** Eine Gründungsidee erhält erste Anfragen; erwartete Ausrüstung kostet 8.000 €, Eigenmittel sind 5.000 €, Wiederholungsnachfrage ist ungeprüft. Welche nächste Prüfung ist am besten begründet? A Segment und Wiederholungsnachfrage sowie Ressourcen/Kapitalbedarf in einem vorsichtigen Szenario zusammenführen, bevor die Tragfähigkeit bewertet wird. B Nur die Größe des Zielsegments prüfen; bei genügend Nachfrage entsteht der Kapitalbedarf aus späteren Umsätzen. C Die ersten Anfragen als gesicherten Auftragsbestand behandeln und die Rechtsform danach auswählen. D Die fehlenden 3.000 € als sicher finanzierbar annehmen, weil die Geschäftsidee bereits Kundeninteresse erzeugt. **Lösung A.** Erste Anfragen belegen weder wiederkehrende Nachfrage noch die Finanzierung der Ausstattung; beide müssen in der Tragfähigkeitsprüfung zusammengeführt werden. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 (Prüfungsrahmen, keine Geschäftsdatenquelle)](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-042",
    "competenceIds": [
      "vw-company-form"
    ],
    "competenceText": "`vw-company-form`",
    "context": "Rechtsformauswahl/Quellenstand",
    "sourceRefs": "T68-S1/T68-S5/D-0161",
    "difficulty": "Aufbauwissen.",
    "question": "Ein Gründer vergleicht zwei Rechtsformoptionen anhand einer ausdrücklich synthetischen Entscheidungsmatrix: Option X benötigt weniger Startkapital und weist höhere persönliche Risikoexposition aus; Option Y benötigt mehr Startkapital und weist laut Matrix eine geringere persönliche Risikoexposition sowie eine gesondert zu prüfende Vertretungsstruktur aus. Der Gründer kann das höhere Startkapital aufbringen, priorisiert aber die Risikoexposition und möchte keine ungeprüfte Annahme zur Vertretung treffen. Welche Empfehlung passt am besten zu den Falldaten?",
    "options": {
      "A": "Option X wählen, weil der geringere Kapitalbedarf Liquidität schont; die Risikoexposition kann nach der Gründung geprüft werden.",
      "B": "Option Y sofort wählen und die Matrix als hinreichenden Nachweis ansehen; eine gesonderte Prüfung der Vertretung ist entbehrlich.",
      "C": "Option Y als vorläufig passenden Vergleichskandidaten weiterprüfen, dabei Vertretungsstruktur anhand des aktuellen Quellenstands verifizieren und Gründungsaufwand gegen die Priorität abwägen.",
      "D": "Keine Option anhand des Kapitalbedarfs vergleichen; ausschließlich die Steuerannahmen des simulierten Startjahrs entscheiden lassen."
    },
    "correctOption": "C",
    "explanation": "Die Liquidität reicht für beide Optionen und die Risikoexposition hat laut Fall hohe Priorität; zugleich verlangt der Fall ausdrücklich eine Quellenprüfung der Vertretung. Die Matrix ist ein synthetisches Vergleichsmittel, keine Aussage über reale Rechtsformen oder Rechtsberatung.",
    "companyEffect": "**Wirkung:** informierte Auswahl, keine Rechtsberatung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S5: A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [Legal Register](../legal/legal-framework-register.md). **Nutzerentscheidung:** D-0161, D-0147. **Szenario:** synthetische Vergleichsmatrix, keine reale Rechtsformbehauptung oder empirische Effektgröße.",
    "sourceText": "42. **EVT-042 · `vw-company-form` · Rechtsformauswahl/Quellenstand · T68-S1/T68-S5/D-0161 · Aufbauwissen.** Ein Gründer vergleicht zwei Rechtsformoptionen anhand einer ausdrücklich synthetischen Entscheidungsmatrix: Option X benötigt weniger Startkapital und weist höhere persönliche Risikoexposition aus; Option Y benötigt mehr Startkapital und weist laut Matrix eine geringere persönliche Risikoexposition sowie eine gesondert zu prüfende Vertretungsstruktur aus. Der Gründer kann das höhere Startkapital aufbringen, priorisiert aber die Risikoexposition und möchte keine ungeprüfte Annahme zur Vertretung treffen. Welche Empfehlung passt am besten zu den Falldaten? A Option X wählen, weil der geringere Kapitalbedarf Liquidität schont; die Risikoexposition kann nach der Gründung geprüft werden. B Option Y sofort wählen und die Matrix als hinreichenden Nachweis ansehen; eine gesonderte Prüfung der Vertretung ist entbehrlich. C Option Y als vorläufig passenden Vergleichskandidaten weiterprüfen, dabei Vertretungsstruktur anhand des aktuellen Quellenstands verifizieren und Gründungsaufwand gegen die Priorität abwägen. D Keine Option anhand des Kapitalbedarfs vergleichen; ausschließlich die Steuerannahmen des simulierten Startjahrs entscheiden lassen. **Lösung C.** Die Liquidität reicht für beide Optionen und die Risikoexposition hat laut Fall hohe Priorität; zugleich verlangt der Fall ausdrücklich eine Quellenprüfung der Vertretung. Die Matrix ist ein synthetisches Vergleichsmittel, keine Aussage über reale Rechtsformen oder Rechtsberatung. **Wirkung:** informierte Auswahl, keine Rechtsberatung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV § 4 Abs. 1 und A06-Kompetenzableitung](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [Kompetenzlandkarte](wirtschaftsfachwirt-kompetenzlandkarte.md) · [T68-S5: A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [Legal Register](../legal/legal-framework-register.md). **Nutzerentscheidung:** D-0161, D-0147. **Szenario:** synthetische Vergleichsmatrix, keine reale Rechtsformbehauptung oder empirische Effektgröße."
  },
  {
    "id": "EVT-043",
    "competenceIds": [
      "vw-company-form"
    ],
    "competenceText": "`vw-company-form`",
    "context": "GmbH & Co. KG: Organ-/Vertretungsbestellung prüfen",
    "sourceRefs": "T68-S5/T68-S3/D-0163",
    "difficulty": "Aufbauwissen.",
    "question": "Für eine geplante GmbH & Co. KG soll eine GmbH als Komplementärin auftreten. Im Entwurf fehlen Angaben dazu, wer für die GmbH als Geschäftsführer bestellt ist, wie die GmbH laut Register vertreten wird und wie die KG-Vertretung im Gesellschaftsvertrag/Register nachgewiesen wird. Welche Prüfung ist vor dem nächsten Gründungsschritt am präzisesten?",
    "options": {
      "A": "Für beide Rechtsträger die konkrete Organ-/Vertretungsbestellung und Registerlage getrennt prüfen; die GmbH-Vertretung nach GmbHG §35 und KG-Rolle/Vertretung nach HGB §§124, 161 Abs. 2 nachvollziehen, ohne aus der Bezeichnung allein eine Bestellung abzuleiten.",
      "B": "Die Geschäftsführer der Komplementär-GmbH automatisch als bestellte Geschäftsführer der KG eintragen, weil beide Rechtsträger wirtschaftlich zusammengehören.",
      "C": "Die GmbH-Gesellschafter als KG-Vertreter behandeln; ein gesonderter Vertretungsnachweis der GmbH ist nur bei abweichendem Firmennamen erforderlich.",
      "D": "Zuerst die KG als wirksam errichtet behandeln und erst nach Aufnahme des Geschäftsbetriebs prüfen, ob eine GmbH-Geschäftsführung bestellt wurde."
    },
    "correctOption": "A",
    "explanation": "Für den Fall sind die Rechtsträger, die konkrete Bestellung der Organe und die jeweiligen Vertretungsnachweise getrennt festzustellen. HGB §164 betrifft die Geschäftsführungsbefugnis des Kommanditisten, §170 seine Vertretung als solcher; daraus folgt keine pauschale Bestellung oder Vertretungsbefugnis für den konkreten Fall. HGB §124 ist im Rahmen der Verweisung nach §161 Abs.2 relevant; GmbHG §35 regelt die Vertretung durch Geschäftsführer.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung oder individuelle Rechtsberatung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147; Übung bleibt neutral. **Provenienz:** [A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [HGB §124](https://www.gesetze-im-internet.de/hgb/__124.html) · [HGB §161](https://www.gesetze-im-internet.de/hgb/__161.html) · [HGB §164](https://www.gesetze-im-internet.de/hgb/__164.html) · [HGB §170](https://www.gesetze-im-internet.de/hgb/__170.html) · [GmbHG §35](https://www.gesetze-im-internet.de/gmbhg/__35.html) · [A02 V3-Integrationsvertrag](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetischer Gründungsfall, keine empirische Effektgröße.",
    "sourceText": "43. **EVT-043 · `vw-company-form` · GmbH & Co. KG: Organ-/Vertretungsbestellung prüfen · T68-S5/T68-S3/D-0163 · Aufbauwissen.** Für eine geplante GmbH & Co. KG soll eine GmbH als Komplementärin auftreten. Im Entwurf fehlen Angaben dazu, wer für die GmbH als Geschäftsführer bestellt ist, wie die GmbH laut Register vertreten wird und wie die KG-Vertretung im Gesellschaftsvertrag/Register nachgewiesen wird. Welche Prüfung ist vor dem nächsten Gründungsschritt am präzisesten? A Für beide Rechtsträger die konkrete Organ-/Vertretungsbestellung und Registerlage getrennt prüfen; die GmbH-Vertretung nach GmbHG §35 und KG-Rolle/Vertretung nach HGB §§124, 161 Abs. 2 nachvollziehen, ohne aus der Bezeichnung allein eine Bestellung abzuleiten. B Die Geschäftsführer der Komplementär-GmbH automatisch als bestellte Geschäftsführer der KG eintragen, weil beide Rechtsträger wirtschaftlich zusammengehören. C Die GmbH-Gesellschafter als KG-Vertreter behandeln; ein gesonderter Vertretungsnachweis der GmbH ist nur bei abweichendem Firmennamen erforderlich. D Zuerst die KG als wirksam errichtet behandeln und erst nach Aufnahme des Geschäftsbetriebs prüfen, ob eine GmbH-Geschäftsführung bestellt wurde. **Lösung A.** Für den Fall sind die Rechtsträger, die konkrete Bestellung der Organe und die jeweiligen Vertretungsnachweise getrennt festzustellen. HGB §164 betrifft die Geschäftsführungsbefugnis des Kommanditisten, §170 seine Vertretung als solcher; daraus folgt keine pauschale Bestellung oder Vertretungsbefugnis für den konkreten Fall. HGB §124 ist im Rahmen der Verweisung nach §161 Abs.2 relevant; GmbHG §35 regelt die Vertretung durch Geschäftsführer. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung oder individuelle Rechtsberatung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147; Übung bleibt neutral. **Provenienz:** [A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [HGB §124](https://www.gesetze-im-internet.de/hgb/__124.html) · [HGB §161](https://www.gesetze-im-internet.de/hgb/__161.html) · [HGB §164](https://www.gesetze-im-internet.de/hgb/__164.html) · [HGB §170](https://www.gesetze-im-internet.de/hgb/__170.html) · [GmbHG §35](https://www.gesetze-im-internet.de/gmbhg/__35.html) · [A02 V3-Integrationsvertrag](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetischer Gründungsfall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-044",
    "competenceIds": [
      "vw-competition-policy"
    ],
    "competenceText": "`vw-competition-policy`",
    "context": "Kooperation und potenzieller Konzentrations-/Kontrollprüfungsfall",
    "sourceRefs": "T68-S1/T68-S5/T68-S3/D-0163",
    "difficulty": "Aufbauwissen.",
    "question": "Fall 1: Zwei unabhängige Betriebe bündeln Bestellungen, behalten Eigentum, Leitung und operative Entscheidungen getrennt. Fall 2: Ein Betrieb erwirbt Anteile an einem anderen; Beteiligungsquote, Stimmrechte, Umsätze und tatsächlicher Einfluss sind noch nicht erhoben. Welche Prüfreihenfolge beschreibt die Rechtsfragen am präzisesten, ohne eine Anmeldepflicht vorwegzunehmen?",
    "options": {
      "A": "Zunächst bestimmenden Einfluss nach GWB §37 Abs. 1 Nr. 2 prüfen; wenn er fehlt, ist der Anteilserwerb unabhängig von Quote und sonstigem Einfluss kein Zusammenschluss.",
      "B": "Die 25-%-/50-%-Werte aus GWB §37 Abs. 1 Nr. 3 prüfen; dieselben Prozentwerte bilden zugleich die Anwendungsbereichsschwellen des §35, sodass Umsatzdaten entbehrlich sind.",
      "C": "Jeder Anteilserwerb erfüllt GWB §37 Abs. 1 Nr. 3 bereits unabhängig von Quote oder Stimmrechten; §35 bestimmt danach nur noch, ob §37 gilt.",
      "D": "Für Fall 2 zunächst Quote/Stimmrechte mit den eigenständigen Schwellen von 25 %/50 % nach GWB §37 Abs. 1 Nr. 3 vergleichen; davon getrennt bestimmenden Einfluss nach Nr. 2 und sonstigen wettbewerblich erheblichen Einfluss nach Nr. 4 prüfen. Erst anschließend den Anwendungsbereich nach §35 anhand der dafür maßgeblichen Angaben beurteilen; die fehlenden Daten erlauben keine Aussage zur Anmeldepflicht."
    },
    "correctOption": "D",
    "explanation": "Die gemeinsame Bestellung lässt beide Betriebe selbstständig. Ob die Kooperation den Wettbewerb beschränkt, hängt vom konkreten Vorgehen ab (§ 1 GWB). Beim Anteilserwerb prüfst du zuerst, ob ein Zusammenschluss vorliegt. Dafür zählen die Beteiligungsschwellen von 25 % und 50 %, ein Kontrollerwerb oder ein sonstiger wettbewerblich erheblicher Einfluss (§ 37 GWB). Für § 35 GWB fehlen die Umsätze des letzten Geschäftsjahres. Die Beteiligten müssen zusammen weltweit über 750 Mio. € und einer im Inland über 75 Mio. € erzielt haben. Zusätzlich muss ein anderer Beteiligter im Inland über 20 Mio. € umgesetzt haben. Alternativ zu dieser zweiten Inlandsschwelle genügt eine Gegenleistung über 400 Mio. €, wenn das Zielunternehmen im Inland erheblich tätig ist oder voraussichtlich sein wird. Nur bei dieser Alternative ist eine Anzeige vor der Anmeldung möglich. Verlangt das Bundeskartellamt binnen zwei Wochen nach Eingang der vollständigen Anzeige keine Anmeldung, entfällt die Anmeldepflicht. Während der Frist gilt grundsätzlich das Vollzugsverbot. Verlangt das Amt die Anmeldung, reicht der Fristablauf für den Vollzug nicht aus (§§ 39, 41 GWB).",
    "companyEffect": "**Wirkung:** lenkt auf Abhängigkeit, Wettbewerbseinfluss und die noch erforderlichen Prüfungsdaten; keine Rechtsberatung.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147; Übung bleibt neutral. **Provenienz:** [GWB §1](https://www.gesetze-im-internet.de/gwb/__1.html) · [GWB §35](https://www.gesetze-im-internet.de/gwb/__35.html) · [GWB §37](https://www.gesetze-im-internet.de/gwb/__37.html) · [GWB §39](https://www.gesetze-im-internet.de/gwb/__39.html) · [GWB §41](https://www.gesetze-im-internet.de/gwb/__41.html) · [A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [A02 V3-Integrationsvertrag](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetische Fallvarianten, keine empirische Effektgröße.",
    "sourceText": "44. **EVT-044 · `vw-competition-policy` · Kooperation und potenzieller Konzentrations-/Kontrollprüfungsfall · T68-S1/T68-S5/T68-S3/D-0163 · Aufbauwissen.** Fall 1: Zwei unabhängige Betriebe bündeln Bestellungen, behalten Eigentum, Leitung und operative Entscheidungen getrennt. Fall 2: Ein Betrieb erwirbt Anteile an einem anderen; Beteiligungsquote, Stimmrechte, Umsätze und tatsächlicher Einfluss sind noch nicht erhoben. Welche Prüfreihenfolge beschreibt die Rechtsfragen am präzisesten, ohne eine Anmeldepflicht vorwegzunehmen? A Zunächst bestimmenden Einfluss nach GWB §37 Abs. 1 Nr. 2 prüfen; wenn er fehlt, ist der Anteilserwerb unabhängig von Quote und sonstigem Einfluss kein Zusammenschluss. B Die 25-%-/50-%-Werte aus GWB §37 Abs. 1 Nr. 3 prüfen; dieselben Prozentwerte bilden zugleich die Anwendungsbereichsschwellen des §35, sodass Umsatzdaten entbehrlich sind. C Jeder Anteilserwerb erfüllt GWB §37 Abs. 1 Nr. 3 bereits unabhängig von Quote oder Stimmrechten; §35 bestimmt danach nur noch, ob §37 gilt. D Für Fall 2 zunächst Quote/Stimmrechte mit den eigenständigen Schwellen von 25 %/50 % nach GWB §37 Abs. 1 Nr. 3 vergleichen; davon getrennt bestimmenden Einfluss nach Nr. 2 und sonstigen wettbewerblich erheblichen Einfluss nach Nr. 4 prüfen. Erst anschließend den Anwendungsbereich nach §35 anhand der dafür maßgeblichen Angaben beurteilen; die fehlenden Daten erlauben keine Aussage zur Anmeldepflicht. **Lösung D.** Die gemeinsame Bestellung lässt beide Betriebe selbstständig. Ob die Kooperation den Wettbewerb beschränkt, hängt vom konkreten Vorgehen ab (§ 1 GWB). Beim Anteilserwerb prüfst du zuerst, ob ein Zusammenschluss vorliegt. Dafür zählen die Beteiligungsschwellen von 25 % und 50 %, ein Kontrollerwerb oder ein sonstiger wettbewerblich erheblicher Einfluss (§ 37 GWB). Für § 35 GWB fehlen die Umsätze des letzten Geschäftsjahres. Die Beteiligten müssen zusammen weltweit über 750 Mio. € und einer im Inland über 75 Mio. € erzielt haben. Zusätzlich muss ein anderer Beteiligter im Inland über 20 Mio. € umgesetzt haben. Alternativ zu dieser zweiten Inlandsschwelle genügt eine Gegenleistung über 400 Mio. €, wenn das Zielunternehmen im Inland erheblich tätig ist oder voraussichtlich sein wird. Nur bei dieser Alternative ist eine Anzeige vor der Anmeldung möglich. Verlangt das Bundeskartellamt binnen zwei Wochen nach Eingang der vollständigen Anzeige keine Anmeldung, entfällt die Anmeldepflicht. Während der Frist gilt grundsätzlich das Vollzugsverbot. Verlangt das Amt die Anmeldung, reicht der Fristablauf für den Vollzug nicht aus (§§ 39, 41 GWB). **Wirkung:** lenkt auf Abhängigkeit, Wettbewerbseinfluss und die noch erforderlichen Prüfungsdaten; keine Rechtsberatung. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147; Übung bleibt neutral. **Provenienz:** [GWB §1](https://www.gesetze-im-internet.de/gwb/__1.html) · [GWB §35](https://www.gesetze-im-internet.de/gwb/__35.html) · [GWB §37](https://www.gesetze-im-internet.de/gwb/__37.html) · [GWB §39](https://www.gesetze-im-internet.de/gwb/__39.html) · [GWB §41](https://www.gesetze-im-internet.de/gwb/__41.html) · [A08 T-0064-Rechtsquellenmatrix, geprüft 2026-10-31](../research/a08-t0064-v3-gruendung-rechtsformen-zusammenschluesse.md) · [A02 V3-Integrationsvertrag](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147/D-0163; **Szenario:** synthetische Fallvarianten, keine empirische Effektgröße."
  },
  {
    "id": "EVT-045",
    "competenceIds": [
      "vw-opportunity-cost"
    ],
    "competenceText": "`vw-opportunity-cost`",
    "context": "knappe Maschinenzeit: sicherer Auftrag oder Produktprototyp",
    "sourceRefs": "T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Für die kommende Woche stehen genau acht Maschinenstunden zur Verfügung; beide Alternativen beanspruchen sie vollständig. Ein Kundenauftrag bringt sicher einen Deckungsbeitrag von 1.200 €. Ein Prototyp erzielt im synthetischen Szenario mit 60 % Wahrscheinlichkeit einen Deckungsbeitrag von 2.000 € und mit 40 % Wahrscheinlichkeit keinen Deckungsbeitrag. Welche Aussage vergleicht die direkten erwarteten Beiträge korrekt und leitet daraus keine unbelegte Sicherheit ab?",
    "options": {
      "A": "Der Auftrag liegt mit 1.200 € über dem Prototyp-Erwartungswert von 800 €, weil hierfür die Misserfolgswahrscheinlichkeit von 40 % mit dem möglichen Beitrag multipliziert wird.",
      "B": "Der Prototyp-Erwartungswert ist 1.200 € (0,60 × 2.000 € + 0,40 × 0 €) und entspricht dem sicheren Auftragsbeitrag; weitere Risiken oder Ziele entscheiden, welche knappe Maschinenzeit vorzuziehen ist.",
      "C": "Der Prototyp-Erwartungswert beträgt 2.000 €, weil nur der mögliche Erfolgsbeitrag für den Vergleich zählt.",
      "D": "Beide Alternativen haben einen Beitrag von 1.200 €, daher ist der Prototyp ebenso sicher wie der Kundenauftrag und weitere Abwägung ist entbehrlich."
    },
    "correctOption": "B",
    "explanation": "Der Prototyp-Erwartungswert beträgt 0,60 × 2.000 € + 0,40 × 0 € = 1.200 € und entspricht damit dem sicheren Auftragsbeitrag. Gleiche Erwartungswerte bedeuten nicht gleiche Sicherheit; die knappe Ressource erfordert eine Abwägung weiterer im Fall relevanter Ziele.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 Volks-/Betriebswirtschaft](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Wahrscheinlichkeiten und Deckungsbeiträge sind ausdrücklich synthetische Lernfalldaten, nicht empirisch kalibriert.",
    "sourceText": "45. **EVT-045 · `vw-opportunity-cost` · knappe Maschinenzeit: sicherer Auftrag oder Produktprototyp · T68-S3 · Transferwissen.** Für die kommende Woche stehen genau acht Maschinenstunden zur Verfügung; beide Alternativen beanspruchen sie vollständig. Ein Kundenauftrag bringt sicher einen Deckungsbeitrag von 1.200 €. Ein Prototyp erzielt im synthetischen Szenario mit 60 % Wahrscheinlichkeit einen Deckungsbeitrag von 2.000 € und mit 40 % Wahrscheinlichkeit keinen Deckungsbeitrag. Welche Aussage vergleicht die direkten erwarteten Beiträge korrekt und leitet daraus keine unbelegte Sicherheit ab? A Der Auftrag liegt mit 1.200 € über dem Prototyp-Erwartungswert von 800 €, weil hierfür die Misserfolgswahrscheinlichkeit von 40 % mit dem möglichen Beitrag multipliziert wird. B Der Prototyp-Erwartungswert ist 1.200 € (0,60 × 2.000 € + 0,40 × 0 €) und entspricht dem sicheren Auftragsbeitrag; weitere Risiken oder Ziele entscheiden, welche knappe Maschinenzeit vorzuziehen ist. C Der Prototyp-Erwartungswert beträgt 2.000 €, weil nur der mögliche Erfolgsbeitrag für den Vergleich zählt. D Beide Alternativen haben einen Beitrag von 1.200 €, daher ist der Prototyp ebenso sicher wie der Kundenauftrag und weitere Abwägung ist entbehrlich. **Lösung B.** Der Prototyp-Erwartungswert beträgt 0,60 × 2.000 € + 0,40 × 0 € = 1.200 € und entspricht damit dem sicheren Auftragsbeitrag. Gleiche Erwartungswerte bedeuten nicht gleiche Sicherheit; die knappe Ressource erfordert eine Abwägung weiterer im Fall relevanter Ziele. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 Volks-/Betriebswirtschaft](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Wahrscheinlichkeiten und Deckungsbeiträge sind ausdrücklich synthetische Lernfalldaten, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-046",
    "competenceIds": [
      "vw-productivity-capital"
    ],
    "competenceText": "`vw-productivity-capital`",
    "context": "Produktivitätszuwachs und Ausbringung",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Aufbauwissen.",
    "question": "Vorher stellt ein Betrieb 64 Stück mit 3 Stück je Arbeitsstunde her. Nach einer Qualifizierung sind es 4 Stück je Stunde; Auftrag und verfügbare Arbeitszeit bleiben gleich. Wie viele Stunden benötigt die neue Produktivität für 64 Stück?",
    "options": {
      "A": "12 Stunden, weil die Produktivität um ein Drittel steigt und die Stunden um ein Drittel sinken.",
      "B": "21 Stunden und 20 Minuten, weil die bisherige Stundenleistung maßgeblich bleibt.",
      "C": "20 Stunden, weil die zusätzliche Stückzahl je Stunde von der Auftragsmenge abzuziehen ist.",
      "D": "16 Stunden, weil 64 Stück bei 4 Stück je Stunde diese Arbeitszeit benötigen."
    },
    "correctOption": "D",
    "explanation": "64/3 ≈ 21,33 Stunden vorher; 64/4 = 16 Stunden nachher. Produktivität ändert sich, während Auftragsmenge gleich bleibt.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 Volks-/Betriebswirtschaft](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "46. **EVT-046 · `vw-productivity-capital` · Produktivitätszuwachs und Ausbringung · T68-S2/T68-S3 · Aufbauwissen.** Vorher stellt ein Betrieb 64 Stück mit 3 Stück je Arbeitsstunde her. Nach einer Qualifizierung sind es 4 Stück je Stunde; Auftrag und verfügbare Arbeitszeit bleiben gleich. Wie viele Stunden benötigt die neue Produktivität für 64 Stück? A 12 Stunden, weil die Produktivität um ein Drittel steigt und die Stunden um ein Drittel sinken. B 21 Stunden und 20 Minuten, weil die bisherige Stundenleistung maßgeblich bleibt. C 20 Stunden, weil die zusätzliche Stückzahl je Stunde von der Auftragsmenge abzuziehen ist. D 16 Stunden, weil 64 Stück bei 4 Stück je Stunde diese Arbeitszeit benötigen. **Lösung D.** 64/3 ≈ 21,33 Stunden vorher; 64/4 = 16 Stunden nachher. Produktivität ändert sich, während Auftragsmenge gleich bleibt. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 Volks-/Betriebswirtschaft](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-047",
    "competenceIds": [
      "vw-market-structure"
    ],
    "competenceText": "`vw-market-structure`",
    "context": "Marktbericht und eigene Angebotsposition",
    "sourceRefs": "T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Ein Bericht zeigt zehn vergleichbare Angebote mit einem Durchschnitt von 1.000 €. Das eigene Angebot liegt bei 1.150 €; eigene variable Kosten sind 700 €. Welche Information folgt rechnerisch, und was bleibt offen?",
    "options": {
      "A": "Das Angebot liegt 150 € über dem Mittel; daraus folgt, dass es nicht konkurrenzfähig ist.",
      "B": "Das Angebot liegt 150 € über dem Mittel und 450 € über den variablen Kosten; optimaler Preis und Zuschlag sind damit bekannt.",
      "C": "Das Angebot liegt 150 € über dem Mittel und die Differenz zu variablen Kosten beträgt 450 €; Gewinnergebot und Zuschlagschance bleiben offen.",
      "D": "Das mittlere Gewinnergebot beträgt 1.000 € und der eigene Preis muss auf diesen Wert gesetzt werden."
    },
    "correctOption": "C",
    "explanation": "1.150−1.000 = 150 € Abstand zum Mittel; 1.150−700 = 450 € Differenz zu variablen Kosten. Einzelgebote und Zuschlagswahrscheinlichkeit bleiben offen.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert.",
    "sourceText": "47. **EVT-047 · `vw-market-structure` · Marktbericht und eigene Angebotsposition · T68-S3 · Transferwissen.** Ein Bericht zeigt zehn vergleichbare Angebote mit einem Durchschnitt von 1.000 €. Das eigene Angebot liegt bei 1.150 €; eigene variable Kosten sind 700 €. Welche Information folgt rechnerisch, und was bleibt offen? A Das Angebot liegt 150 € über dem Mittel; daraus folgt, dass es nicht konkurrenzfähig ist. B Das Angebot liegt 150 € über dem Mittel und 450 € über den variablen Kosten; optimaler Preis und Zuschlag sind damit bekannt. C Das Angebot liegt 150 € über dem Mittel und die Differenz zu variablen Kosten beträgt 450 €; Gewinnergebot und Zuschlagschance bleiben offen. D Das mittlere Gewinnergebot beträgt 1.000 € und der eigene Preis muss auf diesen Wert gesetzt werden. **Lösung C.** 1.150−1.000 = 150 € Abstand zum Mittel; 1.150−700 = 450 € Differenz zu variablen Kosten. Einzelgebote und Zuschlagswahrscheinlichkeit bleiben offen. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; die Faktenwerte dieses Falls sind synthetisch, nicht empirisch kalibriert."
  },
  {
    "id": "EVT-048",
    "competenceIds": [
      "vw-productivity-capital"
    ],
    "competenceText": "`vw-productivity-capital`",
    "context": "Produktivität, Qualifikation und Kapitalausstattung",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Für 120 Stück benötigt der bisherige Ablauf 4 Stunden; eine neue Maschine schafft 5 Stück je Produktionsstunde. Im synthetischen Plan kommen 8 Stunden Qualifizierung und zwei Rüstvorgänge zu je 3 Stunden hinzu. Welche Gesamtzeit ist für den Maschinenpfad anzusetzen?",
    "options": {
      "A": "38 Stunden: 120/5 = 24 Produktionsstunden plus 8 Qualifizierung und 6 Rüststunden.",
      "B": "24 Stunden, weil Produktivität nur die reine Produktionszeit betrifft und Zusatzzeiten nicht geplant werden.",
      "C": "30 Stunden, weil zwei Rüstvorgänge die Qualifizierung ersetzen.",
      "D": "46 Stunden, weil die 8 Qualifizierungsstunden für jeden Rüstvorgang erneut anfallen."
    },
    "correctOption": "A",
    "explanation": "Der neue Ablauf benötigt 24 + 8 + 6 = 38 Stunden insgesamt; die reine Produktivität bildet nicht alle Zeitbedingungen ab.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "48. **EVT-048 · `vw-productivity-capital` · Produktivität, Qualifikation und Kapitalausstattung · T68-S2/T68-S3 · Transferwissen.** Für 120 Stück benötigt der bisherige Ablauf 4 Stunden; eine neue Maschine schafft 5 Stück je Produktionsstunde. Im synthetischen Plan kommen 8 Stunden Qualifizierung und zwei Rüstvorgänge zu je 3 Stunden hinzu. Welche Gesamtzeit ist für den Maschinenpfad anzusetzen? A 38 Stunden: 120/5 = 24 Produktionsstunden plus 8 Qualifizierung und 6 Rüststunden. B 24 Stunden, weil Produktivität nur die reine Produktionszeit betrifft und Zusatzzeiten nicht geplant werden. C 30 Stunden, weil zwei Rüstvorgänge die Qualifizierung ersetzen. D 46 Stunden, weil die 8 Qualifizierungsstunden für jeden Rüstvorgang erneut anfallen. **Lösung A.** Der neue Ablauf benötigt 24 + 8 + 6 = 38 Stunden insgesamt; die reine Produktivität bildet nicht alle Zeitbedingungen ab. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-049",
    "competenceIds": [
      "vw-product-life-cycle"
    ],
    "competenceText": "`vw-product-life-cycle`",
    "context": "Wachstumsphase und Wettbewerbsreaktion",
    "sourceRefs": "T68-S1/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Der Absatz eines Eigenprodukts steigt drei Perioden nacheinander; zugleich treten zwei Wettbewerber ein und Kunden fragen nach Varianten. Die Kapazität ist zu 85 % ausgelastet. Welche Entscheidungsvorlage ist am besten begründet?",
    "options": {
      "A": "Die Absatzreihe als ausreichenden Beleg für dauerhaftes Wachstum verwenden und Kapazität sofort voll auslasten.",
      "B": "Wegen des Wettbewerbereintritts die Rückgangsphase annehmen und Variantenentwicklung beenden.",
      "C": "Wachstum als Hypothese behandeln und Absatztrend, Variantenbedarf, Konkurrenzreaktion sowie verfügbare Kapazität vor Skalierung vergleichen.",
      "D": "Varianten unabhängig von Aufwand und Kundensegment einführen, weil steigender Absatz jede Produktdifferenzierung rechtfertigt."
    },
    "correctOption": "C",
    "explanation": "Der Verlauf stützt eine Wachstumshypothese, aber Wettbewerb, Kundenwünsche und die bereits hohe Auslastung verändern die Skalierungsentscheidung.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 (Prüfungsrahmen, keine Produktprognose)](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "49. **EVT-049 · `vw-product-life-cycle` · Wachstumsphase und Wettbewerbsreaktion · T68-S1/T68-S3 · Transferwissen.** Der Absatz eines Eigenprodukts steigt drei Perioden nacheinander; zugleich treten zwei Wettbewerber ein und Kunden fragen nach Varianten. Die Kapazität ist zu 85 % ausgelastet. Welche Entscheidungsvorlage ist am besten begründet? A Die Absatzreihe als ausreichenden Beleg für dauerhaftes Wachstum verwenden und Kapazität sofort voll auslasten. B Wegen des Wettbewerbereintritts die Rückgangsphase annehmen und Variantenentwicklung beenden. C Wachstum als Hypothese behandeln und Absatztrend, Variantenbedarf, Konkurrenzreaktion sowie verfügbare Kapazität vor Skalierung vergleichen. D Varianten unabhängig von Aufwand und Kundensegment einführen, weil steigender Absatz jede Produktdifferenzierung rechtfertigt. **Lösung C.** Der Verlauf stützt eine Wachstumshypothese, aber Wettbewerb, Kundenwünsche und die bereits hohe Auslastung verändern die Skalierungsentscheidung. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S1: WFachwPrV §4 Abs.1 (Prüfungsrahmen, keine Produktprognose)](https://www.gesetze-im-internet.de/wfachwprv/__4.html) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  },
  {
    "id": "EVT-050",
    "competenceIds": [
      "vw-product-life-cycle",
      "vw-market-demand"
    ],
    "competenceText": "`vw-product-life-cycle`, `vw-market-demand`",
    "context": "Produktlebenszyklus und segmentbezogene Nachfrage",
    "sourceRefs": "T68-S2/T68-S3",
    "difficulty": "Transferwissen.",
    "question": "Der Absatz des Eigenprodukts fällt 10 %, während passende Anfragen im Gesamtsegment um 12 % steigen. Der Produktpreis blieb gleich; Wettbewerber bieten eine neue Variante. Welche Analyse sollte einer Preisänderung vorausgehen?",
    "options": {
      "A": "Den Segmentsprung als Ersatz für eigene Absatzdaten verwenden und die Umsatzprognose um 12 % anheben.",
      "B": "Den Preis bei allen Kunden um 10 % senken, damit er dem Rückgang der Absatzmenge entspricht.",
      "C": "Produkt-/Segmentpassung und Wettbewerbsvariante prüfen; Segmentnachfrage ist nicht gleich eigene Nachfrage und erklärt den Absatzrückgang nicht allein.",
      "D": "Die Marktanfragen ignorieren und den Produktpreis nur aus den eigenen bisherigen Stückkosten ableiten."
    },
    "correctOption": "C",
    "explanation": "Segmentanfragen und eigener Absatz sind unterschiedliche Größen; die neue Wettbewerbsvariante ist ein zusätzlicher möglicher Erklärungsfaktor.",
    "companyEffect": "**Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet.",
    "mutation": "keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße.",
    "sourceText": "50. **EVT-050 · `vw-product-life-cycle`, `vw-market-demand` · Produktlebenszyklus und segmentbezogene Nachfrage · T68-S2/T68-S3 · Transferwissen.** Der Absatz des Eigenprodukts fällt 10 %, während passende Anfragen im Gesamtsegment um 12 % steigen. Der Produktpreis blieb gleich; Wettbewerber bieten eine neue Variante. Welche Analyse sollte einer Preisänderung vorausgehen? A Den Segmentsprung als Ersatz für eigene Absatzdaten verwenden und die Umsatzprognose um 12 % anheben. B Den Preis bei allen Kunden um 10 % senken, damit er dem Rückgang der Absatzmenge entspricht. C Produkt-/Segmentpassung und Wettbewerbsvariante prüfen; Segmentnachfrage ist nicht gleich eigene Nachfrage und erklärt den Absatzrückgang nicht allein. D Die Marktanfragen ignorieren und den Produktpreis nur aus den eigenen bisherigen Stückkosten ableiten. **Lösung C.** Segmentanfragen und eigener Absatz sind unterschiedliche Größen; die neue Wettbewerbsvariante ist ein zusätzlicher möglicher Erklärungsfaktor. **Wirkung (nur Lern-/Diskussionserklärung):** keine sichere, garantierte Unternehmenswirkung behauptet. **Mutation:** keine direkte Ereignis-/Buchungswirkung. Dashboardantwort folgt D-0147 mit gemeinsamem Tageslimit von fünf Antworten pro Simulationsdatum und den bestehenden kleinen Kompetenz-/Ruf-/Motivationseffekten; Übung bleibt neutral. **Provenienz:** [T68-S2: A08 T-0063-Quellenbericht, geprüft 2026-10-31](../research/a08-t0063-v3-makro-quellen-und-modellgrundlage.md) · [T68-S3: A02 V3-Integrationsvertrag T-0063/65/66, 2026-10-31](../simulation/a02-v3-t0063-t0065-t0066-integrationsvertrag.md). **Nutzerentscheidung:** D-0147; **Szenario:** synthetischer Fall, keine empirische Effektgröße."
  }
].map(item => Object.freeze(item)));
