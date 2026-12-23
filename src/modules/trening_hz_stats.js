// D-129 („Horyzont”, etap 3): Statystyki i Historia treningów — tygodnie i dni na horyzoncie, mięśnie, postęp ćwiczenia, rekordy i lista sesji. Wyłącznie dane z dziennika.
import { add, clear, fmt, h, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { bodyMap, MUSCLE_PL } from '../ui/bodymap.js';
import { btn, nb, svg } from '../ui/hz.js';
import { head, scene, tabs, watchScene } from '../ui/hz-head.js';
import { legend, probe } from '../ui/hz-chart.js';
import { exerciseHistory, muscleSets, records, sessions, sets, streakWeeks, TRAIN_FROM, weekly, weekStart } from '../core/calc/training.js';
import { summarize } from '../core/trainlog.js';
import { minLabel } from '../core/calc/now.js';
import { addDays, diffDays, shortDate } from '../core/dates.js';
import { dayPlan } from '../core/resolver.js';
import { exerciseNames, repsHistory, sessionPlan, T } from './trening_data.js';
import { count, dateText, isWide, list, mute, setsText, setsWord } from './trening_hz_kit.js';

const kg = v => nb(`${fmt(Math.round(v))} kg`), kg1 = v => nb(`${fmt(v, 1)} kg`), sum = l => l.reduce((a, x) => a + x, 0);
const frame = (root, top, cls) => { const sc = h('div', { class: 'hz-scene is-mod', 'data-domain': 'train' }, top), body = h('div', { class: `hz-view ${cls}` }); add(root, sc, body); watchScene(sc); return body; };
const table = (label, heads, rows, first = false) => h('div', { class: 'hz-tab-o', tabindex: '0', role: 'region', 'aria-label': label }, h('table', { class: 'hz-tab' }, h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows.map(r => h('tr', {}, r.map((x, i) => (i || !first ? h('td', {}, x) : h('th', { scope: 'row' }, x))))))));

/** Słupki z pięter: wysokość to wartość, jasny jest wybrany. @param {{ v:number, read:any[] }[]} l */
function bars(l, { label, height = 120 }) {
  const n = l.length, mx = Math.max(1, ...l.map(x => x.v)), s = svg('svg', { viewBox: `0 0 ${n * 40} ${height}`, width: '100%', height, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), r = l.map((x, i) => svg('rect', { x: i * 40 + 3, y: height - x.v / mx * (height - 8), width: 34, height: x.v / mx * (height - 8), class: 'hz-bl' }));
  s.append(...r); return probe(s, { label, n, start: n - 1, cls: 'is-bars', read: i => l[i].read, onMove: i => r.forEach((e, j) => e.classList.toggle('is-on', j === i)) });
}
const empty = (root, nav, name, text) => { const b = frame(root, head({ domain: 'train', name, main: nav, num: 0, unit: 'treningów', id: [`od ${shortDate(TRAIN_FROM)}`] }), 'is-stat'); add(b, mute(text)); };

// ---- Statystyki
export function statsView(root, ctx, nav) {
  const { store, today } = ctx, train = store?.state?.train || {}, sess = store?.state?.trainSessions || {}, det = store?.state?.trainDetails || {}, all = sessions(train, sess, det), wide = isWide();
  if (!all.length) return empty(root, nav, 'Statystyki treningów', 'Brak zapisanych treningów. Statystyki pojawią się po zapisaniu pierwszych serii lub czasu treningu.');
  const timed = all.filter(x => x.minutes), min = sum(timed.map(x => x.minutes)), wk = weekly(train, sess, 12, today, det).filter(w => w.week >= weekStart(TRAIN_FROM)), streak = streakWeeks(train, sess, today, det), recs = records(train), names = exerciseNames(train);
  const range = ctx.params.get('r') === '28' ? '28' : '7', ex = names.includes(ctx.params.get('ex')) ? ctx.params.get('ex') : names[0], url = o => { const q = new URLSearchParams({ v: 'stat', r: range, ...(ex ? { ex } : {}), ...o }); return `#/trening?${q}`; }, span = w => `${shortDate(w.week)}–${shortDate(addDays(w.week, 6))}`, light = 1 - .5 / Math.max(1, wk.length);
  const vol = wk.some(w => w.volume > 0) && bars(wk.map(w => ({ v: w.volume, read: [span(w), kg(w.volume), setsWord(w.sets)] })), { label: 'Objętość tydzień po tygodniu' });
  const b = frame(root, head({ domain: 'train', name: 'Statystyki treningów', main: nav, num: all.length, unit: plural(all.length, 'trening', 'treningi', 'treningów'), id: [`od ${shortDate(TRAIN_FROM)}`, `${count(streak, 'tydzień', 'tygodnie', 'tygodni')} z rzędu`], chart: vol || null, light,
    facts: [['Objętość', kg(sum(all.map(x => x.volume))), nb(`${fmt(sum(all.map(x => x.reps)))} powt.`)], ['Serie', fmt(sum(all.map(x => x.sets)))], ['Czas łącznie', min ? minLabel(min) : '–', min ? `z ${count(timed.length, 'treningu', 'treningów', 'treningów')}` : 'brak zapisanego czasu'],
      min > 0 && ['Średnio', nb(`${Math.round(min / timed.length)} min`), 'na trening'], ['Rekordy', String(recs.filter(r => r.e1rm).length), 'ćwiczeń z 1RM']] }), 'is-stat');
  if (!vol) add(b, mute('Brak serii z ciężarem i powtórzeniami. Wykres objętości pojawi się po wpisaniu kg i powtórzeń.'));
  add(b, wk.some(w => w.minutes > 0) ? scene('train', 'Czas tygodniowo', bars(wk.map(w => ({ v: w.minutes, read: [span(w), nb(`${w.minutes} min`), count(w.sessions, 'sesja', 'sesje', 'sesji')] })), { label: 'Minuty tydzień po tygodniu', height: wide ? 300 : 150 }), { light })
    : h('section', {}, h('h2', {}, 'Czas tygodniowo'), mute('Brak zapisanego czasu treningów. Zapisz go stoperem albo wpisz ręcznie w widoku Trening.')));
  const ms = Object.entries(muscleSets(train, addDays(today, 1 - Number(range)), today)).sort((a, c) => c[1] - a[1]);
  add(b, h('section', { class: 'hz-mus', 'data-domain': 'train' }, h('h2', {}, 'Serie na grupę mięśni'), tabs('Okres', [['7', '7 dni', url({ r: '7' })], ['28', '28 dni', url({ r: '28' })]], range), ms.length ? h('div', { class: 'hz-mus-g' }, bodyMap({ primary: ms.slice(0, 5).map(x => x[0]), secondary: ms.slice(5).map(x => x[0]) }, { size: 'md', title: 'Najczęściej trenowane grupy mięśni' }),
    h('ul', { class: 'hz-mus-l' }, ms.map(([k, v]) => h('li', {}, h('span', {}, MUSCLE_PL[k] || k), h('i', { 'aria-hidden': 'true' }, h('u', { style: { width: `${v / ms[0][1] * 100}%` } })), h('b', {}, fmt(v, 1)))))) : mute('Brak serii w tym okresie.'),
    mute('Mięsień główny ćwiczenia to 1 seria, pomocniczy 0,5 serii. Na mapie pełnym kolorem pięć najczęściej trenowanych grup.')));
  if (ex) add(b, exerciseStats(train, ex, names, url, wide, today));
  if (recs.length) add(b, h('section', { class: 'hz-rec' }, h('h2', {}, 'Rekordy'), table('Rekordy', ['Ćwiczenie', '1RM', 'Największy ciężar', 'Powtórzenia', 'Najlepsza seria'], recs.map(r => [r.name, r.e1rm ? kg1(r.e1rm.value) : '–', r.kg ? kg1(r.kg.value) : '–', r.reps ? String(r.reps.value) : '–', r.volume ? `${kg1(r.volume.kg)} × ${r.volume.reps}` : '–']), true)));
}
function exerciseStats(train, ex, names, url, wide, today) {
  const hist = exerciseHistory(train, ex), rm = hist.filter(x => x.bestE1rm).slice(-14), rp = rm.length ? [] : repsHistory(train, ex, today).slice(-14), l = rm.length ? rm.map(x => ({ v: x.bestE1rm, read: [dateText(x.date), nb(`1RM ${kg1(x.bestE1rm)}`), nb(`${kg1(x.bestSet.kg)} × ${x.bestSet.reps}`)] })) : rp.map(x => ({ v: x.value, read: [dateText(x.date), `${x.value} w najlepszej serii`] }));
  return h('section', { class: 'hz-pst' }, h('h2', {}, 'Postęp ćwiczenia'), h('label', { class: 'hz-fl' }, h('span', {}, 'Ćwiczenie'), h('select', { onchange: e => { location.hash = url({ ex: e.target.value }); } }, names.map(n => h('option', { value: n, selected: n === ex }, n)))),
    l.length > 1 ? scene('train', ex, bars(l, { label: `Postęp: ${ex}`, height: wide ? 210 : 150 }), { light: 1 - .5 / l.length }) : mute(l.length ? `Jedna sesja z wynikiem: ${l[0].read.slice(1).join(', ')}. Wykres pojawi się po drugiej sesji.` : 'Wpisz ciężar i powtórzenia, aby zobaczyć wykres postępu.'),
    table(`Sesje: ${ex}`, ['Data', 'Serie', 'Najlepsza seria', '1RM', 'Najcięższa', 'Objętość'], hist.slice().reverse().map(x => [dateText(x.date), String(x.sets), x.bestSet?.kg ? `${kg1(x.bestSet.kg)} × ${x.bestSet.reps ?? '–'}` : x.bestSet?.reps ? String(x.bestSet.reps) : '–', x.bestE1rm ? kg1(x.bestE1rm) : '–', x.topKg ? kg1(x.topKg) : '–', x.volume ? nb(`${fmt(x.volume)} kg`) : '–'])));
}

// ---- Historia: dzień po dniu wykonane serie na tle planu, niżej lista sesji
let shown = 12;
export function historyView(root, ctx, nav) {
  const { store, today } = ctx, train = store?.state?.train || {}, all = sessions(train, store?.state?.trainSessions || {}, store?.state?.trainDetails || {}).filter(x => x.date <= today).reverse(), H = isWide() ? 120 : 92;
  if (!all.length) return empty(root, nav, 'Historia treningów', 'Brak zapisanych treningów.');
  const by = new Map(all.map(x => [x.date, x])), first = all[all.length - 1].date, n = diffDays(first, today) + 1, days = Array.from({ length: n }, (_, i) => addDays(first, i)), plan = days.map(d => sessionPlan(d).total), mx = Math.max(1, ...plan, ...all.map(x => x.sets)), at = days.indexOf(all[0].date);
  const path = f => days.map((d, i) => { const v = f(d, i) / mx * (H - 6); return v > 0 ? `M${i * 10 + 1} ${(H - v).toFixed(1)}h8v${v.toFixed(1)}h-8z` : ''; }).join(''), hand = svg('rect', { y: 0, width: 10, height: H, class: 'hz-ct-h' });
  const chart = n > 1 && probe(svg('svg', { viewBox: `0 0 ${n * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: path((d, i) => plan[i]), class: 'hz-ct' }), svg('path', { d: path(d => by.get(d)?.sets || 0), class: 'hz-ct is-on' }), hand), { label: 'Serie dzień po dniu', n, start: at, cls: 'is-pn',
    onMove: i => hand.setAttribute('x', String(i * 10)), onPick: i => { location.hash = `#/trening?d=${days[i]}`; }, read: i => { const x = by.get(days[i]); return [dateText(days[i]), dayPlan(days[i]).sessionName, x ? (plan[i] ? `${x.sets} z ${plan[i]} serii` : x.sets ? setsWord(x.sets) : 'zapis bez serii') : plan[i] ? 'bez zapisu' : '', x?.volume > 0 && kg(x.volume), x?.minutes && nb(`${x.minutes} min`)]; } });
  const best = k => all.reduce((a, x) => ((x[k] || 0) > (a?.[k] || 0) ? x : a), /** @type {any} */ (null)), where = x => `${dateText(x.date)}, ${dayPlan(x.date).sessionName}`, v = best('volume'), z = best('sets'), t = best('minutes');
  const b = frame(root, head({ domain: 'train', name: 'Historia treningów', main: nav, num: all.length, unit: plural(all.length, 'sesja', 'sesje', 'sesji'), id: ['Ostatnia', where(all[0])], chart: chart || null, light: n > 1 ? (at + .5) / n : .9, extra: n > 1 && legend([['is-on', 'serie wykonane'], ['', 'w planie']]),
    facts: [v && ['Największa objętość', kg(v.volume), where(v)], z && ['Najwięcej serii', String(z.sets), where(z)], t && ['Najdłuższy trening', nb(`${t.minutes} min`), where(t)]] }), 'is-hist');
  const done = {}; for (const x of sets(train)) ((done[x.date] ||= {})[x.ex] ||= []).push(x);
  const box = h('div', { class: 'hz-hsl' }), paint = () => { clear(box); add(box, all.slice(0, shown).map(x => item(x, done[x.date] || {}, today)), all.length > shown && btn(`Pokaż starsze: ${all.length - shown}`, () => { shown += 20; paint(); }, { cls: 'is-quiet' })); };
  paint(); add(b, box);
}
const EX = Object.fromEntries(Object.values(T.days).flat().map(e => [e.id, e]));
function item(x, by, today) {
  const { plan, total } = sessionPlan(x.date), past = x.sets > 0 && x.date < today, ids = [...plan.map(p => p.e.id).filter(id => past || by[id]), ...Object.keys(by).filter(id => !plan.some(p => p.e.id === id))], d = x.detail && summarize(x.detail);
  return h('article', { class: 'hz-hs', 'data-domain': 'train' }, h('header', {}, h('time', {}, dateText(x.date)), h('h3', {}, h('a', { href: `#/trening?d=${x.date}` }, dayPlan(x.date).sessionName, icon('chevron-right', { size: 20 }))),
    h('p', {}, list(x.sets > 0 && (total ? `${x.sets} z ${total} serii` : setsWord(x.sets)), x.volume > 0 && kg(x.volume), x.minutes ? nb(`${x.minutes} min`) : 'czas nie zapisany', x.optional > 0 && `${x.optional} ${plural(x.optional, 'opcjonalna', 'opcjonalne', 'opcjonalnych')}`))),
  ids.length > 0 && h('ul', {}, ids.map(id => h('li', {}, h('span', {}, nb(EX[id]?.name || id)), h('b', {}, !by[id] ? 'bez zapisu' : EX[id] ? setsText(EX[id], by[id].sort((a, b) => a.set - b.set)) : setsWord(by[id].length))))), d && h('p', { class: 'hz-hs-d' }, d.split(' · ').join(', ')));
}
