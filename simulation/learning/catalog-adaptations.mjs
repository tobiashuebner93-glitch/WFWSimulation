import { learningTasks as marketMinimum } from '../marketing/learning.mjs';
import { qualityLearningTasks as marketQuality } from '../marketing/quality-learning.mjs';
import { learningTasks as leadershipMinimum } from '../leadership/learning.mjs';
import { qualityLearningTasks as leadershipQuality } from '../leadership/quality-learning.mjs';

const marketFields = { planning: 'marketingplanung', mix: 'marketinginstrumente', sales: 'vertriebsmanagement',
  results: 'vertriebsmanagement', international: 'international', legal: 'recht' };
const leadershipFields = { cooperation: 'kommunikation-kooperation', talk: 'mitarbeitergespraeche',
  conflict: 'konfliktmanagement', development: 'mitarbeiterfoerderung', training: 'ausbildung',
  project: 'projektgruppenmoderation', presentation: 'praesentation' };
const marketConsequences = [
  'Ersatzbedarf kann zum zugesagten Termin gedeckt werden.', 'Die auf qualifizierte Anfragen bezogene Abschlussquote wird vergleichbar.',
  'Prüfleistung und Marktversprechen stimmen überein.', 'Die Kanalwahl berücksichtigt die tatsächlich verbleibenden 23 beziehungsweise 13 Euro.',
  'Die Werkstatt kann das Marketingbudget auf seine Absatzschwelle von zwölf Stück prüfen.',
  'Nach Zustimmung des Kunden lässt sich die Gesamtmenge in zwei Teillieferungen einplanen.',
  'Der Kunde kann trotz abweichendem Termin umplanen, der Folgeauftrag bleibt offen.',
  'Frachtkosten und Verantwortlichkeit gehen in die Angebotsmarge ein.',
  'Der Termin kann im vereinbarten Zeitfenster geplant werden.',
  'Die Werkstatt löst vor Annahme des geänderten Antrags keine verbindliche Fertigungsplanung aus.',
  'Der Vertriebsversand bleibt ohne Einwilligung gesperrt.', 'Der bestätigte Preis bleibt im Auftragsnachweis erhalten.',
  'Der Testlauf weist fünf zusätzliche Verkäufe als Schätzung aus.',
  'Der Kanalvergleich misst qualifizierte Anfragen und zeigt den Bedarf an Kapazitätsprüfung.',
  'Im Partnerkanal bleibt der kalkulierte Zielbeitrag bei 82,23 Euro Angebotspreis erreichbar.',
  'Die Werkstatt nutzt 80 Engpassminuten für den höheren Gesamtbeitrag.',
  'Die Wiederkaufsquote bleibt auf das vollständige 90-Tage-Fenster bezogen.',
  'Das Team erkennt rechtzeitig 100 Euro niedrigeren Beitrag im stärkeren Euro-Szenario.',
  'Einkauf und Technik erhalten dieselbe abgestimmte Lieferzusage.',
  'Der Marktauftritt verspricht nur belegbare Lieferbarkeit.',
];
const leadershipConsequences = [
  'Die Schicht übernimmt offene Punkte mit eindeutigem Verantwortlichen.', 'Die Nachtschicht kann auf dieselbe belegte Terminlage zugreifen.',
  'Das nächste Gespräch wird an überprüfbaren Beobachtungen ausgerichtet.', 'Die Leitung kann den vereinbarten Erfolg am Folgetermin messen.',
  'Montage und Qualität erhalten eine abgestimmte Freigaberegel.', 'Der ungelöste Engpass wird mit Verantwortlichkeit weitergegeben.',
  'Die Förderung kann nach Praxisbeobachtung bewertet werden.', 'Der Förderplan berücksichtigt Zeit und beobachtbaren Transfer.',
  'Die Lernaufgabe bleibt im begleiteten Bereich.', 'Der Lernerfolg wird als Fachbeleg statt nur als Anwesenheit festgehalten.',
  'Die Projektgruppe verhandelt Alternativen in einer klaren Reihenfolge.', 'Die Verantwortlichen können die protokollierte Entscheidung umsetzen.',
  'Die Leitung erhält eine Vorlage mit Entscheidungsbedarf.', 'Das Team erhält die zur Durchführung nötige technische Erläuterung.',
  'Der Kommunikationspilot kann anhand gleicher Antwortfristen fortgeführt werden.', 'Die Nachtwache kann mit einer eindeutig gültigen Planfassung arbeiten.',
  'Feedback wird einer konkreten Beobachtung und einer prüfbaren Wirkung zugeordnet.', 'Die Leitung erkennt, welche Änderung nach der Arbeitsprobe trägt.',
  'Der Termin- und Qualitätskonflikt bleibt für beide Fachrollen sichtbar.', 'Die Vertretungsplanung berücksichtigt die Ursache des wiederkehrenden Engpasses.',
  'Die Praxisbeobachtung trennt Zielerreichung und noch offenen Förderbedarf.', 'Eine nachweisbare Fördermaßnahme wird bei der nächsten Aufgabe berücksichtigt.',
  'Begleitung und Verantwortlichkeit bleiben während der Unterweisung geklärt.', 'Die zweite Übung beginnt mit nachvollziehbarem Lernstand.',
  'Die Projektgruppe kann die kleinere Erprobung gezielt auswerten.', 'Die Umsetzung wird nach belegter Rückmeldung nachgesteuert.',
  'Die Freigaberunde kann Nutzen, Aufwand und Handlungsbedarf vergleichen.', 'Das ausgewählte Format liefert dem Adressaten die entscheidungsrelevanten Informationen.',
];
function convert(tasks, areaId, code, fields, version, metric, consequences) {
  return tasks.map((task, index) => ({
    id: 'V12-EVT-' + task.id,
    areaId,
    difficulty: task.level === 'Transferwissen' ? 'transfer' : 'applied',
    competenceId: code + fields[task.proof.replace(/^q-/, '')],
    context: task.context,
    question: task.question,
    options: task.answers.map(choice => choice.label),
    correctOption: 'ABCD'[task.correct],
    explanation: task.answers[task.correct].feedback,
    companyEffect: consequences[index],
    source: version + ' · freigegebene Lernaufgabe ' + task.id + ' · Wirkungszuordnung für V12 ergänzt',
    contentReview: 'pending-v12',
    effectMetric: metric,
  }));
}
export const marketAdaptations = convert([...marketMinimum, ...marketQuality], 'marketing-vertrieb', 'wfprv5-4-', marketFields, 'V10', 'reputation', marketConsequences);
export const leadershipAdaptations = convert([...leadershipMinimum, ...leadershipQuality], 'fuehrung-zusammenarbeit', 'wfprv5-5-', leadershipFields, 'V11', 'motivation', leadershipConsequences);
