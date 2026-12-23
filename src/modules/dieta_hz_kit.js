// D-129 („Horyzont”): części wspólne grupy Dieta — zakładki czterech modułów, zapas słowami, kolejne zakupy i pasek „na ile wystarczy”.
import { h, plural } from '../ui/dom.js';
import { link, nb, roundLink } from '../ui/hz.js';
import { tabs, watchScene } from '../ui/hz-head.js';
import { forecast, nextShopping, statusInfo, stockInfo } from '../core/calc/inventory.js';
import { consumptionForDay } from '../core/calc/consumption.js';
import { catalogById } from '../core/data.js';
import { inPlan } from '../core/resolver.js';
import { addDays, dayName, dayShort, diffDays, shortDate } from '../core/dates.js';

export const dietTabs = cur => tabs('Dieta', [['dieta', 'Posiłki', '#/dieta'], ['suplementy', 'Suplementy', '#/suplementy'], ['zapasy', 'Zapasy', '#/zapasy'], ['mealprep', 'Meal prep', '#/mealprep']], cur, 'is-big is-4');
export const dateText = d => `${dayShort(d)} ${shortDate(d)}`;
export const count = (n, a, b, c) => `${n} ${plural(n, a, b, c)}`;
export const daysWord = n => count(n, 'dzień', 'dni', 'dni');
/** Scena modułu: nagłówek na niebie dziedziny, pod nim treść. */
export const frame = (domain, top, cls, ...body) => { const sc = h('div', { class: 'hz-scene is-mod', 'data-domain': domain }, top); watchScene(sc); return [sc, h('div', { class: `hz-view ${cls}` }, body)]; };

/** Najbliższe zakupy i trzy następne z planu dnia; po końcu planu lista jest pusta. */
export function shoppings(today, now = new Date()) {
  const out = []; let x = nextShopping(today, now.getHours(), now.getMinutes());
  for (let i = 0; i < 4 && x.from && inPlan(x.date); i++) { out.push(x); const n = nextShopping(addDays(x.date, 1), 0, 0); x = { ...n, inDays: diffDays(today, n.date) }; }
  return out;
}

/** „do śr 20.01”, „brak od 10.01”, „tylko na dziś” — z tych samych obliczeń co lista zapasów (`stockRows`). */
export const lasts = r => (r.st == null ? 'bez stanu' : r.st <= 0 ? (r.si?.shortSince ? `brak od ${dateText(r.si.shortSince)}` : 'brak') : r.fc?.lastCovered ? `do ${dateText(r.fc.lastCovered)}` : r.fc?.runOut ? 'tylko na dziś' : 'nie jest zużywane');
/** Stan produktu z Zapasów w kształcie wiersza `stockRows`; `null` — bez stanu albo poza śledzeniem. */
export function stockRow(inv, prod, today) { const it = catalogById[prod]; if (!inv || !it || it.tracked === false) return null; const si = stockInfo(inv, prod, today); if (!si) return null; const fc = forecast(prod, si.qty, today), info = statusInfo(it, si.qty, fc); return { it, si, st: si.qty, fc, info, status: info.code, daily: consumptionForDay(today)[prod] ?? it.daily_v31 ?? 0 }; }
/** Skończy się w dniu zakupów albo wcześniej (ta sama granica co w stylu „Poprzedni”). */
export const beforeShop = (r, shop) => !!shop && r.st != null && r.daily > 0 && (r.st <= 0 || (!!r.fc?.runOut && r.fc.runOut <= shop.date));

/** Pasek dni zapasu: długość to dni, kreski to kolejne zakupy, linia przerywana — dni bez produktu do zakupów. */
export function runBar(r, shops, span) {
  const days = Math.max(0, Math.min(r.st > 0 ? r.fc?.days ?? 0 : 0, span)), at = n => `${(n / span * 100).toFixed(2)}%`, low = beforeShop(r, shops[0]) && days < shops[0].inDays;
  return h('span', { class: `hz-zr${low ? ' is-low' : ''}`, 'aria-hidden': 'true' }, h('i', { style: { width: at(days) } }), low && h('em', { style: { left: at(days), width: at(shops[0].inDays - days) } }), shops.filter(s => s.inDays <= span).map(s => h('u', { style: { left: at(s.inDays) } })));
}

/** Nagłówek dnia ze strzałkami: „Dziś 12.01” albo „Środa 13.01”; `url(date)` — adres dnia, `null` — poza zakresem. */
export function dayHead(date, today, sub, url) {
  const p = url(addDays(date, -1)), n = url(addDays(date, 1)), name = dayName(date);
  return h('div', { class: 'hz-dh' }, h('h2', {}, date === today ? 'Dziś' : name[0].toUpperCase() + name.slice(1), h('span', {}, ` ${sub || shortDate(date)}`)), h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana dnia' }, date !== today && link('Dziś', url(today), { cls: 'is-quiet' }), p && roundLink('chevron-left', 'Poprzedni dzień', p), n && roundLink('chevron-right', 'Następny dzień', n)));
}
/** Tabela źródłowa jako wiersze: pierwsza kolumna to nazwa, dalsze z podpisami z nagłówka (`cell` — zapis komórki, `foot` — dodatek pod wierszem). */
export const tableRows = (t, cell, foot) => h('ul', { class: 'hz-tb' }, t.rows.map((r, i) => h('li', {}, h('b', {}, nb(cell(r[0]))), r.length > 2 ? h('dl', {}, r.slice(1).map((c, j) => h('div', {}, h('dt', {}, t.head[j + 1]), h('dd', {}, nb(cell(c)))))) : h('p', {}, nb(cell(r[1]))), foot?.(i))));
