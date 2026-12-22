// Tabele z Planu rekompozycji i Poradnika jako przyrządy: każda wartość ze źródła zostaje, a liczby porównywalne w wierszu albo kolumnie dostają pasek na wspólnej skali.
import { h, nb, fmt, znak } from './kit.js';

const L = t => { const m = /^[~≈≤≥<>]?\s*(\d[\d\u00a0 ]*(?:,\d+)?)/.exec(String(t || '')); return m ? parseFloat(m[1].replace(/[\s\u00a0]/g, '').replace(',', '.')) : 0; };
const CZAS = [[/^h$|^godz/, 1], [/^dni|^dzień|^dn/, 24], [/^tyg/, 168], [/^mies/, 730], [/^lat|^rok/, 8760]];
// Liczba albo przedział na początku komórki: [od, do, jednostka]; reszta tekstu dozwolona tylko przy skali kolumny
function liczba(t, scisle) {
  const m = /^[~≈≤≥<>−-]?\s*(\d[\d\u00a0 ]*(?:,\d+)?)(?:\s*[–-]\s*(\d[\d\u00a0 ]*(?:,\d+)?))?\s*([^\d\s·×:/()→+]{0,8}\.?)(?=$|[\s·])(.*)$/u.exec(String(t || '').trim()); if (!m) return null;
  if (scisle && m[4] && !/^\s*·/.test(m[4])) return null;
  const n = x => parseFloat(x.replace(/[\s\u00a0]/g, '').replace(',', '.')); let a = n(m[1]), b = m[2] ? n(m[2]) : a, j = m[3]; const c = CZAS.find(([r]) => r.test(j)); if (c) { a *= c[1]; b *= c[1]; j = 'czas'; } return [a, b, j, !!m[2]];
}
// Skale: najpierw kolumny (co najmniej 80% wierszy z tą samą jednostką i różnymi wartościami), potem wiersze
export function skale(b, g) {
  const S = b.rows.map(() => ({})), pel = b.rows.filter(r => r.length === b.head.length); if (pel.length < 2) return S;
  b.head.forEach((n, k) => { if (k <= g || /^(#|Godz|Pora|Kiedy|Okres|RIR|Powt)/.test(n)) return; const w = b.rows.map(r => (r.length === b.head.length ? liczba(r[k]) : null)), ok = w.filter(Boolean), j = ok[0]?.[2]; if (ok.length < 2 || ok.length < pel.length * .8 || ok.some(x => x[2] !== j)) return; const mx = Math.max(...ok.map(x => x[1])); if (ok.every(x => x[0] === ok[0][0] && x[1] === ok[0][1])) return; w.forEach((x, i) => { if (x) S[i][k] = [x[3] ? x[0] / mx : 0, x[1] / mx]; }); });
  b.rows.forEach((r, i) => { if (Object.keys(S[i]).length || r.length !== b.head.length) return; const w = r.map((c, k) => (k > g ? liczba(c, true) : null)), ok = w.filter(Boolean); if (ok.length < 2 || ok.some(x => x[2] !== ok[0][2])) return; const mx = Math.max(...ok.map(x => x[1])); w.forEach((x, k) => { if (x) S[i][k] = [x[3] ? x[0] / mx : 0, x[1] / mx]; }); });
  return S;
}
export const pasek = s => s && h('i', { class: 'tb', 'aria-hidden': 'true', style: { '--a': `${(s[0] * 100).toFixed(1)}%`, '--b': `${(s[1] * 100).toFixed(1)}%` } });

const makra = (w, T) => h('span', { class: 'tj-m' }, ['B', 'W', 'T', 'Bł.'].map((n, i) => h('span', {}, h('small', {}, n), ` ${w[i]}`)));
const energia = w => { const k = [L(w[0]) * 4, L(w[1]) * 4, L(w[2]) * 9], s = k[0] + k[1] + k[2] || 1; return h('span', { class: 'tj-e', 'aria-hidden': 'true' }, k.map((x, i) => h('i', { class: `e${i}`, style: { flex: x / s } }))); };
// Jadłospis: posiłek to grupa z sumą i podziałem energii, a linia pod produktem jest wykresem jego kalorii
function jadlospis(b, T) {
  const n = b.head.length, G = []; let raz = null;
  for (const r of b.rows) { if (r.length === n) G.push({ t: r[0], l: [r.slice(1)], s: null }); else if (r.length === n - 1) G.at(-1).l.push(r); else if (/^RAZEM/.test(r[0])) raz = r; else G.at(-1).s = r; }
  const mx = Math.max(...G.flatMap(x => x.l.map(r => L(r[3]))));
  return h('div', { class: 'tj', 'data-dz': 'jed' }, G.map(x => { const m = /^(\d\d:\d\d|cały dzień)\s+(.*)$/.exec(x.t) || [0, '', x.t]; return h('section', {}, h('header', {}, m[1] && h('time', {}, m[1]), h('h5', {}, T(m[2])), x.s && h('b', {}, x.s[1], h('small', {}, ' kcal'))), x.s && energia(x.s.slice(2)),
    h('ul', {}, x.l.map(r => h('li', { style: { '--u': `${(L(r[3]) / mx * 100).toFixed(1)}%` } }, h('p', {}, T(r[0])), h('b', {}, r[3]), h('span', { class: 'tj-i' }, T([r[1], r[2] !== '—' && r[2]].filter(Boolean).join(', '))), makra(r.slice(4), T)))), x.s && h('p', { class: 'tj-s' }, h('span', {}, T(x.s[0])), makra(x.s.slice(2), T))); }),
  raz && h('section', { class: 'is-raz' }, h('header', {}, h('h5', {}, T(raz[0].charAt(0) + raz[0].slice(1).toLowerCase())), h('b', {}, raz[1], h('small', {}, ' kcal'))), energia(raz.slice(2)), makra(raz.slice(2), T)));
}
// Zmiany względem jadłospisu bazowego
const zmiany = (b, T) => h('div', { class: 'tj', 'data-dz': 'jed' }, b.rows.map(r => { const p = r.length === b.head.length, m = p && /^(\d\d:\d\d)\s+(.*)$/.exec(r[0]), w = r.slice(p ? 2 : 1); return h('section', { class: p ? '' : 'is-raz' }, h('header', {}, m && h('time', {}, m[1]), h('h5', {}, T(m ? m[2] : r[0].charAt(0) + r[0].slice(1).toLowerCase())), h('b', {}, w[0], h('small', {}, ' kcal'))), p && h('p', { class: 'tj-z' }, T(r[1])), energia(w.slice(1)), makra(w.slice(1), T)); }));
// Ćwiczenia: trzy wieże to serie w fazach 0, 1 i 2, świeci bieżąca faza
function cwiczenia(b, T, faza) {
  const nr = b.head[0] === '#', g = nr ? 1 : 0, F = b.head.map((x, i) => (/F([012])$/.test(x) ? i : -1)).filter(i => i > 0), P = b.head.findIndex(x => /^Powt/.test(x)), pd = b.head.map((x, i) => i).filter(i => i > g && !F.includes(i) && i !== P), kr = x => /^(RIR|Przerwa|ROM startowy)$/.test(b.head[x]);
  const wieze = w => h('span', { class: 'tcw-f' }, w.map((n, i) => h('span', { class: i === faza ? 'is-ter' : '', 'aria-label': `faza ${i}: ${n}` }, h('span', {}, Array.from({ length: Math.min(4, +n || 0) }, () => h('i', {}))), h('b', {}, n), h('small', {}, `F${i}`))));
  const raz = b.rows.filter(r => /^Razem/.test(r[g] || r[0])), l = b.rows.filter(r => !raz.includes(r));
  return h('div', { class: 'tcw', 'data-dz': 'tre' }, h('ol', {}, l.map((r, i) => { const m = !nr && /^(\d+)\.\s+(.*)$/.exec(r[g]), uw = pd.filter(k => !kr(k) && r[k] && r[k] !== '—'); return h('li', {}, h('b', { class: 'tcw-n' }, nr ? r[0] : m ? m[1] : String(i + 1)), h('h5', {}, T(m ? m[2] : r[g])), h('strong', {}, T(r[P])),
    h('p', { class: 'tcw-p' }, pd.filter(kr).filter(k => r[k] && r[k] !== '—').map(k => h('span', {}, h('small', {}, `${b.head[k] === 'ROM startowy' ? 'Zakres' : b.head[k]} `), T(r[k])))), wieze(F.map(k => r[k])), uw.length > 0 && h('div', { class: 'tcw-u' }, uw.map(k => h('p', {}, b.head[k] !== 'Uwagi' && b.head[k] !== 'Funkcja' && h('small', {}, `${b.head[k]}: `), T(r[k]))))); })),
    raz.map(r => { const w = r.filter(x => /^\d+$/.test(x)); return h('p', { class: 'tcw-r' }, h('span', {}, 'Razem serii'), h('span', {}, w.map((n, i) => h('span', { class: i === faza ? 'is-ter' : '' }, h('small', {}, `F${i} `), h('b', {}, n))))); }));
}
// System kolana: trzy światła z opisem przy każdym sygnale
const swiatla = (b, T) => h('div', { class: 'tw3' }, b.rows.map(r => h('section', { class: /^DZIA/.test(r[0]) ? 'is-dz' : '' }, h('h5', {}, T(/^DZIA/.test(r[0]) ? 'Działanie' : r[0])), h('dl', {}, r.slice(1).map((c, i) => h('div', { class: `s${i}` }, h('dt', {}, b.head[i + 1]), h('dd', {}, T(c))))))));
// Porównanie wartości w dwóch albo trzech kolumnach: liczba, dopisek i pasek na skali wiersza
function porownanie(b, T, S) {
  return h('div', { class: 'tp', style: { '--k': b.head.length - 1 } }, h('div', { class: 'tp-h' }, b.head.slice(1).map(x => h('span', {}, T(x)))), b.rows.map((r, i) => { const e = r.length === 2 && /B (\d+)% · W (\d+)% · T (\d+)%/.exec(r[1]); return h('section', { class: r.length < b.head.length ? 'is-1' : '' }, h('h5', {}, T(r[0])), h('div', {}, r.slice(1).map((c, k) => { const [x, ...d] = String(c).split(' · '); return e ? h('span', { class: 'is-e' }, h('span', { class: 'tj-e', 'data-dz': 'jed', 'aria-hidden': 'true' }, [1, 2, 3].map(q => h('i', { class: `e${q - 1}`, style: { flex: +e[q] } }))), h('b', {}, nb(c.replace(/ · /g, ', ')))) : h('span', {}, h('b', {}, T(x)), d.length > 0 && h('small', {}, T(d.join(', '))), pasek(S[i][k + 1])); }))); }));
}
// Tydzień: dzień, sesja i to, co ją otacza; dzisiejszy świeci
const DNI = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'], SK = ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
const harmonogram = (b, T, dow) => h('ol', { class: 'th7', 'data-dz': 'tre' }, b.rows.map(r => { const i = DNI.indexOf(r[0]), w = b.head.map((x, k) => [x, r[k]]).slice(2).filter(([, v]) => v && v !== '—'), s = r[1] && !/^(—|wolne)$/.test(r[1]) ? r[1] : null, c = w.find(([x]) => /^Cardio/.test(x)); return h('li', { class: i === dow ? 'is-ter' : '' }, h('b', {}, SK[i]), h('h5', {}, T([s, c && c[1]].filter(Boolean).join(' + ') || r[1])), h('p', {}, w.filter(x => x !== c).map(([x, v]) => h('span', {}, h('small', {}, `${x} `), T(String(v).replace(/^✓\s*/, '')), x === 'Dieta' && ' kcal')))); }));
// Rozgrzewka i schłodzenie: kolejne kroki z czasem po prawej i wskazówką pod nazwą
const krokiT = (b, T) => h('ol', { class: 'kt' }, b.rows.map(r => h('li', {}, h('b', {}, r[0]), h('h5', {}, T(r[1])), h('strong', {}, T(r[2])), r[3] && r[3] !== '—' && h('p', {}, b.head[3] === 'Warunek' && h('small', {}, 'Warunek: '), T(r[3])))));
// Ustalenia: parametr i pełny tekst, bez ramki
const ustalenia = (b, T) => h('dl', { class: 'tzf' }, b.rows.map(r => h('div', {}, h('dt', {}, T(r[0])), h('dd', {}, T(r[1])))));
// Decyzje: sytuacja, a pod nią działanie z kaflem kierunku (bez zmian, mniej, więcej)
const decyzje = (b, T) => h('div', { class: 'tzd' }, h('p', { class: 'cichy' }, T(b.head[0])), h('ul', {}, b.rows.map(r => { const a = String(r[1]), k = /^Nie zmieniaj/.test(a) ? '=' : /^−/.test(a) ? '−' : /^(\+|Dodaj)/.test(a) ? '+' : null, s = ['Zielone', 'Żółte', 'Czerwone'].indexOf(r[0]); return h('li', { class: s >= 0 ? `s${s}` : k === '=' ? 'is-bez' : '' }, h('h5', {}, T(r[0])), h('span', { class: 'tzd-k', 'aria-hidden': 'true' }, s >= 0 ? null : k || znak('prawo', 20)), h('p', {}, T(a))); })));
// Przebieg sesji: długość odcinka to minuty, jasność to wysiłek
const przebieg = (b, T) => h('div', { class: 'tzs', 'data-dz': 'tre' }, h('div', { class: 'tzs-p', 'aria-hidden': 'true' }, b.rows.map((r, i) => h('i', { class: i === 0 ? 'is-start' : i === b.rows.length - 1 ? 'is-kon' : '', style: { flex: L(r[1]) } }, h('b', {}, nb(r[1]))))), h('ol', {}, b.rows.map(r => h('li', {}, h('h5', {}, T(r[0])), h('strong', {}, T(r[1])), h('p', {}, T(r[2]))))));
// Etapy sauny: pion ciepła rozgrzewa się do kabiny i stygnie po niej
function etapy(b, T) { const c = Math.max(0, b.rows.findIndex(r => /kabin/.test(r[0]))); return h('ol', { class: 'tze', 'data-dz': 'tre' }, b.rows.map((r, i) => h('li', { class: i === c ? 'is-ter' : '', style: { '--h': `${Math.max(0, 100 - Math.abs(i - c) * 26)}%` } }, h('span', { 'aria-hidden': 'true' }, /awaryjne/.test(r[0]) && znak('uwaga', 18)), h('h5', {}, T(r[0])), h('p', {}, T(r[1])), h('p', { class: 'cichy' }, T(r[2]))))); }
// Dwa czasy na jednej skali: bez lodówki i w lodówce, gwarancja i rekomendacja
function dwaCzasy(b, T) { const C = b.rows.map(r => [1, 2].map(k => liczba(r[k]))), mx = Math.max(...C.flat().filter(Boolean).map(x => x[1])); return h('div', { class: 'tzc', 'data-dz': 'jed' }, b.rows.map((r, i) => h('section', {}, h('h5', {}, T(r[0])), h('dl', {}, [1, 2].map(k => h('div', { class: k === 2 ? 'is-ter' : '' }, h('dt', {}, T(b.head[k])), h('dd', {}, T(r[k])), h('i', { 'aria-hidden': 'true' }, C[i][k - 1] && h('u', { style: { left: C[i][k - 1][3] ? '0' : null, width: `${(C[i][k - 1][1] / mx * 100).toFixed(1)}%` } }))))), h('p', {}, /^Warunek/.test(b.head[3]) && h('small', {}, 'Warunek: '), T(r[3]))))); }
// Odczyty: nazwa, wartość z paskiem, krótkie cechy w jednym wierszu i opis pełnym zdaniem
const TN = { '✅': ['ptaszek', 'tak'], '✔': ['ptaszek', 'tak'], '❌': ['x', 'nie'], '✘': ['x', 'nie'] };
function odczyty(b, T, S, faza) {
  const H = b.head, dl = H.map((x, k) => Math.max(...b.rows.map(r => String(r[k] || '').length))), v0 = H.findIndex((x, k) => k && dl[k] <= 36 && /^(Dawka|Wartość|Sód|Strata|Najlepsze|≈ kcal|Instrukcja|Jakość|Ile dni|Okres)/.test(x)), v = v0 > 0 ? v0 : 1, KK = H.map((x, k) => k).filter(k => k && k !== v), et = /^(Dawka|Wartość|Okres)/.test(H[v]) ? null : H[v];
  return h('div', { class: 'tzo', 'data-dz': /^Preparat/.test(H[0]) ? 'daw' : null }, b.rows.map((r, i) => { const F = /^(?:\d\s|Faza\s)(\d)/.exec(r[0]), kom = r.length === H.length ? r : [r[0], ...Array(H.length - r.length).fill('—'), ...r.slice(1)], kr = KK.filter(k => String(kom[k] || '').length <= 44), dg = KK.filter(k => !kr.includes(k)); return h('section', { class: H[0] === 'Faza' && F && +F[1] === faza ? 'is-ter' : '' }, h('h5', {}, T(kom[0])), kom[v] && kom[v] !== '—' && h('strong', {}, T(kom[v]), et && h('small', {}, T(et)), pasek(S[i][v])),
    h('div', {}, kr.some(k => kom[k] && kom[k] !== '—') && h('p', { class: 'tzo-m' }, kr.filter(k => kom[k] && kom[k] !== '—').map(k => h('span', {}, h('small', {}, `${H[k]} `), TN[kom[k]] ? h('b', { class: 'tzo-t' }, znak(TN[kom[k]][0], 16), TN[kom[k]][1]) : T(kom[k])))), dg.filter(k => kom[k] && kom[k] !== '—').map(k => h('p', {}, h('small', {}, `${H[k]}: `), T(kom[k]))))); }));
}
export function tablica(b, T, szer, faza, dow) {
  const H = b.head; if (H[0] === 'Dzień' && H[1] === 'Trening' && b.rows.length === 7) return harmonogram(b, T, dow);
  if (H[0] === '#' && H[1] === 'Co' && H.length === 4) return krokiT(b, T); if (H[0] === 'Godz.' && H.includes('kcal')) return jadlospis(b, T);
  if (H[0] === 'Posiłek' && H[1] === 'Zmiana') return zmiany(b, T);
  if (H.some(x => /(^| )F0$/.test(x)) && H.some(x => /^Powt/.test(x))) return cwiczenia(b, T, faza);
  if (H[1] === 'Zielone' && H[3] === 'Czerwone') return swiatla(b, T);
  if (H.length === 2 && H[1] === 'Ustalenie') return ustalenia(b, T); if (H.length === 2 && H[1] === 'Działanie') return decyzje(b, T);
  if (H[0] === 'Faza' && H[1] === 'Czas' && H.length === 3) return przebieg(b, T); if (H[0] === 'Etap' && H.length === 3) return etapy(b, T);
  if (H.length === 4 && (H[1] === 'Bez lodówki' || /^Gwarancja/.test(H[1]))) return dwaCzasy(b, T);
  const S = skale(b, 0); if (H.length >= 3 && H.length <= 4 && b.rows.filter((r, i) => Object.keys(S[i]).length === H.length - 1).length >= b.rows.length * .6) return porownanie(b, T, S);
  if (/^(Preparat|Wielkość|Źródło|Zamiennik|Faza|Dzień|Element)$/.test(H[0]) && H.length > 2 || H.includes('Rodzaj daty') || H.some(x => /^Jakość w/.test(x))) return odczyty(b, T, S, faza);
  return null;
}
