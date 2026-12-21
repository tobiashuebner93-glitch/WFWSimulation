export function estimatePurchase({ cost, equity, annualBps, months }) {
  if (![cost, equity, annualBps, months].every(Number.isSafeInteger) || cost < 1 || cost > 100_000_000 ||
      equity < 0 || equity > cost || annualBps < 0 || annualBps > 10_000 || months < 1 || months > 360) {
    throw new RangeError('Prüfe Kaufpreis, Eigenmittel, Zins und Laufzeit.');
  }
  const principal = cost - equity;
  const monthlyRate = annualBps / 120_000;
  const monthly = Math.round(monthlyRate ? principal * monthlyRate / (1 - (1 + monthlyRate) ** -months) :
    principal / months);
  let balance = principal;
  let interest = 0;
  let last = 0;
  for (let month = 1; balance > 0 && month <= months; month++) {
    const charge = Math.round(balance * monthlyRate);
    const payDown = month === months ? balance : Math.min(balance, Math.max(0, monthly - charge));
    balance -= payDown;
    interest += charge;
    last = payDown + charge;
  }
  return { principal, monthly, last, interest, total: cost + interest };
}
