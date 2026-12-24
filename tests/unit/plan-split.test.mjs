// U6 (audyt 23.10.2026): plany nauki w pakiecie aplikacji bez pól nieużywanych, zadania bloków MPW wczytywane osobno.
// Strażnik: usuwane pola nie mogą być używane w kodzie aplikacji (w przeglądarce ich nie ma, w Node — są, więc inne testy by tego nie wykryły).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DROP, LAZY, PLAN_IDS, corePlan, lazyPart, unpackPart, taskParts } from '../../src/core/plan-split.js';
import { planTasks, loadPlanTasks } from '../../src/core/plan-tasks.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const raw = id => JSON.parse(fs.readFileSync(path.join(ROOT, `src/data/${id}.json`), 'utf8'));
const OWN = ['src/core/plan-split.js', 'src/core/plan-tasks.js', 'src/core/plan-tasks.web.js'];
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(path.join(ROOT, d))) {
    const p = path.join(d, f);
    if (fs.statSync(path.join(ROOT, p)).isDirectory()) { if (f !== 'data') walk(p); } else if (p.endsWith('.js') && !OWN.includes(p)) files.push(p);
  }
})('src');
const code = files.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);
// użycie pola: `.pole`, `['pole']`, `'pole'`, klucz `pole:` albo `{ pole }` / `, pole,` w destrukturyzacji
// D-132: nazwy pól, które są też zwykłymi słowami („pytania”, „zadania”, „material”) — tylko odczyt pola: `.pole`, `['pole']` i destrukturyzacja
const WORDS = ['pytania', 'zadania', 'material'];
const uses = f => WORDS.includes(f) ? new RegExp(`\\.${f}\\b|\\[['"\`]${f}['"\`]\\]|\\{[^{}()'"\`]*\\b${f}\\b[^{}()'"\`]*\\}\\s*=`) : new RegExp(`\\.${f}\\b|\\[['"\`]${f}['"\`]\\]|['"\`]${f}['"\`]|\\b${f}\\s*:|[{,]\\s*${f}\\s*[,}=]`);

test('U6: pola usuwane z pakietu i zadania bloków nie są używane w kodzie aplikacji (poza plan-split / plan-tasks)', () => {
  assert.ok(files.length > 50);
  for (const id of PLAN_IDS) {
    for (const f of [...DROP[id].plan, ...DROP[id].block, ...(LAZY[id] || [])]) {
      const hit = code.filter(([, t]) => uses(f).test(t)).map(([p]) => p);
      assert.deepEqual(hit, [], `${id}.${f} użyte w: ${hit.join(', ')} — usuń pole z DROP/LAZY albo czytaj je inaczej`);
    }
  }
});

test('U6: plan w pakiecie = pełny plan bez usuwanych pól (pozostałe pola i kolejność bloków bez zmian); dane źródłowe nienaruszone', () => {
  for (const id of PLAN_IDS) {
    const full = raw(id), before = JSON.stringify(full), core = corePlan(id, full);
    assert.equal(JSON.stringify(full), before, 'corePlan nie zmienia danych wejściowych');
    const gone = new Set([...DROP[id].block, ...(LAZY[id] || [])]);
    assert.equal(core.D.bloki.length, full.D.bloki.length);
    full.D.bloki.forEach((b, i) => {
      const exp = Object.fromEntries(Object.entries(b).filter(([k]) => !gone.has(k)));
      assert.deepEqual(core.D.bloki[i], exp, `${id} nr ${b.nr}`);
    });
    for (const k of Object.keys(full.D)) if (k !== 'bloki') assert.equal(k in core.D, !DROP[id].plan.includes(k), `${id}.D.${k}`);
    for (const k of DROP[id].plan) assert.ok(k in full.D, `${id}.D.${k} — pole z listy DROP istnieje w planie (lista aktualna)`);
    for (const k of DROP[id].block) assert.ok(full.D.bloki.some(b => k in b), `${id}: pole bloku ${k} istnieje w planie (lista aktualna)`);
    assert.deepEqual([core.exam, core.schema], [full.exam, full.schema]);
    assert.ok(JSON.stringify(core).length < before.length * (id === 'cfa' ? 0.45 : 0.7), `${id}: pakiet mniejszy`);
  }
  // R2 korzysta z wersji planu (D-116: plan CFA 2027 bez poprzedniej wersji — previousVersion null) — musi zostać w pakiecie
  const c = corePlan('cfa', raw('cfa')).D;
  assert.ok(c.version && 'previousVersion' in c && c.previousVersion === null);
  assert.ok(c.mockCFA && 'mockSessions' in c && 'nightRecall' in c && c.cfa.length === 10 && c.stat && c.etapy?.length, 'dane widoku CFA i resolvera w pakiecie');
  // D-123: widoki „Plan” liczą etapy z pola bloku `etap` — zostaje w pakiecie obu planów
  for (const id of PLAN_IDS) assert.ok(corePlan(id, raw(id)).D.bloki.every(b => b.etap), `${id}: etap bloku w pakiecie`);
});

test('U6, D-116, D-123: zadania bloków MPW i CFA (z wskazówką, kryterium, pytaniem kontrolnym i odsyłaczami) — osobne części, ten sam interfejs w Node i w przeglądarce', async () => {
  for (const id of PLAN_IDS) {
    const full = raw(id), part = lazyPart(id, full);
    assert.deepEqual([part.plan, part.fields, part.version], [id, LAZY[id], full.D.version]);
    assert.ok(LAZY[id].includes('zadania') && LAZY[id].includes('odsylacze_do_materialow'));
    const withAny = full.D.bloki.filter(b => LAZY[id].some(f => b[f]));
    assert.equal(Object.keys(part.values).length, withAny.length);
    assert.equal(withAny.length, full.D.bloki.length, `${id}: każdy blok ma zadania`);
    // D-132: poza lekturą `material` powtarza źródło albo listę pytań, a zero minut egzaminacyjnych to brak wartości — bez zapisu
    const skipped = (b, f) => (f === 'material' && b.tryb !== 'LEKTURA') || (f === 'minuty_egzaminacyjne' && b[f] === '0');
    // D-123: odsyłacze ze słownikiem adresów („@n”) — po `unpackPart` (także po zapisie do JSON) wartości jak w pliku planu
    const values = unpackPart(JSON.parse(JSON.stringify(part)));
    for (const b of full.D.bloki) for (const f of LAZY[id]) assert.equal(values[b.nr][f], skipped(b, f) ? undefined : b[f] || undefined, `${id} nr ${b.nr} ${f}`);
    assert.ok(part.files.length > 0 && Object.values(part.values).every(v => !v.odsylacze_do_materialow || !/ → (\.\/|https?:)/.test(v.odsylacze_do_materialow)), `${id}: adresy tylko w słowniku`);
    assert.ok(JSON.stringify(part).length < JSON.stringify(values).length * 0.8, `${id}: słownik zmniejsza część osobną`);
    // D-132: listy pytań i „Co czytasz” to teksty własne każdego bloku, więc słowniki dają mniej niż przy planach D-123 (było 0,6)
    // teksty wskazówek i kryteriów (kilkanaście wzorów na setki bloków) — tylko w słowniku `texts`, przy bloku numer
    assert.ok(part.texts.length > 0 && Object.values(part.values).every(v => ['wskazowka', 'kryterium_ukonczenia', 'pytanie_kontrolne'].every(f => v[f] == null || Number.isInteger(v[f]))), `${id}: wspólne teksty w słowniku`);
    assert.ok(JSON.stringify(part).length < JSON.stringify(values).length * 0.7, `${id}: słowniki zmniejszają część osobną`);
    assert.deepEqual(await loadPlanTasks(id), values);
    assert.deepEqual(planTasks(id), values);
  }
  // wersja przeglądarkowa: identyczne nazwy eksportów
  const web = fs.readFileSync(path.join(ROOT, 'src/core/plan-tasks.web.js'), 'utf8');
  assert.match(web, /export const planTasks = /);
  assert.match(web, /export function loadPlanTasks\(/);
});

test('D-123: części „Zadań bloku” — kolejność stała, odsyłacze https jako odnośniki, pliki użytkownika jako etykiety', () => {
  const parts = taskParts({ odsylacze_do_materialow: 'A → https://example.org/a.pdf | B / 18 → ./Kat%20X/plik%201.pdf#page=18 | C → javascript:alert(1)', zadania: 'Z', wskazowka: 'W' });
  assert.deepEqual(parts.map(p => p.label), ['', 'Wskazówka', 'Materiały']);
  assert.equal(parts[0].text, 'Z');
  assert.deepEqual(parts[2].links, [{ label: 'A', href: 'https://example.org/a.pdf', title: 'https://example.org/a.pdf' },
    { label: 'B / 18', href: null, title: 'Kat X/plik 1.pdf — s. PDF 18' }, { label: 'C', href: null, title: 'javascript:alert(1)' }]);
  assert.deepEqual(taskParts('tekst'), [{ label: '', text: 'tekst' }]);
  assert.deepEqual(taskParts(null), []);
});

test('D-132: klucz zadań CFA (poza pakietem) powtarza strony rozwiązań z listy pytań — nic nie ginie; „Co czytasz” w lekturze', () => {
  for (const b of raw('cfa').D.bloki.filter(x => x.klucz_pytan)) for (const m of b.klucz_pytan.matchAll(/rozwiązania s\. ([\d–, ]*\d)/g)) assert.ok(b.pytania.includes(m[1]), `${b.id}: rozwiązania s. ${m[1]}`);
  for (const id of PLAN_IDS) for (const b of raw(id).D.bloki) {
    const parts = taskParts(unpackPart(lazyPart(id, { ...raw(id), D: { ...raw(id).D, bloki: [b] } }))[b.nr]), by = Object.fromEntries(parts.map(p => [p.label, p]));
    if (b.tryb === 'LEKTURA') assert.ok(by['Co czytasz'].items.length > 0, b.id);
    if (b.pytania) assert.equal(by.Pytania.items.join(' | '), b.pytania, b.id);
    if (id === 'mpw' && b.klucz_pytan) assert.deepEqual([by['Klucz odpowiedzi'].items.join(' | '), by['Klucz odpowiedzi'].hidden], [b.klucz_pytan, true], b.id);
  }
});
