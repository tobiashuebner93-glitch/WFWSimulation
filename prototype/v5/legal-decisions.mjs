const bgb = 'https://www.gesetze-im-internet.de/bgb/';
const statutes = 'https://www.gesetze-im-internet.de/';

export const legalCases = [
  {
    id: 'R03-01', title: 'Nacherfüllung einplanen', source: bgb + '__439.html',
    evidence: 'LS-301 und MANGEL-301 · 25.01.2027: Die gelieferten Winkel unterschreiten das vereinbarte Maß. Der Kunde hat rechtzeitig gerügt und verlangt mangelfreien Ersatz. Zwei Fertigungsstunden sind bis 28.01. verfügbar.',
    accepted: ['Ersatzauftrag einplanen', 'Ersatzposition für den 28.01. mit 120 Minuten angelegt.',
      { id: 'ERS-301', source: 'LS-301', due: '2027-01-28', reservedMinutes: 120 }],
    rejected: ['Vertrag automatisch rückabwickeln', 'Der belegte Mangel führt hier zuerst zur Nacherfüllung.'],
  },
  {
    id: 'R04-01', title: 'Fälligkeit und Verzug unterscheiden', source: bgb + '__286.html',
    evidence: 'LS-401 / AR-401 · Lieferung und Rechnungszugang am 01.02.2027. Die Forderung ist im Test sofort fällig. Kein kalendermäßig vereinbarter Termin, keine Ausnahme von der Mahnung. Der Schuldner hat die Nichtleistung zu vertreten. MA-401 belegt Mahnungszugang am 02.02.2027.',
    accepted: ['Verzug nach Mahnungszugang erfassen', 'Fälligkeit 01.02., Verzug ab belegtem Zugang am 02.02. Die Forderung bleibt offen.',
      { id: 'VE-401', source: 'MA-401', effectiveDate: '2027-02-02', receivable: 'overdue' }],
    rejected: ['Verzug bereits am 01.02. buchen', 'Für diesen Fall ist am 01.02. nur die Fälligkeit belegt.'],
  },
  {
    id: 'R04-02', title: 'Rechtzeitigen Zahlungseingang zuordnen', source: bgb + '__286.html',
    evidence: 'LS-401 / AR-401 · Derselbe Fälligkeitsfall. ZE-401 belegt zusätzlich die Vollzahlung am 01.02.2027.',
    accepted: ['Zahlungsbeleg zuordnen', 'Der Vollzahlungsbeleg schließt die Forderung am 01.02. Ein Verzug entsteht nicht.',
      { id: 'AUS-401', source: 'ZE-401', effectiveDate: '2027-02-01', receivable: 'settled' }],
    rejected: ['Trotz Zahlung mahnen', 'Mit dem belegten Zahlungseingang ist die Forderung erfüllt.'],
  },
  {
    id: 'R05-01', title: 'Vertretung der GmbH prüfen', source: statutes + 'gmbhg/__35.html',
    evidence: 'REG-501 · Zwei Geschäftsführer vertreten gemeinsam. SIG-A/501 liegt vor. Einzelvollmacht, Bürgschaft und spätere Genehmigung sind ausgeschlossen.',
    accepted: ['Zweite Unterschrift nachweisen und freigeben', 'SIG-B/501 vervollständigt die Vertretung. Vertragspartnerin bleibt die GmbH.',
      { id: 'FREI-501', source: 'SIG-B/501', counterparty: 'GmbH', personalGuarantee: false }],
    rejected: ['Mit einer einzigen Unterschrift freigeben', 'Die dokumentierte Gesamtvertretung erfordert beide Unterschriften.'],
  },
  {
    id: 'R06-01', title: 'Handelsrüge absenden', source: statutes + 'hgb/__377.html',
    evidence: 'WE-601 · Beiderseitiges Handelsgeschäft. Sofort sichtbarer Mangel bei Lieferung am 25.01.2027. Keine Ausnahme oder Begründung für spätere Anzeige.',
    accepted: ['Mangel am selben Tag mit Nachweis melden', 'Absendung am 25.01. ist dokumentiert und dem Eingang zugeordnet.',
      { id: 'RUEGE-601', source: 'WE-601', sentDate: '2027-01-25' }],
    rejected: ['Meldung ohne Grund zwei Wochen zurückhalten', 'Diese verzögerte Meldung ist im konkreten Fall verspätet.'],
  },
  {
    id: 'R07-01', title: 'Arbeitszeit und Ruhepausen planen', source: statutes + 'arbzg/__4.html',
    evidence: 'PLAN-701 · Volljährige Fachkraft. Vorheriges Dienstende 17:30 Uhr, neuer Dienstbeginn 08:00 Uhr. Acht Stunden tatsächliche Arbeit. Die Pause ist im Voraus festgelegt und arbeitsfrei.',
    accepted: ['08:00–12:00, Pause bis 12:30, Arbeit bis 16:30', '480 Arbeitsminuten und 30 Minuten Pause sind dokumentiert. Der Arbeitsplan ist freigegeben.',
      { id: 'FREI-701', source: 'PLAN-701', workMinutes: 480, breakMinutes: 30, restMinutes: 870 }],
    rejected: ['08:00–16:00 ohne Pause einplanen', 'Der Plan enthält keine erforderliche Ruhepause.'],
  },
  {
    id: 'R08-01', title: 'Urlaubswunsch entscheiden', source: statutes + 'burlg/__7.html',
    evidence: 'URL-801 · Verfügbarer Urlaub ist belegt. Beantragt ist der 05.02.2027 wegen eines belegten persönlichen Grundes als einzelner Urlaubstag. Der Urlaubsanspruch beträgt mehr als zwölf Werktage. Ein weiterer Teil umfasst mindestens zwölf aufeinanderfolgende Werktage. Keine entgegenstehenden dringenden Betriebsbelange oder vorrangigen Wünsche im Fall.',
    accepted: ['Urlaub am beantragten Tag dokumentieren', 'Ein Urlaubstag ist dem Antrag zugeordnet.',
      { id: 'FREI-801', source: 'URL-801', date: '2027-02-05', leaveDays: 1 }],
    rejected: ['Urlaub ohne vorliegenden Grund ablehnen', 'Für die Ablehnung fehlt in diesem Fall ein belegter Grund.'],
  },
  {
    id: 'R09-01', title: 'Schicht nach spätem Dienstende freigeben', source: statutes + 'arbzg/__5.html',
    evidence: 'PLAN-901 · Volljährige Fachkraft im Metallbetrieb ohne einschlägige Ausnahme. Vorheriges Arbeitsende 22:00 Uhr, Frühdienst ursprünglich 08:00 Uhr.',
    accepted: ['Frühdienst ab 09:00 Uhr planen', 'Elf Stunden ununterbrochene Ruhezeit sind im korrigierten Plan belegt.',
      { id: 'FREI-901', source: 'PLAN-901', start: '09:00', restMinutes: 660 }],
    rejected: ['Frühdienst ab 08:00 Uhr freigeben', 'Von 22:00 bis 08:00 liegen nur zehn Stunden Ruhezeit vor.'],
  },
  {
    id: 'R10-01', title: 'Mehrarbeit mit Ausgleich prüfen', source: statutes + 'arbzg/__3.html',
    evidence: 'PLAN-1001 · Volljährige Fachkraft im Metallbetrieb. 144 Werktage im dokumentierten 24-Wochen-Ausgleich. Variante A 1.152 Nettostunden, Variante B 1.176 Nettostunden. Maximaltag jeweils zehn Stunden. Pausen und Ruhezeiten separat geprüft.',
    accepted: ['Variante A mit 1.152 Stunden freigeben', 'Im dokumentierten Zeitraum ergeben sich acht Nettostunden je Werktag im Durchschnitt.',
      { id: 'FREI-1001', source: 'PLAN-1001', workingDays: 144, netHours: 1152, averageHours: 8 }],
    rejected: ['Variante B mit 1.176 Stunden freigeben', 'Die Einhaltung von zehn Stunden pro Tag genügt hier nicht. Der dokumentierte Durchschnitt überschreitet acht Stunden.'],
  },
  {
    id: 'R11-01', title: 'Schuldner einer GmbH-Forderung zuordnen', source: statutes + 'gmbhg/__13.html',
    evidence: 'REG-1101 und AR-1101 · Die eingetragene GmbH hat wirksam Material bestellt. Kein Schuldbeitritt, keine Bürgschaft und keine persönliche Pflichtverletzung sind belegt.',
    accepted: ['Forderungsbeleg der GmbH zuordnen', 'Die GmbH ist Schuldnerin. Der Beleg enthält keine persönliche Sicherheit.',
      { id: 'ZU-1101', source: 'AR-1101', counterparty: 'GmbH', personalGuarantee: false }],
    rejected: ['Die Gesellschafterin persönlich als Schuldnerin eintragen', 'Der Fall enthält keine Grundlage für eine persönliche Schuld der Gesellschafterin.'],
  },
];

export function applyLegalDecision(records, caseId, accepted) {
  const item = legalCases.find(row => row.id === caseId);
  if (!item || typeof accepted !== 'boolean') throw new Error('Unbekannte Fallentscheidung.');
  if (records.some(row => row.caseId === caseId)) return { records, message: 'Diese Entscheidung ist bereits erfasst.' };
  if (!accepted) return { records, message: item.rejected[1] };
  return { records: [...records, { caseId, ...item.accepted[2] }], message: item.accepted[1] };
}
