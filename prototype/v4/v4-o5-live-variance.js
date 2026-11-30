const accounts = {
  cogsCents: 'Herstellkosten des Umsatzes',
  overheadCents: 'Übrige Gemeinkosten',
};
const validPeriod = period => typeof period === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
const validDate = date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const id = value => typeof value === 'string' && value.length > 0 && value.trim() === value;

function cents(value) {
  if (!Number.isSafeInteger(value)) throw new RangeError('Der Plan-Ist-Abgleich benötigt sichere Centwerte.');
  return value;
}

function actualFor(close, account) {
  const amountCents = cents(close.reconciled.movements[account]);
  const evidence = [];
  for (const posting of close.monthPostings) {
    const lines = posting.lines.filter(line => line.account === account);
    if (!lines.length) continue;
    if (posting.runId !== close.runId || !validDate(posting.date) || posting.date.slice(0, 7) !== close.period
      || !id(posting.sourceEventId) || !id(posting.sourceRef)) {
      throw new Error('Istbelege müssen demselben Lauf und Monat angehören.');
    }
    const movement = lines.reduce((total, line) => cents(total + cents(line.debitCents) - cents(line.creditCents)), 0);
    evidence.push({ eventId: posting.sourceEventId, sourceRef: posting.sourceRef, date: posting.date, amountCents: movement });
  }
  if (new Set(evidence.map(row => row.eventId)).size !== evidence.length
    || evidence.reduce((total, row) => cents(total + row.amountCents), 0) !== amountCents) {
    throw new Error('Istbelege und Monatsbewegung stimmen nicht überein.');
  }
  return { amountCents, evidence };
}

export function projectV4LiveVariance({ runId, plans, monthCloses }) {
  if (!id(runId) || !Array.isArray(plans) || !Array.isArray(monthCloses)) {
    throw new TypeError('Der Plan-Ist-Abgleich benötigt einen Lauf und monatliche Plan- und Istbelege.');
  }
  const planByPeriod = new Map();
  const planRefs = new Set();
  for (const plan of plans) {
    if (plan?.runId !== runId || !validPeriod(plan.period) || !validDate(plan.recordedOn)
      || plan.recordedOn > `${plan.period}-01` || !id(plan.sourceRef)
      || planByPeriod.has(plan.period) || planRefs.has(plan.sourceRef)
      || Object.keys(accounts).some(key => !Number.isSafeInteger(plan[key]) || plan[key] < 0)) {
      throw new Error('Der Planstand benötigt einen eindeutigen, spätestens zum Monatsbeginn erfassten Beleg.');
    }
    planByPeriod.set(plan.period, plan);
    planRefs.add(plan.sourceRef);
  }
  const closeByPeriod = new Map();
  for (const close of monthCloses) {
    if (close?.runId !== runId || !validPeriod(close.period) || closeByPeriod.has(close.period)
      || !['PASS', 'PENDING', 'NONPASS'].includes(close.coveredStatus)) {
      throw new Error('Der Plan-Ist-Abgleich benötigt eindeutige Monatsabschlüsse desselben Laufs.');
    }
    closeByPeriod.set(close.period, close);
  }
  const periods = [...new Set([...planByPeriod.keys(), ...closeByPeriod.keys()])].sort();
  return periods.map(period => {
    const plan = planByPeriod.get(period);
    const close = closeByPeriod.get(period);
    const observed = close?.coveredStatus === 'PASS';
    return {
      period,
      status: close?.coveredStatus === 'NONPASS' ? 'NONPASS' : plan && observed ? 'PASS' : 'PENDING',
      planRef: plan?.sourceRef ?? null,
      planRecordedOn: plan?.recordedOn ?? null,
      pendingReason: !plan ? 'plan_missing' : !close ? 'close_missing'
        : !observed ? 'close_not_reconciled' : null,
      metrics: Object.entries(accounts).map(([key, account]) => {
        const plannedCents = plan?.[key] ?? null;
        const actual = observed ? actualFor(close, account) : null;
        return {
          account, plannedCents, actualCents: actual?.amountCents ?? null,
          deltaCents: plan && actual ? cents(actual.amountCents - plannedCents) : null,
          evidence: actual?.evidence ?? [],
        };
      }),
    };
  });
}
