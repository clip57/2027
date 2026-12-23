// D-131 („Horyzont”, etap 5): „Więcej” — pole na moduł spoza dolnego paska: bieżąca wartość i mały rysunek z tych samych danych co w module; bez danych sama nazwa.
import { add, fmt, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { flat } from '../ui/hz-head.js';
import { nb, svg } from '../ui/hz.js';
import { skyBand } from '../ui/skyline.js';
import { skyRange } from '../ui/sky.js';
import { themePref, THEMES } from '../ui/prefs.js';
import rekomp from '../data/rekomp.json' with { type: 'json' };
import { SRC } from '../core/data.js';
import { inPlan, PLAN_END, PLAN_START, resolveDay } from '../core/resolver.js';
import { addDays, dayShort, diffDays } from '../core/dates.js';
import { dayPoints } from '../core/calc/day-points.js';
import { hhmmNow } from '../core/calc/now.js';
import { dayMinutes } from '../core/calc/week.js';
import { careModel, isDone, progress, stepsFor } from '../core/calc/care.js';
import { allItems, shoppingList } from '../core/calc/inventory.js';
import { scheduleFor } from '../core/calc/supplements.js';
import { stockRows } from './zapasy_tools.js';
import { prepDay } from './mealprep_data.js';
import { model, planOf, total } from './dzis_hz_kit.js';
import { defence, minutes, thesisPlan } from './dzis_hz_panel.js';
import { count, dateText, shoppings } from './dieta_hz_kit.js';

const NAME = { suplementy: 'Suplementy', mealprep: 'Meal prep', rekompozycja: 'Plan rekompozycji' }, MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'], AREAS = ['cfa', 'mpw', 'thesis', 'studies'];
const of = (k, n) => `${k} z ${n}`, pills = (n, ok) => h('span', { class: 'hz-wp' }, Array.from({ length: n }, (_, i) => h('i', { class: i < ok ? 'is-on' : i === ok ? 'is-now' : null })));
const bars = (l, cls = '') => { const mx = Math.max(...l.map(x => x.v), 1); return h('span', { class: `hz-wb ${cls}` }, l.map(x => h('span', { class: x.pin ? 'is-pin' : null }, h('i', { class: x.on ? 'is-on' : x.now ? 'is-now' : null, style: { height: `${x.v ? Math.max(6, x.v / mx * 100).toFixed(1) : 0}%` } }), x.label && h('b', {}, x.label)))); };

/** Wartość, opis, rysunek i położenie światła każdego pola. @type {Record<string, (c: any) => { v?: string, o?: string|null, pic?: any, f?: number, cls?: string }>} */
const TILES = {
  dzis: c => ({ v: dateText(c.today), o: 'plan dnia' }),
  dieta: c => ({ v: c.r.kcal ? `${fmt(c.r.kcal)} kcal` : undefined, o: c.r.noDiet ? 'dziś bez diety' : 'posiłki i makroskładniki' }),
  trening: c => ({ v: c.r.sessionLabel || 'Bez treningu', o: 'sesja, statystyki i historia' }),
  kalendarz: c => {
    const D = Array.from({ length: 14 }, (_, i) => addDays(c.today, i)).filter(inPlan).map(d => ({ d, m: dayMinutes(dayPoints(resolveDay(d))) })), all = m => AREAS.reduce((a, k) => a + m[k], 0), mx = Math.max(...D.map(x => all(x.m)), 1), sum = D.reduce((a, x) => a + all(x.m), 0); if (!sum) return { o: 'miesiąc po miesiącu', cls: 'is-wide is-sky' };
    return { v: `${fmt(sum / 60)} h`, o: `nauki, pisania i studiów w ciągu ${D.length} dni`, cls: 'is-wide is-sky', f: .036, pic: h('span', { class: 'hz-wd' }, D.map((x, i) => h('span', { class: i ? null : 'is-now' }, h('span', {}, AREAS.slice().reverse().map(k => x.m[k] > 0 && h('i', { 'data-domain': k, style: { height: `${(x.m[k] / mx * 100).toFixed(1)}%` } }))), h('b', {}, i ? dayShort(x.d) : 'dziś')))) };
  },
  suplementy: c => { const g = scheduleFor(c.today), D = g.flatMap(x => x.doses), m = model(c, c.today), k = D.filter(m.taken).length, nx = g.find(x => x.time >= hhmmNow() && x.doses.some(d => !m.taken(d))); return D.length ? { v: of(k, D.length), o: k === D.length ? 'na dziś komplet' : nx ? `następne o ${nx.time}` : 'pory na dziś minęły', pic: pills(D.length, k), f: (k + .5) / D.length } : { o: 'dziś bez dawek' }; },
  pielegnacja: c => { const M = careModel(c.store?.state?.careDefs || []), d = c.store?.state?.careDone || {}, l = inPlan(c.today) ? stepsFor(M, c.today) : [], p = progress(l, d, c.today), nx = l.find(s => !s.asNeeded && !isDone(d, c.today, s.id)); return p.total ? { v: of(p.done, p.total), o: nx ? nb(nx.text) : 'na dziś komplet', pic: pills(p.total, p.done), f: (p.done + .5) / p.total } : { o: M.empty ? 'plan z pliku użytkownika' : 'dziś bez kroków' }; },
  zapasy: c => {
    const inv = c.store?.state?.inv, items = [...allItems(), ...(c.store?.state?.catalogUser || [])], rows = c.store ? stockRows(c.store, items, c.today) : [], shop = shoppings(c.today)[0]; if (!rows.some(r => r.st != null)) return { o: 'stany i lista zakupów' };
    const buy = shoppingList(inv, c.today, items).length, urgent = rows.filter(r => r.status === 'CRITICAL').length, l = rows.filter(r => r.st != null && r.fc && r.fc.days !== Infinity && r.daily > 0).map(r => (r.st > 0 ? r.fc.days : 0)).sort((a, b) => a - b).slice(0, 26), S = 28, h1 = 66 / Math.max(1, l.length), at = shop ? Math.min(shop.inDays, S) / S * 150 : null;
    return { v: `${buy} do kupienia`, o: [shop && `zakupy ${dateText(shop.date)}, ${shop.from}`, urgent && count(urgent, 'pilna', 'pilne', 'pilnych')].filter(Boolean).join(', '), f: .02, pic: svg('svg', { viewBox: '0 0 150 66', preserveAspectRatio: 'none', class: 'hz-wz' }, l.map((d, i) => svg('rect', { x: 0, y: (i * h1).toFixed(2), width: Math.max(2, Math.min(d, S) / S * 150).toFixed(1), height: Math.max(.6, h1 - .8).toFixed(2), class: shop && d < shop.inDays ? 'is-low' : null })), at != null && svg('rect', { x: at.toFixed(1), y: 0, width: 1.2, height: 66, class: 'is-shop' })) };
  },
  mealprep: c => { if (!c.store) return {}; const K = prepDay(c.store, c.today).cards, l = K.flatMap(k => k.steps), ok = l.filter(x => x.done).length, nx = K.find(k => k.steps.some(x => !x.done)); return l.length ? { v: of(ok, l.length), o: 'kroków przygotowania dziś', f: Math.max(.04, ok / l.length), pic: h('span', { class: 'hz-ww' }, K.map(k => h('span', { class: k === nx ? 'is-now' : null }, k.steps.map(x => h('i', { class: x.done ? 'is-on' : null }))))) } : { o: 'dziś bez przygotowania' }; },
  bezpieczenstwo: () => { const n = SRC.safety.rows.length, at = t => `${((t + 25) / 110 * 100).toFixed(1)}%`; return { v: count(n, 'produkt', 'produkty', 'produktów'), o: 'limity przechowywania i poradnik', f: .9, pic: h('span', { class: 'hz-wtm' }, h('em', { style: { left: at(4), right: `calc(100% - ${at(63)})` } }), [-18, 4, 63, 75].map(t => h('u', { style: { left: at(t) } }))) }; },
  rekompozycja: c => { const F = SRC.phases.phases, end = diffDays(PLAN_START, PLAN_END), n = rekomp.sections.length, H = [34, 58, 100]; return { v: c.r.phase == null ? undefined : `Faza ${c.r.phase}`, o: `${count(n, 'sekcja', 'sekcje', 'sekcji')}: dieta, trening, sen, monitoring`, f: .62, pic: h('span', { class: 'hz-wf' }, F.map((f, i) => h('i', { class: c.today >= f.from ? 'is-on' : null, style: { flex: Math.max(20, (F[i + 1] ? diffDays(PLAN_START, F[i + 1].from) : end) - Math.max(0, diffDays(PLAN_START, f.from))), height: `${H[i] ?? 100}%` } }, h('b', {}, String(f.phase))))) }; },
  praca: c => { const D = defence(), T = thesisPlan(), W = {}; let min = 0; for (const x of T) { const w = Math.floor(diffDays('2026-11-23', x.d) / 7), m = minutes(x.l); W[w] = (W[w] || 0) + m; min += m; } const k = Object.keys(W).map(Number), n = D ? diffDays(c.today, D) : -1, l = Array.from({ length: k[k.length - 1] - k[0] + 1 }, (_, i) => ({ from: addDays('2026-11-23', (k[0] + i) * 7), v: W[k[0] + i] || 0 }));
    return { v: `${fmt(Math.floor(min / 60))} h`, o: `w planie${n > 0 ? `, obrona za ${count(n, 'dzień', 'dni', 'dni')}` : n === 0 ? ', obrona dziś' : ''}`, cls: 'is-wide', f: .72, pic: bars(l.map(w => { const e = addDays(w.from, 6); return { v: w.v, on: e < c.today, now: w.from <= c.today && e >= c.today, pin: D && D >= w.from && D <= e, label: Number(e.slice(8)) <= 7 ? MONTHS[Number(e.slice(5, 7)) - 1] : null }; }), 'is-lab') }; },
  mpw: c => study(c, 'MPW'), cfa: c => study(c, 'CFA'),
  dane: c => { const l = c.store?.allEvents() || [], m = {}; for (const e of l) { const d = String(e.at || '').slice(0, 10); m[d] = (m[d] || 0) + 1; } return { v: l.length ? count(l.length, 'zapis', 'zapisy', 'zapisów').replace(/^\d+/, x => fmt(Number(x))) : undefined, o: 'plik, chmura, kopie, diagnostyka', f: .98, pic: l.length ? bars(Array.from({ length: 28 }, (_, i) => ({ v: m[addDays(c.today, i - 27)] || 0, on: true }))) : null }; },
  stojak: () => ({ v: 'Zegar planu', o: 'telefon poziomo, bieżące zajęcie i czas', pic: h('span', { class: 'hz-wo' }, h('i', {}), h('i', {}), h('i', {})), f: .5 }),
  ustawienia: c => ({ v: (THEMES.find(t => t[0] === themePref()) || THEMES[0])[1], o: 'motyw, tekst, dźwięk, ekran startowy', cls: 'is-band', pic: skyBand(skyRange(c.today, 0, 1439, 36)) }),
};
function study(c, name) { const P = planOf({ egzamin: name }), D = c.store?.state?.[P.fields.done] || new Set(), n = total(P), T = {}; for (const b of P.D.bloki) { const w = Math.floor(diffDays('2026-11-23', b.data) / 7); (T[w] ||= { v: 0, ok: 0 }).v++; if (D.has(b.nr)) T[w].ok++; } const k = P.D.bloki.filter(b => D.has(b.nr)).length, now = Math.floor(diffDays('2026-11-23', c.today) / 7), l = Object.entries(T); return { v: of(k, n), o: `${plural(n, 'bloku', 'bloków', 'bloków')} planu`, pic: bars(l.map(([w, x]) => ({ v: x.v, on: x.ok >= x.v / 2, now: Number(w) === now }))), f: Math.max(.04, Math.min(.96, l.filter(([w]) => Number(w) < now).length / l.length)) }; }

const ORDER = ['kalendarz', 'suplementy', 'pielegnacja', 'zapasy', 'mealprep', 'bezpieczenstwo', 'rekompozycja', 'praca'];
/** @param {HTMLElement} root @param {any} ctx `modules` — moduły spoza dolnego paska */
export function renderMoreHz(root, ctx) {
  flat(root); const c = { ...ctx, r: resolveDay(ctx.today) }, list = [...ctx.modules.map(m => ({ id: m.id, name: NAME[m.id] || m.name, icon: m.icon, domain: ['dane', 'dzis'].includes(m.id) ? 'home' : m.id === 'suplementy' ? 'care' : m.domain, href: `#/${m.id}` })), { id: 'praca', name: 'Praca dyplomowa', icon: 'pencil', domain: 'thesis', href: '#/mpw?v=praca' }, { id: 'stojak', name: 'Widok na stojak', icon: 'monitor', domain: 'regen', href: '#/stojak' }, { id: 'ustawienia', name: 'Ustawienia', icon: 'settings', domain: 'home', href: '#/ustawienia' }];
  const pos = m => { const i = ORDER.indexOf(m.id); return i < 0 ? ORDER.length : i; }, L = list.map((m, i) => ({ m, i })).sort((a, b) => pos(a.m) - pos(b.m) || a.i - b.i).map(x => x.m), rest = L.filter(m => !ORDER.includes(m.id)).length;
  const tile = m => { let t = /** @type {any} */ ({}); try { t = TILES[m.id]?.(c) || {}; } catch (e) { console.error(e); }
    return h('a', { href: m.href, class: `hz-w ${t.cls || ''}${ORDER.includes(m.id) ? '' : ` is-q${Math.min(4, rest)}`}`.trim(), 'data-domain': m.domain, style: { '--f': (t.f ?? .5).toFixed(3) } }, h('span', { class: 'hz-w-n' }, icon(m.icon, { size: 22 }), h('b', {}, m.name)), h('span', { class: 'hz-w-r', 'aria-hidden': 'true' }, t.pic), t.v && h('strong', { class: /\S{8}/.test(t.v) ? 'is-long' : null }, t.v.replace(/\u00a0/g, ' ')), t.o && h('span', { class: 'hz-w-o' }, nb(t.o))); };
  add(root, h('header', { class: 'hz-fh is-more' }, h('h1', {}, 'Więcej'), ctx.search), h('nav', { class: 'hz-wg', 'aria-label': 'Moduły' }, L.map(tile)), h('div', { class: 'hz-w-t' }, h('span', {}, 'Motyw'), ctx.themeSwitch(false)));
}
