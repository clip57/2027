// D-126 („Horyzont”): wiersze planu — godzina, kafel (litera bloku albo ikona), nazwa, najważniejsze parametry i rozwijane szczegóły.
import { h, fmt } from '../ui/dom.js';
import { blend, iconTile, nb, row, tile } from '../ui/hz.js';
import { setsGauge, spectrum } from '../ui/gauges.js';
import { KIND_ICON } from '../ui/skyline.js';
import { skyRange } from '../ui/sky.js';
import { SRC } from '../core/data.js';
import { dayShort, shortDate } from '../core/dates.js';
import { minLabel } from '../core/calc/now.js';
import { spec } from './trening_data.js';
import { amount, careList, careTitle, dosesText, doseList, ingredients, lastText, macros, n, planOf, sizeOf, stepList } from './dzis_hz_kit.js';
import { details, modeText, reading, readingShort } from './dzis_hz_read.js';

const cap = s => s && s[0].toUpperCase() + s.slice(1);
const QUIET = new Set(['home', 'free', 'work', 'sleep']);

/** Blok nauki: wiersz z odhaczeniem literą, stronami i zakresem; po rozwinięciu pełny odczyt i szczegóły. */
export function blockRow(c, b, { id = null, now = false, dated = false, pick = null, picked = false, care = /** @type {any[]} */ ([]) } = {}) {
  const P = planOf(b), on = c.done(b), late = c.late(b);
  return row({ id, key: `b:${b.id}`, domain: P.id, cls: `${on ? 'is-done' : ''}${late ? ' is-late' : ''}${now ? ' is-now' : ''}${picked ? ' is-picked' : ''}`.trim(), time: dated ? shortDate(b.data) : b.godz.slice(0, 5), sub: dated ? `${dayShort(b.data)} ${b.godz.slice(0, 5)}` : b.godz.slice(6, 11),
    tile: tile({ key: `${P.id}|${b.nr}`, on, letter: b.blok, domain: P.id, now, late, disabled: !c.st, aria: `${P.name}, blok ${b.blok}, ${b.temat}: ${on ? 'wykonany' : 'do wykonania'}`, onclick: () => c.toggleBlock(b) }),
    title: b.temat, value: sizeOf(b), body: [readingShort(c, b), h('p', { class: 'hz-row-m' }, [`${P.name} ${b.nr}`, modeText(b), b.priorytet === 'HIGH' && 'wysoki priorytet', late && 'zaległy'].filter(Boolean).join(', ')), care.length > 0 && h('p', { class: 'hz-row-care', 'data-domain': 'care' }, careTitle(care))], pick, picked, details: pick ? null : () => [care.length > 0 && h('div', { class: 'hz-grp' }, h('h4', {}, 'Pielęgnacja'), careList(c, care)), reading(c, b), details(b)] });
}
/** Dawki o jednej godzinie: odhaczenie wszystkich naraz, po rozwinięciu każda osobno. */
export function doseRow(c, time, l) {
  const k = l.filter(c.taken).length, all = k === l.length;
  return row({ key: `d:${c.date}|${time}`, domain: 'care', cls: c.open && all ? 'is-done' : '', time,
    tile: c.open ? tile({ key: `${c.date}|${time}`, on: all, letter: String(l.length), domain: 'care', aria: `Dawki ${time}, ${dosesText(l)}: ${all ? 'przyjęte' : 'do przyjęcia'}`, onclick: () => c.takeDoses(l) }) : iconTile('pill', 'care'),
    title: n(l.length, 'dawka', 'dawki', 'dawek'), value: k > 0 && !all ? `${k} z ${l.length}` : '', body: h('p', { class: 'hz-row-p is-strong' }, nb(dosesText(l))), details: () => doseList(c, l, true) });
}
/** Ćwiczenia sesji: serie × powtórzenia, RIR, przerwa i ostatni wynik. */
export const exerciseList = c => h('ol', { class: 'hz-exs', 'data-domain': 'train' }, c.exercises.map(e => { const q = spec(e), l = lastText(c, e);
  return h('li', {}, h('span', {}, nb(e.name)), h('b', {}, `${e.seriesToday} × ${q.reps}`), setsGauge(q.reps, c.setsOf(e), c.lastOf(e)?.sets), h('small', {}, [q.rir && q.rir !== '—' && `RIR ${q.rir}`, `przerwa ${nb(q.rest)}`, l && `ostatnio ${l.text}`].filter(Boolean).join(', '))); }));
export const warmupList = l => h('ul', { class: 'hz-warm' }, l.map(x => h('li', { class: String(x.dose).length > 15 ? 'is-long' : null }, h('span', {}, nb(x.name)), h('b', {}, nb(x.dose)))));

/** Dowolny punkt dnia. */
export function pointRow(c, p) {
  const now = c.live && p.m0 <= c.now && c.now < p.m1; if (p.b) return blockRow(c, p.b, { id: p.id, now, care: c.careOf(p) });
  const main = p.kind === 'train' && p.sl.key === 'main' ? c.exercises : [], warm = p.sl.key === 'warmup' && SRC.training.warmupData[c.r.session], q = c.prepOf(p), care = c.careOf(p);
  const tasks = p.tasks.map(z => nb(z.replace(/\.$/, ''))).join('. ');
  const body = q ? h('p', { class: 'hz-row-p' }, nb(q.cards.map(k => k.title).join(', '))) : p.meal ? [spectrum(p.meal, true), h('p', { class: 'hz-row-p' }, p.meal.items.map((i, j) => [j ? ', ' : null, h('span', { class: 'nw-s' }, `${nb(i.name)} `, h('b', {}, amount(i)))]))] : main.length ? exerciseList(c) : warm ? warmupList(warm.items)
    : p.tasks.length ? h('p', { class: 'hz-row-p' }, tasks) : ['studies', 'exam', 'thesis'].includes(p.kind) && p.desc ? h('p', { class: 'hz-row-p' }, nb(p.desc)) : null;
  const value = q ? (q.done && q.done < q.total ? `${q.done} z ${n(q.total, 'kroku', 'kroków', 'kroków')}` : n(q.total, 'krok', 'kroki', 'kroków')) : p.meal ? `${fmt(p.kcal ?? p.meal.total.kcal)} kcal` : main.length ? n(c.setsTotal, 'seria', 'serie', 'serii') : p.m1 - p.m0 >= 45 && p.kind !== 'sleep' ? minLabel(p.m1 - p.m0) : '';
  const st = q && c.open && q.done === q.total ? ' is-done' : c.past || (c.live && p.m1 <= c.now) ? ' is-past' : now ? ' is-now' : '';
  return row({ id: p.id, key: `${c.date}|${p.id}`, domain: p.domain, cls: `${st}${QUIET.has(p.kind) ? ' is-quiet' : ''}`.trim(), time: p.mealTime || p.from, sub: p.to, tile: iconTile(q ? 'chef-hat' : KIND_ICON[p.kind], p.domain), title: cap(p.name), value,
    body: [body, care.length > 0 && h('p', { class: 'hz-row-care', 'data-domain': 'care' }, careTitle(care))],
    details: q || care.length || p.meal ? () => [p.meal && !q && macros(p.meal.total), p.meal && !q && ingredients(p.meal), q && q.cards.map(k => h('div', { class: 'hz-grp' }, h('h4', {}, nb(k.title), h('span', {}, [k.time, `${k.steps.filter(x => x.done).length} z ${k.steps.length}`].filter(Boolean).join(', '))), stepList(c, k))),
      care.length > 0 && h('div', { class: 'hz-grp' }, h('h4', {}, 'Pielęgnacja'), careList(c, care))] : null });
}

/** Wiersze na wstędze nieba: pionowa linia ma barwę nieba o każdej godzinie tego dnia. @param {[number, () => HTMLElement][]} rows */
export function ribbon(date, rows) {
  return h('div', { class: 'hz-rows is-sky' }, rows.map(([m, f], i) => { const el = f(), next = rows[i + 1]?.[0] ?? Math.min(1439, m + 60), k = skyRange(date, Math.max(0, m), Math.max(0, next), 4);
    for (const [z, j] of /** @type {[string, number][]} */ ([['--ws', 3], ['--w2', 2], ['--w1', 1], ['--w0', 0]])) el.style.setProperty(z, blend('to bottom', k.map(x => x[j]))); return el; }));
}
