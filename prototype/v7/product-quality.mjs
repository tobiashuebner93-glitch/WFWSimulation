import { licenseLegalSources } from './product.mjs';

const currency = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = cents => currency.format(cents / 100);
const choice = (id, label) => ({ id, label });
const proof = (id, title, detail) => ({ id, title, detail });

function play(events, state, actions, apply) {
  if (!Array.isArray(events)) throw new TypeError('V7-Vorgänge müssen als Ereignisliste vorliegen.');
  const used = new Set();
  for (const id of events) {
    if (typeof id !== 'string' || used.has(id) || !actions(state).some(row => row.id === id)) {
      throw new Error('Doppelte oder derzeit unzulässige V7-Qualitätsaktion.');
    }
    apply(state, id);
    used.add(id);
  }
  return state;
}

const capacity = 150;
const operationalOrders = [
  { id: 'Q-AU-01', title: 'Eilauftrag Montagewinkel', week: 1, minutes: 95 },
  { id: 'Q-AU-02', title: 'Kundenlos Grundplatten', week: 2, minutes: 85 },
  { id: 'Q-AU-03', title: 'Ersatzteilserie für Service', week: 3, minutes: 75 },
];
const improvementProjects = [
  { id: 'halterwinkel', title: 'Halterwinkel', old: 'REV-V7-HA-01', next: 'REV-V7-HA-02',
    maximumDefects: 5, maximumCostCents: 1500, control: { minutes: 35, defects: 4, costCents: 1600 },
    variants: [
      { id: 'lehre', title: 'Anschlaglehre', expectedDefects: 1, expectedCostCents: 1470, minutes: 40, defects: 1, costCents: 1490 },
      { id: 'takt', title: 'Schnellerer Takt', expectedDefects: 2, expectedCostCents: 1410, minutes: 35, defects: 3, costCents: 1450 },
    ] },
  { id: 'grundplatte', title: 'Grundplatte', old: 'REV-V7-GP-01', next: 'REV-V7-GP-02',
    maximumDefects: 10, maximumCostCents: 1800, control: { minutes: 35, defects: 3, costCents: 1990 },
    variants: [
      { id: 'lehre', title: 'Gemeinsame Nullpunktaufnahme', expectedDefects: 1, expectedCostCents: 1740, minutes: 40, defects: 2, costCents: 1780 },
      { id: 'takt', title: 'Kürzere Rüstfolge', expectedDefects: 2, expectedCostCents: 1780, minutes: 35, defects: 2, costCents: 1860 },
    ] },
];

function improvementJobs() {
  const trials = improvementProjects.flatMap(project => [
    { id: project.id + '-control', project: project.id, kind: 'control', minutes: project.control.minutes,
      title: project.title + ' · Kontrolllos ' + project.old, week: 1 },
    ...project.variants.map(variant => ({ id: project.id + '-' + variant.id, project: project.id, kind: 'pilot',
      minutes: variant.minutes, title: project.title + ' · Pilot ' + variant.title, week: 1 })),
  ]);
  return [...operationalOrders.map(row => ({ ...row, kind: 'order' })), ...trials];
}

function schedule(state, strategy) {
  const week = state.weeks.length + 1;
  let remaining = capacity;
  const waiting = state.jobs.filter(job => !state.completed.includes(job.id) && job.week <= week);
  const ordered = strategy === 'orders' ? waiting : [
    ...waiting.filter(job => job.kind !== 'order'), ...waiting.filter(job => job.kind === 'order'),
  ];
  const completed = [];
  for (const job of ordered) {
    if (job.minutes > remaining) continue;
    remaining -= job.minutes;
    completed.push(job);
    state.completed.push(job.id);
  }
  return { week, strategy, capacityMinutes: capacity, remainingMinutes: remaining, completed,
    deferred: waiting.filter(job => !state.completed.includes(job.id)) };
}

function productActions(state) {
  const week = state.weeks.length + 1;
  return [
    ...improvementProjects.filter(project =>
      !state.decisions.some(row => row.projectId === project.id) &&
      state.jobs.filter(job => job.project === project.id).every(job => state.completed.includes(job.id)))
      .map(project => choice('review-' + project.id, project.title + ' · Kontroll- und Pilotbefunde auswerten')),
    ...state.decisions.filter(result => !result.disposition).flatMap(result => [
      choice('release-' + result.projectId, result.title + ' · Bestandene Pilotvariante für Folgeaufträge freigeben'),
      choice('retain-' + result.projectId, result.title + ' · Bisherige Fassung weiter einsetzen'),
    ]),
    ...(state.completed.length < state.jobs.length ? [
      choice('orders-week-' + week, 'Woche ' + week + ' · Kundenaufträge zuerst einplanen'),
      choice('projects-week-' + week, 'Woche ' + week + ' · Verbesserungslose zuerst einplanen'),
    ] : []),
  ];
}

const metrics = (defects, costCents, minutes) =>
  `${defects}/20 Ausschuss (${defects * 5} %), ${euro(costCents)}/Stück, ${minutes} CNC-Minuten/Los`;

function applyProduct(state, id) {
  if (id.includes('-week-')) {
    const row = schedule(state, id.startsWith('orders-') ? 'orders' : 'projects');
    state.weeks.push(row);
    state.evidence.push(proof('V7-O6-KAP-' + row.week, 'Gemeinsame Kapazität · Woche ' + row.week,
      `${row.capacityMinutes - row.remainingMinutes}/${row.capacityMinutes} CNC-Minuten belegt. Ausgeführt: ${row.completed.map(job => job.title + ' (' + job.minutes + ' Min.)').join(', ') || 'keine'}. Verschoben: ${row.deferred.map(job => job.title).join(', ') || 'keine'}.`));
    return;
  }
  const [phase, projectId] = id.split('-');
  const project = improvementProjects.find(row => row.id === projectId);
  if (phase !== 'review') {
    const result = state.decisions.find(row => row.projectId === projectId);
    result.disposition = phase === 'release' ? 'Freigegeben' : 'Zurückgestellt';
    const variant = result.variants.find(row => row.passes);
    if (phase === 'release') variant.introductionWeek = state.weeks.length + 1;
    state.evidence.push(proof('V7-O6-' + projectId + '-ENTSCHEID', project.title + ' · ' + result.disposition,
      phase === 'release'
        ? project.next + ' gilt ab Woche ' + variant.introductionWeek + ' für neue Aufträge. ' + project.old + ' bleibt in bereits eingeplanten Aufträgen bestehen.'
        : project.old + ' bleibt für neue Aufträge wirksam. Die bestandene Pilotvariante erhält derzeit keinen Einführungszeitpunkt.'));
    return;
  }
  const finishedWeek = job => state.weeks.find(row => row.completed.some(item => item.id === job)).week;
  const control = { ...project.control, week: finishedWeek(project.id + '-control') };
  const reviewedWeek = state.weeks.length;
  const variants = project.variants.map(variant => {
    const passes = variant.defects * 5 <= project.maximumDefects && variant.costCents <= project.maximumCostCents;
    return { ...variant, passes, pilotWeek: finishedWeek(project.id + '-' + variant.id), introductionWeek: null };
  });
  const result = { projectId: project.id, title: project.title, oldRevision: project.old, newRevision: project.next, control, variants, reviewedWeek, disposition: null };
  state.decisions.push(result);
  state.evidence.push(proof('V7-O6-' + project.id + '-KONTROLLE', project.title + ' · Kontrolllos',
    `Woche ${control.week} · ${project.old} · ${metrics(control.defects, control.costCents, control.minutes)}.`));
  for (const variant of variants) {
    const planned = `${variant.expectedDefects * 5} % Ausschuss, ${euro(variant.expectedCostCents)}/Stück`;
    state.evidence.push(proof('V7-O6-' + project.id + '-' + variant.id, project.title + ' · ' + variant.title,
      `Erwartet: ${planned}. Pilot Woche ${variant.pilotWeek}: ${metrics(variant.defects, variant.costCents, variant.minutes)}. ${variant.passes
        ? `Ziel erreicht. ${project.next} kann nach gesonderter Entscheidung eingeführt werden.`
        : 'Zielgrenze überschritten · verworfen · kein Einführungszeitpunkt.'}`));
  }
}

export function projectProductQuality(events) {
  const state = play(events, { jobs: improvementJobs(), weeks: [], completed: [], decisions: [], evidence: [] }, productActions, applyProduct);
  return { title: 'Verbesserung unter Auftragsdruck', ...state, actions: productActions(state), summary: [
    'Halterwinkel und Grundplatte teilen 150 qualifizierte CNC-Minuten je Woche mit den Kundenaufträgen. Verschobene Lose bleiben bis zur Erledigung offen.',
    'Für die Pilot- und Kontrolllose liegen Gefährdungsbeurteilung, Schutzprüfung und dokumentierte Unterweisung als erfüllte Fallvoraussetzungen vor.',
    ...improvementProjects.map(row => `${row.title} · Ziel höchstens ${row.maximumDefects} % Ausschuss und ${euro(row.maximumCostCents)}/Stück · je 20 Stück für Kontrolle und beide Piloten.`),
    `Erledigt: ${state.completed.length}/${state.jobs.length} Lose · Produktentscheidungen: ${state.decisions.filter(row => row.disposition).length}/2.`,
  ] };
}

const licenseQuantities = [8, 10];
const feeModels = {
  flat: { title: 'Pauschale', scheduleCents: [6500, 6700] },
  piece: { title: 'Stückvergütung', scheduleCents: [800, 700] },
};
const settlement = (model, week, units) => {
  const fee = feeModels[model].scheduleCents[week - 1];
  return model === 'flat' ? fee : fee * units;
};
const comparison = Object.entries(feeModels).map(([id, model]) => ({
  id, title: model.title, periods: licenseQuantities.map((units, index) => ({ week: index + 1, units,
    feeCents: settlement(id, index + 1, units) })),
}));
const renewalSources = [...licenseLegalSources,
  { title: '§ 148 BGB · Bestimmte Annahmefrist', url: 'https://www.gesetze-im-internet.de/bgb/__148.html' },
  { title: '§ 150 Abs. 2 BGB · Abändernde Annahme als neuer Antrag', url: 'https://www.gesetze-im-internet.de/bgb/__150.html' },
];

function contract(model, week) {
  const fee = feeModels[model].scheduleCents[week - 1];
  return { id: 'V7-O7-VERTRAG-' + week, model, item: 'V7-KL-21', area: 'Deutschland', exclusive: false,
    permittedUse: 'Eigene Herstellung', firstWeek: week, lastWeek: week, maxUnits: 12, feeCents: fee,
    feeBasis: model === 'flat' ? 'Pauschale je Vertragswoche' : 'Vergütung pro dokumentiertem Stück' };
}
function licenseActions(state) {
  if (!state.compared) return [choice('compare-fees', 'Pauschale und Stückvergütung für 8 und 10 Stück vergleichen')];
  if (!state.model) return [
    choice('accept-flat', 'Befristetes Angebot zur Pauschale annehmen'),
    choice('accept-piece', 'Befristetes Angebot zur Stückvergütung annehmen'),
  ];
  if (state.week === 1) return state.records.length
    ? [choice('close-first-license-period', 'Woche 1 abschließen · ursprüngliches Recht endet')]
    : [choice('record-first-usage', 'Acht Stück herstellen und Nutzung der Woche belegen')];
  if (!state.expiryProof) return [choice('try-after-license-expiry', 'Weitere Fertigung nach Ablauf prüfen')];
  if (!state.counteroffer) return [choice('make-renewal-counteroffer', 'Verlängerungsangebot ablehnen und Gegenangebot abgeben')];
  if (state.contracts.length === 1) return [choice('receive-renewal-acceptance', 'Fristgerechte Zustimmung des Lizenzgebers erfassen und freigeben')];
  if (state.records.length === 1) return [choice('record-second-usage', 'Zehn Stück herstellen und Nutzung der Woche belegen')];
  return [];
}

function termsText(row) {
  return `${row.item} · ${row.area} · ${row.permittedUse}, einfaches Nutzungsrecht · nur Woche ${row.firstWeek} · max. ${row.maxUnits} Stück · ${euro(row.feeCents)} ${row.feeBasis}.`;
}
function applyLicensing(state, id) {
  if (id === 'compare-fees') {
    state.compared = true;
    for (const compare of comparison) state.evidence.push(proof('V7-O7-RECHNUNG-' + compare.id, compare.title + ' · identischer Mengenpfad',
      compare.periods.map(row => `Woche ${row.week}: ${row.units} Stück → ${euro(row.feeCents)}`).join(' · ') +
      ' · Gesamt ' + euro(compare.periods.reduce((sum, row) => sum + row.feeCents, 0)) +
      '. Woche 2 verwendet die angestrebten Gegenangebotskonditionen, noch keine Zusage.'));
  } else if (id === 'accept-flat' || id === 'accept-piece') {
    state.model = id.slice('accept-'.length);
    const row = contract(state.model, 1);
    state.contracts.push(row);
    state.evidence.push(proof(row.id, 'Herstellungsrecht für Woche 1', termsText(row)));
  } else if (id === 'close-first-license-period') {
    state.week = 2;
    state.evidence.push(proof('V7-O7-ABLAUF', 'Erstes Herstellungsrecht abgelaufen', 'Woche 2 startet ohne Herstellungsrecht.'));
  } else if (id === 'try-after-license-expiry') {
    state.expiryProof = true;
    state.evidence.push(proof('V7-O7-SPERRE', 'Herstellung gesperrt', 'Der gültige Zeitraum ist beendet. Kompetenz und Spannvorrichtung sind weiterhin belegt.'));
  } else if (id === 'make-renewal-counteroffer') {
    const fee = state.model === 'flat' ? 8500 : 900;
    state.counteroffer = { ...contract(state.model, 2), offeredFeeCents: fee };
    state.evidence.push(proof('V7-O7-GEGENANGEBOT', 'Abgeändertes Angebot · Freigabe offen',
      `Vorschlag des Lizenzgebers: ${euro(fee)}. Gegenangebot: ${euro(state.counteroffer.feeCents)} (${state.counteroffer.feeBasis}). Abgabe allein gibt die Herstellung noch nicht frei.`));
  } else if (id === 'receive-renewal-acceptance') {
    const row = contract(state.model, 2);
    state.contracts.push(row);
    state.evidence.push(proof(row.id, 'Gegenangebot angenommen · erneute Freigabe', termsText(row)));
  } else {
    const week = state.week;
    const contractRow = state.contracts.find(row => row.firstWeek === week);
    const units = licenseQuantities[week - 1];
    const record = { contractId: contractRow.id, week, units, feeCents: settlement(state.model, week, units),
      usageId: 'V7-O7-NUTZUNG-' + week, feeId: 'V7-O7-VERGUETUNG-' + week };
    state.records.push(record);
    state.evidence.push(proof(record.usageId, 'Herstellung belegt',
      `Woche ${week} · ${units} von ${contractRow.maxUnits} Stück · ${contractRow.id}.`));
    state.evidence.push(proof(record.feeId, 'Simulierter Vergütungsbeleg',
      `Woche ${week} · ${record.usageId} · ${contractRow.id} · ${euro(record.feeCents)} gemäß ${contractRow.feeBasis.toLowerCase()}.`));
  }
}

export function projectLicensesQuality(events) {
  const state = play(events, { week: 1, compared: false, model: null, expiryProof: false, counteroffer: null,
    contracts: [], records: [], evidence: [] }, licenseActions, applyLicensing);
  const permitted = state.contracts.some(row => row.firstWeek <= state.week && row.lastWeek >= state.week);
  return { title: 'Lizenzvergütung und Fortsetzung verhandeln', ...state, permitted, comparison: structuredClone(comparison),
    actions: licenseActions(state), sources: renewalSources, summary: [
      'Befristetes einfaches Herstellungsrecht für V7-KL-21 in Deutschland. Fachzuweisung, geeignete Spannvorrichtung und Arbeitsschutz sind im gesonderten Fall belegt.',
      'Die Vertragsgrenzen, Mengen und Vergütungen sind vereinbarte Lernfalldaten. Vergütungsbelege bleiben im Übungsfall.',
      `Woche ${state.week} · Herstellung ${permitted ? 'innerhalb des Vertragsumfangs freigegeben' : 'gesperrt'} · ${state.records.length}/2 Nutzungs-/Vergütungsbelege.`,
    ] };
}
