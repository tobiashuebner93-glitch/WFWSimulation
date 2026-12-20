const areas = {
  purchasing: 'Einkauf und Beschaffung',
  stock: 'Materialwirtschaft und Lagerhaltung',
  flow: 'Wertschöpfungskette',
  method: 'Aspekte der Rationalisierung',
  law: 'Spezielle Rechtsaspekte',
};

export const learningProofs = {
  'V9-BEDARF': { title: 'Bedarfsspiegel der beiden Aufträge', proof: 'purchasing', source: 'BESCHAFFUNG',
    detail: 'Winkel benötigen 4 Stahl und 2 Normteile, Grundplatten 3 Stahl und 3 Normteile. Anfangs frei sind 2 Stahl und 1 Normteil. Die gemeinsame Fehlmenge beträgt 5 Stahl und 4 Normteile.' },
  'V9-ANGEBOTE': { title: 'Stahlbezug bei knapper Lieferfrist', proof: 'purchasing', source: 'BESCHAFFUNG',
    detail: 'Für 6 Stahl kostet der Onlinebezug 6 × 60 € + 18 € = 378 €. Der Großhandel verlangt mindestens 10 Stahl, also 10 × 48 € + 35 € = 515 €. Bei Bestellung an Spieltag 1 erreicht die verspätete Onlinebestellung den Betrieb an Spieltag 5, der Großhandel an Spieltag 4.' },
  'V9-RESERVE': { title: 'Reservierung und freier Bestand', proof: 'inventory', source: 'LAGER',
    detail: 'Beispielbestand: 7 angenommene, verwendbare Stahlteile. Davon sind 4 für Winkel reserviert. Frei verfügbar sind 3. Separat gesperrte Teile zählen nicht zur verwendbaren Menge.' },
  'V9-RAUM': { title: 'Kapazitätsprüfung vor Einlagerung', proof: 'inventory', source: 'LAGER',
    detail: 'Beispiel mit 5 belegten Rohwarenplätzen und 14 Plätzen insgesamt: 9 Teile passen. Ein Eingang mit 10 verwendbaren Teilen überschreitet die Kapazität um 1 Platz. Die gesicherte nächste Handlung ist die Klärung der Platzbelegung oder eine geänderte Lieferung.' },
  'V9-REIHENFOLGE': { title: 'Auftragsweg durch die gemeinsame Werkstatt', proof: 'production', source: 'FERTIGUNG',
    detail: 'Freier oder dem Auftrag zugeordneter Bestand ermöglicht den ersten Arbeitsgang. Danach folgt der zweite Arbeitsgang. Die Fertigware verbleibt im Lager bis zum Ausgang. Jede Stufe belegt Zeit; verbrauchtes Rohmaterial darf kein zweites Mal reserviert werden.' },
  'V9-VERSAND': { title: 'Laufzeit und Frachtkosten', proof: 'shipping', source: 'VERSAND',
    detail: 'Mit einem Arbeitstag bis zur vereinbarten Zustellung erreicht ein sofort verfügbarer Expressversand das Ziel für 65 €. Standardversand benötigt zwei Arbeitstage und kostet 35 €. Beide setzen versandbereite Ware und rechtzeitige Übergabe voraus.' },
  'V9-EMPFANG': { title: 'Getrennte Ausgangs- und Empfangsbelege', proof: 'shipping', source: 'VERSAND',
    detail: 'Beispiel: Versandübergabe Dienstag, Zustellbestätigung Donnerstag. Das Versanddatum ist Dienstag; für einen bis Mittwoch vereinbarten Empfang war die Lieferung einen Arbeitstag zu spät.' },
  'V9-UMSTELLUNG': { title: 'Vergleichsprotokoll für standardisierte Handgriffe', proof: 'improvement', source: 'VERBESSERUNG',
    detail: 'Vergleiche denselben Auftragsmix, Kanäle und Störungen. Stelle die gemessenen Minuten für Wareneingang und Versandvorbereitung sowie Kosten und Bestandsbindung nebeneinander. Weniger Minuten allein belegen keine geringere Kapitalbindung.' },
  'V9-MESSUNG': { title: 'Lagerbindung trotz schnellerer Kommissionierung', proof: 'improvement', source: 'VERBESSERUNG',
    detail: 'Rechenbeispiel: 30 Minuten weniger Handhabung, zugleich steigt der durchschnittliche Bestand vom Wert 200 € auf 300 €. Bei einem Lagerkostensatz von 10 % pro Jahr wachsen die bestandsabhängigen Jahreskosten um 10 €. Zeit- und Kapitalwirkung sind gesondert sichtbar.' },
  'V9-RUEGE': { title: 'Sichtbarer Mangel beim Handelsgeschäft', proof: 'inventory', source: 'LAGER',
    detail: 'Im Fall des beiderseitigen Handelsgeschäfts: eingegangene Menge und sichtbaren Mangel festhalten, betroffene Ware intern sperren und den Verkäufer unverzüglich informieren. Der Rügebeleg verweist auf Bestellung und Wareneingang. Die interne Sperre allein weist keine Meldung an den Verkäufer nach.' },
  'V9-RET': { title: 'Kundenretoure im Sperrbestand', proof: 'shipping', source: 'RUECKLAUF',
    detail: 'Die Kundenretoure erhält einen eigenen Beleg mit Bezug zur zugestellten Sendung. Das zurückgesandte Teil bleibt bis zur Prüfung getrennt von frei verfügbarem Bestand. Ersatz braucht eine freigegebene Einheit und einen eigenen Ausgang.' },
  'V9-ADRESSAT': { title: 'Mangel und Transportschaden getrennt dokumentieren', proof: 'shipping', source: 'RUECKLAUF',
    detail: 'Liefert der Verkäufer bereits mangelhafte Ware, ist der Einkaufsbeleg relevant. Liegt ein eigenständiger Schaden während der Obhut des Frachtführers vor, sind zusätzlich Transportauftrag, Übergabe und Empfangsnachweis zu sichern. Die Prüfung des konkreten Anspruchs bleibt erforderlich.' },
};

function task(id, field, evidenceId, level, question, correct, choices) {
  return {
    id, area: areas[field], level, question, correct, evidenceId, proof: learningProofs[evidenceId].proof,
    answers: choices.map(([label, feedback]) => ({ label, feedback })),
  };
}

export const learningTasks = [
  task('V9-L01', 'purchasing', 'V9-BEDARF', 'Aufbauwissen',
    'Welcher gemeinsame Nettobedarf ergibt sich, wenn für Winkel und Grundplatten noch nichts bestellt ist?', 1, [
      ['7 Stahl und 5 Normteile', 'Das ist der Bruttobedarf der Aufträge. Der verfügbare Anfangsbestand senkt den Einkaufsbedarf.'],
      ['5 Stahl und 4 Normteile', 'Ziehe vom Auftragsbedarf 7 Stahl und 5 Normteile den freien Anfangsbestand 2 Stahl und 1 Normteil ab.'],
      ['2 Stahl und 1 Normteil', 'Das ist der freie Anfangsbestand. Er deckt die beiden Aufträge nur zum Teil.'],
    ]),
  task('V9-L02', 'purchasing', 'V9-ANGEBOTE', 'Transferwissen',
    'Der Betrieb bestellt an Spieltag 1 und benötigt 6 Stahl spätestens an Spieltag 4. Online kostet die Bestellung weniger, erreicht das Werk im Fall aber erst an Spieltag 5. Welche Entscheidung ist bei ausreichendem Lagerplatz tragfähig?', 2, [
      ['Online bestellen und den bestätigten Fertigungsbeginn beibehalten.', 'Der niedrigere Preis gleicht die verspätete Werkstattversorgung am bestätigten Starttag nicht aus.'],
      ['Beim Großhandel nur 6 Stahl zum angebotenen Stückpreis abrufen.', 'Der Preis setzt eine Mindestmenge von 10 voraus. Ein Mengenangebot für 6 ist im Fall nicht bestätigt.'],
      ['Großhandel mit 10 Teilen prüfen und die zusätzliche Lagerbindung begründen.', 'Der Großhandel erreicht das Werk an Spieltag 4. Die Bestellung kostet 515 € und bindet Bestand über den Bedarf hinaus.'],
    ]),
  task('V9-L03', 'stock', 'V9-RESERVE', 'Grundwissen',
    'Wie viele Stahlteile stehen für einen weiteren Auftrag bereit, wenn 7 einsetzbar sind und 4 bereits reserviert wurden?', 0, [
      ['3 Teile', '7 verwendbare Teile abzüglich 4 reservierter Teile ergeben 3 freie Teile.'],
      ['7 Teile', 'Eine bestehende Reservierung steht weiterhin physisch im Lager, ist aber für einen anderen Auftrag gebunden.'],
      ['11 Teile', 'Reservierte Mengen sind Teil der verwendbaren Bestandsmenge und werden nicht hinzugezählt.'],
    ]),
  task('V9-L04', 'stock', 'V9-RAUM', 'Transferwissen',
    'Im Rohwarenlager sind 5 von 14 Plätzen belegt. Ein vollständig verwendbarer 10er-Eingang steht an. Wie gehst du vor?', 2, [
      ['Alle 10 Teile einlagern und den Bestand erst bei der Fertigung aktualisieren.', 'Die Kapazität wäre bereits am Eingang überschritten. Der spätere Verbrauch beseitigt die frühere Überbelegung nicht.'],
      ['Einen Lagerplatz für jeden reservierten Auftrag als frei behandeln.', 'Reservierung verändert die Verfügbarkeit, aber nicht die physische Belegung.'],
      ['Einen Platz freimachen oder eine geänderte Lieferung vereinbaren, bevor alle Teile eingebucht werden.', '9 Teile finden Platz. Die Einlagerung aller 10 braucht einen weiteren freien Platz.'],
    ]),
  task('V9-L05', 'flow', 'V9-REIHENFOLGE', 'Aufbauwissen',
    'Beide Aufträge teilen die Arbeitszeit. Ein Auftrag hat reserviertes Material und Arbeitsgang 1 abgeschlossen. Was macht ihn versandbereit?', 0, [
      ['Arbeitsgang 2 abschließen und den Zugang als Fertigware nachvollziehbar erfassen.', 'Der zweite Schritt baut auf dem ersten auf. Erst der Fertigwarenzugang steht für Versandvorbereitung und Ausgang bereit.'],
      ['Den zweiten Arbeitsgang als erledigt buchen, weil das Material bereits reserviert war.', 'Materialzuordnung ersetzt weder die Bearbeitung noch ihren Zeitverbrauch.'],
      ['Den nächsten Auftrag vorziehen und den ersten bei der Versandübergabe als fertig melden.', 'Der tatsächliche Arbeitsfortschritt und die für den Versand benötigte Fertigware würden auseinanderfallen.'],
    ]),
  task('V9-L06', 'flow', 'V9-VERSAND', 'Transferwissen',
    'Versandfertige Ware muss in einem Arbeitstag beim Kunden sein. Für diese Zeit steht Express zur Verfügung. Welche Entscheidung passt zur Zusage?', 1, [
      ['Standard wählen, weil die Übergabe an den Dienstleister heute erfolgt.', 'Die Kundenfrist bezieht sich auf den Empfang. Die Übergabe erfüllt sie bei zwei Tagen Laufzeit nicht allein.'],
      ['Express wählen und 30 € Mehrkosten gegen die Einhaltung der Frist abwägen.', 'Express kostet 65 € statt 35 € und erreicht das Ziel bei rechtzeitiger Übergabe in einem Arbeitstag.'],
      ['Bis morgen auf eine weitere Bestellung warten, um gemeinsam per Express zu versenden.', 'Damit beginnt die eintägige Laufzeit zu spät für die heutige Auftragszusage.'],
    ]),
  task('V9-L07', 'flow', 'V9-EMPFANG', 'Transferwissen',
    'Übergabe Dienstag, bestätigter Empfang Donnerstag, zugesagt war Mittwoch. Welche Aussage gehört in den Liefertreuebericht?', 2, [
      ['Pünktlich, weil die Sendung vor Mittwoch abging.', 'Eine fristgerechte Übergabe unterscheidet sich von einem bis Mittwoch vereinbarten Empfang.'],
      ['Status offen, bis der Lagerbestand korrigiert ist.', 'Die Empfängerbestätigung belegt den Lieferzeitpunkt unabhängig von einer möglichen weiteren Lagerklärung.'],
      ['Einen Arbeitstag verspätet; Ausgang und Empfang getrennt dokumentieren.', 'Der Empfang am Donnerstag verfehlt die Zusage. Beide Daten unterstützen die Ursachenanalyse.'],
    ]),
  task('V9-L08', 'method', 'V9-UMSTELLUNG', 'Aufbauwissen',
    'Welche Vergleichsbasis zeigt, ob standardisierte Handgriffe die Logistik verbessert haben?', 0, [
      ['Gleiche Aufträge, Lieferwege und Störungen mit und ohne Standard; Minuten und Kosten gemeinsam prüfen.', 'Damit können beobachtete Unterschiede dem Ablauf zugeordnet werden. Bestandsbindung und Lieferziel bleiben sichtbar.'],
      ['Ein kleineres Auftragslos mit Standard gegen ein größeres Los ohne Standard vergleichen.', 'Weniger Arbeit durch die kleinere Menge lässt sich nicht von der Ablaufwirkung trennen.'],
      ['Die schnellste Schicht als Referenz für alle Abläufe verwenden.', 'Eine einzelne Schicht berücksichtigt weder vergleichbare Aufträge noch Störungen.'],
    ]),
  task('V9-L09', 'method', 'V9-MESSUNG', 'Transferwissen',
    'Die Kommissionierung spart 30 Minuten. Zugleich steigt der durchschnittliche Bestand von 200 € auf 300 €. Was zeigt der Vergleich bei 10 % Lagerkostensatz pro Jahr?', 1, [
      ['Die Maßnahme spart Zeit und senkt die jährlichen Bestandskosten um 10 €.', 'Mit dem höheren Bestandswert steigen die bestandsabhängigen Kosten. Die Wirkung des Zeitgewinns ist gesondert zu bewerten.'],
      ['30 Minuten weniger Handhabung, aber 10 € höhere bestandsabhängige Jahreskosten.', '100 € zusätzliche Bindung mal 10 % ergeben 10 € Mehrkosten im Jahr. Zeitgewinn und Bindung wirken in unterschiedliche Richtungen.'],
      ['100 € höhere jährliche Lagerkosten.', '100 € ist der zusätzliche gebundene Wert. Die jährlichen Kosten daraus ergeben sich erst mit dem Kostensatz.'],
    ]),
  task('V9-L10', 'law', 'V9-RUEGE', 'Aufbauwissen',
    'Der Großhandelseingang im beiderseitigen Handelsgeschäft enthält ein sichtbares beschädigtes Teil. Was erfasst die Werkstatt?', 0, [
      ['Eingang und Mangel dokumentieren, betroffenes Teil sperren und den Verkäufer unverzüglich informieren.', 'Damit bleiben verwendbarer Bestand und Meldung getrennt nachvollziehbar. Der Rügebeleg verweist auf den tatsächlichen Eingang.'],
      ['Teil intern sperren und die Reklamation erst nach dem geplanten Fertigungsbeginn entscheiden.', 'Die interne Sperre schützt die Fertigung, erfüllt aber allein keine unverzügliche Anzeige an den Verkäufer.'],
      ['Alle Teile als einwandfrei buchen und den Einkaufspreis im Monatsabschluss korrigieren.', 'Eine Preisänderung dokumentiert weder den tatsächlichen Eingangszustand noch die Meldung oder Klärung.'],
    ]),
  task('V9-L11', 'law', 'V9-RET', 'Transferwissen',
    'Ein Kunde sendet eine bereits zugestellte, beanstandete Einheit zurück. Wie verfolgt die Werkstatt die Ersatzentscheidung?', 2, [
      ['Die Einheit sofort frei einlagern, weil sie physisch eingegangen ist.', 'Der physische Eingang bestätigt noch keine Verwendbarkeit. Freigabe und Sperrbestand bleiben getrennt.'],
      ['Den ursprünglichen Versand löschen und den Ersatz unter derselben Ausgangsbuchung erfassen.', 'Das macht Erstlieferung, Rücklauf und Ersatz ununterscheidbar.'],
      ['Eigenen Rücklaufbeleg und Sperrbestand erfassen sowie Ersatz gesondert ausbuchen.', 'Die Kette verbindet Erstlieferung, Rücklauf und neuen Ausgang. Jede Mengenbewegung bleibt nachvollziehbar.'],
    ]),
  task('V9-L12', 'law', 'V9-ADRESSAT', 'Transferwissen',
    'Ein Schaden zeigt sich bei Empfang nach einem Transporteinsatz. Was sollte die Werkstatt vor der Zuordnung des Vorgangs sichern?', 1, [
      ['Nur die Einkaufsrechnung, da Übernahme und Ablieferung für die Ursachenklärung unerheblich sind.', 'Die Rechnung hilft beim Einkaufsbezug. Transportbelege können Zeitpunkt und Zuständigkeit zusätzlich klären.'],
      ['Einkaufs-, Übergabe-, Transport- und Empfangsdaten, damit Mangel und Transportschaden getrennt geprüft werden können.', 'Die Belege helfen, den Schadenszeitpunkt und das passende Vertragsverhältnis zu bestimmen.'],
      ['Nur die Kundenretoure und den Betrag einer schon festgelegten Erstattung.', 'Eine Rücksendung belegt weder automatisch den Schadenszeitpunkt noch einen Zahlungsanspruch.'],
    ]),
];

const first = 'missing';
const done = 'done';
const chain = {
  missing: {
    prompt: 'Beide Aufträge brauchen mehr Material als frei verfügbar. Womit klärst du den nächsten Einkauf?',
    evidenceId: 'V9-BEDARF',
    options: [
      ['plan-net', 'Fehlmengen nach freiem Lagerbestand feststellen', 'Die Werkstatt plant 5 Stahl und 4 Normteile ein. Damit kann sie Termine, Mengen und Kosten passend vergleichen.', 'route'],
      ['plan-gross', 'Bruttobedarf ohne Anfangsbestand bestellen', 'Der freie Bestand bleibt dabei unberücksichtigt und kann zusätzliche Lagerfläche und Geld binden.'],
    ],
  },
  route: {
    prompt: 'Der Onlinezugang ist verspätet. Der Großhandel bietet rechtzeitig eine größere Menge an. Eine Auftragsverschiebung wäre mit ausdrücklicher Kundenzusage möglich. Welche Vorgehensweise prüfst du?',
    evidenceId: 'V9-ANGEBOTE',
    options: [
      ['route-wholesale', 'Großhandel mit Mindestmenge und verfügbarem Platz prüfen', 'Die frühere Versorgung kann den Termin halten. Die Mehrmenge kostet Platz und bindet Kapital.', 'inspect'],
      ['route-confirm', 'Verschiebung mit dem Kunden abstimmen und online beschaffen', 'Ein neuer bestätigter Termin kann den günstigeren Bezug ermöglichen. Der Wareneingang bleibt Voraussetzung der Fertigung.', 'confirm'],
      ['route-assume', 'Verspäteten Onlinezugang als pünktlich behandeln', 'Der erwartete Eingang muss zur realen Lieferlage passen, sonst plant die Werkstatt mit Material, das noch fehlt.'],
    ],
  },
  inspect: {
    prompt: 'Beim Großhandelseingang ist ein Stahlteil sichtbar beschädigt. Wie sicherst du die Weiterarbeit?',
    evidenceId: 'V9-RUEGE',
    options: [
      ['inspect-notice', 'Schadteil sperren, Eingang dokumentieren und Verkäufer unverzüglich informieren', 'Qualitätssperre, Rüge und mögliche Nachlieferung lassen sich demselben Eingang zuordnen.', done],
      ['inspect-use', 'Das beschädigte Teil zusammen mit dem übrigen Material als verwendbar buchen', 'Der Auftrag könnte mit fehlerhaftem Material starten und weiteren Ausschuss verursachen.'],
    ],
  },
  confirm: {
    prompt: 'Der Kunde hat den Folgetermin bestätigt. Worauf stützt du die neue Fertigungsfreigabe?',
    evidenceId: 'V9-REIHENFOLGE',
    options: [
      ['confirm-stock', 'Tatsächlichen Eingang prüfen, Material reservieren und abhängige Schritte einplanen', 'Die Reihenfolge verbindet den bestätigten Termin mit dem tatsächlich verfügbaren Material.', done],
      ['confirm-book', 'Die Bestellung als verwendbaren Zugang behandeln und sofort beginnen', 'Erwarteter Bestand ist noch kein verwendbares Material. Die Freigabe wäre zu früh.'],
    ],
  },
};

export function projectLearning(events) {
  if (!Array.isArray(events)) throw new TypeError('Lernentscheidungen müssen als Liste vorliegen.');
  const evidence = [];
  let started = false;
  let step = first;
  const tried = new Set();
  for (const id of events) {
    if (!started && id === 'start') {
      started = true;
      continue;
    }
    const scene = chain[step];
    const option = scene?.options.find(([key]) => key === id);
    if (!started || !option || tried.has(id)) throw new Error('Diese Lernentscheidung ist nicht verfügbar.');
    const [, label, detail, next] = option;
    evidence.push({
      id, title: label, detail, proof: learningProofs[scene.evidenceId].proof,
      evidenceId: scene.evidenceId, correct: Boolean(next),
    });
    tried.add(id);
    if (next) step = next;
  }
  const scene = chain[step];
  return {
    title: 'Beschaffung bei knapper Lieferfrist',
    summary: [!started ? 'Führe beide Aufträge durch eine Lieferstörung und begründe deine Entscheidung.' :
      scene?.prompt ?? 'Die Werkstatt hat den Bedarf berechnet, den Lieferweg gewählt und die Materialfreigabe gesichert.'],
    actions: !started ? [{ id: 'start', label: 'Logistikfall starten' }] :
      (scene?.options ?? []).filter(([id]) => !tried.has(id)).map(([id, label]) => ({ id, label })),
    evidence,
    complete: step === done,
  };
}
