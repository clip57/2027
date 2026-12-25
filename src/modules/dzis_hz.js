// D-126 („Horyzont”, etap 2): widok „Dziś” jako jedna linia czasu. Skala „Teraz” — to, co trwa, z pełnymi parametrami, i to, co dalej;
// skala „Dzień” — cały plan dowolnego dnia. Tydzień i miesiąc: istniejące widoki z tym samym przełącznikiem skal.
// Każda informacja w jednym miejscu: dawki, bloki i trening w planie dnia, postęp w liczbach, zaległości w „Wymaga uwagi”.
import { h, add, fmt, pct, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { btn, facts, link, nb, roundLink, scales } from '../ui/hz.js';
import { watchScene } from '../ui/hz-head.js';
import { arc, energyBar } from '../ui/gauges.js';
import { hm, silhouette, skyBand, skyline } from '../ui/skyline.js';
import { skyRange } from '../ui/sky.js';
import { hiddenCards } from '../ui/prefs.js';
import { reduced } from '../ui/motion.js';
import { SRC } from '../core/data.js';
import { loadPlanTasks } from '../core/plan-tasks.js';
import { PLAN_END, PLAN_REAL_START, PLAN_START, DIET_START, TRAIN_START, resolveDay } from '../core/resolver.js';
import { addDays, dayName, dayShort, longDate, shortDate } from '../core/dates.js';
import { attention } from '../core/calc/attention.js';
import { dayPoints, pointNow } from '../core/calc/day-points.js';
import { hhmmNow, toMin } from '../core/calc/now.js';
import { nextShopping } from '../core/calc/inventory.js';
import { isTab, byId } from './registry.js';
import { ATTN_ACT, activityGrid, dayData, statusStrip, storeSignals } from './dzis_data.js';
import { blocksText, byTime, joined, macros, model, n, planOf, read, total } from './dzis_hz_kit.js';
import { nowPanel } from './dzis_hz_panel.js';
import { blockRow, doseRow, pointRow, ribbon } from './dzis_hz_rows.js';
import { row, tile } from '../ui/hz.js';
import { ownMatters } from '../core/calc/matters.js';
import { poranekBox, poranekCall } from './poranek.js';
import { sprawyBox, toggleMatter } from './sprawy.js';

// Podgląd innego punktu dnia: tylko w pamięci widoku — wraca do „teraz” po zmianie adresu albo po kwadransie
/** @type {{ date:string, t:number, at:number } | null} */ let peek = null;
let film = null;   // skąd jedzie linia dnia po wybraniu punktu
const PEEK_MS = 15 * 60e3;
globalThis.addEventListener?.('hashchange', () => { peek = null; });

const cap = s => s && s[0].toUpperCase() + s.slice(1);
const dayUrl = (d, today) => (d === today ? '#/dzis' : `#/dzis?d=${d}`);

export function renderDzisHz(root, ctx) {
  const date = ctx.params.get('d') || ctx.today, live = date === ctx.today, now = live && ctx.params.get('s') !== 'dzien', scale = now ? 'now' : 'day';
  if (peek && (peek.date !== date || !now || Date.now() - peek.at > PEEK_MS)) peek = null;
  const c = model(ctx, date, peek?.t ?? null), { r } = c;
  if (r.outside) { outside(root, c); return; }

  const head = header(c, scale), hz = h('section', { class: `hz-top is-${scale}`, 'aria-label': 'Linia dnia' }, head), scene = h('div', { class: `hz-scene is-${scale}${live ? '' : ' is-other'}` }, hz);
  add(root, scene); root.classList.add('is-hz'); watchScene(scene);
  const line = skyline({ date, points: c.points, doses: r.slots.flatMap(s => s.doses), scale, t: live ? c.t : 720, live, now: c.now, state: c.state, taken: c.taken, windows: windowsOf(c), width: hz.clientWidth || innerWidth,
    onSky: (cols, f) => { scene.style.setProperty('--hx', f.toFixed(4)); cols.forEach((x, i) => scene.style.setProperty(`--n${i}`, x)); }, onPick: (m, byKey, from) => (now ? choose(m, byKey, from) : byKey ? line.set(m, true) : show(m)) });
  line.rail.id = 'hz-rail'; hz.append(line.el); line.fit();
  // Skala „Teraz”: wybrany punkt trafia do panelu; bieżąca minuta wraca do „teraz”
  const choose = (m, byKey, from) => { if (m === c.t) { line.set(m); return; } film = from; peek = m === c.now ? null : { date, t: m, at: Date.now() }; ctx.rerender(); if (byKey) document.getElementById('hz-rail')?.focus({ preventScroll: true }); };
  // Skala „Dzień”: dotknięcie wieży prowadzi do wiersza planu
  const show = m => { const p = c.points.find(x => x.m0 <= m && m < x.m1), el = p && document.getElementById(p.id); if (live) line.set(c.now); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); el.classList.add('is-shown'); setTimeout(() => el.classList.remove('is-shown'), 1600); };
  if (film != null && now && Math.abs(film - c.t) > 2) line.glide(film, c.t);
  film = null;

  const cur = c.current(), real = live ? pointNow(date, c.points, c.now) : null;
  document.documentElement.dataset.domain = cur?.domain || 'regen';
  let back = null;
  if (now) {
    if (c.peek) { back = btn(`Wróć do teraz, ${hm(c.now)}`, () => { film = c.t; peek = null; ctx.rerender(); }, { ic: 'undo-2', cls: 'hz-back' }); hz.append(back); }
    if (cur) { scene.dataset.domain = cur.domain; scene.classList.toggle('is-quiet', cur.domain === 'home'); const p = nowPanel(c, cur); p.id = 'hz-now'; scene.append(p); }
    const l = ahead(c, cur), J = l.length ? null : resolveDay(addDays(date, 1));   // po ostatnim punkcie dnia lista pokazuje jutrzejszy poranek
    add(root, preNote(r), poranekCall(ctx, c.now), h('div', { class: 'hz-below' }, h('section', { class: 'hz-next', id: 'hz-next', 'aria-labelledby': 'hz-next-h' }, h('h2', { id: 'hz-next-h' }, J ? 'Jutro od rana' : 'Dalej'), J ? (J.outside ? h('p', { class: 'hz-mute' }, 'Jutro poza planem.') : morning(ctx, J.date)) : ribbon(date, l)),
      h('div', { class: 'hz-side' }, attentionList(c), sprawyBox(ctx), poranekBox(ctx, date), numbers(c), stock(c), plans(c), activity(c), tomorrow(c))));
  } else {
    scene.classList.add('is-quiet'); scene.dataset.domain = 'home';
    scene.append(numbers(c));
    add(root, preNote(r), h('div', { class: 'hz-below' }, h('section', { class: 'hz-next', id: 'hz-next', 'aria-labelledby': 'hz-next-h' }, h('h2', { id: 'hz-next-h' }, live ? 'Cały plan dnia' : `Plan: ${dayName(date)}, ${shortDate(date)}`), ribbon(date, wholeDay(c))),
      h('div', { class: 'hz-side' }, live && attentionList(c), live && sprawyBox(ctx), poranekBox(ctx, date), live && stock(c), plans(c), live && activity(c), live && tomorrow(c))));
  }
  // Zadania bloków (część planu doładowywana): panel i szczegóły uzupełniają się po wczytaniu
  for (const P of new Set(c.points.filter(p => p.b).map(p => planOf(p.b)))) if (!P.tasksReady()) loadPlanTasks(P.id).then(x => { if (x && root.isConnected) ctx.soft(); }).catch(() => {});
  if (!live) return;

  const shopDay = c.st ? nextShopping(date, Math.floor(c.now / 60), c.now % 60).date : null;
  ctx.tick(() => {
    const m = toMin(hhmmNow()); if (peek && Date.now() - peek.at > PEEK_MS) { peek = null; ctx.soft(); return; }
    if (m === c.now) return;
    // Nowy punkt planu, koniec zakupów albo pora podsumowania: przerysowanie w tle; w obrębie punktu — tylko linia, minuty i przycisk powrotu
    if (pointNow(date, c.points, m)?.id !== real?.id || (shopDay && nextShopping(date, Math.floor(m / 60), m % 60).date !== shopDay) || (c.now < 1200 && m >= 1200)) { ctx.soft(); return; }
    c.now = m; line.now(m); if (!c.peek) { c.t = m; line.set(m); } if (back) back.lastElementChild.textContent = `Wróć do teraz, ${hm(m)}`;
    c.ticks.forEach(f => f(m));
  });
}

function header(c, scale) {
  const { r, date, ctx } = c, step = d => (d === ctx.today && scale === 'day' ? '#/dzis?s=dzien' : dayUrl(d, ctx.today));
  const f = [r.phase == null ? 'start planu, przed Fazą 0' : `Faza ${r.phase}`, r.sessionLabel, r.noDiet ? 'bez diety' : `${fmt(r.kcal)} kcal, dieta ${r.dietVariant}`, r.cfa.isMock && 'Mock CFA', r.mpw.isSim && 'Symulacja MPW', r.blocks?.short, r.thesis?.short].filter(Boolean);
  return h('header', { class: 'hz-head' }, h('div', { class: 'hz-head-d' }, h('h1', {}, cap(dayName(date)), ' ', h('span', {}, longDate(date).replace(/ \d{4}$/, ''))),
    h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana dnia' }, date !== ctx.today && link('Dziś', '#/dzis', { cls: 'is-small' }), date > PLAN_START && roundLink('chevron-left', 'Poprzedni dzień', step(addDays(date, -1))), roundLink('chevron-right', 'Następny dzień', step(addDays(date, 1))))),
  h('p', { class: 'hz-facts' }, f.map(x => h('span', {}, nb(x)))), scales(scale, date));
}
// Świecące okna wieży: strony lub pytania bloku (co kilka), serie treningu
const windowsOf = c => p => (p.b ? Math.min(24, Math.max(4, read(p.b).pages || Math.round(read(p.b).questions / 2) || 8)) : p.kind === 'train' && p.sl.key === 'main' ? c.setsTotal : 0);
const preNote = r => r.preStart && h('p', { class: 'hz-note', role: 'note' }, `Przed startem planu. Realny początek planu: ${longDate(PLAN_REAL_START)} (dieta od ${longDate(DIET_START)}, trening od ${longDate(TRAIN_START)}).`);

// ---- Listy planu. Drobne przerwy pomijane w „Dalej”, dawki jako osobne wiersze; siedem jednakowych bloków studiów lub pracy to jeden wiersz.
/** @returns {[number, () => HTMLElement][]} */
function ahead(c, cur) {
  const /** @type {[number, () => HTMLElement][]} */ out = joined(c, cur ? cur.m0 : -1).filter(p => p.kind !== 'home' && !(p.kind === 'free' && p.m1 - p.m0 < 30)).map(p => [p.m0, () => pointRow(c, p)]);
  for (const [time, l] of byTime(c.r.slots.flatMap(s => s.doses))) { const m = toMin(time); if (cur?.doses.some(d => d.time === time)) continue; if (m > c.now || (m > c.now - 60 && !l.every(c.taken))) out.push([m - .5, () => doseRow(c, time, l)]); }
  return [...out, ...timed(c, cur ? cur.m0 : c.now - 60)].sort((a, b) => a[0] - b[0]);
}
// D-134: własne sprawy z godziną stoją w planie dnia
const timed = (c, from = -1) => /** @type {[number, () => HTMLElement][]} */ (ownMatters(c.st?.settings).filter(x => x.date === c.date && x.time && toMin(x.time) >= from).map(x => [toMin(x.time) + .2, () => row({ key: x.key, domain: 'home', cls: x.done ? 'is-done' : '', time: x.time, sub: 'sprawa', title: x.title, body: x.note && h('p', { class: 'hz-row-p' }, nb(x.note)),
  tile: tile({ key: x.key, on: x.done, ic: 'list-todo', domain: 'home', aria: `${x.title}: ${x.done ? 'zrobione' : 'do zrobienia'}`, onclick: () => toggleMatter(c.ctx, x) }) })]));
const wholeDay = c => /** @type {[number, () => HTMLElement][]} */ ([...c.points.map(p => [p.m0, () => pointRow(c, p)]), ...byTime(c.r.slots.flatMap(s => s.doses)).map(([time, l]) => [toMin(time) + .5, () => doseRow(c, time, l)]), ...timed(c)]).sort((a, b) => a[0] - b[0]);
const morning = (ctx, date) => { const j = model(ctx, date); return ribbon(date, j.points.filter(p => p.kind !== 'home' && p.kind !== 'free').slice(0, 5).map(p => [p.m0, () => pointRow(j, p)])); };

// ---- „Wymaga uwagi”: zaległe bloki od razu do odhaczenia, pozostałe sygnały z przejściem do miejsca, w którym można je zamknąć
function attentionList(c) {
  const { ctx, st } = c, all = attention(st, { today: ctx.today, hour: Math.floor(c.now / 60), custom: st?.catalogUser || [] }), late = new Set(all.map(x => x.id)), box = h('div', { class: 'hz-attn-l' });
  const D = [['mpw', SRC.mpw.D], ['cfa', SRC.cfa.D]].filter(([k]) => late.has(k)).map(([k, d]) => [k, /** @type {any} */ (d).bloki.filter(b => b.data < ctx.today && !c.done(b))]);
  for (const [k, l] of D) if (l.length) box.append(h('div', {}, h('h3', {}, icon('triangle-alert', { size: 20 }), `Zaległe bloki ${k === 'mpw' ? 'MPW' : 'CFA'}: ${l.length}`), h('div', { class: 'hz-rows is-plain' }, l.slice(0, 3).map(b => blockRow(c, b, { dated: true }))), link(l.length > 3 ? `Wszystkie zaległe: ${l.length}` : 'Pokaż w harmonogramie', `#/${k}?v=harmonogram&zal=1`, { cls: 'is-small' })));
  const none = h('p', { class: 'hz-mute' }, 'Nic. Wszystko do tej chwili zamknięte.');
  const put = l => { for (const x of l) { const act = ATTN_ACT[x.id]?.(ctx), i = x.text.indexOf(': '), [a, b] = i > 0 ? [x.text.slice(0, i), x.text.slice(i + 2)] : [x.text, ''], num = /^\d+$/.test(b);
    box.append(h('div', { class: `is-${x.level}` }, h('h3', {}, icon(x.level === 'warn' ? 'triangle-alert' : 'info', { size: 20 }), num ? x.text : a), b && !num && h('p', {}, nb(b)), h('div', { class: 'hz-attn-a' }, act && link(act.label, act.href, { ic: act.ic, cls: 'is-small' }), link('Szczegóły', x.href, { cls: 'is-small', 'aria-label': `Szczegóły: ${a}` })))); }
    none.hidden = box.childElementCount > 0; };
  put(all.filter(x => !(x.id === 'mpw' || x.id === 'cfa'))); storeSignals(ctx).then(put);
  return h('section', { class: 'hz-attn', 'aria-labelledby': 'hz-attn-h' }, h('h2', { id: 'hz-attn-h' }, 'Wymaga uwagi'), none, box);
}

// ---- Liczby dnia: łuki z odnośnikami do modułów (ta sama treść co karty i kafle obecnego wyglądu, każda raz)
function numbers(c) {
  const { r, date, st } = c, off = hiddenCards(), d = r.slots.flatMap(s => s.doses), sum = [], blocks = P => { const l = P === 'mpw' ? r.mpw.blocks : r.cfa.blocks; return [l.filter(c.done).length, l.length]; };
  const g = (domain, name, k, z, href) => { if (!z) return null; sum.push([k, z]); return h('a', { class: 'hz-arc-c', href, 'data-domain': domain, 'aria-label': `${name}: ${k} z ${z}` }, arc(z, k, name), h('span', { class: 'hz-arc-v', 'aria-hidden': 'true' }, h('b', {}, k), ` z ${z}`), h('span', { class: 'hz-arc-n' }, name)); };
  const M = blocks('mpw'), C = blocks('cfa'), care = c.careProgress(), prep = c.stages().flatMap(s => s.cards).flatMap(k => k.steps), t = c.r.meals.reduce((a, m) => ({ p: a.p + m.total.p, c: a.c + m.total.c, f: a.f + m.total.f }), { p: 0, c: 0, f: 0 });
  const arcs = [g('mpw', 'Bloki MPW', M[0], M[1], `#/mpw?v=dzien&d=${date}`), g('cfa', 'Bloki CFA', C[0], C[1], `#/cfa?v=dzien&d=${date}`), g('train', 'Serie', c.setsDone, c.setsTotal, `#/trening?d=${date}`),
    !off.has('supp') && g('care', 'Dawki', st ? d.filter(c.taken).length : 0, d.length, `#/suplementy?d=${date}`), !off.has('prep') && g('diet', 'Meal prep', prep.filter(x => x.done).length, prep.length, `#/mealprep${c.live ? '' : `?d=${date}`}`), !off.has('care') && care && g('care', 'Pielęgnacja', care.done, care.total, `#/pielegnacja?d=${date}`)];
  const done = sum.reduce((a, x) => a + x[0], 0), all = sum.reduce((a, x) => a + x[1], 0), closing = c.past || (c.live && c.now >= 1200);
  return h('section', { class: 'hz-numbers', 'aria-labelledby': 'hz-num-h' }, h('h2', { id: 'hz-num-h' }, closing ? 'Podsumowanie dnia' : c.live ? 'Dziś w liczbach' : 'Dzień w liczbach'), closing && all > 0 && h('p', { class: 'hz-sum' }, h('b', {}, pct(done / all * 100)), ` planu wykonane, ${done} z ${all}`), h('div', { class: 'hz-arcs-g' }, arcs),
    !r.noDiet && r.kcal > 0 && h('a', { class: 'hz-meals', href: `#/dieta?d=${date}`, 'data-domain': 'diet' }, h('span', { class: 'hz-meals-n' }, 'Plan posiłków'), h('span', { class: 'hz-num-v' }, h('b', {}, fmt(r.kcal)), h('span', {}, 'kcal')), energyBar(t), macros(t)));
}
function stock(c) {
  const D = dayData(c.r, c.date, c.ctx.store, c.ctx.today).inv; if (!D || hiddenCards().has('inv')) return null; const k = D.critical.length;
  return h('section', { class: 'hz-box', 'aria-labelledby': 'hz-inv-h', 'data-domain': 'prep' }, h('h2', { id: 'hz-inv-h' }, 'Zapasy'), D.known ? [h('p', { class: 'hz-lead' }, k ? `${k} ${plural(k, 'pilna pozycja', 'pilne pozycje', 'pilnych pozycji')}` : 'Bez pilnych braków'), statusStrip(D)] : h('p', { class: 'hz-mute' }, 'Brak stanów. Wczytaj kopię zapasów w Danych albo ustaw stany w Zapasach.'),
    facts(['Zakupy', `${dayShort(D.shop.date)} ${shortDate(D.shop.date)}${D.shop.from ? `, ${D.shop.from}` : ''}`], D.known && ['Do kupienia', n(D.toBuy, 'pozycja', 'pozycje', 'pozycji')], k > 0 && ['Najpilniejsze', nb(D.critical.slice(0, 4).map(x => x.it.name).join(', '))]), link('Zapasy', '#/zapasy', { ic: 'package', cls: 'is-small' }));
}
function plans(c) {
  if (hiddenCards().has('plan')) return null; const l = ['mpw', 'cfa'].filter(id => (id === 'mpw' ? isTab(byId.mpw, c.date) : c.r.cfa.inPlan)).map(id => { const P = planOf({ egzamin: id === 'mpw' ? 'MPW' : 'CFA' }), z = total(P), k = c.st?.[P.fields.done]?.size || 0;
    return h('a', { class: 'hz-plan', href: `#/${id}?v=plan`, 'data-domain': id }, h('span', {}, `Plan ${P.name}`), h('b', {}, pct(k / z * 100)), h('i', { class: 'hz-bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${k / z * 100}%` } })), h('small', {}, `${k} z ${n(z, 'bloku', 'bloków', 'bloków')}`)); });
  return l.length ? h('section', { class: 'hz-box', 'aria-labelledby': 'hz-plans-h' }, h('h2', { id: 'hz-plans-h' }, 'Plany nauki'), l) : null;
}
const activity = c => !hiddenCards().has('act') && h('section', { class: 'hz-box', 'aria-labelledby': 'hz-act-h', 'data-domain': 'train' }, h('h2', { id: 'hz-act-h' }, 'Aktywność treningowa'), activityGrid(c.ctx.store, c.ctx.today), link('Statystyki', '#/trening?v=stat', { ic: 'dumbbell', cls: 'is-small' }));
function tomorrow(c) {
  const D = addDays(c.ctx.today, 1), j = resolveDay(D); if (j.outside) return null; const P = dayPoints(j), M = j.mpw.blocks.length, C = j.cfa.blocks.length, z = P.find(p => p.kind === 'shop');
  return h('section', { class: 'hz-box', 'aria-labelledby': 'hz-tom-h' }, h('h2', { id: 'hz-tom-h' }, 'Jutro'), silhouette(D, P, p => (p.b && c.done(p.b) ? 'done' : 'plan')),
    facts([`${dayShort(D)} ${shortDate(D)}`, h('b', {}, j.sessionLabel)], ['Nauka', [M && `MPW: ${blocksText(M)}`, C && `CFA: ${blocksText(C)}`].filter(Boolean).join(', ') || j.blocks?.short || 'bez bloków'], j.thesis && ['Praca', j.thesis.short], z && ['Zakupy', z.from], ['Dieta', j.noDiet ? 'bez diety' : `${fmt(j.kcal)} kcal, ${j.dietVariant}`]), link('Plan jutra', `#/dzis?d=${D}`, { cls: 'is-small', ic: 'arrow-right' }));
}

// Niebo dnia bez punktów planu
const emptySky = date => h('div', { class: 'hz-line is-day is-empty' }, h('div', { class: 'hz-sky', 'aria-hidden': 'true' }, skyBand(skyRange(date, 400, 1440, 46))));

// Dzień poza planem: przed Dniem zero albo po końcu planu
function outside(root, c) {
  const { r, date } = c, target = r.after ? PLAN_END : PLAN_START;
  root.classList.add('is-hz');
  add(root, h('div', { class: 'hz-scene is-day is-other is-quiet', 'data-domain': 'home' }, h('section', { class: 'hz-top is-day' }, h('header', { class: 'hz-head' }, h('div', { class: 'hz-head-d' }, h('h1', {}, cap(dayName(date)), ' ', h('span', {}, longDate(date))), h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana dnia' }, link('Dziś', '#/dzis', { cls: 'is-small' }))), h('p', { class: 'hz-facts' }, h('span', {}, 'poza planem'))), emptySky(date))),
    h('div', { class: 'hz-below' }, h('section', { class: 'hz-next dz-outside' }, h('h2', {}, 'Poza planem'), h('p', {}, r.after ? `Plan zakończył się ${longDate(PLAN_END)}. Dni późniejsze nie mają planu dnia, treningu, suplementacji ani zużycia w Zapasach.`
      : `Realny początek planu: ${longDate(PLAN_REAL_START)} (regularny trening i dieta od ${longDate(TRAIN_START)}). Dni wcześniejsze są historią: zapisane dane zostają, ale nie mają planu dnia, treningu, suplementacji ani zużycia w Zapasach.`), link(`Przejdź do ${shortDate(target)}`, `#/dzis?d=${target}`, { cls: 'is-main' }))));
}
