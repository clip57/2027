// D-129 („Horyzont”, etapy 3 i 5): Meal Prep — wieża to karta, piętro to krok; niżej karty dnia, składniki na jutro, sprzęt i uzasadnienia. Tryb gotowania: jeden krok dużym pismem,
// ten sam rysunek pokazuje minuty. Klucze odhaczeń, ilości, kolejność i minutniki (signal.js) wspólne ze stylem „Poprzedni” i z „Dziś” (mealprep_data.js).
import { add, fmt, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { region } from '../ui/patch.js';
import { btn, link, more, nb, roundBtn, roundLink } from '../ui/hz.js';
import { head } from '../ui/hz-head.js';
import { timerChip } from '../ui/components.js';
import { focusKeys } from '../ui/focus.js';
import { swipeRow } from '../ui/gestures.js';
import { countdown, sfx, startCountdown, stopCountdown } from '../ui/signal.js';
import { markToggled } from '../ui/check.js';
import { catalogById, SRC } from '../core/data.js';
import { DIET_START, inPlan, PLAN_END, PLAN_START } from '../core/resolver.js';
import { longDate } from '../core/dates.js';
import { stepList } from './dzis_hz_kit.js';
import { dietLabel, EVE, prepDay } from './mealprep_data.js';
import { count, dateText, dayHead, dietTabs, frame, tableRows } from './dieta_hz_kit.js';

const steps = n => count(n, 'krok', 'kroki', 'kroków'), ofSteps = n => `z ${n} ${plural(n, 'kroku', 'kroków', 'kroków')}`;
const NOTE = { safe: ['shield-check', 'Bezpieczeństwo'], crit: ['triangle-alert', 'Ważne'], p: ['info', ''] };
const url = (date, today, v = '') => `#/mealprep${date === today ? (v ? `?v=${v}` : '') : `?d=${date}${v ? `&v=${v}` : ''}`}`;
const dayOf = ctx => { const q = ctx.params.get('d'); return q && q >= PLAN_START && q <= PLAN_END ? q : ctx.today; };

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderPrepHz(root, ctx) {
  root.classList.add('is-hz'); const { store, today } = ctx, date = dayOf(ctx); let D = prepDay(store, date);
  const at = d => (inPlan(d) || d === today ? url(d, today) : null), all = () => D.cards.flatMap(c => c.steps.map(x => ({ c, x }))), next = () => all().find(o => !o.x.done), regions = new Map();
  const refresh = id => { D = prepDay(store, date); top.refresh(); for (const [k, r] of regions) if (k === id || r.next !== (next()?.c.id === k)) r.refresh(); };
  const toggle = async (c, x) => { if (!x.done) sfx('check'); markToggled(`mp|${x.key}`); try { await store.record('prep.step', { date, card: x.pk.card, idx: x.pk.idx, done: !x.done }); refresh(c.id); } catch (e) { ctx.flash(e.message || String(e), 'err'); } };
  const list = { open: !!store, live: true, ctx, toggleStep: (c, x) => toggle(D.cards.find(k => k.id === c.id), x) };
  const part = (n, ph) => { const l = D.stages.filter(s => ph.includes(s.phase)).flatMap(s => s.cards.flatMap(c => c.steps)); return l.length > 0 && [n, `${l.filter(x => x.done).length} z ${l.length}`]; };
  const top = region(() => {
    const l = all(), nx = next(), i = nx ? D.cards.indexOf(nx.c) : -1, none = !l.length;
    const chart = h('div', { class: 'hz-mw' }, D.cards.map(c => h('a', { href: `#mp-${c.id}`, class: nx?.c === c ? 'is-now' : null, 'aria-label': `${c.title}, ${c.steps.filter(x => x.done).length} ${ofSteps(c.steps.length)}` }, h('span', {}, c.steps.map(x => h('i', { class: x.done ? 'is-on' : null }))), h('b', { 'aria-hidden': 'true' }, c.no))));
    return head({ domain: 'diet', name: 'Meal prep', main: dietTabs('mealprep'), num: l.filter(o => o.x.done).length, unit: ofSteps(l.length), under: none ? 0 : 30, light: i < 0 ? .97 : (i + .5) / D.cards.length, chart: none ? null : { el: chart }, id: [dateText(date), !none && `Faza ${D.r.phase ?? 0}`, !none && dietLabel(D.r.dietVariant)],
      title: none ? 'Bez przygotowania posiłków' : nx ? nx.c.title : 'Wszystko przygotowane', sub: none ? D.r.outside ? 'Dzień poza planem.' : `Dieta od ${longDate(DIET_START)}.` : nx && nb(nx.x.text),
      actions: nx && [btn('Krok wykonany', () => toggle(nx.c, nx.x), { ic: 'check', cls: 'is-main', disabled: store ? null : true }), nx.x.min && timerChip(`mp|${nx.x.key}`, nx.x.min, nx.c.title, ctx.flash, { startLabel: `${nx.x.min} min` }), roundLink('focus', 'Tryb gotowania', url(date, today, 'fokus'))],
      facts: !none && [part('Rano', [1]), part('Popołudnie', [2]), part('Wieczór', [3, EVE]), D.inv && ['Składniki na jutro', !D.known.length ? 'bez stanów' : D.short.length ? `brakuje ${D.short.length}` : 'komplet']] });
  });
  const card = c0 => { const r = /** @type {any} */ (region(() => {
    const c = D.cards.find(k => k.id === c0.id), n = c.steps.filter(x => x.done).length, full = n === c.steps.length; r_.next = next()?.c === c;
    return h('article', { class: `hz-mp${r_.next ? ' is-now' : ''}${full ? ' is-done' : ''}`, id: `mp-${c.id}`, 'data-domain': 'diet' }, h('header', {}, h('b', { 'aria-hidden': 'true' }, full ? icon('check', { size: 28 }) : c.no), h('h3', {}, nb(c.title)), h('p', {}, h('span', {}, `${n} z ${c.steps.length}`), c.time && h('span', {}, c.time))),
      c.short.length > 0 && h('p', { class: 'hz-warn' }, icon('triangle-alert', { size: 18 }), h('span', {}, `Brak na jutro: ${c.short.join(', ')}`)),
      c.parts.map(p => (p.steps ? stepList(list, { id: c.id, title: c.title, steps: p.steps }) : note(p.type, p.text))));
  })); return r; };
  const r_ = { next: false }, main = h('section', { class: 'hz-mp-l', 'aria-label': 'Karty dnia' }, dayHead(date, today, null, at));
  for (const s of D.stages) {
    add(main, h('div', { class: 'hz-mp-g', id: `mp-ph-${s.phase}` }, h('h2', {}, s.phase === EVE ? 'Wieczorem na jutro' : s.title, s.phase === EVE && h('span', {}, `${dateText(D.tomorrow)}, Faza ${D.rt.phase ?? 0}, ${dietLabel(D.rt.dietVariant)}`)), s.cards.map(c => { const r = card(c); r.next = r_.next; regions.set(c.id, wrap(r, r_)); return r.el; })));
  }
  if (D.r.noDiet && !D.r.outside) add(main, h('p', { class: 'hz-mute' }, D.rt.noDiet ? `Dziś i jutro bez diety. Dieta od ${longDate(DIET_START)}.` : 'Dziś bez diety: przygotowanie posiłków tylko na jutro, wieczorem.'));
  add(root, frame('diet', top.el, 'is-prep is-duo', main, h('div', { class: 'hz-side2' }, stock(D), gear(D, ctx, store), h('section', {}, h('h2', {}, 'Dlaczego tak'), SRC.mealprep.why.map((w, i) => more(`mp-why-${i}`, nb(w.title.replace(/^Krok (\d+) /, '$1. ')), false, w.body.map(b => h('p', {}, nb(D.text(b))))))))));
}
// Karta odświeża się sama albo gdy przestaje być „następna”
const wrap = (r, state) => ({ next: r.next, refresh() { r.refresh(); this.next = state.next; } });
export const note = (type, text) => { const [ic, name] = NOTE[type] || NOTE.p; return h('p', { class: `hz-nota is-${type}` }, icon(ic, { size: 20 }), h('span', {}, name && h('b', {}, `${name}. `), nb(text))); };

function stock(D) {
  if (!D.inv) return null; const u = x => catalogById[x.prod]?.unit || '';
  return h('section', {}, h('h2', {}, 'Składniki na jutro'), !D.known.length ? h('p', { class: 'hz-mute' }, 'Brak stanów składników. Ustaw je w Zapasach.') : D.short.length ? [h('ul', { class: 'hz-lk' }, D.short.map(x => h('li', {}, h('b', {}, catalogById[x.prod].name), h('strong', {}, nb(`${fmt(x.need, 1)} ${u(x)}`)), h('small', {}, icon('triangle-alert', { size: 16 }), nb(`zostanie ${fmt(Math.max(0, x.stock), 1)} ${u(x)}`))))), h('p', { class: 'hz-mute' }, `Wystarczy: ${D.known.length - D.short.length} z ${D.known.length} składników.`)]
    : h('p', { class: 'hz-mute' }, `Na ${dateText(D.tomorrow)} wystarczy wszystkich składników (${D.known.length}).`), h('div', { class: 'hz-acts' }, D.known.length && D.short.length ? link('Lista zakupów', '#/zapasy?a=zakupy', { ic: 'shopping-cart', cls: 'is-quiet' }) : link('Zapasy', '#/zapasy', { ic: 'package', cls: 'is-quiet' })));
}
const GEAR = { Naczynie: 'Naczynia: stałe przeznaczenie', 'Urządzenie': 'Urządzenia: zastosowanie', Test: 'Testy kalibracyjne', 'Wkłady': 'Wkłady chłodzące' };
function gear(D, ctx, store) {
  const res = i => region(() => { const id = `test${i}`, rec = store.state.prepTests[id], b = (v, name) => btn(name, async () => { try { await store.record('prep.test', { id, date: ctx.today, pass: v }); ctx.flash(`Zapisano wynik testu: ${name.toLowerCase()}.`); ctx.rerender(); } catch (e) { ctx.flash(e.message || String(e), 'err'); } }, { cls: 'is-quiet', 'aria-pressed': String(rec?.pass === v) });
    return h('div', { class: 'hz-acts' }, b(true, 'Zdany'), b(false, 'Niezdany'), rec && h('span', { class: 'hz-mute' }, `${rec.pass ? 'zdany' : 'niezdany'} ${dateText(rec.date)}`)); }).el;
  return h('section', {}, h('h2', {}, 'Sprzęt i testy'), D.extra.map(c => [h('p', { class: 'hz-lead2' }, nb(c.title)), c.parts.map(p => p.text && note(p.type, p.text))]), SRC.mealprep.tables.map((t, k) => more(`mp-tab-${k}`, `${GEAR[t.head[0]] || t.head[0]} (${t.rows.length})`, false, tableRows(t, D.text, t.head[0] === 'Test' && store ? res : null))));
}

let pos = null;   // bieżący krok trybu gotowania { date, key }
/** Tryb gotowania (`?v=fokus`). @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderPrepFocusHz(root, ctx) {
  root.classList.add('is-hz'); document.documentElement.dataset.domain = 'diet';
  const { store, today } = ctx, date = dayOf(ctx), exit = url(date, today), D = prepDay(store, date), l = D.cards.flatMap(c => c.steps.map(x => ({ ...x, c }))), k = l.filter(x => x.done).length;
  const box = h('div', { class: 'hz-scene is-focus is-cook', 'data-domain': 'diet' }), top = sub => h('header', { class: 'hz-fx-g' }, roundLink('x', 'Zakończ tryb skupienia', exit), h('p', {}, h('b', {}, 'Gotowanie'), h('span', {}, sub)), h('span', {})); add(root, box);
  const last = (title, text, cls = '') => { add(box, h('div', { class: `hz-fx-e ${cls}` }, h('h1', {}, title), text && h('p', {}, text), h('div', { class: 'hz-pa' }, link('Wróć do Meal prep', exit, { cls: 'is-main' })))); focusKeys(box, { exit }); };
  if (!l.length) { add(box, top(dateText(date))); last('Bez kroków przygotowania', 'Tego dnia nie ma nic do przygotowania.'); return; }
  if (pos?.date !== date || !l.some(x => x.key === pos.key)) { const n = l.find(x => !x.done); pos = n ? { date, key: n.key } : null; }
  const cur = pos && l.find(x => x.key === pos.key), towers = h('div', { class: 'hz-sc is-top' }, h('div', { class: 'hz-fx-tw', role: 'img', 'aria-label': `Kroki: ${k} z ${l.length} wykonanych` }, D.cards.map(c => h('span', { class: cur?.c === c ? 'is-now' : null }, c.steps.map(x => h('i', { class: x.key === cur?.key ? 'is-now' : x.done ? 'is-on' : null }))))));
  if (!cur) { box.style.setProperty('--f', '.95'); add(box, top(`${k} ${ofSteps(l.length)}`), towers); last('Wszystkie kroki wykonane', `${dateText(date)}, ${steps(l.length)}.`, 'is-end'); return; }
  const i = l.indexOf(cur), go = d => { const n = l[i + d]; if (n) { pos = { date, key: n.key }; ctx.rerender(); } }, f = (D.cards.indexOf(cur.c) + .5) / D.cards.length, n = l[i + 1], own = cur.c.steps.findIndex(x => x.key === cur.key) + 1; box.style.setProperty('--f', f.toFixed(4));
  const save = async v => { try { await store.record('prep.step', { date, card: cur.pk.card, idx: cur.pk.idx, done: v }); return true; } catch (e) { ctx.flash(e.message || String(e), 'err'); return false; } };
  const complete = async () => { sfx('check'); if (!(await save(true))) return; const st = store.state.prep, a = l.slice(i + 1).find(x => !st[x.key]) || l.find(x => !st[x.key]); if (a) pos = { date, key: a.key }; else { pos = null; sfx('done'); } ctx.rerender(); }, undo = async () => { if (await save(false)) ctx.rerender(); };
  const tm = cur.min && !cur.done ? stepTimer(`mp|${cur.key}`, cur.min, cur.c.title, ctx, x => box.style.setProperty('--f', (x ?? f).toFixed(4))) : null, notes = cur.c.parts.filter(p => p.text);
  const body = h('div', { class: 'hz-fx-u' }, h('div', { class: 'hz-fx-l' }, h('p', { class: 'hz-fx-n' }, roundBtn('chevron-left', 'Poprzedni krok', () => go(-1), '', { disabled: i === 0 || null }), h('span', {}, h('b', {}, `Krok ${i + 1} z ${l.length}`), cur.done ? ', wykonany' : ''), roundBtn('chevron-right', 'Następny krok', () => go(1), '', { disabled: i === l.length - 1 || null })),
    h('h1', { id: 'hz-fx-h', class: cur.text.length > 90 ? 'is-long' : null }, nb(cur.text)), h('div', { class: 'hz-pa' }, cur.done ? btn('Wykonany, cofnij', undo, { ic: 'undo-2' }) : btn('Krok wykonany', complete, { ic: 'check', cls: 'is-main', disabled: store ? null : true }), tm?.start)),
  h('div', { class: 'hz-fx-r' }, h('p', { class: 'hz-fx-i' }, h('span', {}, nb(cur.c.title)), h('b', {}, `${own} z ${cur.c.steps.length}`)), cur.c.time && h('p', { class: 'hz-fx-c' }, cur.c.time), h('ol', { class: 'hz-cook' }, cur.c.steps.map((x, j) => h('li', { class: x.key === cur.key ? 'is-now' : x.done ? 'is-done' : null, 'aria-current': x.key === cur.key ? 'step' : null }, h('b', {}, x.done ? icon('check', { size: 18 }) : String(j + 1)), h('span', {}, nb(x.text))))), notes.map(p => note(p.type, p.text))));
  swipeRow(body, cur.done ? { left: { label: 'Cofnij', ic: 'undo-2', tone: 'neutral', run: undo } } : { right: { label: 'Krok wykonany', ic: 'check', run: complete } });
  add(box, top(`${dateText(date)}, ${k} ${ofSteps(l.length)}`), tm ? tm.box(towers) : towers, body, n && h('footer', { class: 'hz-fx-f' }, h('p', {}, 'Następnie ', h('b', {}, nb(`${n.c === cur.c ? '' : `${n.c.title}: `}${n.text}`))))); focusKeys(box, { exit, primary: cur.done ? null : complete, nav: go });
}

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Minutnik kroku: przycisk obok „Krok wykonany”; w czasie odliczania wieże kart zmieniają się w minuty. Odliczanie globalne (signal.js) — trwa po wyjściu z widoku i po odświeżeniu.
export function stepTimer(key, min, name, ctx, light) {
  let host = null, towers = null, id = null; const start = btn('', () => { const c = countdown(key); if (c && !c.done) stopCountdown(key); else startCountdown(key, min * 60, name, x => ctx.flash(`Minutnik: ${x}, czas minął.`, 'info')); paint(); }, { ic: null });
  const K = Math.max(12, Math.min(48, min * 4)), num = h('b', {}), say = h('span', {}), bars = Array.from({ length: K }, (_, j) => h('i', { style: { height: `${(16 + 84 * Math.sin(Math.PI * (j + .5) / K)).toFixed(1)}%` } })), view = h('section', { class: 'hz-fx-p', 'aria-label': `Minutnik ${min} min` }, h('p', { class: 'hz-fx-pt', role: 'timer' }, num, say), h('div', { class: 'hz-sc' }, h('div', { class: 'hz-mn', 'aria-hidden': 'true' }, bars)));
  const paint = () => {
    const c = countdown(key), on = c && !c.done, left = c ? Math.max(0, c.left) : min * 60, j = Math.min(K, Math.floor((min * 60 - left) / (min * 60) * K)); start.replaceChildren(icon(on ? 'square' : 'play', { size: 20 }), h('span', {}, on ? 'Zatrzymaj' : c?.done ? 'Od nowa' : `Start ${min} min`)); start.setAttribute('aria-label', on ? `Zatrzymaj minutnik: ${name}` : `Start minutnika ${min} min: ${name}`);
    if (host) host.replaceChildren(c ? view : towers); num.textContent = mmss(Math.ceil(left)); say.textContent = on ? `z ${min} min` : 'czas minął'; bars.forEach((b, x) => { const q = x < j ? 'is-on' : x === j ? 'is-now' : ''; if (b.className !== q) b.className = q; }); light(c ? (Math.min(K - 1, j) + .5) / K : null);
    if (on && !id) id = setInterval(() => { if (host?.isConnected) paint(); else { clearInterval(id); id = null; } }, 1000); if (!on && id) { clearInterval(id); id = null; }
  };
  return { start, box: t => { towers = t; host = h('div', {}); paint(); return host; } };
}
