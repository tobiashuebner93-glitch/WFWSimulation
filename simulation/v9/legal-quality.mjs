const hgb = section => 'https://www.gesetze-im-internet.de/hgb/__' + section + '.html';
const bgb = section => 'https://www.gesetze-im-internet.de/bgb/__' + section + '.html';

const cases = {
  open: {
    title: 'Sichtbarer Lieferantenmangel',
    prompt: 'Zwei Kaufleute handeln für ihre Betriebe. Bei der Anlieferung am Montag sind zwei Bleche sichtbar verbogen. Was veranlasst du?',
    right: 'Bleche sperren und den Verkäufer unverzüglich informieren',
    wrong: 'Bleche sperren und die Anzeige bis zum Monatsabschluss zurückstellen',
    success: 'Adressat ist der Verkäufer. Wareneingang, Bestellnummer, Menge, Fotos und Absendung der konkreten Mängelanzeige sichern. Die rechtzeitige Absendung genügt nach § 377 Abs. 4 HGB. Im Fall bestätigt der Verkäufer die Ersatzlieferung auf seine Kosten.',
    consequence: 'Die Sperre allein genügt nicht. Wird ein erkennbarer Mangel nicht rechtzeitig angezeigt, gilt die Ware insoweit grundsätzlich als genehmigt. Arglistiges Verschweigen bleibt ausgenommen.',
    comparison: 'Ohne besondere Abrede gilt unverzügliche Prüfung, soweit im ordnungsmäßigen Geschäftsgang tunlich. Bei wirksam individuell vereinbarter zusätzlicher Prüfzeit ist die konkrete Abrede maßgeblich; es gilt keine pauschale gesetzliche Mehrtagesfrist.',
    proof: 'inventory',
    sourceUrls: [hgb(377), bgb(434), bgb(439)],
  },
  hidden: {
    title: 'Verdeckter Lieferantenmangel',
    prompt: 'Die übliche Eingangskontrolle blieb ohne Befund. Am Donnerstag zeigt sich beim Zuschnitt erstmals eine zuvor nicht erkennbare Materialabweichung. Was tust du?',
    right: 'Charge sperren und den Verkäufer unverzüglich nach Entdeckung informieren',
    wrong: 'Die Rüge unterlassen, weil seit der Anlieferung bereits mehrere Tage vergangen sind',
    success: 'Adressat ist der Verkäufer. Chargennummer, unauffälligen Eingangsbefund, Zeitpunkt und Befund beim Zuschnitt sowie Absendung der Anzeige dokumentieren. § 377 Abs. 3 HGB knüpft bei diesem verdeckten Mangel an die Entdeckung an.',
    consequence: 'Eine bei der üblichen Prüfung nicht erkennbare Abweichung kann nach Entdeckung noch gerügt werden. Bei verspäteter Anzeige greift grundsätzlich die Genehmigungsfiktion; auf sie kann sich ein arglistig handelnder Verkäufer nicht berufen.',
    comparison: 'Im Fall war der Befund bei der gebotenen Untersuchung nicht erkennbar. Ist eine besondere Prüfart individuell vereinbart und hätte sie den Befund schon beim Eingang gezeigt, kann das Ergebnis der Einordnung anders ausfallen.',
    proof: 'inventory',
    sourceUrls: [hgb(377), bgb(434), bgb(437)],
  },
  freight: {
    title: 'Äußerlich erkennbarer Transportschaden',
    prompt: 'Du hast den Versand zum Betrieb vom anderen Erfüllungsort verlangt. Bei Übergabe deiner Sendung vor Ort siehst du einen beschädigten Palettenrahmen und verbogene Teile. Welche Meldung ist für den Frachtfall nötig?',
    right: 'Schaden bei Ablieferung der abliefernden Person konkret anzeigen',
    wrong: 'Eine Woche warten und ausschließlich den Verkäufer informieren',
    success: 'Adressat ist der Frachtführer. Bei Ablieferung genügt die konkrete Anzeige gegenüber der abliefernden Person. Frachtbrief, Zustandsfotos, genaue Schadensbeschreibung und Bestätigung sichern. Als Empfänger kannst du Ansprüche aus dem Frachtvertrag im eigenen Namen geltend machen.',
    consequence: 'Bei äußerlich erkennbarem Schaden begründet die unterlassene Anzeige spätestens bei Ablieferung eine widerlegbare Vermutung unbeschädigter Ablieferung. Die Sieben-Tage-Regel betrifft äußerlich nicht erkennbare Schäden; eine Anzeige nach Ablieferung bedarf der Textform.',
    comparison: 'Unter den Voraussetzungen von § 447 BGB geht die Gefahr grundsätzlich mit Übergabe an den Frachtführer über. Trägt der Verkäufer laut wirksamer Einzelabrede die Gefahr bis zum Empfang, kommt zusätzlich der Verkäufer als Anspruchsgegner in Betracht. Die Anzeige gegenüber dem Frachtführer bleibt ein eigener Vorgang.',
    proof: 'shipping',
    sourceUrls: [hgb(421), hgb(425), hgb(438), bgb(447)],
  },
  customer: {
    title: 'Kundenretoure einer mangelfreien Ware',
    prompt: 'Ein Geschäftskunde bittet wegen umgeplanter Fertigung um Rücknahme. Die gelieferte Ware entspricht der Bestellung und im Vertrag wurde kein Rückgaberecht vereinbart. Wie entscheidest du?',
    right: 'Rücknahme ausdrücklich vereinbaren und Rücklauf getrennt belegen',
    wrong: 'Rückzahlung als gesetzliche Pflicht behandeln und den ursprünglichen Versand löschen',
    success: 'Vertragspartner ist dein Geschäftskunde. Kläre Menge, Zustand, Transportkosten und eine eventuelle Erstattung vor der Rücknahme. Rücklaufbeleg und Qualitätsprüfung verweisen auf den ursprünglichen Empfangsbeleg; eine Erstattung folgt nur nach der getroffenen Fallvereinbarung.',
    consequence: 'Die bloße Umplanung löst im Fall mangelfreier Ware ohne Rückgabeabrede kein gesetzliches Rückgaberecht aus. Ursprünglicher Ausgang, Rücklauf und etwaige Erstattung sind getrennte Vorgänge.',
    comparison: 'Mit einem individuell vereinbarten Rückgaberecht richten sich Frist, Mengen und Kosten nach der Abrede. Bei einer tatsächlich mangelhaften Lieferung führt die Prüfung stattdessen zu möglichen Mängelrechten, insbesondere Nacherfüllung.',
    proof: 'shipping',
    sourceUrls: [bgb(311), bgb(433), bgb(437), bgb(439)],
  },
};

export function projectLegalQuality(events = []) {
  if (!Array.isArray(events)) throw new TypeError('Rechtsentscheidungen müssen als Liste vorliegen.');
  const completed = new Set();
  const evidence = [];
  let active = null;
  let triedWrong = false;
  for (const id of events) {
    if (!active && Object.hasOwn(cases, id) && !completed.has(id)) {
      active = id;
      triedWrong = false;
      continue;
    }
    const current = cases[active];
    if (!current || (id !== active + '-right' && id !== active + '-wrong') ||
        (id === active + '-wrong' && triedWrong)) {
      throw new Error('Diese Rechtsentscheidung ist im aktuellen Fall nicht verfügbar.');
    }
    const correct = id === active + '-right';
    evidence.push({
      id, title: current.title + ' · ' + (correct ? 'Fall gelöst' : 'Folge prüfen'),
      detail: correct ? current.success + ' Vergleich: ' + current.comparison : current.consequence,
      proof: current.proof, sourceUrls: current.sourceUrls, correct,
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
    title: current?.title ?? 'Rechtsfälle in Einkauf und Versand',
    summary: [current?.prompt ?? (complete ? 'Vier Fälle abgeschlossen. Vergleiche Anspruchsgegner, Fristen und Belege.' :
      'Wähle einen Fall und entscheide, wer wann welche Meldung oder Vereinbarung erhält.')],
    actions: current ? [
      { id: active + '-right', label: current.right },
      ...(!triedWrong ? [{ id: active + '-wrong', label: current.wrong }] : []),
    ] : Object.entries(cases).filter(([id]) => !completed.has(id)).map(([id, entry]) => ({ id, label: entry.title })),
    evidence,
    complete,
  };
}
