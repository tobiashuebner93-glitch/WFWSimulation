import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';

const [, , packageDirectory, ...extra] = process.argv;
if (!packageDirectory || extra.length) throw new Error('Aufruf: node build-mobile-start.mjs <Mobil-Paketordner>');
const root = resolve(packageDirectory);
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const asset = name => {
  const bytes = readFileSync(join(root, 'web', name));
  const expected = manifest.files[name];
  if (!expected || createHash('sha256').update(bytes).digest('hex') !== expected) {
    throw new Error('Webdatei fehlt oder wurde verändert: ' + name);
  }
  return bytes.toString('utf8');
};
const entry = manifest.entry.slice(1);
let html = asset(entry + 'index.html');
const moduleLinks = /^\s*(?:import|export)\s*(?:[^;'\"]*?\bfrom\s*)?(['\"])([^'\"\r\n]+)\1/gm;
const modules = Object.entries(manifest.files)
  .filter(([name]) => /\.(?:mjs|js)$/.test(name))
  .map(([name]) => {
    const source = asset(name).replace(moduleLinks,
      (whole, quote, specifier) => {
        if (!specifier.startsWith('./') && !specifier.startsWith('../')) return whole;
        const target = posix.normalize(posix.join(posix.dirname(name), specifier));
        if (!Object.hasOwn(manifest.files, target)) throw new Error('Modul fehlt: ' + target);
        return whole.replace(quote + specifier + quote, quote + 'gruenderkurs/' + target + quote);
      });
    return ['gruenderkurs/' + name, source];
  });
const css = asset(entry + 'menu.css') + '\n' + asset('accounting/run.css');
const icon = 'data:image/svg+xml;base64,' + Buffer.from(asset(entry + 'icon.svg')).toString('base64');
html = html.replace(/<link rel="stylesheet" href="[^\"]+">\s*/g, '');
html = html.replace(/<link rel="icon"[^>]+>/, `<link rel="icon" type="image/svg+xml" href="${icon}">`);
html = html.replaceAll('src="./icon.svg"', `src="${icon}"`);
html = html.replace('</head>', `<style>\n${css}\n</style>\n</head>`);
const sources = JSON.stringify(Object.fromEntries(modules)).replaceAll('<', '\\u003c');
const main = 'gruenderkurs/' + entry + 'main.mjs';
const loader = `<script type="application/json" id="gameModules">${sources}</script>
<script>
(async () => {
  try {
    const sources = JSON.parse(document.getElementById('gameModules').textContent);
    const imports = Object.fromEntries(Object.entries(sources).map(([name, source]) =>
      [name, URL.createObjectURL(new Blob([source], {type:'text/javascript'}))]));
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({imports});
    document.head.append(map);
    await import(imports[${JSON.stringify(main)}]);
  } catch (error) {
    document.getElementById('menuStatus').textContent = 'Das Spiel konnte nicht geöffnet werden: ' + (error?.message || String(error));
    console.error(error);
  }
})();
</script>`;
html = html.replace(`<script type="module" src="./main.mjs"></script>`, loader);
if (!html.includes(loader)) throw new Error('Der Spieleinstieg wurde nicht eingebettet.');
const file = join(root, '00-GRUENDERKURS-STARTEN.html');
writeFileSync(file, html, {flag: 'wx'});
console.log(JSON.stringify({version: manifest.version, file, modules: modules.length,
  sha256: createHash('sha256').update(html).digest('hex')}));
