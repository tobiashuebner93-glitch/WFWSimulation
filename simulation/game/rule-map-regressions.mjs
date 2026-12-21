import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRuleSources, validateRuleMap } from './check-rule-map.mjs';

const original = JSON.parse(readFileSync(new URL('./rule-map.json', import.meta.url), 'utf8'));
const sources = loadRuleSources();
const errorsFor = replace => {
  const map = structuredClone(original);
  replace(map);
  return validateRuleMap(map, sources).join('\n');
};

test('O2 ordnet alle Funktionsgruppen, Konflikte, Quellen und Testtitel eindeutig zu', () => {
  assert.equal(sources.groups.size, 23);
  assert.equal(sources.conflicts.size, 10);
  assert.deepEqual(validateRuleMap(original, sources), []);
});

test('O2 meldet fehlende Gruppen, Ansichten, Quellen und Tests in einer Prüfung', () => {
  const errors = errorsFor(map => {
    const rule = map.rules.find(row => row.id === 'V13-R-FORMATION');
    rule.inventory = [];
    rule.views = ['unbekannte-ansicht'];
    rule.authority = ['D-9999'];
    rule.tests = ['nicht-eingetragen'];
    map.tests.opening.name = 'Falscher Testtitel';
  });
  assert.match(errors, /Funktionsgruppe I13: ohne nachgewiesene/);
  assert.match(errors, /unbekannter Verweis unbekannte-ansicht/);
  assert.match(errors, /unbekannter Verweis D-9999/);
  assert.match(errors, /unbekannter Verweis nicht-eingetragen/);
  assert.match(errors, /Test opening: Datei oder eindeutiger Testname fehlt/);
});

test('O2 meldet doppelte IDs und überlappende Steuerregeln', () => {
  const errors = errorsFor(map => {
    const tax = map.rules.find(rule => rule.id === 'V13-R-TAX');
    map.rules.push({ ...tax, scope: 'shared' });
  });
  assert.match(errors, /Regel-ID: doppelte Zuordnung/);
  assert.match(errors, /widersprüchliche Geltungsbereiche für tax-regime/);
});

test('O2 verlangt zum Konflikt gehörige positive Tests und schützt offene Entscheidungen', () => {
  const errors = errorsFor(map => {
    map.conflicts.find(row => row.id === 'C03').tests = ['tax-live', 'opening'];
    map.conflicts.find(row => row.id === 'C04').status = 'reproduced';
    map.rules.find(rule => rule.id === 'V13-R-DUE').effective = 'unconfirmed';
  });
  assert.match(errors, /Konflikt C03 gewählter Test: unbekannter Verweis opening/);
  assert.match(errors, /Konflikt C03: kein reproduzierender Test zu V13-R-SIMTAX/);
  assert.match(errors, /Konflikt C04: kein reproduzierender Test zu V13-R-DUE/);
});

test('O2 weist fehlende historische Fälle und weniger als sechs Konfliktnachweise aus', () => {
  const errors = errorsFor(map => {
    map.conflicts = map.conflicts.filter(row => row.id !== 'C08');
    for (const row of map.conflicts.filter(row => row.status === 'reproduced').slice(5)) row.status = 'mapped';
  });
  assert.match(errors, /Konflikt C08: fehlt im Register/);
  assert.match(errors, /Weniger als sechs reproduzierte historische Konflikte/);
});

test('O2 weist die Verwechslung eines historischen Falls mit einer wirksamen Quelle zurück', () => {
  const errors = errorsFor(map => {
    map.rules.find(rule => rule.id === 'V13-R-TAX').authority = ['D-0247'];
  });
  assert.match(errors, /Konflikt C03: historische Variante als wirksame Quelle übernommen: D-0247/);
});
