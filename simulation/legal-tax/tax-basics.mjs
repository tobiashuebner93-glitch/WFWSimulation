export const taxCases = Object.freeze([
  Object.freeze({
    id: 'S03-01', title: 'Ertragsteuer vorbereiten',
    evidence: 'STAMM-03 · Eine Person betreibt die Werkstatt als Einzelunternehmen. Vergleichsbeleg STAMM-03B: Eine GmbH mit Sitz und Geschäftsleitung im Inland betreibt dieselbe Werkstatt. Der Handelsgewinn beträgt in beiden Varianten 18.000 €. Die steuerliche Überleitung fehlt.',
    decision: 'Welchen Vorgang legst du für die weitere Bearbeitung an?',
    options: Object.freeze({ reconcile: 'Einkommensteuer bzw. Körperschaftsteuer zuordnen und Überleitung anfordern',
      book: 'Bei beiden Betrieben sofort eine Körperschaftsteuerzahlung auslösen' }),
    expected: 'reconcile', document: 'ANF-03',
    feedback: 'Der Gewinn des Einzelunternehmens ist der natürlichen Person zuzuordnen. Die GmbH ist eigenes Körperschaftsteuersubjekt. Für beide Varianten fehlt die steuerliche Überleitung.',
    rejection: 'Die Rechtsformen haben unterschiedliche Steuersubjekte. Ohne Überleitung ist aus dem Handelsgewinn kein Steuerbetrag ableitbar.',
    source: 'https://www.gesetze-im-internet.de/estg/__2.html',
    secondarySource: 'https://www.gesetze-im-internet.de/kstg_1977/__1.html',
  }),
  Object.freeze({
    id: 'S04-01', title: 'Gewerbesteuer vorbereiten',
    evidence: 'STAMM-04 · Inländische gewerbliche Werkstatt mit bestätigter Gemeinde. Der Gewinn aus dem Gewerbebetrieb ist dokumentiert. Hinzurechnungen, Kürzungen und der Hebesatz der maßgeblichen Gemeinde fehlen.',
    decision: 'Was veranlasst du aus der Werkstattverwaltung?',
    options: Object.freeze({ collect: 'Gewerbeertrag abstimmen und den geltenden Hebesatz zur Gemeinde nachfordern',
      copy: 'Handelsgewinn direkt als Gewerbesteuerforderung übernehmen' }),
    expected: 'collect', document: 'ANF-04',
    feedback: 'Gewinn, Gewerbeertrag und Steuerbetrag sind getrennte Größen. Die Anfrage fordert Überleitung und Hebesatz an.',
    rejection: 'Der Handelsgewinn beantwortet weder die Höhe des Gewerbeertrags noch die des Hebesatzes.',
    source: 'https://www.gesetze-im-internet.de/gewstg/__7.html',
    secondarySource: 'https://www.gesetze-im-internet.de/gewstg/__16.html',
  }),
  Object.freeze({
    id: 'S05-01', title: 'Abführungen aus Arbeitslohn vorbereiten',
    evidence: 'LOHN-05 · Arbeitnehmer und Bruttolohn sind belegt. Die Lohnsteuerabzugsmerkmale und die Sozialversicherungsdaten fehlen. Es liegt noch keine freigegebene Abrechnung vor.',
    decision: 'Was gibst du der Lohnstelle als nächsten Auftrag?',
    options: Object.freeze({ request: 'Lohnsteuer- und SV-Nachweise getrennt anfordern und Zahlungsfreigabe offen lassen',
      estimate: 'Den synthetischen V4-Abzug als Steuer- und Beitragszahlung übernehmen' }),
    expected: 'request', document: 'ANF-05',
    feedback: 'Die Lohnstelle erhält einen Auftrag für die zwei getrennten Belegwege. Ohne vollständige Daten gibt es keinen freigegebenen Zahlungsbetrag.',
    rejection: 'Ein Szenarioabzug belegt weder die Lohnsteuer noch die Sozialversicherungsbeiträge dieser Person.',
    source: 'https://www.gesetze-im-internet.de/estg/__41a.html',
    secondarySource: 'https://www.gesetze-im-internet.de/sgb_4/__28e.html',
  }),
]);

export function applyTaxDecision(records, caseId, action) {
  const item = taxCases.find(candidate => candidate.id === caseId);
  if (!item || !Object.hasOwn(item.options, action)) throw new Error('Unbekannte Fallentscheidung.');
  if (records.some(record => record.caseId === caseId)) {
    return { records, message: 'Die Anforderung ist bereits erfasst.' };
  }
  if (action !== item.expected) return { records, message: item.rejection };
  const record = { caseId, id: item.document, action, amountCents: null, paymentStatus: 'PENDING' };
  return { records: [...records, record], message: item.feedback };
}
