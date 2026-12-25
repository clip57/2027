// D-130 („Horyzont”, etap 4): Rok — godziny każdego tygodnia planu jako miasto na horyzoncie, egzaminy i obrona jako maszty ze światłem.
// Niebo nad tygodniami jest prawdziwe: środa, godzina 17:00 w Warszawie. Wszystkie liczby z punktów dnia (core/calc/week.js), liczone raz.
import { h, add, clear, fmt } from '../ui/dom.js';
import { link, nb, scales, svg } from '../ui/hz.js';
import { probe } from '../ui/hz-chart.js';
import { watchScene } from '../ui/hz-head.js';
import { skyBand } from '../ui/skyline.js';
import { skyColors, sunAlt } from '../ui/sky.js';
import { AREAS, milestones, planWeeks } from '../core/calc/week.js';
import { PLAN_END, PLAN_START } from '../core/resolver.js';
import { addDays, dayShort, diffDays, shortDate, spanDate } from '../core/dates.js';
import { n } from './dzis_hz_kit.js';
import { hours } from './dzis_hz_tydzien.js';
import { clocks, ownMatters } from '../core/calc/matters.js';

const NAME = { mpw: 'MPW', cfa: 'CFA', thesis: 'Praca dyplomowa', studies: 'Studia', train: 'Trening' };
const MONTH = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const H = 200;
const wait = d => (d === 0 ? 'dziś' : d === 1 ? 'jutro' : `za ${n(d, 'dzień', 'dni', 'dni')}`);

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderYearHz(root, ctx) {
  const T = planWeeks(), N = T.length, first = T[0].from, top = Math.max(...T.map(w => w.sum)), cur = T.findIndex(w => ctx.today >= w.from && ctx.today < addDays(w.from, 7)), start = Math.max(0, cur);
  const pos = (d, half = .5) => `${((diffDays(first, d) + half) / (N * 7) * 100).toFixed(2)}%`;
  const city = svg('svg', { viewBox: `0 0 ${N * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  T.forEach((w, i) => { let y = H; for (const k of AREAS) { const v = w.min[k] / top * H; if (v < .5) continue; y -= v; city.append(svg('rect', { x: i * 10 + .7, y: y.toFixed(2), width: 8.6, height: Math.max(.6, v - 1).toFixed(2), class: `is-${i < cur ? 'on' : i === cur ? 'now' : 'plan'}`, 'data-domain': k })); } });
  const pick = svg('rect', { y: 0, width: 10, height: H, class: 'hz-yr-p' }); city.append(pick);
  const masts = milestones(PLAN_START).filter(x => /^(Egzamin|Obrona)/.test(x.text)).map((x, i) => h('i', { class: 'hz-yr-m', style: { left: pos(x.date), '--i': i } }, h('b', {}, `${x.area === 'thesis' ? 'Obrona' : NAME[x.area]} ${shortDate(x.date)}`)));
  const months = []; for (let d = `${PLAN_START.slice(0, 7)}-01`; d <= PLAN_END;) { if (d >= first) months.push(d); const [y, m] = d.split('-').map(Number); d = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`; }
  const box = h('div', { class: 'hz-yr-o', 'aria-live': 'polite' }), range = w => spanDate(w.from, addDays(w.from, 6));
  const show = i => {
    const w = T[i]; pick.setAttribute('x', String(i * 10)); clear(box);
    add(box, h('h2', {}, i === cur ? 'Ten tydzień ' : 'Tydzień ', h('span', {}, range(w))), h('dl', {}, AREAS.map(k => h('div', { 'data-domain': k, class: w.min[k] ? null : 'is-none' }, h('dt', {}, NAME[k]), h('dd', {}, hours(w.min[k])))), h('div', { class: 'is-sum' }, h('dt', {}, 'Razem'), h('dd', {}, hours(w.sum)))),
      w.facts.length > 0 && h('p', { class: 'hz-yr-x' }, nb(w.facts.map(x => `${dayShort(x.date)} ${x.text}`).join(', '))), link('Otwórz tydzień', `#/dzis?v=tydzien&d=${i === cur ? ctx.today : w.from < PLAN_START ? PLAN_START : w.from}`, { ic: 'calendar-range', cls: 'is-small' }));
  };
  const P = probe(h('div', { class: 'hz-yr-c' }, city, masts, cur >= 0 && h('i', { class: 'hz-yr-n', style: { left: pos(ctx.today) } })), { label: 'Tydzień planu', n: N, start, keep: true, onMove: show, cls: 'hz-yr',
    read: i => [`Tydzień ${range(T[i])}`, ...AREAS.filter(k => T[i].min[k]).map(k => `${NAME[k]} ${hours(T[i].min[k])}`), `razem ${hours(T[i].sum)}`] });
  const S = ctx.store?.state?.settings, M = [...ownMatters(S), ...clocks(S, ctx.today)].filter(x => !x.done && x.date >= ctx.today).map(x => ({ date: x.date, area: 'home', text: x.own ? `${x.title}${x.time ? `, ${x.time}` : ''}` : `Termin: ${x.title}` }));   // D-134
  const L = [...milestones(ctx.today), ...M].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), scene = h('div', { class: 'hz-scene is-day is-quiet is-year', 'data-domain': 'home' }, h('section', { class: 'hz-top is-day', 'aria-label': 'Rok planu' },
    h('header', { class: 'hz-head' }, h('div', { class: 'hz-head-d' }, h('h1', {}, 'Rok planu')), h('p', { class: 'hz-facts' }, h('span', {}, `${shortDate(PLAN_START)}.${PLAN_START.slice(0, 4)} – ${shortDate(PLAN_END)}.${PLAN_END.slice(0, 4)}`), h('span', {}, `${fmt(T.reduce((a, w) => a + w.sum, 0) / 60, 0)} h zajęć`), h('span', {}, n(N, 'tydzień', 'tygodnie', 'tygodni'))), scales('year', ctx.today)),
    h('div', { class: 'hz-line is-day' }, h('div', { class: 'hz-sky', 'aria-hidden': 'true' }, skyBand(T.map(w => skyColors(sunAlt(addDays(w.from, 2), 1020))))), P.el,
      h('div', { class: 'hz-yr-a', 'aria-hidden': 'true' }, months.map(d => h('span', { style: { left: pos(d, 0) } }, MONTH[Number(d.slice(5, 7)) - 1]))))),
  h('section', { class: 'hz-yr-b', 'aria-label': 'Wybrany tydzień' }, box, h('p', { class: 'hz-yr-s' }, 'Niebo nad tygodniami: środa, godzina 17:00 w Warszawie.')));
  add(root, scene, h('section', { class: 'hz-yr-l', 'aria-labelledby': 'hz-yr-h' }, h('h2', { id: 'hz-yr-h' }, 'Przed Tobą'), L.length ? h('ol', {}, L.map(x => h('li', { 'data-domain': x.area }, h('time', {}, `${dayShort(x.date)} ${shortDate(x.date)}`), h('span', {}, nb(x.text)), h('b', {}, wait(diffDays(ctx.today, x.date)))))) : h('p', { class: 'hz-mute' }, 'Wszystkie ważne daty planu są już za Tobą.'), link('Sprawy i terminy', '#/dzis?v=sprawy', { ic: 'list-todo', cls: 'is-small' })));
  root.classList.add('is-hz'); watchScene(scene); document.documentElement.dataset.domain = 'home';
}
