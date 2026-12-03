import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogAreas, events, regularQuestions } from './catalog.mjs';
import { qualityQuestions } from './catalog-quality.mjs';

const key = item => (item.context + '\n' + item.question).trim().replace(/\s+/gu, ' ').toLocaleLowerCase('de-DE');

const eventSituations = {
  'vwl-bwl': { 'EVT-001': 'Konjunktursignale', 'EVT-013': 'Geldpolitik und Kredit', 'EVT-026': 'Arbeitskonflikt' },
  rechnungswesen: { 'V12-EVT-001': 'Zahlungslücke', 'V12-RW-025': 'Innerbetriebliche Verrechnung', 'V12-RW-037': 'Bilanzabstimmung' },
  'recht-steuern': { 'V12-EVT-002': 'Vertragsänderung', 'V12-EVT-RS-25': 'Schichtplanung', 'V12-EVT-RS-37': 'Rechnungsberichtigung' },
  unternehmensfuehrung: { 'V12-EVT-003': 'Freigaben bei Störung', 'V12-EVT-UF-25': 'Lieferantenauswahl', 'V12-EVT-UF-37': 'Projektfortschritt' },
  'betriebliches-management': { 'V12-EVT-004': 'Tagespriorisierung', 'V12-MGT-012': 'Qualifizierte Vertretung', 'V12-MGT-037': 'IT-Ausfall' },
  'investition-finanzierung-controlling': { 'V12-EVT-005': 'Kapitalwert', 'V12-EVT-FIN-12': 'Zahlungsstromplanung', 'V12-EVT-FIN-37': 'Verbrauchsabweichung' },
  logistik: { 'V12-EVT-006': 'Notbeschaffung', 'V12-EVT-LOG-12': 'Kanban-Signal', 'V12-EVT-LOG-37': 'Drittlandsversand' },
  'marketing-vertrieb': { 'V12-EVT-007': 'Kampagnenvergleich', 'V12-EVT-MKT-12': 'Angebotsabstimmung', 'V12-EVT-V10-L08': 'Auslandsfracht' },
  'fuehrung-zusammenarbeit': { 'V12-EVT-008': 'Übergabekonflikt', 'V12-EVT-V11-M2': 'Beteiligung in einer Projektgruppe', 'V12-EVT-V11-QM1': 'Auswahlentscheidung moderieren' },
};

test('Genau zehn eigenständige Qualitätsfragen je Fach und Stufe', () => {
  assert.equal(qualityQuestions.length, 270);
  const knownIds = new Set([...regularQuestions, ...events].map(item => item.id));
  const knownCases = new Set([...regularQuestions, ...events].map(key));
  const questionIds = new Set();
  const questionCases = new Set();
  for (const { id } of catalogAreas) {
    for (const tier of ['basic', 'applied', 'transfer']) {
      const bucket = qualityQuestions.filter(item => item.areaId === id && item.difficulty === tier);
      assert.equal(bucket.length, 10, id + ' ' + tier);
    }
  }
  for (const item of qualityQuestions) {
    assert.ok(!knownIds.has(item.id) && !questionIds.has(item.id), 'Doppelte Kennung: ' + item.id);
    assert.ok(!knownCases.has(key(item)) && !questionCases.has(key(item)), 'Doppelter Frageninhalt: ' + item.id);
    questionIds.add(item.id);
    questionCases.add(key(item));
    for (const field of ['competenceId', 'context', 'question', 'explanation', 'companyEffect', 'source', 'contentReview']) {
      assert.ok(typeof item[field] === 'string' && item[field].trim(), item.id + ' ' + field);
    }
    assert.ok(item.options.length >= 3 && new Set(item.options).size === item.options.length, item.id);
    assert.ok(item.options[item.correct] && item.correctOption === 'ABCD'[item.correct], item.id);
  }
});

test('Neun Ereignisfächer mit mindestens drei unterschiedlichen Ausgangslagen', () => {
  for (const { id } of catalogAreas) {
    const scenarios = Object.entries(eventSituations[id]);
    assert.ok(scenarios.length >= 3, id);
    assert.equal(new Set(scenarios.map(([, title]) => title)).size, scenarios.length, id);
    const cases = scenarios.map(([eventId, title]) => {
      const event = events.find(item => item.id === eventId);
      assert.ok(event?.areaId === id, title + ' · ' + eventId);
      return key(event);
    });
    assert.equal(new Set(cases).size, scenarios.length, id);
  }
});
