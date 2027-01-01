const areas = {
  plan: 'Marketingplanung',
  mix: 'Marketinginstrumentarium und Marketing-Mix',
  sales: 'Vertriebsmanagement',
  global: 'Internationale Geschäftsbeziehungen und interkulturelle Kommunikation',
  law: 'Spezielle Rechtsaspekte',
};

function example(title, proof, detail) { return { title, proof, detail }; }
export const learningProofs = {
  'V10L-SEGMENT': example('Bedarf je Segment', 'planning', 'Ein lokaler Instandhalter benötigt Ersatz in zwei Tagen, ein Serienkunde gleichbleibende Qualität über zwölf Abrufe. Lieferzeit und Wiederholbarkeit sind unterschiedliche Kaufkriterien.'),
  'V10L-QUOTE': example('Vergleichbarer Anfragefunnel', 'planning', 'Test A: 24 qualifizierte Anfragen, 6 Aufträge. Test B: 12 qualifizierte Anfragen, 6 Aufträge. A: 6/24 = 25 %, B: 6/12 = 50 %. Die Zeiträume und Definitionen stimmen überein.'),
  'V10L-POSITION': example('Abgleich der vier Marketinginstrumente', 'mix', 'Produkt: dokumentierte Maßhaltigkeit. Preis: Etikett und Messprotokoll eingerechnet. Vertrieb: direkter Fachvertrieb. Kommunikation: eine belegte Prüfquote statt einer unbegrenzten Qualitätsgarantie.'),
  'V10L-KAMPAGNE': example('Deckungsbeitrag nach Kampagne', 'results', '18 Stück zu 80 €, variable Stückkosten 55 €, Kampagnenkosten 300 €. Deckungsbeitrag nach Kampagne: 18 × (80 € − 55 €) − 300 € = 150 €. Schwelle: 300 € / 25 € = 12 Stück.'),
  'V10L-KANAL': example('Vergleich zweier Vertriebskanäle', 'mix', 'Je Stück 90 € Erlös und 55 € Herstellkosten. Direkt fallen 12 € Versand und Betreuung an, im Partnerkanal 18 € Provision und 4 € Versand. Der Deckungsbeitrag beträgt 23 € direkt und 13 € über den Partner.'),
  'V10L-LOS': example('Kondition und Engpass', 'sales', 'Anfrage: 16 Stück zu 80 €, variable Stückkosten 55 €, freie Kapazität bis zum Wunschtermin: 10 Stück. In zwei Losen wären zusammen 16 Stück möglich. Liefertermine müssten vor dem Vertragsabschluss vereinbart werden.'),
  'V10L-BINDUNG': example('Bindung aus nachvollziehbarem Service', 'sales', 'Termin zugesagt: Dienstag. Neuer Liefertermin: Donnerstag. Kundenrückmeldung, freiwillige Zusatzleistung und tatsächlicher Empfang sind getrennte Belege. Ein Folgeauftrag ist möglich, aber weder gebucht noch zugesagt.'),
  'V10L-LOKAL': example('Übergabeort und Kosten', 'international', 'Ein niederländischer Geschäftskunde bestellt eine Serie. Abholung an der Werkstatt kostet 0 €, Anlieferung an sein Lager 120 € laut Frachtangebot. Im Angebot sind Menge, Ort, Kosten und Termin getrennt zu bestätigen.'),
  'V10L-RUECKFRAGE': example('Gemeinsame Angebotsfassung', 'international', '„Next Friday“ lässt zwei Kalendertage offen. Schriftliche Rückfrage klärt Datum, Uhrzeit und Zeitzone. Eine bestätigte Zeichnungsrevision und Mengeneinheit verhindern zusätzlich Missverständnisse.'),
  'V10L-GEGEN': example('Geänderte Antwort auf ein Angebot', 'legal', 'Angebot über zehn Stück. Der Kunde antwortet „Ich nehme acht Stück zu diesem Preis“. Die Änderung ist im Fall ein neuer Antrag. Der Verkäufer muss zustimmen, bevor ein Auftrag mit acht Stück entsteht.'),
  'V10L-WERBUNG': example('Newsletter an einen neuen Geschäftskontakt', 'legal', 'Die E-Mail-Adresse steht im Firmenverzeichnis. Eine vorherige ausdrückliche Werbeeinwilligung fehlt. Die Ausnahme für bestimmte Bestandskunden greift ohne vorherigen Verkauf nicht. Es wird keine Werbe-E-Mail versandt.'),
  'V10L-BELEG': example('Angebot und Vertrag getrennt führen', 'legal', 'Version A über zehn Stück zu 80 € pro Stück. Version B wird vor Vertragsschluss wirksam und ausdrücklich angenommen. Danach ist nur B als Vertrag gespeichert. Im Fall gilt ein Festpreis ohne Anpassungsklausel. Es liegt kein gesetzlicher Anpassungsgrund vor.'),
};

const contexts = [
  'Ein Instandhalter benötigt in zwei Tagen Ersatz. Ein Serienkunde fragt parallel nach gleichbleibender Qualität über zwölf Abrufe.',
  'Test A: 24 qualifizierte Anfragen und 6 Aufträge. Test B: 12 qualifizierte Anfragen und 6 Aufträge. Zeiträume und Definitionen stimmen überein.',
  'Die Werkstatt möchte sich durch dokumentierte Maßhaltigkeit positionieren und kann Messprotokolle erstellen.',
  'Je Stück 90 € Erlös und 55 € Herstellkosten. Direkt fallen 12 € für Versand und Betreuung an, beim Partner 18 € Provision und 4 € Versand.',
  'Verkaufspreis 80 €, variable Stückkosten 55 €, einmalige Kampagnenkosten 300 €.',
  'Der Kunde möchte 16 Stück zu 80 € bei variablen Stückkosten von 55 €. Zum Wunschtermin sind zehn Stück möglich, in zwei Losen wären zusammen 16 machbar.',
  'Zugesagt ist Dienstag, realistisch lieferbar ist Donnerstag. Über einen Folgeauftrag hat der Kunde noch nicht entschieden.',
  'Der niederländische Geschäftskunde kann an der Werkstatt abholen. Anlieferung an sein Lager würde für die Werkstatt 120 € Fracht kosten.',
  'Werkstatt und Kunde deuten die englische Terminangabe unterschiedlich und arbeiten in unterschiedlichen Zeitzonen.',
  'Die Werkstatt bietet zehn Stück an. Die Antwort lautet: „Ich nehme acht Stück zu diesem Preis.“ Die Werkstatt hat darauf noch nicht reagiert.',
  'Die Adresse stammt aus einem Firmenverzeichnis. Eine Werbeeinwilligung und ein früherer Verkauf sind nicht vorhanden.',
  'Der Käufer hat den Festpreis aus Version B ausdrücklich angenommen. Der Vertrag enthält keine Preisanpassungsklausel. Ein gesetzlicher Anpassungsgrund liegt nicht vor.',
];

function task(id, field, evidenceId, level, question, correct, choices) {
  return { id, context: contexts[Number(id.slice(-2)) - 1], area: areas[field], evidenceId, proof: learningProofs[evidenceId].proof, level, question, correct,
    answers: choices.map(([label, feedback]) => ({ label, feedback })) };
}
const transfer = 'Transferwissen';
const build = 'Aufbauwissen';

export const learningTasks = [
  task('V10-L01', 'plan', 'V10L-SEGMENT', build, 'Welches Auswahlkriterium ist beim akuten Ersatzbedarf vorrangig?', 1, [
    ['Jahresabnahme und Mengenrabatt', 'Das passt eher zum Serienbedarf und löst den akuten Stillstand nicht.'],
    ['Gesicherter kurzer Liefertermin', 'Ein verlässlicher Termin adressiert die unmittelbaren Stillstandskosten.'],
    ['Einheitlicher Listenpreis für alle Fälle', 'Der Preis bleibt relevant, sagt allein aber nichts über die benötigte Verfügbarkeit aus.'],
  ]),
  task('V10-L02', 'plan', 'V10L-QUOTE', transfer, 'Welcher Test wandelt einen höheren Anteil qualifizierter Anfragen in Aufträge um?', 2, [
    ['A, weil dort mehr Anfragen vorliegen', 'Mehr Reichweite kann später nutzen. Der Anteil beträgt hier nur 25 %.'],
    ['Beide gleich, weil beide sechs Aufträge erzielen', 'Gleiche Auftragszahl bei unterschiedlicher Basis ergibt unterschiedliche Quoten.'],
    ['B mit 50 % statt 25 %', 'Beide Quoten verwenden qualifizierte Anfragen als Nenner. Die Stückzahl der gewonnenen Aufträge bleibt separat.'],
  ]),
  task('V10-L03', 'mix', 'V10L-POSITION', build, 'Wie übersetzt du eine Positionierung über geprüfte Maßhaltigkeit in den Marketing-Mix?', 0, [
    ['Prüfprotokoll in Leistung und Kosten aufnehmen und nachweisbare Prüfdaten kommunizieren', 'Leistungsversprechen, Preis und Beratung stützen dasselbe Kaufargument.'],
    ['Unbegrenzte Qualität garantieren und Prüfung nur bei Beschwerden vorsehen', 'Das Versprechen geht über die belegbare Leistung hinaus und verschiebt Prüfkosten in die Reklamation.'],
    ['Nur das Logo umstellen und die Positionierung daran messen', 'Wiedererkennung ist nützlich, ersetzt aber weder den Produktnachweis noch die Vertriebspraxis.'],
  ]),
  task('V10-L04', 'mix', 'V10L-KANAL', transfer, 'Welcher Kanal bringt unter den gegebenen Kosten aktuell mehr Deckungsbeitrag je Stück?', 1, [
    ['Der Partnerkanal, weil er weniger Versand kostet', 'Die niedrigeren Versandkosten reichen nicht aus, um die Provision zu decken.'],
    ['Der Direktkanal mit 23 € statt 13 €', 'Die beiden Kanäle sind mit denselben Erlös- und Herstellkostengrößen verglichen.'],
    ['Beide mit 35 €, weil der Erlös identisch ist', '35 € lassen Provision, Versand und Betreuung noch unberücksichtigt.'],
  ]),
  task('V10-L05', 'mix', 'V10L-KAMPAGNE', transfer, 'Ab welcher Menge deckt der Stückdeckungsbeitrag die fixen Kampagnenkosten genau?', 2, [
    ['Ab vier Stück', 'Diese Näherung teilt durch den Erlös und übersieht variable Kosten.'],
    ['Ab 18 Stück', 'Bei 18 Stück sind bereits 150 € nach Abzug der Kampagne verdient.'],
    ['Bei zwölf Stück', 'Zwölf Stück zu je 25 € Deckungsbeitrag decken genau 300 € Kampagnenkosten.'],
  ]),
  task('V10-L06', 'sales', 'V10L-LOS', transfer, 'Wie bearbeitest du die profitable 16-Stück-Anfrage bei Kapazität für zehn Stück zum Wunschtermin?', 0, [
    ['Zwei lieferbare Lose mit Terminen vor Annahme verhandeln', 'Die Lösung sichert eine realistische Zusage. Eine unbestätigte Teilmenge ändert die Anfrage noch nicht.'],
    ['Alle 16 zum verlangten Termin annehmen und später umplanen', 'Positive Marge beseitigt die Kapazitätsgrenze nicht und die übernommene Terminzusage bleibt bestehen.'],
    ['Den Preis für alle Stück senken, um die Lieferzeit auszugleichen', 'Eine preisliche Änderung allein schafft keine freien Produktionsplätze.'],
  ]),
  task('V10-L07', 'sales', 'V10L-BINDUNG', build, 'Welche Maßnahme ist im Verzögerungsfall ein geeigneter Ansatz zur Kundenbindung?', 1, [
    ['Eine Folgebeauftragung direkt als sicheren Absatz erfassen', 'Die Prognose wäre ohne die Entscheidung des Kunden überhöht.'],
    ['Abweichung früh mitteilen, Termin bestätigen und den Empfang nachhalten', 'Verlässliche Kommunikation ermöglicht dem Kunden eine eigene Umplanung und liefert einen Servicebeleg.'],
    ['Alten Termin in der Auswertung überschreiben', 'Das würde den ursprünglichen Sollwert und die messbare Abweichung verdecken.'],
  ]),
  task('V10-L08', 'global', 'V10L-LOKAL', transfer, 'Wie vergleichst du Abholung und Anlieferung für den ausländischen Kunden?', 2, [
    ['Die Variante mit höherem Rechnungsbetrag ohne weitere Prüfung wählen', 'Frachtkosten und Verantwortlichkeiten können diesen Erlös verschieben oder aufzehren.'],
    ['Die Mehrkosten erst nach dem Versand bekanntgeben', 'Das lässt einen wesentlichen Teil der Konditionen vor Abschluss offen.'],
    ['Ort, Kosten und Termin ausdrücklich vereinbaren und beide Margen vergleichen', 'So sind Transportleistung und Deckungsbeitrag nachvollziehbar und beide Seiten planen denselben Lieferweg.'],
  ]),
  task('V10-L09', 'global', 'V10L-RUECKFRAGE', build, 'Wie löst du die unterschiedliche Deutung von „Next Friday“ am zuverlässigsten auf?', 0, [
    ['Kalenderdatum und Ortszeit schriftlich rückbestätigen lassen', 'Die konkrete Rückfrage klärt die Kommunikation ohne Annahmen über die Person.'],
    ['Den früheren Tag systemseitig eintragen und nicht nachfragen', 'Das kann internen Puffer schaffen, aber die externe Zusage bleibt mehrdeutig.'],
    ['Die Bedeutung aus der Nationalität ableiten', 'Eine stereotype Zuordnung klärt keine individuelle Terminabsprache.'],
  ]),
  task('V10-L10', 'law', 'V10L-GEGEN', build, 'Welche Wirkung hat die Antwort mit acht statt zehn Stück?', 2, [
    ['Sie nimmt das ursprüngliche Angebot über zehn an', 'Die Erklärung verändert einen wesentlichen Inhalt.'],
    ['Sie erzeugt sofort einen Vertrag über acht Stück', 'Der Verkäufer hat dieser geänderten Menge noch nicht zugestimmt.'],
    ['Sie lehnt das ursprüngliche Angebot ab und ist ein neuer Antrag', 'Bei einer Annahme mit Änderung ist die erneute Zustimmung in § 150 Abs. 2 BGB maßgeblich.'],
  ]),
  task('V10-L11', 'law', 'V10L-WERBUNG', transfer, 'Wie gehst du beim neuen Geschäftskontakt mit der öffentlich auffindbaren E-Mail-Adresse um?', 0, [
    ['Werbe-E-Mail bis zur vorherigen ausdrücklichen Einwilligung sperren', 'Öffentliche Auffindbarkeit erlaubt keine Werbe-E-Mail. Die Bestandskundenausnahme setzt in diesem Fall bereits wegen des fehlenden Verkaufs aus.'],
    ['Versand mit einem Abmeldelink freigeben', 'Eine Abmeldemöglichkeit ersetzt die Einwilligung nicht.'],
    ['Einmalig werben, weil es sich um einen Geschäftskontakt handelt', 'Die Anforderungen für elektronische Post greifen auch im geschäftlichen Kontakt.'],
  ]),
  task('V10-L12', 'law', 'V10L-BELEG', transfer, 'Welche Folge hat ein späterer Preisanstieg beim Lieferanten für den vereinbarten Festpreis?', 1, [
    ['Den gespeicherten Vertragspreis mit der neuen Kalkulation ersetzen', 'Eine neue Kostenbasis verändert die vereinbarte Gegenleistung nicht allein.'],
    ['Vertragspreis erhalten, Abweichung kalkulieren und eine Änderung nur vereinbaren', 'Die höheren Einkaufskosten können die Marge senken. Ohne Anpassungsklausel oder gesetzlichen Anpassungsgrund bleibt der Festpreis bestehen, solange beide Seiten keinen neuen Preis vereinbaren.'],
    ['Auf Version A zurückspringen und deren Preis abrechnen', 'Ein älterer Stand ersetzt die übereinstimmend angenommene Version B nicht.'],
  ]),
];

const chain = {
  market: {
    prompt: 'Ein Kunde fragt 16 Stück an. Die Werkstatt kann vor dem Wunschtermin zehn Stück fertigen. Welche Information ist zuerst entscheidend?',
    evidenceId: 'V10L-LOS',
    choices: [
      ['check-capacity', 'Kapazität, Mindestmarge und Flexibilität des Kundentermins prüfen', 'Die Prüfung zeigt, ob die Werkstatt ein tragfähiges und lieferbares Angebot machen kann.', 'decision'],
      ['quote-all', 'Aus der profitablen Stückmarge auf eine sichere Vollzusage schließen', 'Die Marge berücksichtigt hier keine fehlenden Fertigungsplätze.'],
    ],
  },
  decision: {
    prompt: 'Der Kunde erlaubt nach Rücksprache eine Alternative. Welche wirtschaftlich plausiblen Angebote darfst du prüfen?',
    evidenceId: 'V10L-LOS',
    choices: [
      ['offer-split', 'Zwei Lose mit Lieferterminen und unveränderter Gesamtmenge anbieten', 'Die früh verfügbare Teilmenge schafft einen Nutzen, wenn der Kunde beide Termine akzeptiert.', 'split'],
      ['offer-later', 'Eine vollständige Lieferung zu einem späteren festen Termin anbieten', 'Das vermeidet Doppelversand, sofern der Kunde den späteren Termin einplanen kann.', 'later'],
      ['ship-now', 'Die erste Teilmenge ohne bestätigte Konditionen auf den Weg bringen', 'Ein Versand ist keine verlässliche Bestätigung von Preis, Menge und zweitem Termin.'],
    ],
  },
  split: {
    prompt: 'Der Kunde ändert daraufhin beim ersten Los die Menge. Was sichert den korrekten Vertragsstand?',
    evidenceId: 'V10L-GEGEN',
    choices: [
      ['check-counter', 'Das Gegenangebot prüfen und erst nach passender Zustimmung abschließen', 'Die bestätigte Fassung bindet Menge und Preis und verhindert eine unbeabsichtigte Lieferung.', 'done'],
      ['assume-accepted', 'Die Antwort als unveränderte Annahme markieren', 'Eine Änderung der Menge ist keine Annahme des bisherigen Angebots.'],
    ],
  },
  later: {
    prompt: 'Der Käufer bestätigt das vollständige spätere Los. Der Materialpreis steigt nach Vertragsschluss. Was geschieht?',
    evidenceId: 'V10L-BELEG',
    choices: [
      ['keep-price', 'Bestätigten Preis halten und den neuen Deckungsbeitrag auswerten', 'Der Spielstand erhält die vereinbarte Fassung. Eine Abweichung im Ergebnis bleibt nachvollziehbar.', 'done'],
      ['raise-price', 'Die Mehrkosten über einen neuen gespeicherten Preis abrechnen', 'Eine einseitige Änderung lässt sich aus dem Kostenanstieg nicht ableiten.'],
    ],
  },
};

export function projectLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 'start';
  for (const id of events) {
    if (step === 'start' && id === 'start') { step = 'market'; continue; }
    const scene = chain[step];
    const option = scene?.choices.find(([key]) => key === id);
    if (!option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, title, detail, next] = option;
    tried.add(id);
    evidence.push({ id, title, detail, evidenceId: scene.evidenceId, proof: learningProofs[scene.evidenceId].proof, correct: Boolean(next) });
    if (next) step = next;
  }
  const scene = chain[step];
  return { title: 'Vom Kapazitätscheck zur Vertragsfassung',
    summary: [step === 'start' ? 'Verhandle eine Anfrage mit knapper Fertigungskapazität.' :
      scene?.prompt ?? 'Der Fall ist abgeschlossen und die bestätigte Angebotsfassung ist nachvollziehbar.'],
    actions: step === 'start' ? [{ id: 'start', label: 'Vertriebsfall starten' }] :
      (scene?.choices ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence, complete: step === 'done' };
}
