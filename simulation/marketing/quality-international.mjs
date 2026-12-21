const lanes = {
  'at-direct': ['Österreich · direkt', 'EUR', 105, 1, 84, 0],
  'at-partner': ['Österreich · Partner', 'EUR', 105, 1, 54, 100],
  'ch-direct': ['Schweiz · direkt', 'CHF', 115, 1.04, 130, 48],
  'ch-partner': ['Schweiz · Partner', 'CHF', 115, 1.04, 90, 130],
};
const shocks = { base: 'Basis', fx: 'Schwächere Fremdwährung', freight: '50 % höhere Fracht', payment: '30 Tage zusätzliche Zahlungsdauer' };
const cents = euro => Math.round(euro * 100);
const money = value => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(value / 100);
const action = (id, label) => ({ id, label });
export function assessInternational(lane, shock) {
  const [label, currency, price, exchange, freight, channel] = lanes[lane];
  const rate = shock === 'fx' && currency !== 'EUR' ? exchange * 0.9 : exchange;
  const revenue = cents(10 * price * rate);
  const production = cents(670);
  const transport = cents(freight * (shock === 'freight' ? 1.5 : 1));
  const distribution = cents(channel);
  const days = shock === 'payment' ? 60 : 30;
  const cashNeed = production + transport + distribution;
  const funding = Math.round(cashNeed * 0.08 * days / 365);
  return { label, currency, price, rate, revenue, production, transport, distribution, days, cashNeed, funding,
    contribution: revenue - cashNeed - funding };
}
export function projectQualityInternational(events = []) {
  let lane = 'at-direct';
  let shock = 'base';
  let entry = null;
  const evidence = [
    { id: 'V10Q-INT', title: 'Auslandskalkulation', detail: 'Ein Los mit zehn Teilen. Verglichen werden Produktions-, Fracht-, Vertriebskosten und Kapitalbindung.' },
    { id: 'V10Q-SHOCKS', title: 'Stresstests', detail: 'Jeder Gegenlauf verändert genau einen Faktor. Im Euroraum entfällt der modellierte Wechselkurseffekt.' },
  ];
  for (const id of events) {
    if (id.startsWith('choose-') && Object.hasOwn(lanes, id.slice(7))) lane = id.slice(7);
    else if (id.startsWith('stress-') && Object.hasOwn(shocks, id.slice(7))) shock = id.slice(7);
    else if (id === 'enter' && !entry) {
      const offer = assessInternational(lane, shock);
      if (offer.contribution <= 0 || offer.cashNeed > 100000) throw new Error('Das Los erfüllt die Eintrittsgrenzen nicht.');
      entry = { lane, shock, offer };
      evidence.push({ id: 'entry-' + evidence.length, title: 'Markteintritt', detail: offer.label + ' · Beitrag ' + money(offer.contribution) + ' · Kapitalbedarf ' + money(offer.cashNeed) });
    } else if (id === 'withdraw' && entry) {
      evidence.push({ id: 'withdrawal-' + evidence.length, title: 'Künftige Akquise beendet', detail: entry.offer.label + ' · Die Entscheidung und ihre Konditionen bleiben im Verlauf erhalten.' });
      entry = null;
    } else throw new Error('Diese Auslandsentscheidung ist derzeit nicht möglich.');
  }
  const metrics = assessInternational(lane, shock);
  return { title: 'Auslandsmärkte im Vergleich', lane, shock, entry, metrics, evidence,
    summary: [
      'Szenario für zehn Teile. 1.000 € verfügbare Mittel, 8 % jährlicher Kalkulationszins. Vertragliche Kostenannahmen für Fracht und Vertrieb.',
      ...Object.keys(lanes).map(key => {
        const row = assessInternational(key, shock);
        return row.label + ' · Beitrag ' + money(row.contribution) + ' · gebunden ' + money(row.cashNeed) + ' für ' + row.days + ' Tage';
      }),
      metrics.label + ' · ' + shocks[shock] + ' · ' + metrics.price + ' ' + metrics.currency + ' je Teil · Umrechnungsfaktor ' + metrics.rate.toFixed(3),
      'Erlös ' + money(metrics.revenue) + ' · Fertigung ' + money(metrics.production) + ' · Fracht ' + money(metrics.transport) + ' · Vertrieb ' + money(metrics.distribution) + ' · Kapitalbindungskosten ' + money(metrics.funding),
      entry ? 'Aktiver Absatzweg: ' + entry.offer.label : 'Kein Absatzweg freigegeben.',
      'Steuer und Zoll werden in diesem Kalkulationsfall nicht berechnet.',
    ],
    actions: [
      ...Object.entries(lanes).map(([key, [label]]) => action('choose-' + key, label)),
      ...Object.entries(shocks).map(([key, label]) => action('stress-' + key, label)),
      ...(entry ? [action('withdraw', 'Künftige Akquise beenden')] :
        metrics.contribution > 0 && metrics.cashNeed <= 100000 ? [action('enter', 'Markteintritt freigeben')] : []),
    ] };
}
