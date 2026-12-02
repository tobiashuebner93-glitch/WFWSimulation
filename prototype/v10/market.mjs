const roles = {
  fachwirt: { name: 'Geselle mit Wirtschaftsfachwirt', response: 8, service: 0 },
  meister: { name: 'Meister', response: 0, service: 5 },
};
const segments = {
  industry: { name: 'Industrie', need: 'Planbare Belieferung und dokumentierte Qualität', position: 'reliability', units: 12, band: '95–120 €', limit: 10800, lead: 2 },
  crafts: { name: 'Handwerksbetriebe', need: 'Preis und kleine Lose', position: 'economy', units: 8, band: '90–105 €', limit: 9800, lead: 1 },
  specialty: { name: 'Sondermaschinenbau', need: 'Präzision und Produktpassung', position: 'precision', units: 10, band: '110–135 €', limit: 12600, lead: 3 },
};
const positions = { reliability: 'Liefertreue', economy: 'Preisbewusstsein', precision: 'Präzision' };
const products = {
  standard: { name: 'Montagewinkel', cost: 6500, minutes: 25, fit: 'industry' },
  premium: { name: 'Präzisionsplatte', cost: 8600, minutes: 33, fit: 'specialty' },
};
const prices = {
  regular: { name: '100 € je Stück', cents: 10000 },
  premium: { name: '125 € je Stück', cents: 12500 },
  low: { name: '58 € je Stück', cents: 5800 },
};
const channels = {
  direct: { name: 'Direktlieferung', unitCost: 200, transit: 2, reach: 1 },
  partner: { name: 'Fachhändler', unitCost: 900, transit: 1, reach: 3 },
};
const promotions = {
  fair: { name: 'Fachmesse', cost: 18000, reach: 4 },
  catalog: { name: 'Branchenkatalog', cost: 9000, reach: 2 },
};
const budgets = { small: { name: '120 € Budget', cents: 12000 }, standard: { name: '300 € Budget', cents: 30000 } };
const groups = { profile: roles, segment: segments, position: positions, product: products, price: prices,
  channel: channels, promotion: promotions, budget: budgets };
const openingBank = 1000000;
const availableMinutes = 430;
const euro = cents => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const date = day => new Date(Date.UTC(2027, 0, 3 + day)).toISOString().slice(0, 10);

function estimate(config, relation = 0, priceOverride) {
  const role = roles[config.profile];
  const segment = segments[config.segment];
  const product = products[config.product];
  const distribution = channels[config.channel];
  const promotion = promotions[config.promotion];
  const price = priceOverride ?? prices[config.price].cents;
  const quantity = segment.units + distribution.reach;
  const manufacturingCost = quantity * product.cost;
  const distributionCost = quantity * distribution.unitCost;
  const offerCost = manufacturingCost + distributionCost;
  const productionMinutes = quantity * product.minutes;
  const score = 30 + role.response + (role.service && product.fit === config.segment ? role.service : 0) +
    (config.position === segment.position ? 10 : 0) + (product.fit === config.segment ? 7 : 0) +
    promotion.reach + distribution.reach + relation;
  return { price, quantity, manufacturingCost, distributionCost, offerCost, productionMinutes, score, revenue: quantity * price,
    priceLimit: segment.limit + (score - 50) * 90, marketingCost: promotion.cost,
    responseDays: segment.lead, transit: distribution.transit,
    fitsCapacity: productionMinutes <= availableMinutes };
}
function signedMargin(model) {
  return model.revenue - model.offerCost - model.marketingCost;
}
function compareCampaigns(config) {
  return Object.keys(promotions).map(promotion => {
    const plan = estimate({ ...config, promotion });
    const successful = plan.fitsCapacity && plan.score >= 40 && plan.price <= plan.priceLimit;
    return { promotion, score: plan.score, costCents: plan.marketingCost, priceLimitCents: plan.priceLimit, successful,
      revenueCents: successful ? plan.revenue : 0, marginCents: successful ? signedMargin(plan) : -plan.marketingCost };
  });
}
function initial() {
  return { day: 1, config: { budget: 'standard' }, records: [], campaign: null, archived: [], repeatUsed: false,
    bank: openingBank, relationship: 0, postings: [] };
}
function register(state, area, id, title, detail) {
  state.records.push({ area, id, title, detail: date(state.day) + ' · ' + detail });
}
function post(state, id, amount) {
  if (state.postings.some(row => row.id === id)) throw new Error('Doppelter Zahlungsbeleg.');
  state.postings.push({ id, cents: amount, date: date(state.day) });
  state.bank += amount;
}
function turn(state) {
  state.day++;
  const active = state.campaign;
  if (!active) return;
  if (active.stage === 'request' && state.day > active.validThrough) {
    active.stage = 'expired';
    register(state, 'sales', active.id + '-FRIST', 'Anfragefrist abgelaufen', 'Kein Vertrag und keine Forderung entstanden.');
  }
  if (active.stage === 'customer-counter' && state.day > active.counterValidThrough) {
    active.stage = 'expired';
    register(state, 'sales', active.id + '-GEGEN-FRIST', 'Kundengegenangebot abgelaufen', 'Kein Vertrag entstanden.');
  }
  if (active.stage !== 'offered' || state.day < active.replyDay) return;
  const { model } = active;
  if (active.negotiable && model.fitsCapacity && model.score >= 40 &&
      Math.round(model.price * .93) <= model.priceLimit) {
    active.stage = 'customer-counter';
    active.counterPrice = Math.round(model.price * .93);
    active.counterValidThrough = state.day + 2;
    register(state, 'sales', active.id + '-GEGEN', 'Kunde unterbreitet ein Gegenangebot',
      'Die ursprüngliche Fassung ist abgelehnt. Neues Angebot: ' + model.quantity + ' Stück zu ' + euro(active.counterPrice) + ' · Annahmefrist ' + date(active.counterValidThrough) + '.');
    return;
  }
  if (model.score < 40 || model.price > model.priceLimit || !model.fitsCapacity) {
    active.stage = 'rejected';
    register(state, 'sales', active.id + '-ABS', 'Kunde lehnt das Angebot ab',
      !model.fitsCapacity ? 'Die gemeinsame Fertigung kann den angebotenen Umfang im Lieferfenster nicht leisten.' :
        model.price > model.priceLimit ? 'Preis über der Zahlungsbereitschaft des Kunden.' : 'Angebot passt nicht zur Anfrage.');
    return;
  }
  accept(state, 'Kunde nimmt das Angebot an');
}
function accept(state, title) {
  const active = state.campaign;
  const { model } = active;
  active.stage = 'accepted';
  active.contract = { priceCents: model.price, quantity: model.quantity, revenueCents: model.revenue,
    accepted: date(state.day), fulfillmentDue: state.day + model.transit + 1 };
  register(state, 'sales', active.id + '-VERTRAG', title,
    model.quantity + ' Stück zu ' + euro(model.price) + ' · Vertragsfassung ' + active.revision + ' ist fest.');
}
function available(state) {
  const nodes = { planning: [], mix: [], sales: [], results: [] };
  const handlers = new Map();
  const add = (area, id, label, apply) => {
    nodes[area].push({ id, label });
    handlers.set(id, apply);
  };
  const { config, campaign } = state;
  add('sales', 'advance', 'Nächster Kalendertag', () => turn(state));
  if (!campaign) {
    for (const [field, values] of Object.entries(groups)) {
      const area = ['profile', 'segment', 'position', 'budget'].includes(field) ? 'planning' : 'mix';
      for (const [id, value] of Object.entries(values)) if (config[field] !== id) {
        const label = typeof value === 'string' ? value : value.name;
        add(area, field + '-' + id, label, () => { config[field] = id; });
      }
    }
    const ready = Object.keys(groups).every(field => Object.hasOwn(config, field));
    if (ready && promotions[config.promotion].cost <= budgets[config.budget].cents && promotions[config.promotion].cost <= state.bank) {
      add('mix', 'launch', 'Kampagne starten', () => launch(state, false));
    }
  }
  if (campaign?.stage === 'request') {
    add('sales', 'offer', 'Angebot senden', () => send(state, false));
    add('sales', 'offer-negotiable', 'Angebot mit Einladung zur Preisverhandlung senden', () => send(state, true));
  }
  if (campaign?.stage === 'customer-counter') {
    add('sales', 'accept-counter', 'Kundengegenangebot annehmen', () => {
      const updated = estimate(config, state.relationship, campaign.counterPrice);
      campaign.model = { ...updated, marketingCost: campaign.model.marketingCost };
      campaign.revision++;
      accept(state, 'Werkstatt nimmt das Kundengegenangebot an');
    });
    add('sales', 'reject-counter', 'Kundengegenangebot ablehnen', () => {
      campaign.stage = 'rejected';
      register(state, 'sales', campaign.id + '-GEGEN-ABS', 'Werkstatt lehnt das Kundengegenangebot ab', 'Kein Vertrag und keine Forderung entstanden.');
    });
  }
  if (campaign?.stage === 'accepted' && state.bank >= campaign.model.offerCost) {
    add('sales', 'fulfill', 'Auftrag fertigen und absenden', () => {
      campaign.stage = 'transit';
      campaign.arrivalDay = state.day + campaign.model.transit;
      post(state, campaign.id + '-FERT', -campaign.model.manufacturingCost);
      post(state, campaign.id + '-VERTRIEB', -campaign.model.distributionCost);
      register(state, 'results', campaign.id + '-FERT', 'Variable Fertigungskosten', euro(campaign.model.manufacturingCost));
      register(state, 'results', campaign.id + '-VERTRIEB', 'Vertriebskosten', euro(campaign.model.distributionCost));
      register(state, 'results', campaign.id + '-VERSAND', 'Auftrags- und Vertriebskosten', euro(campaign.model.offerCost) +
        ' · zugesagt bis ' + date(campaign.contract.fulfillmentDue) + ' · Empfang frühestens ' + date(campaign.arrivalDay) + '.');
    });
  }
  if (campaign?.stage === 'transit' && state.day >= campaign.arrivalDay) {
    add('sales', 'deliver', 'Empfang bestätigen und Rechnung stellen', () => {
      campaign.stage = 'invoiced';
      campaign.onTime = state.day <= campaign.contract.fulfillmentDue;
      campaign.paymentDue = state.day + 14;
      register(state, 'results', campaign.id + '-RECH', 'Kunde hat empfangen',
        euro(campaign.contract.revenueCents) + ' Nettoforderung · Zahlungsziel ' + date(campaign.paymentDue) +
        (campaign.onTime ? ' · termingerecht' : ' · verspätet') + '.');
    });
  }
  if (campaign?.stage === 'invoiced' && state.day >= campaign.paymentDue) {
    add('results', 'pay', 'Kundenzahlung erfassen', () => {
      campaign.stage = 'paid';
      post(state, campaign.id + '-BANK', campaign.contract.revenueCents);
      register(state, 'results', campaign.id + '-BANK', 'Kundeneingang', euro(campaign.contract.revenueCents) + ' · zur Rechnung.');
    });
  }
  if (campaign?.stage === 'paid' && campaign.onTime && !campaign.followedUp && !state.repeatUsed) {
    add('results', 'follow-up', 'Kunden nach pünktlicher Lieferung betreuen', () => {
      campaign.followedUp = true;
      state.relationship = 8;
      register(state, 'results', campaign.id + '-BIND', 'Kundenbindung',
        'Der Kunde nimmt eine neue Anfrage in Aussicht. Die Beratungswirkung verbessert die Kundenreaktion im Folgeangebot.');
    });
  }
  if (campaign?.followedUp && !state.repeatUsed) {
    add('results', 'repeat', 'Wiederholungsanfrage aufnehmen', () => launch(state, true));
  }
  return { nodes, handlers };
}
function launch(state, repeat) {
  const model = estimate(state.config, state.relationship);
  if (repeat) {
    state.archived.push(state.campaign);
    state.repeatUsed = true;
    model.marketingCost = 0;
  }
  const id = 'MKT-AUF-' + (state.archived.length + 1);
  if (model.marketingCost) post(state, id + '-KAMP', -model.marketingCost);
  state.campaign = { id, stage: 'request', validThrough: state.day + 3, model, revision: 0 };
  register(state, 'mix', id + '-START', repeat ? 'Wiederholungsanfrage' : 'Kampagne freigegeben',
    'Einsatz ' + euro(model.marketingCost) + ' · Anfrage mit Frist ' + date(state.campaign.validThrough) + '.');
}
function send(state, negotiable) {
  const active = state.campaign;
  active.revision++;
  active.stage = 'offered';
  active.negotiable = negotiable;
  active.replyDay = state.day + active.model.responseDays;
  register(state, 'sales', active.id + '-ANG-' + active.revision,
    'Angebot gesendet',
    active.model.quantity + ' Stück zu ' + euro(active.model.price) + ' · Kunde entscheidet am ' + date(active.replyDay) + '.');
}
const stageLabels = { request: 'Anfrage offen', offered: 'Angebot beim Kunden', 'customer-counter': 'Kundengegenangebot wartet auf Annahme', rejected: 'Kunde hat abgelehnt',
  expired: 'Anfrage abgelaufen', accepted: 'Vertrag angenommen', transit: 'Ware unterwegs', invoiced: 'Rechnung gestellt', paid: 'Bezahlt' };

export function projectMarket(events) {
  if (!Array.isArray(events)) throw new TypeError('Marktvorgänge müssen als Liste vorliegen.');
  const state = initial();
  for (const id of events) {
    const action = available(state).handlers.get(id);
    if (!action) throw new RangeError('Diese Marktentscheidung ist im aktuellen Stand nicht verfügbar.');
    action();
  }
  const config = state.config;
  const ready = Object.keys(groups).every(field => Object.hasOwn(config, field));
  const plan = ready ? estimate(config) : null;
  const comparisons = ready ? compareCampaigns(config) : [];
  const c = state.campaign;
  const selection = Object.entries(config).map(([field, id]) => typeof groups[field][id] === 'string'
    ? groups[field][id] : groups[field][id].name);
  const accepted = c?.contract ?? null;
  const actual = [...state.archived, ...(c ? [c] : [])];
  const revenueCents = actual.filter(row => ['invoiced', 'paid'].includes(row.stage)).reduce((sum, row) => sum + row.contract.revenueCents, 0);
  const shipped = actual.filter(row => ['transit', 'invoiced', 'paid'].includes(row.stage));
  const manufacturingCostCents = shipped.reduce((sum, row) => sum + row.model.manufacturingCost, 0);
  const distributionCostCents = shipped.reduce((sum, row) => sum + row.model.distributionCost, 0);
  const variableCostCents = manufacturingCostCents + distributionCostCents;
  const spendCents = actual.reduce((sum, row) => sum + row.model.marketingCost, 0);
  if (state.bank !== openingBank + state.postings.reduce((sum, row) => sum + row.cents, 0)) throw new Error('Bankbelege stimmen nicht ab.');
  const { nodes } = available(state);
  const views = {
    planning: { title: 'Markt, Zielgruppe und Positionierung', summary: [
      ...Object.values(segments).map(row => row.name + ' · ' + row.need + ' · typischer Auftrag ' + row.units + ' Stück · Marktband ' + row.band + ' je Stück · Preisanker ' + euro(row.limit)),
      'Die Marktwerte sind aggregiert. Positionierung, Produktpassung, Profil und Reichweite verschieben im Fall den Preisanker.',
      selection.join(' · '),
    ], evidence: [{ id: 'MKT-SEGMENTS', title: 'Segment- und Wettbewerbsbeleg',
      detail: 'Positionierung und Kundenbedarf bestimmen die Passung. Die Vergleichsbänder zeigen aggregierte Übungswerte ohne einzelne Konkurrenzangebote.' }] },
    mix: { title: 'Produkt, Preis, Vertriebsweg und Kommunikation', summary: [
      selection.join(' · '),
      ...(plan ? [
        'Budget ' + euro(budgets[config.budget].cents) + ' · Kampagne ' + euro(plan.marketingCost) +
          (plan.marketingCost > budgets[config.budget].cents ? ' · Budget reicht nicht.' : '.'),
        'Anfrage ' + plan.quantity + ' Stück · Fertigung ' + plan.productionMinutes + ' / ' + availableMinutes + ' min · Transport ' + plan.transit + ' Tage.',
        'Voraussichtlicher Deckungsbeitrag nach Marketing bei Zuschlag ' + euro(signedMargin(plan)) + '.',
      ] : ['Wähle das Profil, das Segment, die Positionierung und je eine Option für die vier Instrumente.']),
    ], evidence: [{ id: 'MKT-MIX', title: 'Wirkung der vier Instrumente',
      detail: 'Produkt verändert Passung und variable Kosten. Preis verändert Erlös und Annahme. Der Vertriebsweg verändert Reichweite, Kosten und Transport. Die Aktion verändert Reichweite und Budgetverbrauch.' }] },
    sales: { title: 'Anfragen, Angebote und Auftragsverlauf', summary: [
      ...(c ? [c.id + ' · ' + stageLabels[c.stage],
        ...(c.stage === 'request' ? ['Anfrage offen bis ' + date(c.validThrough)] : []),
        ...(c.stage === 'offered' ? ['Preis ' + euro(c.model.price) + ' je Stück · Entscheidung ' + date(c.replyDay)] : []),
        ...(c.stage === 'customer-counter' ? ['Gegenangebot ' + euro(c.counterPrice) + ' je Stück · offen bis ' + date(c.counterValidThrough)] : []),
        ...(accepted ? ['Fest vereinbart ' + accepted.quantity + ' Stück zu ' + euro(accepted.priceCents) + ' je Stück.'] : []),
        ...(c.stage === 'transit' ? ['Empfang frühestens ' + date(c.arrivalDay)] : []),
        ...(c.stage === 'invoiced' ? ['Zahlungsziel ' + date(c.paymentDue)] : []),
      ] : ['Starte zuerst die Kampagne.']),
    ], evidence: [{ id: 'MKT-OFFER', title: 'Angebot und Annahme',
      detail: 'Ein geändertes Kundengegenangebot ersetzt als neue Offerte die abgelehnte alte Fassung. Bis zur Annahme der neuen Offerte besteht kein Vertrag. Nach Annahme bleibt der Preis dieses Vertrags fest.' }] },
    results: { title: 'Kampagnenvergleich und Kundenbindung', summary: [
      'Bank ' + euro(state.bank) + ' · Umsatz ' + euro(revenueCents) + ' · Fertigung ' + euro(manufacturingCostCents) + ' · Vertrieb ' + euro(distributionCostCents) +
        ' · Marketing ' + euro(spendCents) + ' · Deckungsbeitrag nach Marketing ' + euro(revenueCents - variableCostCents - spendCents),
      ...comparisons.map(row => promotions[row.promotion].name + ' · Prognose ' + (row.successful ? 'Zuschlag' : 'kein Zuschlag') +
        ' · Reaktionswert ' + row.score + ' · Kampagnenkosten ' + euro(row.costCents) + ' · Deckungsbeitrag ' + euro(row.marginCents)),
      'Werbevergleich mit gleichem Segment, Produkt, Preis, Vertriebsweg und Profil.',
    ], evidence: [{ id: 'MKT-RESULT', title: 'Umsatz, Deckungsbeitrag und Bank',
      detail: 'Ein Angebot erzeugt keinen Geldeingang. Bei Versand fallen Kosten an. Die Forderung folgt der vollständigen Lieferung, der Bankzugang folgt der Zahlung. Der Kampagnenvergleich ist eine Prognose im selben Fall.' }] },
  };
  for (const [area, view] of Object.entries(views)) {
    view.actions = nodes[area];
    view.evidence.push(...state.records.filter(row => row.area === area).map(({ id, title, detail }) => ({ id, title, detail })));
  }
  return { day: date(state.day), dayNumber: state.day, views, config, comparisons, plan, campaign: c, archived: state.archived,
    postings: state.postings, metrics: { bankCents: state.bank, revenueCents, variableCostCents, manufacturingCostCents, distributionCostCents, spendCents,
      marginCents: revenueCents - variableCostCents - spendCents, relationship: state.relationship } };
}
