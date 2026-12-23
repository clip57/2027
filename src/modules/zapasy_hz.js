// D-129 („Horyzont”, etap 3): Zapasy — ile kupić, wykres „na ile wystarczy”, filtry i pozycje; lista zakupów na pełnym ekranie (`a=zakupy`).
// Liczby i zapisy te same co w stylu „Poprzedni” (zapasy_tools.js, core/calc/inventory.js); po zmianie jednej pozycji odświeżane są nagłówek, liczniki i ta pozycja.
import { add, clear, fmt, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { region, swap } from '../ui/patch.js';
import { btn, choose, finder, link, nb, svg } from '../ui/hz.js';
import { head, tabs } from '../ui/hz-head.js';
import { probe } from '../ui/hz-chart.js';
import { allItems, lastOperation, nextShopping, shoppingList } from '../core/calc/inventory.js';
import { inPlan, PLAN_END, PLAN_START, resolveDay } from '../core/resolver.js';
import { addDays, diffDays, longDate } from '../core/dates.js';
import { beforeShop, count, dateText, daysWord, dietTabs, frame, lasts, shoppings } from './dieta_hz_kit.js';
import { SORTS, sorter, stockRows, zapasyTools } from './zapasy_tools.js';
import { itemEl } from './zapasy_hz_item.js';
import { shopView } from './zapasy_hz_shop.js';

const SPAN = 28, FIRST = 18;                    // dni na wykresie; pozycje przed „Pokaż pozostałe”
const STATES = [['all', 'Wszystkie'], ['shop', 'Do kupienia'], ['CRITICAL', 'Pilne'], ['WARNING', 'Średnie'], ['OK', 'W normie'], ['UNKNOWN', 'Bez stanu']];
let all = false;

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderZapasyHz(root, ctx) {
  root.classList.add('is-hz'); const { store, today, params } = ctx;
  const s = /** @type {any} */ ({ ctx, store, today, items: [...allItems(), ...(store.state.catalogUser || [])], day: resolveDay(today), shops: shoppings(today) }); s.shop = s.shops[0] || null;
  const compute = () => { s.rows = stockRows(store, s.items, today); s.list = shoppingList(store.state.inv, today, s.items); s.ids = new Set(s.list.map(x => x.id)); s.last = lastOperation(store.allEvents()); s.byId = new Map(s.rows.map(r => [r.it.id, r])); }; compute();
  // Po końcu slotu zakupów najbliższe zakupy przesuwają się — prognozy „przed zakupami” liczone od nowa
  const key = () => { const n = new Date(); return nextShopping(today, n.getHours(), n.getMinutes()).date; }, key0 = key(); ctx.tick?.(() => { if (key() !== key0) ctx.soft?.(); });
  let paint = /** @type {(prods?: string[]) => void} */ (() => ctx.rerender());
  s.tools = zapasyTools(ctx, { items: s.items, day: s.day, rows: () => s.rows, refresh: prods => { compute(); paint(prods); }, err: e => ctx.flash(e.message || String(e), 'err') });
  if (params.get('a') === 'zakupy') return shopView(root, s);
  if (params.get('a') === 'dodaj') { const p = new URLSearchParams(params); p.delete('a'); history.replaceState(history.state, '', `#/zapasy${p.size ? `?${p}` : ''}`); setTimeout(() => s.tools.addDialog(), 0); }

  const f = { c: params.get('c') || '', sort: params.get('sort') || 'days', s: params.get('s') || 'all', q: params.get('q') || '' }, url = o => { const p = new URLSearchParams({ ...f, ...o }); for (const [k, v] of [...p]) if (!v || (k === 's' && v === 'all') || (k === 'sort' && v === 'days')) p.delete(k); return `#/zapasy${p.size ? `?${p}` : ''}`; };
  const num = k => (k === 'all' ? s.rows.length : k === 'shop' ? s.list.length : s.rows.filter(r => r.status === k).length), cats = [...new Set(s.items.map(i => i.category).filter(Boolean))];
  // `swap` przenosi otwarte sekcje wewnątrz fragmentu, a tu sekcją jest sam fragment
  const top = region(() => header(s)), chips = region(() => tabs('Stan zapasu', STATES.filter(([k]) => k !== 'UNKNOWN' || num(k)).map(([k, n]) => /** @type {[string, string, string, number]} */ ([k, n, url({ s: k }), num(k)])), f.s)), tools = region(() => { const was = /** @type {HTMLDetailsElement | null} */ (root.querySelector('#zap-wiecej'))?.open, d = actions(s); if (was) d.open = true; return d; }), box = h('div', { class: 'hz-zps' }), info = h('div', { role: 'status', class: 'hz-mute' });
  const shown = () => { const q = f.q.trim().toLowerCase(), cmp = sorter(id => s.ids.has(id)); return s.rows.filter(r => (!f.c || r.it.category === f.c) && (f.s === 'all' || (f.s === 'shop' ? s.ids.has(r.it.id) : r.status === f.s)) && (!q || r.it.name.toLowerCase().includes(q))).sort(cmp[f.sort] || cmp.days); };
  const els = new Map(), one = r => { const e = itemEl(s, r); els.set(r.it.id, e); return e; };
  const fill = () => { const l = shown(), cut = !all && !f.q && l.length > FIRST + 4; els.clear(); clear(box); info.textContent = l.length ? '' : 'Brak pozycji pasujących do wyboru.'; add(box, (cut ? l.slice(0, FIRST) : l).map(one)); if (cut) add(box, btn(`Pokaż pozostałe: ${l.length - FIRST}`, () => { all = true; fill(); }, { ic: 'chevron-down', cls: 'is-quiet' })); };
  paint = prods => { top.refresh(); chips.refresh(); tools.refresh(); for (const id of prods || []) { const r = s.byId.get(id), e = els.get(id); if (r && e) els.set(id, swap(e, itemEl(s, r))); } };
  s.repaint = paint;
  add(root, frame('diet', top.el, 'is-zapasy', h('div', { class: 'hz-zpf', role: 'search' }, h('div', { class: 'hz-filt' }, finder('Szukaj pozycji', 'Szukaj pozycji', f.q, v => { f.q = v; history.replaceState(history.state, '', url({ q: v.trim() })); fill(); }),
    choose('Kategoria', [['', 'Wszystkie'], ...cats.map(c => /** @type {[string, string]} */ ([c, c]))], f.c, v => { location.hash = url({ c: v }); }), choose('Kolejność', /** @type {[string, string][]} */ (SORTS), f.sort, v => { location.hash = url({ sort: v }); })),
  h('div', { class: 'hz-zpf-t' }, chips.el), h('p', { class: 'hz-mute', id: 'hz-stan' }, 'Stan to ilość na koniec dzisiejszego dnia. Od jutra zużycie odlicza się samo z planu.'), tools.el), info, box)); fill();
}

// Największa liczba to pozycje do kupienia; wykres — linia na pozycję, od najkrótszego zapasu, pionowe kreski to zakupy
function header(s) {
  const { rows, shops, shop, today } = s, l = rows.filter(r => r.st != null && r.fc && r.fc.days !== Infinity && r.it.tracked !== false && r.daily > 0).sort((a, b) => a.fc.days - b.fc.days), first = l[0], low = rows.filter(r => beforeShop(r, shop)), known = rows.some(r => r.st != null), n = k => String(rows.filter(r => r.status === k).length);
  const id = shop ? [`Zakupy ${dateText(shop.date)}`, `${shop.from}–${shop.to}`, shop.inDays ? `za ${daysWord(shop.inDays)}` : 'dziś'] : ['Bez zakupów w planie', today > PLAN_END ? `plan zakończył się ${longDate(PLAN_END)}` : today < PLAN_START ? `plan zaczyna się ${longDate(PLAN_START)}` : 'to już koniec planu'];
  const early = first && shop && beforeShop(first, shop) ? Math.max(1, diffDays(first.st > 0 ? first.fc.runOut || today : today, shop.date)) : 0;
  return head({ domain: 'diet', name: 'Zapasy', main: dietTabs('zapasy'), num: s.list.length, unit: 'do kupienia', id, chart: l.length > 1 && inPlan(today) ? chart(l, shops, shop, today) : null, light: .14,
    title: !known ? 'Ustaw stany pozycji' : first ? first.it.name : 'Wystarczy do następnych zakupów', sub: !known ? 'Prognozy i lista zakupów pojawią się po wpisaniu ilości.' : first && [h('b', {}, nb(`${fmt(first.st, 1)} ${first.it.unit}`)), `, ${lasts(first)}`, early > 0 && nb(`, ${daysWord(early)} przed zakupami`)],
    actions: known && link('Lista zakupów', '#/zapasy?a=zakupy', { ic: 'shopping-cart', cls: 'is-main' }), facts: known && [['Pilne', n('CRITICAL')], ['Średnie', n('WARNING')], ['W normie', n('OK')], ['Braki przed zakupami', String(low.length)], ['Brak teraz', String(rows.filter(r => r.st != null && r.st <= 0 && r.it.tracked !== false).length)]] });
}
function chart(l, shops, shop, today) {
  const rh = matchMedia('(min-width: 700px)').matches ? 4.4 : 3.3, H = Math.round(l.length * rh), w = r => Math.max(1.5, Math.min(SPAN, r.st > 0 ? r.fc.days : 0) * 10), bars = l.map((r, i) => svg('rect', { x: 0, y: (i * rh).toFixed(1), width: w(r).toFixed(1), height: (rh - 1.1).toFixed(1), class: beforeShop(r, shop) ? 'is-low' : null }));
  const hand = h('i', { class: 'hz-zw-h', 'aria-hidden': 'true' }), marks = shops.filter(x => x.inDays <= SPAN), at = d => d / SPAN, big = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, edge = matchMedia('(min-width: 700px)').matches ? .83 : 1 - .17 * Math.max(1, big);   // większe pismo na telefonie: data bez miejsca do krawędzi zostaje samą kreską
  const el = h('div', { class: 'hz-zw' }, svg('svg', { viewBox: `0 0 ${SPAN * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('defs', {}, svg('linearGradient', { id: 'hz-zg', gradientUnits: 'userSpaceOnUse', x1: 0, x2: SPAN * 10, y1: 0, y2: 0 }, [0, 34, 100].map((o, i) => svg('stop', { offset: `${o}%`, class: `hz-zg-${i}` })))), bars),
    marks.map((x, i) => h('u', { style: { left: `${(at(x.inDays) * 100).toFixed(2)}%` }, 'aria-hidden': 'true' }, (at(x.inDays) < edge || !i) && h('span', { class: at(x.inDays) > edge ? 'is-end' : null }, dateText(x.date)))), hand);
  const ends = i => l.filter(r => Math.floor(r.st > 0 ? r.fc.days : 0) === i);
  return probe(el, { label: 'Zapasy w czasie: co i kiedy się kończy', n: SPAN, start: 0, cls: 'is-zw', onMove: i => { const e = new Set(ends(i)); bars.forEach((b, j) => b.classList.toggle('is-on', e.has(l[j]))); hand.style.left = `${(at(i) * 100).toFixed(2)}%`; },
    read: i => { const e = ends(i); return [i ? dateText(addDays(today, i)) : 'Dziś', e.length ? `${plural(e.length, 'kończy się', 'kończą się', 'kończy się')} ${e.length}: ${e.slice(0, 3).map(r => r.it.name).join(', ')}${e.length > 3 ? ` i ${e.length - 3} więcej` : ''}` : 'nic się nie kończy']; } });
}

// Rzadsze działania w jednym rozwijanym miejscu — komplet funkcji stylu „Poprzedni”
function actions(s) {
  const t = s.tools, b = (label, ic, run, o = {}) => btn(label, run, { ic, cls: 'is-quiet', ...o });
  return h('details', { class: 'hz-more', id: 'zap-wiecej' }, h('summary', {}, h('span', {}, 'Więcej działań'), icon('chevron-down', { size: 20 })), h('div', { class: 'hz-more-b' },
    h('div', { class: 'hz-acts' }, b('Dodaj pozycję', 'plus', () => t.addDialog()), b('Paragon', 'receipt', () => t.receiptDialog()), b('Cofnij', 'undo-2', () => t.undo(s.last), { disabled: !s.last || null, 'aria-label': 'Cofnij ostatnią zmianę zapasów' }), b('Historia', 'history', () => t.historyDialog()), b('Raport do schowka', 'clipboard-list', () => t.aiStatus()), b('Kopia', 'save', () => t.backupDialog())),
    s.last && h('p', { class: 'hz-mute' }, `Ostatnia zmiana: ${t.opText(s.last)}`),
    h('h3', {}, 'Korekta zużycia dnia'), h('p', { class: 'hz-mute' }, `${dateText(s.today)}, ${s.day.outside ? 'poza planem' : `${s.day.dietVariant === 'T' ? 'dzień treningowy' : 'dzień nietreningowy'}, Faza ${s.day.phase ?? 0}`}. Użyj, gdy rzeczywiste zużycie różni się od planu o cały dzień.`),
    h('div', { class: 'hz-acts' }, b('Cofnij zużycie dnia', 'plus', () => t.save('inv.dayshift', { date: s.today, dir: 1 }, 'Cofnięto zużycie jednego dnia.')), b('Odlicz zużycie dnia', 'minus', () => t.save('inv.dayshift', { date: s.today, dir: -1 }, 'Odliczono zużycie jednego dnia.'))),
    h('h3', {}, 'Wszystkie pozycje naraz'), h('div', { class: 'hz-acts' }, b('Zeruj stany', 'refresh-cw', t.zeroAll), b('Fabryczna lista', 'list-checks', t.factoryList)), h('p', { class: 'hz-mute' }, `${count(s.items.length, 'pozycja', 'pozycje', 'pozycji')}, w tym własne: ${(s.store.state.catalogUser || []).length}.`)));
}
