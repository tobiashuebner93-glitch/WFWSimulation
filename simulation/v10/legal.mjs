const uwg = section => 'https://www.gesetze-im-internet.de/uwg_2004/__' + section + '.html';
const bgb = section => 'https://www.gesetze-im-internet.de/bgb/__' + section + '.html';
const romI = 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32008R0593';
const romII = 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32007R0864';

const cases = {
  claim: {
    title: 'Werbeaussage für Geschäftskunden',
    prompt: 'Ein deutscher Industriekunde braucht 120 Winkel innerhalb von zwei Arbeitstagen. Belegt sind 60 Stück in zwei Tagen. Was gibst du für die Kampagne frei?',
    right: '60 Stück in zwei Arbeitstagen beziffern und für größere Mengen einen Liefertermin anbieten',
    wrong: '120 Stück in zwei Arbeitstagen versprechen und Liefertermine erst auf Nachfrage prüfen',
    success: 'Die Aussage passt zur belegten Kapazität. Bewahre die Kapazitätsplanung und die freigegebene Fassung auf. Für 120 Stück vereinbarst du bei Bedarf einen eigenen Termin.',
    failure: 'Das unzutreffende Leistungsversprechen kann die Beschaffungsentscheidung eines Geschäftskunden beeinflussen. Verfügbarkeit und Lieferzeit fallen unter § 5 Abs. 1 und 2 Nr. 1 UWG.',
    sourceUrls: [uwg(5), romII],
  },
  email: {
    title: 'Werbe-E-Mail mit begrenzter Einwilligung',
    prompt: 'Eine deutsche Einkaufsleiterin hat ausdrücklich einer einmaligen E-Mail deiner Werkstatt zu Stahlwinkeln zugestimmt. Einwilligung und Adresse sind dokumentiert, ein Widerruf liegt nicht vor. Was versendest du?',
    right: 'Einmalig die Stahlwinkel-Mail mit klarem Absender und einer gültigen Abmeldeadresse senden',
    wrong: 'Stahlwinkel bewerben und die Adresse für regelmäßige Angebote zu allen Warengruppen übernehmen',
    success: 'Empfängerin, Absender, Kanal, Thema und einmaliger Versand entsprechen der Einwilligung. Dokumentiere Einwilligung und Versand, halte die Einstellung weiterer Nachrichten einfach und beachte jeden Widerruf.',
    failure: 'Die Einwilligung deckt weder regelmäßige Nachrichten noch zusätzliche Warengruppen ab. Für elektronische Werbung gilt auch im B2B-Fall grundsätzlich § 7 Abs. 2 Nr. 2 UWG. Die Bestandskundenausnahme setzt sämtliche Voraussetzungen des § 7 Abs. 3 UWG voraus und wird hier nicht beansprucht.',
    sourceUrls: [uwg(7), romII],
  },
  contract: {
    title: 'Annahme oder Gegenangebot',
    prompt: 'Dein verbindliches Angebot an einen deutschen Käufer nennt 100 Halterungen à 20 €. Innerhalb der Frist antwortet er: „Einverstanden, sofern ihr 120 Stück zum selben Gesamtpreis liefert.“ Wie erfasst du die Antwort?',
    right: 'Gegenangebot über 120 Stück für 2.000 € erfassen und ausdrücklich darüber entscheiden',
    wrong: 'Auftrag über 120 Stück für 2.000 € sofort als geschlossen erfassen',
    success: 'Der Käufer lehnt mit der Mengenänderung das ursprüngliche Angebot ab und stellt einen neuen Antrag. Nimm ihn unverändert an, wenn du diese Konditionen willst. Dokumentiere die Angebotsfassung, das Gegenangebot und deine Annahme separat.',
    failure: 'Ein verbindliches Angebot bindet den Anbieter unter den Voraussetzungen des § 145 BGB. Die geänderte Antwort ist nach § 150 Abs. 2 BGB ein neuer Antrag. Der Vertrag kommt durch diese Antwort allein noch nicht zustande.',
    sourceUrls: [bgb(145), bgb(150), romI],
  },
};

export function projectLegal(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Rechtsentscheidungen müssen als Liste vorliegen.');
  const completed = new Set();
  const evidence = [];
  let active = null;
  let triedWrong = false;
  for (const id of events) {
    if (typeof id !== 'string') throw new TypeError('Ungültige Rechtsentscheidung.');
    if (!active && Object.hasOwn(cases, id) && !completed.has(id)) {
      active = id;
      triedWrong = false;
      continue;
    }
    const current = cases[active];
    const correct = id === active + '-right';
    if (!current || (!correct && (id !== active + '-wrong' || triedWrong))) {
      throw new Error('Diese Rechtsentscheidung ist im aktuellen Fall nicht verfügbar.');
    }
    evidence.push({
      id, title: current.title + ' · ' + (correct ? 'Fall gelöst' : 'Folge prüfen'),
      detail: correct ? current.success : current.failure,
      sourceUrls: [...current.sourceUrls], correct,
    });
    if (correct) {
      completed.add(active);
      active = null;
    } else {
      triedWrong = true;
    }
  }
  const current = cases[active];
  const complete = completed.size === Object.keys(cases).length;
  return {
    title: current?.title ?? 'Rechtsfälle im Vertrieb',
    summary: [
      current?.prompt ?? (complete ? 'Drei Vertriebsfälle abgeschlossen.' : 'Wähle einen Fall.'),
      'Diese Fälle betreffen den deutschen B2B-Markt. Bei Auslandsfällen sind der betroffene Markt, das anwendbare Vertragsrecht und gegebenenfalls das UN-Kaufrecht gesondert zu prüfen.',
    ],
    actions: current ? [
      { id: active + '-right', label: current.right },
      ...(!triedWrong ? [{ id: active + '-wrong', label: current.wrong }] : []),
    ] : Object.entries(cases).filter(([id]) => !completed.has(id)).map(([id, entry]) => ({ id, label: entry.title })),
    evidence,
    complete,
  };
}
