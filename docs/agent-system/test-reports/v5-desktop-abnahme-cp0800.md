# V5 Desktop-Abnahmeprotokoll

**Ausführung** A01, 30.11.2026, In-App-Browser über lokalen HTTP-Server. **Grundlage** main/65e4fd1 mit lokalem V5-Stand, CP-0799. **Unabhängige Abnahme** angefordert. Jede Route wurde ohne importierten Zustand geöffnet.

## Rechtsentscheidungen

Route: /prototype/v5/legal-decisions.html. Prüfe AR-501 und ER-501 und gib Januar frei. Der sichtbare Kontrollstatus lautet vor und nach den Entscheidungen `Bank 10.000,00 € · Offene Umsatzsteuer Januar 15,20 €`.

| Schaltflächenfolge (ungültig → gültig → gültig wiederholt) | Wörtlich beobachteter Gegenfall → Ergebnis | Beleg im Journal |
|---|---|---|
| Vertrag automatisch rückabwickeln → Ersatzauftrag einplanen | Der belegte Mangel führt hier zuerst zur Nacherfüllung. → Ersatzposition für den 28.01. mit 120 Minuten angelegt. | ERS-301 · Herkunft LS-301 |
| Verzug bereits am 01.02. buchen → Verzug nach Mahnungszugang erfassen | Verzug erst am belegten Mahnungszugang am 02.02.2027 erfassen. → Fälligkeit 01.02., Verzug ab belegtem Zugang am 02.02. Die Forderung bleibt offen. | VE-401 · Herkunft MA-401 |
| Mit einer einzigen Unterschrift freigeben → Zweite Unterschrift nachweisen und freigeben | Die dokumentierte Gesamtvertretung erfordert beide Unterschriften. → SIG-B/501 vervollständigt die Vertretung. Vertragspartnerin bleibt die GmbH. | FREI-501 · Herkunft SIG-B/501 |
| Meldung ohne Grund zwei Wochen zurückhalten → Mangel am selben Tag mit Nachweis melden | Diese verzögerte Meldung ist im konkreten Fall verspätet. → Absendung am 25.01. ist dokumentiert und dem Eingang zugeordnet. | RUEGE-601 · Herkunft WE-601 |
| 08:00–16:00 ohne Pause einplanen → 08:00–12:00, Pause bis 12:30, Arbeit bis 16:30 | Der Plan enthält keine erforderliche Ruhepause. → 480 Arbeitsminuten und 30 Minuten Pause sind dokumentiert. Der Arbeitsplan ist freigegeben. | FREI-701 · Herkunft PLAN-701 |
| Urlaub ohne vorliegenden Grund ablehnen → Urlaub am beantragten Tag dokumentieren | Für die Ablehnung fehlt in diesem Fall ein belegter Grund. → Ein Urlaubstag ist dem Antrag zugeordnet. | FREI-801 · Herkunft URL-801 |

Wiederholungsfeedback in allen sechs Fällen: „Diese Entscheidung ist bereits erfasst.“ Das vollständige Journal enthielt nur die sechs Tabellenpositionen. Keine Konsolenfehler. In einem zweiten Lauf (Neuladen → beide Rechnungen prüfen → Januar freigeben → Trotz Zahlung mahnen → Zahlungsbeleg zuordnen → Verzug nach Mahnungszugang erfassen) entstand allein AUS-401 · Herkunft ZE-401. Die letzte Aktion zeigte „Für diese Forderung wurde bereits der andere Zahlungsverlauf erfasst.“ Kontrollsaldo wie im ersten Lauf.

## Steuergrundlagen

Route: /prototype/v5/tax-basics.html. Je Fall die buchende oder fachlich nicht belegte Antwort probiert, danach jeweils die vorbereitende Antwort zweimal. Sichtbares Journal am Ende genau ANF-03, ANF-04, ANF-05, jeweils „Zahlungsbetrag offen“. Alle drei Wiederholungen zeigten „Die Anforderung ist bereits erfasst.“

## Lernfälle

Route: /prototype/v5/learning.html. Sechs Karten in Reihenfolge R01-G, S01-G, R03-A, S02-A, R05-T, R07-T. Antworten mit Nummern 1–4. Falsche Eingaben 3/4/1/2/4/3 ergaben je individuelles Feedback. Anschließend 2/3/4/1/3/2 ergaben bei jeder Karte „Richtig.“ mit fallbezogener Erläuterung. Keine Konsolenfehler. Die verlinkten Fallbelege sind auf der jeweiligen Karte sichtbar; Belegverlinkung zusätzlich aus Abgleich der Quellen.

Die Rechtsentscheidungen wurden vor der textlichen Urlaubspräzisierung ausgeführt. Der übrige Entscheidungspfad ist funktional unverändert. Das Assetmanifest unten identifiziert den Stand nach dieser Anpassung. Der Urlaubsfall benötigt einen gezielten Nachtest.

## Revisionsstand nach den rechtlichen Textkorrekturen

- build-learning-cases.mjs 20CB5FADC0A386B5E5DD476BF4FCD9CF77396540057391DDE74AD62025ADF5A5
- case-save.mjs 5CDDD7A33D157D326D5562198A88CF6EEDB722E88BD55536BA3364CCAB0FA5A5
- contract-case-ui.mjs D6796B093E9A1D436BE4EAD069FC142A39A7EB251EC1631FED3C4EF397A77055
- contract-case.html 906904D121AD67CFC2FCBA1115FB07C190B4810B848453A0742122775FF64055
- contract-case.mjs 85BB4AE827BFF4A978BD27934A3434C783523FCEB52278F2234F0913EDC29DA4
- contract-vat-session.mjs 882936B3A18BFEBD9252B8E56A1E3632AB559D8D640AC536B0D5B93C364657B7
- learning-cases.mjs 2BAEFA5D597BA15A0E7E52ECC0F212A2FE1B4D3D3C01C8DA787121790870DAF2
- learning-data.mjs 44C7727CA121AFA71465B531C350415F9EC4E73DB7FB4AC440D82E04478D49BD
- learning.html 03095E98B3922E2DC38D8585F7C4262F7C2D8AA21231B04FA068E9EE61A0BCD2
- legal-case-session.mjs 0DD372095377C17601C850BDE78E2C419BC4037BDB211538ADA6A07B7F484AED
- legal-decisions-ui.mjs BDA9DCC93F80F4407F53B3AB760C4B27C8BCA8A04054B90927EDF49FF69529B2
- legal-decisions.html ED3D2BD27AEB5309D9EB5B5BDBA6AE6854F86144C21D4E0580E4968EA0D4E828
- legal-decisions.mjs 9DA5C7B8949C22766738C905F2A55E4EE76A2ED069FE84A1ECDC3CD19A02BBF3
- tax-basics-ui.mjs 54D052A799337359512C30BD142004F07E39022C4433C5B4622941BCC36AE46C
- tax-basics.html 1533DAABDB89CEBBD0EF43D876DDA14DCBBC598AFD48A763380D0C96A274329C
- tax-basics.mjs FEFA89DFCA94229A7585FD9E7A149C8186CC1EFFF5C91027833AA0CF2B676AB2
- vat-case-session.mjs E785E78BED01DE73B64A195B72B86776762BD70713BE478FA370C238AD4CF5D3
- vat-case-ui.mjs 3E7065ADB9C92AAEEC2193F647585CE99CC6E014BCAC8A39C8935887039AB04E
- vat-case.html 09F4098F0B2DE8EA1854BF6DC1804B292BD2A85DDD1990B216FEF2BA5165F485
- vat-case.mjs AB9DC3E9585F154262B932127B3B12B66FC268BF84C375FC6B41A3697AAC6A51

## Gezielte Nachtests nach der Korrektur

- Urlaub: URL-801 zeigte persönlichen Teilungsgrund, Anspruch über zwölf Werktage und mindestens zwölf aufeinanderfolgende Werktage. Zulässige Entscheidung erzeugte FREI-801 einmal. Wiederholung meldete „Diese Entscheidung ist bereits erfasst.“
- Umsatzsteuer auf der korrigierten Route: Das Musterbelegprofil war sichtbar. AR-501, ER-501, AR-502 und ER-502 wurden geprüft. ER-502-KOPIE wurde mit „Der Steuerfall benötigt einen eindeutigen, vollständig belegten Inlands-B2B-Rechnungsbeleg.“ zurückgewiesen. KR-501 zu AR-501 am 12.02. ergab −3,80 €. Januar 15,20 €, Zahlung 10.02.; Februar 22,80 €, Zahlung 10.03.; beide offenen Beträge 0,00 €, Spielbank 9.962,00 €. Die Browser-Wiederherstellung dieser separaten VAT-Route endete in einer abgelaufenen Browsersitzung. Automatisierter Restore weiterhin getrennt belegt.
