// D-128 („Horyzont”, etap 3), D-136: praca magisterska i dyplomowa — wszystkie dni pisania z planu dnia. Tylko odczyt: zdarzeń wykonania pisania nie ma, więc liczby to godziny w planie,
// a „Za Tobą” to godziny z dni, które minęły.
import { h, add, fmt } from '../ui/dom.js';
import { head, watchScene } from '../ui/hz-head.js';
import { columns, probe } from '../ui/hz-chart.js';
import { diffDays, range } from '../core/dates.js';
import { thesisInfo } from '../core/resolver.js';
import { minLabel } from '../core/calc/now.js';
import { n } from './dzis_hz_kit.js';
import { defence, minutes, nextDue, thesisPlan } from './dzis_hz_panel.js';
import { stagesOf } from './praca_data.js';
import { blocksText, dateText, isWide } from './study_hz_kit.js';
import { monthName } from './study_hz_plan.js';

export function thesisView(root, ctx, main) {
  document.documentElement.dataset.domain = 'thesis';
  const T = thesisPlan(), today = ctx.today, all = T.reduce((a, x) => a + minutes(x.l), 0), past = T.filter(x => x.d < today).reduce((a, x) => a + minutes(x.l), 0), D = defence(), first = T[0].d, last = T[T.length - 1].d, end = D && D > last ? D : last, wide = isWide();
  const L = [...range(first, end)], by = new Map(T.map(x => [x.d, x])), next = T.find(x => x.d >= today)?.d || last, at = Math.max(0, L.indexOf(next)), N = nextDue(today), toN = N ? diffDays(today, N.date) : 0, due = thesisInfo();
  const pic = columns(L.map(d => ({ v: by.has(d) ? minutes(by.get(d).l) : 0, on: d < today })), { height: wide ? 130 : 96 }), io = D ? L.indexOf(D) : -1;
  const p = probe(pic.svg, { label: 'Godziny pisania dzień po dniu', n: L.length, start: at, cls: 'is-pn', onMove: pic.move, onPick: i => { if (by.has(L[i])) location.hash = `#/dzis?d=${L[i]}`; },
    read: i => { const d = L[i], x = by.get(d); return [dateText(d), d === D ? 'obrona pracy dyplomowej' : x ? `${due.parts[x.l[0].sl.thesis].short}: ${blocksText(x.l.length)}, ${x.l[0].from}–${x.l[x.l.length - 1].to}` : 'bez pisania']; } });
  if (io >= 0) p.el.prepend(h('span', { class: `hz-flag${io > L.length * .7 ? ' is-left' : ''}`, 'aria-hidden': 'true', style: { left: `${(io + .3) / L.length * 100}%` } }, `obrona ${dateText(D).split(' ')[1]}`));
  const scene = h('div', { class: 'hz-scene is-mod', 'data-domain': 'thesis' }, head({ domain: 'thesis', name: 'Praca dyplomowa', main, num: Math.floor(all / 60), unit: `h${all % 60 ? ` ${all % 60} min` : ''}`, chart: p, light: wide ? Math.max(.34, p.light) : p.light,   /* na szerokim ekranie blask nie wchodzi pod „h 41 min” */
   
    id: N ? [N.text, `${dateText(N.date)}.${N.date.slice(0, 4)}`, toN > 0 ? `za ${n(toN, 'dzień', 'dni', 'dni')}` : 'dziś'] : ['Plan pisania zakończony'],
    facts: [...Object.entries(due.parts).map(([k, v]) => { const l = T.filter(x => x.l[0].sl.thesis === k), z = due.deadlines.filter(x => x.part === k).at(-1); return [v.short, `${fmt(l.reduce((a, x) => a + minutes(x.l), 0) / 60, 1)} h`, z && `termin ${dateText(z.date).split(' ')[1]}`]; }), ['Dni pisania', String(T.length), `${dateText(first).split(' ')[1]}–${dateText(last).split(' ')[1]}`], ['Za Tobą', `${fmt(past / 60, 1)} h`, 'godziny w planie']] }));
  add(root, scene); watchScene(scene);
  /** @type {Record<string, any[]>} */ const M = {}; for (const x of T) (M[x.d.slice(0, 7)] ||= []).push(x);
  add(root, h('div', { class: 'hz-view is-praca', 'data-domain': 'thesis' }, Object.entries(M).map(([k, l]) => h('section', { class: 'hz-tw-m' }, h('h2', {}, monthName(k), h('span', {}, `${fmt(l.reduce((a, x) => a + minutes(x.l), 0) / 60, 1)} h`)),
    h('ol', {}, l.map(x => h('li', { class: x.d < today ? 'is-past' : null }, h('time', { datetime: x.d }, h('a', { href: `#/dzis?d=${x.d}` }, dateText(x.d))), h('span', { class: 'hz-tw-b', 'aria-hidden': 'true' }, x.l.map(() => h('i', {}))), h('span', {}, `${x.l[0].from}–${x.l[x.l.length - 1].to}`), h('b', {}, minLabel(minutes(x.l))), h('em', {}, stagesOf(x)))))))));
}
