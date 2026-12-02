const scenarios = {
  base: { label: 'Basis', demand: 100, pressure: 0 },
  growth: { label: 'Wachstum', demand: 125, pressure: -7 },
  pressure: { label: 'Preisdruck', demand: 82, pressure: 12 },
};
const markets = { de: 'Deutschland', nl: 'Niederlande' };
const positions = { value: 'Preisbewusst', reliability: 'Liefertreu', precision: 'Präzise' };
const segments = [
  { id: 'industry', label: 'Industrie', market: 'de', need: 'Planbare Belieferung', position: 'reliability', demand: 14, price: 11400, competition: 52 },
  { id: 'craft', label: 'Handwerk', market: 'de', need: 'Kleine Lose und Preis', position: 'value', demand: 9, price: 10600, competition: 67 },
  { id: 'special', label: 'Sondermaschinenbau', market: 'de', need: 'Präzision', position: 'precision', demand: 10, price: 14800, competition: 44 },
  { id: 'wholesale', label: 'Technischer Handel', market: 'nl', need: 'Terminsichere Serien', position: 'reliability', demand: 18, price: 10800, competition: 71 },
  { id: 'service', label: 'Instandhaltung', market: 'nl', need: 'Genau passende Ersatzteile', position: 'precision', demand: 6, price: 13500, competition: 46 },
];
const strategies = {
  direct: { label: 'Montagewinkel · 106 € · Direktvertrieb · Fachmesse', product: 'Winkel', unitCost: 6500, price: 10600,
    spend: 20000, minutes: 25, channel: i => i < 5 ? 'direct' : 'online' },
  partner: { label: 'Präzisionsplatte · 122 € · Händler und Onlinesichtbarkeit · Branchenkatalog', product: 'Präzisionsplatte', unitCost: 8200, price: 12200,
    spend: 16000, minutes: 32, channel: i => i < 4 ? 'partner' : 'online' },
  hybrid: { label: 'Montagewinkel · 102 € · Direkt, Händler und online · Branchenansprache', product: 'Winkel', unitCost: 6500, price: 10200,
    spend: 25000, minutes: 25, channel: i => ['direct', 'partner', 'online'][i % 3] },
};
const channels = {
  direct: { label: 'Direkt', cost: 200, transit: 2 },
  partner: { label: 'Fachhändler', cost: 900, transit: 1 },
  online: { label: 'Online', cost: 370, transit: 3 },
};
const budgets = {
  lean: { label: '180 € · Hälfte auf Direktansprache', limit: 18000, allocation: [50, 25, 25] },
  growth: { label: '300 € · mehr Reichweite über Partner', limit: 30000, allocation: [35, 40, 25] },
};
const retention = {
  service: { label: 'Lieferstatus und Service-Rückruf', cost: 1200, cutoff: 7 },
  loyalty: { label: 'Treuebonus beim nächsten Auftrag', cost: 0, cutoff: 8 },
};
const patterns = {
  discount: 'Rabatt: 8 % auf denselben Leistungsumfang',
  term: 'Termin: zwei Tage früher, Expressmehrkosten 28 €',
  quantity: 'Menge: +4 Stück zum gleichen Stückpreis',
};
const capacities = [1760, 1870, 1630, 1800, 1920, 1730];
const segmentSequence = [0, 1, 2, 3, 4, 0];
const counts = [0, 1, 2, 1, 0, 2];
const date = day => new Date(Date.UTC(2027, 0, 3 + day)).toISOString().slice(0, 10);
const euro = n => (n / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const channelIds = Object.keys(channels);
const evidence = (id, title, detail) => ({ id, title, detail });
const addDays = (period, offset) => (period - 1) * 28 + 1 + offset;
const initialConfig = { scenario: 'base', position: 'reliability', mix: 'hybrid', budget: 'growth', retain: 'service' };

function forecast(segment, config, period) {
  const market = scenarios[config.scenario];
  const demand = Math.max(1, Math.round(segment.demand * market.demand / 100) + counts[(period + segmentSequence.indexOf(segments.indexOf(segment))) % 6] - 1);
  const competitiveIntensity = Math.max(0, Math.min(100, segment.competition + market.pressure + (period % 3) * 2));
  const positionFit = segment.position === config.position ? 16 : 0;
  return { segment: segment.id, market: segment.market, demand, competitiveIntensity, positionFit,
    attractiveness: Math.max(0, Math.min(100, Math.round(30 + demand * 2 - competitiveIntensity / 3 + positionFit))) };
}

function spendFor(config) {
  const ceiling = budgets[config.budget];
  const effective = Math.min(ceiling.limit, strategies[config.mix].spend);
  const a = Math.round(effective * ceiling.allocation[0] / 100);
  const b = Math.round(effective * ceiling.allocation[1] / 100);
  return [a, b, effective - a - b];
}

function cohort(config, period, formerCustomers) {
  const spending = spendFor(config);
  const strategy = strategies[config.mix];
  return segmentSequence.map((index, i) => {
    const segment = segments[index];
    const channel = strategy.channel(i);
    const prediction = forecast(segment, config, period);
    const former = formerCustomers[i];
    const returning = Boolean(former && former.deliveredOnTime && (period + i * 3) % 10 < retention[config.retain].cutoff);
    const departing = Boolean(former && !returning);
    const price = strategy.price - (returning && config.retain === 'loyalty' ? 350 : 0);
    const marketSupport = 100 + 11 * prediction.positionFit - 10 * prediction.competitiveIntensity +
      Math.round(spending[channelIds.indexOf(channel)] / 40);
    return {
      id: 'Q' + (i + 1), period, customer: returning ? former.customer : 'K' + period + '-' + (i + 1),
      segment: segment.id, market: segment.market, channel, returning, departing,
      pattern: ['discount', 'term', 'quantity', 'regular', 'regular', 'regular'][i],
      status: 'request', opened: addDays(period, 0), expires: addDays(period, 5),
      model: { ...prediction, quantity: prediction.demand, price, priceLimit: segment.price + marketSupport + (returning ? 550 : 0),
        unitCost: strategy.unitCost, channelCost: channels[channel].cost + (segment.market === 'nl' ? 450 : 0),
        labourMinutes: strategy.minutes, dispatchDays: channels[channel].transit, promisedDays: 11,
        expressCents: 0 },
    };
  });
}
function revised(model, kind) {
  if (kind === 'discount') return { ...model, price: Math.round(model.price * .92) };
  if (kind === 'term') return { ...model, promisedDays: model.promisedDays - 2, dispatchDays: 1, expressCents: 2800 };
  if (kind === 'quantity') return { ...model, quantity: model.quantity + 4 };
  return model;
}
function terms(model) {
  const revenueCents = model.price * model.quantity;
  const goodsCents = model.unitCost * model.quantity;
  const distributionCents = model.channelCost * model.quantity + model.expressCents;
  return { revenueCents, goodsCents, distributionCents, contributionCents: revenueCents - goodsCents - distributionCents,
    minutes: model.labourMinutes * model.quantity };
}
function canSign(model, remainingMinutes) {
  return terms(model).minutes <= remainingMinutes && model.promisedDays >= model.dispatchDays + 2;
}
function decide(model, remainingMinutes) {
  return model.price <= model.priceLimit && canSign(model, remainingMinutes);
}
function sign(inquiry, model, day) {
  inquiry.status = 'bound';
  inquiry.contract = { ...terms(model), price: model.price, quantity: model.quantity, latestDelivery: date(day + model.promisedDays),
    delivery: date(day + model.dispatchDays + 2), accepted: date(day), version: inquiry.statusVersion ?? 1 };
}
function reportPeriod(config, period, inquiries) {
  const spend = spendFor(config);
  const reports = channelIds.map((id, i) => {
    const specific = inquiries.filter(row => row.channel === id);
    const fulfilled = specific.filter(row => row.status === 'bound');
    const newcomers = fulfilled.filter(row => !row.returning).length;
    const repeat = fulfilled.filter(row => row.returning).length;
    const sales = sum(fulfilled.map(row => row.contract.revenueCents));
    const goods = sum(fulfilled.map(row => row.contract.goodsCents));
    const channelCosts = sum(fulfilled.map(row => row.contract.distributionCents));
    const service = config.retain === 'service' ? retention.service.cost * fulfilled.length : 0;
    return { id, inquiries: specific.length, newcomers, repeat, lost: specific.filter(row => row.departing || row.returning && row.status !== 'bound').length,
      revenueCents: sales, goodsCents: goods, channelCostCents: channelCosts, spendCents: spend[i], serviceCents: service,
      acquisitionCents: newcomers ? Math.round(spend[i] / newcomers) : null,
      contributionCents: sales - goods - channelCosts - spend[i] - service };
  });
  const result = {};
  for (const field of ['newcomers', 'repeat', 'lost', 'revenueCents', 'goodsCents', 'channelCostCents', 'spendCents', 'serviceCents', 'contributionCents']) {
    result[field] = sum(reports.map(row => row[field]));
  }
  if (result.revenueCents - result.goodsCents - result.channelCostCents - result.spendCents - result.serviceCents !== result.contributionCents ||
      result.spendCents > budgets[config.budget].limit) throw new Error('Vertriebskennzahlen stimmen nicht ab.');
  const availableMinutes = capacities[period - 1];
  const usedMinutes = sum(inquiries.filter(row => row.contract).map(row => row.contract.minutes));
  if (usedMinutes > availableMinutes) throw new Error('Gebundene Aufträge überschreiten die Kapazität.');
  const closed = date(addDays(period, 27));
  if (inquiries.some(row => row.contract?.delivery > closed)) throw new Error('Zustellung liegt nach dem Periodenende.');
  return { period, closed, config: { ...config }, inquiries, channels: reports, result, availableMinutes, usedMinutes };
}
function portfolio(report) {
  return report.inquiries.map(row => row.contract ? {
    customer: row.customer, deliveredOnTime: row.contract.delivery <= row.contract.latestDelivery,
  } : null);
}
function projections(config) {
  let prior = [];
  return capacities.map((capacity, i) => {
    let remaining = capacity;
    const inquiries = cohort(config, i + 1, prior);
    for (const [j, inquiry] of inquiries.entries()) {
      const proposed = revised(inquiry.model, inquiry.pattern);
      if (decide(proposed, remaining)) {
        sign(inquiry, proposed, addDays(i + 1, 3 + j % 3));
        remaining -= inquiry.contract.minutes;
      } else inquiry.status = 'rejected';
    }
    const report = reportPeriod(config, i + 1, inquiries);
    prior = portfolio(report);
    return report;
  });
}
function comparison(config) {
  const mixes = Object.keys(scenarios).flatMap(scenario => Object.keys(strategies).map(mix => {
    const periods = projections({ ...config, scenario, mix });
    return { scenario, mix, contributionCents: sum(periods.map(p => p.result.contributionCents)),
      spendCents: sum(periods.map(p => p.result.spendCents)), customers: sum(periods.map(p => p.result.newcomers)),
      byChannel: channelIds.map(id => {
        const rows = periods.map(p => p.channels.find(channel => channel.id === id));
        const n = sum(rows.map(row => row.newcomers));
        const cost = sum(rows.map(row => row.spendCents));
        return { id, acquired: n, spendCents: cost, acquisitionCents: n ? Math.round(cost / n) : null,
          contributionCents: sum(rows.map(row => row.contributionCents)) };
      }) };
  }));
  const retentionVariants = Object.keys(retention).map(retain => {
    const periods = projections({ ...config, retain });
    return { retain, repeat: sum(periods.map(row => row.result.repeat)), lost: sum(periods.map(row => row.result.lost)),
      contributionCents: sum(periods.map(row => row.result.contributionCents)) };
  });
  return { mixes, retentionVariants };
}

const dimensions = { scenario: scenarios, position: positions, mix: strategies, budget: budgets, retain: retention };
const sizes = [
  { label: 'Kleinlos 1–9 Stück', low: 9000, high: 11200 },
  { label: 'Mittlere Lose 10–15 Stück', low: 10000, high: 13200 },
  { label: 'Serie ab 16 Stück', low: 8500, high: 11900 },
];
const statuses = {
  request: 'Anfrage offen', quoted: 'Angebot unterwegs', 'counter-ready': 'Änderungswunsch eingetroffen',
  counter: 'Gegenangebot offen', bound: 'Vertrag gebunden', rejected: 'Abgelehnt', expired: 'Abgelaufen',
};

function freeMinutes(state) {
  return capacities[state.period - 1] - sum(state.inquiries.filter(row => row.contract).map(row => row.contract.minutes));
}
function note(state, inquiry, suffix, title, detail) {
  state.evidence.push(evidence('V10Q-P' + state.period + '-' + inquiry.id + '-' + suffix, title, date(state.day) + ' · ' + detail));
}
function advance(state) {
  state.day++;
  for (const inquiry of state.inquiries) {
    if (inquiry.status === 'request' && state.day > inquiry.expires ||
        ['counter-ready', 'counter'].includes(inquiry.status) && state.day > inquiry.counterExpires) {
      inquiry.status = 'expired';
      note(state, inquiry, 'FRIST', 'Annahmefrist abgelaufen', 'Kein Vertrag und keine Forderung.');
      continue;
    }
    if (inquiry.status !== 'quoted' || state.day < inquiry.reply) continue;
    if (inquiry.pattern !== 'regular') {
      inquiry.status = 'counter-ready';
      inquiry.counterExpires = state.day + 3;
      note(state, inquiry, 'ÄND', 'Kunde lehnt alte Fassung ab und verlangt Änderung',
        patterns[inquiry.pattern] + ' · gültig bis ' + date(inquiry.counterExpires) + '.');
    } else if (decide(inquiry.model, freeMinutes(state))) {
      sign(inquiry, inquiry.model, state.day);
      note(state, inquiry, 'VERTRAG', 'Kunde nimmt Angebot an', euro(inquiry.contract.price) + ' pro Stück · ' +
        inquiry.contract.quantity + ' Stück · Liefertermin ' + inquiry.contract.latestDelivery + '.');
    } else {
      inquiry.status = 'rejected';
      note(state, inquiry, 'ABSAGE', 'Kein Vertrag', 'Preisbereitschaft oder verfügbare Produktionszeit reicht im Szenario nicht aus.');
    }
  }
}

function decisions(state) {
  const actions = { planning: [], mix: [], sales: [], results: [] };
  const handlers = new Map();
  function add(view, id, label, apply) {
    actions[view].push({ id, label });
    handlers.set(id, apply);
  }
  if (state.period > 6) return { actions, handlers };
  if (!state.active) {
    for (const [dimension, options] of Object.entries(dimensions)) {
      const area = ['scenario', 'position'].includes(dimension) ? 'planning' : 'mix';
      for (const [id, option] of Object.entries(options)) if (state.config[dimension] !== id) {
        add(area, dimension + '-' + id, typeof option === 'string' ? option : option.label, () => {
          state.config = { ...state.config, [dimension]: id };
        });
      }
    }
    add('sales', 'start-period', 'Periode ' + state.period + ' starten · sechs Anfragen öffnen', () => {
      state.active = true;
      state.inquiries = cohort(state.config, state.period, state.previous);
    });
  } else {
    if (state.day < addDays(state.period, 17)) add('sales', 'next-day', 'Nächster Vertriebskalendertag', () => advance(state));
    for (const inquiry of state.inquiries) {
      const prefix = inquiry.id + ' · ';
      if (inquiry.status === 'request') {
        add('sales', 'quote-' + inquiry.id, prefix + 'Angebot senden', () => {
          inquiry.status = 'quoted';
          inquiry.reply = state.day + 1 + (Number(inquiry.id.slice(1)) - 1) % 3;
          note(state, inquiry, 'ANGEBOT', 'Angebot 1 gesendet', euro(inquiry.model.price) + ' pro Stück · ' +
            inquiry.model.quantity + ' Stück · Kundenantwort ' + date(inquiry.reply) + '.');
        });
      }
      if (inquiry.status === 'counter-ready') {
        add('sales', 'counter-' + inquiry.id, prefix + 'Kundengegenangebot prüfen', () => {
          const model = revised(inquiry.model, inquiry.pattern);
          inquiry.counter = { price: model.price, quantity: model.quantity, promisedDays: model.promisedDays,
            expressCents: model.expressCents, deltaContributionCents: terms(model).contributionCents - terms(inquiry.model).contributionCents };
          inquiry.status = 'counter';
          note(state, inquiry, 'GEGEN', 'Gegenangebot ohne Bindung geprüft', patterns[inquiry.pattern] +
            ' · Ergebniseffekt ' + euro(inquiry.counter.deltaContributionCents) + '.');
        });
      }
      if (inquiry.status === 'counter') {
        const model = revised(inquiry.model, inquiry.pattern);
        if (decide(model, freeMinutes(state))) {
          add('sales', 'accept-' + inquiry.id, prefix + 'Gegenangebot annehmen', () => {
            inquiry.statusVersion = 2;
            sign(inquiry, model, state.day);
            note(state, inquiry, 'VERTRAG', 'Werkstatt nimmt Gegenangebot an', euro(inquiry.contract.price) + ' pro Stück · ' +
              inquiry.contract.quantity + ' Stück · Liefertermin ' + inquiry.contract.latestDelivery + '.');
          });
        }
        add('sales', 'reject-' + inquiry.id, prefix + 'Gegenangebot ablehnen', () => {
          inquiry.status = 'rejected';
          note(state, inquiry, 'ABSAGE', 'Gegenangebot abgelehnt', 'Übrige Verträge bleiben unverändert.');
        });
      }
    }
    if (state.inquiries.every(row => ['bound', 'rejected', 'expired'].includes(row.status))) {
      add('results', 'close-period', 'Periode ' + state.period + ' abschließen', () => {
        const report = reportPeriod(state.config, state.period, state.inquiries);
        state.periods.push(report);
        state.previous = portfolio(report);
        state.period++;
        state.day = addDays(state.period, 0);
        state.inquiries = [];
        state.active = false;
      });
    }
  }
  return { actions, handlers };
}

function summarize(state) {
  const variants = comparison(state.config);
  const assessment = projections(state.config);
  const orders = state.periods.flatMap(period => period.inquiries);
  const numberOfCustomers = sum(state.periods.map(p => p.result.newcomers + p.result.repeat));
  const earnedCents = sum(state.periods.map(p => p.result.contributionCents));
  const { actions } = decisions(state);
  const sizeBands = sizes.map(band => ({
    ...band, low: band.low + scenarios[state.config.scenario].pressure * 50,
    high: band.high + scenarios[state.config.scenario].pressure * 30,
  }));
  function view(title, summary, references, area) {
    return { title, summary, actions: actions[area], evidence: references };
  }
  const projectionText = assessment.map(({ period, inquiries }) => 'Periode ' + period + ' · ' +
    inquiries.slice(0, 5).map(i => {
      const segment = segments.find(row => row.id === i.segment);
      return segment.label + ' ' + i.model.demand + ' Stück, Wettbewerb ' + i.model.competitiveIntensity +
        '/100, Attraktivität ' + i.model.attractiveness + '/100';
    }).join(' | '));
  const mixSummary = variants.mixes.map(row => scenarios[row.scenario].label + ' / ' + row.mix +
    ' · Budgetverbrauch ' + euro(row.spendCents) + ' · Neukunden ' + row.customers + ' · Beitrag nach Marketing ' + euro(row.contributionCents) +
    ' · ' + row.byChannel.map(c => channels[c.id].label + ': ' + c.acquired + ' neu, ' + (c.acquisitionCents === null ? 'CAC offen' : 'CAC ' + euro(c.acquisitionCents)) + ', Beitrag ' + euro(c.contributionCents)).join(' | '));
  const inquirySummary = state.inquiries.map(row => row.id + ' · ' + segments.find(s => s.id === row.segment).label +
    ' · ' + markets[row.market] + ' · ' + channels[row.channel].label + ' · ' + statuses[row.status] +
    (row.contract ? ' · vereinbart ' + row.contract.quantity + ' × ' + euro(row.contract.price) + ' · Lieferung spätestens ' +
      row.contract.latestDelivery : row.counter ? ' · ' + patterns[row.pattern] + ' · Beitragseffekt ' + euro(row.counter.deltaContributionCents) :
      ' · ' + row.model.quantity + ' Stück · ' + euro(row.model.price) + ' je Stück') +
    (row.status === 'counter' && !decide(revised(row.model, row.pattern), freeMinutes(state)) ? ' · Preis-/Termingrenze oder Kapazität sperrt Annahme' : ''));
  const closeReferences = state.periods.flatMap(p => p.inquiries.filter(row => row.contract).map(row =>
    evidence('V10Q-P' + p.period + '-' + row.id + '-ERF',
      'Lieferbeleg ' + row.customer, row.contract.delivery + ' · ' + row.contract.quantity + ' Stück · Erlös ' +
      euro(row.contract.revenueCents) + ' · Ware ' + euro(row.contract.goodsCents) + ' · Vertrieb ' + euro(row.contract.distributionCents))));
  return {
    day: date(state.day), dayNumber: state.day, config: state.config, period: state.period, periods: state.periods,
    inquiries: state.inquiries, orders, forecasts: assessment.map(report => report.inquiries.map(row => ({
      period: report.period, segment: row.segment, market: row.market, demand: row.model.demand,
      competitiveIntensity: row.model.competitiveIntensity, attractiveness: row.model.attractiveness,
      positionFit: row.model.positionFit,
    }))), comparisons: variants, sizeBands, metrics: { customers: numberOfCustomers, contributionCents: earnedCents },
    views: {
      planning: view('Zwei Märkte und fünf Segmente planen',
        ['Position ' + positions[state.config.position] + ' · Lage ' + scenarios[state.config.scenario].label,
          ...segments.map(s => s.label + ' · ' + markets[s.market] + ' · Bedarf: ' + s.need), ...projectionText],
        [evidence('V10Q-PLANNING', 'Nachfrage, Wettbewerb und Positionierung', 'Sechs Planperioden mit gleichen Segmenten. Nachfrage in Stück, Wettbewerb und Attraktivität auf Skala 0–100. Ein Positions-Fit wirkt auf Attraktivität und Preisbereitschaft.')],
        'planning'),
      mix: view('Marketing-Mix und Budgetrevision',
        ['Gewählt: ' + strategies[state.config.mix].label, 'Budgetgrenze ' + euro(budgets[state.config.budget].limit) +
          ' · verteilt: ' + spendFor(state.config).map((v, i) => channels[channelIds[i]].label + ' ' + euro(v)).join(' · '),
        ...mixSummary],
        [evidence('V10Q-MIX', 'Drei Mixe in drei Lagen', 'Jeweils derselbe Sechs-Perioden-Bedarf, dieselbe Position, Budgetgrenze und Bindungsmaßnahme. CAC sind Marketingkosten geteilt durch Neukunden des Kanals. Leerer Nenner bleibt offen. Budget vor dem Start jeder Folgeperiode umschichtbar.')],
        'mix'),
      sales: view('Sechs parallele Anfragen und Verhandlung',
        ['Periode ' + Math.min(state.period, 6) + '/6 · ' + (state.active ? freeMinutes(state) + ' min noch frei' : 'nächster Periodenstart öffnet sechs Anfragen'),
          ...inquirySummary, ...sizeBands.map(row => row.label + ' · aggregiertes Marktband ' + euro(row.low) + ' – ' + euro(row.high))],
        [evidence('V10Q-SALES', 'Rabatt, Termin und Menge getrennt', 'Ein neuer Kundenwunsch lehnt die ursprüngliche Fassung ab. Rabatt ändert Stückpreis, Termin setzt Expresskosten und früheren Liefertermin, Menge beansprucht zusätzlich Kapazität. Erst wirksame Annahme bindet. Bericht aggregiert drei Größenklassen.'),
          ...state.evidence], 'sales'),
      results: view('Vertriebsergebnis und Kundenbindung',
        ['Abgeschlossen ' + state.periods.length + '/6 · Kundenabschlüsse ' + numberOfCustomers +
          ' · Beitrag nach Marketing ' + euro(earnedCents),
        ...state.periods.flatMap(p => p.channels.map(c => 'P' + p.period + ' · ' + p.closed + ' · ' + channels[c.id].label + ' · ' + c.newcomers +
          ' neu / ' + c.repeat + ' wieder / ' + c.lost + ' verloren · Aufwand ' + euro(c.spendCents) +
          ' · CAC ' + (c.acquisitionCents === null ? 'offen' : euro(c.acquisitionCents)) + ' · Beitrag ' + euro(c.contributionCents))),
        ...variants.retentionVariants.map(row => retention[row.retain].label + ' · Wiederkäufe ' + row.repeat +
          ' · verloren ' + row.lost + ' · Beitrag ' + euro(row.contributionCents))],
        [evidence('V10Q-RESULTS', 'Periodenabschluss: Erlös minus Kosten', 'Deckungsbeitrag nach Marketing = Erlöse minus variable Ware, Vertriebs- und Marketingkosten sowie Kosten der gewählten Betreuung. Treuerabatt wirkt bereits im Stückpreis. Gelieferte Verträge werden am Periodenende ausgewertet.'), ...closeReferences],
        'results'),
    },
  };
}

export function projectQualityMarket(events) {
  if (!Array.isArray(events)) throw new TypeError('Entscheidungen müssen als Liste vorliegen.');
  const state = { period: 1, day: 1, config: initialConfig, active: false, inquiries: [], periods: [], previous: [], evidence: [] };
  for (const id of events) {
    const apply = decisions(state).handlers.get(id);
    if (!apply) throw new RangeError('Diese Marktentscheidung ist im aktuellen Stand nicht verfügbar.');
    apply();
  }
  return summarize(state);
}
