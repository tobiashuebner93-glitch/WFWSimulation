import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildVersion } from './version.mjs';

const sourceRoot = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const entry = 'app/index.html';
const required = ['app/main.mjs', 'app/menu.css', 'app/icon.svg',
  'app/version.mjs', 'accounting/run.css'];
const extensions = new Set(['.html', '.css', '.js', '.mjs', '.svg']);
const moduleLinks = /^\s*(?:import|export)\s*(?:[^;'"]*?\bfrom\s*)?(['"])([^'"\r\n]+)\1/gm;
const sha256 = value => createHash('sha256').update(value).digest('hex');
// Keep artifact hashes independent of Git's checkout line endings.
const readSource = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const files = new Map();

function within(root, path) {
  const name = relative(root, path);
  return name !== '' && !isAbsolute(name) && name !== '..' && !name.startsWith('..' + sep);
}

function visit(name) {
  if (files.has(name)) return;
  const source = join(sourceRoot, name);
  const type = extname(name);
  if (!extensions.has(type) || !within(sourceRoot, source) ||
      !within(sourceRoot, realpathSync(source)) || !statSync(source).isFile()) {
    throw new Error('Ungültige Betriebsdatei: ' + name);
  }
  const content = readSource(source);
  files.set(name, content);

  function dependency(specifier, module = false) {
    if (!/^(?:[\w.-]+\/)*[\w.-]+$/.test(specifier) ||
        (module && !specifier.startsWith('./') && !specifier.startsWith('../'))) {
      throw new Error('Ungültige Abhängigkeit in ' + name + ': ' + specifier);
    }
    const target = resolve(dirname(source), specifier);
    if (!within(sourceRoot, target)) throw new Error('Abhängigkeit außerhalb von simulation: ' + specifier);
    visit(relative(sourceRoot, target).split(sep).join('/'));
  }

  if (type === '.html') {
    const markup = content.replace(/<!--[\s\S]*?-->/g, '');
    for (const [tag, attribute] of [['script', 'src'], ['link', 'href'], ['img', 'src']]) {
      const tags = new RegExp('<' + tag + '\\b[^>]*>', 'gi');
      const link = new RegExp('\\s' + attribute + '\\s*=\\s*(?:"([^"]+)"|\'([^\']+)\'|([^\\s>]+))', 'i');
      for (const [element] of markup.matchAll(tags)) {
        const match = element.match(link);
        if (match) dependency(match[1] ?? match[2] ?? match[3]);
      }
    }
  } else if (type === '.js' || type === '.mjs') {
    for (const match of content.matchAll(moduleLinks)) dependency(match[2], true);
  } else if (type === '.css') {
    const styles = content.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of styles.matchAll(/@import\s+(['"])([^'"]+)\1|\burl\(\s*(?:(['"])(.*?)\3|([^\s)]+))\s*\)/gi)) {
      const target = match[2] ?? match[4] ?? match[5];
      if (!target.startsWith('#') && !target.startsWith('data:')) dependency(target);
    }
  }
}

const [, , output, ...extras] = process.argv;
if (!output || extras.length) {
  throw new Error('Aufruf: node simulation/app/build.mjs <neues Ausgabeverzeichnis>');
}
const destination = resolve(output);
const realParent = realpathSync(dirname(destination));
if (realParent === sourceRoot || within(sourceRoot, realParent)) {
  throw new Error('Das Ausgabeverzeichnis muss außerhalb von simulation liegen.');
}

visit(entry);
for (const name of required) {
  if (!files.has(name)) throw new Error('Betriebsdatei ist vom Einstieg nicht erreichbar: ' + name);
}
const outputPath = name => name.startsWith('app/') ? 'build-0.14/' + name.slice(4) : name;
const names = [...files.keys()].sort((a, b) => outputPath(a) < outputPath(b) ? -1 : 1);
function outputContent(name) {
  const content = files.get(name);
  if (!['.js', '.mjs'].includes(extname(name))) return content;
  return content.replace(moduleLinks, (statement, quote, specifier) => {
    const target = posix.normalize(posix.join(posix.dirname(name), specifier));
    const emitted = posix.relative(posix.dirname(outputPath(name)), outputPath(target));
    const updated = emitted.startsWith('.') ? emitted : './' + emitted;
    return statement.replace(quote + specifier + quote, quote + updated + quote);
  });
}
const emittedFiles = new Map(names.map(name => [outputPath(name), outputContent(name)]));
const launcher = readSource(new URL('./serve.mjs', import.meta.url));
const manifest = {
  version: buildVersion,
  entry: '/build-0.14/',
  webRoot: 'web',
  launcher: { name: 'serve.mjs', sha256: sha256(launcher) },
  files: Object.fromEntries([...emittedFiles].map(([name, content]) => [name, sha256(content)])),
};
manifest.buildSha256 = sha256(JSON.stringify(manifest));

// Exclusively create a fresh root so a repeat build cannot overwrite any files.
mkdirSync(destination);
for (const name of names) {
  const file = join(destination, manifest.webRoot, outputPath(name));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, emittedFiles.get(outputPath(name)), { flag: 'wx' });
}
writeFileSync(join(destination, 'serve.mjs'), launcher, { flag: 'wx' });
for (const name of ['Gründerkurs starten.cmd', 'start-windows.mjs', 'START.md']) {
  const bytes = readFileSync(new URL('./' + name, import.meta.url));
  writeFileSync(join(destination, name), bytes, { flag: 'wx' });
}
writeFileSync(join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ version: buildVersion, files: names.length, buildSha256: manifest.buildSha256 }));
