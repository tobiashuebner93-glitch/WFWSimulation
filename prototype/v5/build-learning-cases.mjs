import { readFileSync, writeFileSync } from 'node:fs';

const source = new URL('../../docs/learning/v5-first-learning-cases.md', import.meta.url);
const output = new URL('./learning-data.mjs', import.meta.url);
const plain = value => value.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('`', '');
const markdown = readFileSync(source, 'utf8');
const entries = markdown.split(/^## /m).slice(1).map(section => {
  const [, id, title] = /^([\w-]+) · (.+)/.exec(section);
  const [, evidence] = /^\*\*Spielbelege:\*\* (.+)/m.exec(section);
  const [, question] = /^\*\*Frage:\*\* (.+)/m.exec(section);
  const options = Array.from(section.matchAll(/^\| ([A-D]) \| (.*?) \| (.*?) \|\s*$/gm), ([, key, text, feedback]) =>
    ({ key, text: plain(text), feedback: plain(feedback) }));
  const keys = options.filter(option => option.feedback.startsWith('Richtig.'));
  const sources = [...new Set(Array.from(section.matchAll(/\((https:\/\/www\.gesetze-im-internet\.de\/[^)]+)\)/g), match => match[1]))];
  if (options.length !== 4 || keys.length !== 1 || !sources.length) throw new Error(`Unvollständiger Lernfall: ${id}`);
  return { id, title, evidence: plain(evidence), question: plain(question), options, correct: keys[0].key, sources };
});
if (entries.length !== 6) throw new Error('Sechs Lernfälle erforderlich.');
const data = `// Generated from docs/learning/v5-first-learning-cases.md.\nexport const learningCases = ${JSON.stringify(entries, null, 2)};\n`;
if (process.argv.includes('--write')) writeFileSync(output, data);
else if (readFileSync(output, 'utf8') !== data) throw new Error('Browser-Lernfälle entsprechen nicht den geprüften Quellen.');
