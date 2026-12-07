import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = fileURLToPath(new URL('.', import.meta.url));
const governance = fileURLToPath(new URL('../../docs/agent-system/', import.meta.url));
const read = path => readFileSync(path, 'utf8');
const scopes = new Set(['regular', 'comparison', 'shared', 'daily', 'study', 'stop']);
const items = value => Array.isArray(value) ? value : [];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const slug = /^[a-z][a-z0-9-]*$/;
const ruleId = /^V13-R-[A-Z][A-Z0-9-]*$/;

export function loadRuleSources() {
  const inventory = read(join(governance, 'v13-integration-inventory.md')).split(/^## /m);
  const scope = inventory.find(section => section.startsWith('Abgenommene Funktionen und Zielansichten'));
  const conflictSection = inventory.find(section => section.startsWith('Konflikte und offene Zuordnungen'));
  if (!scope || !conflictSection) throw new Error('Das Integrationsinventar enthält keine gültigen Quelltabellen.');
  const groups = new Set([...scope.matchAll(/^\| (I\d{2}) \|/gm)].map(match => match[1]));
  const conflicts = new Set([...conflictSection.matchAll(/^\| (C\d{2}) \|/gm)].map(match => match[1]));
  const references = new Set([
    ...[...read(join(governance, 'decision-log.md')).matchAll(/^## (D-\d{4})\b/gm)].map(match => match[1]),
    ...readdirSync(join(governance, 'checkpoints')).filter(name => /^CP-\d{4}\.md$/.test(name)).map(name => basename(name, '.md')),
  ]);
  const sections = read(join(here, 'ui.mjs')).match(/^const sections = \{[\s\S]+?\};/m)[0];
  const views = new Set([...sections.matchAll(/\b([a-z]+):\s*'/g)].map(match => match[1]));
  const tests = new Map(readdirSync(here).filter(name => /^[a-z-]+-regressions\.mjs$/.test(name)).map(file => [
    file, [...read(join(here, file)).matchAll(/^test\('([^'\r\n]+)'/gm)].map(match => match[1]),
  ]));
  return { groups, conflicts, references, views, tests };
}

export function validateRuleMap(map, sources) {
  const errors = [];
  if (map?.schema !== 'V13-RULE-MAP-1') return ['Unbekannte Regelregister-Version.'];
  const unique = (labels, label) => {
    if (new Set(labels).size !== labels.length) errors.push(label + ': doppelte Zuordnung.');
  };
  const requireRefs = (values, valid, label, required = true) => {
    const list = items(values);
    if (!Array.isArray(values) || required && !list.length) errors.push(label + ': Zuordnung fehlt.');
    unique(list, label);
    for (const id of list) {
      if (!valid.has(id)) errors.push(label + ': unbekannter Verweis ' + id + '.');
    }
    return list;
  };

  const testIds = new Set(Object.keys(map.tests ?? {}));
  const tests = Object.entries(map.tests ?? {});
  for (const [id, test] of tests) {
    if (!slug.test(id) || !test || !nonempty(test.name) ||
        sources.tests.get(test.file)?.filter(name => name === test.name).length !== 1) {
      errors.push('Test ' + id + ': Datei oder eindeutiger Testname fehlt.');
    }
  }
  unique(tests.map(([, test]) => test?.name), 'Testtitel');

  const rules = items(map.rules);
  unique(rules.map(rule => rule?.id), 'Regel-ID');
  const byId = new Map(rules.filter(Boolean).map(rule => [rule.id, rule]));
  const seenGroups = new Set();
  const usedTests = new Set();
  const perTopic = new Map();
  for (const rule of rules) {
    const label = 'Regel ' + rule?.id;
    if (!rule || !ruleId.test(rule.id) || !slug.test(rule.topic) || !scopes.has(rule.scope) ||
        !nonempty(rule.statement) || !['observed', 'partial', 'pending'].includes(rule.coverage) ||
        !['documented', 'unconfirmed', 'pending'].includes(rule.effective) ||
        (rule.coverage === 'pending') !== (rule.effective === 'pending')) {
      errors.push(label + ': ungültige Identität, Geltungsbereich oder Nachweisstatus.');
      continue;
    }
    for (const id of requireRefs(rule.inventory, sources.groups, label + ' Funktionsgruppe')) {
      if (rule.coverage !== 'pending') seenGroups.add(id);
    }
    requireRefs(rule.authority, sources.references, label + ' Entscheidungs- oder Belegquelle');
    requireRefs(rule.views, sources.views, label + ' Ansicht');
    const checks = requireRefs(rule.tests, testIds, label + ' Test', rule.coverage !== 'pending');
    if (rule.coverage === 'pending' && checks.length) errors.push(label + ': offene Regel darf keinen abgeschlossenen Test behaupten.');
    checks.forEach(id => usedTests.add(id));
    const previous = perTopic.get(rule.topic) ?? [];
    for (const other of previous) {
      if (other.scope === rule.scope || [other.scope, rule.scope].includes('shared')) {
        errors.push(label + ' und ' + other.id + ': widersprüchliche Geltungsbereiche für ' + rule.topic + '.');
      }
    }
    previous.push(rule);
    perTopic.set(rule.topic, previous);
  }
  for (const id of sources.groups) {
    if (!seenGroups.has(id)) errors.push('Funktionsgruppe ' + id + ': ohne nachgewiesene Regelzuordnung.');
  }
  for (const id of testIds) {
    if (!usedTests.has(id)) errors.push('Test ' + id + ': ohne Regelzuordnung.');
  }

  const conflicts = items(map.conflicts);
  const conflictIds = conflicts.map(conflict => conflict?.id);
  unique(conflictIds, 'Konflikt-ID');
  requireRefs(conflictIds, sources.conflicts, 'Konfliktregister');
  for (const id of sources.conflicts) {
    if (!conflictIds.includes(id)) errors.push('Konflikt ' + id + ': fehlt im Register.');
  }
  let reproduced = 0;
  for (const conflict of conflicts) {
    const label = 'Konflikt ' + conflict?.id;
    if (!conflict || !['reproduced', 'mapped', 'pending'].includes(conflict.status) || !nonempty(conflict.note)) {
      errors.push(label + ': Status oder Erklärung fehlt.');
      continue;
    }
    const historical = items(conflict.historical);
    const historicalIds = requireRefs(historical.map(item => item?.reference), sources.references, label + ' historische Quelle');
    if (historical.length < 2 || historical.some(item => !nonempty(item?.variant))) {
      errors.push(label + ': mindestens zwei historische Varianten mit Beleg und Beschreibung erforderlich.');
    }
    const linked = requireRefs(conflict.rules, byId, label + ' wirksame Regel').map(id => byId.get(id)).filter(Boolean);
    const permitted = new Set(linked.flatMap(rule => items(rule.tests)));
    const checks = requireRefs(conflict.tests, permitted, label + ' gewählter Test', conflict.status !== 'pending');
    if (conflict.status === 'reproduced') {
      reproduced++;
      for (const rule of linked) {
        const reused = items(rule.authority).filter(id => historicalIds.includes(id));
        if (reused.length) errors.push(label + ': historische Variante als wirksame Quelle übernommen: ' + reused.join(', ') + '.');
        if (rule.effective !== 'documented' || !items(rule.tests).some(id => checks.includes(id))) {
          errors.push(label + ': kein reproduzierender Test zu ' + rule.id + '.');
        }
      }
    }
  }
  if (reproduced < 6) errors.push('Weniger als sechs reproduzierte historische Konflikte zugeordnet.');
  return errors;
}

function runChecks(selected) {
  const literals = selected.map(test => test.name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'));
  const pattern = '^(?:' + literals.join('|') + ')$';
  const files = [...new Set(selected.map(test => join(here, test.file)))];
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern=' + pattern, ...files],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  if (result.error) throw result.error;
  const passed = [...result.stdout.matchAll(/^ok \d+ - (.+)\r?$/gm)]
    .map(match => match[1].trim()).filter(name => !/ # (?:SKIP|TODO)\b/i.test(name));
  const missing = selected.filter(test => passed.filter(name => test.name === name).length !== 1);
  if (result.status !== 0 || missing.length) {
    process.stderr.write(result.stdout + result.stderr);
    throw new Error('Zugeordnete Tests fehlen oder sind fehlgeschlagen: ' + missing.map(test => test.name).join(', '));
  }
}

function main() {
  const { values } = parseArgs({ options: {
    'map-only': { type: 'boolean' }, 'conflicts-only': { type: 'boolean' },
    rule: { type: 'string' },
  } });
  if (Number(Boolean(values['map-only'])) + Number(Boolean(values['conflicts-only'])) + Number(Boolean(values.rule)) > 1) {
    throw new Error('Bitte nur eine Prüfoption wählen.');
  }
  const map = JSON.parse(read(join(here, 'rule-map.json')));
  const sources = loadRuleSources();
  const errors = validateRuleMap(map, sources);
  if (errors.length) throw new Error(errors.join('\n'));
  if (values.rule) {
    const rule = map.rules.find(candidate => candidate.id === values.rule);
    if (!rule) throw new Error('Unbekannte Regel-ID: ' + values.rule);
    console.log(JSON.stringify({ ...rule, tests: rule.tests.map(id => ({ id, ...map.tests[id] })),
      conflicts: map.conflicts.filter(conflict => conflict.rules.includes(rule.id)) }, null, 2));
    return;
  }
  const reproduced = map.conflicts.filter(conflict => conflict.status === 'reproduced');
  const selectedIds = values['map-only'] ? [] : values['conflicts-only'] ?
    [...new Set(reproduced.flatMap(conflict => conflict.tests))] : Object.keys(map.tests);
  if (selectedIds.length) runChecks(selectedIds.map(id => map.tests[id]));
  console.log(JSON.stringify({ rules: map.rules.length, inventory: sources.groups.size,
    registeredTests: Object.keys(map.tests).length, passedTests: selectedIds.length,
    conflictCases: map.conflicts.map(({ id, status, tests, note }) => ({ id, status,
      executed: tests.length > 0 && tests.every(test => selectedIds.includes(test)), note })),
  }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
