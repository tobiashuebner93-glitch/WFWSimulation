const assets = ['Bank', 'Rohmaterial', 'Unfertige Erzeugnisse', 'Fertigware', 'Forderungen'];
const liabilities = ['Eigenkapital', 'Verbindlichkeiten', 'SimTAX'];
const income = ['Umsatz', 'Herstellkosten des Umsatzes', 'Übrige Gemeinkosten', 'Forderungsausfall'];
const metrics = [
  ['Aktiva', 'assets', assets, 1],
  ['Passiva einschließlich Ergebnis', 'capitalAndLiabilities', [...liabilities, ...income], -1],
  ['Monatsergebnis', 'result', income, -1],
  ['Offene Forderungen', 'receivable', ['Forderungen'], 1],
  ['Bank', 'bank', ['Bank'], 1],
  ['Bankveränderung', 'cashChange', ['Bank'], 1],
];

const references = {
  'ER-01': ['WE-01'], 'ZA-01': ['ER-01'], 'ME-01': ['ER-01'],
  'FE-01': ['ME-01', 'WK-01'], 'LS-01': ['FE-01'], 'AR-01': ['LS-01'],
  'ZE-01': ['AR-01'], 'FA-01': ['AR-01'], 'ST-01': ['AR-01', 'FA-01'],
};

export function createCloseTrace(view) {
  if (!view.january) return null;
  const { january, entries } = view;
  const januaryEntries = entries.filter(entry => entry.date <= january.date);
  const linesFor = (rows, accounts, sign) => rows.flatMap(entry => entry.lines
    .filter(([account, cents]) => accounts.includes(account) && cents !== 0)
    .map(([account, cents]) => ({
      id: entry.id, date: entry.date, period: entry.date.slice(0, 7), account, cents,
      contributionCents: cents * sign, references: references[entry.id] ?? [],
    })));
  const figures = metrics.map(([label, key, accounts, sign]) => {
    const rows = key === 'cashChange' ? januaryEntries.filter(entry => entry.id !== 'EB-01') : januaryEntries;
    const lines = linesFor(rows, accounts, sign);
    const totalCents = lines.reduce((sum, line) => sum + line.contributionCents, 0);
    if (totalCents !== january[key]) throw new Error(`Abschlusswert ${label} stimmt nicht mit seinen Buchungszeilen ab.`);
    return { label, totalCents, lines };
  });

  const corrections = entries.filter(entry => entry.date > january.date && ['FA-01', 'ST-01'].includes(entry.id));
  const history = corrections.length ? {
    period: corrections[0].date.slice(0, 7),
    before: january.receivable,
    after: view.balance.Forderungen,
    bankMovementCents: linesFor(corrections, ['Bank'], 1).reduce((sum, line) => sum + line.cents, 0),
    resultEffectCents: linesFor(corrections, income, -1).reduce((sum, line) => sum + line.contributionCents, 0),
    entries: corrections.map(entry => ({ ...entry, references: references[entry.id] })),
  } : null;
  return { figures, history, bab: view.bab };
}
