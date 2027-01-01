import { learningTasks } from './learning.mjs';

const areas = Object.fromEntries(Object.entries({ plan: 'V10-L01', mix: 'V10-L03', sales: 'V10-L06', global: 'V10-L08', law: 'V10-L10' })
  .map(([field, id]) => [field, learningTasks.find(task => task.id === id).area]));
const example = (title, proof, detail) => ({ title, proof, detail });

export const qualityLearningProofs = {
  'V10Q-BASE': example('Rechenbeispiel · Vergleich bei ungleicher Ausgangslage', 'q-planning',
    'Verkäufe im Testgebiet steigen von 20 auf 30, im Vergleichsgebiet ohne Kampagne von 25 auf 30. Differenz der Veränderungen: (30 − 20) − (30 − 25) = 5 Stück unter der Annahme gleichlaufender Trends ohne Test. Die Schätzung ist kein kausaler Nachweis ohne diese Annahme.'),
  'V10Q-ZIEL': example('Rechenbeispiel · Reichweite und Geschäftsziel', 'q-planning',
    'Zielsegment: regionale Instandhalter. Variante A: 80 Kontakte, 8 qualifizierte Anfragen, 4 Aufträge. Variante B: 50 Kontakte, 10 qualifizierte Anfragen, 5 Aufträge. Verglichen werden gleich lange Zeiträume und dasselbe Angebot.'),
  'V10Q-MIX': example('Rechenbeispiel · Vertriebskanal und Preis', 'q-mix',
    'Partnerkanal mit 10 % Provision auf den Nettoverkaufspreis. Im Planvergleich wird die Provision ohne Zwischenrundung berücksichtigt. Variable Herstell- und Versandkosten ohne Provision: 54 €. Ziel: mindestens 20 € Deckungsbeitrag pro Stück. Preisuntergrenze inklusive Provision: (54 € + 20 €) / 0,9 = 82,222… €, bei Centpreisen also 82,23 €.'),
  'V10Q-ENGPASS': example('Rechenbeispiel · Kapazität im Vertrieb', 'q-sales',
    '80 freie Maschinenminuten, Aufträge nur vollständig. Los A: 8 Stück, je 26 € Deckungsbeitrag, je 10 Minuten. Los B: 5 Stück, je 32 € Deckungsbeitrag, je 16 Minuten. A erzielt 208 € in 80 Minuten, B 160 € in 80 Minuten. Beide können terminlich erfüllt werden.'),
  'V10Q-WIEDER': example('Rechenbeispiel · Wiederkaufsquote', 'q-results',
    'Zwölf Erstkäufer hatten bis zum Stichtag den vollen Beobachtungszeitraum von 90 Tagen. Drei davon kauften erneut. Acht spätere Erstkäufer haben dieses Zeitfenster noch nicht vollständig durchlaufen. Wiederkaufsquote der ausgereiften Kohorte: 3/12 = 25 %.'),
  'V10Q-WAEHRUNG': example('Rechenbeispiel · Währung und Marge', 'q-international',
    'Angebot über 1.080 CHF, Kosten von 880 € einschließlich Fracht. Bei 1,08 CHF je Euro entsprechen die Erlöse 1.000 € und der Deckungsbeitrag 120 €. Bei 1,20 CHF je Euro sind es 900 € Erlös und 20 € Deckungsbeitrag. Bankgebühren sind im Beispiel ausgeklammert.'),
  'V10Q-ANSPRACHE': example('Fallbeleg · Bestätigte Kommunikationspräferenzen', 'q-international',
    'Ein Einkaufsteam bittet um deutsche Vertragsfassung für seine Rechtsabteilung und eine englische technische Zusammenfassung. In der Rückbestätigung stehen Zeichnungsstand, Maßeinheit, Lieferfenster und Sprachrangfolge. Die Bitte des konkreten Teams ist dokumentiert.'),
  'V10Q-VERFUEGBAR': example('Fallbeleg · Lieferbarkeit in der Werbung', 'q-legal',
    'Bannerentwurf: „Sofort verfügbar“. Bestandsbeleg: null freie Stück. Bestätigter Fertigungstermin: frühestens in zehn Arbeitstagen. Eine geschäftlich relevante falsche Angabe zur Verfügbarkeit kann irreführend sein. Amtliche Grundlage: § 5 Abs. 1 und 2 Nr. 1 UWG.'),
};

const contexts = [
  'Vorher und nachher in Stück. Testgebiet mit Kampagne: 20 und 30. Vergleichsgebiet ohne Kampagne: 25 und 30.',
  'Bei gleichem Zeitraum und Angebot erzielt A 80 Kontakte, 8 qualifizierte Anfragen und 4 Aufträge. B erzielt 50 Kontakte, 10 qualifizierte Anfragen und 5 Aufträge.',
  'Variable Herstell- und Versandkosten: 54 € je Stück. Zielbeitrag: mindestens 20 €. Partnerprovision: 10 % des Nettoverkaufspreises.',
  '80 Maschinenminuten sind frei. Los A umfasst 8 Stück mit je 26 € Deckungsbeitrag und 10 Minuten Bearbeitungszeit. Los B umfasst 5 Stück mit je 32 € Deckungsbeitrag und 16 Minuten Bearbeitungszeit. Beide Lose sind einzeln termingerecht machbar.',
  'Zwölf Erstkäufer sind bereits 90 Tage beobachtet, davon haben drei erneut gekauft. Acht weitere Erstkäufer haben das volle Zeitfenster noch nicht durchlaufen.',
  'Ein Auftrag erlöst 1.080 CHF. Die Eurokosten einschließlich Fracht betragen 880 €. Bankgebühren bleiben in der Rechnung außen vor.',
  'Das Einkaufsteam benötigt für seine Rechtsabteilung eine deutsche Vertragsfassung und für die Technik eine englische Zusammenfassung.',
  'Im Bannerentwurf steht „Sofort verfügbar“. Null Stück sind frei, der bestätigte Fertigungstermin liegt frühestens in zehn Arbeitstagen.',
];

function task(id, field, evidenceId, question, correct, choices) {
  return { id, context: contexts[Number(id.slice(-2)) - 1], area: areas[field], evidenceId, proof: qualityLearningProofs[evidenceId].proof, level: 'Transferwissen',
    question, correct, answers: choices.map(([label, feedback]) => ({ label, feedback })) };
}

export const qualityLearningTasks = [
  task('V10-Q01', 'plan', 'V10Q-BASE', 'Unter der Annahme gleichlaufender Trends ohne Test: Welche zusätzliche Absatzänderung schätzt du dem Test zu?', 1, [
    ['10 Stück, weil das Testgebiet von 20 auf 30 steigt', 'In dieser Zahl steckt auch die Entwicklung, die sich im Vergleichsgebiet ohne Kampagne zeigte.'],
    ['5 Stück, weil beide Veränderungen voneinander abgezogen werden', 'Das Testgebiet gewinnt 10, das Vergleichsgebiet 5 Stück. Der geschätzte Zusatzeffekt ist 5 Stück.'],
    ['0 Stück, weil beide Gebiete nachher 30 verkaufen', 'Gleiche Endstände berücksichtigen die unterschiedlichen Ausgangsniveaus nicht.'],
  ]),
  task('V10-Q02', 'plan', 'V10Q-ZIEL', 'Das Ziel ist mehr qualifizierte Nachfrage im definierten Segment. Was folgt aus dem Vergleich?', 2, [
    ['A liegt wegen der größeren Kontaktzahl vorn', 'Die Kontaktzahl misst Reichweite. Das Ziel nennt qualifizierte Anfragen.'],
    ['Beide sind gleich wirksam, da jeweils die Hälfte der Anfragen zum Auftrag führt', 'Die Abschlussquoten sind gleich, aber B liefert mehr qualifizierte Anfragen und Aufträge.'],
    ['B erfüllt das Nachfrageziel besser. Kosten und Kapazität sind als Nächstes zu prüfen.', 'B liefert zehn statt acht qualifizierte Anfragen. Der wirtschaftliche Vergleich braucht zusätzlich die Aufwände.'],
  ]),
  task('V10-Q03', 'mix', 'V10Q-MIX', 'Welchen Centpreis muss der Partnerkanal ohne Zwischenrundung der Provision mindestens ansetzen, um das Deckungsbeitragsziel zu erreichen?', 0, [
    ['82,23 €', 'Nach Abzug der umsatzabhängigen Provision verbleiben mindestens 74 €. Das deckt die 54 € Kosten und das 20-€-Ziel.'],
    ['81,40 €', 'Das addiert 10 % zu 74 €. Die Provision wird aber vom Verkaufspreis abgezogen, daher bleibt zu wenig.'],
    ['82,22 €', 'Die mathematische Grenze liegt knapp über 82,22 €. Auf Centpreisbasis muss aufgerundet werden.'],
  ]),
  task('V10-Q04', 'sales', 'V10Q-ENGPASS', 'Welches Los erzielt den höheren Deckungsbeitrag, wenn du genau ein vollständiges Los auswählen musst?', 1, [
    ['B, da jedes Stück 32 € statt 26 € beiträgt', 'Der höhere Stückbeitrag wird durch mehr Maschinenminuten je Stück aufgezehrt.'],
    ['A mit 208 € statt 160 € für dieselben 80 Minuten', 'Bei gleicher Engpasszeit entscheidet der größere Deckungsbeitrag je Los.'],
    ['Beide gleich, da beide die 80 Minuten vollständig ausschöpfen', 'Gleiche Auslastung bedeutet hier kein gleiches Ergebnis.'],
  ]),
  task('V10-Q05', 'sales', 'V10Q-WIEDER', 'Welche Wiederkaufsquote ist für das volle 90-Tage-Fenster nachweisbar?', 2, [
    ['15 %, alle bisher erfassten Erstkäufer im Nenner', 'Acht Käufer hatten weniger Beobachtungszeit. Das mischt verschieden lange Zeitfenster.'],
    ['40 %, die acht neuen Erstkäufer geteilt durch alle zwanzig', 'Dieser Anteil beschreibt Neuzugänge, keine Wiederkäufe.'],
    ['25 %, drei Wiederkäufer unter zwölf vollständig beobachteten Erstkäufern', 'Die auf gleichen Beobachtungszeitraum bezogene Quote bleibt mit späteren Kohorten vergleichbar.'],
  ]),
  task('V10-Q06', 'global', 'V10Q-WAEHRUNG', 'Wie wirkt im Beispiel der Wechselkurs von 1,20 statt 1,08 CHF je Euro auf das Geschäft?', 0, [
    ['Der Deckungsbeitrag sinkt von 120 € auf 20 €', 'Der unveränderte CHF-Erlös entspricht nur noch 900 €. Die Eurokosten von 880 € bleiben gleich.'],
    ['Der Deckungsbeitrag steigt, weil der Zahlenwert des Wechselkurses steigt', 'Der Kurs gibt CHF je Euro an. Mit mehr CHF je Euro ergibt derselbe CHF-Betrag weniger Euro.'],
    ['Er bleibt unverändert, weil Fracht und Herstellkosten in Euro anfallen', 'Gerade die unterschiedliche Währung von Kosten und Erlös erzeugt das Ergebnisrisiko.'],
  ]),
  task('V10-Q07', 'global', 'V10Q-ANSPRACHE', 'Wie setzt du die nachgewiesenen Kommunikationspräferenzen vor Vertragsabschluss um?', 1, [
    ['Eine englische Angebotsfassung senden und die Rechtsfassung erst nach Absprache des Liefertermins anpassen', 'Abweichende Fassungen ohne vorher bestätigte Sprachrangfolge ermöglichen widersprüchliche Zusagen.'],
    ['Deutsche Vertragsfassung und englische Technikzusammenfassung mit identischem Revisionsstand und Sprachrangfolge bestätigen lassen', 'Die konkrete Bitte hat Vorrang. Ein gemeinsamer Revisionsstand schützt Mengen-, Zeichnungs- und Terminbezug.'],
    ['Die Sprachwahl standardmäßig am Sitz des Kunden ausrichten', 'Der Sitz liefert weniger verlässliche Information als die ausdrücklich dokumentierte Präferenz.'],
  ]),
  task('V10-Q08', 'law', 'V10Q-VERFUEGBAR', 'Welche Fassung ist angesichts des fehlenden freien Bestands für die Werbung tragfähig?', 2, [
    ['„Jetzt sofort verfügbar“ beibehalten, weil heute eine Anfrage gestellt werden kann', 'Die Anfragemöglichkeit bedeutet keine sofortige Lieferbarkeit. Die Aussage kann die Kaufentscheidung beeinflussen.'],
    ['Die Frist nur im späteren Auftragsgespräch nennen und das Banner belassen', 'Die irreführende Angabe bleibt im ersten Kontakt wirksam.'],
    ['Aktuelle Verfügbarkeit und den frühesten belegbaren Termin im Banner ausweisen', 'Die verfügbare Menge und der Zeitbezug passen zu den Betriebsdaten und zum Werbeversprechen.'],
  ]),
];

const chain = {
  brief: {
    prompt: 'Ein Schweizer Einkaufsteam möchte 1.080 CHF vereinbaren und bittet um deutsche Vertragsfassung mit englischem Technikblatt. Was klärst du zuerst?',
    evidenceId: 'V10Q-ANSPRACHE',
    choices: [
      ['q-confirm-spec', 'Termin, Zeichnungsstand, Lieferort und Sprachrang schriftlich rückbestätigen', 'Beide Dokumente erhalten einen gemeinsamen Stand und dieselben Lieferkonditionen.', 'risk'],
      ['q-presume', 'Frist und Sprachpräferenz aus dem Sitz des Betriebs ableiten', 'Das ignoriert die bereits dokumentierte Präferenz und lässt konkrete Lieferdaten offen.'],
    ],
  },
  risk: {
    prompt: 'Die Spezifikation ist geklärt. Bei 1,20 CHF je Euro bleiben nur 20 € Deckungsbeitrag, betriebliche Mindestgrenze sind 80 €. Welchen vertretbaren Weg prüfst du?',
    evidenceId: 'V10Q-WAEHRUNG',
    choices: [
      ['q-euro', 'Ein Euroangebot mit gleicher Leistung vor Vertragsabschluss vorschlagen', 'Die CHF-Kurswirkung auf eigene Erlöse entfällt bei vereinbarter Eurozahlung. Der Kunde muss den Vorschlag noch annehmen.', 'euro'],
      ['q-short', 'Die Gültigkeit begrenzen und den CHF-Preis mit dem Stresskurs neu kalkulieren', 'Beim Stresskurs sind mindestens 960 € Erlös nötig, also 1.152 CHF. Auch das neu kalkulierte Angebot braucht eine wirksame Annahme.', 'short'],
      ['q-unchanged', 'Mit unverändertem CHF-Preis zum heutigen Kurs versprechen', 'Der heutige Kurs belegt die Tragfähigkeit für die spätere Zahlung nicht.'],
    ],
  },
  euro: {
    prompt: 'Der Kunde nimmt die Eurovariante an. Die bezahlte Werbeanzeige nennt noch sofortige Verfügbarkeit, obwohl Fertigung erforderlich ist. Was änderst du?',
    evidenceId: 'V10Q-VERFUEGBAR',
    choices: [
      ['q-correct-claim', 'Werbeaussage an den belegten Fertigungstermin anpassen und bestätigte Vertragsfassung erhalten', 'Die Außendarstellung wird korrigiert, der angenommene Vertrag bleibt dokumentiert.', 'done'],
      ['q-leave', 'Die Werbung aus Gründen der Wiedererkennung unverändert weiterführen', 'Wiedererkennung rechtfertigt kein vom Bestand abweichendes Lieferversprechen.'],
    ],
  },
  short: {
    prompt: 'Der neue CHF-Preis wird vor Fristablauf angenommen. Nach Vertragsabschluss fällt der Erlös in Euro wieder. Wie wertest du den Fall aus?',
    evidenceId: 'V10Q-WAEHRUNG',
    choices: [
      ['q-track-margin', 'Vereinbarten CHF-Preis erhalten und Euroerlös und Deckungsbeitrag zum tatsächlich verwendeten Kurs auswerten', 'So bleiben Vertragsdaten und Ergebnisabweichung nachvollziehbar. Eine Vertragsänderung kann nur gemeinsam vereinbart werden.', 'done'],
      ['q-reset-price', 'Den vereinbarten Preis nachträglich auf den neuen Tageskurs umstellen', 'Eine Gültigkeitsfrist für die Annahme ist keine automatische Preisanpassungsregel nach Vertragsschluss.'],
    ],
  },
};

export function projectQualityLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 'start';
  for (const id of events) {
    if (step === 'start' && id === 'start-quality') { step = 'brief'; continue; }
    const scene = chain[step];
    const option = scene?.choices.find(([key]) => key === id);
    if (!option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, title, detail, next] = option;
    tried.add(id);
    evidence.push({ id, title, detail, evidenceId: scene.evidenceId, proof: qualityLearningProofs[scene.evidenceId].proof, correct: Boolean(next) });
    if (next) step = next;
  }
  const scene = chain[step];
  return { title: 'Auslandsangebot bei unsicherer Marge',
    summary: [step === 'start' ? 'Klärung, Währungsentscheidung und Abschluss für einen konkreten Auslandskunden.' :
      scene?.prompt ?? 'Vertragsfassung und gewählter Umgang mit dem Kursrisiko sind belegt.'],
    actions: step === 'start' ? [{ id: 'start-quality', label: 'Auslandsfall starten' }] :
      (scene?.choices ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence, complete: step === 'done' };
}
