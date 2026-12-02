const scenarios = {
  domestic: { name: 'Deutschland · Direktvertrieb', netUnit: 14500, freight: 6500, coordination: 1000, transitDays: 2,
    handover: 'Zustellung beim Käufer, Versand durch die Werkstatt' },
  direct: { name: 'Österreich · Direktvertrieb', netUnit: 15500, freight: 15000, coordination: 3500, transitDays: 4,
    handover: 'Zustellung beim Käufer, Werkstatt organisiert und trägt die Fracht' },
  partner: { name: 'Österreich · Vertriebspartner', netUnit: 14500, freight: 8500, coordination: 2000, transitDays: 3,
    handover: 'Übergabe am Betrieb; Partner organisiert die Weiterleitung, Werkstatt zahlt die vereinbarte Pauschale' },
};
const units = 10;
const variableCents = 108000;
const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const money = cents => eur.format(cents / 100);
const score = option => option.netUnit * units - variableCents - option.freight - option.coordination;
const format = option => option.name + ' · ' + units + ' Stück zu ' + money(option.netUnit) +
  ' · Fracht/Vertrieb ' + money(option.freight) + ' · Abstimmung ' + money(option.coordination) +
  ' · Laufzeit ' + option.transitDays + ' Tage · Beitrag ' + money(score(option));
const action = (id, label) => ({ id, label });
export function projectInternational(events) {
  let selected = null;
  let clarified = false;
  let complete = false;
  let skipped = false;
  const evidence = [{ id: 'INT-COMPARE', title: 'Gemeinsame Vergleichsbasis',
    detail: 'Zehn Einheiten derselben Leistung. Die drei Wege unterscheiden sich in Nettoangebot, Versand und Abstimmung. Lieferzuständigkeit ist ausdrücklich Teil der Fallvereinbarung.' }];
  for (const id of events) {
    if (!selected && (id === 'direct' || id === 'partner')) {
      selected = id;
      evidence.push({ id: 'INT-DRAFT', title: 'Entwurf zur Liefervereinbarung',
        detail: scenarios[id].handover + '. Der Kunde hat „Lieferung Freitag“ genannt. War damit der Versand oder der Empfang gemeint?' });
    } else if (selected && !clarified && !skipped && id === 'assume') {
      skipped = true;
      evidence.push({ id: 'INT-STOP', title: 'Versand bleibt offen', detail: '„Lieferung Freitag“ ist mehrdeutig. Unbestätigter Empfang erlaubt keine verbindliche Zusage.' });
    } else if (selected && !clarified && id === 'clarify') {
      clarified = true;
      evidence.push({ id: 'INT-CONFIRM', title: 'Schriftliche Rückbestätigung',
        detail: 'Der Ansprechpartner bestätigt schriftlich: „Ankunft Freitag bis 12 Uhr am Wareneingang“. Ansprechpartner, Ort, Verantwortlichkeit und Preis wurden gegenseitig abgeglichen.' });
    } else if (selected && clarified && !complete && id === 'confirm') {
      complete = true;
      evidence.push({ id: 'INT-ORDER', title: 'Abgestimmte Auslandskonditionen',
        detail: format(scenarios[selected]) + '. ' + scenarios[selected].handover + '. Beitrag nach direkt zurechenbaren Kosten: ' + money(score(scenarios[selected])) + '.' });
    } else throw new Error('Diese Auslandsentscheidung ist im aktuellen Vorgang nicht verfügbar.');
  }
  return {
    title: 'Lieferung über die Grenze',
    summary: [...Object.values(scenarios).map(format), 'Vergleich aus Sicht der Werkstatt, alle Beträge netto. Lieferzuständigkeiten und Kosten sind für den Fall vereinbart.',
      ...(selected ? ['Gewählt: ' + scenarios[selected].name] : [])],
    actions: !selected ? [action('direct', 'Direkt nach Österreich liefern'), action('partner', 'Vertriebspartner beauftragen')] :
      !clarified ? [action('clarify', 'Empfangstermin und Zuständigkeit schriftlich rückbestätigen'),
        ...(!skipped ? [action('assume', 'Versand am Freitag ohne Rückfrage zusagen')] : [])] :
        !complete ? [action('confirm', 'Abgestimmte Konditionen festhalten')] : [],
    evidence, complete, selected, contributionCents: complete ? score(scenarios[selected]) : null,
  };
}
