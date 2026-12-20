const gmbhMinimumEuros = 25000;

export function assessFormationCapital(form, capitalEuros, paidCents) {
  if (!['ug', 'gmbh'].includes(form) || !Number.isSafeInteger(capitalEuros) || capitalEuros < 1 ||
      !Number.isSafeInteger(capitalEuros * 100) || !Number.isSafeInteger(paidCents) || paidCents < 0 ||
      paidCents > capitalEuros * 100) {
    throw new RangeError('Bitte gib das Stammkapital in vollen Euro und die Einzahlung zwischen null und Stammkapital an.');
  }
  if (form === 'ug' && capitalEuros >= gmbhMinimumEuros) {
    throw new RangeError('Für eine neu gegründete UG muss das Stammkapital unter 25.000 € liegen.');
  }
  if (form === 'gmbh' && capitalEuros < gmbhMinimumEuros) {
    throw new RangeError('Eine GmbH benötigt mindestens 25.000 € Stammkapital.');
  }

  // This scenario models one cash contribution and a single share.
  const minimumPaidCents = form === 'ug' ? capitalEuros * 100 : Math.max(1250000, capitalEuros * 25);
  return { minimumPaidCents, missingCents: Math.max(0, minimumPaidCents - paidCents),
    outstandingCents: capitalEuros * 100 - paidCents };
}
