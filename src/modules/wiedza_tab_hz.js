// D-131: tabele Planu rekompozycji i Poradnika jako przyrządy. Każda wartość ze źródła zostaje (test porównuje teksty), a liczby porównywalne w kolumnie
// albo wierszu dostają pasek na wspólnej skali. Nierozpoznana tabela zostaje zwykłą tabelą (`instrument` zwraca null).
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { nb } from '../ui/hz.js';

const has = v => v && v !== '—', num = x => parseFloat(x.replace(/[\s\u00a0]/g, '').replace(',', '.'));
const lead = t => { const m = /^[~≈≤≥<>]?\s*(\d[\d\u00a0 ]*(?:,\d+)?)/.exec(String(t || '')); return m ? num(m[1]) : 0; };
/** @type {[RegExp, number][]} */
const HOURS = [[/^h$|^godz/, 1], [/^dni|^dzień|^dn/, 24], [/^tyg/, 168], [/^mies/, 730], [/^lat|^rok/, 8760]];
/** Liczba albo przedział na początku komórki: [od, do, jednostka, czy przedział]. `strict` — bez dalszego tekstu (skala wiersza). */
function value(t, strict) {
  const m = /^[~≈≤≥<>−-]?\s*(\d[\d\u00a0 ]*(?:,\d+)?)(?:\s*[–-]\s*(\d[\d\u00a0 ]*(?:,\d+)?))?\s*([^\d\s·×:/()→+]{0,8}\.?)(?=$|[\s·])(.*)$/u.exec(String(t || '').trim()); if (!m || (strict && m[4] && !/^\s*·/.test(m[4]))) return null;
  let a = num(m[1]), b = m[2] ? num(m[2]) : a, u = m[3]; const c = HOURS.find(([r]) => r.test(u)); if (c) { a *= c[1]; b *= c[1]; u = 'czas'; } return /** @type {[number, number, string, boolean]} */ ([a, b, u, !!m[2]]);
}
/** Skale pasków: kolumna z jedną jednostką w co najmniej 80% wierszy, w pozostałych wierszach — skala wiersza. */
export function scalesOf(b, g) {
  const S = b.rows.map(() => ({})), full = b.rows.filter(r => r.length === b.head.length); if (full.length < 2) return S; const put = (x, mx) => [x[3] ? x[0] / mx : 0, x[1] / mx];
  b.head.forEach((name, k) => {
    if (k <= g || /^(#|Godz|Pora|Kiedy|Okres|RIR|Powt)/.test(name)) return; const w = b.rows.map(r => (r.length === b.head.length ? value(r[k]) : null)), ok = w.filter(Boolean), u = ok[0]?.[2];
    if (ok.length < 2 || ok.length < full.length * .8 || ok.some(x => x[2] !== u) || ok.every(x => x[0] === ok[0][0] && x[1] === ok[0][1])) return; const mx = Math.max(...ok.map(x => x[1])); w.forEach((x, i) => { if (x) S[i][k] = put(x, mx); });
  });
  b.rows.forEach((r, i) => { if (Object.keys(S[i]).length || r.length !== b.head.length) return; const w = r.map((c, k) => (k > g ? value(c, true) : null)), ok = w.filter(Boolean); if (ok.length < 2 || ok.some(x => x[2] !== ok[0][2])) return; const mx = Math.max(...ok.map(x => x[1])); w.forEach((x, k) => { if (x) S[i][k] = put(x, mx); }); });
  return S;
}
export const scaleBar = s => s && h('i', { class: 'hz-ks-p', 'aria-hidden': 'true', style: { '--a': `${(s[0] * 100).toFixed(1)}%`, '--b': `${(s[1] * 100).toFixed(1)}%` } });
const low = t => t.charAt(0) + t.slice(1).toLowerCase(), small = (k, v) => [h('small', {}, `${k} `), v];

// ---- Dieta: posiłek to grupa z sumą i podziałem energii, linia pod produktem to jego kalorie
const macro = w => h('span', { class: 'hz-tj-m' }, ['B', 'W', 'T', 'Bł.'].map((n, i) => h('span', {}, small(n, w[i]))));
const energy = w => { const k = [lead(w[0]) * 4, lead(w[1]) * 4, lead(w[2]) * 9], s = k[0] + k[1] + k[2] || 1; return h('span', { class: 'hz-tj-e', 'aria-hidden': 'true' }, k.map((x, i) => h('i', { class: `is-e${i}`, style: { flex: String(x / s) } }))); };
const kcal = v => h('strong', {}, v, h('small', {}, ' kcal'));
function menu(b, T) {
  const n = b.head.length, G = []; let sum = null; for (const r of b.rows) { if (r.length === n) G.push({ t: r[0], l: [r.slice(1)], s: null }); else if (r.length === n - 1) G.at(-1).l.push(r); else if (/^RAZEM/.test(r[0])) sum = r; else G.at(-1).s = r; }
  const mx = Math.max(...G.flatMap(x => x.l.map(r => lead(r[3]))));
  return h('div', { class: 'hz-tj', 'data-domain': 'diet' }, G.map(x => { const m = /^(\d\d:\d\d|cały dzień)\s+(.*)$/.exec(x.t) || ['', '', x.t]; return h('section', {}, h('header', {}, m[1] && h('time', {}, m[1]), h('h5', {}, T(m[2])), x.s && kcal(x.s[1])), x.s && energy(x.s.slice(2)),
    h('ul', {}, x.l.map(r => h('li', { style: { '--u': `${(lead(r[3]) / mx * 100).toFixed(1)}%` } }, h('p', {}, T(r[0])), h('b', {}, r[3]), h('span', { class: 'hz-tj-i' }, T([r[1], has(r[2]) && r[2]].filter(Boolean).join(', '))), macro(r.slice(4))))), x.s && h('p', { class: 'hz-tj-s' }, h('span', {}, T(x.s[0])), macro(x.s.slice(2)))); }),
  sum && h('section', { class: 'is-sum' }, h('header', {}, h('h5', {}, T(low(sum[0]))), kcal(sum[1])), energy(sum.slice(2)), macro(sum.slice(2))));
}
const changes = (b, T) => h('div', { class: 'hz-tj', 'data-domain': 'diet' }, b.rows.map(r => { const p = r.length === b.head.length, m = p && /^(\d\d:\d\d)\s+(.*)$/.exec(r[0]), w = r.slice(p ? 2 : 1); return h('section', { class: p ? null : 'is-sum' }, h('header', {}, m && h('time', {}, m[1]), h('h5', {}, T(m ? m[2] : low(r[0]))), kcal(w[0])), p && h('p', { class: 'hz-tj-z' }, T(r[1])), energy(w.slice(1)), macro(w.slice(1))); }));

// ---- Trening: trzy wieże to serie w fazach 0, 1 i 2, świeci bieżąca faza
function exercises(b, T, phase) {
  const nr = b.head[0] === '#', g = nr ? 1 : 0, F = b.head.map((x, i) => (/F([012])$/.test(x) ? i : -1)).filter(i => i > 0), P = b.head.findIndex(x => /^Powt/.test(x)), rest = b.head.map((x, i) => i).filter(i => i > g && !F.includes(i) && i !== P), short = i => /^(RIR|Przerwa|ROM startowy)$/.test(b.head[i]);
  const towers = w => h('span', { class: 'hz-tcw-f' }, w.map((n, i) => h('span', { class: i === phase ? 'is-now' : null }, h('span', { 'aria-hidden': 'true' }, Array.from({ length: Math.min(5, Number(n) || 0) }, () => h('i', {}))), h('b', {}, n), h('small', {}, `F${i}`))));
  const sums = b.rows.filter(r => /^Razem/.test(r[g] || r[0]) || /^Razem/.test(r[0])), l = b.rows.filter(r => !sums.includes(r));
  return h('div', { class: 'hz-tcw', 'data-domain': 'train' }, h('ol', {}, l.map((r, i) => { const m = !nr && /^(\d+)\.\s+(.*)$/.exec(r[g]), notes = rest.filter(k => !short(k) && has(r[k])); return h('li', {}, h('b', { class: 'hz-tcw-n' }, nr ? r[0] : m ? m[1] : String(i + 1)), h('h5', {}, T(m ? m[2] : r[g])), h('strong', {}, T(r[P])),
    h('p', { class: 'hz-tcw-p' }, rest.filter(k => short(k) && has(r[k])).map(k => h('span', {}, small(b.head[k], T(r[k]))))), towers(F.map(k => r[k])), notes.length > 0 && h('div', { class: 'hz-tcw-u' }, notes.map(k => h('p', {}, small(`${b.head[k]}:`, T(r[k])))))); })),
  sums.map(r => { const w = r.filter(x => /^\d+$/.test(x)); return h('p', { class: 'hz-tcw-r' }, h('span', {}, T(r.find(x => /^Razem/.test(x)))), h('span', {}, w.map((n, i) => h('span', { class: i === phase ? 'is-now' : null }, small(`F${i}`, h('b', {}, n)))))); }));
}
const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
const week = (b, T, dow) => h('ol', { class: 'hz-th7', 'data-domain': 'train' }, b.rows.map(r => { const i = DAYS.indexOf(r[0]); return h('li', { class: i === dow ? 'is-now' : null }, h('b', {}, r[0]), h('h5', {}, T(r[1])), h('p', {}, b.head.map((x, k) => [x, r[k]]).slice(2).filter(([, v]) => has(v)).map(([x, v]) => h('span', {}, small(x, T(v)))))); }));
const stepsT = (b, T) => h('ol', { class: 'hz-kt' }, b.rows.map(r => h('li', {}, h('b', {}, r[0]), h('h5', {}, T(r[1])), h('strong', {}, T(r[2])), has(r[3]) && h('p', {}, b.head[3] === 'Warunek' ? small('Warunek:', T(r[3])) : T(r[3])))));
// Przebieg sesji: długość odcinka to minuty
const course = (b, T) => h('div', { class: 'hz-tzs', 'data-domain': 'train' }, h('div', { class: 'hz-tzs-p', 'aria-hidden': 'true' }, b.rows.map((r, i) => h('i', { class: i === 0 ? 'is-start' : i === b.rows.length - 1 ? 'is-end' : null, style: { flex: String(lead(r[1]) || 1) } }))), h('ol', {}, b.rows.map(r => h('li', {}, h('h5', {}, T(r[0])), h('strong', {}, T(r[1])), h('p', {}, T(r[2]))))));
// Etapy sauny: ciepło rośnie do kabiny i spada po niej
function stages(b, T) { const c = Math.max(0, b.rows.findIndex(r => /kabin/.test(r[0]))); return h('ol', { class: 'hz-tze', 'data-domain': 'train' }, b.rows.map((r, i) => h('li', { style: { '--h': `${Math.max(0, 100 - Math.abs(i - c) * 26)}%` } }, h('h5', {}, T(r[0])), h('p', {}, T(r[1])), h('p', { class: 'hz-mute' }, T(r[2]))))); }

// ---- Zasady i decyzje
const lights = (b, T) => h('div', { class: 'hz-tw3' }, b.rows.map(r => h('section', { class: /^DZIA/.test(r[0]) ? 'is-act' : null }, h('h5', {}, T(/^DZIA/.test(r[0]) ? low(r[0]) : r[0])), h('dl', {}, r.slice(1).map((c, i) => h('div', { class: `is-l${i}` }, h('dt', {}, b.head[i + 1]), h('dd', {}, T(c))))))));
const settled = (b, T) => h('dl', { class: 'hz-tzf' }, b.rows.map(r => h('div', {}, h('dt', {}, T(r[0])), h('dd', {}, T(r[1])))));
const decisions = (b, T) => h('div', { class: 'hz-tzd' }, h('p', { class: 'hz-mute' }, T(b.head[0])), h('ul', {}, b.rows.map(r => { const a = String(r[1]), k = /^Nie zmieniaj/.test(a) ? 'equal' : /^−/.test(a) ? 'minus' : /^(\+|Dodaj)/.test(a) ? 'plus' : 'chevron-right', s = ['Zielone', 'Żółte', 'Czerwone'].indexOf(r[0]); return h('li', { class: s >= 0 ? `is-lamp is-l${s}` : null }, h('h5', {}, T(r[0])), h('span', { class: 'hz-tzd-k', 'aria-hidden': 'true' }, s < 0 && icon(k, { size: 18 })), h('p', {}, T(a))); })));
// Porównanie dwóch albo trzech kolumn: liczba, dopisek, pasek na skali wiersza
const compare = (b, T, S) => h('div', { class: 'hz-tp', style: { '--k': String(b.head.length - 1) } }, h('div', { class: 'hz-tp-h' }, b.head.slice(1).map(x => h('span', {}, T(x)))), b.rows.map((r, i) => { const e = r.length === 2 && /B (\d+)% · W (\d+)% · T (\d+)%/.exec(r[1]); return h('section', { class: r.length < b.head.length ? 'is-one' : null }, h('h5', {}, T(r[0])), h('div', {}, r.slice(1).map((c, k) => { const [x, ...d] = String(c).split(' · '); return e ? h('span', {}, h('span', { class: 'hz-tj-e', 'data-domain': 'diet', 'aria-hidden': 'true' }, [1, 2, 3].map(q => h('i', { class: `is-e${q - 1}`, style: { flex: e[q] } }))), h('b', {}, nb(c.replace(/ · /g, ', ')))) : h('span', {}, h('b', {}, T(x)), d.length > 0 && h('small', {}, T(d.join(', '))), scaleBar(S[i][k + 1])); }))); }));
// Dwa czasy na jednej skali: bez lodówki i w lodówce, gwarancja i rekomendacja
function twoTimes(b, T) { const C = b.rows.map(r => [1, 2].map(k => value(r[k]))), mx = Math.max(...C.flat().filter(Boolean).map(x => x[1]), 1); return h('div', { class: 'hz-tzc', 'data-domain': 'diet' }, b.rows.map((r, i) => h('section', {}, h('h5', {}, T(r[0])), h('dl', {}, [1, 2].map(k => h('div', { class: k === 2 ? 'is-now' : null }, h('dt', {}, T(b.head[k])), h('dd', {}, T(r[k])), h('i', { 'aria-hidden': 'true' }, C[i][k - 1] && h('u', { style: { width: `${(C[i][k - 1][1] / mx * 100).toFixed(1)}%` } }))))), h('p', {}, small(`${b.head[3]}:`, T(r[3])))))); }
// Odczyty: nazwa, główna wartość, krótkie cechy w jednym wierszu, dłuższe pełnym zdaniem
function readouts(b, T, S, phase) {
  const H = b.head, len = H.map((_, k) => Math.max(...b.rows.map(r => String(r[k] || '').length))), v0 = H.findIndex((x, k) => k > 0 && len[k] <= 36 && /^(Dawka|Wartość|Sód|Strata|Najlepsze|≈ kcal|Instrukcja|Jakość|Ile dni|Okres)/.test(x)), v = v0 > 0 ? v0 : 1, K = H.map((_, k) => k).filter(k => k > 0 && k !== v), named = !/^(Dawka|Wartość|Okres)/.test(H[v]);
  return h('div', { class: 'hz-tzo', 'data-domain': /^Preparat/.test(H[0]) ? 'care' : null }, b.rows.map((r, i) => { const f = /^(?:\d\s|Faza\s)(\d)/.exec(r[0]) || /^(\d)\b/.exec(r[0]), c = r.length === H.length ? r : [r[0], ...Array(H.length - r.length).fill('—'), ...r.slice(1)], sh = K.filter(k => String(c[k] || '').length <= 44 && has(c[k])), lg = K.filter(k => !sh.includes(k) && has(c[k]));
    return h('section', { class: H[0] === 'Faza' && f && Number(f[1]) === phase ? 'is-now' : null }, h('h5', {}, T(c[0])), has(c[v]) && h('strong', {}, T(c[v]), named && h('small', {}, T(H[v])), scaleBar(S[i][v])), h('div', {}, sh.length > 0 && h('p', { class: 'hz-tzo-m' }, sh.map(k => h('span', {}, small(`${H[k]}:`, T(c[k]))))), lg.map(k => h('p', {}, small(`${H[k]}:`, T(c[k])))))); }));
}

/** Przyrząd dla rozpoznanej tabeli albo null. @param {{ head: string[], rows: string[][] }} b @param {(t: any) => any[]} T @param {number} phase @param {number} dow */
export function instrument(b, T, phase, dow) {
  const H = b.head; if (!H.length || !b.rows.length) return null;
  if (H[0] === 'Dzień' && H[1] === 'Trening' && b.rows.length === 7) return week(b, T, dow);
  if (H[0] === '#' && H[1] === 'Co' && H.length === 4) return stepsT(b, T);
  if (H[0] === 'Godz.' && H.includes('kcal')) return menu(b, T);
  if (H[0] === 'Posiłek' && H[1] === 'Zmiana') return changes(b, T);
  if (H.some(x => /(^| )F0$/.test(x)) && H.some(x => /^Powt/.test(x))) return exercises(b, T, phase);
  if (H[1] === 'Zielone' && H[3] === 'Czerwone') return lights(b, T);
  if (H.length === 2 && H[1] === 'Ustalenie') return settled(b, T);
  if (H.length === 2 && H[1] === 'Działanie') return decisions(b, T);
  if (H[0] === 'Faza' && H[1] === 'Czas' && H.length === 3) return course(b, T);
  if (H[0] === 'Etap' && H.length === 3) return stages(b, T);
  if (H.length === 4 && (H[1] === 'Bez lodówki' || /^Gwarancja/.test(H[1]))) return twoTimes(b, T);
  const S = scalesOf(b, 0); if (H.length >= 3 && H.length <= 4 && b.rows.filter((r, i) => Object.keys(S[i]).length === H.length - 1).length >= b.rows.length * .6) return compare(b, T, S);
  if ((/^(Preparat|Wielkość|Źródło|Zamiennik|Faza|Dzień|Element)$/.test(H[0]) && H.length > 2) || H.includes('Rodzaj daty') || H.some(x => /^Jakość w/.test(x))) return readouts(b, T, S, phase);
  return null;
}
