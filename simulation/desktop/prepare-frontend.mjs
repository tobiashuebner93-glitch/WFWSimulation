import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const desktopRoot = path.dirname(fileURLToPath(import.meta.url));
const prototypeRoot = path.dirname(desktopRoot);
const outputRoot = path.join(desktopRoot, 'dist');
const entry = 'economy/run.js';
const sources = new Map();
const importPattern = /\b(?:from\s*|import\s*)(['"])([^'"]+)\1/g;

function collect(relativeFile) {
  if (sources.has(relativeFile)) return;
  const absoluteFile = path.resolve(prototypeRoot, relativeFile);
  if (!absoluteFile.startsWith(`${prototypeRoot}${path.sep}`) || !fs.existsSync(absoluteFile)) {
    throw new Error(`V3 runtime dependency missing or outside simulation/: ${relativeFile}`);
  }
  const source = fs.readFileSync(absoluteFile, 'utf8');
  sources.set(relativeFile, source);
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[2];
    if (!specifier.startsWith('.')) throw new Error(`External runtime dependency is not bundled: ${relativeFile} -> ${specifier}`);
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relativeFile), specifier));
    collect(resolved);
  }
}

collect(entry);
fs.rmSync(outputRoot, { recursive: true, force: true });
fs.mkdirSync(path.join(outputRoot, 'economy'), { recursive: true });
for (const [relativeFile, source] of sources) {
  const destination = path.join(outputRoot, relativeFile);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, source);
}
for (const relativeFile of ['economy/run.html', 'economy/run.css']) {
  const sourceFile = path.join(prototypeRoot, relativeFile);
  if (!fs.existsSync(sourceFile)) throw new Error(`V3 entry asset missing: ${relativeFile}`);
  const destination = path.join(outputRoot, relativeFile);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(sourceFile, destination);
}
console.log(`Prepared V3 Tauri frontend: ${sources.size} modules + run.html + run.css`);
