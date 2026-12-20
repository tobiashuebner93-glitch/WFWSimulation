import { learningTasks } from './learning.mjs';

const areas = Object.fromEntries(learningTasks.map(row => [row.proof, row.area]));
export const qualityLearningProofs = {};

function task(id, field, context, question, correct, title, detail, choices) {
  const proof = 'q-' + field;
  const evidenceId = 'PEQ-' + id;
  qualityLearningProofs[evidenceId] = { title, proof, detail };
  return { id: 'V11-Q' + id, area: areas[field], proof, evidenceId, level: 'Transferwissen',
    context, question, correct, answers: choices.map(([label, feedback]) => ({ label, feedback })) };
}

export const qualityLearningTasks = [
  task('Z1', 'cooperation',
    'Im Pilot liefen fünf Rückfragen über einen gemeinsamen Kanal, davon vier innerhalb einer Stunde. Drei von sechs Anrufen im Vergleich wurden innerhalb einer Stunde beantwortet.',
    'Welche Folgerung eignet sich für die nächste Abstimmung?', 1, 'Rückfragen nach einheitlicher Frist',
    'Der Pilot erreichte 4/5 = 80 %, der Vergleich 3/6 = 50 %. Fallzahl, Frist und vergleichbare Schwierigkeit gehören zur Fortführungsentscheidung.', [
      ['Beide Wege sind gleich gut, da je ein Team sie verwendet', 'Die Teamzahl beschreibt nicht, wie schnell die konkreten Rückfragen bearbeitet wurden.'],
      ['Pilotquote und Fallzahlen zeigen und mit vergleichbaren Rückfragen nachmessen', 'Die Kennzahl spricht für einen Folgeversuch. Die Fallzahlen bleiben für die Reichweite der Aussage sichtbar.'],
      ['Den Pilot als dauerhaft überlegen einführen und Anrufe verbieten', 'Eine kleine Stichprobe sichert keine Überlegenheit in anderen Situationen.'],
    ]),
  task('Z2', 'cooperation',
    'Die Nachtwache ändert einen Sammeltermin im Chat. Zwei Instandhalter arbeiten beim Offline-Einsatz mit dem gedruckten Plan. Beide Kanäle bleiben im Betrieb nötig.',
    'Welche Übergaberegel hält die beiden Stände zusammen?', 0, 'Änderungsquittung zur Arbeitsplanung',
    'Die freigegebene Planversion erhält Revisionsstand und Zuständigkeit. Wer offline arbeitet, bestätigt den neuen Stand, bevor er von der alten Planung abweicht.', [
      ['Eine führende Planrevision und Rückbestätigung für offline Arbeitende festlegen', 'Eine gemeinsame Revision verhindert, dass Teams unterschiedliche Termine ausführen.'],
      ['Chatnachrichten regelmäßig exportieren, ohne ihre Umsetzung bestätigen zu lassen', 'Der Export dokumentiert Nachrichten, erreicht aber nicht zwingend das Team im Einsatz.'],
      ['Beide Pläne weiterführen und den häufigeren Versionsstand bevorzugen', 'Häufigkeit ersetzt keine Freigabe und lässt den jeweils gültigen Plan offen.'],
    ]),
  task('G1', 'talk',
    'Eine Mitarbeiterin erledigt 12 statt 15 Prüfungen. Vier Aufträge erforderten aufwendige Erstmessung. Das Tagesziel wurde ursprünglich aus Routinefällen abgeleitet.',
    'Welche Gesprächsgrundlage trennt Leistung und Rahmenbedingungen?', 2, 'Fallgewicht und Rückmeldung',
    'Prüfmenge bleibt sichtbar, wird aber nach Routine und Erstmessung aufgeteilt. Die Mitarbeiterin erläutert Hindernisse. Für einen Folgezeitraum wird die Zeit je Typ erfasst.', [
      ['Nur das Tagesziel wiederholen und schnellere Bearbeitung einfordern', 'Ohne Auftragstypen bleibt offen, ob das Ziel zur tatsächlichen Arbeit passt.'],
      ['Das Tagesziel generell senken und auf Messung verzichten', 'Die Anpassung würde auch Routinefälle erfassen und hätte keine Datenbasis.'],
      ['Abweichung konkret ansprechen, Prüfarten trennen und im Folgezeitraum je Typ messen', 'Das Gespräch berücksichtigt Leistung und Arbeitsmix und ermöglicht eine belastbare Vereinbarung.'],
    ]),
  task('G2', 'talk',
    'Im Entwicklungsgespräch bittet eine Fachkraft darum, den Zieltermin zu verschieben. Zwei versprochene Begleitstunden fielen aus; sie braucht noch einen begleiteten Durchgang.',
    'Welche Reaktion hält die Vereinbarung überprüfbar?', 1, 'Aktualisierte Gesprächsvereinbarung',
    'Ausgefallene Begleitung wird protokolliert. Neuer Begleittermin, Folgetermin und gleichbleibender Nachweis werden beidseitig bestätigt.', [
      ['Abgelaufenen Termin als endgültige Nichterfüllung werten', 'Damit bleibt der nicht bereitgestellte betriebliche Beitrag unberücksichtigt.'],
      ['Begleitung neu festlegen und den Termin bei gleichem Nachweis beidseitig aktualisieren', 'Das schafft sowohl Unterstützung als auch eine überprüfbare nächste Zusage.'],
      ['Termin und Messkriterium ganz streichen, um Druck zu vermeiden', 'Die Fachkraft hätte danach weniger Klarheit über Unterstützung und erfolgreichen Abschluss.'],
    ]),
  task('K1', 'conflict',
    'Zwei Projektrollen sind sich über eine Ressource uneinig. Eine Rolle will Priorität zum Kundentermin, die andere braucht dieselbe Kapazität für eine zwingende Prüfung.',
    'Was führt von Positionen zu einer belastbaren Entscheidung?', 0, 'Interessen und Grenzen im Konflikt',
    'Kundentermin und zwingende Prüfung sind getrennte Anforderungen. Die Gruppe prüft Tausch, Reihenfolge oder Zusatzkapazität bei Einhaltung der Prüfvorgabe.', [
      ['Interessen offenlegen und nur Optionen innerhalb der Prüfvorgabe vergleichen', 'So bleiben die nicht disponierbare Grenze und die verhandelbaren Wege unterscheidbar.'],
      ['Die Ressource exakt hälftig zuteilen', 'Eine gleiche Zuteilung erfüllt weder zwingend die Prüfung noch den Liefertermin.'],
      ['Dem aktuell lauteren Bereich Vorrang geben', 'Lautstärke bildet weder Risiko noch betriebliche Verpflichtung ab.'],
    ]),
  task('K2', 'conflict',
    'Nach einer Vermittlung sind zugesagte Freigaben binnen zwei Arbeitstagen fällig. In Woche 1 treffen drei von vier, in Woche 2 vier von vier rechtzeitig ein.',
    'Welche Rückmeldung stützt die Nachbereitung?', 2, 'Wirksamkeitsprüfung der Freigaberegel',
    'Drei von vier und vier von vier Einzelfristen sind belegt. Ein Ausreißer bleibt offen. Den betreffenden Ablauf klären und das Kriterium über weitere Wochen anwenden.', [
      ['Abschluss melden und die Sollfrist für den Ausreißer nachträglich ändern', 'Die Anpassung würde die belastbare Gegenüberstellung zerstören.'],
      ['Nur Woche 2 betrachten, weil die aktuelle Lage besser ist', 'Damit ginge der dokumentierte Ausreißer als Lern- und Prüfstoff verloren.'],
      ['Beide Wochen und den Ausreißer auswerten, dann die Regel weiter prüfen', 'Die Rückmeldung zeigt Verbesserung und offene Ursache ohne veränderten Maßstab.'],
    ]),
  task('F1', 'development',
    'Bisher sind bei einem Mitarbeiter sechs von acht Rüstungen ohne Eingriff gelungen. Ziel sind acht von acht. Fehlversuche betrafen beide die Prüfung der Werkstückaufnahme.',
    'Wie nutzt du die nächste Übungsstunde?', 1, 'Gezielte Übung und Folgeprobe',
    'Die Werkstückaufnahme wird an zwei wechselnden Teilen geübt. Die acht unabhängigen Rüstaufgaben bleiben danach das Erfolgskriterium.', [
      ['Alle Grundlagen erneut vollständig vortragen', 'Der breite Vortrag nutzt die Stunde weniger gezielt als Übung am belegten Fehler.'],
      ['Die Werkstückaufnahme gezielt üben und danach die Folgeprobe durchführen', 'Das Training adressiert die beobachtete Lücke. Die Probe behält dieselbe Zielbasis.'],
      ['Für die Folgeprobe nur die sechs bereits fehlerfreien Aufgaben auswählen', 'Das schließt gerade die beobachtete Kompetenzlücke aus der Prüfung aus.'],
    ]),
  task('F2', 'development',
    'Die Werkstatt hat in zwei Wochen 90 Minuten Mentorenzeit. Aufgabe A braucht 45 Minuten Begleitung und muss nächste Woche anstehen. B braucht 60 Minuten, ihr Einsatztermin ist einen Monat später.',
    'Wie priorisierst du die vorhandene Zeit?', 2, 'Mentoreneinsatz nach Einsatztermin',
    'Für A werden 45 Minuten vor dem nahen Einsatz reserviert. B erhält einen separaten Termin und eine eindeutige Anschlussplanung, damit bei B 60 wirksame Minuten zustande kommen.', [
      ['A und B gleichzeitig beginnen, mit je 45 Minuten', 'B erhielte nach dem angegebenen Bedarf zu wenig Begleitung.'],
      ['Mit B anfangen, weil B mehr Begleitung braucht', 'Der längere Lernpfad würde die unmittelbar notwendige Qualifizierung für A gefährden.'],
      ['A rechtzeitig vollständig begleiten und B mit eigenem Terminplan sichern', 'Der Einsatztermin leitet die Priorität. Für B bleibt die vollständige Förderung planbar.'],
    ]),
  task('A1', 'training',
    'Für die Lernaufgabe ist eine beaufsichtigte Probemessung mit vier Prüfpunkten vorgesehen. Zwei Bearbeitungen gelangen. Die beiden übrigen Fehler betreffen dieselbe Nullstellung.',
    'Was prüft den nächsten Lernschritt gezielt?', 0, 'Rückmeldung zur Probemessung',
    'Die ausbildende Person lässt den Fehler erklären, übt die Nullstellung an einem weiteren Teil und prüft anschließend alle vier Messpunkte unter gleichen Bedingungen.', [
      ['Nullstellung erklären lassen, üben und dieselben vier Prüfpunkte erneut bewerten', 'Die Übung spricht die Fehlerursache an. Die Abschlussprobe bleibt vergleichbar.'],
      ['Die zwei gelungenen Punkte als komplette Messfreigabe dokumentieren', 'Teilerfolg entspricht nicht dem vollständigen Übungsziel.'],
      ['Die Messaufgabe ohne Rückmeldung dauerhaft abgeben', 'Das entlastet den Auftrag kurzfristig, bietet aber keine Möglichkeit zur Lernkorrektur.'],
    ]),
  task('A2', 'training',
    'Der Lernschritt verlangt den schriftlichen Vergleich zweier Messergebnisse. In der Auftragsplanung wäre Beobachten schneller, für die geplante Lernübung stehen 25 Minuten bereit.',
    'Welche Planung nutzt Zeit und Lernziel angemessen?', 2, 'Lernaufgabe und Auftragszeit',
    'Die 25 Minuten werden separat geplant. Der Auszubildende erstellt und erklärt seinen Vergleich. Die begleitete Einordnung erscheint im Lernbeleg.', [
      ['Nur eine fertige Auswertung zeigen und die Übung als abgeschlossen melden', 'Das ermöglicht Vorbildlernen, prüft aber den eigenen Vergleich nicht.'],
      ['Die 25 Minuten der normalen Auftragszeit zuschlagen und die Auswertung streichen', 'Das verbessert die kurzfristige Auslastung auf Kosten des vorgesehenen Lernnachweises.'],
      ['Eigenen Vergleich und Rückmeldung innerhalb des geplanten Lernblocks vorsehen', 'Lernzeit, beobachtbare Aufgabe und erwartetes Ergebnis bleiben abgestimmt.'],
    ]),
  task('M1', 'project',
    'Die Projektgruppe soll eine Packstation auswählen. Variante A kostet 600 € und scheitert an einer verbindlichen Flächenvorgabe. B kostet 700 €, C 950 €. Beide erfüllen alle Muss-Kriterien.',
    'Wie strukturierst du die Entscheidung?', 1, 'Mussprüfung vor Nutzenvergleich',
    'A entfällt wegen der Flächenvorgabe. B und C werden mit denselben bewerteten Nutzenkriterien, Folgekosten und dokumentierter Begründung verglichen.', [
      ['Alle drei Varianten gewichten, damit der Preisvorteil sichtbar bleibt', 'Ein niedriger Preis darf ein verletztes Muss-Kriterium nicht ausgleichen.'],
      ['Muss-Kriterien prüfen und B und C anhand gemeinsamer Kriterien vergleichen', 'Die Auswahl bleibt sowohl zulässig als auch nachvollziehbar.'],
      ['B als billigste zulässige Variante wählen und jeglichen Nutzenvergleich weglassen', 'Das kann bei Kostenvorrang passen, blendet aber den noch zu bewertenden Nutzen von C aus.'],
    ]),
  task('M2', 'project',
    'Ein Review enthält sieben Folgeaufgaben. Vier haben Verantwortliche und Termin, drei nur eine Beschreibung. Der nächste Entscheidungstermin ist in zwei Wochen.',
    'Welcher Abschluss erhöht die Verbindlichkeit?', 0, 'Maßnahmenliste mit Prüftermin',
    'Jede Aufgabe erhält einen zuständigen Namen oder eine Rolle, einen Termin sowie ein überprüfbares Ergebnis. Offene Zuständigkeiten werden zur Entscheidung eskaliert.', [
      ['Die drei Aufgaben zuteilen oder offen eskalieren und prüfbare Ergebnisse vereinbaren', 'Damit sind Aufgaben steuerbar, ohne eine nicht bestätigte Zusage als erteilt auszugeben.'],
      ['Alle sieben Aufgaben pauschal dem Projektteam zuordnen', 'Die Sammelzuordnung klärt keine persönliche Zuständigkeit und macht Rückfragen wahrscheinlicher.'],
      ['Offene Aufgaben bis zum nächsten Termin nicht in die Liste aufnehmen', 'Das hält die Liste kurz, lässt wichtige Arbeit und Terminrisiken aber unsichtbar.'],
    ]),
  task('P1', 'presentation',
    'Variante A spart in der Messung 20 Minuten je Woche und kostet einmalig 90 €. B spart 35 Minuten und kostet 300 €. Der Entscheider verlangt einen Vergleich für zwölf Wochen. Eine Minute spart rechnerisch 1 €.',
    'Welche Darstellung beantwortet die Frage des Entscheiders?', 1, 'Aufbereitung für zwölf Wochen',
    'A: 12 × 20 € − 90 € = 150 € Saldo. B: 12 × 35 € − 300 € = 120 €. Unterschiedliche Wochenwirkung und einmalige Kosten stehen nebeneinander.', [
      ['Nur die wöchentliche Einsparung zeigen und B empfehlen', 'Dadurch bleiben die einmaligen Kosten und der konkrete Betrachtungszeitraum unsichtbar.'],
      ['Beide Zwölfwochensalden, die Annahme und die Entscheidung nebeneinander zeigen', 'Die Kennzahlen beziehen sich auf denselben Zeitraum. Das Ergebnis ist nachrechenbar.'],
      ['Einmalige Kosten allein darstellen und A daraus auswählen', 'Das kann zur gleichen Reihenfolge führen, erklärt aber den wirtschaftlichen Vergleich nicht.'],
    ]),
  task('P2', 'presentation',
    'Nach zwei Wochen mit neuer Übergabeliste sanken Reklamationen von fünf auf zwei. Im jüngeren Zeitraum gingen nur halb so viele Lieferungen raus. Die Lieferzahlen sind bekannt.',
    'Welche Darstellung vermeidet eine voreilige Schlussfolgerung?', 2, 'Vergleichsbeleg zu Reklamationen',
    'Absolute Reklamationen und Lieferungen je Zeitraum werden offengelegt. Die Quoten verwenden je Zeitraum dieselbe Definition. Die Maßnahme wird erst mit weiterer Beobachtung bewertet.', [
      ['Nur den Rückgang in Prozent der fünf Reklamationen zeigen', 'Die Bezugsgröße beschreibt die Veränderung der Fälle, nicht die Qualität je Lieferung.'],
      ['Die Lieferzahlen auslassen und sich auf die kleinere Zahl stützen', 'So kann allein das gesunkene Volumen als Verbesserung erscheinen.'],
      ['Reklamationsquote und Lieferzahlen zeigen und den Beobachtungszeitraum benennen', 'Die Darstellung macht die Grundlage sichtbar und begrenzt die Aussage auf den gemessenen Zeitraum.'],
    ]),
];

Object.assign(qualityLearningProofs, {
  'PEQ-KETTE-START': { title: 'Ausgangslage zur Stationsänderung', proof: 'q-conflict',
    detail: 'Ein fehlender Prüfschritt verursacht drei Nacharbeiten. Produktion priorisiert den Termin, Qualität die dokumentierte Einhaltung des Prüfplans. Die Prüfung bleibt zwingend.' },
  'PEQ-KETTE-WAHL': { title: 'Zwei beschränkte Pilotwege', proof: 'q-project',
    detail: 'Für zwei Wochen sind fünf Stunden frei. Ein beaufsichtigter Prüfblock oder eine geklärte Reihenfolge mit Übergabeprobe lassen sich darin testen. Die Freigabe bleibt bei der zuständigen Stelle.' },
  'PEQ-KETTE-TRAINING': { title: 'Kompetenz- und Freigabegrenze', proof: 'q-training',
    detail: 'Die Fachkraft führte zwei beaufsichtigte Prüfungen korrekt aus. Der Pilot verlangt drei und eine separate Freigabe. Der Nachweis bleibt offen und die Begleitung läuft weiter.' },
  'PEQ-KETTE-REVIEW': { title: 'Pilotwirkung und Folgebedarf', proof: 'q-presentation',
    detail: 'Vergleich gleicher Auftragszahl: vorher drei Nacharbeiten, nachher eine. Der Pilot brauchte fünf Stunden. Weitere Folgen für Ablauf, Kapazität und Kontrolltermin sollen beschlossen werden.' },
});

const chain = {
  clarify: {
    prompt: 'Drei Aufträge mussten nachgearbeitet werden. Produktion priorisiert den Termin, Qualität verlangt den fehlenden Pflichtprüfschritt. Wie startest du?',
    evidenceId: 'PEQ-KETTE-START',
    choices: [
      ['q-identify-limits', 'Interessen und zwingenden Prüfschritt ausdrücklich festhalten', 'Damit sind die verhandelbaren Wege und die zwingende Grenze klar.', 'choose'],
      ['q-skip-check', 'Bei Terminrisiko die Prüfung aus dem Ablauf streichen', 'Der Termin rechtfertigt im Fall keine Abweichung vom Pflichtprüfschritt.'],
    ],
  },
  choose: {
    prompt: 'In zwei Wochen sind fünf Stunden frei. Welchen befristeten Weg prüfst du ohne ungesicherte Freigaben?',
    evidenceId: 'PEQ-KETTE-WAHL',
    choices: [
      ['q-coach-pilot', 'Beaufsichtigten Prüfblock mit messbarem Kompetenzziel prüfen', 'Der Pilot prüft den Kompetenzaufbau im zulässigen Rahmen.', 'coach'],
      ['q-order-pilot', 'Reihenfolge und Übergabe mit derselben Prüfung befristet umstellen', 'Die Option verändert den Ablauf, ohne auf die Prüfung zu verzichten.', 'order'],
      ['q-promise-both', 'Beide Wege sofort ohne gemeinsamen Kapazitätscheck zusagen', 'Die freie Zeit und die Abfolge erlauben keine belastbare Doppelzusage.'],
    ],
  },
  coach: {
    prompt: 'Zwei beaufsichtigte Prüfungen sind korrekt. Das Ziel verlangt drei und eine eigene Freigabe. Wie gehst du weiter vor?',
    evidenceId: 'PEQ-KETTE-TRAINING',
    choices: [
      ['q-retain-supervision', 'Begleitung fortsetzen und erst nach vollständiger Probe Freigabe prüfen', 'So bleibt der dokumentierte Lernerfolg von der betrieblichen Freigabe getrennt.', 'done'],
      ['q-release-early', 'Beaufsichtigte Teilergebnisse als Freigabe buchen', 'Zwei Ergebnisse erfüllen weder die geforderte Probe noch die separate Freigabe.'],
    ],
  },
  order: {
    prompt: 'Bei gleicher Auftragszahl sinken Nacharbeiten von drei auf eine. Der Test kostete fünf Stunden. Was stellst du zur Entscheidung vor?',
    evidenceId: 'PEQ-KETTE-REVIEW',
    choices: [
      ['q-present-pilot', 'Wirkung, Auftragsbasis, Aufwand und nächste Kontrolle gemeinsam vorlegen', 'Die Entscheidung über Fortführung kann Nutzen und Zeitbedarf nachvollziehbar abwägen.', 'done'],
      ['q-ignore-cost', 'Nur die Verringerung der Nacharbeit als endgültigen Erfolgsbeweis zeigen', 'Ohne Aufwand und Folgekontrolle bleibt die Tragfähigkeit der Änderung unklar.'],
    ],
  },
};

export function projectQualityLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 'start';
  for (const id of events) {
    if (step === 'start' && id === 'start-quality') { step = 'clarify'; continue; }
    const scene = chain[step];
    const option = scene?.choices.find(([key]) => key === id);
    if (!option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, title, detail, next] = option;
    tried.add(id);
    evidence.push({ id, title, detail, evidenceId: scene.evidenceId, proof: qualityLearningProofs[scene.evidenceId].proof, correct: Boolean(next) });
    if (next) step = next;
  }
  const scene = chain[step];
  return { title: 'Prüfkonflikt im Pilot lösen',
    summary: [step === 'start' ? 'Klärung, Pilot und begründete Folgeentscheidung im Team verbinden.' :
      scene?.prompt ?? 'Pilotentscheidung und Wirkung sind belegt.'],
    actions: step === 'start' ? [{ id: 'start-quality', label: 'Vertieften Führungsfall starten' }] :
      (scene?.choices ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence, complete: step === 'done' };
}
