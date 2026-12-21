import { projectAccounting } from './accounting.mjs';

const sum = values => values.reduce((total, value) => total + value, 0);
const amount = value => Number.isSafeInteger(value) && value >= 0;

export function disposalQuote(bookValueCents) {
  if (!amount(bookValueCents)) throw new TypeError('Für das Restwertangebot fehlt ein gültiger Buchwert.');
  return Math.round(bookValueCents * 7 / 10);
}

function posting(id, date, label, amount, debit, credit) {
  return { id, date, label, amount, debit, credit };
}

function checkInstructions(elapsed, disposeMonth, corrections) {
  if (!Number.isInteger(elapsed) || elapsed < 0 || elapsed > 12 ||
      (disposeMonth !== null && disposeMonth !== 12) || !Array.isArray(corrections)) {
    throw new TypeError('Nur zwölf Monate, mit optionalem Anlagenabgang im letzten offenen Monat, sind zulässig.');
  }
  const ids = new Set();
  for (const correction of corrections) {
    if (!correction || !/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(correction.id) || ids.has(correction.id) ||
        !Number.isInteger(correction.serviceMonth) || correction.serviceMonth < 1 ||
        !Number.isInteger(correction.month) || correction.month <= correction.serviceMonth ||
        correction.month > 12 || !amount(correction.amountCents) || correction.amountCents === 0 || correction.amountCents > 100000000) {
      throw new Error('Die Korrektur benötigt eine eindeutige Referenz auf eine frühere Periode und eine offene Buchungsperiode.');
    }
    ids.add(correction.id);
  }
}

function adjustedCosts(bab, correction) {
  if (!correction) return bab;
  const [admin, variable, depreciation] = bab.pools;
  const totalWeight = sum(admin.weights);
  if (!totalWeight) throw new Error('Für die Verwaltungskosten fehlt ein Flächenschlüssel.');
  const first = Math.round(correction * admin.weights[0] / totalWeight);
  const cuts = bab.jobs.every(job => !job.quantity) ? [0, 0] :
    !bab.jobs[0].quantity ? [0, correction] :
      !bab.jobs[1].quantity ? [correction, 0] : [first, correction - first];
  const jobs = bab.jobs.map((job, i) => ({
    ...job,
    overheadCents: job.overheadCents + cuts[i],
    total: job.total + cuts[i],
    unitCents: job.quantity ? Math.round((job.total + cuts[i]) / job.quantity) : null,
  }));
  return {
    ...bab,
    pools: [{ ...admin, cents: admin.cents + correction, cuts: admin.cuts.map((value, i) => value + cuts[i]),
      actualRate: jobs.every(job => !job.quantity) ? null : (admin.cents + correction) /
        sum(admin.weights.filter((_, i) => jobs[i].quantity)) }, variable, depreciation],
    jobs,
    poolTotalCents: bab.poolTotalCents + correction,
    allocatedCents: bab.allocatedCents + sum(cuts),
    unallocatedCents: bab.unallocatedCents + correction - sum(cuts),
  };
}

function flexibleCostSheet(actual, standard, normalVolume, correction) {
  const actualVolume = sum(actual.bab.jobs.map(job => job.quantity));
  const [administration, workshop, machine] = actual.bab.pools;
  const fixedPlanCents = standard.fixedShopCents + standard.assetDepreciationCents;
  const variablePlanCents = standard.normalVariableShopCents ?? standard.variableShopCents;
  const actualCents = actual.bab.poolTotalCents;
  const variableAtActualCents = Math.round(variablePlanCents * actualVolume / normalVolume);
  const fixedAppliedCents = Math.round(fixedPlanCents * actualVolume / normalVolume);
  const flexibleBudgetCents = fixedPlanCents + variableAtActualCents;
  const appliedStandardCents = fixedAppliedCents + variableAtActualCents;
  const employmentVarianceCents = flexibleBudgetCents - appliedStandardCents;
  const spendingVarianceCents = actualCents - flexibleBudgetCents;
  const totalVarianceCents = actualCents - appliedStandardCents;
  const contributionI = actual.bab.contributionCents;
  const contributionII = contributionI - machine.cents;
  const jobs = actual.bab.jobs.map((job, index) => ({
    id: job.id, article: job.article, units: job.quantity, contributionI: job.contributionCents,
    productFixedCents: machine.cuts[index], contributionII: job.contributionCents - machine.cuts[index],
  }));
  if (totalVarianceCents !== employmentVarianceCents + spendingVarianceCents ||
      contributionII !== sum(jobs.map(job => job.contributionII)) - (machine.cents - sum(machine.cuts)) ||
      actualCents !== administration.cents + workshop.cents + machine.cents) {
    throw new Error('Die Beschäftigungsabweichung oder Deckungsbeitragsstufe stimmt nicht ab.');
  }
  return {
    normalVolume, actualVolume,
    employment: actualVolume < normalVolume ? 'Unterauslastung' :
      actualVolume > normalVolume ? 'Überauslastung' : 'Normalauslastung',
    fixedPlanCents, variablePlanCents, actualCents, flexibleBudgetCents, appliedStandardCents,
    employmentVarianceCents, spendingVarianceCents, totalVarianceCents,
    contributionI, contributionII, administrationCents: administration.cents, jobs, correctionCents: correction,
    fixedAppliedCents, variableAtActualCents,
  };
}

export function projectAccountingQuality({ plan, baselinePlan = plan, elapsed, drivers, disposeMonth = null, securityRelease = false, corrections = [] }) {
  checkInstructions(elapsed, disposeMonth, corrections);
  if (plan.periods.length !== 12 || baselinePlan.periods.length !== 12 ||
      plan.periods.some((period, index) => period.month !== index + 1) ||
      baselinePlan.periods.some((period, index) => period.month !== index + 1)) {
    throw new TypeError('V8 benötigt Plan und Buchungen von Januar bis Dezember.');
  }
  const base = projectAccounting({ plan, elapsed, drivers, measureMonth: null });
  const ledger = base.ledger.slice(0, 1);
  let outstanding = 0;
  let cumulativeResult = 0;
  const months = base.months.map((month, index) => {
    const { closeDate, ledger: basePostings } = month;
    const postings = [...basePostings];
    const correctionRows = corrections.filter(row => row.month === month.month);
    const correctionCents = sum(correctionRows.map(row => row.amountCents));
    for (const row of correctionRows) {
      postings.push(posting('V8-KORR-' + row.id, closeDate,
        'Verwaltungskostenbeleg ' + row.id + ' für Monat ' + row.serviceMonth,
        row.amountCents, 'Werkstattkosten', 'Werkstattverbindlichkeiten'));
    }
    outstanding += correctionCents;
    const disposing = disposeMonth === month.month;
    let disposal = null;
    if (disposing) {
      if (!month.assetCents) throw new Error('Ein Anlagenabgang benötigt eine aktivierte Maschine mit Restbuchwert.');
      if (month.debtCents > 0 && !securityRelease) {
        throw new Error('Das beliehene Anlagegut benötigt vor dem Verkauf eine Freigabe des Kreditgebers.');
      }
      const proceedsCents = disposalQuote(month.assetCents);
      if (proceedsCents) postings.push(posting('V8-ABGANG-ZAHLUNG', closeDate, 'Eingang aus Anlagenverkauf',
        proceedsCents, 'Bank', 'Anlagenverkaufserlös'));
      postings.push(posting('V8-ABGANG-BUCHWERT', closeDate, 'Ausbuchung Restbuchwert',
        month.assetCents, 'Anlagenabgangsaufwand', 'Maschinen'));
      disposal = { date: closeDate, proceedsCents, writtenOffCents: month.assetCents,
        resultCents: proceedsCents - month.assetCents, remainingDebtCents: month.debtCents,
        releaseRef: month.debtCents > 0 ? 'V8-ABGANG-BANKFREIGABE' : null };
    }
    const bankCents = month.bankCents + (disposal?.proceedsCents ?? 0);
    const assetCents = disposing ? 0 : month.assetCents;
    const resultCents = month.resultCents - correctionCents + (disposal?.resultCents ?? 0);
    cumulativeResult += resultCents;
    const bab = adjustedCosts(month.bab, correctionCents);
    const standard = baselinePlan.periods[index];
    const normalVolume = standard.normalVolume ?? sum(standard.orders.map(job => job.quantity));
    if (!amount(normalVolume)) throw new Error('Für die flexible Plankostenrechnung fehlt die Normalbeschäftigung.');
    const flexibleBab = normalVolume ? flexibleCostSheet({ ...month, bab }, standard, normalVolume, correctionCents) : null;
    const assetsCents = bankCents + assetCents + month.receivablesCents;
    const debtAndEquityCents = month.debtCents + plan.openingBankCents + outstanding + cumulativeResult;
    const interestCents = sum(basePostings.filter(row => row.debit === 'Zinsaufwand').map(row => row.amount));
    const checks = { ...month.checks, balanceSheet: assetsCents === debtAndEquityCents,
      contribution: !flexibleBab || resultCents === flexibleBab.contributionII - flexibleBab.administrationCents
        - interestCents + (disposal?.resultCents ?? 0),
      allocation: bab.allocatedCents + bab.unallocatedCents === bab.poolTotalCents };
    if (!Object.values(checks).every(Boolean)) throw new Error('Der Qualitätsmonatsabschluss stimmt nicht ab.');
    ledger.push(...postings);
    return { ...month, checks, ledger: postings, bankCents, assetCents, resultCents,
      assetsCents, debtAndEquityCents, workshopPayableCents: outstanding, correctionCents, disposal,
      baseline: { bankCents: standard.endingBankCents, resultCents: standard.resultCents },
      bab, flexibleBab };
  });
  if (new Set(ledger.map(entry => entry.id)).size !== ledger.length) throw new Error('Doppelter Qualitätsbeleg.');
  return { months, ledger, contractId: plan.offer.contractId ?? plan.offer.id };
}
