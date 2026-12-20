import { compareInvestmentQuality, rollingFinancePlan } from './finance-quality.mjs';
import { projectAccountingQuality } from './accounting-quality.mjs';
import { compareControl, measures } from './control-quality.mjs';

export const qualitySections = {
  'quality-investment': 'Investitionsvergleich', 'quality-finance': 'Rollierende Liquidität',
  'quality-funding': 'Kreditentscheidung', 'quality-books': 'Zwölf Monatsabschlüsse',
  'quality-bab': 'Flexible Kostenrechnung', 'quality-control': 'Maßnahmenvergleich',
};
const scenarioNames = { base: 'Basis', chance: 'Chance', stress: 'Stress' };
const markerId = (route, marker) => 'beleg-' + route + '-' + marker;
const monthNames = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' });
const monthOptions = Object.fromEntries(Array.from({ length: 12 }, (_, i) =>
  [i + 1, monthNames.format(new Date(Date.UTC(2027, i, 1)))]));

export function renderQuality(route, q, base, ui) {
  const { el, euro, panel, details, table, form, select, button, apply } = ui;
  const act = (type, options = {}, message = 'Entscheidung gespeichert.') =>
    apply({ type: 'quality-' + type, ...options }, message);
  const appendCash = (p, plan) => {
    p.append(el('p', 'Tiefster Bankbestand ' + euro(plan.lowestBankCents) + ' am ' + plan.lowestBankDate +
      ' · Finanzierungsbedarf zur Reserve ' + euro(plan.financingGapCents)));
    table(p, ['Monatsende', 'Startbank', 'Eingänge', 'Ausgänge', 'Endbank', 'Ergebnis'],
      plan.periods.map(m => [m.closeDate, euro(m.openingBankCents), euro(m.receiptsCents), euro(m.paymentsCents),
        euro(m.endingBankCents), euro(m.resultCents)]));
  };
  if (route === 'quality-investment') {
    const p = panel('Vier Alternativen bei gleichem Bedarf');
    renderInvestmentQuality(p, q.investment, ui);
  }
  if (route === 'quality-finance') {
    const p = panel('Zwölf Monate ab dem gewählten Planbeginn');
    const [f, go] = form(p, 'Planbeginn verschieben', () => act('window', { month: Number(month.value) }));
    const month = select(f, 'Erster Planmonat 2027', monthOptions, String(q.planningMonth));
    f.append(go);
    const comparison = select(p, 'Vergleichsszenario', scenarioNames, q.comparison);
    comparison.addEventListener('change', () => act('compare', { scenario: comparison.value }));
    appendCash(p, q.window);
    appendCash(details(p, 'Gegenlauf · ' + scenarioNames[q.comparison]), q.alternative);
    if (q.measure !== 'none') appendCash(details(p, 'Ursprünglicher Plan ab Januar ohne Maßnahme'), q.baseline);
    if (location.hash.includes(':beleg')) {
      const exercise = details(p, 'Fallbeleg · Zweimal verzögerter Kundeneingang');
      exercise.open = true;
      appendCash(exercise, rollingFinancePlan({ scenario: 'stress' }));
      const revision = details(p, 'Fallbeleg · Wirkung der Verbrauchsmaßnahme');
      revision.open = location.hash.endsWith('revision');
      appendCash(revision, rollingFinancePlan({ measure: 'energy' }));
    }
  }
  if (route === 'quality-funding') {
    const p = panel('Angebote und Finanzierung prüfen');
    if (!q.accepted && !base.committed) {
      const [f, go] = form(p, 'Plan neu berechnen', () => act('quote', { machine: machine.value,
        scenario: scenario.value, contractVariant: contractVariant.value, delayedReceipts: delay.checked, extraCosts: costs.checked }));
      const machine = select(f, 'Maschine', { compact: 'Kompaktmaschine', cnc: 'CNC-Zelle', automation: 'Automatisierte Fertigungszelle' }, q.quote.machine);
      const scenario = select(f, 'Szenario', scenarioNames, q.quote.scenario);
      const contractVariant = select(f, 'Darlehensvertrag', { standard: 'Standarddarlehen', flex: 'Flexdarlehen' }, q.quote.contractVariant);
      const addCheck = (label, checked) => {
        const container = el('label', label);
        const field = Object.assign(el('input'), { type: 'checkbox', checked });
        container.append(field);
        f.append(container);
        return field;
      };
      const delay = addCheck('Zahlung zusätzlich verzögern', q.quote.delayedReceipts);
      const costs = addCheck('Mehrkosten einplanen', q.quote.extraCosts);
      f.append(go);
      if (q.plan.eligible) p.append(button('Geprüften Kauf beauftragen', () => act('accept')));
      else if (q.choices.at(-1) !== 'Kein Kauf · Finanzierungsbedarf ungedeckt') {
        p.append(button('Kauf wegen Unterdeckung ablehnen', () => act('decline')));
      }
    }
    p.append(el('p', q.plan.reason));
    if (base.committed) p.append(el('p', 'Ein Kauf ist bereits beauftragt. Starte für einen neuen Vertrag einen neuen Fall.'));
    for (const choice of q.choices) p.append(el('p', choice));
    renderFundingQuality(p, q.funding, ui);
  }
  if (route === 'quality-books') {
    const p = panel('Monatlich buchen und abstimmen');
    if (!q.accepted) { p.append(el('p', 'Beauftrage zuerst einen tragfähigen Kauf unter Kreditentscheidung.')); return; }
    if (q.elapsed < 12) p.append(button('Monat ' + (q.elapsed + 1) + ' buchen', () => act('close', { month: q.elapsed + 1 })));
    if (q.elapsed >= 1 && q.elapsed < 12 && !q.corrections.length) p.append(button(
      'Verspätet erfassten Werkstattbeleg aus Januar über 25 € buchen',
      () => act('correction', { serviceMonth: 1, month: q.elapsed + 1 })));
    if (q.elapsed === 11 && !q.securityRelease) p.append(button('Erteilte Bankfreigabe für den Verkauf erfassen', () => act('release')));
    if (q.elapsed === 11 && q.securityRelease && !q.disposeMonth) p.append(button('Maschinenabgang im Dezember beauftragen',
      () => act('dispose', { month: 12 })));
    if (q.disposeMonth && q.elapsed < 12) p.append(el('p', 'Abgang für Dezember beauftragt. Erlös laut Angebot 70 % des Restbuchwerts.'));
    table(p, ['Monat', 'Bank Plan', 'Bank Ist', 'Darlehen Ist', 'Anlage Ist', 'Ergebnis Plan', 'Ergebnis Ist'],
      q.books.months.map(m => [m.closeDate, euro(m.baseline.bankCents), euro(m.bankCents),
        euro(m.debtCents), euro(m.assetCents), euro(m.baseline.resultCents), euro(m.resultCents)]));
    for (const m of q.books.months) {
      const d = details(p, 'Belege · ' + m.closeDate);
      table(d, ['Beleg', 'Datum', 'Vorgang', 'Soll', 'Haben', 'Betrag'], m.ledger.map(e =>
        [e.id, e.date, e.label, e.debit, e.credit, euro(e.amount)]));
    }
  }
  if (route === 'quality-bab') {
    const p = panel('Flexible Plankosten und zweistufiger Deckungsbeitrag');
    renderBabQuality(p, q, base, ui);
  }
  if (route === 'quality-control') {
    const p = panel('Maßnahmen, Zielkonflikte und Frühwarnung');
    p.append(el('p', 'Verbrauch senken verbessert Stückkosten. Preisnachlass beschleunigt den Geldeingang und kostet Marge. Zusatzlose nutzen freie Kapazität und erhöhen die Vorfinanzierung.'));
    if (q.accepted && q.elapsed > 0 && q.elapsed < 12 && q.measure === 'none') {
      const [f, go] = form(p, 'Maßnahme ab Folgemonat einplanen',
        () => act('measure', { measure: measure.value, month: q.elapsed + 1 }));
      const measure = select(f, 'Maßnahme', measures, 'energy');
      f.append(go);
    }
    const compared = select(p, 'Zweites Szenario', scenarioNames, q.comparison);
    compared.addEventListener('change', () => act('compare', { scenario: compared.value }));
    for (const choice of q.choices) p.append(el('p', choice));
    const show = (parent, rows) => table(parent,
      ['Periode', 'Frühwarnung', 'Preis', 'Menge', 'Kosten', 'Ergebnisdelta', 'Bankdelta'],
      rows.map(row => [row.date, row.warning, euro(row.priceCents), euro(row.quantityCents),
        euro(row.costCents), euro(row.resultDeltaCents), euro(row.bankDeltaCents)]));
    show(p, q.control);
    const d = details(p, 'Vergleich mit ' + scenarioNames[q.comparison]);
    d.append(el('p', 'Liquiditätsreserve ' + euro(base.targets.bankCents) + ' · Auslastungsschwelle ' + base.targets.utilizationPct + ' %.'));
    const unadjusted = rollingFinancePlan({ ...q.alternative.options, measure: 'none' });
    show(d, compareControl({ plan: unadjusted, actual: q.alternative, targets: base.targets }));
    if (location.hash.includes(':beleg')) {
      const exercise = details(p, 'Fallbeleg · Preis, Menge und Verbrauch im Vergleich');
      exercise.open = true;
      const plan = rollingFinancePlan();
      for (const [measure, label] of Object.entries(measures)) {
        const part = details(exercise, label);
        part.open = location.hash.endsWith('bridge') || location.hash.endsWith('measures');
        show(part, compareControl({ plan, actual: rollingFinancePlan({ measure }), targets: base.targets }).slice(0, 3));
      }
    }
  }
}

function renderInvestmentQuality(p, report, { el, table, details, euro }) {
  p.append(el('p', report.assumptions));
  const duration = el('div');
  p.append(duration);
  table(duration, ['Alternative', 'Nutzungsdauer', 'Kapazität', 'Kapitalwert', 'Äquivalente Jahresannuität', 'Amortisation'],
    report.alternatives.map(row => [row.label, row.serviceYears + ' Jahre',
      row.comparable ? row.capacityUnits + ' Stk.' : row.capacityUnits + ' Stk. · Bedarf nicht gedeckt',
      euro(row.capitalValueCents), euro(row.annualEquivalentCents),
      row.amortizationYears === null ? 'Innerhalb der Laufzeit offen' : row.amortizationYears + ' Jahre']));
  const name = id => report.alternatives.find(row => row.id === id)?.label ?? '–';
  if (report.threshold) {
    const t = report.threshold;
    p.append(el('p', 'Rangwechsel bei gleicher Leistung: bis zum Vergleichspunkt ' + t.previousQuantity + ' Stück führt ' +
      name(t.previousId) + '. Bei ' + t.quantity + ' Stück liegt ' + name(t.nextId) + ' mit ' +
      euro(t.nextEquivalentCents) + ' vor ' + euro(t.displacedEquivalentCents) + '. Beide Werte sind Jahresannuitäten.'));
  }
  for (const test of report.sensitivity) {
    const d = details(p, test.label);
    d.open = location.hash.endsWith('sensitivity');
    table(d, ['Alternative', 'Jahresannuität', 'Bedarf gedeckt'], test.ranking.map(row =>
      [row.label, euro(row.annualEquivalentCents), row.comparable ? 'Ja' : 'Nein']));
  }
}
function renderFundingQuality(p, report, { el, table, details, euro }) {
  p.append(el('p', report.note));
  p.append(el('p', 'Im Flexdarlehen sind die Zinsanpassung und eine freiwillige gebührenfreie Sondertilgung vertraglich vereinbart. Die Vergleichsrechnung berechnet die Rate für die unveränderte Restlaufzeit neu.'));
  const comparison = el('div');
  p.append(comparison);
  table(comparison, ['Finanzierungsform', 'Auszahlungen', 'Barwert', 'Effektivzins', 'Tiefster Bankstand', 'Sicherheit', 'Entscheidungsgrund'],
    report.options.map(row => [row.label, euro(row.totalCents), euro(row.presentValueCents),
      row.effectiveAnnualRateBp === null ? '–' : (row.effectiveAnnualRateBp / 100).toFixed(2) + ' %',
      euro(row.lowestBankCents), row.security, row.reason]));
  table(p, ['Prüffall', 'Entscheidung', 'Kapitaldienst im Jahr', 'Finanzierungslücke', 'Sicherheit'], report.decisions.map(row =>
    [scenarioNames[row.scenario], row.allowed ? 'Zusage' : 'Absage', euro(row.capitalServiceCents),
      euro(row.financingGapCents), row.security]));
  const banks = details(p, 'Liquiditätsverlauf aller Finanzierungsformen über 24 Monate');
  table(banks, ['Monat', ...report.options.map(row => row.label)], Array.from({ length: 24 }, (_, i) =>
    [i + 1, ...report.options.map(row => euro(row.endBanksCents[i]))]));
  for (const mode of report.adjustments) {
    const d = details(p, mode.label);
    d.open = location.hash.endsWith('repayment');
    table(d, ['Datum', 'Rate', 'Restschuld', 'Δ Restschuld', 'Δ Bank kumuliert', 'Δ Ergebnis'],
      mode.schedule.map(row => [row.date, euro(row.paymentCents), euro(row.balanceCents), euro(row.balanceDeltaCents),
        euro(row.cumulativeCashDeltaCents), euro(row.resultDeltaCents)]));
  }
}
function renderBabQuality(p, q, base, { el, table, details, euro }) {
  const view = (parent, months) => {
    table(parent, ['Periode', 'Beschäftigung Ist / Normal', 'Sollkosten', 'Istkosten', 'Beschäftigungsabweichung',
      'Verbrauchsabweichung', 'DB I', 'DB II', 'Pool / zugeordnet'], months.map(month => {
      const b = month.flexibleBab;
      return [month.closeDate, b ? b.actualVolume + ' / ' + b.normalVolume + ' · ' + b.employment : '–',
        euro(b?.flexibleBudgetCents), euro(b?.actualCents), euro(b?.employmentVarianceCents), euro(b?.spendingVarianceCents),
        euro(b?.contributionI), euro(b?.contributionII),
        euro(month.bab.poolTotalCents) + ' / ' + euro(month.bab.allocatedCents)];
    }));
    for (const month of months) {
      const d = details(parent, 'Kostenträger · ' + month.closeDate);
      table(d, ['Auftrag', 'Menge', 'DB I', 'Produktfixkosten', 'DB II'], (month.flexibleBab?.jobs ?? []).map(row =>
        [row.id, row.units, euro(row.contributionI), euro(row.productFixedCents), euro(row.contributionII)]));
    }
  };
  const comparison = details(p, 'Verteilungsschlüssel am selben Monatsbeleg prüfen');
  comparison.append(el('p', 'Vergleich desselben Januar-Belegs. Flächenanteile bleiben gleich. Die alternative Verteilung setzt 80 % Maschinenzeit für Winkel und 20 % für Grundplatten an.'));
  const ledger = q.plan;
  const current = projectAccountingQuality({ plan: ledger, elapsed: 1, drivers: base.drivers }).months[0];
  const alternate = projectAccountingQuality({ plan: ledger, elapsed: 1,
    drivers: { ...base.drivers, machine: [80, 20] } }).months[0];
  table(comparison, ['Kostenobjekt', 'Gemeinkosten bestätigt', 'Gemeinkosten 80/20', 'DB II bestätigt', 'DB II 80/20'],
    current.bab.jobs.map((job, i) => [job.article, euro(job.overheadCents), euro(alternate.bab.jobs[i].overheadCents),
      euro(current.flexibleBab?.jobs[i].contributionII), euro(alternate.flexibleBab?.jobs[i].contributionII)]));
  for (const [label, month] of [['Bestätigt', current], ['80/20', alternate]]) {
    comparison.append(el('p', label + ' · Pool ' + euro(month.bab.poolTotalCents) + ' · Zuordnung ' +
      euro(month.bab.allocatedCents) + ' · unverteilt ' + euro(month.bab.unallocatedCents)));
  }
  if (q.books?.months.length) view(p, q.books.months);
  else p.append(el('p', 'Istwerte erscheinen nach dem Monatsabschluss.'));
  if (!q.books?.months.length || location.hash.includes(':beleg')) {
    const ordinary = rollingFinancePlan();
    const d = details(p, 'Fallbeleg · Unter-, Normal- und Überauslastung');
    d.open = location.hash.includes(':beleg');
    const inputs = [
      ['Unterauslastung', rollingFinancePlan({ quantity: 96, extraCosts: true })],
      ['Normalauslastung', ordinary],
      ['Überauslastung', rollingFinancePlan({ scenario: 'chance' })],
    ];
    for (const [label, plan] of inputs) {
      const section = details(d, label);
      section.open = location.hash.includes(':beleg');
      view(section, projectAccountingQuality({ plan, baselinePlan: ordinary, elapsed: 6, drivers: base.drivers }).months);
    }
  }
}

export function renderLearningEvidence(route, marker, { panel, el, table, euro }) {
  const title = {
    duration: 'Nutzungsdauern vier und sechs Jahre', sensitivity: 'Rangwechsel bei gleicher Ausbringung',
    stress: 'Vom März in den April verschobener Kundeneingang', revision: 'Finanzierungsbedarf und Terminverschiebung',
    comparison: 'Innenfinanzierung und Kapitaldienst', repayment: 'Bankwirkung einer Sondertilgung',
    flexible: 'Flexible Sollkosten für 80 Maschinenstunden', contribution: 'Produktaufgabe und Deckungsbeitrag II',
    bridge: 'Überleitung der Umsatzabweichung', measures: 'Lieferfähigkeit, Istminuten und Deckungsbeitrag',
  }[marker];
  if (!title) return;
  const p = panel('Fallbeleg · ' + title);
  p.id = markerId(route, marker);
  switch (marker) {
    case 'duration': {
      const sample = compareInvestmentQuality({ years: 4, quantity: 120, discountBp: 800 });
      const rows = sample.alternatives.filter(row => ['compact', 'automation'].includes(row.id));
      table(p, ['Maschine', 'Dauer', 'Kapitalwert', 'Jahresannuität'], rows.map(row =>
        [row.label, row.serviceYears, euro(row.capitalValueCents), euro(row.annualEquivalentCents)]));
      break;
    }
    case 'sensitivity': {
      const sample = compareInvestmentQuality();
      const rank = sample.threshold;
      p.append(el('p', 'Bei ' + rank.previousQuantity + ' Stück führt die Werkbank. Bei ' + rank.quantity +
        ' Stück liegen ' + euro(rank.nextEquivalentCents) + ' Jahresannuität der Kompaktmaschine vor ' +
        euro(rank.displacedEquivalentCents) + ' der Werkbank. Beide können diese Menge fertigen.'));
      break;
    }
    case 'stress':
      table(p, ['Planbeleg', 'März', 'April'], [
        ['Kundenzahlung ursprünglich', '1.000,00 €', '0,00 €'],
        ['Kundenzahlung revidiert', '0,00 €', '1.000,00 €'],
        ['Fälliger Lieferantenbetrag', '600,00 €', '0,00 €'],
        ['Änderung Monatszufluss', '−1.000,00 €', '+1.000,00 €'],
      ]);
      break;
    case 'revision':
      table(p, ['Planbeleg', 'April', 'Mai'], [
        ['Bank vor Änderung', '2.800,00 €', '5.800,00 €'],
        ['Mindestreserve', '4.000,00 €', '4.000,00 €'],
        ['Vereinbarte Verschiebung von 1.200 € Auszahlung', '+1.200,00 €', '−1.200,00 €'],
        ['Bank nach Änderung', '4.000,00 €', '4.600,00 €'],
      ]);
      p.append(el('p', 'Weitere tagesgenaue Fälligkeiten und mögliche Lieferverzögerungen separat prüfen.'));
      break;
    case 'comparison':
      table(p, ['Vorgang', 'Liquiditätswirkung', 'Betriebswirkung'], [
        ['Vorgesehene Lageraufstockung kürzen', '+1.200 € am ursprünglich vorgesehenen Zahlungstag', 'Reserve steigt. Fehlbestandsrisiko prüfen.'],
        ['Überbrückungskredit', '+1.200 € am Auszahlungstag', 'Zinsen belasten Ergebnis, Tilgung spätere Bank.'],
      ]);
      break;
    case 'repayment':
      p.append(el('p', 'Eine Sondertilgung von 1.000 € senkt zum Ausführungstag Bank und Darlehensrest jeweils um 1.000 €. Erst der geringere Zins in den Folgeperioden verbessert das Ergebnis. Der Ratenvergleich darunter zeigt die periodischen Auswirkungen.'));
      break;
    case 'flexible':
      table(p, ['Größe', 'Berechnung', 'Betrag'], [
        ['Starres Soll', '100 Stunden × 12 €', '1.200 €'],
        ['Flexibles Soll', '80 Stunden × 12 €', '960 €'],
        ['Ist', 'Beleg', '1.040 €'],
        ['Verbrauchsabweichung', '1.040 € − 960 €', '80 € ungünstig'],
      ]);
      break;
    case 'contribution':
      table(p, ['Änderung bei Aufgabe', 'Ergebniswirkung'], [
        ['DB I entfällt', '−4.000 €'], ['Produktfixkosten entfallen', '+1.500 €'],
        ['Allgemeine Betriebskosten bleiben', '0 €'], ['Ergebniswirkung', '−2.500 €'],
      ]);
      break;
    case 'bridge':
      table(p, ['Schritt', 'Rechnung', 'Wirkung'], [
        ['Planumsatz', '100 × 20 €', '2.000 €'], ['Mengeneffekt', '(90 − 100) × 20 €', '−200 €'],
        ['Preiseffekt', '90 × (22 € − 20 €)', '+180 €'], ['Istumsatz', '90 × 22 €', '1.980 €'],
      ]);
      break;
    case 'measures': {
      const m = rollingFinancePlan().periods[0];
      table(p, ['Liefermenge / Kapazität', 'Belegte Maschinenminuten', 'Deckungsbeitrag'],
        [[m.quantity + ' / ' + m.capacityUnits, m.orders.reduce((sum, order) => sum + order.machineMinutes, 0),
          euro(m.revenueCents - m.variableCostCents)]]);
      p.append(el('p', 'Preiserhöhung und Materialbeschaffung anhand der Nachfragewirkung, Zahlungstermine und Bankreserve vergleichen.'));
      break;
    }
  }
}
