// D-131 („Horyzont”, etap 5): Bezpieczeństwo żywności — termometr z granicami temperatur, limity produktów na wspólnej skali czasu, pełna tabela i poradnik.
// Dane, adresy (`q`, `s`, `m`, `p`, `g`) i teksty te same co w bezpieczenstwo.js.
import { add, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, finder, nb } from '../ui/hz.js';
import { head, tabs } from '../ui/hz-head.js';
import { region } from '../ui/patch.js';
import { count, frame } from './dieta_hz_kit.js';
import { hits, reader, toArticle, words, writer } from './wiedza_hz.js';

const EVID = { WYS: ['dowody wysokie', 3], UMI: ['dowody umiarkowane', 2], NIS: ['dowody niskie', 1], PRX: ['przybliżenie', 1] }, PREP = { '✔': ['nadaje się do meal prepu', 'circle-check'], '~': ['meal prep z zastrzeżeniami', 'triangle-alert'], '✘': ['nie do meal prepu', 'circle-x'] };
const val = v => (v && v !== '—' ? v : null), short = s => s.split(' — ')[0], prep = v => (PREP[v] ? h('span', { class: 'hz-bz-p' }, icon(PREP[v][1], { size: 16 }), PREP[v][0]) : null);
const limit = t => { const m = String(t || '').match(/^(.*?)\s*\b(WYS|UMI|NIS|PRX)\b\s*(.*)$/); return m ? { main: m[1].trim(), ev: m[2], rest: m[3].trim() } : { main: String(t || ''), ev: null, rest: '' }; };
// Wspólna skala od godziny do dwóch lat, logarytmiczna: widać różnicę między dniem a miesiącem
const UNIT = { h: 1, dz: 24, dn: 24, ty: 168, mi: 730, ro: 8760, la: 8760 }, at = g => `${(Math.log(Math.max(1, g)) / Math.log(17520) * 100).toFixed(1)}%`, TICKS = [[24, 'dzień'], [168, 'tydz.'], [730, 'mies.'], [8760, 'rok']];
/** Godziny z tekstu limitu; pusta lista — limit bez czasu („do daty”, „nie przechowywać”). */
export const limitHours = t => (/bezterminowo/.test(t) ? [17520] : /tego dnia/.test(t) ? [24] : [...String(t).matchAll(/(\d+)\s*(h|dz|dn|ty|mi|ro|la)/g)].map(m => Number(m[1]) * UNIT[m[2]]));
function timeScale(t) { const v = limitHours(t); if (!v.length) return null; const free = /bezterminowo/.test(t); return h('span', { class: `hz-bk-s${free ? ' is-free' : ''}`, 'aria-hidden': 'true' }, h('i', { style: { width: at(Math.max(...v)) } }), !free && v.map(g => h('b', { style: { left: at(g) } })), TICKS.map(([g, n]) => h('u', { style: { left: at(Number(g)) } }, n))); }
const TX = t => `${((t + 25) / 110 * 100).toFixed(1)}%`;
const thermometer = () => h('div', { class: 'hz-term', role: 'img', 'aria-label': 'Skala temperatur: zamrażarka −18°C, lodówka do 4°C, między 4 a 63°C poza chłodzeniem najwyżej 2 godziny, gorące danie od 63°C, odgrzewanie do 75°C' }, h('em', { style: { left: TX(4), right: `calc(100% - ${TX(63)})` } }, h('span', {}, nb('poza chłodzeniem maks. 2 h'))), [-18, 4, 63, 75].map(t => h('u', { style: { left: TX(t) } }, h('b', {}, `${t < 0 ? '−' : ''}${Math.abs(t)}°`))));

/** Najbliższe produkty według nazwy, gdy nic nie pasuje: wspólny początek słowa albo podobne pary liter. */
export function nearest(rows, q) {
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  const W = fold(q).split(/[\s(),]+/).filter(x => x.length > 3), pairs = s => new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
  const like = (a, b) => { const A = pairs(a), B = pairs(b); return 2 * [...A].filter(x => B.has(x)).length / (A.size + B.size || 1); };
  return rows.map(r => { const n = fold(r.Produkt), P = n.split(/[\s(),]+/); return { r, k: Math.max(0, ...W.map(w => (P.some(p => p.startsWith(w.slice(0, 4))) ? 1 : Math.max(0, ...P.map(p => like(w, p)))))) }; }).filter(x => x.k >= .5).sort((a, b) => b.k - a.k).slice(0, 6).map(x => x.r);
}

/** @param {HTMLElement} root @param {any} ctx @param {any} S tabela bezpieczeństwa @param {any} G poradnik (tylko w widoku Poradnik) */
export function renderSafetyHz(root, ctx, S, G) {
  root.classList.add('is-hz'); const par = ctx.params, mode = par.get('m') || 'karty', st = { q: par.get('q') || '', s: par.get('s') || '', p: par.get('p') || '', all: false }, sections = [...new Set(S.rows.map(r => r.section))];
  const url = (o = {}) => { const p = new URLSearchParams(Object.entries({ m: mode === 'karty' ? '' : mode, q: st.q, s: st.s, p: st.p, g: par.get('g') || '', ...o }).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)])); return `#/bezpieczenstwo${String(p) ? `?${p}` : ''}`; };
  const Q = () => st.q.trim().toLowerCase(), prod = () => (st.p ? S.product_links[st.p] : null), text = new Map(S.rows.map(r => [r, Object.entries(r).filter(([k]) => k !== 'decisions').map(([, v]) => v).join(' ').toLowerCase()]));
  const pick = () => { const q = Q(), link = prod(), inCat = S.rows.filter(r => (!st.s || r.section === st.s) && (!link || r.Produkt === link)), l = inCat.filter(r => !q || text.get(r).includes(q)); return l.length || !q ? { l, near: false } : { l: nearest(S.rows, q), near: true }; };
  const chapters = () => { const q = Q(); return G.sections.map((x, i) => ({ id: String(i), num: (/^(\d+) · /.exec(x.title) || ['', String(i)])[1], title: x.title.replace(/^\d+ · /, ''), hits: hits(`${x.title}\n${words(x.blocks)}`, q) })).filter(x => !q || x.hits); };
  const clear = () => { location.hash = url({ q: '', s: '', p: '' }); };
  let cur = pick(); const total = () => (mode === 'poradnik' ? [G.sections.length, plural(G.sections.length, 'rozdział', 'rozdziały', 'rozdziałów')] : cur.near ? [0, 'produktów'] : [cur.l.length, plural(cur.l.length, 'produkt', 'produkty', 'produktów')]);

  const find = finder('Szukaj', mode === 'poradnik' ? 'Szukaj w poradniku' : 'Produkt, miejsce albo ryzyko', st.q, v => { st.q = v; if (st.p) st.p = ''; history.replaceState(history.state, '', url({ q: v.trim() })); cur = pick(); const [n, u] = total(), box = root.querySelector('.hz-mh-v'); if (box) { box.children[0].textContent = String(n); box.children[1].textContent = String(u); } list.refresh(); });
  const top = head({ domain: 'diet', name: 'Bezpieczeństwo żywności', main: tabs('Widok', [['karty', 'Limity', url({ m: '', g: '' })], ['tabela', 'Tabela', url({ m: 'tabela', g: '' })], ['poradnik', 'Poradnik', url({ m: 'poradnik', s: '', p: '' })]], mode, 'is-big'), num: total()[0], unit: String(total()[1]), id: ['Limity przechowywania', 'z poziomem dowodów'], under: 34, light: .78, chart: { el: thermometer() }, extra: h('div', { class: 'hz-bz-q', role: 'search' }, find),
    facts: [['Lodówka', '≤ 4°C'], ['Zamrażarka', '−18°C'], ['Poza chłodzeniem', 'maks. 2 h'], ['Odgrzewanie', '70°C / 2 min', 'lub 75°C / 30 s'], ['Lunch w termosie', '> 63°C', 'przy jedzeniu, prosto z patelni']] });

  const state = () => (Q() || st.s || st.p) && h('div', { class: 'hz-bz-n' }, h('p', { role: 'status' }, cur.near ? (cur.l.length ? `Nic nie zawiera „${st.q.trim()}”. Najbliższe produkty według nazwy:` : `Nic nie zawiera „${st.q.trim()}”.`) : `${count(cur.l.length, 'pozycja', 'pozycje', 'pozycji')}${prod() ? `, odesłanie: ${prod()}` : ''}`), btn('Wyczyść filtry', clear, { ic: 'x', cls: 'is-quiet' }));
  function card(r, w) {
    const l = limit(r['FINALNY LIMIT']), rows = [['Po otwarciu', val(r['Po otwarciu'])], ['Po przygotowaniu', val(r['Po przygot.'])], ['Po rozmrożeniu', val(r['Po rozmroż.'])], ['Gdzie', val(r.Gdzie)], ['Temperatura', val(r['Temp.'])], ['Opakowanie', val(r.Opakowanie)], ['Próżnia', val(r['Próżnia'])], ['Meal prep', prep(r.Prep)], ['Ryzyko', val(r['Najważniejsze ryzyko'])]].filter(([, v]) => v);
    return h('article', { class: 'hz-bk', 'data-domain': 'diet' }, h('header', {}, h('h3', {}, w.T(r.Produkt)), val(r.Forma) && h('p', {}, w.T(r.Forma))), h('p', { class: `hz-bk-l${l.main.length > 12 ? ' is-long' : ''}` }, w.T(l.main)), timeScale(l.main),
      (l.ev || l.rest) && h('p', { class: 'hz-bk-d' }, l.ev && h('span', {}, h('span', { class: 'hz-bk-e', 'aria-hidden': 'true' }, [1, 2, 3].map(i => h('i', { class: i <= EVID[l.ev][1] ? 'is-on' : null }))), EVID[l.ev][0]), l.rest && h('b', {}, w.T(l.rest))), h('dl', {}, rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, typeof v === 'string' ? w.T(v) : v)))), r.user_decision && h('p', { class: 'hz-mute' }, `Pozycja z decyzji użytkownika (${(r.decisions || []).join(', ')}).`));
  }
  function cards() {
    const w = writer({ q: Q() }), by = new Map(); for (const r of cur.l) by.set(r.section, [...(by.get(r.section) || []), r]); const all = [...by], show = Q() || st.s || st.p || st.all ? all : all.slice(0, 3), left = all.length - show.length;
    return h('div', { class: 'hz-bz-l' }, state(), show.map(([s, l]) => h('section', {}, h('h2', {}, short(s), s.includes(' — ') && h('span', {}, s.split(' — ')[1])), h('div', { class: 'hz-bk-g' }, l.map(r => card(r, w))))), left > 0 && btn(`Pokaż pozostałe kategorie: ${left}`, () => { st.all = true; list.refresh(); }, { ic: 'chevron-down', cls: 'is-quiet' }));
  }
  function table() {
    const w = writer({ q: Q() });
    return h('div', { class: 'hz-bz-l' }, state(), h('div', { class: 'hz-tab-o hz-bz-to', tabindex: '0', role: 'group', 'aria-label': 'Tabela bezpieczeństwa żywności' }, h('table', { class: 'hz-tab hz-bz-t' }, h('thead', {}, h('tr', {}, S.columns.map(c => h('th', { scope: 'col' }, c)))), h('tbody', {}, cur.l.map(r => h('tr', {}, S.columns.map((c, i) => h(i ? 'td' : 'th', { scope: i ? null : 'row' }, c === 'Prep' && PREP[r[c]] ? prep(r[c]) : w.T(r[c] || '')))))))), h('div', { class: 'hz-acts' }, btn('Drukuj (A4 poziomo)', () => print(), { ic: 'printer', cls: 'is-quiet' })));
  }
  function guide() {
    const w = writer({ q: Q(), tags: true }), items = chapters(), all = G.sections.map((x, i) => ({ id: String(i), num: (/^(\d+) · /.exec(x.title) || ['', String(i)])[1], title: x.title.replace(/^\d+ · /, '') })), g = par.get('g'), curId = g != null && all[Number(g)] ? g : null;
    return h('div', { class: 'hz-bz-l' }, Q() && h('p', { class: 'hz-mute', role: 'status' }, `„${st.q.trim()}”: ${count(items.length, 'rozdział', 'rozdziały', 'rozdziałów')}`), reader({ items, all, cur: curId, auto: items[0]?.id ?? '0', url: id => url({ g: id ?? '' }), domain: 'diet', label: 'Rozdziały poradnika', back: 'Wszystkie rozdziały', none: h('p', { class: 'hz-mute' }, 'Brak wyników w poradniku.'), body: id => [id === '0' && G.intro.map(w.block), G.sections[Number(id)].blocks.map(w.block)] }));
  }
  const list = region(() => (mode === 'poradnik' ? guide() : mode === 'tabela' ? table() : cards()));
  add(root, frame('diet', top, 'is-wiedza', mode !== 'poradnik' && tabs('Kategoria', [['', 'Wszystko', url({ s: '', p: '' }), S.rows.length], ...sections.map(x => /** @type {[string, string, string, number]} */ ([x, short(x), url({ s: x, p: '' }), S.rows.filter(r => r.section === x).length]))], st.s, 'is-wrap'), list.el));
  if (mode === 'poradnik' && par.get('g') != null) toArticle(root);
}
