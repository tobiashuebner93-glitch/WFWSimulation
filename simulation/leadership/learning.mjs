const areas = {
  cooperation: 'Zusammenarbeit, Kommunikation und Kooperation',
  talk: 'Mitarbeitergespräche',
  conflict: 'Konfliktmanagement',
  development: 'Mitarbeiterförderung',
  training: 'Ausbildung',
  project: 'Moderation von Projektgruppen',
  presentation: 'Präsentationstechniken',
};

export const learningProofs = {};
function task(id, proof, level, context, question, correct, title, detail, choices) {
  const evidenceId = 'PE-' + id;
  learningProofs[evidenceId] = { title, proof, detail };
  return { id: 'V11-' + id, area: areas[proof], proof, evidenceId, level, context, question, correct,
    answers: choices.map(([label, feedback]) => ({ label, feedback })) };
}
const transfer = 'Transferwissen';
const build = 'Aufbauwissen';

export const learningTasks = [
  task('Z1', 'cooperation', transfer,
    'Der Zuschnitt meldet „fertig“. Die Montage beginnt mit 18 von 24 Teilen; sechs warten auf Maßprüfung. Der Folgetermin ist am nächsten Morgen.',
    'Welche Übergabe verhindert die Wiederholung am ehesten?', 1, 'Übergabebeleg für 24 Teile',
    'Übergabe zählt 18 freigegebene und sechs gesperrte Teile. Prüftermin und zuständige Person sind vermerkt. Die Montage bestätigt die freigegebene Teilmenge.', [
      ['Meldung „fertig“ durch eine farbige Markierung ergänzen', 'Eine Markierung ohne Stückzahl und Freigabe erklärt die getrennten Teilmengen nicht.'],
      ['Freigegebene Menge, offene Prüfung, Zuständigkeit und Termin rückbestätigen', 'Die Montage kann auf freigegebener Basis beginnen, während der offene Prüfauftrag erhalten bleibt.'],
      ['Montage abwarten lassen, bis sie sich selbst beim Zuschnitt erkundigt', 'Ohne vollständige Übergabe hängt die Terminplanung von einer ungeplanten Rückfrage ab.'],
    ]),
  task('Z2', 'cooperation', build,
    'Eine Mitarbeiterin bekommt gleichzeitig zwei widersprüchliche Anweisungen zur Reihenfolge. Werkstattleitung und Arbeitsvorbereitung sind erreichbar.',
    'Welche Klärung verbessert die Zusammenarbeit?', 2, 'Zuständigkeit für Priorität',
    'Werkstattleitung und Arbeitsvorbereitung klären die Reihenfolge. Eine Stelle bestätigt die Entscheidung und informiert beide Teams.', [
      ['Der jeweils zuletzt erhaltenen Weisung folgen', 'Die andere Stelle plant weiter mit ihrem Auftrag und sieht die Abweichung nicht.'],
      ['Beide Aufträge abwechselnd bearbeiten', 'Das erzeugt zusätzliche Übergaben und löst den Zuständigkeitskonflikt nicht.'],
      ['Priorität mit beiden Stellen vereinbaren und eine Zuständigkeit festhalten', 'Die widersprüchlichen Erwartungen werden geklärt und die Teams erhalten dieselbe Entscheidung.'],
    ]),
  task('G1', 'talk', transfer,
    'In den letzten vier Schichten fehlten auf drei Prüfbögen der Übergabevermerk. Der Mitarbeiter berichtet, dass sich die Stationen während der Schicht abwechseln.',
    'Wie führst du das Feedbackgespräch?', 0, 'Vereinbarung und Beobachtungszeitraum',
    'Drei fehlende Vermerke werden konkret angesprochen. Beide Seiten prüfen den Stationswechsel. Für die nächsten fünf Übergaben werden Verantwortliche und Vollständigkeit protokolliert.', [
      ['Beobachtung, betriebliche Folge und Sicht des Mitarbeiters klären; neuen Prüfpunkt vereinbaren', 'Konkrete Daten und ein Folgebeleg trennen Ursachenklärung von Bewertung der Person.'],
      ['Den gesamten Zeitraum als mangelnde Zuverlässigkeit bewerten', 'Eine pauschale Eigenschaft erklärt nicht, ob der Stationswechsel eine Lücke verursacht.'],
      ['Den Vordruck ändern und auf das Gespräch verzichten', 'Ein neuer Vordruck kann helfen, doch ohne Rückfrage bleibt die Ursache unklar.'],
    ]),
  task('G2', 'talk', build,
    'Ein Mitarbeiter bittet im Gespräch um mehr Verantwortung. Welche Tätigkeit er übernehmen kann und wann ihr die Entwicklung bewertet, ist noch offen.',
    'Was gehört in die nächste Vereinbarung?', 1, 'Entwicklungsvereinbarung im Gespräch',
    'Zielaufgabe, beobachtbares Erfolgskriterium, Unterstützung und Termin für die gemeinsame Auswertung werden festgehalten.', [
      ['Ein allgemeines Ziel für mehr Selbstständigkeit nennen', 'Ohne Aufgabe und Maßstab können beide Seiten das Ergebnis unterschiedlich deuten.'],
      ['Aufgabe, Unterstützung, beobachtbares Kriterium und Folgetermin vereinbaren', 'So sind Erwartung und Entscheidungsgrundlage für das Folgegespräch überprüfbar.'],
      ['Nur eine bereits geplante Tätigkeit nachträglich als Entwicklung erfassen', 'Die Dokumentation enthält damit noch keine neue Verantwortungsübernahme oder Lernwirkung.'],
    ]),
  task('K1', 'conflict', transfer,
    'Montage und Versand streiten über sechs verspätete Aufträge. Von sechs Verzögerungen entstanden vier vor der Übergabe, zwei nach ihr.',
    'Wie bereitest du den Lösungstermin vor?', 2, 'Gemeinsame Konfliktgrundlage',
    'Vier Verzögerungen vor und zwei nach Übergabe. Im Gespräch werden Ursachen und Interessen zu beiden Prozessabschnitten getrennt aufgenommen und ein Folgetest vereinbart.', [
      ['Den Versand verantwortlich machen, weil der Versandtermin verfehlt wurde', 'Der letzte Prozessschritt ist nicht automatisch Ursache aller Verzögerungen.'],
      ['Nur die vier frühen Fälle besprechen und den Rest ausschließen', 'Die Daten belegen auch einen nachgelagerten Anteil und damit weiteren Handlungsbedarf.'],
      ['Beide Ursachenabschnitte mit den Beteiligten klären und gemeinsame Optionen bewerten', 'Die Lösung kann den tatsächlichen Prozess verändern, ohne vorschnell eine Person zu beschuldigen.'],
    ]),
  task('K2', 'conflict', build,
    'Im Teamgespräch sprechen zwei Kollegen einander wiederholt die Fähigkeit ab. Für die Frühschicht brauchen beide bis morgen eine Einsatzabsprache.',
    'Was ist die geeignete nächste Handlung?', 0, 'Gespräch und kurzfristige Arbeitsregel',
    'Persönliche Angriffe werden begrenzt. Kurze Unterbrechung, gemeinsame Sachfrage und vorläufige Arbeitsregel sichern die Frühschicht. Die Ursachenklärung wird nachgeholt.', [
      ['Angriffe stoppen, Sachfrage eingrenzen und eine überprüfbare Übergangsregel vereinbaren', 'Die Arbeit bleibt handlungsfähig und der Konflikt kann getrennt bearbeitet werden.'],
      ['Die Wortmeldungen ohne Unterbrechung laufen lassen', 'Die zunehmende Eskalation erschwert eine konkrete Absprache für morgen.'],
      ['Dauerhaft für einen Beteiligten entscheiden und das Gespräch beenden', 'Eine schnelle Entscheidung kann kurzfristig Ordnung schaffen, klärt aber die Ursachen nicht.'],
    ]),
  task('F1', 'development', transfer,
    'Vor einer Einweisung wurden 7 von 10 Prüfprotokollen korrekt ausgefüllt. Danach waren es 9 von 10. Das vereinbarte Ziel lautet 10 von 10 an zwei selbstständigen Durchgängen.',
    'Wie bewertest du die Entwicklung?', 1, 'Lernstand anhand des vereinbarten Ziels',
    'Verbesserung von 7/10 auf 9/10. Die Zielmarke wurde noch nicht erreicht. Ein beobachteter Folgeversuch und konkrete Rückmeldung zum verbleibenden Fehler sind vorgesehen.', [
      ['Ziel erreicht, denn die Fehlerquote sank', 'Der Fortschritt ist erkennbar. Die anspruchsvollere Zielmarke dient weiterhin als Abnahmekriterium.'],
      ['Fortschritt dokumentieren und den vereinbarten Nachweis weiterführen', 'So beeinflusst die Messung die Förderung, ohne den Zielwert rückwirkend zu ändern.'],
      ['Einweisung wiederholen und die zweite Messung verwerfen', 'Die zweite Messung ist ein verwertbarer Befund für gezieltes Training.'],
    ]),
  task('F2', 'development', build,
    'Eine Fachkraft beherrscht den Zuschnitt sicher. Sie möchte mittelfristig Schichtübergaben koordinieren und kann zunächst eine Übergabe begleitet moderieren.',
    'Welche Maßnahme entwickelt die angestrebte Kompetenz am direktesten?', 2, 'Begleitete Verantwortungsübernahme',
    'Eine echte Übergabe wird begleitet moderiert. Ziel ist eine vollständige Rückbestätigung der offenen Arbeit und der Zuständigkeiten.', [
      ['Ausschließlich einen weiteren Zuschnittauftrag zuweisen', 'Das vertieft die vorhandene technische Tätigkeit und bringt wenig Moderationspraxis.'],
      ['Sofort die gesamte Schicht allein koordinieren lassen', 'Für die erstmalige Aufgabe fehlen Rückmeldung und überschaubare Verantwortung.'],
      ['Begleitet moderieren, Feedback einholen und die nächste selbstständige Übergabe vereinbaren', 'Übung und Beobachtung betreffen die gewünschte Koordinationskompetenz.'],
    ]),
  task('A1', 'training', transfer,
    'Der Auszubildende hat die Werkstückprüfung einmal beobachtet. Im Ausbildungsplan steht als nächster Lernschritt, zwei Messwerte unter Anleitung zu prüfen und Abweichungen zu melden.',
    'Welche Aufgabe passt zu seinem Ausbildungsstand?', 0, 'Arbeitsprobe für die Werkstückprüfung',
    'Die ausbildende Person erklärt die Prüfschritte, beobachtet die Arbeitsprobe und lässt die beiden Befunde im Lernnachweis festhalten.', [
      ['Unter Anleitung zwei Messwerte erheben und die Bewertung rückmelden lassen', 'Die Aufgabe entspricht dem vereinbarten Lernschritt und bietet beobachtbare Rückmeldung.'],
      ['Eine komplette Serie selbstständig freigeben lassen', 'Die beobachtete Einführung belegt noch keine eigenständige Freigabekompetenz.'],
      ['Bis zum Ausbildungsende nur weitere Prüfungen beobachten lassen', 'Reine Beobachtung ermöglicht keinen eigenen messbaren Lernfortschritt.'],
    ]),
  task('A2', 'training', build,
    'Der Ausbildungsnachweis nennt nur „Werkstatt“. Die ausbildende Person möchte verfolgen, welche Mess- und Dokumentationsaufgaben tatsächlich geübt wurden.',
    'Welche Ergänzung macht den Lernfortschritt am besten nachvollziehbar?', 2, 'Stichhaltiger Ausbildungsnachweis',
    'Der Nachweis nennt Aufgabe, Zeitraum, Umfang der Begleitung und Lernrückmeldung. Die ausbildende Person und der Auszubildende besprechen den nächsten Lernschritt.', [
      ['Nur die Anwesenheitstage ergänzen', 'Anwesenheit sagt noch nicht, welche Kompetenzen geübt wurden.'],
      ['Den Auftrag der gesamten Abteilung beschreiben', 'Das bildet die tatsächliche Tätigkeit des Auszubildenden nicht hinreichend ab.'],
      ['Eigene Lernaufgabe, Anleitung und Rückmeldung konkret dokumentieren', 'So lassen sich Tätigkeiten und Entwicklung gemeinsam nachvollziehen.'],
    ]),
  task('M1', 'project', transfer,
    'Eine Projektgruppe hat 20 Minuten. Drei Varianten sind vorhanden. IT fordert Datensicherheit, die Werkstatt einfache Bedienung und der Einkauf geringe Folgekosten.',
    'In welcher Reihenfolge moderierst du die Auswahl?', 1, 'Entscheidungsprotokoll der Projektgruppe',
    'Kriterien und Muss-Anforderungen zuerst bestätigen, lösungsneutral je Variante bewerten, Entscheidung und offene Punkte mit Verantwortlichen sichern.', [
      ['Die zuerst vorgestellte Variante ausprobieren und später Kriterien erfassen', 'Die Reihenfolge begünstigt den ersten Vorschlag und erschwert einen transparenten Vergleich.'],
      ['Kriterien festlegen, Varianten daran vergleichen und Entscheidung samt Aufgaben sichern', 'Die Moderation macht den Vergleich nachvollziehbar und verbindet ihn mit einem Folgeauftrag.'],
      ['Jede Variante gleich lang diskutieren und das Ergebnis offenlassen', 'Gleiche Redezeit hilft, ersetzt aber kein vereinbartes Ergebnis oder einen nächsten Schritt.'],
    ]),
  task('M2', 'project', build,
    'Im Projekttermin sprechen nur zwei von fünf Personen. Eine Entscheidung zur Übergabe betrifft auch die drei Personen, die noch keinen Beitrag gegeben haben.',
    'Wie stärkst du die sachliche Beteiligung?', 0, 'Strukturierter Beitrag im Projekttermin',
    'Die Moderation sammelt kurze Einzelbeiträge aller betroffenen Rollen zu denselben Kriterien. Anschließend werden Widersprüche zusammengefasst und geklärt.', [
      ['Alle betroffenen Rollen gezielt nach konkreten Risiken und Vorschlägen fragen', 'Ein strukturierter Beitrag erschließt Informationen, ohne der Gruppe eine Lösung vorzugeben.'],
      ['Die stilleren Personen nach dem Termin nur über die fertige Entscheidung informieren', 'Betroffene Risiken werden erst bekannt, wenn die Entscheidung bereits getroffen ist.'],
      ['Das Gespräch ganz an die beiden Aktiven delegieren', 'Das nutzt Tempo, lässt aber die Perspektiven weiterer betroffener Rollen offen.'],
    ]),
  task('P1', 'presentation', transfer,
    'Die Geschäftsführung hat fünf Minuten. Bei vergleichbarem Auftragsmix gingen verspätete Übergaben von 8/20 auf 4/20 zurück. Die Maßnahme braucht künftig wöchentlich 30 Minuten.',
    'Welche Darstellung unterstützt die Entscheidung über Fortführung?', 2, 'Entscheidungsvorlage mit vergleichbaren Größen',
    'Ziel, 40 % vor und 20 % nach der Maßnahme, Stichprobengröße, wöchentlicher Aufwand und eine konkrete Entscheidungsbitte stehen zusammen auf der Entscheidungsfolie.', [
      ['Mit einer vollständigen Liste aller 40 Zeitstempel beginnen', 'Die Liste ist als Beleg geeignet, nimmt aber der kurzen Entscheidungsvorlage ihren Fokus.'],
      ['Nur „50 % Verbesserung“ melden und Aufwand auslassen', 'Die relative Veränderung braucht Nenner, Ausgangswert und Kosten für eine abgewogene Entscheidung.'],
      ['Ergebnis, Bezugsgröße, Aufwand und beantragte Entscheidung kurz nebeneinander zeigen', 'Die Darstellung verbindet nachgewiesene Wirkung mit der Entscheidung über den laufenden Aufwand.'],
    ]),
  task('P2', 'presentation', build,
    'Eine Präsentation soll Werkstatt und Vertrieb dieselbe Änderung im Ablauf erklären. Beide Teams benötigen heute einen konkreten nächsten Schritt.',
    'Welche Schlussfolie erfüllt den Zweck am besten?', 1, 'Adressatengerechter Abschluss',
    'Die Folie nennt den neuen Übergabepunkt, je Team einen Verantwortlichen, den Starttermin und die erste Kontrolle.', [
      ['Nur den Grund für die Änderung nochmals nennen', 'Der Grund liefert Orientierung, enthält aber noch keine umsetzbare Aufgabe.'],
      ['Übergabepunkt, Zuständigkeit, Termin und Kontrollpunkt je Team benennen', 'Die Teams wissen, wann und wie sie die Änderung anwenden und prüfen.'],
      ['Alle Folien nochmals als Textblock wiederholen', 'Die Wiederholung verdeckt die konkrete Handlung, auf die es zum Abschluss ankommt.'],
    ]),
];

Object.assign(learningProofs, {
  'PE-KETTE-START': { title: 'Ausgangsbeleg zu Fertigmeldungen', proof: 'conflict',
    detail: 'Acht von zwanzig Fertigmeldungen waren verspätet. Die Meldungen der beiden Stationen lassen unterschiedliche Zuordnungen zu. Datierte Übergaben und Sicht der Beteiligten klären.' },
  'PE-KETTE-WAHL': { title: 'Testauftrag zur Übergabe', proof: 'cooperation',
    detail: 'Die Klärung weist wechselnde Zuständigkeiten aus. Ein befristeter Test prüft entweder eine einheitliche Rückbestätigung oder eine begleitete Einweisung mit Feedback.' },
  'PE-KETTE-ERGEBNIS': { title: 'Auswertung des einheitlichen Übergabeverfahrens', proof: 'presentation',
    detail: 'Der Anteil verspäteter Übergaben geht im Test von 8/20 auf 4/20 zurück. Das Verfahren bindet 30 Minuten je Woche. Entscheidung über Fortführung und Folgetermin bleiben dokumentierbar.' },
  'PE-KETTE-COACH': { title: 'Lernstand bei begleiteten Übergaben', proof: 'development',
    detail: 'Neun von zehn Übergaben sind vollständig. Zwei selbstständige Durchgänge mit je zehn vollständigen Übergaben waren vereinbart. Der ergänzende Übungsbedarf bleibt offen.' },
});

const chain = {
  clarify: {
    prompt: 'Acht von zwanzig Fertigmeldungen waren verspätet. Zuschnitt und Montage nennen unterschiedliche Übergaben. Wie eröffnest du die Klärung?',
    evidenceId: 'PE-KETTE-START',
    choices: [
      ['use-observations', 'Datierte Übergaben und Sicht beider Teams klären', 'Der Ausgangswert bleibt sichtbar. Beobachtungen und mögliche Ursachen werden gemeinsam geprüft.', 'choose'],
      ['blame-last', 'Montage als letzte Station verantwortlich machen', 'Die Reihenfolge der Stationen belegt noch keine Ursache für den Rückstand.'],
    ],
  },
  choose: {
    prompt: 'Die Klärung ergibt wechselnde Zuständigkeiten. Das Team erlaubt einen befristeten Test. Welchen Weg wählst du?',
    evidenceId: 'PE-KETTE-WAHL',
    choices: [
      ['test-handover', 'Eine einheitliche Übergabe mit Rückbestätigung testen', 'Der Test greift die fehlende Rückmeldung an der Schnittstelle auf.', 'handover'],
      ['test-coach', 'Eine benannte Person begleitet die Übergaben und übt die Rückmeldung', 'Eine konkrete Tätigkeit bietet dem Team Anleitung und beobachtbaren Lernfortschritt.', 'coach'],
      ['change-plan-only', 'Den Solltermin nach hinten verschieben und die bisherigen Kennzahlen ersetzen', 'Damit ändert sich der Maßstab, aber die wechselnde Zuständigkeit bleibt unklar.'],
    ],
  },
  handover: {
    prompt: 'Nach dem Test sind vier von zwanzig Übergaben verspätet. Das Verfahren braucht 30 Minuten je Woche. Wie legst du die Entscheidung vor?',
    evidenceId: 'PE-KETTE-ERGEBNIS',
    choices: [
      ['present-evidence', 'Quoten, Stichproben, Aufwand und Entscheidungsantrag zusammen vorlegen', 'Dadurch kann die Geschäftsführung beobachtete Wirkung und laufenden Aufwand abwägen.', 'done'],
      ['hide-effort', 'Nur den Rückgang nennen und Arbeitszeit weglassen', 'Die Wirkung allein beantwortet noch nicht, ob sich die Fortführung lohnt.'],
    ],
  },
  coach: {
    prompt: 'Die begleitete Person führt 9 von 10 Übergaben vollständig aus. Ziel sind zwei vollständige Durchgänge mit je 10 von 10. Wie schließt du die Auswertung?',
    evidenceId: 'PE-KETTE-COACH',
    choices: [
      ['retain-target', 'Verbesserung festhalten und einen gezielten erneuten Durchgang vereinbaren', 'Die Förderung knüpft am verbleibenden Fehler an und erhält den vereinbarten Maßstab.', 'done'],
      ['mark-done', 'Die Entwicklung als vollständig abgeschlossen markieren', 'Die bislang beobachtete Verbesserung erfüllt den vereinbarten Nachweis noch nicht.'],
    ],
  },
};

export function projectLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  const tried = new Set();
  let step = 'start';
  for (const id of events) {
    if (step === 'start' && id === 'start') { step = 'clarify'; continue; }
    const scene = chain[step];
    const option = scene?.choices.find(([key]) => key === id);
    if (!option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, title, detail, next] = option;
    tried.add(id);
    evidence.push({ id, title, detail, evidenceId: scene.evidenceId, proof: learningProofs[scene.evidenceId].proof, correct: Boolean(next) });
    if (next) step = next;
  }
  const scene = chain[step];
  return { title: 'Eine unklare Übergabe neu organisieren',
    summary: [step === 'start' ? 'Klärung, befristeten Test und Folgeentscheidung im Team zusammenführen.' :
      scene?.prompt ?? 'Der Test und seine Folgeentscheidung sind belegt.'],
    actions: step === 'start' ? [{ id: 'start', label: 'Führungsfall starten' }] :
      (scene?.choices ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence, complete: step === 'done' };
}
