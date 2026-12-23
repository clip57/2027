// D-129 („Horyzont”): pozycja zapasu — nazwa, stan słowami, pasek dni z kreskami zakupów, pole „Stan”, opakowanie i rozwijane szczegóły (stan w czasie, zużycie, korekty).
import { add, fmt, h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, facts, link, nb, openRows, roundBtn, svg } from '../ui/hz.js';
import { probe } from '../ui/hz-chart.js';
import { stockSeries, usedBetween } from '../core/calc/inventory.js';
import { PLAN_START } from '../core/resolver.js';
import { addDays } from '../core/dates.js';
import { beforeShop, dateText, lasts, runBar } from './dieta_hz_kit.js';
import { SAFE } from './zapasy_tools.js';

const STATE = { CRITICAL: 'Pilne', WARNING: 'Średnie', OK: 'W normie', UNKNOWN: 'Bez stanu', UNTRACKED: 'Nieśledzone' };
const parse = t => { const x = String(t).replace(/[\s\u00a0]/g, '').replace(',', '.'); return x === '' ? NaN : Number(x); };

export function itemEl(s, r) {
  const { it, st, status } = r, { tools, today, shops, shop, ctx } = s, low = beforeShop(r, shop), buy = s.list.find(x => x.id === it.id), key = `zap|${it.id}`, qty = st == null ? '' : fmt(st, 1);
  // Puste albo nieczytelne pole nie jest zerem — stan zostaje bez zmian (B2)
  const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: qty, placeholder: '–', 'aria-label': `Stan: ${it.name}`, 'aria-describedby': 'hz-stan', onfocus: e => e.target.select(),
    onchange: e => { const v = parse(e.target.value), raw = e.target.value.trim(); if (Number.isFinite(v) && v >= 0) return tools.save('inv.count', { prod: it.id, qty: v, date: today }, `${it.name}: stan ${fmt(v, 1)} ${it.unit}`); e.target.value = qty; ctx.flash(raw === '' ? `${it.name}: puste pole, stan bez zmian. Brak pozycji wpisz jako 0.` : `${it.name}: niepoprawna wartość, stan bez zmian.`, 'err'); } });
  const pack = it.packSize || 1, text = it.tracked === false ? 'zapas wieloletni, bez śledzenia' : st == null ? 'wpisz stan, aby policzyć zapas' : low && st > 0 ? `${lasts(r)}, zabraknie przed zakupami` : lasts(r);
  let box = null; const art = h('article', { class: `hz-zp is-${status}`, id: `zp-${it.id}`, 'data-domain': 'diet' });
  const open = roundBtn('chevron-down', `Szczegóły: ${it.name}`, () => { if (openRows.has(key)) openRows.delete(key); else openRows.add(key); paint(); }, 'hz-exp');
  const paint = () => { const on = openRows.has(key); open.setAttribute('aria-expanded', String(on)); box?.remove(); box = null; if (on) { box = details(s, r); art.append(box); } };
  add(art, h('h3', {}, nb(it.name)), h('span', { class: `hz-zp-s${status === 'CRITICAL' ? ' is-warn' : ''}` }, status === 'CRITICAL' && icon('triangle-alert', { size: 18 }), STATE[status]),
    h('div', { class: 'hz-zp-w' }, st != null && r.fc && r.fc.days !== Infinity && r.daily > 0 && runBar(r, shops, it.category === 'Suplementy' ? 60 : 28), h('p', {}, text, buy && h('b', {}, nb(` Kup ${buy.packs} × ${fmt(buy.packSize)} ${buy.unit}`)))),
    h('div', { class: 'hz-zp-a' }, it.tracked !== false && [h('label', { class: 'hz-zp-q' }, input, h('span', {}, it.unit)), btn(nb(`${fmt(pack)} ${it.unit}`), () => tools.save('inv.move', { prod: it.id, qty: pack, date: today, kind: 'purchase' }, `${it.name}: +${fmt(pack)} ${it.unit}`), { ic: 'plus', cls: 'is-quiet', 'aria-label': `Dodaj opakowanie, ${fmt(pack)} ${it.unit}: ${it.name}` })], open));
  paint(); return art;
}

function details(s, r) {
  const { it, st, daily } = r, { tools, today, store } = s, own = String(it.id).startsWith('custom_'), box = h('div', { class: 'hz-zp-d' }), u = it.unit;
  if (st != null && it.tracked !== false) {
    const from = addDays(today, -13), to = addDays(today, 14), l = stockSeries(store.state.inv, it.id, from, to).map(p => (p.date < PLAN_START ? { ...p, qty: null } : p)), mx = Math.max(1e-6, ...l.map(p => p.qty || 0)), H = 90;
    const bars = l.map((p, i) => { const v = Math.max(1.5, (p.qty || 0) / mx * (H - 4)); return svg('rect', { x: i * 10 + .75, y: (H - v).toFixed(1), width: 8.5, height: v.toFixed(1), class: `hz-sl${i > 13 ? ' is-plan' : ''}` }); });
    const p = probe(svg('svg', { viewBox: `0 0 280 ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, bars), { label: `Stan w czasie: ${it.name}`, n: l.length, start: 13, cls: 'is-line', onMove: i => bars.forEach((e, j) => e.classList.toggle('is-on', j === i)), read: i => [i === 13 ? 'Dziś' : dateText(l[i].date), l[i].qty == null ? 'bez stanu' : `${fmt(l[i].qty, 1)} ${u}`, i > 13 && 'prognoza z planu'] });
    add(box, p.el, p.out, facts(['Zużycie', nb(`dziś ${fmt(daily, 2)} ${u}, ostatnie 14 dni ${fmt(usedBetween(it.id, from, today), 1)} ${u}, następne 14 dni ${fmt(usedBetween(it.id, addDays(today, 1), to), 1)} ${u}`)], r.si?.shortSince && ['Brak', `od ${dateText(r.si.shortSince)}, według planu zabrakło ${fmt(r.si.deficit, 1)} ${u}`]));
  }
  add(box, facts(it.packSize && ['Opakowanie', nb(`${fmt(it.packSize)} ${u}`)], it.maxLimit && ['Limit', nb(`${fmt(it.maxLimit)} ${u}`)], ['Kategoria', `${it.category || 'Inne'}, ${it.shelfLife === 'short' ? 'świeże, do 7 dni' : 'trwałe, ponad 7 dni'}`], it.note && ['Uwaga', nb(it.note)]));
  const part = d => tools.save('inv.move', { prod: it.id, qty: d < 0 ? -Math.min(daily || 1, st) : daily || 1, date: today, kind: 'adjust' }, `${it.name}: ${d < 0 ? '−' : '+'}1 porcja`);
  const buy = s.list.find(x => x.id === it.id);
  add(box, h('div', { class: 'hz-acts' }, buy && btn(nb(`Kupione: ${fmt(buy.toBuy)} ${u}`), () => tools.save('inv.move', { prod: it.id, qty: buy.toBuy, date: today, kind: 'purchase' }, `${it.name}: +${fmt(buy.toBuy)} ${u} (kupione)`), { ic: 'check', cls: 'is-quiet', 'aria-label': `Kupione: ${it.name}, ${fmt(buy.toBuy)} ${u}` }), it.tracked !== false && [btn('Porcja', () => part(-1), { ic: 'minus', cls: 'is-quiet', disabled: !(st > 0) || null, 'aria-label': `Odejmij porcję: ${it.name}` }), btn('Porcja', () => part(1), { ic: 'plus', cls: 'is-quiet', 'aria-label': `Dodaj porcję: ${it.name}` })],
    SAFE.has(it.name) && link('Przechowywanie', `#/bezpieczenstwo?q=${encodeURIComponent(it.name)}`, { ic: 'shield-check', cls: 'is-quiet' }), own && btn('Edytuj', () => tools.addDialog(it), { ic: 'pencil', cls: 'is-quiet', 'aria-label': `Edytuj ${it.name}` }), own && btn('Usuń pozycję', () => { if (confirm(`Usunąć pozycję „${it.name}”?`)) tools.save('cat.delete', { id: it.id }, `Usunięto ${it.name}.`); }, { ic: 'trash-2', cls: 'is-quiet', 'aria-label': `Usuń ${it.name}` })));
  return box;
}
