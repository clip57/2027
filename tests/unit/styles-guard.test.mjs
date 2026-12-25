// T1 (audyt 10.11.2026): strażnik stylów — warstwa `instrument` tylko na tokenach, starsza warstwa `legacy` nie rośnie (nowe reguły tylko
// w instrument.css — D-114), żadnych reguł dla klas, których nie tworzy kod ani dane (martwy CSS nie wraca po porządkach).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const noComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const LEGACY = { 'src/ui/styles.css': 908, 'src/ui/system.css': 877, 'src/ui/precision.css': 447 };   // liczba linii po porządkach T1 (22.11.2026)

for (const file of ['src/ui/instrument.css', 'src/ui/horyzont.css', 'src/ui/horyzont-dzis.css', 'src/ui/horyzont-moduly.css', 'src/ui/horyzont-trening.css', 'src/ui/horyzont-dieta.css', 'src/ui/horyzont-czas.css', 'src/ui/horyzont-system.css', 'src/ui/horyzont-wiedza.css', 'src/ui/horyzont-dane.css']) test(`T1: ${file.slice(7)} — kolory wyłącznie z tokenów (bez #hex, rgb(), hsl(), oklch() wpisanych w regułę)`, () => {
  const css = noComments(read(file));
  const hits = [...css.matchAll(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/gi)].map(m => m[0]);
  assert.deepEqual(hits, [], 'kolor poza tokens.css');
});

for (const file of ['src/ui/instrument.css', 'src/ui/horyzont.css', 'src/ui/horyzont-dzis.css', 'src/ui/horyzont-moduly.css', 'src/ui/horyzont-trening.css', 'src/ui/horyzont-dieta.css', 'src/ui/horyzont-czas.css', 'src/ui/horyzont-system.css', 'src/ui/horyzont-wiedza.css', 'src/ui/horyzont-dane.css']) test(`T1: ${file.slice(7)} — rozmiar pisma z tokenów (wyjątek: tekst w SVG w jednostkach rysunku)`, () => {
  const SVG_TEXT = ['.dl-lab text', '.ch-scrub-t'];   // <text> w SVG tarczy i wykresu — jednostki układu współrzędnych rysunku
  const css = noComments(read(file));
  const bad = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    for (const d of body.matchAll(/font-size\s*:\s*([^;]+)/g)) {
      const v = d[1].trim();
      if (/^(var\(|inherit|clamp\(|calc\(var|[\d.]+(em|%)$)/.test(v) || SVG_TEXT.some(s => sel.includes(s))) continue;
      bad.push(`${sel} → ${v}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('T1: starsza warstwa stylów (legacy) nie rośnie — nowe reguły tylko w instrument.css (D-114)', () => {
  for (const [f, max] of Object.entries(LEGACY)) {
    const n = read(f).split('\n').length - 1;
    assert.ok(n <= max, `${f}: ${n} linii (limit ${max}) — przenieś regułę do src/ui/instrument.css`);
  }
});

test('T1: każda klasa z arkuszy jest tworzona przez kod lub dane (bez martwego CSS)', () => {
  const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const code = walk('src').filter(f => (/\.(js|html|json)$/.test(f)) && !f.endsWith('icons.js')).map(read).join('\n');
  const dyn = new Set([...code.matchAll(/([a-z][a-z0-9-]*-)\$\{/g)].map(m => m[1]));   // klasy składane w szablonach (`mw-p-${…}`)
  const used = c => new RegExp(`(?<![\\w-])${c.replace(/[-]/g, '\\-')}(?![\\w-])`).test(code) || [...dyn].some(p => c.startsWith(p));
  for (const f of ['src/ui/styles.css', 'src/ui/system.css', 'src/ui/precision.css', 'src/ui/instrument.css', 'src/ui/horyzont.css', 'src/ui/horyzont-dzis.css', 'src/ui/horyzont-moduly.css', 'src/ui/horyzont-trening.css', 'src/ui/horyzont-dieta.css', 'src/ui/horyzont-czas.css', 'src/ui/horyzont-system.css', 'src/ui/horyzont-wiedza.css', 'src/ui/horyzont-dane.css']) {
    const classes = new Set([...noComments(read(f)).replace(/url\([^)]*\)/g, '').matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
    const dead = [...classes].filter(c => !used(c));
    assert.deepEqual(dead, [], `${f}: klasy bez użycia w kodzie i danych`);
  }
});

test('D-125: horyzont.css działa wyłącznie z data-look="horyzont", bez animacji nieskończonych i bez zmian rozmieszczenia', () => {
  const css = noComments(read('src/ui/horyzont.css')); let depth = 0, start = 0; const top = [];
  for (let i = 0; i < css.length; i++) { if (css[i] === '{') { if (!depth++) top.push(css.slice(start, i).trim()); } else if (css[i] === '}' && !--depth) start = i + 1; }
  assert.deepEqual(top.filter(s => s !== ':root[data-look="horyzont"]' && !s.startsWith('@media print')), []);
  const print = css.slice(css.indexOf('@media print')); for (const m of print.matchAll(/([^{}]+)::(?:before|after)/g)) assert.ok(m[1].includes(':root[data-look="horyzont"]'), m[1]);
  assert.ok(!/infinite|@keyframes/.test(css)); assert.ok(!/\b(display|order|flex-direction|grid-template[\w-]*|grid-area|float)\s*:/.test(css), 'etap 1 nie zmienia układu');
});

for (const file of ['src/ui/horyzont-dzis.css', 'src/ui/horyzont-moduly.css', 'src/ui/horyzont-trening.css', 'src/ui/horyzont-dieta.css', 'src/ui/horyzont-czas.css', 'src/ui/horyzont-system.css', 'src/ui/horyzont-wiedza.css', 'src/ui/horyzont-dane.css']) test(`D-126, D-128: ${file.slice(7)} (układ widoków „Horyzontu”) działa wyłącznie z data-look="horyzont" i bez animacji nieskończonych`, () => {
  const css = noComments(read(file)); let depth = 0, start = 0; const top = [];
  for (let i = 0; i < css.length; i++) { if (css[i] === '{') { if (!depth++) top.push([css.slice(start, i).trim(), i]); } else if (css[i] === '}' && !--depth) { top.at(-1).push(i); start = i + 1; } }
  assert.equal(depth, 0, 'niedomknięty nawias');
  for (const [sel, a, b] of top) {
    if (sel === ':root[data-look="horyzont"]') continue;
    assert.ok(sel.startsWith('@media'), sel);
    for (const m of css.slice(a + 1, b).matchAll(/([^{}]+)\{/g)) assert.ok(m[1].trim().startsWith(':root[data-look="horyzont"]') || /^\s*@/.test(m[1]), `${sel}: ${m[1].trim()}`);
  }
  assert.ok(!/infinite|@keyframes/.test(css));
});

// D-131: dwa ekrany z tą samą nazwą klasy psuły się nawzajem (`.hz-wt` Trening/„Więcej”, `.hz-pd` „Dziś”/Pielęgnacja). Klasa otwierająca regułę w dwóch arkuszach
// „Horyzontu” musi być wspólna celowo — wtedy dopisz ją tutaj; inaczej zmień nazwę.
test('D-131: klasa „Horyzontu” opisana w dwóch arkuszach tylko z listy wspólnych', () => {
  const SHARED = new Set('arc-n fx-e fx-g fx-n fx-u line mh mh-f mp mw num-in pb row sc scene scn sets sj tab tabs tile view wk zp'.split(' ').map(x => `hz-${x}`)), own = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'src/ui')).filter(f => /^horyzont.*\.css$/.test(f))) for (const [, sel] of noComments(read(`src/ui/${f}`)).matchAll(/(?:^|[{};])\s*([^{};@]+)\{/g))
    for (const part of sel.split(/,(?![^()]*\))/)) { const c = part.match(/^\s*(?::root\[[^\]]*\]\s*)?\.(hz-[a-z0-9-]+)/)?.[1]; if (c) own.set(c, (own.get(c) || new Set()).add(f)); }
  assert.ok(own.size > 150); assert.deepEqual([...own].filter(([c, s]) => s.size > 1 && !SHARED.has(c)).map(([c, s]) => `${c}: ${[...s].join(', ')}`), []);
});

// D-131: klasa opisana tylko w jednym arkuszu obszaru, a użyta przez moduł z innego — `.hz-tmr` było termometrem (Bezpieczeństwo) i czasem treningu, więc czas treningu dostał tło termometru.
// Celowe użycie części z innego obszaru dopisz do listy; inaczej zmień nazwę.
test('D-131: moduł używa klas swojego obszaru albo wspólnych celowo', () => {
  const AREA = { trening: /^trening/, dieta: /^(dieta|zapasy|suplementy|mealprep)/, czas: /^(dzis|stojak)/, system: /^(kalendarz|pielegnacja|wiecej|settings)/, wiedza: /^(bezpieczenstwo|rekompozycja|wiedza)/, dane: /^dane/ };
  const REUSED = new Set('cook curtain fh fx-c fx-gr fx-p fx-pt fx-tw lk mh-b mp mp-l mw nota rg-l side2 tab tab-o warn wt-d'.split(' ').map(x => `hz-${x}`)), own = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, 'src/ui')).filter(f => /^horyzont.*\.css$/.test(f))) for (const [, c] of noComments(read(`src/ui/${f}`)).matchAll(/\.(hz-[a-z0-9-]+)/g)) own.set(c, (own.get(c) || new Set()).add(f.replace(/^horyzont-?|\.css$/g, '')));
  const js = ['src/modules', 'src/ui'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => [f, read(`${d}/${f}`)])), bad = [];
  for (const [c, a] of own) if (!REUSED.has(c) && [...a].every(x => AREA[x])) for (const [f, t] of js) if (new RegExp(`(?<![\\w-])${c}(?![\\w-])`).test(t) && ![...a].some(x => AREA[x].test(f))) bad.push(`${c} (${[...a].join(', ')}): ${f}`);
  assert.ok(own.size > 200); assert.deepEqual(bad, []);
});
