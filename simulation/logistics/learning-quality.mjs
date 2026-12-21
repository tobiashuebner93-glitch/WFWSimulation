import { learningTasks } from './learning.mjs';

const areas = {};
for (const [field, sample] of Object.entries({
  purchasing: 'V9-L01', stock: 'V9-L03', flow: 'V9-L05', method: 'V9-L08', law: 'V9-L10',
})) {
  areas[field] = learningTasks.find(item => item.id === sample).area;
}

export const qualityLearningProofs = {
  'V9Q-BEZUG': { title: 'Rechenbeispiel · Bezugskosten und verbleibende Ware', proof: 'q-purchasing', source: 'V9Q-PURCHASE',
    detail: 'Bedarf heute: 12 Stück. A: 12 × 9 € + 12 € Fracht = 120 €. B: mindestens 20 × 8 € = 160 €, Fracht enthalten. B benötigt 40 € mehr Liquidität und lagert 8 Stück im Einstandswert von 64 € ein.' },
  'V9Q-STRATEGIE': { title: 'Rechenbeispiel · Lieferstrategie mit Störkosten', proof: 'q-purchasing', source: 'V9Q-PURCHASE',
    detail: 'Gleicher Auftragsmix. Strategie A kostet 950 €, ist in 80 % der Fälle pünktlich und verursacht 600 € je Ausfall. Strategie B kostet 1.020 €, ist in 98 % der Fälle pünktlich und verursacht ebenfalls 600 € je Ausfall. Erwartete Gesamtkosten: A 1.070 €, B 1.032 €.' },
  'V9Q-NACHBESTELLUNG': { title: 'Rechenbeispiel · Bestandsposition und Meldebestand', proof: 'q-inventory', source: 'V9Q-ABC',
    detail: 'Terminierter Verbrauch während der Wiederbeschaffung 30, Sicherheitsbestand 10, Meldebestand 40 Stück. Physisch verwendbar 26, davon 9 für einen bereits separierten Bedarf gebunden. Fest erwarteter Eingang während der Wiederbeschaffungszeit 12. Bestandsposition 26 − 9 + 12 = 29 Stück. Der für die Schwelle verwendete künftige Verbrauch enthält die 9 gebundenen Stück nicht erneut.' },
  'V9Q-INVENTUR': { title: 'Rechenbeispiel · Differenz im Rohstofflager', proof: 'q-inventory', source: 'V9Q-ZONES',
    detail: 'Buchbestand 24 Stück, physisch bestätigt 21 Stück, davon 8 bereits reserviert. Untersuche offene Belege und dokumentiere die bestätigte Differenz von −3. Nach der Korrektur ergeben sich 13 freie Stück. Sperr- und Fertigware sind separat gezählt.' },
  'V9Q-ENGPASS': { title: 'Rechenbeispiel · Engpass vor und nach Umplanung', proof: 'q-production', source: 'V9Q-PRODUCTION',
    detail: 'Sechs Aufträge bei gleichbleibendem Mix. Zuschnitt: 220 von 180 verfügbaren Minuten. Prüfung: 150 von 180 Minuten. Mit 60 zusätzlichen Zuschnittminuten steigt dort die verfügbare Zeit auf 240. Die relative Auslastung beträgt dann im Zuschnitt rund 92 %, in der Prüfung rund 83 %. Wenn 40 Prüfminuten aus einem Folgeauftrag hinzukommen, wird die Prüfung mit 190/180 Minuten zum überlasteten Schritt.' },
  'V9Q-SERVICE': { title: 'Rechenbeispiel · Servicegrad und Logistikkosten je Auftrag', proof: 'q-improvement', source: 'V9Q-MEASURES',
    detail: 'Gleiche sechs Aufträge. Ausgangslauf: 5 pünktlich, 600 € Logistikkosten. Folgelauf mit Express: 6 pünktlich, 660 €. Liefertreue steigt von 83⅓ % auf 100 %, Logistikkosten je Auftrag von 100 € auf 110 €. Zusatzkosten: 60 € pro zusätzlich pünktlichem Auftrag.' },
  'V9Q-GEGENLAUF': { title: 'Rechenbeispiel · Maßnahme nach Störprofil vergleichen', proof: 'q-improvement', source: 'V9Q-MEASURES',
    detail: 'Bei stabiler Versorgung spart ein Standard 40 Minuten in sechs Perioden. Bei Lieferausfällen spart er mit demselben Auftragsmix 10 Minuten. Jeweils wurde gegen einen Lauf ohne Standard, aber mit demselben Störprofil gemessen. Die Wirkung bleibt auch unter Störung positiv und fällt geringer aus.' },
  'V9Q-TRANSPORT': { title: 'Beispielbeleg · Sichtbarer Schaden bei Ablieferung', proof: 'q-shipping', source: 'V9Q-SHIPMENT',
    detail: 'Die äußere Beschädigung fällt bei der Ablieferung auf. Der Empfänger kennzeichnet Art und Stelle des Schadens spätestens dann gegenüber dem Frachtführer. Die Anzeige bei Ablieferung kann an die ausliefernde Person erfolgen. Ohne rechtzeitige Anzeige greift eine Vermutung unbeschädigter Ablieferung. Das entscheidet den Ersatzanspruch nicht abschließend.' },
};

function task(id, field, evidenceId, question, correct, choices) {
  return {
    id, area: areas[field], level: 'Transferwissen', question, correct, evidenceId,
    proof: qualityLearningProofs[evidenceId].proof,
    answers: choices.map(([label, feedback]) => ({ label, feedback })),
  };
}

export const qualityLearningTasks = [
  task('V9-Q01', 'purchasing', 'V9Q-BEZUG',
    'Für einen eiligen Bedarf von 12 Stück liegen zwei pünktliche Angebote vor. A verlangt 9 € je Stück und 12 € Fracht. B verlangt 8 € je Stück ohne Fracht bei mindestens 20 Stück. Es ist kein Folgeauftrag bestätigt. Welche Bewertung passt?', 1, [
      ['B benötigt für den heutigen Auftrag 96 € und ist damit günstiger.', '96 € sind 12 × 8 €. Bei B muss der Betrieb 20 Stück beziehen und sofort 160 € bereitstellen.'],
      ['A kostet insgesamt 120 €. Bei B sind 160 € und Platz für 8 überschüssige Stück einzuplanen.', 'Die Rechnung berücksichtigt Mindestmenge und Fracht. Ein gesicherter Folgeauftrag könnte die Bewertung der Mehrmenge verändern.'],
      ['Die Angebote sind gleich teuer, da der Stückpreisvorteil von B die Fracht von A ausgleicht.', 'Dieser Vergleich bewertet nur 12 Stück. Die Mindestmenge verändert den tatsächlichen Bezug und die Bindung.'],
    ]),
  task('V9-Q02', 'purchasing', 'V9Q-STRATEGIE',
    'Strategie A kostet zunächst 950 € und fällt mit 20 % Wahrscheinlichkeit aus. Strategie B kostet 1.020 € und fällt mit 2 % aus. Ein Ausfall kostet zusätzlich 600 €. Welche Strategie ist nach diesem Modell günstiger?', 2, [
      ['A mit 950 €, da mögliche Ausfallkosten erst nach einem tatsächlichen Ausfall berücksichtigt werden.', 'Die Buchung kommt erst beim Eintritt. Für die vorbeugende Entscheidung verwendet die Werkstatt modellierte Erwartungswerte.'],
      ['A mit 1.070 €, da bei B bei Ausfall die vollständigen 600 € zum Grundpreis hinzukommen.', 'Für beide Strategien gilt dieselbe Rechnung. Der Ausfallbetrag wird mit der jeweiligen Wahrscheinlichkeit gewichtet.'],
      ['B mit 1.032 € gegenüber 1.070 € bei A. Die größere Terminsicherheit stützt diese Wahl zusätzlich.', 'Bei B kommen 2 % von 600 € hinzu. A trägt 20 % von 600 € als erwartete Ausfallkosten.'],
    ]),
  task('V9-Q03', 'stock', 'V9Q-NACHBESTELLUNG',
    'Der Meldebestand liegt bei 40 Stück. 26 Teile sind verwendbar, davon 9 bereits für einen Auftrag gebunden. 12 Teile treffen gesichert während der Wiederbeschaffungszeit ein. Welche Folgerung passt?', 0, [
      ['Die Bestandsposition liegt bei 29 Stück. Der Betrieb sollte eine Nachbestellung prüfen.', '26 − 9 + 12 = 29. Der Wert unterschreitet den Meldebestand. Der gebundene Bedarf wurde nur einmal abgezogen.'],
      ['Die Bestandsposition liegt bei 38 Stück, weil die Reservierung den physischen Bestand noch nicht verändert.', '38 setzt alle vorhandenen Teile als disponierbar an. 9 Stück sind bereits vergeben.'],
      ['Es sind nur 17 Stück relevant. Fest erwartete Eingänge bleiben bei der Disposition grundsätzlich außen vor.', 'Die 17 Stück sind heute frei. Für die Bestandsposition zählt der innerhalb des relevanten Zeitfensters gesicherte Zugang mit.'],
    ]),
  task('V9-Q04', 'stock', 'V9Q-INVENTUR',
    '24 Stück sind gebucht, 21 physisch bestätigt. Davon sind 8 für einen laufenden Auftrag reserviert. Welche dokumentierte Korrektur hält die Bestände nachvollziehbar?', 2, [
      ['Reservierung um 3 Stück senken, bis der gebuchte Bestand zur Zählung passt.', 'Das verschiebt die Auftragsbindung, ohne den physischen Unterschied als solchen zu erfassen.'],
      ['Nur die 13 freien Stück buchen und die 8 reservierten Teile später erneut hinzufügen.', 'Reservierte Teile bleiben physisch vorhanden. Die Korrektur soll Buchbestand und verfügbare Menge getrennt zeigen.'],
      ['Offene Bewegungen abgleichen, die bestätigte Differenz −3 buchen und die bestehende Reservierung beibehalten.', 'Der korrigierte verwendbare Bestand beträgt 21. Mit 8 reservierten bleiben 13 frei.'],
    ]),
  task('V9-Q05', 'flow', 'V9Q-ENGPASS',
    'Zuschnitt benötigt 220 von 180 Minuten, Prüfung 150 von 180 Minuten. Nach 60 zusätzlichen Zuschnittminuten kommen 40 Prüfminuten für einen Folgeauftrag hinzu. Wo liegt dann die Fertigungsgrenze?', 1, [
      ['Weiter im Zuschnitt, weil dessen Gesamtbedarf von 220 Minuten höher ist.', '220 von 240 Minuten passen nach der Umplanung. Für einen Engpass zählt das Verhältnis zur verfügbaren Zeit.'],
      ['In der Prüfung, die jetzt 190 von 180 Minuten benötigt.', 'Die vorgelagerte Arbeit passt. Die Prüfung überschreitet ihre verfügbare Kapazität um 10 Minuten.'],
      ['Es gibt keinen Engpass, weil beide Bereiche zusammen noch freie Minuten haben.', 'Unterschiedliche Arbeitsgänge lassen sich ohne bestätigte personelle oder technische Austauschbarkeit nicht addieren.'],
    ]),
  task('V9-Q06', 'method', 'V9Q-SERVICE',
    'Ausgangslauf: 5 von 6 Aufträgen pünktlich bei 600 € Logistikkosten. Mit Express: 6 von 6 bei 660 €. Was ergibt der Vergleich?', 2, [
      ['10 € Mehrkosten pro zusätzlich pünktlichem Auftrag.', '10 € sind die Mehrkosten im Durchschnitt je Auftrag. Es wurde nur ein weiterer Auftrag pünktlich.'],
      ['60 € Mehrkosten pro Auftrag bei 16⅔ Prozentpunkten höherer Liefertreue.', '60 € ist der Gesamtanstieg. Die Kosten je Auftrag steigen von 100 € auf 110 €.'],
      ['60 € pro zusätzlich pünktlichem Auftrag. Die Kosten je Auftrag steigen um 10 €.', 'Die Liefertreue steigt zugleich von 83⅓ % auf 100 %. Ob sich die Mehrkosten lohnen, hängt von der Lieferzusage und der Wirkung der Verspätung ab.'],
    ]),
  task('V9-Q07', 'method', 'V9Q-GEGENLAUF',
    'Die Standardisierung spart im stabilen Fall 40 Minuten, im Störfall 10 Minuten, jeweils gegen dieselbe Ausgangslage des Szenarios. Worauf stützt du die Entscheidung?', 0, [
      ['Für jedes Störprofil die gemessene Wirkung gegen dessen eigene Basis und die Umsetzungskosten prüfen.', 'Beide Einsparungen sind belastbar unter ihren jeweiligen Bedingungen. Das Störprofil verändert die Stärke der Wirkung.'],
      ['Die Wirkung mit 50 Minuten Einsparung pro Durchlauf ansetzen.', 'Die 40 und 10 Minuten stammen aus alternativen Läufen. Sie werden bei einem einzelnen Lauf nicht zusammen wirksam.'],
      ['Die Maßnahme wegen unterschiedlicher Ergebnisse als wirkungslos einstufen.', 'Unterschiedliche Effekte unter verschiedenen Versorgungslagen schließen eine Verbesserung in beiden Fällen nicht aus.'],
    ]),
  task('V9-Q08', 'law', 'V9Q-TRANSPORT',
    'Bei der Ablieferung eines innerdeutschen Frachtauftrags ist ein Gehäuse außen sichtbar beschädigt. Wie sichert der Empfänger den Transportbezug?', 1, [
      ['Eine interne Sperre genügt, solange die Werkstatt den Schaden fotografiert.', 'Fotos helfen der Beweissicherung. Sie ersetzen die hinreichend deutliche Anzeige an den Frachtführer bei Ablieferung nicht.'],
      ['Den Schaden bei Ablieferung deutlich gegenüber der ausliefernden Person anzeigen und Zustand dokumentieren.', 'Die Anzeige bei Ablieferung kann an die ausliefernde Person erfolgen. Sie wirkt der Vermutung unbeschädigter Ablieferung entgegen.'],
      ['Binnen sieben Tagen informieren, weil die Frist für sichtbare und verdeckte Schäden gleich ist.', 'Die Siebentagesregel betrifft äußerlich nicht erkennbare Schäden. Ein sichtbarer Schaden soll spätestens bei Ablieferung angezeigt werden.'],
    ]),
];

const chain = {
  count: {
    prompt: 'Für sechs Aufträge steht ein Engpasslauf an. Dein Inventurbeleg zeigt 21 statt 24 Stahlteile, 8 sind reserviert. Wie legst du den verfügbaren Bestand fest?',
    evidenceId: 'V9Q-INVENTUR',
    options: [
      ['quality-count', 'Die bestätigte Differenz belegen und 13 freie Stück disponieren', 'Die Korrektur folgt der physischen Zählung. Die Reservierung bleibt dem Auftrag zugeordnet.', 'prioritize'],
      ['quality-count-book', 'Mit den gebuchten 24 Stück weiterplanen', 'Der Plan würde 3 Teile verwenden, deren physischer Bestand nicht nachgewiesen ist.'],
    ],
  },
  prioritize: {
    prompt: 'Der Zuschnitt kann zusätzliche Minuten erhalten. Alternativ lässt sich ein terminrelevantes fertiges Los per Express versenden. Welche begründete Reaktion vergleichst du?',
    evidenceId: 'V9Q-ENGPASS',
    options: [
      ['quality-shop', 'Zuschnitt entlasten und die Prüfung auf Folgeengpässe kontrollieren', 'Mehr Zuschnittzeit hilft nur, solange der nächste Arbeitsgang den zusätzlichen Durchsatz aufnehmen kann.', 'secondary'],
      ['quality-freight', 'Express auf das fertige, terminrelevante Los begrenzen und Kosten gegen Service abwägen', 'Die Eilsendung schützt die Zusage für passende Fertigware. Andere Aufträge bleiben im regulären Vergleich.', 'benefit'],
      ['quality-blanket', 'Alle sechs Aufträge gleichermaßen priorisieren und dieselben Minuten mehrfach einplanen', 'Dasselbe Zeitfenster steht nur einmal zur Verfügung. Bedarfe müssen über eine belegte Reihenfolge koordiniert werden.'],
    ],
  },
  secondary: {
    prompt: 'Nach Entlastung des Zuschnitts erhält die Prüfung einen weiteren Auftrag. Welche Kontrolle hält den Lieferplan belastbar?',
    evidenceId: 'V9Q-ENGPASS',
    options: [
      ['quality-check', '190 benötigte Prüfminuten mit 180 verfügbaren Minuten vergleichen und die neue Reihenfolge prüfen', 'Die Prüfung ist der neue Engpass. Die Kapazitätswirkung lässt sich im Folgeplan kontrollieren.', 'done'],
      ['quality-check-old', 'Nur den Zeitgewinn beim Zuschnitt berichten', 'Die zusätzliche Auslastung der Prüfung fehlt in dieser Kontrolle. Der Auftragsfluss kann trotzdem stocken.'],
    ],
  },
  benefit: {
    prompt: 'Im Express-Gegenlauf steigt die Liefertreue von fünf auf sechs pünktliche Aufträge. Welche Folgemessung ist für dieselben sechs Aufträge brauchbar?',
    evidenceId: 'V9Q-SERVICE',
    options: [
      ['quality-check-service', 'Den einen zusätzlichen pünktlichen Auftrag mit 60 € Mehrkosten und die Kosten je Auftrag berichten', 'So sind Serviceverbesserung und zusätzliche Logistikkosten in derselben Bezugsgröße nachvollziehbar.', 'done'],
      ['quality-check-count', 'Nur die Zahl der abgegangenen Sendungen als Servicekennzahl verwenden', 'Der Warenausgang bestätigt keine pünktliche Zustellung beim Empfänger.'],
    ],
  },
};

export function projectQualityLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  let started = false;
  let step = 'count';
  const tried = new Set();
  for (const id of events) {
    if (!started && id === 'start-quality') {
      started = true;
      continue;
    }
    const scene = chain[step];
    const option = scene?.options.find(([key]) => key === id);
    if (!started || !option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, label, detail, next] = option;
    evidence.push({
      id, title: label, detail, proof: qualityLearningProofs[scene.evidenceId].proof,
      evidenceId: scene.evidenceId, correct: Boolean(next),
    });
    tried.add(id);
    if (next) step = next;
  }
  const scene = chain[step];
  return {
    title: 'Von der Inventurdifferenz zur Lieferzusage',
    summary: [!started ? 'Kläre den Bestand, wähle eine Maßnahme und belege ihre Wirkung.' :
      scene?.prompt ?? 'Die Werkstatt hat Bestandskorrektur, Entscheidung und Folgemessung begründet.'],
    actions: !started ? [{ id: 'start-quality', label: 'Vertiefungsfall starten' }] :
      (scene?.options ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence,
    complete: step === 'done',
  };
}
