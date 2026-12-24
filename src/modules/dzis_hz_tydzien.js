// D-130 („Horyzont”, etap 4): Tydzień — siedem linii dnia jedna pod drugą. Godziny zgadzają się w pionie, pod każdym dniem fakty z planu i wykonanie z dziennika.
// Dane te same co w stylu „Poprzedni” (weekSummary, dayExec); dotknięcie dnia otwiera jego plan w skali „Dzień”.
import { h, add, fmt, pct } from '../ui/dom.js';
import { nb, roundLink, scales } from '../ui/hz.js';
import { watchScene } from '../ui/hz-head.js';
import { arc } from '../ui/gauges.js';
import { sizeText } from '../ui/text.js';
import { silhouette, skyBand } from '../ui/skyline.js';
import { skyRange } from '../ui/sky.js';
import { minLabel } from '../core/calc/now.js';
import { AREAS, dayMinutes, mondayOf, weekSummary } from '../core/calc/week.js';
import { PLAN_END, PLAN_START } from '../core/resolver.js';
import { addDays, dayShort, longDate, shortDate, spanDate } from '../core/dates.js';
import { dayExec } from './dzis_data.js';
import { blocksText, model, n, read } from './dzis_hz_kit.js';

const FROM = 405, TO = 1440, HOURS = [9, 12, 15, 18, 21];
export const hours = m => `${fmt(m / 60, 1)} h`;
const span = a => { const z = addDays(a, 6); return a.slice(0, 7) === z.slice(0, 7) ? spanDate(a, z).replace(/ \d{4}$/, '') : `${shortDate(a)} – ${shortDate(z)}`; };
const url = d => `#/dzis?v=tydzien&d=${d}`;

// Ile do przeczytania i rozwiązania: suma stron, pytań, zadań i kazusów z bloków dnia (D-132: każda miara osobno)
const amount = l => { const p = l.reduce((a, b) => a + read(b).pages, 0), q = new Map(); for (const b of l) { const r = read(b); if (r.questions) q.set(r.unit, (q.get(r.unit) || 0) + r.questions); }
  return [p && n(p, 'strona', 'strony', 'stron'), ...[...q].map(([unit, questions]) => sizeText({ pages: 0, questions, unit }))].filter(Boolean).join(', '); };

function dayRow(ctx, c, x) {
  const { r, date } = c, own = date === ctx.today, bs = [...r.mpw.blocks, ...r.cfa.blocks], ex = date <= ctx.today ? dayExec(c.st, date) : null, m = dayMinutes(c.points);
  const f = x.outside || x.zero ? [] : [
    bs.length ? [`${blocksText(bs.length)}, ${minLabel(m.mpw + m.cfa)}`, 1] : !r.blocks && !r.thesis && ['bez bloków nauki', 1], amount(bs) && [amount(bs)],
    x.mpwSim && [`symulacja MPW ${x.mpwSpan.sim.from}`, 1], x.mock && ['mock CFA', 1], x.blocks && [x.blocks, 1], x.recall && ['recall'],
    c.setsTotal > 0 && [`${fmt(c.exercises.length)} ćw., ${n(c.setsTotal, 'seria', 'serie', 'serii')}`], [x.noDiet ? 'bez diety' : `${fmt(x.kcal)} kcal, dieta ${x.diet}`], x.shopping && [`zakupy ${x.shopping}`], x.note && [x.note],
    ex?.total > 0 && [`wykonane ${pct(ex.done / ex.total * 100)}`, 1]].filter(Boolean);
  return h('li', { class: `hz-td${own ? ' is-now' : ''}${date < ctx.today ? ' is-past' : ''}` },
    h('a', { href: own ? '#/dzis?s=dzien' : `#/dzis?d=${date}`, 'aria-current': own ? 'date' : null, 'aria-label': `${x.dayName}, ${longDate(date)}${own ? ' (dziś)' : ''}: ${x.outside ? 'poza planem' : x.training}` },
      h('b', {}, dayShort(date)), h('span', {}, shortDate(date)), h('strong', {}, x.outside ? 'poza planem' : x.zero ? 'Dzień zero, planowanie' : nb(x.training))),
    h('div', { class: 'hz-td-s' }, silhouette(date, c.points, c.state, { from: FROM, to: TO }), own && c.now > FROM && h('i', { class: 'hz-td-n', 'aria-hidden': 'true', style: { left: `${((c.now - FROM) / (TO - FROM) * 100).toFixed(2)}%` } })),
    f.length > 0 && h('p', {}, f.map(([t, b]) => h(b ? 'b' : 'span', {}, nb(t)))));
}

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderWeekHz(root, ctx) {
  const date = ctx.params.get('d') || ctx.today, mon = mondayOf(date), W = weekSummary(date), D = W.map(x => model(ctx, x.date)), all = k => D.flatMap(c => c.r[k].blocks), done = D.map(c => c.done);
  const M = all('mpw'), C = all('cfa'), sum = Object.fromEntries(AREAS.map(k => [k, D.reduce((a, c) => a + dayMinutes(c.points)[k], 0)])), sets = D.reduce((a, c) => a + c.setsTotal, 0), made = D.reduce((a, c) => a + c.setsDone, 0);
  const ex = W.filter(x => x.date <= ctx.today).map(x => dayExec(ctx.store?.state, x.date)).filter(Boolean), eD = ex.reduce((a, x) => a + x.done, 0), eT = ex.reduce((a, x) => a + x.total, 0);
  const g = (domain, name, k, z, sub) => z > 0 && h('div', { class: 'hz-arc-c', 'data-domain': domain, role: 'group', 'aria-label': `${name}: ${k} z ${z}, ${sub}` }, arc(z, k, name), h('span', { class: 'hz-arc-v', 'aria-hidden': 'true' }, h('b', {}, k), ` z ${z}`), h('span', { class: 'hz-arc-n' }, name, h('small', {}, sub)));
  const facts = [eT > 0 && ['Wykonanie planu do dziś', pct(eD / eT * 100)], sum.thesis > 0 && ['Praca dyplomowa', hours(sum.thesis)], sum.studies > 0 && ['Studia', hours(sum.studies)]].filter(Boolean);
  const scene = h('div', { class: 'hz-scene is-day is-quiet is-week', 'data-domain': 'home' }, h('section', { class: 'hz-top is-day', 'aria-label': 'Podsumowanie tygodnia' },
    h('header', { class: 'hz-head' }, h('div', { class: 'hz-head-d' }, h('h1', {}, 'Tydzień ', h('span', {}, span(mon))),
      h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana tygodnia' }, mon > mondayOf(PLAN_START) && roundLink('chevron-left', 'Poprzedni tydzień', url(addDays(mon, -7))), addDays(mon, 7) <= PLAN_END && roundLink('chevron-right', 'Następny tydzień', url(addDays(mon, 7))))),
    scales('week', date)),
    h('div', { class: 'hz-line is-day hz-wk' }, h('div', { class: 'hz-sky', 'aria-hidden': 'true' }, skyBand(skyRange(date, FROM, TO, 46))),
      h('div', { class: 'hz-arcs-g' }, g('mpw', 'Bloki MPW', M.filter(done[0]).length, M.length, hours(sum.mpw)), g('cfa', 'Bloki CFA', C.filter(done[0]).length, C.length, hours(sum.cfa)), g('train', 'Serie', made, sets, n(D.filter(c => c.setsTotal).length, 'trening', 'treningi', 'treningów')))),
    facts.length > 0 && h('dl', { class: 'hz-wk-f' }, facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))));
  add(root, scene, h('section', { class: 'hz-tds', 'aria-label': 'Dni tygodnia' }, h('div', { class: 'hz-td-h', 'aria-hidden': 'true' }, HOURS.map(x => h('span', { style: { left: `${((x * 60 - FROM) / (TO - FROM) * 100).toFixed(2)}%` } }, x))), h('ol', {}, W.map((x, i) => dayRow(ctx, D[i], x)))));
  root.classList.add('is-hz'); watchScene(scene); document.documentElement.dataset.domain = 'home';
}
