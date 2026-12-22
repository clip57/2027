// Budowa prototypu „Horyzont 2027” z repozytorium: node docs/horyzont/prototyp/build.mjs [katalog wyjściowy]
// Wynik (domyślnie dist/prototyp/, poza repozytorium) to statyczna strona: python3 -m http.server -d dist/prototyp 8092
// Kod #app/… to katalog src/ aplikacji (te same dane planu i obliczenia), kroje pisma z public/fonts.
// Uwaga: `npm run build` czyści cały dist/, więc prototyp trzeba potem zbudować ponownie.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const TU = fileURLToPath(new URL('.', import.meta.url)), REPO = resolve(TU, '../../..'), OUT = resolve(process.argv[2] || resolve(REPO, 'dist/prototyp'));
mkdirSync(OUT, { recursive: true });
await build({ entryPoints: [resolve(TU, 'src/main.js')], outfile: resolve(OUT, 'app.js'), bundle: true, format: 'esm', target: ['es2022', 'safari17'], minify: true, charset: 'utf8',
  alias: { '#app': resolve(REPO, 'src') }, define: { __LOCAL_API__: 'false' }, logLevel: 'warning' });
await build({ entryPoints: [resolve(TU, 'style/arkusz.css')], outfile: resolve(OUT, 'app.css'), bundle: true, minify: true, external: ['*.woff2', '*.png'], logLevel: 'warning' });
cpSync(resolve(TU, 'index.html'), resolve(OUT, 'index.html'));
cpSync(resolve(TU, 'style/ziarno.png'), resolve(OUT, 'ziarno.png'));
for (const f of ['horyzont-latin.woff2', 'horyzont-latin-pl.woff2', 'OFL-MonaSans.txt']) cpSync(resolve(REPO, 'public/fonts', f), resolve(OUT, f));
for (const f of ['app.js', 'app.css']) { const p = resolve(OUT, f); console.log(f, Math.round(statSync(p).size / 1024), 'KB, gzip', Math.round(gzipSync(readFileSync(p)).length / 1024), 'KB'); }
