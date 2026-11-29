# A01 – T-0131 Werkstoffrezeptur abgesichert / CP-0592

Stand: 2026-11-11 · Adressat: A01 – MASTER_ORCHESTRATOR · Goal: MG-002 / SLG-002.2 · Ticket: T-0131 · Vorgänger: CP-0591 · Branch `main`, HEAD `63c4550ffe93b38d3c12461d792aca7662215371`.

## Delta

Die Produktvorschau zeigte beim Wechsel von Stahl zu Aluminium bisher die Stahl-Rezeptmenge unter Aluminium. Obwohl dies als nicht umgerechnet gekennzeichnet war, hätte der Submit-Handler die abweichende Material-ID mit der unveränderten Mengenbasis als Produktrezept gespeichert. Da keine Materialumrechnung, Ausbeute oder alternative Rezeptur als Fachannahme belegt ist, wurde keine Konversion erfunden.

Der UI-Vorschlag zeigt bei abweichendem Werkstoff nun statt einer falschen Zahl „Rezeptur offen“ und erklärt, dass das Team den Bedarf zunächst entwickeln muss. Der Submit-Handler verweigert ein Produktkonzept, solange der gewählte Werkstoff nicht dem vorgeschlagenen Archetyp-Rezeptwerkstoff entspricht. Die Fehlermeldung nennt den fehlenden Teamvorschlag und den derzeitigen Werkstoff. Erst eine künftig fachlich entwickelte und bestätigte Rezeptur darf die Sperre aufheben.

Das ist ein eng begrenzter Fail-closed-Schutz. Es implementiert noch keine Teamfunktion zur Ermittlung alternativer Rezepturen und keine Kosten-/Budgetprognose. T-0131 bleibt IN_PROGRESS.

## Review und Belege

- Regression: `prototype/v3-t0131-guided-product-regressions.mjs` prüft nun, dass die Aluminiumoption keine Stahlmenge erbt und die Submit-Strecke den ungeklärten Werkstoffwechsel blockiert.
- Browser: im lokalen V3-Lauf Aluminium gewählt. Die Teamvorschau zeigte die offene Rezeptur ohne Mengenwert. Nach Bestätigung des Vorschlags blockierte die Beauftragung mit der konkreten Erklärung. Es wurde kein Produkt im Testlauf gespeichert.
- Nach dem Fix bestanden die gezielten T-0129-/T-0130-/T-0131-/T-0132-/T-0133-Regressionen sowie T-0066-UI, Market, T-0112-Vertrag und T-0069-Run-UI. Syntaxprüfung PASS; `git diff --check` Exit 0, nur LF/CRLF-Hinweise.
- Der Modulgraph wurde mit 32 statischen Modulen aktualisiert; Graph-Token `sha256-aeb2485bdf42b79d15e7e31e291e88d713d30a878bcf52bca7422451d1c0cf1a`.
- iPhone/iPad-Paket Working Tree neu gebaut. HTML SHA-256 `0F19E75A76D6820C4AE59E3019ED5C60AD1B519A471A5CAF39E142A8B5864B5A`; ZIP SHA-256 `997A548B2CA424FF80768FC36B4151E842E23F3CA27B577F451833897693F51B`; Manifest SHA-256 `A5FDEB952F0A2C3C24D3AD59B217DF5585CB3BD179F596071D1BA41794DCFD84`. ZIP CRC PASS, vier Dateien. Das Paket ist nicht commit-/releasegebunden; responsiver Viewport und physische Geräte wurden nicht geprüft.

## Offen / Übergabe

T-0131 braucht weiterhin eine fachliche Erstellung und Bestätigung alternativer Werkstoffrezepte, nachvollziehbare Teamzeit-/Kosten-/Budgetwirkung, einen vollständigen visuellen Katalogverkaufspfad sowie A03/A06/A08/A09 und A12 Reviews. T-0129, T-0130, T-0132 und T-0133 bleiben gemäß CP-0591 ebenfalls offen. T-0134 bleibt BACKLOG für V7.

A02/A03 sollen eine managementgerechte Rezepturvorschlagsstrecke entwickeln, in der das Team einen neuen Werkstoffbedarf vorschlägt und der Spieler Managementvorgaben bestätigt, bevor das Produktkonzept übernommen wird. Keine Mengen- oder Kostensätze ohne Quelle/Szenarioannahme. A09 re-reviewed die aktualisierte Code-/Regressionsevidenz; A12 prüft UI soweit Browser verfügbar.

## Arbeitsstand

Vor dieser Fortschreibung war `main` auf `63c4550ffe93b38d3c12461d792aca7662215371`; Working Tree 77 Statuszeilen vor Codeänderung, 79 danach vor Dokumentationsfortschreibung. Alle bestehenden Änderungen blieben erhalten. CP-0591 wurde nicht verändert. Kein Commit/Push und keine Schema-, Hauptbuch- oder produktive Finanzmutation.
