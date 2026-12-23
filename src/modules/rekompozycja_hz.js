// D-131 („Horyzont”, etap 5): Plan rekompozycji — bieżąca faza z kaloriami dzień po dniu, spis sekcji z trafieniami i artykuł z tabelami jako przyrządami.
// Treść, pakiet prywatny i adresy (`s`, `q`) jak w rekompozycja.js; `s=all` — cały dokument (wydruk, odpowiednik „Rozwiń wszystko”).
import { add, fmt, h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, finder, link } from '../ui/hz.js';
import { head } from '../ui/hz-head.js';
import { columns, probe } from '../ui/hz-chart.js';
import { region } from '../ui/patch.js';
import { SRC } from '../core/data.js';
import { PLAN_END, PLAN_REAL_START, PLAN_START, resolveDay } from '../core/resolver.js';
import { addDays, diffDays, longDate, shortDate, weekday } from '../core/dates.js';
import { count, dateText, frame } from './dieta_hz_kit.js';
import { hits, packBlocks, reader, toArticle, words, writer } from './wiedza_hz.js';

const SPAN = 24 * 7 + 1;
/** Kalorie dzień po dniu: 24 tygodnie od początku planu, później okno kończące się 8 tygodni po dziś. */
function calories(today) { const from = diffDays(PLAN_START, today) > 140 ? addDays(today, -112) : PLAN_START, out = []; for (let d = from; d <= PLAN_END && out.length < SPAN; d = addDays(d, 1)) { const r = resolveDay(d); out.push({ d, v: r.noDiet || r.outside ? 0 : r.kcal || 0, phase: r.phase, diet: r.dietVariant, label: r.sessionLabel }); } return out; }

/** @param {HTMLElement} root @param {any} ctx @param {any} R treść planu */
export function renderRecompHz(root, ctx, R) {
  root.classList.add('is-hz'); const { today, params } = ctx, pack = ctx.store?.state?.privatePack || null, r = resolveDay(today), F = SRC.phases.phases, phase = r.phase ?? 0, f = F.find(x => x.phase === phase) || F[0], next = F.find(x => x.from > today), st = { q: params.get('q') || '' }, cur = params.get('s'), Q = () => st.q.trim().toLowerCase();
  const url = (id, q = st.q.trim()) => { const p = new URLSearchParams([['s', id || ''], ['q', q]].filter(([, v]) => v)); return `#/rekompozycja${String(p) ? `?${p}` : ''}`; };
  const K = calories(today), i0 = Math.max(0, K.findIndex(x => x.d === today)), pic = columns(K.map(x => ({ v: x.v, on: x.d <= today })), { height: 132 }), bands = F.map((x, j) => { const a = Math.max(0, x.from <= K[0].d ? 0 : K.findIndex(k => k.d === x.from)), n = F[j + 1], z = !n ? K.length : n.from <= K[0].d ? 0 : K.findIndex(k => k.d === n.from); return (z < 0 ? K.length : z) > a ? { x, a, z: z < 0 ? K.length : z } : null; }).filter(Boolean);
  const chart = probe(h('div', { class: 'hz-rk-c' }, h('div', { class: 'hz-rk-f', 'aria-hidden': 'true' }, bands.map(({ x, a, z }) => h('span', { style: { left: `${a / K.length * 100}%`, width: `${(z - a) / K.length * 100}%` } }, (z - a) / K.length < .18 && h('span', { class: 'is-short' }, String(x.phase)), h('span', { class: (z - a) / K.length < .18 ? 'is-long' : null }, `faza ${x.phase}`)))), pic.svg), { label: 'Kalorie dzień po dniu', n: K.length, start: i0, cls: 'is-pn', onMove: pic.move, onPick: i => { location.hash = `#/dieta?d=${K[i].d}`; }, read: i => [dateText(K[i].d), K[i].v ? `${fmt(K[i].v)} kcal, dieta ${K[i].diet}` : 'bez diety', K[i].phase != null && `faza ${K[i].phase}`, K[i].label] });
  const D = Array.from({ length: 7 }, (_, i) => resolveDay(addDays(today, i))).filter(d => d.phase === phase && !d.noDiet && d.kcal), type = v => { const d = D.find(x => x.dietVariant === v); return d && [`${fmt(d.kcal)} kcal`, `białko ${fmt(d.meals.reduce((a, m) => a + m.total.p, 0))} g`]; }, T = type('T'), N = type('NT');
  const before = today < f.from, top = head({ domain: 'train', name: 'Plan rekompozycji', main: h('p', { class: 'hz-rk-t', 'aria-hidden': 'true' }, 'Plan rekompozycji'), num: phase, unit: 'faza', id: [`od ${dateText(f.from)}`, !before && `${diffDays(f.from, today) + 1}. dzień fazy`, next ? `faza ${next.phase} od ${shortDate(next.from)}` : 'do końca planu'], light: chart.light, chart,
    facts: [T && ['Dzień treningowy', ...T], N && ['Dzień bez treningu', ...N], D.length > 0 && ['Średnio w tygodniu', `${fmt(D.reduce((a, d) => a + d.kcal, 0) / D.length)} kcal`], ['Dokument', count(R.sections.length, 'sekcja', 'sekcje', 'sekcji'), `realny początek ${longDate(PLAN_REAL_START)}`]] });

  const text = new Map(R.sections.map(s => [s.id, `${s.title}\n${words(s.blocks || [])}`])), ses = String(r.sessionName || ''), now = s => ses.length > 3 && (s.title.startsWith(ses) || (/^Rower/.test(ses) && s.title === 'Cardio') || (/basen/i.test(ses) && s.title === 'Basen'));
  const body = (id, w) => { const s = R.sections.find(x => x.id === id); if (!s.private) return s.blocks.map(w.block); const p = pack?.sections?.find(x => x.id === `rek-${id}`); return p ? packBlocks(p.blocks).map(w.block) : h('p', { class: 'hz-ks-m is-block' }, icon('lock-keyhole', { size: 18 }), h('span', {}, 'Ta sekcja jest w pakiecie prywatnym. Zaimportuj plik 2027-prywatne.json w module ', h('a', { href: '#/dane' }, 'Dane i synchronizacja'), '.')); };
  const view = region(() => {
    const q = Q(), w = writer({ q, pack, phase, dow: (weekday(today) + 6) % 7 }), found = R.sections.filter(s => !q || text.get(s.id).toLowerCase().includes(q)), items = found.map(s => ({ id: s.id, num: String(s.num), title: s.title, now: now(s), hits: hits(text.get(s.id), q), note: now(s) ? 'dziś' : s.private ? 'pakiet prywatny' : null }));
    const status = h('p', { class: 'hz-mute', role: 'status' }, !q ? '' : found.length ? `„${st.q.trim()}”: ${count(found.length, 'sekcja', 'sekcje', 'sekcji')}` : `Brak „${st.q.trim()}” w treści planu (fragmenty z pakietu prywatnego nie są przeszukiwane).`);
    if (cur === 'all') return h('div', { class: 'hz-ks-w' }, h('div', { class: 'hz-acts' }, link('Spis sekcji', url(null), { ic: 'chevron-left', cls: 'is-quiet' }), btn('Drukuj', () => print(), { ic: 'printer', cls: 'is-quiet' })), status, found.map(s => h('article', { class: 'hz-ks-a', 'data-domain': 'train' }, h('header', {}, h('b', {}, String(s.num)), h('h2', {}, s.title)), body(s.id, w))));
    return h('div', { class: 'hz-ks-w' }, status, reader({ items, all: R.sections.map(s => ({ id: s.id, num: String(s.num), title: s.title })), cur: R.sections.some(s => s.id === cur) ? cur : null, auto: (found.find(s => !s.private) || found[0])?.id ?? null, url, domain: 'train', label: 'Sekcje planu', back: 'Wszystkie sekcje', none: null, body: id => body(id, w), after: found.length > 0 && link(q ? 'Wszystkie trafienia razem' : 'Cały dokument', url('all'), { ic: 'book-open', cls: 'is-quiet' }) }));
  });
  add(root, frame('train', top, 'is-wiedza', !pack && h('p', { class: 'hz-ks-m is-block' }, icon('lock-keyhole', { size: 18 }), h('span', {}, 'Pakiet prywatny nie jest zaimportowany, część treści jest ukryta. ', h('a', { href: '#/dane' }, 'Import w Danych'))), h('div', { role: 'search' }, finder('Szukaj w planie', 'Szukaj w planie (np. kreatyna, sen, sauna)', st.q, v => { st.q = v; history.replaceState(history.state, '', url(cur)); view.refresh(); })), view.el));
  if (cur) toArticle(root);
}
