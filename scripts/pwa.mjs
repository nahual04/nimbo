// Tras «expo export»: prepara dist/ para funcionar sin conexión y en GitHub Pages.
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist', import.meta.url);
const raiz = decodeURIComponent(dist.pathname);
const archivos = readdirSync(raiz, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => relative(raiz, join(f.parentPath, f.name)))
  .filter((f) => !['sw.js', '404.html', '.nojekyll', 'metadata.json'].includes(f))
  // Las voces pesan mucho: cada teléfono guarda solo la que elige (public/voz/trabajador.js).
  .filter((f) => !/^voz\/.*\.(bin|wasm)$/.test(f))
  .sort();

const huella = createHash('sha256');
for (const f of archivos) huella.update(f).update(readFileSync(join(raiz, f)));
const urls = archivos.map((f) => '/nimbo/' + (f === 'index.html' ? '' : f.split('/').map(encodeURIComponent).join('/')));

const sw = join(raiz, 'sw.js');
writeFileSync(sw, readFileSync(sw, 'utf8')
  .replace('__VERSION__', huella.digest('hex').slice(0, 12))
  .replace('/*__ARCHIVOS__*/', urls.map((u) => JSON.stringify(u)).join(',')));
// GitHub Pages sirve 404.html en rutas como /nimbo/calendario: es la misma app.
copyFileSync(join(raiz, 'index.html'), join(raiz, '404.html'));
writeFileSync(join(raiz, '.nojekyll'), '');
console.log(`PWA lista: ${urls.length} archivos sin conexión`);
