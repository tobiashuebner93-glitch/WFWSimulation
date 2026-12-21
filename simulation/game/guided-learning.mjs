import { isoDay } from './profile.mjs';

const euro = cents => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const choices = (value, delta) => [euro(value), euro(value + delta), euro(value - delta)];
const task = (id, area, prompt, options, feedback, route) => ({ id, area, prompt, options, feedback, route });

export function guidedCases({ orders, effects, work, closes }) {
  const cases = [];
  const orderById = id => orders.find(order => order.id === id);
  const receipt = effects.find(row => row.kind === 'purchase-receipt');
  const agreed = orderById(receipt?.orderId);
  if (agreed?.contractId) {
    const { id, offer, contractId } = agreed;
    const link = 'orders:' + id;
    const net = offer.netCents;
    cases.push({
      id: 'auftrag', sourceId: contractId, title: 'Vom Angebot zum Vertrag',
      decision: 'Du hast ' + offer.units + ' Stück für ' + euro(net) + ' netto angeboten.',
      outcome: 'Der Kunde hat die Vertragsfassung ' + contractId + ' angenommen. Der Wareneingang ist belegt.',
      debrief: 'Ein tragfähiges Angebot braucht einen bindenden Preis, eine klare Menge und eine separate Kalkulation des Deckungsbeitrags.',
      tasks: [
        task('V-01', 'marketing-vertrieb', 'Welcher auf Cent gerundete Stückpreis folgt aus dem Angebot?',
          choices(Math.round(net / offer.units), 1000), 'Teile den Netto-Auftragswert durch die vereinbarte Stückzahl.', link),
        task('V-02', 'recht-steuern', 'Welche Preisgrundlage gilt nach der Annahme für diesen Auftrag?',
          ['Der angenommene Nettopreis ' + euro(net), 'Der zum Versandtag neu kalkulierte Listenpreis', 'Das zuletzt abgelehnte Gegenangebot'],
          'Die angenommene Fassung bindet den Auftrag. Eine neue Kalkulation ersetzt diese Fassung nicht.', link),
        task('V-03', 'vwl-bwl', 'Was folgt aus steigenden Einkaufspreisen bei festem Verkaufspreis, wenn Menge und sonstige Kosten gleich bleiben?',
          ['Der Deckungsbeitrag sinkt.', 'Der Deckungsbeitrag steigt wegen höherer Lagerbewertung.', 'Der Umsatz des bestehenden Auftrags steigt.'],
          'Höhere variable Kosten bei gleichem Erlös verringern den Deckungsbeitrag.', link),
        task('V-04', 'unternehmensfuehrung', 'Welchen Befund solltest du vor einem weiteren Angebot mit derselben Menge auswerten?',
          ['Ist-Aufwand und Deckungsbeitrag dieses Auftrags', 'Nur den aktuellen Bankbestand', 'Die Anzahl aller geschriebenen Angebote'],
          'Kosten und Ergebnis des ausgeführten Auftrags bilden eine Entscheidungsgrundlage für das Folgeangebot.', link),
      ],
    });
  }

  const delivered = orders.filter(order => order.deliveryId && order.inspection && order.procurement)
    .sort((a, b) => a.deliveredDay - b.deliveredDay || a.id.localeCompare(b.id))[0];
  if (delivered) {
    const { id, receiptDay, inspection, deliveredDay, offer, procurement } = delivered;
    const link = 'orders:' + id;
    cases.push({
      id: 'fertigung', sourceId: delivered.deliveryId, title: 'Vom Wareneingang zur Zustellung',
      decision: 'Du hast ' + procurement.units + ' Materialeinheiten beschafft und die Ware nach Qualitätsprüfung versandt.',
      outcome: 'Wareneingang am ' + isoDay(receiptDay) + ', Zustellung am ' + isoDay(deliveredDay) + '. Die Prüfung zeigt ' + inspection.score + ' Punkte.',
      debrief: 'Lieferzeit, gesperrte Mengen und verfügbare Arbeitszeit bestimmen den Termin. Freigabe und Versand sind getrennte Entscheidungen.',
      tasks: [
        task('F-01', 'logistik', 'Welche Menge ging laut Einkaufsbeleg für diesen Auftrag ein?',
          [procurement.units, procurement.units + 1, procurement.units + 4].map(units => units + ' Materialeinheiten'),
          'Für den Wareneingang gilt die Menge des zugehörigen Beschaffungsbelegs.', 'inventory:L-' + id + '-receipt'),
        task('F-02', 'betriebliches-management', 'Welche Auswertung entscheidet anhand des Prüfbelegs über die Freigabe?',
          ['Istwert ' + inspection.score + ' gegen Sollwert ' + inspection.target, 'Angebotswert gegen Kundenzahlung',
            'Auftragsmenge ' + offer.units + ' gegen verfügbare Bank'],
          'Der dokumentierte Qualitätswert muss mit dem zum Auftrag gehörenden Mindestwert verglichen werden.', link),
        task('F-03', 'fuehrung-zusammenarbeit', 'Welche Übergabe hilft, Qualitätsprobleme beim Versand zu vermeiden?',
          ['Prüfergebnis, Abweichungen und gesperrte Menge dokumentieren', 'Nur das geplante Versanddatum melden',
            'Sperrmengen im Gespräch als verkaufsfertig bestätigen'],
          'Der nächste Arbeitsschritt braucht einen nachvollziehbaren Freigabestatus.', link),
        task('F-04', 'logistik', 'Ab wann ist laut Zustellbeleg die Zustellung an den Kunden nachgewiesen?',
          [deliveredDay, deliveredDay - 1, deliveredDay + 1].map(isoDay),
          'Maßgeblich ist der Zustellbeleg. Wareneingang, Freigabe und Versand sind frühere Vorgänge.', link),
      ],
    });
  }

  const payment = effects.find(row => row.kind === 'customer-payment');
  const paid = orderById(payment?.orderId);
  const month = paid?.invoice ? isoDay(paid.invoice.day).slice(0, 7) : null;
  const close = closes.find(row => row.period === month);
  if (paid?.invoice && close) {
    const invoice = paid.invoice;
    const link = 'finance:' + paid.id;
    cases.push({
      id: 'finanzen', sourceId: invoice.id, title: 'Von der Kundenrechnung zum Monatsabschluss',
      decision: 'Du hast die Rechnung ' + invoice.id + ' gestellt und den Monat ' + month + ' abgeschlossen.',
      outcome: 'Der belegte Kundeneingang am ' + isoDay(payment.day) + ' beträgt ' + euro(payment.amount) + '. Der Monat ist abgeglichen.',
      debrief: 'Die Rechnung eröffnet die Forderung. Erst der tatsächliche Kundeneingang verändert die Bank.',
      tasks: [
        task('B-01', 'rechnungswesen', 'Wie viel wurde durch den belegten Kundeneingang ausgeglichen?',
          choices(payment.amount, 10000), 'Die Vollzahlung tilgt den Bruttobetrag der zugehörigen offenen Forderung.', link),
        task('B-02', 'recht-steuern', 'Welche Unterlagen brauchst du, um den Fall steuerlich und zeitlich einzuordnen?',
          ['Leistungsbeleg, Rechnung und zugehörigen Periodennachweis', 'Nur den Bankauszug mit Kundeneingang',
            'Nur die ursprüngliche Angebotskalkulation'],
          'Leistung, Rechnung und Zahlung brauchen getrennte Belege. Ein Bankeingang ersetzt keinen Leistungsnachweis.', link),
        task('B-03', 'investition-finanzierung-controlling', 'Welchen Bankendbestand weist der abgeglichene Rechnungsmonat aus?',
          choices(close.bankClosingCents, 10000), 'Verwende den abgeglichenen Bankendbestand aus dem Monatsabschluss.', 'finance'),
        task('B-04', 'rechnungswesen', 'Welche Buchung bildet den Kundeneingang vor einer möglichen Disporückführung ab?',
          ['Bank steigt und offene Forderung sinkt.', 'Bank und Umsatz steigen erneut.', 'Fertigerzeugnisse und offene Verbindlichkeiten sinken.'],
          'Der Zahlungseingang gleicht die Forderung aus. Ein bereits gebuchter Erlös entsteht dabei kein zweites Mal.', link),
      ],
    });
  }

  const course = effects.find(row => row.kind === 'operating-cost' && row.category === 'training');
  const session = work.find(row => row.kind === 'training');
  const skilledWork = course && session && work.find(row => row.kind === 'manufacturing' && row.device === 'mill' &&
    row.employeeId === session.employeeId && row.day > session.day);
  if (skilledWork) {
    const link = 'orders:' + skilledWork.orderId;
    cases.push({
      id: 'personal', sourceId: course.id, title: 'Vom Qualifizierungsentscheid zur CNC-Arbeit',
      decision: 'Du hast die Weiterbildung für ' + euro(course.amount) + ' gebucht und Arbeitszeit eingeplant.',
      outcome: 'Ein Schulungsblock beanspruchte ' + session.minutes + ' Minuten. Die erste danach belegte CNC-Fertigung gehört zu ' + skilledWork.orderId + '.',
      debrief: 'Qualifizierung verbraucht zunächst Zeit und Geld. Die Wirkung zeigt sich in geeigneten späteren Aufträgen.',
      tasks: [
        task('P-01', 'fuehrung-zusammenarbeit', 'Wann sollte der Mitarbeiter erstmals selbst zur CNC-Arbeit eingeteilt werden?',
          ['Nach Einweisung und nachgewiesener Freigabe', 'Unmittelbar nach Buchung des Kurses', 'Sobald genügend Material bestellt ist'],
          'Die Einsatzfreigabe folgt der dokumentierten Qualifikation.', 'personnel'),
        task('P-02', 'unternehmensfuehrung', 'Welche Auswirkung hatte der ausgewiesene Schulungstag auf die Fertigungsplanung?',
          [session.minutes + ' Minuten waren für Schulung gebunden.', 'Der gesamte Arbeitstag stand der Fertigung zusätzlich zur Verfügung.',
            'Nur der Kursbetrag änderte sich.'],
          'Schulungszeit steht am betreffenden Tag nicht gleichzeitig für Fertigungsaufgaben zur Verfügung.', 'personnel'),
        task('P-03', 'investition-finanzierung-controlling', 'Welcher Betrag ist im Weiterbildungsbeleg dokumentiert?',
          choices(course.amount, 20000), 'Bewerte den Weiterbildungsbeleg getrennt von Miete, Maschinenerwerb und anschließendem Auftrag.', 'finance'),
        task('P-04', 'betriebliches-management', 'Welche Kontrolle verbindet Qualifizierung mit tatsächlichem Einsatz?',
          ['Qualifikationsnachweis und belegte Maschinenzeit am Auftrag', 'Kurszusage und erwarteter Umsatz',
            'Teilnahmeliste und Zahl der offenen Anfragen'],
          'Wirksame Qualifikation zeigt sich in einem zulässigen und dokumentierten Arbeitseinsatz.', link),
      ],
    });
  }
  return cases;
}

export function guidedRecommendation(cases, answers) {
  const mistakes = new Map();
  const answered = new Set(answers.map(row => row.id));
  for (const row of answers) if (!row.correct) mistakes.set(row.area, (mistakes.get(row.area) ?? 0) + 1);
  const available = cases.flatMap(item => item.tasks.filter(question => !answered.has(question.id))
    .map(question => ({ caseId: item.id, id: question.id, area: question.area })));
  available.sort((a, b) => (mistakes.get(b.area) ?? 0) - (mistakes.get(a.area) ?? 0));
  return available[0] ?? null;
}
