import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url), 'utf8'));
if (!/^\/build-\d+\.\d+\/$/.test(manifest.entry)) throw new Error('Die Startadresse im Paket ist ungültig.');
const address = 'http://127.0.0.1:8414' + manifest.entry;
const expected = manifest.files[manifest.entry.slice(1) + 'index.html'];
const supervised = process.argv.includes('--supervised');

async function gameIsReady() {
  try {
    const response = await fetch(address, { redirect: 'error', signal: AbortSignal.timeout(1000) });
    if (!response.ok || response.headers.get('x-gruenderkurs-build') !== manifest.buildSha256) return false;
    return createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex') === expected;
  } catch {
    return false;
  }
}

async function openBrowser() {
  console.log('Gründerkurs startet im Browser. ' + address);
  const command = process.env.ComSpec || 'cmd.exe';
  await new Promise((resolve, reject) => {
    const opener = spawn(command, ['/d', '/c', 'start', '', address], { windowsHide: true });
    opener.once('error', reject);
    opener.once('exit', code => code === 0 ? resolve() : reject(new Error('Der Standardbrowser konnte nicht geöffnet werden.')));
  });
}

async function start() {
  if (await gameIsReady()) {
    await openBrowser();
    return;
  }
  const server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], {
    stdio: 'inherit',
    windowsHide: true,
  });
  let failure;
  server.once('error', error => { failure = error; });
  process.once('exit', () => server.kill());
  process.once('SIGINT', () => process.exit(0));
  if (supervised) {
    process.stdin.resume();
    process.stdin.once('end', () => process.exit(0));
  }
  for (let attempt = 0; attempt < 50; attempt++) {
    if (failure) throw failure;
    if (server.exitCode !== null) break;
    if (await gameIsReady()) {
      try {
        await openBrowser();
        console.log('Dieses Fenster beim Spielen geöffnet lassen. Zum Beenden Strg+C drücken.');
      } catch (error) {
        if (supervised) {
          server.kill();
          process.stdin.pause();
          throw error;
        }
        console.error(error.message + ' Öffne die oben genannte Adresse im Browser.');
      }
      return;
    }
    await delay(100);
  }
  server.kill();
  if (supervised) process.stdin.pause();
  throw new Error('Der lokale Spielserver konnte nicht gestartet werden. Falls ein älterer Gründerkurs-Start noch läuft, beende ihn und versuche es erneut.');
}

try {
  await start();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
