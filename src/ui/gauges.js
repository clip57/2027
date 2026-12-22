// D-126 („Horyzont”): przyrządy — treść planu jako rysunek z prawdziwych danych. Każdy ma opis słowny (aria-label), a liczby obok są zawsze tekstem.
import { h, fmt } from './dom.js';
import { plain } from './text.js';
import { svg } from './hz.js';

const spans = t => [...String(t || '').matchAll(/(\d+)(?:–(\d+))?/g)].map(m => [Number(m[1]), Number(m[2] || m[1])]);
const mainPages = w => w.pages.find(x => x[0] === 'PDF') || w.pages.find(x => x[0] === 'druk');
const srcKey = (w, kind) => `${w.code ? w.code.split(' ')[0] : w.what}|${kind}`;

/** Spis zakresów stron z całego planu, osobno dla każdego źródła; arkusze z dawnych egzaminów to 120 zadań każdy. @param {any[]} blocks @param {(b:any)=>any} read */
export function sourceIndex(blocks, read) {
  /** @type {Map<string, { max:number, l:{ nr:number, a:number, c:number }[] }>} */ const M = new Map();
  const put = (k, nr, z, mx = 0) => { const m = M.get(k) || { max: mx, l: [] }; for (const [a, c] of z) { if (!mx) m.max = Math.max(m.max, c); m.l.push({ nr, a, c }); } M.set(k, m); };
  for (const b of blocks) { const o = read(b); for (const w of o.rows) { const g = mainPages(w); if (g) put(srcKey(w, g[0]), b.nr, spans(g[1])); } for (const p of o.pool || []) for (const t of p.tests) put(`KNF ${t.k}`, b.nr, spans(t.nr), 120); }
  return M;
}
// Skala źródła jak krawędź książki: ciemne poza planem, półcień zaplanowane, barwne zrobione, białe i wysokie ten blok
function ruler(index, done, key, z, name, mini) {
  const m = index.get(key); if (!m || !z.length || m.max < 6) return null;
  const n = m.max, st = new Uint8Array(n + 2); for (const x of m.l) { const v = done(x.nr) ? 2 : 1; for (let i = x.a; i <= x.c && i <= n; i++) st[i] = Math.max(st[i], v); }
  let ok = 0, all = 0; for (let i = 1; i <= n; i++) { if (st[i]) all++; if (st[i] === 2) ok++; }
  const G = []; for (let i = 1; i <= n;) { let j = i; while (j < n && st[j + 1] === st[i]) j++; G.push(`var(--rl-${st[i]}) ${((i - 1) / n * 100).toFixed(2)}% ${(j / n * 100).toFixed(2)}%`); i = j + 1; }
  const el = h('span', { class: `hz-rl${mini ? ' is-mini' : ''}`, role: 'img', 'aria-label': `${name}: miejsce w źródle, za Tobą ${ok} z ${all}` }, h('u', { style: { background: `linear-gradient(90deg,${G.join(',')})` } }), z.map(([a, c]) => h('i', { style: { left: `min(${((a - 1) / n * 100).toFixed(2)}%, 100% - 5px)`, width: `${((Math.min(c, n) - a + 1) / n * 100).toFixed(2)}%` } })));
  return { el, ok, all };
}
export const pageRuler = (index, done, w, mini = false) => { const g = mainPages(w); return g ? ruler(index, done, srcKey(w, g[0]), spans(g[1]), `Strony ${g[1]}`, mini) : null; };
export const testRuler = (index, done, t, mini = false) => ruler(index, done, `KNF ${t.k}`, spans(t.nr), `Zadania ${t.nr}`, mini);

/** Serie ćwiczenia: kapsułka na serię, jasny pas to cel powtórzeń, wypełnienie to wynik, kreska to poprzedni trening. */
export function setsGauge(reps, sets, last, { now = 0, big = false } = {}) {
  const l = (String(reps).match(/\d+/g) || ['10']).map(Number), lo = l[0], hi = l[l.length - 1], mx = Math.max(hi, ...sets.map(x => (x.done && x.reps) || 0), ...(last || []).map(x => x.reps || 0)) * 1.12;
  return h('span', { class: `hz-sets${big ? ' is-big' : ''}`, role: 'img', 'aria-label': `${sets.length} × ${reps}, wykonane ${sets.filter(x => x.done).length}` }, sets.map((x, i) => { const p = last?.[i]?.reps;
    return h('i', { class: x.done ? 'is-on' : now === i + 1 ? 'is-now' : '' }, h('u', { style: { bottom: `${lo / mx * 100}%`, height: `${Math.max(5, (hi - lo) / mx * 100)}%` } }), x.done && h('b', { style: { height: `${Math.min(100, (x.reps || hi) / mx * 100)}%` } }), p > 0 && h('em', { style: { bottom: `${p / mx * 100}%` } })); }));
}
// Zapas powtórzeń (RIR) na skali 0–5, przerwa jako wycinek pięciu minut, zakres ruchu jako kąt
const rirDots = t => { const l = String(t).match(/\d+/g)?.map(Number); return l ? h('span', { class: 'hz-rir', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(i => h('i', { class: i >= l[0] && i <= l[l.length - 1] ? 'is-on' : '' }))) : null; };
function restRing(t) {
  const m = String(t).match(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(min|s)/); if (!m) return null;
  const sec = Number(String(m[2] || m[1]).replace(',', '.')) * (m[3] === 's' ? 1 : 60), C = 2 * Math.PI * 9;
  return svg('svg', { class: 'hz-rest', viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true' }, svg('circle', { cx: 12, cy: 12, r: 9 }), svg('circle', { cx: 12, cy: 12, r: 9, class: 'is-on', 'stroke-dasharray': `${(C * Math.min(1, sec / 300)).toFixed(1)} ${C.toFixed(1)}`, transform: 'rotate(-90 12 12)' }));
}
function rangeAngle(t) {   // „~60°” to kąt od podłoża, „90°→~45°” to wycinek między kątami, „pełny” to cały łuk, „niski stopień” to stopień
  const draw = (...d) => svg('svg', { class: 'hz-angle', viewBox: '0 0 30 24', width: 30, height: 24, 'aria-hidden': 'true' }, d), pt = (k, r) => `${(15 + r * Math.cos(k * Math.PI / 180)).toFixed(2)} ${(19 - r * Math.sin(k * Math.PI / 180)).toFixed(2)}`, wedge = (a, b) => svg('path', { d: `M15 19L${pt(a, 9)}A9 9 0 0 0 ${pt(b, 9)}Z`, class: 'is-area' });
  const s = String(t || ''), k = [...s.matchAll(/(\d+)\s*°/g)].map(m => Math.min(178, Number(m[1])));
  if (/pełn/.test(s) && !k.length) return draw(wedge(0, 180), svg('path', { d: 'M2 19H28' }));
  if (/stopień/.test(s)) return draw(svg('path', { d: 'M15 13h13v6H15Z', class: 'is-area' }), svg('path', { d: 'M2 19h13v-6h13' }));
  if (!k.length) return null; const [a, b] = k.length > 1 ? [Math.min(...k), Math.max(...k)] : [0, k[0]];
  return draw(wedge(a, b), svg('path', { d: `M${a ? pt(a, 14) : '29 19'}L15 19L${pt(b, 14)}` }));
}
/** Parametry ćwiczenia: RIR, przerwa, zakres ruchu — znak i liczba. @param {{ rir?:string, rest?:string, range?:string }} q */
export const dials = q => h('dl', { class: 'hz-dials' }, [['RIR', q.rir, rirDots], ['Przerwa', q.rest, restRing], ['Zakres ruchu', q.range, rangeAngle]].map(([k, v, f]) => v && v !== '—' && h('div', {}, h('dt', {}, /** @type {string} */ (k)), h('dd', {}, /** @type {Function} */ (f)(v), h('span', {}, plain(v))))));

/** Skąd energia: białko, węglowodany i tłuszcz szerokością kalorii (4, 4 i 9 kcal na gram). */
export function energyBar(t) { const l = /** @type {[string,string,number][]} */ ([['p', 'białko', t.p * 4], ['c', 'węglowodany', t.c * 4], ['f', 'tłuszcz', t.f * 9]]), all = l.reduce((a, x) => a + x[2], 0) || 1;
  return h('span', { class: 'hz-energy', role: 'img', 'aria-label': `Energia: ${l.map(x => `${x[1]} ${Math.round(x[2] / all * 100)}%`).join(', ')}` }, l.map(x => h('i', { class: `is-${x[0]}`, style: { flex: String(Math.max(.01, x[2])) } }))); }
/** Widmo posiłku: składniki szerokością kalorii, w kolejności z planu. */
export function spectrum(meal, mini = false) {
  const l = meal.items.map((i, j) => ({ i, j })).filter(x => x.i.kcal > 0), all = l.reduce((a, x) => a + x.i.kcal, 0) || 1;
  return h('span', { class: `hz-spec${mini ? ' is-mini' : ''}`, role: 'img', 'aria-label': `Udział składników w ${fmt(all)} kcal: ${l.map(x => `${x.i.name} ${Math.round(x.i.kcal / all * 100)}%`).join(', ')}` }, l.map(x => h('i', { class: `is-s${x.j % 6}`, style: { flex: String(x.i.kcal) } })));
}
/** Łuk nad horyzontem: postęp jako droga słońca. Do 14 pozycji osobne odcinki, powyżej ciągły. */
export function arc(n, ok, of = '') {
  const N = n > 0 && n <= 14 ? n : 28, to = n > 14 ? Math.round(ok / n * N) : ok, gap = n <= 14 && n > 1 ? 4.5 : .6, P = (a, r) => { const x = (180 - a) * Math.PI / 180; return `${(60 + r * Math.cos(x)).toFixed(2)} ${(58 - r * Math.sin(x)).toFixed(2)}`; };
  const el = svg('svg', { viewBox: '0 0 120 62', class: 'hz-arcs', role: 'img', 'aria-label': `${ok} z ${n}${of ? `, ${of}` : ''}` });
  for (let i = 0; i < N; i++) { const a = i * 180 / N + (i ? gap / 2 : 0), b = (i + 1) * 180 / N - (i < N - 1 ? gap / 2 : 0), p = svg('path', { d: `M${P(a, 50)}A50 50 0 0 1 ${P(b, 50)}`, class: i < to ? 'is-on' : i === to && ok < n ? 'is-next' : '' }); if (i < to) p.style.setProperty('--j', `${Math.round((i + 1) / N * 100)}%`); el.append(p); }
  if (n > 0) { const [x, y] = P(Math.min(180, to * 180 / N), 50).split(' '); el.append(svg('circle', { cx: x, cy: y, r: 5.5, class: ok >= n ? 'is-full' : '' })); }
  return el;
}
/** Kratki postępu: jedna na serię albo krok. */
export const cells = (n, ok) => h('span', { class: 'hz-cells', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { class: i < ok ? 'is-on' : '' })));
