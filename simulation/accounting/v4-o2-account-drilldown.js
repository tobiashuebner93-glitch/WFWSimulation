import { canonicalizeV4Json } from './v4-run-save.js';
import { reconcileV4MonthlyJournal } from './v4-t0136-monthly-reconciliation.js';

export function projectV4AccountDrilldown({ runId, period, reconciled, monthPostings }, account) {
  if (!reconciled || reconciled.runId !== runId || reconciled.period !== period
    || typeof account !== 'string' || !Object.hasOwn(reconciled.opening ?? {}, account)) {
    throw new Error('Der Kontennachweis benötigt ein Konto des gewählten Monatsabschlusses.');
  }

  const replay = reconcileV4MonthlyJournal({ runId, period, opening: reconciled.opening, postings: monthPostings });
  for (const key of ['opening', 'movements', 'closing', 'evidence', 'debitCents', 'creditCents']) {
    if (!Object.hasOwn(reconciled, key) || canonicalizeV4Json(reconciled[key]) !== canonicalizeV4Json(replay[key])) {
      throw new Error('Monatsbelege und ausgewiesener Kontennachweis stimmen nicht überein.');
    }
  }

  const entries = monthPostings.flatMap(posting => {
    const lines = posting.lines.filter(line => line.account === account);
    if (!lines.length) return [];
    const { lines: allLines, ...reference } = posting;
    return [structuredClone({ ...reference, lines,
      deltaCents: lines.reduce((sum, { debitCents, creditCents }) => sum + debitCents - creditCents, 0) })];
  });

  return {
    runId, period, account,
    openingCents: replay.opening[account], movementCents: replay.movements[account], closingCents: replay.closing[account],
    entries,
  };
}
