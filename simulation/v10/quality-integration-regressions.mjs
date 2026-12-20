import test from 'node:test';
import assert from 'node:assert/strict';
import { projectRun, exportRun, importRun } from './run.mjs';
import { assessInternational, projectQualityInternational } from './quality-international.mjs';

const event = (domain, action) => ({ domain, action });
const law = action => event('qualityLegal', action);
const market = action => event('qualityMarket', action);
const abroad = action => event('qualityInternational', action);
const learn = action => event('qualityLearning', action);

test('01 Marktrückzug vor einem Eintritt wird abgewiesen', () => {
  assert.throws(() => projectQualityInternational(['withdraw']), /nicht möglich/);
});
test('02 Bereits freigegebener Absatzweg kann nicht doppelt freigegeben werden', () => {
  assert.throws(() => projectQualityInternational(['choose-ch-direct', 'enter', 'enter']), /nicht möglich/);
});
test('03 EUR-Vertrieb bleibt bei einem isolierten Wechselkursschock unverändert', () => {
  assert.deepEqual(assessInternational('at-partner', 'fx'), assessInternational('at-partner', 'base'));
});
test('04 Wechselkursschock verschlechtert CHF-Umsatz ohne geänderte Fracht', () => {
  const basis = assessInternational('ch-partner', 'base');
  const shock = assessInternational('ch-partner', 'fx');
  assert.ok(shock.revenue < basis.revenue);
  assert.equal(shock.transport, basis.transport);
});
test('05 Frachtanstieg ändert weder Absatzpreis noch Zahlungsdauer', () => {
  const basis = assessInternational('at-direct', 'base');
  const shock = assessInternational('at-direct', 'freight');
  assert.equal(shock.transport, basis.transport * 1.5);
  assert.equal(shock.revenue, basis.revenue);
  assert.equal(shock.days, basis.days);
});
test('06 Zahlungsschock erhöht Finanzierungskosten bei unverändertem Erlös', () => {
  const basis = assessInternational('ch-direct', 'base');
  const shock = assessInternational('ch-direct', 'payment');
  assert.equal(shock.days - basis.days, 30);
  assert.equal(shock.revenue, basis.revenue);
  assert.ok(shock.funding > basis.funding);
});
test('07 Vergleich nach ungeeignetem Preisbeleg bleibt gesperrt', () => {
  assert.throws(() => projectRun([law('compare'), law('compare-wrong'), market('publish-comparison')]), /Preisvergleich/);
});
test('08 Vergleich darf nach gültigem Beleg nur einmal veröffentlicht werden', () => {
  assert.throws(() => projectRun([law('compare'), law('compare-right'), market('publish-comparison'),
    market('publish-comparison')]), /bereits erfasst/);
});
test('09 Widerruf sperrt den späteren Werbeversand unmittelbar', () => {
  assert.throws(() => projectRun([law('withdraw'), market('send-contact-campaign')]), /gesperrt/);
});
test('10 Ein früherer zulässiger Versand bleibt nach Widerruf nachvollziehbar', () => {
  const state = projectRun([market('send-contact-campaign'), law('withdraw')]);
  assert.equal(state.qualityPermissions.contactSent, true);
  assert.equal(state.qualityLegal.clearance.targetedOutreach, false);
});
test('11 Lernentscheidung kann die erste Aufgabe nicht überspringen', () => {
  assert.throws(() => projectRun([learn('start-quality'), learn('q-euro')]));
});
test('12 Bearbeitete Save-Daten lösen keine Wiederherstellung aus', async () => {
  const payload = JSON.parse(await exportRun([abroad('enter')]));
  payload.events[0].action = 'choose-at-partner';
  await assert.rejects(() => importRun(JSON.stringify(payload)));
});
test('Kombinationsreplay mit Vertriebsplanung, Rechtsfolge, Ausland und Lernentscheidung', async () => {
  const events = [market('scenario-growth'), abroad('choose-ch-partner'), law('compare'), law('compare-right'),
    market('publish-comparison'), abroad('stress-fx'), abroad('enter'), learn('start-quality'),
    learn('q-confirm-spec'), learn('q-short'), learn('q-track-margin'), abroad('withdraw')];
  const state = projectRun(events);
  assert.equal(state.qualityPermissions.comparisonPublished, true);
  assert.equal(state.qualityInternational.entry, null);
  assert.ok(state.qualityInternational.evidence.some(row => row.title === 'Markteintritt'));
  assert.deepEqual((await importRun(await exportRun(events))).projection, state);
});

test('Sechs abgeschlossene Vertriebsperioden bleiben mit Rechtsentscheidungen und Lernbelegen replaybar', async () => {
  const events = [law('withdraw'), law('withdraw-right'), abroad('choose-ch-partner'), abroad('stress-payment'),
    abroad('enter'), learn('start-quality'), learn('q-confirm-spec')];
  for (let period = 0; period < 6; period++) {
    if (period === 2) events.push(market('mix-direct'), market('budget-lean'));
    if (period === 4) events.push(market('retain-loyalty'));
    events.push(...['start-period', 'quote-Q5', ...Array(6).fill('next-day'), 'close-period'].map(market));
  }
  const state = projectRun(events);
  assert.equal(state.qualityMarket.periods.length, 6);
  assert.equal(state.qualityLegal.clearance.targetedOutreach, false);
  assert.deepEqual((await importRun(await exportRun(events))).projection, state);
});

test('Marktplanung und Mix zeigen zwei Märkte, fünf Segmente und neun vergleichbare Maßnahmenläufe', () => {
  const view = projectRun([]).qualityMarket;
  assert.equal(view.forecasts.length, 6);
  assert.equal(new Set(view.forecasts.flat().map(row => row.market)).size, 2);
  assert.equal(new Set(view.forecasts.flat().map(row => row.segment)).size, 5);
  assert.equal(view.comparisons.mixes.length, 9);
  assert.equal(new Set(view.comparisons.mixes.map(row => row.scenario)).size, 3);
  assert.equal(view.comparisons.retentionVariants.length, 2);
  const revised = projectRun([market('mix-direct'), market('budget-lean')]).qualityMarket;
  assert.notDeepEqual(revised.config, view.config);
});

test('Sechs parallele Anfragen, drei Gegenangebote mit separaten Effekten und anonymisierte Größenklassen', () => {
  const openings = ['start-period', ...Array.from({ length: 6 }, (_, index) => 'quote-Q' + (index + 1))];
  const initial = projectRun(openings.map(market)).qualityMarket;
  assert.equal(initial.inquiries.length, 6);
  assert.ok(initial.inquiries.every(row => !row.contract));
  const negotiations = [...openings, ...Array(3).fill('next-day'), 'counter-Q1', 'counter-Q2', 'counter-Q3'];
  const pending = projectRun(negotiations.map(market)).qualityMarket;
  const [discount, delivery, quantity] = pending.inquiries;
  assert.ok(discount.counter.price < discount.model.price);
  assert.ok(delivery.counter.promisedDays < delivery.model.promisedDays);
  assert.ok(quantity.counter.quantity > quantity.model.quantity);
  assert.ok([discount, delivery, quantity].every(row => !row.contract));
  assert.equal(pending.sizeBands.length, 3);
  assert.ok(pending.sizeBands.every(row => typeof row.low === 'number' && typeof row.high === 'number'));
  const closed = projectRun([...negotiations, 'accept-Q1', 'accept-Q2', 'reject-Q3', 'close-period'].map(market)).qualityMarket.periods[0];
  const r = closed.result;
  assert.equal(r.contributionCents, r.revenueCents - r.goodsCents - r.channelCostCents - r.spendCents - r.serviceCents);
  assert.ok(closed.usedMinutes <= closed.availableMinutes);
});
