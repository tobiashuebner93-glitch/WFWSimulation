// Allocate the original booked tax by cumulative gross amounts. Rounding
// differences stay with the reference invoice and are cleared at full allocation.
export function allocatedTaxCents(grossCents, taxCents, previousGrossCents, amountCents) {
  const values = [grossCents, taxCents, previousGrossCents, amountCents];
  if (!values.every(value => Number.isSafeInteger(value) && value >= 0) ||
      grossCents === 0 || taxCents > grossCents || amountCents === 0 ||
      previousGrossCents > grossCents || amountCents > grossCents - previousGrossCents) {
    throw new RangeError('Steueraufteilung überschreitet den belegten Bruttobetrag oder enthält ungültige Centwerte.');
  }
  const gross = BigInt(grossCents);
  const tax = BigInt(taxCents);
  const share = amount => (BigInt(amount) * tax + gross / 2n) / gross;
  return Number(share(previousGrossCents + amountCents) - share(previousGrossCents));
}

export function isCustomerReceipt(kind) {
  return kind === 'customer-payment' || kind === 'export-payment' || kind === 'customer-prepayment' ||
    kind === 'customer-part-payment' || kind === 'customer-recovery' || kind === 'license-grant-payment';
}
