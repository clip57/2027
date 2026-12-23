// D-129 („Horyzont”): lista zakupów na pełnym ekranie — wieża to produkt, piętro to opakowanie, zapalone jest w koszyku. Odhaczenia (`setting` zapasy.shop:…) wspólne dla urządzeń,
// „Kupione” zapisuje wszystko jedną operacją z „Cofnij” — jak okno zakupów stylu „Poprzedni”.
import { add, fmt, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { region } from '../ui/patch.js';
import { btn, link, nb, roundLink, tile } from '../ui/hz.js';
import { head } from '../ui/hz-head.js';
import { probe } from '../ui/hz-chart.js';
import { settingEvents, shopChecked, shopKey } from '../core/calc/checks.js';
import { lastOperation, nextShopping } from '../core/calc/inventory.js';
import { beforeShop, count, dateText, dietTabs, frame, lasts } from './dieta_hz_kit.js';

const amounts = new Map();   // zmienione ilości do kupienia: `data|pozycja` → liczba (do zamknięcia aplikacji)

export function shopView(root, s) {
  const { ctx, store, today, tools, list } = s, now = new Date(), sh = s.shop || nextShopping(today, now.getHours(), now.getMinutes()), on = x => shopChecked(store.state.settings || {}, sh.date, x.id), key = x => `${sh.date}|${x.id}`, qty = x => amounts.get(key(x)) ?? x.toBuy, picked = () => list.filter(on);
  const order = new Map(s.rows.slice().sort((a, b) => (a.fc?.days ?? 1e9) - (b.fc?.days ?? 1e9)).map((r, i) => [r.it.id, i])), cats = [...new Set(s.items.map(i => i.category || 'Inne'))].filter(c => list.some(x => (x.category || 'Inne') === c)), of = c => list.filter(x => (x.category || 'Inne') === c).sort((a, b) => order.get(a.id) - order.get(b.id)), all = cats.flatMap(of);
  const fail = e => ctx.flash(e.message || String(e), 'err'), text = () => (picked().length ? picked() : list).map(x => `${x.name}: ${fmt(qty(x))} ${x.unit}`).join('\n'), reminders = () => `shortcuts://run-shortcut?name=DodajZakupySpozywcze&input=text&text=${encodeURIComponent(text())}`;
  const redraw = () => { for (const r of regions) r.refresh(); };
  const toggle = async x => { try { await store.record('setting', { key: shopKey(sh.date, x.id), value: !on(x) }); redraw(); } catch (e) { fail(e); } };
  const bought = async () => {
    const l = picked(), pick = l.length ? l : list; if (!l.length && !confirm(`Dodać wszystkie ${pick.length} wyliczone zakupy do stanów?`)) return;
    try { await tools.manyOp([...pick.map(x => ['inv.move', { prod: x.id, qty: qty(x), date: today, kind: 'purchase' }]), ...settingEvents(l.map(x => shopKey(sh.date, x.id)), false)]);
      const op = lastOperation(store.allEvents()); for (const x of pick) amounts.delete(key(x)); ctx.flash(`Dodano do stanów: ${count(pick.length, 'pozycja', 'pozycje', 'pozycji')}.`, 'info', op ? { action: { label: 'Cofnij', aria: 'Cofnij tę zmianę', icon: 'undo-2', run: () => tools.undo(op) } } : undefined); ctx.rerender();
    } catch (e) { fail(e); }
  };
  const towers = () => {
    const at = Math.max(0, all.findIndex(x => !on(x))), px = Math.min(26, 96 / Math.max(1, ...all.map(x => x.packs))), cols = all.map((x, i) => h('i', { class: `${on(x) ? 'is-on' : ''}${i && all[i - 1].category !== x.category ? ' is-cat' : ''}`.trim() || null }, Array.from({ length: Math.min(x.packs, 40) }, () => h('u', { style: { height: `${px}px` } }))));
    return probe(h('div', { class: 'hz-zl' }, cols), { label: 'Produkty na liście, wysokość to liczba opakowań', n: all.length, start: at, cls: 'is-zl', onMove: i => cols.forEach((e, j) => e.classList.toggle('is-now', j === i)), read: i => [all[i].name, `${all[i].packs} × ${fmt(all[i].packSize)} ${all[i].unit}`, on(all[i]) ? 'w koszyku' : all[i].category] });
  };
  const top = region(() => { const k = picked().length, packs = list.reduce((a, x) => a + x.packs, 0), c = all.length > 1 ? towers() : null; return head({ domain: 'diet', name: 'Lista zakupów', main: dietTabs('zapasy'), num: list.length ? k : 0, unit: list.length ? `z ${list.length} w koszyku` : 'do kupienia', id: sh.from ? [`Zakupy ${dateText(sh.date)}`, `${sh.from}–${sh.to}`, list.length > 0 && count(packs, 'opakowanie', 'opakowania', 'opakowań')] : ['Bez zakupów w planie'], chart: c, light: Math.max(.14, c?.light ?? .5),
    title: list.length ? null : 'Wystarczy do następnych zakupów', sub: list.length ? null : s.rows.some(r => r.st != null) ? 'Nic nie trzeba kupować.' : 'Ustaw stany pozycji, aby wyliczyć zakupy.', actions: [list.length > 0 && !k && btn('Dodaj wszystko do stanów', bought, { ic: 'check', cls: 'is-main' }), roundLink('x', 'Zamknij listę', '#/zapasy')] }); });
  const item = x => {
    const r = s.byId.get(x.id), v = on(x), input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: fmt(qty(x), 2), 'aria-label': `Ilość do kupienia: ${x.name} (${x.unit})`, onfocus: e => e.target.select(),
      onchange: e => { const n = Number(e.target.value.replace(/[\s\u00a0]/g, '').replace(',', '.')); if (Number.isFinite(n) && n > 0) amounts.set(key(x), n); else ctx.flash(`${x.name}: niepoprawna ilość, bez zmian.`, 'err'); e.target.value = fmt(qty(x), 2); } });
    return h('li', { class: v ? 'is-done' : null }, tile({ key: `shop|${x.id}`, on: v, ic: 'shopping-cart', domain: 'diet', aria: `${x.name}, ${fmt(qty(x))} ${x.unit}${v ? ', w koszyku' : ''}`, onclick: () => toggle(x) }),
      h('div', {}, h('b', {}, nb(x.name)), h('span', {}, nb(`masz ${fmt(x.current, 1)} ${x.unit}, ${lasts(r)}`)), beforeShop(r, s.shop) && h('em', {}, icon('triangle-alert', { size: 16 }), 'zabraknie do zakupów'), x.overLimit && h('em', {}, 'więcej niż limit zapasu')),
      h('div', { class: 'hz-zk-q' }, h('label', {}, input, h('span', {}, x.unit)), h('small', {}, nb(`${x.packs} × ${fmt(x.packSize)} ${x.unit}`)), h('small', {}, `na ${x.targetDays} dni`)));
  };
  const parts = cats.map(c => region(() => h('section', {}, h('h2', {}, c, h('span', {}, String(of(c).length))), h('ul', {}, of(c).map(item)))));
  const bar = region(() => { const k = picked().length; return k ? h('div', { class: 'hz-dock' }, btn(`Kupione, dodaj do stanów (${k})`, bought, { ic: 'check', cls: 'is-main' })) : null; });
  const foot = region(() => h('div', { class: 'hz-acts' }, list.length > 0 && [btn('Kopiuj listę', async () => { try { await navigator.clipboard.writeText(text()); ctx.flash('Lista skopiowana do schowka.'); } catch { ctx.flash('Nie udało się skopiować listy.', 'err'); } }, { ic: 'copy', cls: 'is-quiet' }), link('Do Przypomnień', reminders(), { ic: 'smartphone', cls: 'is-quiet' })],
    picked().length > 0 && btn('Odznacz wszystko', async () => { try { await tools.many(settingEvents(picked().map(x => shopKey(sh.date, x.id)), false)); redraw(); } catch (e) { fail(e); } }, { ic: 'x', cls: 'is-quiet' }), picked().length > 0 && picked().length < list.length && btn('Dodaj wszystkie', async () => { try { await tools.many(settingEvents(list.map(x => shopKey(sh.date, x.id)), true)); redraw(); } catch (e) { fail(e); } }, { ic: 'list-checks', cls: 'is-quiet', 'aria-label': 'Zaznacz wszystkie pozycje' }), link('Wróć do zapasów', '#/zapasy', { ic: 'chevron-left', cls: 'is-quiet' })));
  const regions = [top, ...parts, bar, foot];
  add(root, frame('diet', top.el, 'is-zakupy', h('div', { class: 'hz-zk' }, parts.map(p => p.el)), foot.el, list.length > 0 && h('p', { class: 'hz-mute' }, `Odhaczenia widać na wszystkich urządzeniach. ${plural(list.length, 'Ilość', 'Ilości', 'Ilości')} możesz zmienić przed dodaniem do stanów.`), bar.el));
}
