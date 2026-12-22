// Przyrządy: treść planu jako rysunek z prawdziwych danych. Każdy ma opis słowny (aria-label), a liczby obok są zawsze tekstem.
import { h, s, fmt, nb } from './kit.js';
import { cz, PLANY, planOf, zrobiony } from './czesci.js';
import { spec, bezKg, naCzas } from './cwicz.js';
import { niebo, slonce } from './horyzont.js';

const zakresy = t => [...String(t || '').matchAll(/(\d+)(?:–(\d+))?/g)].map(m => [+m[1], +(m[2] || m[1])]);
const suma = l => l.reduce((a, [x, y]) => a + y - x + 1, 0);
const glowny = w => w.strony.find(x => x[0] === 'PDF') || w.strony.find(x => x[0] === 'druk');
const klucz = (w, typ) => `${w.kod ? w.kod.split(' ')[0] : w.co}|${typ}`;
// Spis wszystkich zakresów stron z planu, osobno dla każdego źródła; arkusze egzaminacyjne to 120 zadań każdy
const SP = {};
function spis(id) {
  if (SP[id]) return SP[id];
  const M = new Map(), dodaj = (k, b, z, mx) => { const m = M.get(k) || { max: mx || 0, l: [] }; for (const [a, c] of z) { if (!mx) m.max = Math.max(m.max, c); m.l.push({ b, a, c }); } M.set(k, m); };
  for (const b of PLANY[id].bloki) { const o = cz(b); for (const w of o.wiersze) { const g = glowny(w); if (g) dodaj(klucz(w, g[0]), b, zakresy(g[1])); } for (const p of o.pula || []) for (const t of p.testy) dodaj(`arkusz ${t.k}`, b, zakresy(t.nr), 120); }
  return (SP[id] = M);
}
// Skala: wąskie kreski jak krawędź książki. Ciemne: poza planem, półcień: zaplanowane, barwne: zrobione, białe i wysokie: ten blok.
function skala(ctx, b, k, z, { mini, co }) {
  const m = spis(planOf(b).id).get(k); if (!m || !z.length) return null;
  const n = m.max, st = new Uint8Array(n + 2); for (const x of m.l) { const v = zrobiony(ctx, x.b) ? 2 : 1; for (let i = x.a; i <= x.c && i <= n; i++) st[i] = Math.max(st[i], v); }
  let zr = 0, pl = 0; for (let i = 1; i <= n; i++) { if (st[i]) pl++; if (st[i] === 2) zr++; }
  if (n < 6) return null;
  const G = []; for (let i = 1; i <= n;) { let j = i; while (j < n && st[j + 1] === st[i]) j++; G.push(`var(--ms-${st[i]}) ${((i - 1) / n * 100).toFixed(2)}% ${(j / n * 100).toFixed(2)}%`); i = j + 1; }
  const el = h('span', { class: `ms${mini ? ' is-mini' : ''}`, role: 'img', 'aria-label': `${co}: miejsce w źródle, za Tobą ${zr} z ${pl}` }, h('u', { style: { background: `linear-gradient(90deg,${G.join(',')})` } }), z.map(([a, c]) => h('i', { style: { left: `${((a - 1) / n * 100).toFixed(2)}%`, width: `${((Math.min(c, n) - a + 1) / n * 100).toFixed(2)}%` } })));
  el._zr = zr; el._pl = pl; return el;
}
export const skalaStron = (ctx, b, w, o = {}) => { const g = glowny(w); return g ? skala(ctx, b, klucz(w, g[0]), zakresy(g[1]), { ...o, co: `Strony ${g[1]}` }) : null; };
export const skalaArkusza = (ctx, b, t, o = {}) => skala(ctx, b, `arkusz ${t.k}`, zakresy(t.nr), { ...o, co: `Zadania ${t.nr}` });

// Serie ćwiczenia: kapsułka na serię, jasny pas to cel powtórzeń, wypełnienie to wynik, kreska to poprzedni trening
export function serieRys(e, sr, os, { teraz = 0, duze = false } = {}) {
  const q = spec(e), l = (q.reps.match(/\d+/g) || [10]).map(Number), od = l[0], do_ = l.at(-1), mx = Math.max(do_, ...sr.map(x => (x.done && x.reps) || 0), ...(os?.sety || []).map(x => x.reps || 0)) * 1.12;
  return h('span', { class: `sr${duze ? ' is-duze' : ''}`, 'data-dz': 'tre', role: 'img', 'aria-label': `${sr.length} × ${q.reps}, wykonane ${sr.filter(x => x.done).length}` }, sr.map((x, i) => { const p = os?.sety[i]?.reps; return h('i', { class: x.done ? 'on' : teraz === i + 1 ? 'ter' : '' }, h('u', { style: { bottom: `${od / mx * 100}%`, height: `${Math.max(5, (do_ - od) / mx * 100)}%` } }), x.done && h('b', { style: { height: `${Math.min(100, (x.reps || do_) / mx * 100)}%` } }), p > 0 && h('em', { style: { bottom: `${p / mx * 100}%` } })); }));
}
// Zapas powtórzeń (RIR) na skali 0–5, przerwa jako wycinek 5 minut, zakres ruchu jako kąt
export function rirRys(t) { const l = String(t).match(/\d+/g)?.map(Number); return l ? h('span', { class: 'rr', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(i => h('i', { class: i >= l[0] && i <= l.at(-1) ? 'on' : '' }))) : null; }
export function przerwaRys(t) {
  const m = String(t).match(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(min|s)/); if (!m) return null; const w = +String(m[2] || m[1]).replace(',', '.') * (m[3] === 's' ? 1 : 60), C = 2 * Math.PI * 9;
  return s('svg', { class: 'pz-r', viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true' }, s('circle', { cx: 12, cy: 12, r: 9 }), s('circle', { cx: 12, cy: 12, r: 9, class: 'on', 'stroke-dasharray': `${(C * Math.min(1, w / 300)).toFixed(1)} ${C.toFixed(1)}`, transform: 'rotate(-90 12 12)' }));
}
export function katRys(t) {
  // „~60°” to kąt od podłoża, „90°→~45°” to wycinek między dwoma kątami, „pełny” to cały łuk, „niski stopień” to stopień
  const rys = (...d) => s('svg', { class: 'kt-r', viewBox: '0 0 30 24', width: 30, height: 24, 'aria-hidden': 'true' }, d), pkt = (k, r) => `${(15 + r * Math.cos(k * Math.PI / 180)).toFixed(2)} ${(19 - r * Math.sin(k * Math.PI / 180)).toFixed(2)}`, wyc = (a, b) => s('path', { d: `M15 19L${pkt(a, 9)}A9 9 0 0 0 ${pkt(b, 9)}Z`, class: 'pole' });
  const w = String(t || ''), k = [...w.matchAll(/(\d+)\s*°/g)].map(m => Math.min(178, +m[1]));
  if (/pełn/.test(w) && !k.length) return rys(wyc(0, 180), s('path', { d: 'M2 19H28' }));
  if (/stopień/.test(w)) return rys(s('path', { d: 'M15 13h13v6H15Z', class: 'pole' }), s('path', { d: 'M2 19h13v-6h13' }));
  if (!k.length) return null; const [a, b] = k.length > 1 ? [Math.min(...k), Math.max(...k)] : [0, k[0]];
  return rys(wyc(a, b), s('path', { d: `M${a ? pkt(a, 14) : '29 19'}L15 19L${pkt(b, 14)}` }));
}
// Parametry ćwiczenia jako trzy małe tarcze z liczbą
export function tarcze(e, tor = null) {
  const q = spec(e), t = (k, v, r) => v && v !== '—' && h('div', {}, h('dt', {}, k), h('dd', {}, r, h('span', {}, nb(v))));
  return h('dl', { class: 'ta' }, t('RIR', q.rir, rirRys(q.rir)), t('Przerwa', q.rest, przerwaRys(q.rest)), t('Zakres ruchu', q.range, katRys(q.range)), t('Tor ruchu', tor, null));
}
// Skąd energia: białko, węglowodany i tłuszcz szerokością kalorii (4, 4 i 9 kcal na gram)
export function makroRys(t) { const l = [['b', 'białko', t.p * 4], ['w', 'węglowodany', t.c * 4], ['t', 'tłuszcz', t.f * 9]], r = l.reduce((a, x) => a + x[2], 0) || 1; return h('span', { class: 'mr', 'data-dz': 'jed', role: 'img', 'aria-label': `Energia: ${l.map(x => `${x[1]} ${Math.round(x[2] / r * 100)}%`).join(', ')}` }, l.map(x => h('i', { class: `m-${x[0]}`, style: { flex: Math.max(.01, x[2]) } }))); }
// Widmo posiłku: składniki szerokością kalorii, od najcięższych
export function widmo(m, { mini } = {}) {
  const l = m.items.map((i, j) => ({ i, j })).filter(x => x.i.kcal > 0), r = l.reduce((a, x) => a + x.i.kcal, 0) || 1;
  return h('span', { class: `wm${mini ? ' is-mini' : ''}`, 'data-dz': 'jed', role: 'img', 'aria-label': `Udział składników w ${fmt(r)} kcal: ${l.map(x => `${x.i.name} ${Math.round(x.i.kcal / r * 100)}%`).join(', ')}` }, l.map(x => h('i', { class: `w${x.j % 6}`, style: { flex: x.i.kcal } })));
}
// Łuk nad horyzontem: postęp jako droga słońca od świtu do zmierzchu. Do 14 pozycji osobne odcinki, powyżej ciągły.
export function luk(n, ok, { of = '' } = {}) {
  const N = n > 0 && n <= 14 ? n : 28, do_ = n > 14 ? Math.round(ok / n * N) : ok, prz = n <= 14 && n > 1 ? 4.5 : .6, P = (a, r) => { const x = (180 - a) * Math.PI / 180; return `${(60 + r * Math.cos(x)).toFixed(2)} ${(58 - r * Math.sin(x)).toFixed(2)}`; };
  const el = s('svg', { viewBox: '0 0 120 62', class: 'lk', role: 'img', 'aria-label': `${ok} z ${n}${of ? ` ${of}` : ''}` });
  for (let i = 0; i < N; i++) { const a = i * 180 / N + (i ? prz / 2 : 0), b = (i + 1) * 180 / N - (i < N - 1 ? prz / 2 : 0); el.append(s('path', { d: `M${P(a, 50)}A50 50 0 0 1 ${P(b, 50)}`, class: i < do_ ? 'on' : i === do_ && ok < n ? 'nx' : '', style: i < do_ ? `--j:${Math.round((i + 1) / N * 100)}%` : null })); }
  if (n > 0) { const [x, y] = P(Math.min(180, do_ * 180 / N), 50).split(' '); el.append(s('circle', { cx: x, cy: y, r: 5.5, class: ok >= n ? 'is-pelne' : '' })); }
  return el;
}
// Barwa nieba o danej godzinie: dolny pas i góra
const pam = new Map();
export function barwaNieba(d, m, mo = 'dark') { const k = `${d}|${m}|${mo}`; if (!pam.has(k)) { const n = niebo(slonce(d, m % 1440), mo); pam.set(k, [n[3], n[2], n[1]]); } return pam.get(k); }
// Pas nieba od godziny do godziny (poziomo): prawdziwe barwy dla tej daty
export function pasNieba(d, a, b, n = 24, i = 0) { return `linear-gradient(90deg in oklab,${Array.from({ length: n + 1 }, (_, k) => barwaNieba(d, Math.round(a + (b - a) * k / n))[i]).join(',')})`; }
export { bezKg, naCzas };
