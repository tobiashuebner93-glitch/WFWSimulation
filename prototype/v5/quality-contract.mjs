const bgb = (number) => ['§ ' + number + ' BGB', 'https://www.gesetze-im-internet.de/bgb/__' + number + '.html'];

const action = (id, label, feedback, next, proof) => ({ id, label, feedback, next, proof });
const mistake = (id, label, feedback) => action(id, label, feedback);
const proof = (id, date, role, reference, summary) => ({ id, date, role, reference, summary });

const definitions = [
  {
    id: 'Q-V-01', title: 'Kaufvertrag: Nachtrag zu Preis und Menge',
    caseFacts: 'Im Vertrag K-110 sind am 03.02.2027 zehn Winkel für 400,00 € netto fest vereinbart. Die Käuferin möchte zwei weitere Winkel. Verkäufer und Käuferin sind mit der Änderung grundsätzlich einverstanden; ihre Erklärungen liegen als getrennte Fallbelege vor.',
    sources: [bgb(145), bgb(147), bgb(311)],
    before: 'K-110 · 10 Stück · 400,00 € netto · beiderseitig vereinbart',
    stages: [
      [
        action('propose', 'Nachtragsangebot über 12 Stück für 470,00 € erfassen', 'Das Nachtragsangebot ist erfasst. K-110 gilt vorerst unverändert.', 'Nachtrag angeboten; ursprünglicher Vertrag gilt', proof('NA-110', '2027-02-04', 'Verkäufer', 'K-110', '12 Stück für 470,00 € netto angeboten')),
        mistake('replace', 'Ursprungsvertrag einseitig ändern', 'Eine bloße Änderungsbitte ändert weder Menge noch Preis.'),
      ],
      [
        action('accept', 'Unveränderte Zustimmung der Käuferin erfassen', 'Die Zustimmung macht den Nachtrag wirksam. Ursprungsbeleg und Nachtrag bleiben gemeinsam nachvollziehbar.', '12 Stück · 470,00 € netto · wirksamer Nachtrag', proof('NZ-110', '2027-02-04', 'Käuferin', 'NA-110', 'Zustimmung zu Menge und Preis')),
        mistake('auto', 'Nachtrag ohne Zustimmung als vereinbart buchen', 'Es fehlt die Zustimmung der Käuferin. K-110 gilt unverändert.'),
      ],
    ],
  },
  {
    id: 'Q-V-02', title: 'Werkvertrag: Abnahme mit Vorbehalt',
    caseFacts: 'K-220 umfasst eine Reparatur. Das Werk funktioniert. Bei der dokumentierten Abnahme erkennt der Besteller einen Lackmangel. Er will das Werk abnehmen und seine Rechte wegen genau dieses Mangels wahren.',
    sources: [bgb(640), bgb(634)],
    before: 'K-220 · Werk vorgelegt · Lackmangel L-220 bekannt',
    stages: [
      [
        action('reserve', 'Durch den Besteller mit Vorbehalt wegen L-220 abnehmen', 'Der protokollierte Vorbehalt wahrt im Fall die Rechte nach § 634 Nr. 1 bis 3 BGB wegen L-220. Die weiteren Anspruchsvoraussetzungen sind gesondert zu prüfen.', 'Abgenommen mit dokumentiertem Vorbehalt für L-220', proof('AV-220', '2027-02-05', 'Besteller', 'K-220 / L-220', 'Abnahme und konkreter Mängelvorbehalt')),
        mistake('contractor', 'Die Werkstatt nimmt ihr eigenes Werk ab', 'Der Abnahmebeleg gehört zum Besteller.'),
      ],
    ],
  },
  {
    id: 'Q-V-03', title: 'Werkvertrag: Bekannten Mangel vorbehaltlos abnehmen',
    caseFacts: 'Im Alternativfall K-230 hat der Besteller bei der Abnahme Kenntnis vom Lackmangel L-230. Im vorliegenden Abnahmeprotokoll hat er sich keine Rechte vorbehalten. Die Spielaufgabe prüft die Belegwirkung dieser Erklärung.',
    sources: [bgb(640), bgb(634)],
    before: 'K-230 · Abnahmebeleg zur Prüfung · Lackmangel L-230 bekannt',
    stages: [
      [
        action('unreserved', 'Abnahmebeleg ohne Vorbehalt erfassen', 'Die Mängelrechte nach § 634 Nr. 1 bis 3 BGB stehen hier wegen L-230 nicht zu. Über andere Rechte entscheidet dieser Fall nicht.', 'Abgenommen ohne Vorbehalt; Rechte Nr. 1 bis 3 für L-230 nicht gewahrt', proof('AB-230', '2027-02-05', 'Besteller', 'K-230 / L-230', 'Abnahme in Kenntnis des Mangels ohne Rechtevorbehalt')),
        mistake('backdate', 'Den fehlenden Vorbehalt nachträglich in den Beleg schreiben', 'Der bestehende Abnahmebeleg bleibt unverändert. Ein nachträglicher Vermerk ersetzt den Vorbehalt bei der Abnahme nicht.'),
      ],
    ],
  },
  {
    id: 'Q-V-04', title: 'Kaufvertrag: Ersatzlieferung nach Mangel',
    caseFacts: 'Vertrag K-410 betrifft vorhandene Winkel. Fünf Winkel aus Lieferung LS-410 sind mangelhaft. Die Käuferin hat den Mangel rechtzeitig angezeigt und stellt die Teile zur Verfügung. Ein Grund zur Verweigerung der Ersatzlieferung liegt im Fall nicht vor.',
    sources: [bgb(437), bgb(439)],
    before: 'K-410 · LS-410 · fünf mangelhafte Winkel gemeldet',
    stages: [
      [
        action('request', 'Ersatzlieferung für fünf Winkel verlangen', 'Das Ersatzverlangen ist an den Mangelbeleg und die Lieferung gebunden.', 'Ersatzlieferung verlangt', proof('NE-410', '2027-02-08', 'Käuferin', 'K-410 / LS-410', 'Ersatzlieferung für fünf Winkel verlangt')),
        mistake('immediate', 'Ohne weiteres Prüfen rückabwickeln', 'Ein Rücktritt ist hier noch nicht belegt. Das Ersatzverlangen ist der passende nächste Schritt.'),
      ],
      [
        action('replace', 'Fünf mangelfreie Winkel und Rücknahme erfassen', 'Die Ersatzlieferung ist belegt. Die ursprüngliche Lieferung bleibt im Verlauf erkennbar.', 'Nacherfüllung durch Ersatzlieferung abgeschlossen', proof('EL-410', '2027-02-10', 'Verkäufer', 'NE-410 / LS-410', 'Fünf Ersatzteile geliefert und mangelhafte Teile auf Verkäuferkosten zurückgenommen')),
        mistake('charge', 'Ersatzlieferung zusätzlich berechnen', 'Die erforderlichen Aufwendungen trägt in diesem Nacherfüllungsfall der Verkäufer.'),
      ],
    ],
  },
  {
    id: 'Q-V-05', title: 'Werkvertrag: Mangel durch Nachbesserung beheben',
    caseFacts: 'Vertrag K-510 betrifft eine Reparatur. Die Bestellerin hat die Fehlfunktion F-510 belegt und Nacherfüllung verlangt. Die Werkstatt kann und will den Mangel beseitigen; im Fall gibt es keinen Verweigerungsgrund.',
    sources: [bgb(634), bgb(635)],
    before: 'K-510 · Mangel F-510 · Nacherfüllung verlangt',
    stages: [
      [
        action('repair', 'Werkstatt entscheidet sich für Nachbesserung', 'Die Wahl der Art der Nacherfüllung ist als Entscheidung der Werkstatt erfasst.', 'Nachbesserung gewählt', proof('NW-510', '2027-02-09', 'Werkstatt', 'K-510 / F-510', 'Mangelbeseitigung gewählt')),
        mistake('buyer-option', 'Bestellerin legt ein neues Werk verbindlich als Art der Nacherfüllung fest', 'Die Wahl zwischen Mangelbeseitigung und neuem Werk liegt im dargestellten Werkfall bei der Werkstatt.'),
      ],
      [
        action('test', 'Erfolgreichen Funktionstest nach Nachbesserung erfassen', 'Der Beleg dokumentiert die technisch erfolgreiche Nachbesserung. Eine eigene Abnahmeerklärung ist in diesem Fallverlauf nicht enthalten.', 'Nachbesserung durchgeführt und Funktionstest bestanden', proof('FT-510', '2027-02-11', 'Werkstatt', 'NW-510 / F-510', 'Fehlfunktion im Prüflauf behoben')),
        mistake('accept', 'Den Funktionstest als Bestellerabnahme erfassen', 'Der technische Nachweis belegt keine Erklärung der Bestellerin.'),
      ],
    ],
  },
  {
    id: 'Q-V-06', title: 'Kaufvertrag: Rücktritt nach erfolgloser Frist',
    caseFacts: 'Vertrag K-610 betrifft einen beweglichen Gegenstand mit erheblichem Mangel. Der Anspruch auf Nacherfüllung ist fällig. Die Käuferin setzte eine im Fall als angemessen belegte Frist bis einschließlich 12.02.2027. Die Frist verstrich ohne Nacherfüllung. Ausschlussgründe und Wertersatzfragen sind im Fall ausgeschlossen. Kaufgegenstand und bereits empfangene Gegenleistung sind noch rückgewährbar.',
    sources: [bgb(437), bgb(323), bgb(346), bgb(348), bgb(349)],
    before: 'K-610 · Mangel M-610 · Frist FR-610 bis einschließlich 12.02.2027',
    stages: [
      [
        action('expire', 'Erfolglosen Fristablauf am 13.02.2027 feststellen', 'Der Fristablauf ist belegt. Eine automatische Rückabwicklung erfolgt nicht.', 'Nachfrist erfolglos abgelaufen; Rücktritt noch nicht erklärt', proof('FA-610', '2027-02-13', 'Käuferin', 'K-610 / FR-610', 'Keine Nacherfüllung bis zum Ende der gesetzten Frist')),
        mistake('premature', 'Schon am 12.02. den Rücktritt allein mit Fristablauf begründen', 'Die Frist läuft bis einschließlich 12.02. In diesem Fall fehlt vor Fristablauf die Grundlage für diese Entscheidung.'),
      ],
      [
        action('declare', 'Rücktritt erklären und Zugang beim Verkäufer erfassen', 'Rückgewähr von Kaufgegenstand und empfangener Gegenleistung ist Zug um Zug vorzubereiten. Der Fall erzeugt einen Entscheidungsbeleg ohne Zahlung.', 'Rücktritt erklärt; beiderseitige Rückgewähr offen', proof('RE-610', '2027-02-13', 'Käuferin', 'K-610 / FA-610', 'Erklärung beim Verkäufer zugegangen; Rückgewähr Zug um Zug vorgesehen')),
        mistake('refund', 'Erstattung automatisch als gezahlt erfassen', 'Weder die Erklärung noch der Fristablauf belegen eine tatsächlich ausgeführte Erstattung.'),
      ],
    ],
  },
];

export function listQualityContracts() {
  return structuredClone(definitions.map(({ stages, ...description }) => description));
}

function findCase(id) {
  const item = definitions.find((definition) => definition.id === id);
  if (!item) throw new Error('Unbekannter Vertragsfall.');
  return item;
}

export function qualityContractActions(caseId, progress) {
  return structuredClone(findCase(caseId).stages[progress] ?? []);
}

export function projectQualityContract(caseId, events) {
  const item = findCase(caseId);
  let status = item.before;
  const evidence = [];
  const completed = new Set();

  for (const event of events) {
    if (!event || Object.keys(event).length !== 1 || typeof event.actionId !== 'string') {
      throw new Error('Unbekanntes Vertragsereignis.');
    }
    if (completed.has(event.actionId)) throw new Error('Dieser Schritt ist bereits erfasst.');
    const choice = item.stages[completed.size]?.find(({ id }) => id === event.actionId);
    if (!choice) throw new Error('Dieser Schritt ist in diesem Vertragszustand nicht verfügbar.');
    if (!choice.next) throw new Error(choice.feedback);

    evidence.push({ ...choice.proof, before: status, after: choice.next });
    status = choice.next;
    completed.add(choice.id);
  }

  return {
    caseId, status, evidence, progress: completed.size,
    completed: completed.size === item.stages.length,
  };
}
