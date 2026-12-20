import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const port = 8414;
const authority = host + ':' + port;
const entry = '/build-0.14/';
const packageRoot = resolve(process.argv[2] ?? dirname(fileURLToPath(import.meta.url)));
const webRoot = realpathSync(join(packageRoot, 'web'));
const manifest = JSON.parse(readFileSync(join(packageRoot, 'manifest.json'), 'utf8'));
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);

const assets = new Map();
for (const [name, digest] of Object.entries(manifest.files)) {
  const type = mime.get(extname(name));
  if (!type || !/^[\w.-]+(?:\/[\w.-]+)*$/.test(name) ||
      name.split('/').some(part => part === '.' || part === '..')) {
    throw new Error('Ungültiger Paketpfad: ' + name);
  }
  const file = realpathSync(join(webRoot, name));
  const path = relative(webRoot, file);
  if (!path || isAbsolute(path) || path === '..' || path.startsWith('..' + sep)) {
    throw new Error('Datei außerhalb des Betriebsverzeichnisses: ' + name);
  }
  const contents = readFileSync(file);
  if (createHash('sha256').update(contents).digest('hex') !== digest) {
    throw new Error('Prüfsumme der Betriebsdatei stimmt nicht: ' + name);
  }
  assets.set('/' + name, { type, contents });
}
const index = assets.get(entry + 'index.html');
if (!index) throw new Error('Einstieg fehlt im Paket.');
assets.set(entry, index);

const server = createServer((request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Gruenderkurs-Build', manifest.buildSha256);

  if (request.headers.host !== authority) {
    response.writeHead(400).end();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const path = request.url?.split('?', 1)[0];
  if (path === '/' || path === entry.slice(0, -1)) {
    response.writeHead(308, { Location: entry }).end();
    return;
  }
  const asset = assets.get(path);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': asset.type,
    'Content-Length': asset.contents.length,
  }).end(request.method === 'HEAD' ? undefined : asset.contents);
});

server.listen(port, host, () => {
  console.log('Interner Testbuild ' + manifest.version + ' · http://' + authority + entry);
});
