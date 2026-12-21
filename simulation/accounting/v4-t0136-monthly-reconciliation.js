import { projectV4CustomerJournal } from './v4-t0136-journal.js';

const assets = ['Bank', 'Forderungen', 'Rohmaterial', 'Unfertige Erzeugnisse', 'Fertigware'];
const capital = ['Eigenkapital', 'Verbindlichkeiten', 'Werkstattverbindlichkeiten', 'SimTAX'];
const resultAccounts = ['Umsatz', 'Herstellkosten des Umsatzes', 'Übrige Gemeinkosten', 'Forderungsausfall'];
const accounts = [...assets, ...capital, ...resultAccounts];
const accountSet = new Set(accounts);
const expectedAccounts = {
  bankCents: 'Bank',
  receivableCents: 'Forderungen',
  payableCents: 'Verbindlichkeiten',
  simTaxCents: 'SimTAX',
};
const isId = value => typeof value === 'string' && value.length > 0 && value.trim() === value;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isPeriod = value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const totals = keys => Object.fromEntries(keys.map(key => [key, 0]));

function addCents(first, second) {
  const amount = first + second;
  if (!Number.isSafeInteger(amount)) throw new RangeError('Centbereich des Monatsabgleichs überschritten.');
  return amount;
}

function sumAccounts(balances, names) {
  return names.reduce((sum, account) => addCents(sum, balances[account]), 0);
}

export function projectV4MonthlyCustomerPostings({ ledger, period, invoiceIds }) {
  if (!isPeriod(period) || !Array.isArray(invoiceIds) || invoiceIds.some(id => !isId(id))) {
    throw new TypeError('Der Abgleich benötigt die ausdrücklich zugeordneten Kundenrechnungen.');
  }
  const journal = projectV4CustomerJournal(ledger);
  const assigned = new Set(invoiceIds);
  if (assigned.size !== invoiceIds.length || invoiceIds.some(id => !journal.some(entry => entry.invoiceId === id))) {
    throw new Error('Kundenrechnungszuordnung ist doppelt oder unbelegt.');
  }
  return journal.filter(entry => entry.period === period && assigned.has(entry.invoiceId))
    .map(({ sourceEventId, sourceRef, date, lines }) => ({
      runId: ledger.runId, source: 'customer', sourceEventId, sourceRef, date, lines,
    }));
}

// Reconciles already projected journal lines. It confers no booking authority.
export function reconcileV4MonthlyJournal({ runId, period, opening, postings, expectedClosing = {} }) {
  if (!isId(runId) || !isPeriod(period) || !isRecord(opening) || !Array.isArray(postings)
    || !isRecord(expectedClosing) || Object.keys(expectedClosing).some(key => !Object.hasOwn(expectedAccounts, key))) {
    throw new TypeError('Lauf, Periode, Eröffnung und Belege sind erforderlich.');
  }
  const openingBalances = totals(accounts);
  for (const [account, cents] of Object.entries(opening)) {
    if (!accountSet.has(account) || !Number.isSafeInteger(cents)) throw new Error('Ungültiger Eröffnungssaldo.');
    openingBalances[account] = cents;
  }
  if (sumAccounts(openingBalances, accounts) !== 0) throw new Error('Eröffnungssalden sind nicht ausgeglichen.');

  const movements = totals(accounts);
  const evidence = [];
  const seen = new Set();
  let debitCents = 0;
  let creditCents = 0;
  for (const posting of postings) {
    if (posting?.runId !== runId || !isId(posting.source) || !isId(posting.sourceEventId)
      || !isId(posting.sourceRef) || !isDate(posting.date) || posting.date.slice(0, 7) !== period
      || !Array.isArray(posting.lines) || posting.lines.length < 2) {
      throw new Error('Journalbeleg gehört nicht vollständig zu Lauf und Periode.');
    }
    const key = JSON.stringify([posting.source, posting.sourceEventId]);
    if (seen.has(key)) throw new Error('Journalbeleg wurde mehrfach übergeben.');
    seen.add(key);
    let debit = 0;
    let credit = 0;
    for (const line of posting.lines) {
      if (!accountSet.has(line?.account) || !Number.isSafeInteger(line.debitCents)
        || !Number.isSafeInteger(line.creditCents) || line.debitCents < 0 || line.creditCents < 0
        || (line.debitCents > 0) === (line.creditCents > 0)) {
        throw new Error('Ungültige Soll-/Haben-Zeile im Journal.');
      }
      debit = addCents(debit, line.debitCents);
      credit = addCents(credit, line.creditCents);
      movements[line.account] = addCents(movements[line.account], line.debitCents - line.creditCents);
    }
    if (debit !== credit) throw new Error('Soll und Haben des Journalbelegs stimmen nicht überein.');
    debitCents = addCents(debitCents, debit);
    creditCents = addCents(creditCents, credit);
    evidence.push({ source: posting.source, sourceEventId: posting.sourceEventId, sourceRef: posting.sourceRef, date: posting.date });
  }

  const closing = Object.fromEntries(accounts.map(account => [account, addCents(openingBalances[account], movements[account])]));
  const checks = {};
  for (const [key, account] of Object.entries(expectedAccounts)) {
    const expected = expectedClosing[key];
    const actual = (capital.includes(account) ? -closing[account] : closing[account]) || 0;
    if (expected !== undefined && !Number.isSafeInteger(expected)) throw new Error('Ungültiger Vergleichssaldo.');
    checks[key] = { actualCents: actual, expectedCents: expected ?? null,
      status: expected === undefined ? 'PENDING' : actual === expected ? 'PASS' : 'NONPASS' };
  }
  const statuses = Object.values(checks).map(check => check.status);
  const status = statuses.includes('NONPASS') ? 'NONPASS' : statuses.includes('PENDING') ? 'PENDING' : 'PASS';
  return {
    runId, period, status, evidence, debitCents, creditCents, opening: openingBalances, movements, closing, checks,
    bankChangeCents: movements.Bank, resultCents: -sumAccounts(movements, resultAccounts) || 0,
    assetsCents: sumAccounts(closing, assets),
    capitalAndLiabilitiesCents: -sumAccounts(closing, [...capital, ...resultAccounts]) || 0,
  };
}
