import { learningTasks } from './learning.mjs';

const areas = Object.fromEntries(learningTasks.map(item => [item.proof, item.area]));

function task(id, field, example, level, question, correct, choices) {
  return {
    id, proof: 'quality-' + field, example, area: areas[field], level, question, correct,
    answers: choices.map(([label, feedback]) => ({ label, feedback })),
  };
}

export const qualityLearningTasks = [
  task('V8-QI1', 'investment', 'duration', 'Transferwissen',
    'Zwei Anlagen können je Monat dieselbe Auftragsmenge bearbeiten. Eine hält vier, die andere sechs Jahre. Beide könnten nach ihrem Ablauf wiederbeschafft werden. Wie vergleichst du den wirtschaftlichen Vorteil je Nutzungsjahr?', 1, [
      ['Durchschnittlicher Jahresgewinn auf Basis des jeweiligen Kaufpreises', 'Ein Gewinnvergleich kann sinnvoll sein, bewertet hier aber weder den Zeitwert der Zahlungen noch den Restwert vollständig.'],
      ['Kapitalwerte unter den gleichen Wiederbeschaffungsannahmen als äquivalente Jahreswerte ausdrücken', 'Der Jahreswert berücksichtigt Nutzungsdauer, Zahlungszeitpunkte und Zins. Der Vergleich gilt, solange Leistung und Wiederbeschaffungsannahmen tragfähig sind.'],
      ['Kapitalwert durch die Zahl der Nutzungsjahre teilen', 'Die einfache Division berücksichtigt bei positivem Zins nicht, dass die jährlichen Gegenwerte unterschiedlich lange gebunden sind.'],
    ]),
  task('V8-QI2', 'investment', 'sensitivity', 'Transferwissen',
    'Die große Maschine hat hohe Fixkosten und geringe Kosten je zusätzlichem Stück. Unterhalb einer bestimmten Absatzmenge liegt die kleinere Maschine vorn. Wie nutzt du diesen Rangwechsel?', 2, [
      ['Die große Maschine im Absatz-Chancenfall auswählen und im Basisfall dieselbe Auslastung unterstellen', 'Eine hohe erwartete Auslastung muss durch Aufträge oder eine belastbare Absatzplanung belegt sein.'],
      ['Den Schnittpunkt der Anschaffungspreise bestimmen', 'Die Anschaffungspreise verändern sich in diesem Fall nicht mit der Menge. Material, Leistung und laufende Kosten bestimmen den Mengenvergleich mit.'],
      ['Die Menge suchen, bei der beide Varianten denselben Vergleichswert haben, und die machbaren Mengen beiderseits prüfen', 'Die Schwelle macht sichtbar, unter welchen Absatz- und Kapazitätsannahmen eine Alternative vorteilhaft ist.'],
    ]),
  task('V8-QF1', 'finance', 'stress', 'Transferwissen',
    'Der Kunde verschiebt seine Zahlung von März auf April, die Lieferantenrechnung bleibt im März fällig. Der Jahreszufluss ist unverändert. Welche Änderung muss im rollierenden Plan sichtbar werden?', 0, [
      ['März verliert den Eingang und April erhält ihn. Die Reservelücke je Monat wird neu geprüft.', 'Die unveränderte Jahressumme kann eine vorübergehende Unterdeckung nicht verhindern.'],
      ['Der Eingang bleibt im März, für April wird nur die Qualität des Kunden schlechter bewertet.', 'Die erwartete Verspätung wirkt auf die Bank und muss in der zeitlichen Planung berücksichtigt werden.'],
      ['In beiden Monaten wird je die Hälfte als Zufluss angesetzt.', 'Ohne vereinbarte Teilzahlung ergibt diese Verteilung einen fiktiven Bankzufluss im März.'],
    ]),
  task('V8-QF2', 'finance', 'revision', 'Transferwissen',
    'Im Stressplan sinkt die Monatsendbank im April auf 2.800 € bei einer Mindestreserve von 4.000 €. Im Mai liegt sie wieder darüber. Was muss eine Maßnahme mindestens leisten?', 1, [
      ['4.000 € finanzieren, damit die Reserve vollständig neu aufgebaut wird.', '2.800 € sind bereits erwartet. Die Lücke am Monatsende beträgt 1.200 €. Fälligkeiten innerhalb des Monats sind zusätzlich zu prüfen.'],
      ['Mindestens 1.200 € bis zum April-Engpass wirksam bereitstellen und danach den gesamten Zahlungsplan neu prüfen.', 'So wird die sichtbare Monatslücke geschlossen. Die Nachprüfung zeigt, ob beispielsweise Rückzahlungen eine neue Lücke erzeugen.'],
      ['Im Mai 1.200 € bereitstellen, weil die Planperiode dort wieder über der Reserve liegt.', 'Ein Mittelzufluss im Mai kann den bereits im April eintretenden Reserveverstoß nicht verhindern.'],
    ]),
  task('V8-QD1', 'funding', 'comparison', 'Aufbauwissen',
    'Die Werkstatt kann eigene Mittel einsetzen, indem sie die geplante Lageraufstockung reduziert. Was ist im Finanzierungsvergleich zu berücksichtigen?', 2, [
      ['Nur die Änderung des Jahresgewinns, weil eigenes Kapital keine Auszahlungen auslöst.', 'Die verringerte Kapitalbindung wirkt auf die Bank. Ein eventuell höheres Lieferrisiko kann zusätzlich das Ergebnis belasten.'],
      ['Den gesamten bestehenden Lagerwert sofort als Zahlungseingang ansetzen.', 'Ein Bestandswert ist noch kein Bankbestand. Die Mittel werden erst durch tatsächlich vermiedene Ausgaben oder Zahlungseingänge frei.'],
      ['Realen Zeitpunkt der Mittelentlastung und mögliche Folgen für Lieferfähigkeit und Beschaffung vergleichen.', 'Innenfinanzierung kann Fremdkapitalbedarf reduzieren. Fehlbestände oder spätere Ersatzkäufe können den Vorteil verringern.'],
    ]),
  task('V8-QD2', 'funding', 'repayment', 'Transferwissen',
    'Die Bank erlaubt eine Sondertilgung ohne Zusatzgebühr. Das Geld wäre verfügbar, die Reserve würde dadurch aber für einen Monat fast aufgebraucht. Welche Prüfung ist entscheidend?', 0, [
      ['Sofortigen Bankabfluss gegen niedrigere Restschuld und spätere Zinsersparnis stellen und die Reserve in allen betroffenen Monaten prüfen.', 'Die Tilgung entlastet den späteren Zinsaufwand. Die unmittelbare Bankbelastung kann trotzdem eine andere Zahlung gefährden.'],
      ['Die gesamte Sondertilgung als Aufwand erfassen, damit der Monatsgewinn vergleichbar bleibt.', 'Tilgung mindert Bank und Darlehensrest zum Zahlungstermin. Ihr Betrag ist kein Zinsaufwand.'],
      ['Nur den Jahresendbestand der Bank vergleichen, weil die Restschuld am Jahresende geringer wird.', 'Ein positiver Jahresendbestand kann eine frühere Liquiditätslücke überdecken.'],
    ]),
  task('V8-QK1', 'bab', 'flexible', 'Transferwissen',
    'Der Plan unterstellt 100 Maschinenstunden mit 12 € variablen Kosten je Stunde. Tatsächlich fallen für 80 Stunden 1.040 € variable Kosten an. Wie groß ist die Verbrauchsabweichung bei unverändertem Plansatz?', 1, [
      ['160 € günstig, denn 1.040 € liegen unter den 1.200 € des ursprünglichen Mengenplans.', 'Hier wird gegen die falsche Beschäftigung verglichen. Der geringere Einsatz von Stunden verdeckt die Mehrkosten im Ist.'],
      ['80 € ungünstig, denn für 80 Stunden wären 960 € variable Kosten vorgesehen.', 'Die flexible Sollgröße verwendet die tatsächliche Beschäftigung. 1.040 € Ist abzüglich 960 € Soll ergeben 80 € Mehrkosten.'],
      ['240 € günstig, denn 20 Stunden wurden nicht genutzt.', 'Die 240 € stammen aus der Mengenänderung zum ursprünglichen Plan. Die Verbrauchsabweichung vergleicht Istkosten mit dem flexiblen Soll.'],
    ]),
  task('V8-QK2', 'bab', 'contribution', 'Transferwissen',
    'Eine Produktlinie erwirtschaftet nach ihren variablen Kosten 4.000 €. Bei Aufgabe entfallen zusätzlich 1.500 € produktbezogene Fixkosten. Die allgemeinen Betriebskosten bleiben gleich. Wie verändert sich das Betriebsergebnis bei Aufgabe ohne Ersatzgeschäft?', 2, [
      ['Es steigt um 1.500 €, weil nur entfallende Fixkosten entscheidungsrelevant sind.', 'Die Einsparung ist relevant. Mit der Aufgabe entfällt aber zugleich der Beitrag nach variablen Kosten.'],
      ['Es sinkt um 4.000 €, weil der Deckungsbeitrag vollständig entfällt.', 'Die 4.000 € gehen verloren, die nachweislich entfallenden Produktfixkosten mindern den Nettoverlust.'],
      ['Es sinkt um 2.500 €, den Beitrag nach Abzug der entfallenden Produktfixkosten.', 'Die zweite Deckungsbeitragsstufe bildet diesen Effekt ab. Die weiterhin anfallenden Betriebskosten verändern den Differenzbetrag nicht.'],
    ]),
  task('V8-QC1', 'control', 'bridge', 'Transferwissen',
    'Geplant sind 100 Stück zu 20 €, tatsächlich sind es 90 zu 22 €. Du bewertest den Mengeneffekt zuerst zum Planpreis. Wie lässt sich die Umsatzabweichung von −20 € überleiten?', 0, [
      ['Mengeneffekt −200 € und Preiseffekt +180 € auf Istmenge.', 'Beide Effekte ergeben zusammen −20 €. Der Preiseffekt wird auf die nach der Mengenänderung verbliebenen 90 Stück angewandt.'],
      ['Mengeneffekt −200 € und Preiseffekt +200 € auf Planmenge.', 'Beide Effekte verwenden hier unterschiedliche Ausgangspunkte. Die kombinierte Änderung von Menge und Preis fehlt.'],
      ['Mengeneffekt −220 € und Preiseffekt +180 € auf Istmenge.', 'Diese Zuordnung verwendet den höheren Preis auch für die zehn weggefallenen Stücke. Die Summe misst dadurch eine zu große Abweichung.'],
    ]),
  task('V8-QC2', 'control', 'measures', 'Transferwissen',
    'Eine Preiserhöhung verbessert die Marge je Stück, verzögert aber bei schwacher Nachfrage den nächsten großen Auftrag. Der Bankpuffer ist knapp. Wie entscheidest du zwischen der Preiserhöhung und einer günstigeren Materialbeschaffung?', 1, [
      ['Die Variante mit dem höchsten Stückdeckungsbeitrag wählen und die Planmenge für beide unverändert lassen.', 'Das setzt voraus, dass die Maßnahmen den Absatz gleich beeinflussen. Im Fall ist der verzögerte Auftrag eine relevante Folge.'],
      ['Beide Maßnahmen mit belegten Preis-, Mengen- und Fälligkeitseffekten rechnen und Mindestbank sowie Ergebnis gemeinsam prüfen.', 'Der Vergleich macht sichtbar, ob Mehrmarge, Absatzrisiko und Zahlungszeitpunkt im eigenen Szenario zusammen tragfähig sind.'],
      ['Die Materialbeschaffung allein anhand der Angebotsquote auswählen.', 'Ein niedriger Einkaufspreis kann durch andere Liefer- oder Zahlungsbedingungen eine wirtschaftlich schwächere Alternative sein.'],
    ]),
];

const scenes = {
  options: {
    title: 'Ersatzinvestition bei unsicherer Auslastung',
    opening: 'options-value',
  },
  shortfall: {
    title: 'Liquiditätslücke bei positivem Auftragsergebnis',
    opening: 'shortfall-date',
  },
};

const steps = {
  'options-value': {
    title: 'Anlagen mit unterschiedlicher Laufzeit vergleichen',
    prompt: 'Zwei technisch geeignete Maschinen liefern die geforderte Menge. Ihre Nutzungsdauern unterscheiden sich. Welche Kennzahl hilft?',
    proof: 'quality-investment',
    example: 'duration',
    options: [
      ['opt-compare', 'Äquivalente Jahreswerte unter passenden Wiederbeschaffungsannahmen vergleichen', 'Die periodisierten Kapitalwerte machen die Laufzeit bei vergleichbarer Leistung bewertbar.', 'options-volume'],
      ['opt-price', 'Ausschließlich den Anschaffungspreis vergleichen', 'Frühe und späte Zahlungen, Restwerte und der Laufzeitunterschied fehlen im Vergleich.'],
    ],
  },
  'options-volume': {
    title: 'Mengenrisiko steuern',
    prompt: 'Die große Maschine lohnt sich oberhalb der Mengenschwelle. Die Basisprognose liegt darunter. Welchen vertretbaren Weg wählst du?',
    proof: 'quality-investment',
    example: 'sensitivity',
    options: [
      ['opt-compact', 'Kleinere Anlage als Basisvorschlag mit passender Kapazität weiterprüfen', 'So bleibt die Investition auf die belegte Basisnachfrage zugeschnitten.', 'options-compact-control'],
      ['opt-delay', 'Die Freigabe der größeren Anlage bis zum belegten Überschreiten der Schwelle zurückstellen', 'Die spätere Freigabe verhindert eine frühe Kapitalbindung und lässt die größere Variante als Option bestehen.', 'options-delay-control'],
      ['opt-max', 'Maximalauslastung der großen Anlage als Absatzprognose übernehmen', 'Die technische Leistungsgrenze ersetzt keine belastbaren Aufträge und würde das Absatzrisiko unterschätzen.'],
    ],
  },
  'options-compact-control': {
    title: 'Kleinere Anlage im Betrieb kontrollieren',
    prompt: 'Die kleine Maschine bleibt Vorzugsvariante. Welche Kennzahlen machen den Kontrolltermin aussagekräftig?',
    proof: 'quality-control',
    example: 'measures',
    options: [
      ['opt-control-compact', 'Lieferfähigkeit, Istminuten und Deckungsbeitrag gegen die vorab bestätigten Sollwerte prüfen', 'Die Werkstatt sieht, ob die kleine Maschine die zugesagten Mengen wirtschaftlich leisten kann.', 'done'],
      ['opt-control-purchase', 'Nur den Anschaffungspreis erneut vergleichen', 'Anschaffungskosten erklären die tatsächliche Abwicklung, Stückkosten und Lieferfähigkeit allein nicht.'],
    ],
  },
  'options-delay-control': {
    title: 'Freigabe der größeren Anlage prüfen',
    prompt: 'Die Investition wurde zurückgestellt. Wie entscheidest du am nächsten Prüfpunkt?',
    proof: 'quality-investment',
    example: 'sensitivity',
    options: [
      ['opt-control-delay', 'Bestätigte Mengen mit alter Schwelle, aktuellen Zahlungsreihen und Kapazitätsgrenzen abgleichen', 'Der Betrieb entscheidet erst dann neu, wenn aktualisierte Daten den zusätzlichen Kapitalbedarf stützen.', 'done'],
      ['opt-control-elapsed', 'Nach Ablauf der Wartezeit unabhängig von Nachfrage und Finanzierung bestellen', 'Eine reine Wartefrist schafft weder Nachfrage noch Finanzierung.'],
    ],
  },
  'shortfall-date': {
    title: 'Stressmonat erkennen',
    prompt: 'Eine Kundenzahlung trifft einen Monat später ein. Der Auftrag bleibt profitabel. Welchen Wert prüfst du als Erstes?',
    proof: 'quality-finance',
    example: 'stress',
    options: [
      ['gap-date', 'Monat und Höhe der Unterschreitung im Zahlungsplan ermitteln', 'Die Werkstatt kennt den frühesten Zeitpunkt und den Betrag der erforderlichen Entlastung.', 'shortfall-choose'],
      ['gap-profit', 'Die unveränderte Jahresmarge als Nachweis der Zahlungsfähigkeit verwenden', 'Die Jahresmarge zeigt keinen Bankbestand zum Fälligkeitstag.'],
    ],
  },
  'shortfall-choose': {
    title: 'Zwei Gegenmaßnahmen abwägen',
    prompt: 'Die Lücke ist bekannt. Eine Kreditlösung ist bei rechtzeitiger Zusage denkbar. Alternativ kann ein verhandelbarer Teil der Anschaffung verschoben werden. Was prüfst du für die Entscheidung?',
    proof: 'quality-funding',
    example: 'comparison',
    options: [
      ['gap-bridge', 'Kredit mit passendem Auszahlungstermin und tragbarem Kapitaldienst bewerten', 'Der Zufluss kann die Lücke schließen. Rückzahlung und Zinsen werden in den Folgeperioden geprüft.', 'shortfall-bridge-control'],
      ['gap-schedule', 'Mit dem Lieferanten einen späteren Termin aushandeln und die Lieferkapazität neu prüfen', 'Eine bestätigte Terminverschiebung kann Mittel schonen und gleichzeitig den Auftragsplan verändern.', 'shortfall-schedule-control'],
      ['gap-ignore', 'Die Fehlbeträge durch Kürzung der geplanten Abschreibung ausgleichen', 'Eine geringere Abschreibung erhöht den Bankbestand nicht.'],
    ],
  },
  'shortfall-bridge-control': {
    title: 'Kreditwirkung isolieren',
    prompt: 'Der Betrieb rechnet mit einer zugesagten Finanzierung. Wie zeigst du die Entlastung und die Kosten getrennt?',
    proof: 'quality-funding',
    example: 'repayment',
    options: [
      ['gap-bridge-control', 'Denselben Stressplan mit und ohne Kreditauszahlung rechnen. Tilgung und Zins getrennt verfolgen.', 'Bank, Restschuld und Aufwand lassen sich aus den expliziten Zahlungs- und Zinsbelegen erklären.', 'done'],
      ['gap-book-total', 'Zufluss als Umsatz und Rückzahlung vollständig als Monatsaufwand erfassen.', 'Die Kreditaufnahme ist kein betrieblicher Umsatzerlös. Tilgung verändert Bank und Schuld, nur Zinsen verändern das Ergebnis.'],
    ],
  },
  'shortfall-schedule-control': {
    title: 'Verschiebung im Folgemonat kontrollieren',
    prompt: 'Der Lieferant stimmt dem späteren Anschaffungstermin zu. Wie prüfst du die Tragfähigkeit der Änderung?',
    proof: 'quality-finance',
    example: 'revision',
    options: [
      ['gap-schedule-control', 'Neue Fälligkeiten, Folgeperioden und Auftragskapazität im gleichen Stressszenario prüfen.', 'So ist sichtbar, ob die Lücke geschlossen oder nur verlagert wird und ob der Lieferplan tragfähig bleibt.', 'done'],
      ['gap-only-now', 'Ausschließlich den Bankendbestand des ursprünglichen Engpassmonats prüfen.', 'Der neue Zahlungstermin und spätere Lieferzusagen fehlen bei der isolierten Betrachtung des ersten Monats.'],
    ],
  },
};

export function projectQualityLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const completed = [];
  const evidence = [];
  let active = null;
  let tried = false;
  for (const id of events) {
    if (!active && typeof id === 'string' && id.startsWith('open-')) {
      const scene = id.slice(5);
      if (!Object.hasOwn(scenes, scene) || completed.includes(scene)) {
        throw new Error('Diese Lernkette ist nicht verfügbar.');
      }
      active = { scene, step: scenes[scene].opening };
      continue;
    }
    const step = active && steps[active.step];
    const option = step?.options.find(([choice, , , next]) => choice === id && (next || !tried));
    if (!option) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, label, detail, next] = option;
    evidence.push({
      id, title: label, detail, proof: step.proof, example: step.example, correct: Boolean(next),
    });
    tried = !next;
    if (next === 'done') {
      completed.push(active.scene);
      active = null;
    } else if (next) {
      active.step = next;
    }
  }

  const step = active && steps[active.step];
  return {
    title: 'Entscheidungsketten für Investition und Finanzierung',
    summary: step ? [step.title, step.prompt] :
      completed.length === 2 ? ['Beide Entscheidungsketten sind mit den Fallbelegen abgeglichen.'] :
      ['Wähle einen Fall und begründe drei aufeinander aufbauende Entscheidungen.'],
    actions: step ?
      step.options.filter(([, , , next]) => next || !tried).map(([id, label]) => ({ id, label })) :
      Object.entries(scenes).filter(([id]) => !completed.includes(id))
        .map(([id, scene]) => ({ id: 'open-' + id, label: scene.title })),
    evidence,
    completed,
  };
}
