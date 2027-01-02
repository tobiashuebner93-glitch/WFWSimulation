// Read-only inventory for M7. Run with Node from any directory.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '../../..');
const read = path => readFileSync(join(root, path));
const digest = data => createHash('sha256').update(data).digest('hex');
const hash = path => digest(read(path));
const dir = 'docs/agent-system/skill-review';
const index = dir + '/M7-Analyseindex.json';
const report = dir + '/M7-Entscheidung.pdf';
if (![index, report].every(file => existsSync(join(root, file)))) {
  console.error('M7: Lokale Analysebasis fehlt. Vollständige Prüfung ausgesetzt. Siehe M7.md.');
  process.exitCode = 1;
} else {
  run();
}

function run() {
  const baseline = JSON.parse(read(index));
  const path = process.argv.slice(2).find(arg => arg !== '--summary');
  const previous = path ? JSON.parse(read(path)) : null;
  const indexHash = hash(index);
  if (indexHash !== '9dd356c005e9a65cef10a4ac94f35b0045fdbff1c1f1457cf895f361fe24f006' ||
      hash(report) !== '3f4985d17e73dae1f303bd50a794ae449ca625a735056ff6589219a84b6a72ed') {
    throw Error('M7-Original verändert. Vor Wiederverwendung Herkunft prüfen.');
  }
  if (previous && previous.indexHash !== indexHash) throw Error('Falsche Indexbasis');
  const base = Object.fromEntries(baseline.Extraktionen.map(row => [row.Quelle, row.SHA256]));
  if (Object.keys(base).length !== baseline.Inventar.length || baseline.Inventar.some(path => !base[path])) {
    throw Error('Index und Inventar widersprechen sich.');
  }
  const prior = previous?.inventory ?? base;
  const paths = (folder, pattern) => readdirSync(join(root, folder))
    .filter(name => pattern.test(name)).sort().map(name => folder + '/' + name);
  const sources = paths('docs/agent-system/checkpoints', /^M?CP-\d+\.md$/);
  const skills = readdirSync(join(root, '.agents/skills'), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => '.agents/skills/' + entry.name + '/SKILL.md');
  const rules = ['AGENTS.md', ...paths('agents', /\.md$/), ...skills];
  const inventory = Object.fromEntries(sources.map(path => [path, hash(path)]));
  const controls = Object.fromEntries(rules.map(path => [path, hash(path)]));
  const priorControls = previous?.controls ?? baseline.Regelquellen;
  const changed = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
  const ruleChanges = changed(priorControls, controls);
  const removed = Object.keys(prior).filter(path => !inventory[path]);
  const added = sources.filter(path => !prior[path]);
  const modified = sources.filter(path => prior[path] && prior[path] !== inventory[path]);
  const reports = [report, ...paths(dir, /^Retro-\d+\.md$/)];
  const proposals = baseline.Muster.filter(row => ['M7-01', 'M7-02', 'M7-03'].includes(row.ID));
  const reread = new Set([...added, ...modified]);
  for (const item of proposals) {
    for (const ref of item.Belege) {
      const [id, line] = ref.split(':');
      const path = 'docs/agent-system/checkpoints/' + id + '.md';
      if (!inventory[path]) throw Error('Fehlender Entscheidungsbeleg ' + ref);
      if (inventory[path] !== base[path] || !read(path).toString().split(/\r?\n/)[line - 1]?.trim()) {
        reread.add(path);
      }
    }
  }
  const recheckRules = Boolean(previous && previous.methodHash !== hash(dir + '/delta.mjs'));
  const reportHashes = Object.fromEntries(reports.map(path => [path, hash(path)]));
  const reportChanges = changed(previous?.reports ?? {}, reportHashes);
  const original = new Set([...reread, ...sources.filter(path => inventory[path] !== base[path])]);
  const pending = [...original].filter(path => !previous?.reviewed?.[path] ||
    previous.reviewed[path] !== inventory[path]);
  const result = {
    indexHash, methodHash: hash(dir + '/delta.mjs'), inventory, controls, ruleChanges,
    reports: reportHashes, reportChanges, skills, proposals, added, modified, removed, reread: [...reread],
    pending, recheckRules,
    unchanged: sources.length - added.length - modified.length
  };
  if (process.argv.includes('--summary')) {
    const { inventory, controls, proposals, ...summary } = result;
    console.log(JSON.stringify({ ...summary, proposals: proposals.map(p => p.ID) }, null, 2));
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
}
