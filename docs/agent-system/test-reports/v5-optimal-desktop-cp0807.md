# V5-Optimalziele – Desktop-Test und prüfbare Belege

**Prüfdatum** 30.11.2026. **Ausführung** A01 über HTTP-Loopback Port 57385 und In-App-Browser. **Basis** main/7fbd191 mit lokalem V5-Diff. **Fachreview** A08. Die Ergebnisse sind unabhängig durch A09 abzugleichen. Der A01-Lauf ist kein eigener Browserlauf von A09.

## O1 – Regelstand und Beleg

Route quality-rate-change.html. Standard, fiktive Gemeinde und Vorjahresbeleg wählen. 31.12.2026 und 01.01.2027 öffnen. Für Standard und fiktive Gemeinde den Altbeleg zuerst erstellen. Im dritten Fall den offenen Altvorgang erst nach dem Neubeleg abschließen. Beobachtete Belege GEWST-2026 und GEWST-2027. Gesetzliche Untergrenze 200 → 280 %. Rechenbeträge 200/280 €, 400/400 €, 200/280 €. Altvorgang blieb in Regelversion GewStG-16-2026. Export/Restore und Dublette sind separat automatisiert belegt.

## O2 – Vertragsvarianten

Route quality-contract.html. Je Schritt jeweils zuerst die Gegenprobe, dann den zulässigen Schritt ausführen. Nach Ende letzten Schritt erneut einreichen. Keine Konsolenfehler.

| Fall | Beobachtung und Gegenprobe | Belege vor/nach Wiederholung |
|---|---|---:|
| Q-V-01 | Einseitige Änderung gesperrt. Angebot lässt K-110 zunächst unverändert, Zustimmung macht 12 Stück zu 470 € wirksam. | 2/2 |
| Q-V-02 | Eigenabnahme gesperrt. Besteller erfasst Vorbehalt zu L-220 und erhält Hinweis auf § 634 Nr. 1–3. | 1/1 |
| Q-V-03 | Nachträglicher Vorbehalt gesperrt. Bekannter Mangel L-230 und vorbehaltlose Abnahme schließen im Fall die Rechte nach § 634 Nr. 1–3 aus. | 1/1 |
| Q-V-04 | Sofortiger Rücktritt und Zusatzberechnung gesperrt. Ersatzverlangen und Übergabe fünf mangelfreier Winkel mit Rücknahme dokumentiert. | 2/2 |
| Q-V-05 | Besteller legt Art der Werk-Nacherfüllung nicht fest. Werkstatt erfasst Nachbesserung und technischen Test getrennt von Bestellerabnahme. | 2/2 |
| Q-V-06 | Vorzeitiger Rücktritt und voreilige Erstattungszahlung gesperrt. Erfolgloser Fristablauf am 13.02., Zugang und Vorbereitung der Rückgewähr ohne Zahlung. | 2/2 |

Gegenangebot und verspätete Annahme in contract-case.html sind in CP-0803/0804 unabhängig belegt.

## O3 – Zahlung, Mahnung, Streit, Ausfall

Route quality-dispute.html. Je Fall die verfügbaren beleggebundenen Aktionen in angezeigter Reihenfolge ausführen. Keine Konsolenfehler. Ausgang 120 € Forderung, 10.000 € Bank und Kosten 0 €.

| Fall | Beobachtete Referenz und Datum | Forderung | Bank | Kosten |
|---|---|---:|---:|---:|
| Pünktlich | ZA-401 / 01.02. | 0 € | 10.120 € | 0 € |
| Mahnung | MA-401 / 02.02. | 120 € | 10.000 € | 0 € |
| Streit | EI-401 / 02.02., KP-401 / 03.02. | 120 € | 9.991 € | 9 € |
| Ausfall | MA-401 / 02.02., AU-401 / 26.02. | 0 € | 10.000 € | 120 € |

Die Regression weist unter anderem zu frühes Datum und Fremdbeleg ab. Der Ausfall ist ein eigener belegter Übungsfall. Die 9 € entsprechen einer belegten externen Auszahlung.

## O4 – Sechs Fallpaare

Route legal-decisions.html. Bei Vertretung, Pause, Urlaub, Ruhezeit, Mehrarbeit und GmbH-Schuldner je ablehnen, zulässige Aktion und Wiederholung. Alle Wiederholungen zeigen „Diese Entscheidung ist bereits erfasst.“ Beobachtete Belege einmalig: FREI-501/SIG-B/501, FREI-701/PLAN-701, FREI-801/URL-801, FREI-901/PLAN-901, FREI-1001/PLAN-1001 und ZU-1101/AR-1101. Falsche Ruhezeit 10 statt 11 Stunden, zu hoher Durchschnitt und persönliche Schuldzuordnung wurden mit fachbezogenem Hinweis zurückgewiesen.

## O7 – Lernfragen

Route learning.html. Reihenfolge R01-G, S01-G, R03-A, S02-A, R05-T, R07-T, R08-G, S06-G, K01-A, K02-A, K03-T, K04-T. Richtige sichtbare Antworten B/C/D/A/C/B/B/D/B/C/A/D. Pro Karte wurde eine falsche und die richtige Antwort geprüft. Alle zwölf Fälle zeigen eigenes Feedback und öffneten den zugehörigen Beleg. Keine Konsolenfehler.

## O8 – Desktop-Rotation und endgültiger Gerätebeleg

Route quality-browser-check.html. Browserprüfung über zwei echte eingebettete Viewports, da die browserweite Override-Angabe keine messbare Änderung in den Testtabs ergab. Im Hochformat wurden Werkvertrag bis AB-R02-01 und AR-R02-01 sowie Umsatzsteuerfall bis 9.962,00 € Bank und KR-501 −3,80 € ausgeführt. Nach Umschalten ins Querformat blieben beide Belege erreichbar und unverändert. Tatsächliche Innenmaße beider Dokumente 766×1022 und 1022×766, Scrollbreiten 751 und 1007 ohne horizontale Überbreite. Physisches Paket V5-O8-CP0806, SHA-256 51D3469AB77B72C59318F3795B3ADD3FDFE7B6F72197B33F05AE95B9B97A0014. iPhone/iPad in beiden Ausrichtungen angefragt und noch nicht bewertet.

## Prüfsummen der Browserdateien

- case-save.mjs 5CDDD7A33D157D326D5562198A88CF6EEDB722E88BD55536BA3364CCAB0FA5A5
- contract-case-ui.mjs 529161A174EF9569BAA34BF652245B7E4026DF32D81DCD3219299E01A533B17F
- contract-case.html 906904D121AD67CFC2FCBA1115FB07C190B4810B848453A0742122775FF64055
- contract-case.mjs 85BB4AE827BFF4A978BD27934A3434C783523FCEB52278F2234F0913EDC29DA4
- contract-vat-session.mjs 882936B3A18BFEBD9252B8E56A1E3632AB559D8D640AC536B0D5B93C364657B7
- index.html 2CF1325A29BF4F45536659F2AB6CFE573F40EC5950AF9B3EE120AC3868D9CA19
- learning-cases.mjs 2BAEFA5D597BA15A0E7E52ECC0F212A2FE1B4D3D3C01C8DA787121790870DAF2
- learning-data.mjs F143BADFEA4A668C16B5CDC8162E4800EB384B52B4F0712E1C4F4BE7738C6351
- learning.html 03095E98B3922E2DC38D8585F7C4262F7C2D8AA21231B04FA068E9EE61A0BCD2
- legal-case-session.mjs 0DD372095377C17601C850BDE78E2C419BC4037BDB211538ADA6A07B7F484AED
- legal-decisions-ui.mjs BDA9DCC93F80F4407F53B3AB760C4B27C8BCA8A04054B90927EDF49FF69529B2
- legal-decisions.html ED3D2BD27AEB5309D9EB5B5BDBA6AE6854F86144C21D4E0580E4968EA0D4E828
- legal-decisions.mjs 1B0E0F366E7EB2947864FA13452DB9638941567ABECC724D893BCD803AB3F501
- quality-browser-check.html 38883426F47DAECB220A35C158444FEF7A02B3028B1B8B82EE5D72AB9931D3CF
- quality-contract-ui.mjs 4C67A47E57E60A8FA5D866D4073F63A1011DF67296F8F67D4F0B381972CDE8B9
- quality-contract.html 5F786052193F68CE463A828E242334AA5B2FC17057E5E38392FBDB6332712D7D
- quality-contract.mjs B4927A5A845D75AE925250A233574161FA3E5A2A1E31571CB9C21F977E0E3D8D
- quality-dispute.html F06794AFA4A279A0F1B986C8EFFB886237407E8D13B8F2145B68B045715A728E
- quality-dispute.mjs AF0C3D607515D5E2BC899CEDCC52D9C35389FE292471E2528EFDA6D8DCFE11BE
- quality-rate-change-ui.mjs 0B488B1CF93EC5F30B513FC0E3AF152AD160251D5E225FAAB989710CCB861622
- quality-rate-change.html FFDE9AB4759250FB95F2BD7720E3292BE6CC801973EDC2A0C4AAAAC45BCBA520
- quality-rate-change.mjs A592E8B44494AA0DCA55D1A295C6030D932B7E98405CCAE99C85528C9DB11871
- quality-tax-compare-ui.mjs D736959E90BC46311C6964139CF4EF6605D99B0030107752250DE5DBEF17C5F7
- quality-tax-compare.html 674E85DDAD258CF6D933C5AD76ADCDE7439E0ECBC4F561AC4768E670E8E2CB9A
- quality-tax-compare.mjs ACC49961C228448BDAE5CFEB143D254579FE3936A71CC1DFE36897C08FC4FE3D
- quality-vat-ui.mjs 38AF7EC01E0F3FA00519AC63C8D1816218AABAEE70D28E27997B4BEC2DC24FF7
- quality-vat.html 980B273653DAC81F840C490453571F028D4DD4F2E91E0074CE00C08EF66FD69D
- quality-vat.mjs FC022BDF51C8C219F7E08B43FD45EE88C9CC3DF1C7BF08CC0900218B750C6DD3
- tax-basics-ui.mjs 54D052A799337359512C30BD142004F07E39022C4433C5B4622941BCC36AE46C
- tax-basics.html 1533DAABDB89CEBBD0EF43D876DDA14DCBBC598AFD48A763380D0C96A274329C
- tax-basics.mjs FEFA89DFCA94229A7585FD9E7A149C8186CC1EFFF5C91027833AA0CF2B676AB2
- vat-case-session.mjs E785E78BED01DE73B64A195B72B86776762BD70713BE478FA370C238AD4CF5D3
- vat-case-ui.mjs 823D4B65847DEEFA95324406842C1BE76FA64BE31F7D2D898A961915A1CE46B5
- vat-case.html D5EB867C96C7CD103E64BBCA4E6468FD16A288AF4423931D17688A3C0E80DC58
- vat-case.mjs AB9DC3E9585F154262B932127B3B12B66FC268BF84C375FC6B41A3697AAC6A51
- run.css A5DAB2F6DDAFE0C031467019DCABF069319BC58FD94460625D8722F98FBFF580
- v4-run-save.js DC5252006F6305C50074FC56460534AEC3AC1E8FBEE227A41A7C563651E2EFB5

## O6 – Vergleichspaare

Route quality-tax-compare.html. A01 hat je Paar die richtige und die falsche Aussage angeklickt. Der Hinweis führt beim verspäteten Eingangsbeleg zu § 15, beim Ausgangsrechnungsdatum zu § 13 und bei wirksamer Entgeltminderung zu § 17 UStG. Sichtbare Endbank je Variantenpaar: 10.220,00 €, 10.220,00 €, 10.200,00 €. Der unabhängige A09-Fach- und Testabgleich gilt für alle drei Vergleichspaare.
