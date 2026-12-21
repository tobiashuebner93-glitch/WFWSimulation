const uwg = section => 'https://www.gesetze-im-internet.de/uwg_2004/__' + section + '.html';
const gdpr = 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32016R0679';

const cases = {
  compare: {
    title: 'Preise vergleichbarer Lieferungen',
    prompt: 'Du willst einen benannten Wettbewerber vergleichen. Zwei aktuelle, überprüfbare Angebote decken dieselben zehn Stahlwinkel mit gleicher Güte, Toleranz, Lieferfrist und Zustellung ab. Welchen Vergleich gibst du frei?',
    right: 'Netto-Gesamtpreise mit Fracht, Losgröße, Bedingungen und Datum belegen',
    wrong: 'Einen Einzelpreis ohne Fracht dem Gesamtpreis des Wettbewerbers gegenüberstellen',
    success: 'Die Freigabe gilt für den belegten Preisvergleich der beiden gleichartigen Lieferungen. Lege Vergleichsquelle und Konditionen ab und verwende die fremde Marke weder herabsetzend noch so, dass Verwechslungen entstehen.',
    failure: 'Ungleiche Preisbasen können einen falschen Preisvorteil vermitteln. Ohne objektive und nachprüfbare Vergleichsbasis bleibt diese Werbung gesperrt.',
    sourceUrls: [uwg(5), uwg(6)],
  },
  withdraw: {
    title: 'Widerruf vor dem nächsten Versand',
    prompt: 'Die namentlich bekannte Einkäuferin widerruft ihre Einwilligung in Werbe-E-Mails und widerspricht jeder Verwendung ihrer Kontaktdaten für Direktwerbung. Eine Kampagne steht bereits in der Warteschlange. Was veranlasst du?',
    right: 'Versand und werbliches Profiling für diesen Kontakt stoppen und die Sperre dokumentieren',
    wrong: 'Die Warteschlange ausführen und den Kontakt erst danach sperren',
    success: 'Der Eingang der Nachricht sperrt die personengebundene Werbung bereits vor der Bearbeitung. Dokumentiere Eingang und Sperre datensparsam. Eine rechtmäßige Verarbeitung vor dem Widerruf bleibt davon unberührt. Belege zu einem bestehenden Vertrag werden nach ihrer eigenen Grundlage beurteilt.',
    failure: 'Eine geplante Nachricht darf nach Eingang des Widerrufs nicht auf die frühere Einwilligung gestützt werden. Der Widerspruch beendet die Verarbeitung für Direktwerbung einschließlich darauf bezogenem Profiling. Der Versand bleibt gesperrt.',
    sourceUrls: [uwg(7), gdpr],
  },
};

export function projectQualityLegal(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Rechtsentscheidungen müssen als Liste vorliegen.');
  const completed = new Set();
  const evidence = [];
  const clearance = { comparisonAdvertising: false, targetedOutreach: true };
  let active = null;
  let triedWrong = false;
  for (const id of events) {
    if (typeof id !== 'string') throw new TypeError('Ungültige Rechtsentscheidung.');
    if (!active && Object.hasOwn(cases, id) && !completed.has(id)) {
      active = id;
      triedWrong = false;
      if (id === 'withdraw') {
        clearance.targetedOutreach = false;
        evidence.push({ id: 'withdraw-received', title: 'Widerruf und Widerspruch eingegangen',
          detail: 'Werbe-E-Mails und personenbezogenes Werbeprofiling sind für den betreffenden Kontakt sofort gesperrt.',
          sourceUrls: [...cases.withdraw.sourceUrls] });
      }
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
      if (active === 'compare') clearance.comparisonAdvertising = true;
      completed.add(active);
      active = null;
    } else {
      triedWrong = true;
    }
  }
  const current = cases[active];
  const complete = completed.size === Object.keys(cases).length;
  return {
    title: current?.title ?? 'Rechtsfälle für laufende Kampagnen',
    summary: [
      current?.prompt ?? (complete ? 'Beide Fälle abgeschlossen.' : 'Wähle Vergleichswerbung oder bearbeite den eingehenden Widerruf.'),
      'Die Freigabe betrifft den konkreten Preisvergleich. Die Werbesperre betrifft den einzelnen Kontakt.',
    ],
    actions: current ? [
      { id: active + '-right', label: current.right },
      ...(!triedWrong ? [{ id: active + '-wrong', label: current.wrong }] : []),
    ] : Object.entries(cases).filter(([id]) => !completed.has(id)).map(([id, entry]) => ({
      id, label: id === 'withdraw' ? 'Eingegangenen Widerruf bearbeiten' : entry.title,
    })),
    evidence,
    clearance,
    complete,
  };
}
