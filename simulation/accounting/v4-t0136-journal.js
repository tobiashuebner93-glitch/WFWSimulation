import { replayV4T0136FinanceLedger } from './v4-t0136-finance-ledger.js';

const accountEffects = [
  ['Bank', 'bankEffectCents', 1],
  ['Forderungen', 'receivableEffectCents', 1],
  ['Umsatz', 'revenueEffectCents', -1],
  ['Forderungsausfall', 'receivableLossEffectCents', 1],
  ['SimTAX', 'simTaxEffectCents', -1],
];

export function projectV4CustomerJournal(ledger) {
  const replay = replayV4T0136FinanceLedger(ledger);
  return replay.journalEvents.map(event => {
    const lines = accountEffects.map(([account, key, sign]) => [account, sign * event[key]]);
    if (event.type === 'simtax_default_correction') {
      // The reversal reduces the loss. The original gross loss remains in the subledger.
      lines.push(['Forderungsausfall', event.simTaxEffectCents]);
    }
    const bookedLines = lines.filter(([, cents]) => cents !== 0).map(([account, cents]) => ({
      account, debitCents: Math.max(cents, 0), creditCents: Math.max(-cents, 0),
    }));
    const debitCents = bookedLines.reduce((sum, line) => sum + line.debitCents, 0);
    const creditCents = bookedLines.reduce((sum, line) => sum + line.creditCents, 0);
    if (!Number.isSafeInteger(debitCents) || debitCents !== creditCents) {
      throw new Error('Soll und Haben der Kundenbuchung stimmen nicht überein.');
    }
    return {
      id: event.journalEventId, sourceEventId: event.sourceEventId, sourceRef: event.sourceRef,
      invoiceId: event.invoiceId, type: event.type, date: event.effectiveDate, period: event.period,
      lines: bookedLines, debitCents, creditCents,
    };
  });
}
