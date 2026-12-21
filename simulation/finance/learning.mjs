const areas = { investment: 'Investitionsplanung', finance: 'Finanzplanung', funding: 'Finanzierungsarten',
  bab: 'Kosten- und Leistungsrechnung', control: 'Controlling' };

function task(id, proof, level, question, answers, correct) {
  return { id, proof, area: areas[proof], level, question, answers: answers.map(([label, feedback]) => ({ label, feedback })), correct };
}
export const learningTasks = [
  task('I1', 'investment', 'Aufbauwissen', 'Warum muss der Kostenvergleich dieselbe Auftragsmenge verwenden?', [
    ['Kosten je Alternative bei gleicher Leistung vergleichen.', 'Die abweichenden Kosten stammen dann aus der Maschinenauswahl und nicht aus unterschiedlichen Mengen.'],
    ['Alle Alternativen jeweils voll auslasten.', 'Dann verändert sich die Vergleichsleistung und niedrigere Stückkosten können einen Mehrabsatz voraussetzen.'],
    ['Die Anschaffungspreise vergleichen und die Mengen weglassen.', 'So fehlen variable Kosten, Fixkosten und die Fähigkeit, den Auftrag zu erfüllen.'],
  ], 0),
  task('I2', 'investment', 'Transferwissen', 'Der Auftrag verlangt mehr Stück, als die bestehende Werkbank liefern kann. Ihr rechnerischer Kapitalwert bleibt positiv. Was folgt daraus?', [
    ['Werkbank wählen und den ursprünglich versprochenen Termin halten.', 'Der positive Rechenwert beseitigt die reale Kapazitätsgrenze nicht.'],
    ['Erst die machbaren Alternativen vergleichen oder Menge und Liefertermin neu vereinbaren.', 'Damit bewertet der Kapitalwert realisierbare Zahlungsüberschüsse statt eines unerfüllbaren Auftrags.'],
    ['Den Kalkulationszins senken, bis der Wert der Werkbank weiter steigt.', 'Der Zinssatz verschiebt die Bewertung, aber keinen Fertigungstermin.'],
  ], 1),
  task('F1', 'finance', 'Grundwissen', 'Welcher Zeitpunkt ist im Liquiditätsplan für einen Kundeneingang relevant?', [
    ['Der Tag der Auftragsannahme.', 'Eine Zusage verbessert den Bankbestand noch nicht.'],
    ['Der Tag, an dem die Rechnung erstellt wird.', 'Die Rechnung begründet eine Forderung. Eine spätere Zahlung hält das Geld bis dahin gebunden.'],
    ['Der erwartete Eingang auf dem Bankkonto.', 'Bis zu diesem Datum muss der Betrieb die Zeit zwischen Zahlung und Kosten überbrücken.'],
  ], 2),
  task('F2', 'finance', 'Transferwissen', 'Der Betrieb erzielt im Januar Gewinn, im Stressfall fällt die Bank unter die Reserve. Wie begründest du beides?', [
    ['Die Rechnung wird als Erlös erfasst, während die Zahlung später eingeht als Material- und Ratenzahlungen.', 'Die offene Forderung erklärt einen Teil des Unterschieds zwischen Ergebnis und Bank.'],
    ['Die Kreditrate gehört vollständig in die Gewinnrechnung.', 'Nur der Zins ist Aufwand. Die Tilgung mindert Bank und Darlehensrest.'],
    ['Der Maschinenkauf ist in voller Höhe Januarkosten.', 'Die Bank sinkt beim Kauf. Der Wertverzehr trifft das Ergebnis periodisch über Abschreibung.'],
  ], 0),
  task('D1', 'funding', 'Grundwissen', 'Was macht eine Darlehensrate mit Bank und Darlehensschuld?', [
    ['Nur die Zinsen mindern die Darlehensschuld.', 'Zinsen vergüten die Finanzierung und sind Aufwand.'],
    ['Die volle Rate mindert die Bank. Nur die Tilgung mindert die Schuld.', 'Der Ratenbeleg enthält beide Teile, sodass sich Restschuld und Bank abgleichen lassen.'],
    ['Die volle Rate mindert die Schuld. Der Bankstand ändert sich erst am Jahresende.', 'Der Bankabfluss entsteht zum Zahlungstermin und enthält auch Zinsen.'],
  ], 1),
  task('D2', 'funding', 'Transferwissen', 'Eine Leasingalternative hat eine niedrigere Sofortzahlung als der Kauf. Welche Prüfung ist anschließend relevant?', [
    ['Leasing wählen, denn die niedrige Sofortzahlung belegt niedrigere Gesamtkosten.', 'Spätere Raten können den Liquiditätsvorteil aufzehren.'],
    ['Leasing ausscheiden, weil keine Darlehenssumme angezeigt wird.', 'Eine Leasingrate bindet Liquidität auch ohne separat ausgezahlten Kredit.'],
    ['Zahlungsreihe, Vertragsdauer und Leistung auf gleichem Horizont prüfen.', 'So wird sichtbar, ob Reserve und Leistung über den gesamten Zeitraum tragfähig sind.'],
  ], 2),
  task('K1', 'bab', 'Aufbauwissen', 'Die Werkstattkosten werden nach Maschinenzeitanteilen verteilt. Was bewirkt ein größerer Anteil für Winkel bei gleichem Pool?', [
    ['Dem Auftrag Winkel wird mehr zugerechnet, der Pool bleibt gleich.', 'Ein geänderter Schlüssel verschiebt die Zurechnung zwischen den Aufträgen.'],
    ['Der Pool erhöht sich im gleichen Verhältnis.', 'Eine geänderte Zurechnung erzeugt keine neue Aufwandsbuchung.'],
    ['Die direkten Materialkosten der Winkel sinken.', 'Direktes Material wird dem Auftrag unabhängig vom Gemeinkostenschlüssel belastet.'],
  ], 0),
  task('K2', 'bab', 'Transferwissen', 'Die Vollkosten eines Auftrags sind hoch, sein Deckungsbeitrag positiv. Was hilft bei der kurzfristigen Entscheidung?', [
    ['Den Auftrag wegen der Fixkostenzurechnung ablehnen.', 'Ein Teil der Fixkosten bleibt ohne den Auftrag bestehen.'],
    ['Deckungsbeitrag, freie Kapazität und vermeidbare Kosten gemeinsam prüfen.', 'Bei freier Kapazität kann der Auftrag zur Fixkostendeckung beitragen. Ein Engpass kann eine bessere Alternative verdrängen.'],
    ['Den Auftrag unabhängig von der verfügbaren Kapazität annehmen.', 'Die verdrängte Kapazität kann einen höheren Deckungsbeitrag kosten.'],
  ], 1),
  task('C1', 'control', 'Aufbauwissen', 'Welche Vergleichsbasis zeigt die Wirkung eines gesenkten Werkstattverbrauchs?', [
    ['Vormonat mit anderem Auftragsmix.', 'Andere Mengen können die beobachtete Abweichung verursachen.'],
    ['Zielwert ohne Ist-Belege.', 'Das Ziel beschreibt die Erwartungen. Ohne Ist-Beleg bleibt die tatsächliche Einsparung offen.'],
    ['Derselbe Monat und Auftragsmix mit und ohne ausgeführte Maßnahme.', 'Die Differenz zwischen den Vergleichsläufen lässt sich dem geänderten Verbrauch zuordnen.'],
  ], 2),
  task('C2', 'control', 'Transferwissen', 'Die Maßnahme wird nach Januar zum Februar beschlossen. Wo muss die Einsparung sichtbar werden?', [
    ['Im Februar erstmals am Werkstattbeleg und seiner Wirkung auf Bank und Ergebnis.', 'Der Januar bleibt als geschlossene Vergleichsbasis erhalten.'],
    ['Gleich im Januar, weil in diesem Monat die Idee entstand.', 'Die Planung allein hat den Verbrauch des vergangenen Monats nicht verändert.'],
    ['Nur in der Auslastung.', 'Bei unveränderter Auftragsmenge kann sich der Verbrauch und damit der Deckungsbeitrag trotzdem ändern.'],
  ], 0),
];

const steps = [
  { title: 'Kapazität beurteilen', proof: 'investment', question: 'Erwartete Großaufträge überschreiten die Werkbank-Kapazität. Was prüfst du zuerst?',
    right: 'Machbare Maschinen bei gleichem Bedarf vergleichen', wrong: 'Anschaffungspreis allein vergleichen', detail: 'Ein gleicher Leistungsumfang macht die Alternativen vergleichbar.' },
  { title: 'Liquidität prüfen', proof: 'finance', question: 'Der Vergleich zeigt Gewinn, ein Kunde wird später zahlen. Was prüfst du?',
    right: 'Zeitpunkt und Höhe der Lücke im Zahlungsplan ermitteln', wrong: 'Aus dem Gewinn auf ausreichende Bankmittel schließen', detail: 'Der zeitliche Abstand zwischen Aufwand und Kundeneingang bindet Kapital.' },
  { title: 'Finanzierung entscheiden', proof: 'funding', question: 'Die Reserve wird im Stressfall unterschritten. Wozu verpflichtest du den Betrieb?',
    right: 'Verpflichtung erst nach gesicherter Finanzierung eingehen', wrong: 'Kauf beauftragen und anschließend Finanzierung suchen', detail: 'Der Ratenplan und die Zahlungsfälligkeiten müssen die Lücke vor Auftragserteilung abdecken.' },
];
export function projectLearning(events) {
  const title = 'Vom Maschinenbedarf zur Finanzierung';
  const evidence = [];
  let started = false;
  let index = 0;
  let tried = false;
  for (const id of events) {
    if (!started && id === 'start') { started = true; continue; }
    const step = steps[index];
    if (!started || !step || !['approve-' + index, 'reject-' + index].includes(id) ||
        (id === 'reject-' + index && tried)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const correct = id.startsWith('approve-');
    evidence.push({ id, title: step.title, detail: (correct ? 'Richtig. ' : 'Prüfe den Fallbeleg. ') + step.detail, proof: step.proof });
    if (correct) { index++; tried = false; } else tried = true;
  }
  const step = steps[index];
  const actions = !started ? [{ id: 'start', label: 'Fallentscheidung starten' }] : step ? [
    { id: 'approve-' + index, label: step.right }, ...(!tried ? [{ id: 'reject-' + index, label: step.wrong }] : []),
  ] : [];
  return { title, summary: [!started ? 'Entscheide über Kapazität, Liquidität und Finanzierung.' :
    step?.question ?? 'Die Werkstatt hat die Entscheidung vollständig begründet.'], actions, evidence, complete: !step };
}
