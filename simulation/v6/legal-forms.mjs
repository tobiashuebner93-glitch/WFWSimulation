const statutes = 'https://www.gesetze-im-internet.de/';
const source = (label, path) => ({ label, url: statutes + path });

export const LEGAL_FORM_CASES = [
  {
    id: 'ag',
    title: 'AG · Kapital vor der Anmeldung prüfen',
    evidenceId: 'V6-AG-KAP-01',
    scenario: 'Das Gründungsteam plant eine nicht börsennotierte AG mit 40.000 € Grundkapital. Ein finanzierter Gegenentwurf über 50.000 € liegt zur notariellen Feststellung bereit. Welche Planung gibst du für die weiteren Gründungsschritte frei?',
    liability: 'Nach Entstehung der AG haftet den Gläubigern für AG-Verbindlichkeiten das Gesellschaftsvermögen. Dieser Übungsfall behandelt keine Haftung für Handlungen vor der Eintragung.',
    representation: 'Die AG wird grundsätzlich durch ihren Vorstand vertreten. Für die spätere Werkstatt-AG wird gemeinschaftliche Vertretung durch zwei Vorstandsmitglieder vorausgesetzt. Aktionäre vertreten sie nicht allein aufgrund ihrer Anteile.',
    sources: [
      source('§ 1 AktG · Haftung', 'aktg/__1.html'),
      source('§ 7 AktG · Mindestgrundkapital', 'aktg/__7.html'),
      source('§ 23 AktG · Satzung', 'aktg/__23.html'),
      source('§ 78 AktG · Vorstand und Vertretung', 'aktg/__78.html'),
    ],
    options: [
      {
        id: 'kapital-korrigieren', label: '50.000 € Grundkapital in die notarielle Satzungsvorbereitung geben',
        allowed: true, feedback: '50.000 € erfüllen die Grundkapitalschwelle. Der Gründungsentwurf kann zur notariellen Prüfung weitergehen. Weitere Voraussetzungen und die Eintragung bleiben gesonderte Schritte.',
      },
      {
        id: 'vierzigtausend-anmelden', label: 'Den Plan über 40.000 € unverändert zur Anmeldung geben',
        allowed: false, feedback: 'Unter 50.000 € wird in diesem Fall kein Anmeldeschritt freigegeben. Grundkapital, tatsächlich eingeforderte Einlage und Liquidität sind getrennte Größen.',
      },
    ],
  },
  {
    id: 'eg',
    title: 'eG · Mitglieder und Prüfungsunterlagen belegen',
    evidenceId: 'V6-EG-REG-01',
    scenario: 'Zwei Personen sind in der Gründungsversammlung bereits wirksam Mitglieder geworden. Eine dritte Person kann dort nach vorliegender Satzung unbedingt in Textform beitreten und muss dazu zugelassen werden. Für den gewählten Anmeldungsweg bestätigen alle drei Personen in Textform, dass sie in der Gründungsversammlung Mitglied geworden sind. Beschlossene Satzung, Vorstandsversicherung und Prüfungsunterlagen liegen vor.',
    liability: 'Für Verbindlichkeiten der eingetragenen eG haftet den Gläubigern das Genossenschaftsvermögen. Etwaige gesonderte Mitgliedspflichten sind hier nicht Gegenstand der Entscheidung.',
    representation: 'Der Vorstand meldet die eG an. Die fiktive Satzung lässt für den aus zwei Personen bestehenden Vorstand Gesamtvertretung bestehen. Mitglieder haben aufgrund ihrer Mitgliedschaft keine organschaftliche Vertretungsmacht.',
    sources: [
      source('§ 2 GenG · Haftung', 'geng/__2.html'),
      source('§ 4 GenG · Mindestmitglieder', 'geng/__4.html'),
      source('§ 11 GenG · Nachweise für die Anmeldung', 'geng/__11.html'),
      source('§ 15 GenG · Erwerb der Mitgliedschaft', 'geng/__15.html'),
      source('§§ 24 und 25 GenG · Vorstand und Zeichnung', 'geng/BJNR000550889.html'),
    ],
    options: [
      {
        id: 'mitgliedschaft-belegen', label: 'Dritte Person zulassen und alle drei Erklärungen für die Anmeldung belegen',
        allowed: true, feedback: 'Die unbedingte Beitrittserklärung und die Zulassung begründen die dritte Mitgliedschaft. Mit der Vorstandsversicherung und drei Erklärungen in Textform über den erfolgten Beitritt in der Gründungsversammlung kann der Vorstand die Anmeldung im gewählten Weg vorbereiten.',
      },
      {
        id: 'zwei-personen-anmelden', label: 'Mit zwei Mitgliedern anmelden und das dritte später ergänzen',
        allowed: false, feedback: 'Zwei Mitglieder erfüllen die gesetzliche Mindestzahl nicht. Die bloße Aussicht auf einen späteren Beitritt ersetzt weder die dritte Mitgliedschaft noch die dritte Erklärung für den gewählten Anmeldungsweg.',
      },
    ],
  },
  {
    id: 'kgaa',
    title: 'KGaA · Komplementär in die Gründung einbinden',
    evidenceId: 'V6-KGAA-SATZ-01',
    scenario: 'Eine natürliche Person soll einzige persönlich haftende Gesellschafterin sein. Zwei Kapitalgeber übernehmen Aktien gegen Einlagen. Der Satzungsentwurf sieht 50.000 € Grundkapital vor. Wer muss bei der notariellen Feststellung mitwirken?',
    liability: 'Die Komplementärin haftet für die Verbindlichkeiten der KGaA unbeschränkt. Die Kommanditaktionäre haften dafür nicht persönlich. Eine Bevollmächtigung oder gesonderte Sicherheit ist in diesem Fall nicht vereinbart.',
    representation: 'Das gewöhnliche Geschäft der Fall-KGaA führt und vertritt die Komplementärin. Kommanditaktionäre vertreten die KGaA nicht allein aufgrund ihrer Aktien.',
    sources: [
      source('§ 7 AktG · Mindestgrundkapital', 'aktg/__7.html'),
      source('§ 278 AktG · Rechtsform und Haftung', 'aktg/__278.html'),
      source('§ 280 AktG · Satzung und Gründer', 'aktg/__280.html'),
    ],
    options: [
      {
        id: 'satzung-notariell-feststellen', label: 'Satzung notariell mit Komplementärin und beiden Kapitalgebern feststellen lassen',
        allowed: true, feedback: 'Die Komplementärin und beide Aktienübernehmer wirken mit. Der Satzungsentwurf erfüllt damit die im Fall geprüfte Mitwirkungsvoraussetzung.',
      },
      {
        id: 'nur-aktionaere-feststellen', label: 'Satzung nur von den beiden Aktienübernehmern feststellen lassen',
        allowed: false, feedback: 'Die persönlich haftende Gesellschafterin muss an der Satzungsfeststellung mitwirken. Der Vorgang bleibt ohne sie gesperrt.',
      },
    ],
  },
  {
    id: 'gmbh-co-kgaa',
    title: 'GmbH & Co. KGaA · Vertreter beim Geschäft mit der GmbH wählen',
    evidenceId: 'V6-GCKGAA-ORG-01',
    scenario: 'Eine eingetragene GmbH & Co. KGaA will einen Servicevertrag mit ihrer einzigen Komplementärin abschließen. Die Komplementärin ist eine GmbH. Ihre Geschäftsführung kann für die GmbH handeln; auf der KGaA-Seite soll das nachweislich zuständige Organ handeln.',
    formation: 'Gründungsbelege: Die KGaA hat eigenes Grundkapital; die gesetzliche Mindestschwelle beträgt 50.000 €. Die Komplementär-GmbH ist ein eigener Rechtsträger mit mindestens 25.000 € Stammkapital. An der notariellen Feststellung der KGaA-Satzung wirken die Komplementär-GmbH und die Aktienübernehmer mit. Die Fallfirma kennzeichnet die Haftungsbeschränkung. Kapitalvorgaben sind keine Aussage zur tatsächlichen Einzahlung oder zur Bankliquidität.',
    liability: 'Die GmbH ist selbst unbeschränkt haftende Gesellschafterin der KGaA. Für die Verbindlichkeiten der GmbH haftet Gläubigern grundsätzlich ihr Gesellschaftsvermögen. Kommanditaktionäre haften für KGaA-Schulden nicht persönlich.',
    representation: 'Regelmäßig handelt für die KGaA die Komplementär-GmbH durch ihre Geschäftsführung. Im konkreten Vertrag mit der einzigen Komplementärin vertritt der Aufsichtsrat die KGaA. Die beiden Vertragsparteien bleiben getrennt.',
    sources: [
      source('§ 278 AktG · KGaA und Komplementärin', 'aktg/__278.html'),
      source('§ 279 AktG · Kennzeichnung der Haftungsbeschränkung', 'aktg/__279.html'),
      source('§§ 7 und 278 Abs. 3 AktG · KGaA-Grundkapital', 'aktg/__7.html'),
      source('§ 280 AktG · Satzungsfeststellung', 'aktg/__280.html'),
      source('§ 112 AktG · Vertretung bei Organbezug', 'aktg/__112.html'),
      source('§ 5 GmbHG · eigenes GmbH-Stammkapital', 'gmbhg/__5.html'),
      source('§ 13 GmbHG · GmbH-Vermögen', 'gmbhg/__13.html'),
      source('§ 35 GmbHG · Geschäftsführung und Vertretung', 'gmbhg/__35.html'),
      { label: 'BGH, Beschluss vom 07.05.2025 – II ZB 2/24', url: 'https://juris.bundesgerichtshof.de/cgi-bin/rechtsprechung/document.py?Gericht=bgh&nr=141822&pos=0&anz=1' },
    ],
    options: [
      {
        id: 'aufsichtsrat-vertritt', label: 'KGaA durch den Aufsichtsrat vertreten lassen',
        allowed: true, feedback: 'Für das Geschäft mit der einzigen Komplementär-GmbH handelt der Aufsichtsrat auf KGaA-Seite. Der Befugnisnachweis wird für den Übungsvertrag erfasst.',
      },
      {
        id: 'komplementaerin-vertritt-beide', label: 'Die Geschäftsführung der Komplementär-GmbH für beide Seiten einsetzen',
        allowed: false, feedback: 'Die Geschäftsführung vertritt hier nur die GmbH-Seite. Der KGaA-Beleg bleibt ohne Vertretung durch den Aufsichtsrat gesperrt.',
      },
    ],
  },
];

export const LEGAL_FORM_QUALITY_CASES = [
  {
    "formId": "ag",
    "id": "ag-organ",
    "evidenceId": "V6-AG-ORG-02",
    "title": "Vertrag mit einem Vorstandsmitglied",
    "scenario": "Die Werkstatt-AG möchte von ihrem amtierenden Vorstandsmitglied persönlich eine Maschine mieten. Dieses Mitglied ist selbst die Gegenpartei.",
    "comparison": "organvertrag",
    "sources": [
      {
        "label": "§ 112 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__112.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Der Aufsichtsrat übernimmt die Vertretung in genau diesem Vertrag.",
        "allowed": true,
        "feedback": "Der Aufsichtsrat vertritt die AG gegenüber dem Vorstandsmitglied."
      },
      {
        "id": "abweichend",
        "label": "Der Vorstand zeichnet anstelle des Aufsichtsrats auf AG-Seite.",
        "allowed": false,
        "feedback": "Der Vorgang bleibt wegen der besonderen Vertretungsregel gesperrt."
      }
    ]
  },
  {
    "formId": "ag",
    "id": "ag-aussen",
    "evidenceId": "V6-AG-AUSS-03",
    "title": "Materialbestellung beim unabhängigen Händler",
    "scenario": "Bei dieser Werkstatt-AG müssen laut Satzung zwei Vorstandsmitglieder gemeinsam zeichnen. Es gibt keine Einzelermächtigung.",
    "comparison": "materialbestellung",
    "sources": [
      {
        "label": "§ 78 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__78.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Zwei Vorstandsmitglieder zeichnen gemeinsam.",
        "allowed": true,
        "feedback": "Beide Unterschriften erfüllen die dokumentierte Gesamtvertretung."
      },
      {
        "id": "abweichend",
        "label": "Ein einzelnes Vorstandsmitglied zeichnet allein.",
        "allowed": false,
        "feedback": "Einzelvertretung ist im vorliegenden Sachverhalt nicht belegt."
      }
    ]
  },
  {
    "formId": "eg",
    "id": "eg-organ",
    "evidenceId": "V6-EG-ORG-02",
    "title": "Vertrag mit einem Vorstandsmitglied",
    "scenario": "Die Werkstatt-eG mit bestehendem Aufsichtsrat möchte von ihrem amtierenden Vorstandsmitglied persönlich eine Maschine mieten. Dieses Mitglied ist selbst die Gegenpartei.",
    "comparison": "organvertrag",
    "sources": [
      {
        "label": "§ 39 GenG",
        "url": "https://www.gesetze-im-internet.de/geng/__39.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Der Aufsichtsrat übernimmt die Vertretung in genau diesem Vertrag.",
        "allowed": true,
        "feedback": "§ 39 GenG weist diesen Vertrag auf eG-Seite dem Aufsichtsrat zu."
      },
      {
        "id": "abweichend",
        "label": "Der Genossenschaftsvorstand unterschreibt auf eG-Seite.",
        "allowed": false,
        "feedback": "Die gewöhnliche Vorstandszuständigkeit greift bei dieser Gegenpartei nicht."
      }
    ]
  },
  {
    "formId": "eg",
    "id": "eg-aussen",
    "evidenceId": "V6-EG-AUSS-03",
    "title": "Materialbestellung beim unabhängigen Händler",
    "scenario": "Die Werkstatt-eG hat zwei Vorstandsmitglieder mit Gesamtvertretung. Eine Einzelermächtigung besteht nicht.",
    "comparison": "materialbestellung",
    "sources": [
      {
        "label": "§ 25 GenG",
        "url": "https://www.gesetze-im-internet.de/geng/__25.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Beide Vorstandsmitglieder zeichnen gemeinsam.",
        "allowed": true,
        "feedback": "Die für die eG dokumentierte Gesamtvertretung ist erfüllt."
      },
      {
        "id": "abweichend",
        "label": "Ein Mitglied der Genossenschaft zeichnet ohne Vollmacht.",
        "allowed": false,
        "feedback": "Die Mitgliedschaft begründet für diese Bestellung keine Vertretungsbefugnis."
      }
    ]
  },
  {
    "formId": "kgaa",
    "id": "kgaa-organ",
    "evidenceId": "V6-KGAA-ORG-02",
    "title": "Aufsichtsratsbesetzung bei persönlicher Haftung",
    "scenario": "Die einzige persönlich haftende Gesellschafterin der KGaA soll zusätzlich Aufsichtsratsmitglied werden. Als Alternative steht eine unabhängige und im Sachverhalt geeignete Person zur Wahl.",
    "sources": [
      {
        "label": "§ 287 Abs. 3 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__287.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Die unabhängige Person zur Wahl vorschlagen.",
        "allowed": true,
        "feedback": "Der Vorschlag hält die hier geprüfte Sperre gegen die Doppelfunktion ein."
      },
      {
        "id": "abweichend",
        "label": "Die persönlich haftende Gesellschafterin zur Wahl vorschlagen.",
        "allowed": false,
        "feedback": "Eine persönlich haftende Gesellschafterin kann nicht dem Aufsichtsrat angehören."
      }
    ]
  },
  {
    "formId": "kgaa",
    "id": "kgaa-aussen",
    "evidenceId": "V6-KGAA-AUSS-03",
    "title": "Materialbestellung beim unabhängigen Händler",
    "scenario": "Die Fall-KGaA hat genau eine natürliche Person als vertretungsberechtigte Komplementärin. Der Händler ist unabhängig.",
    "comparison": "materialbestellung",
    "sources": [
      {
        "label": "§ 278 Abs. 2 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__278.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Die natürliche Person als Komplementärin zeichnet für die KGaA.",
        "allowed": true,
        "feedback": "Die Komplementärin handelt für die KGaA im gewöhnlichen Betrieb."
      },
      {
        "id": "abweichend",
        "label": "Ein Kommanditaktionär ohne Vollmacht zeichnet.",
        "allowed": false,
        "feedback": "Aktienbesitz allein begründet keine Vertretungsbefugnis."
      }
    ]
  },
  {
    "formId": "gmbh-co-kgaa",
    "id": "gckgaa-aussen",
    "evidenceId": "V6-GCKGAA-AUSS-02",
    "title": "Materialbestellung beim unabhängigen Händler",
    "scenario": "Die einzige Komplementärin ist die Werkstatt-GmbH mit einzelvertretungsberechtigter Geschäftsführung. Der Händler ist unabhängig. Eine gesonderte Vollmacht des Aufsichtsrats liegt nicht vor.",
    "comparison": "materialbestellung",
    "sources": [
      {
        "label": "§ 278 Abs. 2 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__278.html"
      },
      {
        "label": "§ 35 GmbHG",
        "url": "https://www.gesetze-im-internet.de/gmbhg/__35.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Die Geschäftsführung zeichnet als Vertreterin der Komplementär-GmbH für die KGaA.",
        "allowed": true,
        "feedback": "Im Normalgeschäft führt die Vertretungskette über die Komplementär-GmbH."
      },
      {
        "id": "abweichend",
        "label": "Der Aufsichtsrat zeichnet allein wie beim Vertrag mit der eigenen GmbH.",
        "allowed": false,
        "feedback": "Die Sonderzuständigkeit aus dem Geschäft mit der eigenen Komplementärin greift bei diesem Händler nicht."
      }
    ]
  },
  {
    "formId": "gmbh-co-kgaa",
    "id": "gckgaa-kapital",
    "evidenceId": "V6-GCKGAA-KAP-03",
    "title": "Kapitalnachweise bei der Gründung trennen",
    "scenario": "Die KGaA soll 50.000 € Grundkapital und ihre Komplementär-GmbH 25.000 € Stammkapital erhalten. Die Unterlagen werden für die notarielle Prüfung vorbereitet.",
    "sources": [
      {
        "label": "§ 7 AktG",
        "url": "https://www.gesetze-im-internet.de/aktg/__7.html"
      },
      {
        "label": "§ 5 GmbHG",
        "url": "https://www.gesetze-im-internet.de/gmbhg/__5.html"
      }
    ],
    "options": [
      {
        "id": "geordnet",
        "label": "Zwei getrennte Kapitalnachweise für die jeweiligen Rechtsträger zuordnen.",
        "allowed": true,
        "feedback": "Der dokumentierte Ansatz prüft beide gesetzlichen Schwellen getrennt."
      },
      {
        "id": "abweichend",
        "label": "Den GmbH-Betrag als Anteil desselben KGaA-Grundkapitals ausweisen.",
        "allowed": false,
        "feedback": "Die Kapitalangaben gehören zu zwei Rechtsträgern und sind nicht derselbe Kapitalnachweis."
      }
    ]
  }
];


export function evaluateLegalFormChoice(caseId, optionId) {
  const currentCase = [...LEGAL_FORM_CASES, ...LEGAL_FORM_QUALITY_CASES].find(row => row.id === caseId);
  if (!currentCase) throw new RangeError('Unbekannter V6-Rechtsformfall.');
  const option = currentCase.options.find(row => row.id === optionId);
  if (!option) throw new RangeError('Diese Option gehört nicht zum gewählten Rechtsformfall.');
  return { caseId, optionId, evidenceId: currentCase.evidenceId, allowed: option.allowed, feedback: option.feedback };
}

export function projectLegalForms(events) {
  if (!Array.isArray(events)) throw new TypeError('Rechtsformentscheidungen müssen als Liste vorliegen.');
  const choicesByCase = new Map();
  const entries = events.map(event => {
    if (!event || Object.keys(event).length !== 2 || !Object.hasOwn(event, 'caseId') || !Object.hasOwn(event, 'optionId')) {
      throw new Error('Das Rechtsformereignis braucht genau eine Fall- und eine Optionskennung.');
    }
    const result = evaluateLegalFormChoice(event.caseId, event.optionId);
    if (!choicesByCase.has(result.caseId)) choicesByCase.set(result.caseId, new Set());
    const choices = choicesByCase.get(result.caseId);
    if (choices.has(result.optionId)) throw new Error('Diese Rechtsformentscheidung wurde bereits belegt.');
    choices.add(result.optionId);
    return result;
  });
  return { entries };
}
