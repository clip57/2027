// D-129 („Horyzont”, etap 5): Suplementacja — kolumna to pora dnia, kapsułka to dawka (przyjęte świecą); niżej pory z dawkami, regularność, „na ile wystarczy” i wszystkie preparaty.
// Harmonogram wyłącznie z SUPLEMENTACJI (D-001) i pliku użytkownika (dawki prywatne, D-121); odhaczenia i zapas jak w stylu „Poprzedni”.
import { add, fmt, h, pct, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, more, nb, svg } from '../ui/hz.js';
import { head } from '../ui/hz-head.js';
import { scheduleFor, supplementOverview } from '../core/calc/supplements.js';
import { catalogById } from '../core/data.js';
import { DAY_ZERO, dayPlan, inPlan, PLAN_END, PLAN_START } from '../core/resolver.js';
import { addDays, longDate, shortDate, weekday } from '../core/dates.js';
import { doseList, dosesText, model } from './dzis_hz_kit.js';
import { hhmmNow, toMin } from '../core/calc/now.js';
import { count, dateText, dayHead, dietTabs, frame, runBar, shoppings, stockRow, lasts } from './dieta_hz_kit.js';
import { regularityData, suppStocks } from './suplementy_data.js';

const DAYS = ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'], soft = t => nb(String(t).replace(/ — /g, ', '));
const dose = n => count(n, 'dawka', 'dawki', 'dawek'), ofDose = n => `z ${n} ${plural(n, 'dawki', 'dawek', 'dawek')}`;
const until = t => { const m = toMin(t) - toMin(hhmmNow()); return m <= 0 ? 'następna teraz' : `następna za ${m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`}`; };

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderSuplementyHz(root, ctx) {
  root.classList.add('is-hz'); const { today, store } = ctx, q = ctx.params.get('d'), date = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : today, live = date === today, groups = scheduleFor(date), all = groups.flatMap(g => g.doses), c = model(ctx, date), now = hhmmNow(), open = c.open && all.length > 0;
  const state = g => { const k = g.doses.filter(c.taken).length, past = date < today || (live && g.time < now); return { k, all: k === g.doses.length, past, miss: open && past && k < g.doses.length }; }, taken = all.filter(c.taken).length, nextAt = t => (live ? groups.find(g => g.time >= t)?.time : null), next = live ? groups.find(g => g.time >= now && !state(g).all) || null : null, missed = groups.filter(g => state(g).miss);
  if (live) { const n0 = nextAt(now); ctx.tick?.(() => { if (nextAt(hhmmNow()) !== n0) ctx.soft?.(); else { const e = root.querySelector('.hz-until'); if (e && next) e.textContent = nb(until(next.time)); } }); }
  const at = d => (d === today ? '#/suplementy' : inPlan(d) ? `#/suplementy?d=${d}` : null), anchor = g => `sp-${g.time.replace(':', '')}`, shops = shoppings(today), overview = supplementOverview(date), inv = store?.state?.inv, { low } = suppStocks(inv, overview, today, shops[0] || { inDays: 0 });
  const i = next ? groups.indexOf(next) : -1, chart = h('div', { class: 'hz-sp' }, groups.map(g => { const x = state(g); return h('a', { href: `#${anchor(g)}`, class: g === next ? 'is-now' : null, 'aria-label': `${g.time}, ${open ? `${x.k} ${ofDose(g.doses.length)}` : dose(g.doses.length)}` }, h('span', {}, g.doses.map(d => h('i', { class: c.taken(d) ? 'is-on' : x.miss ? 'is-miss' : null }))), h('b', {}, g.time)); }));
  const none = dayPlan(date).zero ? `Dzień zero, bez suplementów. Suplementacja od ${longDate(addDays(date, 1))}.` : !inPlan(date) ? (date > PLAN_END ? `Poza planem. Plan zakończył się ${longDate(PLAN_END)}.` : `Poza planem. Suplementacja zaczyna się ${longDate(DAY_ZERO ? addDays(PLAN_START, 1) : PLAN_START)}.`) : 'W tym dniu plan nie przewiduje suplementów.';
  const top = head({ domain: 'care', name: 'Suplementacja', main: dietTabs('suplementy'), num: open ? taken : all.length, unit: open ? ofDose(all.length) : plural(all.length, 'dawka', 'dawki', 'dawek'), under: groups.length ? 30 : 0, light: i < 0 ? (live ? .97 : .5) : (i + .5) / groups.length, chart: groups.length ? { el: chart } : null,
    id: [dateText(date), groups.length > 0 && count(groups.length, 'pora', 'pory', 'pór'), next && h('span', { class: 'hz-until' }, nb(until(next.time))), groups.length > 0 && count(new Set(all.map(d => d.supp)).size, 'preparat', 'preparaty', 'preparatów')],
    title: next ? soft(next.situation) : !all.length ? 'Bez suplementów' : open && taken === all.length ? 'Wszystkie dawki przyjęte' : live ? 'Pory na dziś minęły' : null, sub: next ? [h('b', {}, next.time), nb(`: ${dosesText(next.doses)}`)] : !all.length ? none : null,
    actions: next && open && btn(`Przyjmij ${next.time}${next.doses.length > 1 ? `, ${dose(next.doses.length)}` : ''}`, () => c.takeDoses(next.doses), { ic: 'check', cls: 'is-main' }), facts: missed.length > 0 && [['Bez odhaczenia', h('span', { class: 'hz-miss' }, missed.map(g => h('a', { href: `#${anchor(g)}` }, g.time)))]] });

  // Uwaga o kreatynie bez banana w dni nietreningowe (czwartek i wyjątki dat, D-087)
  const nt = dayPlan(date).diet === 'NT', notes = d => { const t = d.thursday && nt ? (weekday(date) === 4 ? d.thursday.note : d.thursday.note.replace('w czwartek', 'dziś')) : null; return t ? { ...d, note: [d.note, t].filter(Boolean).join('. ') } : d; };
  const group = g => { const x = state(g); return h('article', { class: `hz-mp is-sup${g === next ? ' is-now' : ''}${open && x.all ? ' is-done' : ''}`, id: anchor(g), 'data-domain': 'care' }, h('header', {}, h('time', {}, g.time), h('h3', {}, soft(g.situation)), h('p', {}, x.miss ? [icon('triangle-alert', { size: 16 }), `${g.doses.length - x.k} bez odhaczenia`] : open ? `${x.k} z ${g.doses.length}` : dose(g.doses.length))),
    doseList(c, g.doses.map(notes), true), open && g.doses.length > 1 && btn(x.all ? 'Cofnij całą porę' : `Przyjęte wszystkie o ${g.time}`, () => c.takeDoses(g.doses), { ic: x.all ? 'undo-2' : 'list-checks', cls: 'is-quiet' })); };
  add(root, frame('care', top, 'is-duo is-supl', h('section', { class: 'hz-mp-l', 'aria-label': 'Pory dnia' }, dayHead(date, today, null, at), !groups.length && h('p', { class: 'hz-mute' }, none), groups.map(group)), h('div', { class: 'hz-side2' }, regularity(ctx), runway(), table())));

  function runway() {
    if (!inv) return null; const row = s => ({ s, r: stockRow(inv, s.id, today) }), l = overview.filter(s => s.active && s.tracked).map(row), known = l.filter(x => x.r).sort((a, b) => (a.r.fc?.days ?? 1e9) - (b.r.fc?.days ?? 1e9)), ids = new Set(low.map(s => s.id));
    const buy = s => { const it = catalogById[s.id], pack = it.packSize || 1; return btn(nb(`${fmt(pack)} ${it.unit}`), async () => { try { await store.record('inv.move', { prod: s.id, qty: pack, date: today, kind: 'purchase' }); ctx.flash(`${s.name}: +${fmt(pack)} ${it.unit} (kupione)`, 'info'); ctx.rerender(); } catch (e) { ctx.flash(e.message || String(e), 'err'); } }, { ic: 'plus', cls: 'is-quiet', 'aria-label': `Kupione: ${s.name}, +${fmt(pack)} ${it.unit}` }); };
    return h('section', { 'data-domain': 'care' }, h('h2', {}, 'Na ile wystarczy'), !known.length ? h('p', { class: 'hz-mute' }, 'Brak stanów. Ustaw je w Zapasach.') : h('ul', { class: 'hz-lk is-run' }, known.map(({ s, r }) => h('li', {}, h('b', {}, s.name), h('strong', {}, nb(`${fmt(r.st, 1)} ${r.it.unit}`)), h('div', {}, runBar(r, shops, 60), h('small', {}, r.status === 'CRITICAL' && icon('triangle-alert', { size: 16 }), lasts(r))), ids.has(s.id) && buy(s)))),
      known.length > 0 && !low.length && h('p', { class: 'hz-mute' }, 'Każdy preparat wystarczy co najmniej na 20 dni.'), h('div', { class: 'hz-acts' }, h('a', { class: 'hz-btn is-quiet', href: '#/zapasy?c=Suplementy' }, icon('package', { size: 20 }), h('span', {}, 'Suplementy w Zapasach'))));
  }
  function table() {
    const span = v => (v ? `${v.from ? `od ${shortDate(v.from)}.${v.from.slice(0, 4)} ` : ''}do ${shortDate(v.until)}.${v.until.slice(0, 4)}` : 'cały plan');
    return h('section', {}, h('h2', {}, 'Wszystkie preparaty'), h('ul', { class: 'hz-prs' }, overview.map(s => { const r = stockRow(inv, s.id, today), u = catalogById[s.id]?.unit || ''; return h('li', { class: s.active ? null : 'is-off' }, more(`sp-p-${s.id}`, s.name, false, h('dl', { class: 'hz-dl' }, [['Postać', nb(s.form)], ['Godziny', `${s.times.join(', ')}${s.everyDay ? '' : ` (${s.weekdays.map(w => DAYS[w - 1]).join(', ')})`}`], ['Dziennie', s.daily ? nb(`${fmt(s.daily, 2)} ${u}`) : '–'], ['Okres', span(s.validity)], ['Zapas', !s.tracked ? 'nieśledzony' : r ? nb(`${fmt(r.st, 1)} ${u}, ${lasts(r)}`) : 'brak stanu']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))))); })));
  }
}

// Regularność wyłącznie z zapisanych odhaczeń; okno od pierwszego dnia z odhaczeniem
function regularity(ctx) {
  const x = regularityData(ctx.store?.state?.settings || {}, ctx.today), sec = (...b) => h('section', { 'data-domain': 'care' }, h('h2', {}, 'Regularność, 28 dni'), b); if (!x) return sec(h('p', { class: 'hz-mute' }, 'Pojawi się po pierwszych odhaczeniach dawek: ostatnie 28 dni z tego, co zapiszesz.'));
  const n = x.days.length, line = r => { const P = {}; x.days.forEach((d, i) => { const c = r.cells.get(i); if (!c) return; const t = c.k === c.n ? 'on' : c.k ? 'part' : d === ctx.today ? 'todo' : 'miss'; P[t] = (P[t] || '') + `M${(28 - n + i) * 10} 0h8.5v10h-8.5z`; }); return svg('svg', { viewBox: '0 0 280 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, Object.entries(P).map(([t, d]) => svg('path', { d, class: `hz-rg-${t}` }))); };
  return sec(h('p', { class: 'hz-rg-s' }, h('b', {}, x.due ? pct(Math.round(x.got / x.due * 100)) : '–'), h('span', {}, x.due ? `${x.got} z ${x.due} dawek do wczoraj, od ${shortDate(x.start)}` : 'pierwszy dzień odhaczania, odsetek pojawi się jutro')),
    h('ul', { class: 'hz-rg' }, [...x.rows.values()].map(r => { const s = k => [...r.cells.values()].reduce((a, c) => a + c[k], 0); return h('li', { 'aria-label': `${r.name}: ${s('k')} ${ofDose(s('n'))}` }, h('span', {}, r.name), line(r), h('b', {}, `${s('k')} z ${s('n')}`)); })),
    h('p', { class: 'hz-rg-l' }, h('span', {}, h('i', { class: 'is-on' }), 'przyjęte'), h('span', {}, h('i', { class: 'is-part' }), 'część'), h('span', {}, h('i', { class: 'is-miss' }), 'bez odhaczenia')));
}
