const money = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euro = cents => money.format(cents / 100);
const action = (id, label) => ({ id, label });
const evidence = (id, title, detail) => ({ id, title, detail });

export const manufacturingProduct = Object.freeze({ id: 'V7-HA-01', title: 'Halterwinkel',
  originalRevision: 'REV-V7-HA-01', improvedRevision: 'REV-V7-HA-02' });
const baseline = Object.freeze({ inspected: 20, rejected: 4, minutes: 240, costCents: 32000 });
const concepts = Object.freeze({
  fixture: { title: 'Anschlaglehre und Erststückprüfung', delegate: 'Arbeitsvorbereitung mit Qualitätsprüfung',
    pilot: { inspected: 20, rejected: 1, minutes: 210, costCents: 29800 } },
  sequence: { title: 'Zuschnitt und Prüfung neu takten', delegate: 'Arbeitsvorbereitung mit Fertigungsleitung',
    pilot: { inspected: 20, rejected: 2, minutes: 180, costCents: 28400 } },
});
const targets = Object.freeze({
  quality: { title: 'Höchstens 5 % Ausschuss, maximal 12 Minuten pro Stück', maxDefects: 5, maxMinutes: 12 },
  throughput: { title: 'Maximal 9 Minuten pro Stück, höchstens 10 % Ausschuss', maxDefects: 10, maxMinutes: 9 },
});
function measures(batch) {
  return { defectPercent: 100 * batch.rejected / batch.inspected, minutesPerUnit: batch.minutes / batch.inspected,
    costCentsPerUnit: Math.round(batch.costCents / batch.inspected) };
}
function batchText(batch) {
  const values = measures(batch);
  return `${batch.rejected}/${batch.inspected} Ausschuss (${values.defectPercent} %), ${batch.minutes}/${batch.inspected} Minuten (${values.minutesPerUnit.toLocaleString('de-DE')} Min./Stück), ${euro(values.costCentsPerUnit)}/Stück`;
}
function productActions(state) {
  if (!state.target) return [action('set-quality-target', targets.quality.title), action('set-throughput-target', targets.throughput.title)];
  if (!state.delegated) return [action('delegate-development', 'Verbesserungsauftrag an die Arbeitsvorbereitung delegieren')];
  if (!state.compared) return [action('compare-concepts', 'Beide Konzeptvorschläge prüfen')];
  if (!state.concept) return [action('select-fixture', concepts.fixture.title), action('select-sequence', concepts.sequence.title)];
  if (!state.pilot) return [action('run-pilot', 'Betreutes Pilotlos mit 20 Halterwinkeln fertigen und prüfen')];
  if (state.decision) return [];
  return state.pilot.passes
    ? [action('release-revision', 'Neue Fassung für Folgeaufträge freigeben'), action('retain-original', 'Vorhandene Fassung beibehalten')]
    : [action('retain-original', 'Ziel verfehlt – vorhandene Fassung beibehalten')];
}

function applyProduct(state, id) {
  if (id.startsWith('set-')) {
    state.target = id === 'set-quality-target' ? 'quality' : 'throughput';
    state.evidence.push(evidence('V7-PROD-ZIEL-01', 'Verbesserungsziel', targets[state.target].title));
  } else if (id === 'delegate-development') {
    state.delegated = true;
    state.evidence.push(evidence('V7-PROD-AUFTRAG-01', 'Delegierter Entwicklungsauftrag',
      `${manufacturingProduct.title} · Arbeitsvorbereitung erstellt zwei Konzepte und stimmt den Pilot mit Fertigungsleitung und Qualitätsprüfung ab.`));
  } else if (id === 'compare-concepts') {
    state.compared = true;
    state.evidence.push(evidence('V7-PROD-KONZEPT-01', 'Konzeptvergleich',
      Object.values(concepts).map(option => `${option.title}: ${batchText(option.pilot)} als Planwert`).join(' · ')));
  } else if (id.startsWith('select-')) {
    state.concept = id === 'select-fixture' ? 'fixture' : 'sequence';
    const concept = concepts[state.concept];
    state.evidence.push(evidence('V7-PROD-AUSWAHL-01', 'Auswahl für das Pilotlos', `${concept.title} · Umsetzung: ${concept.delegate}`));
  } else if (id === 'run-pilot') {
    const concept = concepts[state.concept];
    const actual = { ...concept.pilot };
    const values = measures(actual);
    const target = targets[state.target];
    const passes = values.defectPercent <= target.maxDefects && values.minutesPerUnit <= target.maxMinutes;
    state.pilot = { revision: manufacturingProduct.improvedRevision, actual, measures: values, passes };
    state.evidence.push(evidence('V7-PROD-PILOT-01', 'Pilotlos · Alt und Neu',
      `Alt ${batchText(baseline)} · Neu ${batchText(actual)} · ${passes ? 'Ziel erreicht' : 'Mindestens eine Zielgrenze überschritten'}`));
  } else {
    state.decision = id === 'release-revision' ? 'released' : 'retained';
    state.evidence.push(evidence('V7-PROD-FREIGABE-01', 'Entscheidung über die Folgefertigung',
      state.decision === 'released' ? 'REV-V7-HA-02 ist für Folgeaufträge freigegeben. Bereits geplante Aufträge behalten ihre bisherige Fassung.'
        : 'REV-V7-HA-01 bleibt wirksam. Die erprobte Fassung erhält keine Freigabe.'));
  }
}

function replay(events, initial, available, apply) {
  if (!Array.isArray(events)) throw new TypeError('V7-Vorgänge müssen als Ereignisliste vorliegen.');
  const used = new Set();
  for (const id of events) {
    if (typeof id !== 'string' || used.has(id) || !available(initial).some(option => option.id === id)) {
      throw new Error('Doppelte oder derzeit unzulässige V7-Aktion.');
    }
    apply(initial, id);
    used.add(id);
  }
  return initial;
}

export function projectProduct(events) {
  const state = replay(events, { target: null, delegated: false, compared: false, concept: null,
    pilot: null, decision: null, evidence: [] }, productActions, applyProduct);
  const released = state.decision === 'released';
  const activeRevision = released ? manufacturingProduct.improvedRevision : manufacturingProduct.originalRevision;
  return { title: 'Halterwinkel gezielt verbessern', ...state, released, activeRevision,
    baseline: { ...baseline }, actions: productActions(state),
    summary: [
      `Aktive Fassung: ${activeRevision} · Ausgangslos: ${batchText(baseline)}`,
      state.target ? `Ziel: ${targets[state.target].title}` : 'Wähle ein Ziel für die Produktverbesserung.',
      'Pilotbereich: Gefährdungsbeurteilung, Schutzprüfung und dokumentierte Unterweisung liegen im Fall bereits vor.',
      state.pilot ? `Pilotlos ${state.pilot.revision}: ${batchText(state.pilot.actual)}`
        : 'Pilot- und Kostendaten stammen aus diesem Werkstattfall.',
    ],
  };
}

export const licenseLegalSources = Object.freeze([
  Object.freeze({ title: '§ 9 PatG · Wirkung des Patents', url: 'https://www.gesetze-im-internet.de/patg/__9.html' }),
  Object.freeze({ title: '§ 15 PatG · Lizenzen und Beschränkungen', url: 'https://www.gesetze-im-internet.de/patg/__15.html' }),
  Object.freeze({ title: '§§ 145 ff. BGB · Angebot und Annahme', url: 'https://www.gesetze-im-internet.de/bgb/__145.html' }),
]);
const licenseSku = 'V7-KL-21';
const acquisitionTerms = Object.freeze({ id: 'V7-LIZ-ERWERB-01', item: licenseSku, area: 'Deutschland',
  right: 'Eigene Herstellung', holder: 'Fiktive Spanntechnik Nord', exclusive: false, firstWeek: 1, lastWeek: 1,
  maxUnits: 12, feeCents: 16000, royaltyCents: null, quality: 'Erststückprüfung nach freigegebener Zeichnung',
  termination: 'Fallannahme: fest bis Wochenende 1, keine ordentliche Kündigung vorgesehen' });
const grantTerms = Object.freeze({ id: 'V7-LIZ-EINRAEUMUNG-01', item: 'V7-WL-04', area: 'Deutschland',
  right: 'Eigene Herstellung', holder: 'Eigene Werkstatt', licensee: 'Fiktive Wellenbau Süd', exclusive: false, firstWeek: 1, lastWeek: 2,
  maxUnits: 20, feeCents: 24000, royaltyCents: null, quality: 'Erststückprüfung und Prüfprotokoll',
  termination: 'Fallannahme: fest bis Wochenende 2, keine ordentliche Kündigung vorgesehen' });
const lotUnits = 8;

function contractText(contract) {
  return `${contract.item} · ${contract.area} · ${contract.right} · einfaches Nutzungsrecht · Woche ${contract.firstWeek}–${contract.lastWeek} · maximal ${contract.maxUnits} Stück · ${euro(contract.feeCents)} einmalig · ${contract.quality} · ${contract.termination}`;
}

export function manufacturingPermission({ acquisition, week, competent, equipped, producedUnits }, request = {}) {
  const { item = licenseSku, area = 'Deutschland', units = lotUnits } = request;
  const quantityValid = Number.isSafeInteger(units) && units > 0;
  const active = Boolean(acquisition && week >= acquisition.firstWeek && week <= acquisition.lastWeek);
  const scope = Boolean(acquisition && acquisition.item === item && acquisition.area === area);
  const capacity = Boolean(acquisition && quantityValid && producedUnits + units <= acquisition.maxUnits);
  const licensed = active && scope && capacity;
  const reason = !acquisition ? 'Lizenz fehlt' : !active ? 'Lizenzzeitraum abgelaufen' : !scope ? 'Anfrage liegt außerhalb des Vertragsumfangs'
    : !capacity ? 'Stückgrenze überschritten oder Losgröße ungültig' : !competent ? 'Qualifizierte Zuweisung fehlt'
      : !equipped ? 'Geeignetes Gerät fehlt' : 'Herstellung freigegeben';
  return { licensed, competent, equipped, allowed: licensed && competent && equipped, reason };
}

function licenseActions(state) {
  const actions = [];
  if (state.week === 1 && !state.acquisition) actions.push(action('acquire-license', 'Herstellungsrecht für V7-KL-21 erwerben'));
  if (!state.competent) actions.push(action('assign-qualified-worker', 'Für V7-KL-21 qualifizierte Fachkraft zuweisen'));
  if (!state.equipped) actions.push(action('reserve-machine', 'Geeignete Spannvorrichtung reservieren'));
  const check = manufacturingPermission(state);
  if (check.allowed && !state.producedUnits) actions.push(action('produce-licensed-batch', 'Im bereits freigegebenen Übungsbereich acht lizenzierte Teile fertigen'));
  if (!state.acquisition && !state.missingLicenseTried) actions.push(action('attempt-unlicensed-production', 'Fertigung ohne Lizenz prüfen'));
  if (check.licensed && !state.competent && !state.missingCompetenceTried) actions.push(action('attempt-unqualified-production', 'Fertigung ohne Fachzuweisung prüfen'));
  if (check.licensed && state.competent && !state.equipped && !state.missingEquipmentTried) actions.push(action('attempt-unequipped-production', 'Fertigung ohne Spannvorrichtung prüfen'));
  if (state.week === 1 && state.acquisition && !state.scopeTried) actions.push(action('attempt-out-of-scope', 'Herstellung am nicht lizenzierten Standort prüfen'));
  if (state.week === 1) actions.push(action('advance-license-week', 'Lizenzwoche abschließen und Woche 2 öffnen'));
  if (state.week === 2 && state.acquisition && !state.expiryTried) actions.push(action('attempt-expired-production', 'Fertigung nach Lizenzablauf prüfen'));
  if (!state.grantOffer && state.week === 1) actions.push(action('offer-own-rights', 'Einfaches Herstellungsrecht für eigenes Teil V7-WL-04 anbieten'));
  if (state.grantOffer && !state.grant && state.week === 1) actions.push(action('accept-own-rights-offer', 'Fristgerechte Annahme durch Wellenbau Süd erfassen'));
  return actions;
}

function applyLicense(state, id) {
  if (id === 'acquire-license') {
    state.acquisition = { ...acquisitionTerms };
    state.evidence.push(evidence(acquisitionTerms.id, 'Erwerb · Lieferantenangebot angenommen', contractText(acquisitionTerms)));
  } else if (id === 'assign-qualified-worker') {
    state.competent = true;
    state.evidence.push(evidence('V7-LIZ-KOMPETENZ-01', 'Fachkraft zugewiesen', 'Nachweis für die Spannvorrichtung liegt im Werkstattfall vor.'));
  } else if (id === 'reserve-machine') {
    state.equipped = true;
    state.evidence.push(evidence('V7-LIZ-GERAET-01', 'Spannvorrichtung reserviert', 'Gerät ist für den Fertigungsversuch verfügbar.'));
  } else if (id === 'produce-licensed-batch') {
    state.producedUnits += lotUnits;
    state.evidence.push(evidence('V7-LIZ-LOS-01', 'Fertigung unter Lizenz', `Erststückprüfung dokumentiert. ${lotUnits} Teile in Woche ${state.week}, Umfang ${state.acquisition.id}.`));
  } else if (id === 'advance-license-week') {
    state.week += 1;
    if (state.acquisition) {
      state.evidence.push(evidence('V7-LIZ-ABLAUF-01', 'Lizenzzeitraum beendet',
        'Seit Woche 2 ist keine weitere Herstellung von V7-KL-21 im Fall freigegeben.'));
    }
    if (state.grantOffer && !state.grant) {
      state.evidence.push(evidence('V7-LIZ-ANGEBOTSFRIST-01', 'Angebotsfrist verstrichen',
        'Das Einräumungsangebot ohne fristgerechte Annahme begründet im Übungsfall keinen Vertrag.'));
    }
  } else if (id === 'offer-own-rights') {
    state.grantOffer = true;
    state.evidence.push(evidence('V7-LIZ-ANGEBOT-01', 'Angebot über eigenes Herstellungsrecht', contractText(grantTerms)));
  } else if (id === 'accept-own-rights-offer') {
    state.grant = { ...grantTerms };
    state.evidence.push(evidence(grantTerms.id, 'Einräumung · Wellenbau Süd hat angenommen',
      contractText(grantTerms) + ' · Die erworbene Fremdlizenz ist hiervon unabhängig.'));
  } else {
    const flags = {
      'attempt-unlicensed-production': ['missingLicenseTried', 'V7-LIZ-OHNE-01'],
      'attempt-unqualified-production': ['missingCompetenceTried', 'V7-LIZ-KOMPETENZ-SPERRE-01'],
      'attempt-unequipped-production': ['missingEquipmentTried', 'V7-LIZ-GERAET-SPERRE-01'],
      'attempt-out-of-scope': ['scopeTried', 'V7-LIZ-UMFANG-SPERRE-01'],
      'attempt-expired-production': ['expiryTried', 'V7-LIZ-SPERRE-01'],
    };
    const [flag, ref] = flags[id];
    state[flag] = true;
    const request = id === 'attempt-out-of-scope' ? { area: 'Österreich' } : {};
    const permission = manufacturingPermission(state, request);
    state.evidence.push(evidence(ref, 'Herstellung gesperrt', `${permission.reason}. Produzierte Stückzahl verbleibt bei ${state.producedUnits}.`));
  }
}

export function projectLicenses(events) {
  const state = replay(events, { week: 1, acquisition: null, grant: null, grantOffer: false, competent: false,
    equipped: false, producedUnits: 0, missingLicenseTried: false, missingCompetenceTried: false, missingEquipmentTried: false,
    scopeTried: false, expiryTried: false, evidence: [] }, licenseActions, applyLicense);
  const permission = manufacturingPermission(state);
  return { title: 'Herstellungsrechte prüfen', ...state, permission, actions: licenseActions(state), sources: licenseLegalSources,
    summary: [
      'Für das gesonderte Lizenzlos liegen Gefährdungsbeurteilung, Schutzprüfung und dokumentierte Unterweisung im Übungsbereich vor.',
      `Woche ${state.week} · V7-KL-21 · Nächstes Los: ${permission.reason} · bereits gefertigt: ${state.producedUnits} Stück.`,
      `Fachzuweisung: ${state.competent ? 'belegt' : 'offen'} · Spannvorrichtung: ${state.equipped ? 'reserviert' : 'offen'}.`,
      `Erwerb: ${state.acquisition ? contractText(state.acquisition) : 'Fiktives Lieferantenangebot offen · ' + contractText(acquisitionTerms)}`,
      `Einräumung: ${state.grant ? contractText(state.grant) : state.grantOffer ? (state.week === 1 ? 'Angebot bis Ende Woche 1 offen' : 'Angebotsfrist abgelaufen') : 'Eigenes Teil V7-WL-04 steht im Übungskatalog'}`,
      'Alle Vertragskonditionen sind Lernfalldaten. Vergütung, Produktionsmenge und Entscheidungen werden innerhalb der Übung belegt.',
    ],
  };
}
