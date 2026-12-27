// D-131 („Horyzont”, etap 5): Kalendarz — miesiąc jako niebo każdej daty z wieżami zajęć, sumy miesiąca (legenda i filtr) i podgląd wybranego dnia.
// Tylko plan z resolvera i odhaczenia z dziennika; adres jak dotąd: #/kalendarz?m=rrrr-mm&d=rrrr-mm-dd, dodatkowo k — pokazana jedna dziedzina.
import { h, add, fmt } from '../ui/dom.js';
import { link, nb, roundLink } from '../ui/hz.js';
import { flat } from '../ui/hz-head.js';
import { silhouette } from '../ui/skyline.js';
import { skyColors, sunAlt } from '../ui/sky.js';
import { blocksText, joined, macros, model, n } from './dzis_hz_kit.js';
import { pointRow } from './dzis_hz_rows.js';
import { minLabel } from '../core/calc/now.js';
import { dayMinutes } from '../core/calc/week.js';
import { SRC } from '../core/data.js';
import { addDays, dayName, longDate, spanDate, weekday } from '../core/dates.js';
import { PLAN_END, PLAN_START } from '../core/resolver.js';
import { chosen, clampMonth, daysIn, FIRST, LAST, monthName, nextMonth } from './kalendarz_data.js';

const NAMES = { mpw: 'MPW', cfa: 'CFA', train: 'Trening', studies: 'Studia', thesis: 'Praca dyplomowa', prep: 'Zakupy', exam: 'Egzaminy i obrona', free: 'Święta' };
const SESSION = { 'Rower + ABS': 'Rower, ABS', 'Bez treningu, 2 × sauna': 'Sauna ×2', 'Basen aerobowy': 'Basen' };
const cap = s => s[0].toUpperCase() + s.slice(1);
const days = k => n(k, 'dzień', 'dni', 'dni');

/** Zajęcia dnia: [dziedzina, opis, znak nad wieżą, okna wieży, krótszy opis w polu dnia]. Okno to blok albo ćwiczenie; świeci po wykonaniu, zaległe ma obrys. */
function marks(c) {
  const { r, date } = c, B = r.blocks, past = date < c.ctx.today, on = past ? 'on' : '', st = b => (c.done(b) ? 'on' : c.late(b) ? 'late' : ''), kinds = k => c.points.filter(p => p.kind === k), out = [];
  if (r.zero) return [['free', 'Dzień zero', '', []]]; if (r.outside) return [];
  const M = r.mpw.blocks, C = r.cfa.blocks, T = kinds('thesis').length, S = kinds('studies').length, shop = r.slots.find(s => s.shop), zj = B?.kind === 'studia' ? (B.desc.match(/zjazd ([IVX]+)/) || [])[1] : null;
  if (date === SRC.cfa.exam) out.push(['exam', 'Egzamin CFA', 'egz.', Array(9).fill('')]);
  if (B?.kind === 'egzamin') out.push(['exam', /MPW/.test(B.title) ? 'Egzamin MPW' : 'Obrona pracy', /MPW/.test(B.title) ? 'egz.' : 'obr.', Array(9).fill(''), /MPW/.test(B.title) ? 'Egzamin' : 'Obrona']);
  if (S) out.push(['studies', zj ? `Studia, zjazd ${zj}` : 'Studia, egzamin', zj || (T ? '' : 'egz.'), Array(Math.min(6, S)).fill(on), 'Studia']);
  if (T) out.push(['thesis', `Praca dypl. ×${T}`, String(T), Array(Math.min(7, T)).fill(on), `Praca ×${T}`]);
  if (B?.kind === 'wyjazd') out.push(['free', 'Wyjazd', 'wyj.', []]);
  if (B?.kind === 'wolne') out.push(['free', B.short.replace(' — wolne', ''), 'św.', []]);
  if (M.length) out.push(['mpw', `${r.mpw.isSim ? 'Arkusz MPW' : 'MPW'} ×${M.length}`, String(M.length), M.map(st), r.mpw.isSim && `Arkusz ×${M.length}`]);
  if (C.length) out.push(['cfa', `${r.cfa.isMock ? 'Mock CFA' : 'CFA'} ×${C.length}`, String(C.length), C.map(st), r.cfa.isMock && `Mock ×${C.length}`]);
  if (r.dayType !== 'free') out.push(['train', SESSION[r.sessionName] || r.sessionName, '', c.exercises.length ? c.exercises.slice(0, 6).map(e => (c.setsOf(e).every(x => x.done) ? 'on' : '')) : [on]]);
  if (shop) out.push(['prep', `Zakupy ${shop.from}`, '', [on]]);
  return out;
}
const sky = d => Object.fromEntries(skyColors(sunAlt(d, 1020)).map((x, i) => [`--n${i}`, x]));

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderCalendarHz(root, ctx) {
  const { today } = ctx, { ym, sel } = chosen(ctx.params, today), first = `${ym}-01`, D = Array.from({ length: daysIn(ym) }, (_, i) => model(ctx, addDays(first, i))), Z = D.map(marks);
  const day = sel || (first < PLAN_START ? PLAN_START : first); let only = NAMES[ctx.params.get('k')] ? ctx.params.get('k') : null;
  const href = (m, d = null) => `#/kalendarz?m=${m}${d ? `&d=${d}` : ''}${only ? `&k=${only}` : ''}`, with_ = k => Z.filter(l => l.some(x => x[0] === k)).length, blocks = k => D.reduce((a, c) => a + (c.r.outside ? 0 : c.r[k].blocks.length), 0);
  const sums = [['mpw', blocks('mpw'), blocksText], ['cfa', blocks('cfa'), blocksText], ['train', with_('train'), days], ['studies', with_('studies'), days], ['thesis', with_('thesis'), days], ['prep', with_('prep'), k => n(k, 'raz', 'razy', 'razy')], ['exam', with_('exam'), days], ['free', Z.filter(l => l.some(x => x[0] === 'free' && x[1] !== 'Dzień zero')).length, days]].filter(x => x[1]);

  const trips = D.filter(c => c.r.blocks?.kind === 'wyjazd').length, freeName = !trips ? NAMES.free : Z.flat().some(x => x[0] === 'free' && !['Wyjazd', 'Dzień zero'].includes(x[1])) ? 'Święta i wyjazd' : 'Wyjazd';
  const cell = (c, i) => { const d = c.date, out = c.r.outside && !c.r.zero, L = Z[i];
    return h('li', {}, h('a', { class: `hz-kc${d === today ? ' is-today' : ''}${d === day ? ' is-sel' : ''}${out ? ' is-out' : ''}`, href: href(ym, d), 'aria-current': d === day ? 'date' : null, style: out ? null : sky(d),
      'aria-label': `${dayName(d)}, ${longDate(d)}${d === today ? ' (dziś)' : ''}: ${out ? 'poza planem' : L.map(x => x[1]).join(', ') || 'bez zajęć'}` },
      h('b', {}, String(i + 1)), h('span', { class: 'hz-kc-t', 'aria-hidden': 'true' }, L.map(([k, t, , , s]) => h('span', { 'data-k': k }, nb(s || t)))),
      h('span', { class: 'hz-kc-w', 'aria-hidden': 'true' }, L.filter(x => x[3].length || x[2]).map(([k, , s, w]) => h('i', { 'data-domain': k, 'data-k': k }, s && h('u', {}, s), w.length > 0 && h('s', {}, w.map(x => h('em', { class: x ? `is-${x}` : null })))))))); };
  const grid = h('ol', { class: 'hz-kc-g', 'aria-label': `Dni: ${monthName(ym)}` }, [...Array(weekday(first) - 1)].map(() => h('li', { 'aria-hidden': 'true' })), D.map(cell));

  // Legenda jest filtrem: wybrana dziedzina zostaje, pozostałe przygasają (bez przerysowania; wybór w adresie)
  const legend = h('div', { class: 'hz-kl-l', role: 'group', 'aria-label': 'Pokaż tylko' }, sums.map(([k, v, f]) => h('button', { type: 'button', 'data-domain': k, 'data-k': k, onclick: () => { only = only === k ? null : k; history.replaceState(history.state, '', href(ym, ctx.params.get('d'))); paint(); } }, h('span', {}, k === 'free' ? freeName : NAMES[k]), h('b', {}, f(v)))));
  const paint = () => { for (const b of legend.children) b.setAttribute('aria-pressed', String(b.dataset.k === only)); legend.classList.toggle('is-one', !!only);
    for (const x of /** @type {NodeListOf<HTMLElement>} */ (grid.querySelectorAll('[data-k]'))) x.classList.toggle('is-dim', !!only && x.dataset.k !== only); for (const a of /** @type {NodeListOf<HTMLAnchorElement>} */ (root.querySelectorAll('a[data-m]'))) a.href = href(a.dataset.m); grid.querySelectorAll('a').forEach((a, i) => { a.href = href(ym, D[i].date); }); };
  const step = (ic, label, m) => { const a = roundLink(ic, label, href(m)); a.dataset.m = m; return a; };
  const [mon, year] = monthName(ym).split(' '), cur = clampMonth(today.slice(0, 7));
  add(root, h('header', { class: 'hz-fh hz-kl-h' }, h('div', { class: 'hz-head-d' }, h('h1', {}, `${cap(mon)} `, h('span', {}, year)), h('nav', { class: 'hz-step-n', 'aria-label': 'Zmiana miesiąca' }, ym !== cur && link('Dziś', '#/kalendarz', { cls: 'is-small', 'aria-label': 'Dziś, ten miesiąc' }), ym > FIRST && step('chevron-left', 'Poprzedni miesiąc', nextMonth(ym, -1)), ym < LAST && step('chevron-right', 'Następny miesiąc', nextMonth(ym, 1)))), legend),
    h('div', { class: 'hz-view is-miesiac' }, h('section', { 'aria-label': monthName(ym) }, h('div', { class: 'hz-kc-d', 'aria-hidden': 'true' }, ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map(x => h('span', {}, x))), grid, h('p', { class: 'hz-mute' }, `Plan: ${spanDate(PLAN_START, PLAN_END)}`)), preview(model(ctx, day))));
  flat(root); paint();
}

// Wybrany dzień: sylwetka, fakty i zajęcia (nauka, trening, studia, praca dyplomowa, zakupy); posiłki i dawki są w „Całym planie”
function preview(c) {
  const { r, date } = c, own = date === c.ctx.today, out = r.outside && !r.zero, bs = r.outside ? [] : [...r.mpw.blocks, ...r.cfa.blocks], m = dayMinutes(c.points), t = r.outside ? null : r.meals.reduce((a, x) => ({ p: a.p + x.total.p, c: a.c + x.total.c, f: a.f + x.total.f }), { p: 0, c: 0, f: 0 }), doses = r.outside ? 0 : r.slots.flatMap(s => s.doses).length, shop = !r.outside && r.slots.find(s => s.shop);
  const f = out ? [] : [bs.length ? ['Nauka', `${blocksText(bs.length)}, ${minLabel(m.mpw + m.cfa)}`] : r.zero ? null : ['Nauka', 'bez bloków'], ['Trening', nb(r.sessionLabel)], ['Dieta', r.noDiet ? 'bez diety' : `${fmt(r.kcal)} kcal, ${r.dietVariant}`], !r.noDiet && t && ['Makro', macros(t)], doses > 0 && ['Suplementy', n(doses, 'dawka', 'dawki', 'dawek')], shop && ['Zakupy', shop.from], r.blocks && ['Dzień', nb(r.blocks.short)]].filter(Boolean);
  const rows = out ? [] : joined(c).filter(p => p.b || ['train', 'studies', 'thesis', 'exam', 'shop'].includes(p.kind) || r.zero);
  return h('section', { class: 'hz-kp', 'aria-labelledby': 'hz-kp-h' }, h('div', { class: 'hz-dh' }, h('h2', { id: 'hz-kp-h' }, own ? 'Dziś' : cap(dayName(date)), ' ', h('span', {}, longDate(date).replace(/ \d{4}$/, ''))), !out && link('Cały plan', own ? '#/dzis?s=dzien' : `#/dzis?d=${date}`, { ic: 'arrow-right', cls: 'is-small' })),
    out ? h('p', { class: 'hz-mute' }, 'Dzień poza planem.') : [silhouette(date, c.points, c.state), h('dl', { class: 'hz-kp-f' }, f.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))), h('div', { class: 'hz-rows is-plain' }, rows.map(p => pointRow(c, p)))]);
}
