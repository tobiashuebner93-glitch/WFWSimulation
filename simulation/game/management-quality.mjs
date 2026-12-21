import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectRun } from './run.mjs';
import { isoDay } from './profile.mjs';

const hire = { domain: 'operations', action: 'employee-hire-jonas' };
const review = { domain: 'operations', action: 'employee-review-jonas' };
const eur = cents => Math.round(cents) / 100;

function fixedHalfYearWorkload() {
  const full = JSON.parse(readFileSync(new URL('./annual-workload.json', import.meta.url), 'utf8'));
  const history = [];
  let ticks = 0;
  for (const event of full) {
    history.push(event);
    if (event.domain === 'clock' && event.action === 'next-day') ticks += 1;
    if (ticks === 181) break;
  }
  if (ticks !== 181) throw new Error('Der Jahreslauf enthält keinen vollständigen Halbjahresabschnitt.');
  return history;
}

function addManagementBranch(history) {
  const result = [];
  let dayCount = 0;
  for (const event of history) {
    result.push(event);
    if (event.domain === 'clock' && event.action === 'next-day') {
      dayCount += 1;
      if (dayCount === 31) result.push(hire);
      if (dayCount === 32) result.push(review);
    }
  }
  return result;
}

function summarize(state, history, branch) {
  const employees = state.operations.employees;
  const assignments = state.operations.assignments;
  const work = state.operations.work;
  const workdaysThroughCutoff = employee => {
    let days = 0;
    for (let day = employee.hiredDay ?? 0; day < state.day; day += 1) {
      const date = new Date(Date.UTC(2027, 0, 1 + day));
      const weekday = date.getUTCDay();
      if (weekday !== 0 && weekday !== 6) days += 1;
    }
    return days;
  };
  const inspections = state.operations.orders.filter(order => order.inspection).map(order => ({
    orderId: order.id,
    day: order.inspection.day,
    score: order.inspection.score,
    target: order.inspection.target,
    margin: order.inspection.score - order.inspection.target,
  }));
  const closed = state.closes;
  const sums = fields => Object.fromEntries(fields.map(field => [field, closed.reduce((sum, row) => sum + (row[field] ?? 0), 0)]));
  const costCents = sums([
    'personnelExpenseCents', 'trainingExpenseCents', 'agencyExpenseCents',
    'premisesRentCents', 'machineRentCents', 'cogsCents',
  ]);
  const baselineDate = Date.UTC(2027, 0, 1);
  const periodEndDay = period => {
    const [year, month] = period.split('-').map(Number);
    return Math.round((Date.UTC(year, month, 0) - baselineDate) / 86400000);
  };
  const daysInMonth = period => {
    const [year, month] = period.split('-').map(Number);
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  };
  const plannedPayroll = employees.map(person => {
    const monthly = person.monthlyCostCents ?? 0;
    const months = closed.map(row => {
      const monthDays = daysInMonth(row.period);
      const endingDay = periodEndDay(row.period);
      const employedDays = person.hiredDay == null ? monthDays : Math.max(0, Math.min(monthDays, endingDay - person.hiredDay + 1));
      const actualCents = state.effects.filter(effect => effect.kind === 'operating-cost' && effect.category === 'personnel' &&
        effect.id === `PERSONAL:${person.id}:${row.period}`).reduce((sum, effect) => sum + effect.amount, 0);
      const plannedCents = employedDays ? Math.round(monthly * employedDays / monthDays) : 0;
      return { period: row.period, plannedCents, actualCents, varianceCents: actualCents - plannedCents,
        employedDays, monthDays };
    });
    return { employeeId: person.id, name: person.name, monthlyContractCents: monthly,
      months, plannedTotalCents: months.reduce((sum, row) => sum + row.plannedCents, 0) };
  });
  const plannedPayrollCents = plannedPayroll.reduce((sum, row) => sum + row.plannedTotalCents, 0);
  const actualPayrollEvents = state.effects.filter(effect => effect.kind === 'operating-cost' && effect.category === 'personnel');
  const actualPayrollCents = actualPayrollEvents.reduce((sum, effect) => sum + effect.amount, 0);
  const actualPayrollByEmployee = new Map();
  const personnelAdjustments = state.effects.filter(effect => effect.kind === 'manufacturing-adjustment' &&
    effect.sourceId?.startsWith('PERSONAL:') && effect.day <= (closed.length ? periodEndDay(closed.at(-1).period) : -1));
  const reclassifiedPayrollCents = personnelAdjustments.reduce((sum, effect) => sum + effect.amount, 0);
  for (const effect of actualPayrollEvents) {
    const employeeId = effect.id.split(':')[1];
    actualPayrollByEmployee.set(employeeId, (actualPayrollByEmployee.get(employeeId) ?? 0) + effect.amount);
  }
  for (const row of plannedPayroll) row.actualGrossPayrollCents = actualPayrollByEmployee.get(row.employeeId) ?? 0;
  const ordersById = new Map(state.operations.orders.map(order => [order.id, order]));
  const skillFirstUse = (employeeId, device) => work.filter(row => row.employeeId === employeeId && row.kind === 'manufacturing' &&
    ordersById.get(row.orderId)?.spec.device === device).map(row => row.day).sort((a, b) => a - b)[0] ?? null;
  const allInspections = inspections;
  const scoreAverage = allInspections.length
    ? allInspections.reduce((sum, row) => sum + row.score, 0) / allInspections.length
    : null;
  const targetAverage = allInspections.length
    ? allInspections.reduce((sum, row) => sum + row.target, 0) / allInspections.length
    : null;

  return {
    branch,
    period: { start: '2027-01-01', end: state.date, simulatedDays: state.day,
      closedThrough: closed.at(-1)?.period ?? null, closedMonths: closed.length },
    replay: { eventCount: history.length,
      workloadSha256: createHash('sha256').update(JSON.stringify(history)).digest('hex') },
    personnelTime: {
      byEmployee: employees.map(person => {
        const planned = assignments.filter(row => row.employeeId === person.id)
          .reduce((sum, row) => sum + row.minutes, 0);
        const capacityPlan = workdaysThroughCutoff(person) * (person.dailyMinutes ?? 480);
        const actual = work.filter(row => row.employeeId === person.id)
          .reduce((sum, row) => sum + row.minutes, 0);
        const training = work.filter(row => row.employeeId === person.id && row.kind === 'training')
          .reduce((sum, row) => sum + row.minutes, 0);
        return { employeeId: person.id, name: person.name, plannedWorkBlockMinutes: planned,
          plannedCapacityMinutes: capacityPlan,
          actualMinutes: actual, trainingMinutes: training, actualMinusPlannedCapacityMinutes: actual - capacityPlan };
      }),
      totalPlannedWorkBlockMinutes: assignments.reduce((sum, row) => sum + row.minutes, 0),
      totalPlannedCapacityMinutes: employees.reduce((sum, person) => sum + workdaysThroughCutoff(person) * (person.dailyMinutes ?? 480), 0),
      totalActualMinutes: work.reduce((sum, row) => sum + row.minutes, 0),
    },
    qualification: employees.map(person => {
      const targetSkills = person.id === 'E01' ? ['mill'] : ['bench'];
      return { employeeId: person.id, name: person.name, targetSkills,
        skills: [...person.skills].sort(), targetMet: targetSkills.every(skill => person.skills.includes(skill)),
        firstBenchUseDay: skillFirstUse(person.id, 'bench'), firstMillUseDay: skillFirstUse(person.id, 'mill'),
        motivation: person.motivation,
        training: person.training ? { id: person.training.id, completedDay: person.training.completedDay,
          proofId: person.training.proofId ?? null } : null };
    }),
    quality: { inspectedOrders: inspections.length, averageScore: scoreAverage,
      averageTarget: targetAverage, averageMarginToTarget: scoreAverage === null ? null : scoreAverage - targetAverage,
      underTarget: inspections.filter(row => row.margin < 0).length,
      sample: inspections.slice(0, 5) },
    cost: { source: 'gebuchte Monatsabschlüsse Januar–Juni; alle sechs Perioden abgeschlossen',
      throughPeriod: closed.at(-1)?.period ?? null,
      cents: costCents,
      euros: Object.fromEntries(Object.entries(costCents).map(([field, amount]) => [field, eur(amount)])),
      personnelPlanVsActual: { planBasis: 'vertraglicher Monatsbetrag × tatsächlich beschäftigt Kalendertage je Monat / Kalendertage des Monats; Cent-Rundung pro Monat',
        perEmployeePlan: plannedPayroll, actualCents: actualPayrollCents,
        actualEuros: eur(actualPayrollCents), plannedTotalCents: plannedPayrollCents,
        plannedTotalEuros: eur(plannedPayrollCents), varianceCents: actualPayrollCents - plannedPayrollCents,
        netPersonnelExpenseAfterManufacturingReclassificationCents: costCents.personnelExpenseCents ?? 0,
        manufacturingCostReclassificationCents: reclassifiedPayrollCents,
        sourceToPnlReconciliationCents: (costCents.personnelExpenseCents ?? 0) + reclassifiedPayrollCents,
        reconciles: actualPayrollCents === (costCents.personnelExpenseCents ?? 0) + reclassifiedPayrollCents,
        openPayrollLiabilityCents: state.operatingPayables.filter(row => row.id?.startsWith('PERSONAL:') && row.paidDay === null)
          .reduce((sum, row) => sum + row.amount, 0) },
      categoriesAreNotSummed: true,
      inventoryBalancesCents: closed.length ? { material: closed.at(-1).materialCents,
        wip: closed.at(-1).wipCents, finished: closed.at(-1).finishedCents } : null },
    orders: {
      generated: state.operations.orders.length,
      paid: state.operations.orders.filter(order => order.status === 'paid').length,
      expired: state.operations.orders.filter(order => order.status === 'expired').length,
      openAtCutoff: state.operations.orders.filter(order => !['paid', 'expired', 'rejected', 'defaulted'].includes(order.status)).length,
      withInspection: inspections.length,
    },
    decisions: branch.decisions,
  };
}

export function buildManagementQualityComparison() {
  const commonHistory = fixedHalfYearWorkload();
  const branched = addManagementBranch(commonHistory);
  const baseline = projectRun(commonHistory);
  const managed = projectRun(branched);
  if (baseline.date !== '2027-07-01' || managed.date !== baseline.date || baseline.day !== 181 || managed.day !== baseline.day) {
    throw new Error('Die beiden Pfade enden nicht am gleichen Simulationstag.');
  }
  if (baseline.operations.orders.length < 1 || baseline.closes.length !== 6 || managed.closes.length !== 6) {
    throw new Error('Der Replay belegt nicht sechs vollständige Monatsabschlüsse und echte V13-Aufträge.');
  }
  const jonas = managed.operations.employees.find(person => person.id === 'E02');
  if (!jonas || jonas.coachedOn == null) {
    throw new Error('Der Managementpfad belegt Einstellung und Mitarbeitergespräch nicht.');
  }
  const baselineSummary = summarize(baseline, commonHistory, {
    name: 'Fokussierte Inhaberführung',
    decisions: ['Gemeinsamer Garagenstart, identische Markt- und Ereignisfolge',
      'Vorhandene Standardplanung mit Qualifizierung und Maschinenmiete',
      'Keine zusätzliche Festanstellung oder individuelle Führungsintervention'],
  });
  const managedSummary = summarize(managed, branched, {
    name: 'Kapazitäts- und Feedbackpfad',
    decisions: ['Identische Basisereignisse und Anfragen wie im Vergleichspfad',
      'Jonas am 01.02.2027 eingestellt; Arbeitsaufnahme nach der im Run geltenden Frist',
      'Dokumentiertes Übergabeziel/Mitarbeitergespräch am ersten verfügbaren Tag'],
  });
  return {
    title: 'V13 O5 – reproduzierbarer Managementvergleich',
    scope: 'Zwei echte projectRun-Replays aus demselben regulären Garagenbetrieb; je 181 Simulationstage, sechs Monatsabschlüsse. Kein Mock und keine Runtimeänderung.',
    fixedInput: { startProfile: 'garageStart', startDate: '2027-01-01', endDay: 181,
      commonEventCount: commonHistory.length,
      annualWorkloadSource: 'simulation/game/annual-workload.json, unverändert bis einschließlich Tick 181',
      commonWorkloadSha256: createHash('sha256').update(JSON.stringify(commonHistory)).digest('hex'),
      sharedBaseDemand: true },
    paths: [baselineSummary, managedSummary],
    comparison: {
      additionalEmployees: managedSummary.qualification.length - baselineSummary.qualification.length,
      additionalEmployeeActualMinutes: managedSummary.personnelTime.byEmployee
        .filter(row => !baselineSummary.personnelTime.byEmployee.some(base => base.employeeId === row.employeeId))
        .reduce((sum, row) => sum + row.actualMinutes, 0),
      totalActualMinutesDelta: managedSummary.personnelTime.totalActualMinutes - baselineSummary.personnelTime.totalActualMinutes,
      totalPlannedCapacityMinutesDelta: managedSummary.personnelTime.totalPlannedCapacityMinutes - baselineSummary.personnelTime.totalPlannedCapacityMinutes,
      paidOrdersDelta: managedSummary.orders.paid - baselineSummary.orders.paid,
      inspectedOrdersDelta: managedSummary.quality.inspectedOrders - baselineSummary.quality.inspectedOrders,
      closedCostDeltasCents: Object.fromEntries(Object.keys(baselineSummary.cost.cents).map(key => [key,
        managedSummary.cost.cents[key] - baselineSummary.cost.cents[key]])),
      qualificationDelta: managedSummary.qualification.map(row => ({ employeeId: row.employeeId,
        addedInManagedPath: !baselineSummary.qualification.some(base => base.employeeId === row.employeeId),
        skills: row.skills, motivation: row.motivation })),
      attribution: 'Differenzen folgen den dokumentierten Interventionen Einstellung und Feedback; der identische Basisereignis-Hash hält Start und Eingabeereignisse fest. Marktwirkungen aus veränderter Kapazität bleiben echte Run-Folgen.',
    },
    limits: ['Planzeit unterscheidet verfügbare Kapazität (Arbeitstage × vertragliche Tagesminuten) von explizit gespeicherten Arbeitsblöcken; die reguläre automatische Tagesplanung schreibt keine solchen Blöcke.',
      'Kostenkategorien werden einzeln verglichen und nicht zu einer Summe addiert; Personalaufwand, Herstellkosten und Bestandswerte sind unterschiedliche Sichten.',
      'Kostenvergleich umfasst nur tatsächlich gebuchte Abschlüsse bis einschließlich des ausgewiesenen letzten Abschlussmonats.',
      'Der zusätzliche Personalpfad ist keine unabhängige A09-Abnahme und kein V13-Gesamt- oder Release-Gate.'],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = buildManagementQualityComparison();
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}
