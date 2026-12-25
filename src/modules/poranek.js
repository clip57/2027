// D-134: Poranek — wpis masy, ciśnienia i snu (raz w tygodniu talia i pas, co 4 tygodnie wszystkie obwody) oraz widok „Pomiary” (#/dzis?v=pomiary).
// Zapis wyłącznie przez `setting` (core/calc/body.js); jedno okno i jedna treść dla obu stylów. Wnioski tylko z zapisanych pomiarów i progów planu.
import { h, add, fmt, numberOf, pct } from '../ui/dom.js';
import { section, sheet, stat, statGrid } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { btn, facts, link, nb, svg } from '../ui/hz.js';
import { head, watchScene } from '../ui/hz-head.js';
import { probe } from '../ui/hz-chart.js';
import { lineChart } from '../ui/charts.js';
import { hiddenCards, isHoryzont } from '../ui/prefs.js';
import { addDays, diffDays, headDate, listDate, range, shortDate } from '../core/dates.js';
import { PLAN_START } from '../core/resolver.js';
import { minLabel } from '../core/calc/now.js';
import * as B from '../core/calc/body.js';

const signed = (v, d = 1) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${fmt(Math.abs(v), d)}`;
const fix = (v, d) => v.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });   // stała liczba miejsc: „80,0 kg”, „0,50”
const kg = v => `${fix(v, 1)}\u00a0kg`;
const TEMPO = { in: 'w zakresie z planu', fast: 'szybciej niż w planie', slow: 'wolniej niż w planie', flat: 'masa bez zmian', up: 'masa rośnie' };
export const tempoText = t => `${signed(t.pct)}% tygodniowo, ${TEMPO[t.code]}`;
export const sleepText = x => { const m = B.sleepMin(x.bed, x.up); return m == null ? null : minLabel(m).replace(/ /g, '\u00a0'); };
/** Podpowiedź do treningu po krótkiej nocy (sekcja 20 planu); plan sesji się nie zmienia. */
export function sleepHint(settings, date) { const m = B.sleepMin(B.bodyOf(settings, 'bed', date), B.bodyOf(settings, 'up', date)); return m != null && m < B.SLEEP_MIN ? `Sen ${minLabel(m)}, poniżej 6,5 h. Plan radzi zdjąć po jednej serii z każdego ćwiczenia w tej sesji.` : null; }

/** Okno wpisu. @param {import('../core/types').Ctx} ctx */
export function poranekSheet(ctx, date = ctx.today) {
  const s = ctx.store?.state?.settings || {}, now = B.dayBody(s, date), due = B.girthsDue(s, date), /** @type {Record<string, HTMLInputElement>} */ f = {};
  const val = x => (x == null ? null : String(x).replace('.', ',')), saved = Object.values(now).some(x => x != null);
  const field = (label, el, hint = null) => h('label', { class: 'field' }, h('span', {}, label), el, hint && h('small', { class: 'muted' }, hint));
  const num = (key, v, o = {}) => (f[key] = /** @type {HTMLInputElement} */ (h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: val(v), ...o })));
  const time = (key, v) => (f[key] = /** @type {HTMLInputElement} */ (h('input', { type: 'time', value: v })));
  const last = k => { const x = B.series(s, k).filter(y => y.date < date).at(-1); return x ? `ostatnio ${fmt(x.v, 1)}, ${listDate(x.date)}` : null; };
  const girth = l => h('div', { class: 'mat-g' }, l.map(([k, name]) => field(`${name}, cm`, num(k, B.bodyOf(s, k, date)), last(k)))), G = B.GIRTHS, W = G.slice(0, 2), R = G.slice(2), waist = due.waist || due.all;
  const waistBox = [girth(W), h('p', { class: 'muted' }, 'Rano, na czczo. Talia: taśma na wysokości pępka.'), s[B.HEIGHT_KEY] == null && field('Wzrost, cm (raz, do stosunku talii do wzrostu)', num('height', null))];
  const dlg = sheet(`Poranek, ${listDate(date)}`,
    h('div', { class: 'mat-g' }, h('div', { class: 'mat-wide' }, field('Waga, kg', num('kg', now.kg), last('kg'))), field('Ciśnienie skurczowe', num('sys', now.sys, { inputmode: 'numeric' })), field('Ciśnienie rozkurczowe', num('dia', now.dia, { inputmode: 'numeric' })),
      field('Zaśnięcie', time('bed', now.bed || (saved ? null : B.PLAN_SLEEP.bed))), field('Pobudka', time('up', now.up || (saved ? null : B.PLAN_SLEEP.up)))),
    !saved && h('p', { class: 'muted' }, 'Godziny snu są z planu. Popraw je, jeśli było inaczej.'),
    waist && h('h3', {}, 'Talia i pas, raz w tygodniu'), waist && h('div', {}, waistBox),
    h('details', { class: 'mat-more' }, h('summary', {}, due.all ? 'Pozostałe obwody: dziś wypada pomiar i zdjęcia sylwetki' : 'Obwody'), !waist && waistBox, girth(R), h('p', { class: 'muted' }, 'Co 4 tygodnie razem ze zdjęciami sylwetki. Zdjęcia zostają w Zdjęciach, aplikacja ich nie zapisuje.')),
    h('button', { class: 'primary mat-save', type: 'button', onclick: async () => {
      const v = {}; for (const [k, el] of Object.entries(f)) v[k] = el.type === 'time' ? el.value || null : numberOf(el);
      const bad = B.check(v); if (bad) { dlg.error(new Error(bad.text)); f[bad.field]?.focus(); return; }
      const ev = B.bodyEvents(s, date, v), back = ev.map(([t, d]) => /** @type {[any, any]} */ ([t, { key: d.key, value: s[d.key] ?? null }]));
      if (!ev.length) { dlg.close(); return; }
      try { await ctx.store.recordMany(ev); } catch (e) { dlg.error(e); return; }
      dlg.close(); ctx.rerender();
      ctx.flash(`Zapisano poranek, ${listDate(date)}`, 'ok', { action: { label: 'Cofnij', icon: 'undo-2', aria: 'Cofnij zapis poranka', run: async () => { await ctx.store.recordMany(back); ctx.rerender(); } } });
    } }, 'Zapisz'));
  f.kg.focus();
}

/** Liczby Poranka: [nazwa, wartość]. */
function rows(s, date) {
  const x = B.dayBody(s, date), m = B.mean7(s, date), t = B.tempo(s, date), N = B.nights(s, date), w = B.whtr(s, date), D = B.dataDays(s, date);
  return [x.kg != null && ['Waga', kg(x.kg)], x.sys != null && ['Ciśnienie', `${x.sys}\u00a0/\u00a0${x.dia}`], sleepText(x) && ['Sen', `${sleepText(x)}, ${x.bed}–${x.up}`],
    m && ['Średnia 7 dni', kg(m.v)], t && ['Tempo', tempoText(t)], N.n > 0 && ['Noce', `${N.ok} z ${N.n} w oknie 23:00 ± 30 min`], w && ['Talia / wzrost', fix(w.v, 2)],
    D > 0 && D < B.DECIDE_DAYS && ['Dane', `dzień ${D} z ${B.DECIDE_DAYS}, zanim plan pozwala zmieniać kalorie`]].filter(Boolean);
}
const has = (s, date) => Object.values(B.dayBody(s, date)).some(x => x != null);

/** Rano, przed wpisem: pasek nad planem dnia. */
export function poranekCall(ctx, minute) {
  const s = ctx.store?.state?.settings; if (!s || hiddenCards().has('body') || minute < 240 || minute >= 720 || has(s, ctx.today) || ctx.today <= PLAN_START) return null;
  const d = B.girthsDue(s, ctx.today), what = `Waga, ciśnienie i sen${d.all ? ', dziś także obwody i zdjęcia' : d.waist ? ', dziś także talia i pas' : ''}.`;
  return h('section', { class: 'mat-call', 'aria-labelledby': 'mat-call-h' }, h('div', {}, h('h2', { id: 'mat-call-h' }, 'Poranek'), h('p', {}, what)), isHoryzont() ? btn('Wpisz', () => poranekSheet(ctx), { ic: 'pencil', cls: 'is-main is-small' }) : h('button', { class: 'primary', onclick: () => poranekSheet(ctx) }, 'Wpisz'));
}
/** Karta w „Dziś” (dzień bieżący i minione). */
export function poranekBox(ctx, date) {
  const s = ctx.store?.state?.settings; if (!s || hiddenCards().has('body') || date > ctx.today || date <= PLAN_START) return null;
  const l = rows(s, date), hz = isHoryzont(), name = has(s, date) ? 'Popraw' : 'Wpisz', open = () => poranekSheet(ctx, date), hint = sleepHint(s, date);
  const body = [l.length ? (hz ? facts(...l) : h('dl', { class: 'kv' }, l.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))) : h('p', { class: hz ? 'hz-mute' : 'muted' }, 'Brak pomiarów z tego dnia.'), hint && h('p', { class: 'mat-hint' }, icon('info', { size: 18 }), h('span', {}, nb(hint)))];
  return hz ? h('section', { class: 'hz-box mat-body', 'aria-labelledby': 'hz-body-h', 'data-domain': 'train' }, h('h2', { id: 'hz-body-h' }, 'Poranek'), body, h('div', { class: 'hz-attn-a' }, btn(name, open, { ic: 'pencil', cls: 'is-small' }), link('Pomiary', '#/dzis?v=pomiary', { cls: 'is-small' })))
    : h('section', { class: 'dz-card' }, h('div', { class: 'dz-card-h' }, h('span', { class: 'dz-ic' }, icon('activity', { size: 18 })), h('h2', {}, 'Poranek'), h('a', { class: 'dz-more', href: '#/dzis?v=pomiary', 'aria-label': 'Pomiary — otwórz' }, icon('chevron-right', { size: 18 }))), body, h('button', { onclick: open }, name));
}

// ---- Pomiary: masa z ostatnich tygodni, obwody i lista wpisów
const FIELDS = ['kg', 'sys', 'bed', ...B.GIRTHS.map(x => x[0])];
function days(s, today) { const all = new Set(FIELDS.flatMap(f => B.series(s, f).map(x => x.date))); return [...all].filter(d => d <= today).sort().reverse(); }
/** Wykres masy: kropki — pomiary, linia — średnia z 7 dni, pas — zakres tempa z planu liczony od pierwszej średniej w oknie. */
function massChart(s, today) {
  const first = B.series(s, 'kg').find(x => x.date <= today)?.date; if (!first) return null;
  const from = [addDays(today, -55), first].sort()[1], L = [...range([from, addDays(today, -13)].sort()[0], today)], v = L.map(d => B.bodyOf(s, 'kg', d)), m = L.map(d => B.mean7(s, d)?.v ?? null), a = m.findIndex(x => x != null), H = 120;
  const lane = (i, p) => m[a] * (1 + p / 100 * (i - a) / 7), all = [...v, ...m, a >= 0 && lane(L.length - 1, B.TEMPO.fast)].filter(x => typeof x === 'number'), lo = Math.min(...all) - .4, hi = Math.max(...all) + .4, y = x => ((hi - x) / (hi - lo) * H).toFixed(1), X = i => i * 10 + 5;
  const el = svg('svg', { viewBox: `0 0 ${L.length * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'mat-mass' });
  if (a >= 0 && a < L.length - 1) { const e = L.length - 1; el.append(svg('path', { class: 'is-band', d: `M${X(a)} ${y(m[a])}L${X(e)} ${y(lane(e, B.TEMPO.slow))}V${y(lane(e, B.TEMPO.fast))}Z` })); }
  el.append(svg('path', { class: 'is-dots', d: v.map((x, i) => (x == null ? '' : `M${X(i)} ${y(x)}h.01`)).join('') }), svg('path', { class: 'is-line', d: m.map((x, i) => (x == null ? '' : `${m[i - 1] == null ? 'M' : 'L'}${X(i)} ${y(x)}`)).join('') }));
  return probe(el, { label: 'Masa dzień po dniu', n: L.length, start: L.length - 1, read: i => [listDate(L[i]), v[i] == null ? 'bez pomiaru' : kg(v[i]), m[i] != null && `średnia ${kg(m[i])}`] });
}
/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderPomiary(root, ctx) {
  const s = ctx.store?.state?.settings || {}, today = ctx.today, hz = isHoryzont(), m = B.mean7(s, today), t = B.tempo(s, today), N = B.nights(s, today), w = B.whtr(s, today), last = B.series(s, 'kg').at(-1), D = days(s, today), open = () => poranekSheet(ctx), lack = B.dataDays(s, today);
  const wait = lack > 0 && lack < B.DECIDE_DAYS ? `Plan pozwala zmieniać kalorie dopiero po 3 tygodniach pomiarów. Dziś jest dzień ${lack} z ${B.DECIDE_DAYS}.` : null;
  const girths = B.GIRTHS.map(([k, name]) => { const l = B.series(s, k); return l.length ? { name, a: l[0], z: l.at(-1), n: l.length } : null; }).filter(Boolean);
  const gBox = girths.length > 0 && h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, 'Obwód'), h('th', { class: 'num' }, 'Ostatnio'), h('th', { class: 'num' }, 'Zmiana'))), h('tbody', {}, girths.map(g => h('tr', {}, h('td', {}, g.name), h('td', { class: 'num' }, `${fmt(g.z.v, 1)} cm, ${shortDate(g.z.date)}`), h('td', { class: 'num' }, g.n > 1 ? `${signed(Math.round((g.z.v - g.a.v) * 10) / 10)} cm` : '–')))));
  const list = D.length > 0 && h('ul', { class: 'mat-l' }, D.slice(0, 60).map(d => { const x = B.dayBody(s, d), g = B.GIRTHS.filter(([k]) => B.bodyOf(s, k, d) != null).length;
    return h('li', {}, h('time', {}, listDate(d)), h('span', {}, nb([x.kg != null && kg(x.kg), x.sys != null && `${x.sys} / ${x.dia}`, sleepText(x) && `sen ${sleepText(x)}`, g > 0 && `obwody: ${g}`].filter(Boolean).join(', '))), h('button', { 'aria-label': `Popraw wpis, ${headDate(d)}`, class: 'mat-e', onclick: () => poranekSheet(ctx, d) }, icon('pencil', { size: 18 }))); }));
  if (!hz) {
    const P = B.series(s, 'kg').slice(-56);
    add(root, h('h1', {}, 'Pomiary'), h('div', { class: 'row mat-top' }, h('button', { class: 'primary', onclick: open }, 'Wpisz poranek'), h('a', { class: 'btn', href: '#/dzis' }, 'Dziś')),
      statGrid(stat('Średnia 7 dni', m ? kg(m.v) : '—', last ? `ostatni pomiar ${kg(last.v)}` : 'od trzech pomiarów'), stat('Tempo', t ? `${signed(t.pct)}%` : '—', t ? `tygodniowo, ${TEMPO[t.code]}` : 'po dwóch tygodniach pomiarów'), stat('Noce w oknie', N.n ? `${N.ok} z ${N.n}` : '—', '23:00 ± 30 min'), stat('Talia / wzrost', w ? fix(w.v, 2) : '—', w ? listDate(w.date) : 'po wpisaniu talii i wzrostu')),
      wait && h('p', { class: 'muted' }, wait), P.length > 1 && section('pm-m', 'Masa', lineChart(P.map(x => ({ label: shortDate(x.date), value: x.v })), { title: 'Masa', unit: ' kg', fmt: x => fmt(x, 1) })), gBox && section('pm-g', 'Obwody', gBox), section('pm-l', 'Wpisy', list || h('p', { class: 'muted' }, 'Brak pomiarów.')));
    return;
  }
  root.classList.add('is-hz'); document.documentElement.dataset.domain = 'train';
  const chart = massChart(s, today), scene = h('div', { class: 'hz-scene is-mod', 'data-domain': 'train' }, head({ domain: 'train', name: 'Pomiary', num: m ? fix(m.v, 1) : last ? fix(last.v, 1) : '–', unit: 'kg', id: [m ? 'Średnia z 7 dni' : last ? 'Ostatni pomiar' : 'Brak pomiarów', last && listDate(last.date)], chart, light: .86,
    title: t ? tempoText(t)[0].toUpperCase() + tempoText(t).slice(1) : last ? 'Tempo po dwóch tygodniach pomiarów' : 'Zacznij od pierwszego pomiaru', sub: nb(wait || (t ? `Zakres z planu: od ${signed(B.TEMPO.slow)} do ${signed(B.TEMPO.fast)}% tygodniowo.` : 'Rano, na czczo, po toalecie.')), actions: [btn('Wpisz poranek', open, { ic: 'pencil', cls: 'is-main' })],
    facts: [N.n > 0 && ['Noce w oknie', `${N.ok} z ${N.n}`, '23:00 ± 30 min'], w && ['Talia / wzrost', fix(w.v, 2), listDate(w.date)], lack > 0 && ['Regularność', pct(B.series(s, 'kg').filter(x => diffDays(x.date, today) < 28 && x.date <= today).length / Math.min(28, lack) * 100), 'dni z wagą']] }));
  add(root, scene, h('div', { class: 'hz-view' }, chart && h('p', { class: 'hz-mute' }, 'Kropki to pomiary, linia to średnia z 7 dni, jasny pas to zakres tempa z planu.'), gBox && h('section', {}, h('h2', {}, 'Obwody'), gBox), h('section', {}, h('h2', {}, 'Wpisy'), list || h('p', { class: 'hz-mute' }, `Waga, ciśnienie i sen z każdego poranka pojawią się tutaj.`))));
  watchScene(scene);
}
