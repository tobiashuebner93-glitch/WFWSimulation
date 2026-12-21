import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEGAL_FORM_CASES, evaluateLegalFormChoice, projectLegalForms } from './legal-forms.mjs';

const expected = [
  ['ag', 'kapital-korrigieren', 'vierzigtausend-anmelden', /50\.000/, /Gesellschaftsvermögen/, /Vorstand/],
  ['eg', 'mitgliedschaft-belegen', 'zwei-personen-anmelden', /Mindestzahl/, /Genossenschaftsvermögen/, /Vorstand/],
  ['kgaa', 'satzung-notariell-feststellen', 'nur-aktionaere-feststellen', /mitwirken/, /unbeschränkt/, /Komplementärin/],
  ['gmbh-co-kgaa', 'aufsichtsrat-vertritt', 'komplementaerin-vertritt-beide', /Aufsichtsrat/, /GmbH/, /beiden Vertragsparteien/],
];

test('M5 catalog has exactly four separate case identifiers and source links', () => {
  assert.deepEqual(LEGAL_FORM_CASES.map(row => row.id), expected.map(([id]) => id));
  assert.equal(new Set(LEGAL_FORM_CASES.map(row => row.evidenceId)).size, 4);
  for (const row of LEGAL_FORM_CASES) {
    assert.equal(row.options.length, 2);
    assert.ok(row.sources.length >= 3);
    assert.ok(row.sources.every(ref => /^https:\/\/(?:www\.gesetze-im-internet\.de|juris\.bundesgerichtshof\.de)\//.test(ref.url)));
  }
});

for (const [caseId, positive, negative, denial, liability, representation] of expected) {
  test(caseId + ' · positive and negative choice reconstruct proof without financial effects', () => {
    const currentCase = LEGAL_FORM_CASES.find(row => row.id === caseId);
    assert.match(currentCase.liability, liability);
    assert.match(currentCase.representation, representation);
    const entered = [{ caseId, optionId: negative }, { caseId, optionId: positive }];
    const state = projectLegalForms(entered);
    assert.deepEqual(state.entries.map(row => row.allowed), [false, true]);
    assert.match(state.entries[0].feedback, denial);
    assert.ok(state.entries.every(row => row.evidenceId === currentCase.evidenceId));
    assert.deepEqual(projectLegalForms(JSON.parse(JSON.stringify(entered))), state);
    assert.deepEqual(state.entries[1], evaluateLegalFormChoice(caseId, positive));
    assert.throws(() => projectLegalForms([...entered, entered[1]]), /bereits belegt/);
    assert.equal(entered.length, 2);
  });
}

test('misbound and forged events are rejected without changing valid event data', () => {
  const entered = [{ caseId: 'ag', optionId: 'kapital-korrigieren' }];
  const baseline = projectLegalForms(entered);
  assert.throws(() => projectLegalForms([...entered, { caseId: 'eg', optionId: entered[0].optionId }]), /gehört nicht/);
  assert.throws(() => projectLegalForms([...entered, { ...entered[0], cashCents: 5000000 }]), /genau eine/);
  assert.throws(() => evaluateLegalFormChoice('gmbh-co-kg', 'aufsichtsrat-vertritt'), /Unbekannter/);
  assert.deepEqual(projectLegalForms(entered), baseline);
});

test('GmbH & Co. KGaA · distinct statutory capital floors and incorporation roles', () => {
  const item = LEGAL_FORM_CASES.find(row => row.id === 'gmbh-co-kgaa');
  assert.match(item.formation, /KGaA hat eigenes Grundkapital.*50\.000 €.*eigener Rechtsträger.*25\.000 € Stammkapital/);
  assert.match(item.formation, /notariellen Feststellung.*Komplementär-GmbH und die Aktienübernehmer/);
  assert.ok(item.sources.some(row => row.url.endsWith('gmbhg/__5.html')));
  assert.ok(item.sources.some(row => row.url.endsWith('aktg/__280.html')));
});

test('eG · actual third membership is separate from the three filing declarations', () => {
  const item = LEGAL_FORM_CASES.find(row => row.id === 'eg');
  const positive = evaluateLegalFormChoice(item.id, 'mitgliedschaft-belegen');
  assert.match(item.scenario, /alle drei Personen in Textform.*in der Gründungsversammlung Mitglied geworden/);
  assert.match(positive.feedback, /Beitrittserklärung und die Zulassung.*dritte Mitgliedschaft/);
  assert.match(positive.feedback, /Vorstandsversicherung und drei Erklärungen in Textform/);
  assert.ok(item.sources.some(row => row.url.endsWith('geng/__15.html')));
});
