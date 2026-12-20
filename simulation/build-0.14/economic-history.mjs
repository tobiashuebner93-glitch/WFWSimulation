const months = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const prices = [
  [117.6, 118.1, 118.6, 119.2, 119.3, 119.4, 119.8, 119.7, 119.7, 120.2, 119.9, 120.5],
  [120.3, 120.8, 121.2, 121.7, 121.8, 121.8, 122.2, 122.3, 122.6, 123, 122.7, 122.7],
  [122.8, 123.1, 124.5, 125.2, 125, 124.6, 125.6, 125.8, 126.6, 126.5, 125.9],
];
const gdp = [
  [-0.7, 0.3, 0.3, 0.1],
  [0.1, 0, 0.3, 0.5],
  [0.8, 1, 1.2],
];
const number = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function renderEconomicHistory(panel, element) {
  const history = panel('Deutschland · Konjunktur und Preise 2024–2026');
  history.append(element('p', 'Amtliche Vergleichswerte. VPI bis November 2026, BIP bis zum dritten Quartal 2026.'));

  function series(title, periods, rows, url) {
    const details = element('details');
    const table = element('table');
    const header = element('tr');
    for (const label of ['Zeitraum', '2024', '2025', '2026']) {
      const cell = element('th', label);
      cell.scope = 'col';
      header.append(cell);
    }
    const head = element('thead');
    head.append(header);
    const body = element('tbody');
    for (const [index, period] of periods.entries()) {
      const row = element('tr');
      const label = element('th', period);
      label.scope = 'row';
      row.append(label);
      for (const year of rows) row.append(element('td', year[index] === undefined ? '—' : number.format(year[index])));
      body.append(row);
    }
    table.append(head, body);
    const source = element('a', 'Quelle · Statistisches Bundesamt');
    source.href = url;
    details.append(element('summary', title), table, source);
    history.append(details);
  }

  series('Verbraucherpreisindex, 2020 = 100', months, prices,
    'https://www.destatis.de/DE/Themen/Wirtschaft/Konjunkturindikatoren/Basisdaten/vpi001a.html');
  series('Reales BIP, Veränderung zum Vorjahresquartal in %', ['Q1', 'Q2', 'Q3', 'Q4'], gdp,
    'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/11/PD26_409_811.html');
}
