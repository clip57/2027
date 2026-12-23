// D-128 („Horyzont”, etap 3): Nauka — Harmonogram (tygodnie z filtrami) i Kalendarz (miesiące z niebem dnia o 17:00).
import { h, add, clear, fmt } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { region } from '../ui/patch.js';
import { btn, link } from '../ui/hz.js';
import { skyColors, sunAlt } from '../ui/sky.js';
import { addDays, dayName, longDate, shortDate, weekday } from '../core/dates.js';
import { modeText } from '../core/calc/block-read.js';
import { filterBlocks, groupByDay, planMonths, weekOf } from './study_data.js';
import { blocksText, loadText, minutesOf, mute, ofBlocks, pagesOf, pagesText } from './study_hz_kit.js';

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
export const monthName = ym => MONTHS[Number(ym.slice(5)) - 1];

/** Pole wyboru z podpisem nad polem. @param {string} label @param {[string, string][]} opts @param {string} value @param {(v: string) => void} on */
export const choose = (label, opts, value, on) => h('label', { class: 'hz-fl' }, h('span', {}, label), h('select', { onchange: e => on(e.target.value) }, opts.map(([k, t]) => h('option', { value: k, selected: k === value }, t))));
/** Pole szukania z ikoną; wynik po każdej literze. */
export const finder = (label, hint, value, on) => h('label', { class: 'hz-find' }, icon('search', { size: 20 }), h('input', { type: 'search', 'aria-label': label, placeholder: hint, value: value || '', oninput: e => on(e.target.value) }));

const seen = {};   // ile tygodni pokazano i czy rozwinięto minione — pamięć modułu, osobno dla każdego planu
export function schedule(box, s) {
  const { P, D, today } = s, step = s.wide ? 2 : 1, m = (seen[P.id] ||= { weeks: step, past: false }), out = h('div', { class: 'hz-wks' }), info = h('p', { class: 'hz-mute', 'aria-live': 'polite' });
  let heads = [];
  const draw = () => {
    const F = filterBlocks(P, s.par, s.done, today), ok = s.par.get('st') === 'ok', list = ok ? F.list.filter(s.isDone) : F.list, on = F.q || F.kat || F.tryb || F.todo || F.zal || ok; heads = [];
    /** @type {Record<string, any[]>} */ const W = {}; for (const b of list) (W[weekOf(b.data)] ||= []).push(b);
    const keys = Object.keys(W).sort(), old = keys.filter(k => addDays(k, 6) < today), K = !on && !m.past ? keys.filter(k => !old.includes(k)) : keys, view = K.slice(0, m.weeks);
    info.textContent = `${blocksText(list.length)}, ${fmt(minutesOf(list) / 60, 1)} h${pagesOf(list) ? `, ${pagesText(pagesOf(list))}` : ''}`;
    clear(out); add(out, !on && !m.past && old.length > 0 && btn(`Pokaż minione tygodnie: ${old.length}`, () => { m.past = true; m.weeks += old.length; draw(); }, { ic: 'chevron-left', cls: 'is-small' }),
      view.map(k => { const l = W[k], wh = region(() => h('h2', {}, `${shortDate(k)}–${shortDate(addDays(k, 6))}`, h('span', {}, ofBlocks(s.count(l), l.length)))); heads.push(wh);
        return h('section', { class: 'hz-wk' }, wh.el, groupByDay(l).map(([d, x]) => h('section', { class: `hz-gd${d === today ? ' is-today' : ''}` }, h('h3', {}, h('a', { href: s.dayUrl(d) }, `${dayName(d)} ${shortDate(d)}`), h('span', {}, `${blocksText(x.length)}, ${loadText(x).split(', ')[0]}`)), s.rows(x)))); }),
      K.length > m.weeks && btn(`Pokaż kolejne tygodnie: ${K.length - m.weeks}`, () => { m.weeks += step + 1; draw(); }, { ic: 'chevron-down' }),
      !list.length ? mute('Żaden blok nie spełnia tych warunków. Zmień szukany tekst albo filtry.') : !view.length && mute('Plan się zakończył. Wszystkie tygodnie są powyżej.'));
  };
  const set = o => { m.weeks = step; s.keep(o); draw(); }, st = s.par.get('zal') === '1' ? 'zal' : s.par.get('todo') === '1' ? 'todo' : s.par.get('st') === 'ok' ? 'ok' : '';
  add(box, h('div', { class: 'hz-filt', role: 'search' }, finder('Szukaj w planie', cap((P.searchHint || 'temat, źródło, strony').replace(/, data$/, '')), s.par.get('q'), v => set({ q: v.trim() })),
    choose('Status', [['', 'wszystkie'], ['todo', 'do zrobienia'], ['ok', 'wykonane'], ['zal', 'zaległe']], st, v => set({ todo: v === 'todo' && '1', zal: v === 'zal' && '1', st: v === 'ok' && 'ok' })),
    choose('Kategoria', [['', 'wszystkie'], ...Object.keys(D.stat.kat).map(k => /** @type {[string, string]} */ ([k, k]))], s.par.get('kat') || '', v => set({ kat: v })),
    choose('Tryb', [['', 'wszystkie'], ...Object.keys(D.stat.tryb).map(k => /** @type {[string, string]} */ ([k, modeText({ tryb: k })]))], s.par.get('tryb') || '', v => set({ tryb: v }))), info, out);
  draw();
  // Odhaczenie: wiersz podmienia się sam, tu liczniki tygodni; filtr statusu zmienia skład listy, więc rysuje ją od nowa
  s.on(() => { if (s.par.get('zal') || s.par.get('todo') || s.par.get('st')) draw(); else heads.forEach(x => x.refresh()); });
}
const cap = t => t[0].toUpperCase() + t.slice(1);

export function calendar(box, s) {
  const { P, D, today, par } = s, by = P.byDay, months = planMonths(P), date = par.get('d') || today, cur = today.slice(0, 7), last = months[months.length - 1], past = par.get('mm') || date.slice(0, 7) < cur || last < cur ? [] : months.filter(m => m < cur), pick = d => s.url({ v: 'kalendarz', d, mm: par.get('mm') });
  const month = ym => { const [y, m] = ym.split('-').map(Number), out = [...Array(weekday(`${ym}-01`) - 1)].map(() => h('span', {}));
    for (let i = 1; i <= new Date(y, m, 0).getDate(); i++) {
      const d = `${ym}-${String(i).padStart(2, '0')}`, l = by[d] || [], exam = d === P.exam, mock = D.mockCFA.includes(d), sky = {}; if (!l.length && !exam) { out.push(h('span', { class: 'hz-cd is-none' }, h('b', {}, i))); continue; }
      skyColors(sunAlt(d, 1020)).forEach((x, j) => { sky[`--n${j}`] = x; });
      out.push(h('a', { class: `hz-cd${d === today ? ' is-today' : ''}${exam ? ' is-exam' : ''}`, href: pick(d), 'aria-current': d === date ? 'date' : null, 'aria-label': `${longDate(d)}: ${exam ? 'egzamin' : `${blocksText(l.length)}, wykonane ${s.count(l)}`}${mock ? ', arkusz' : ''}`, style: sky }, h('b', {}, i), exam ? h('em', {}, 'egz.') : mock && h('em', {}, 'arkusz'),
        l.length > 0 && h('span', { class: 'hz-cd-w' }, l.map(b => h('i', { class: s.isDone(b) ? 'is-on' : d < today ? 'is-late' : null })))));
    }
    return h('section', { class: 'hz-mo' }, h('h2', {}, cap(monthName(ym)), ` ${y}`), h('div', { class: 'hz-mo-g' }, ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map(x => h('span', { class: 'hz-mo-h' }, x)), out)); };
  const grid = region(() => h('div', { class: 'hz-mos' }, past.length > 0 && link(`Pokaż minione miesiące: ${past.length}`, s.url({ v: 'kalendarz', d: par.get('d'), mm: '1' }), { ic: 'chevron-left', cls: 'is-small' }), months.filter(m => !past.includes(m)).map(month)));
  const l = by[date] || [], sum = region(() => mute(l.length ? `${ofBlocks(s.count(l), l.length)}, ${loadText(l)}` : date === P.exam ? `Egzamin ${P.name}${P.examTime ? `, ${P.examTime}` : ''}.` : 'Dzień bez bloków w tym planie.'));
  s.on(() => { grid.refresh(); sum.refresh(); });
  add(box, grid.el, h('section', { class: 'hz-list is-side', 'aria-labelledby': 'hz-cal-h' }, h('h2', { id: 'hz-cal-h' }, cap(dayName(date)), ' ', h('span', {}, longDate(date).replace(/ \d{4}$/, ''))), sum.el, l.length > 0 && s.rows(l), l.length > 0 && link('Otwórz dzień', s.dayUrl(date), { ic: 'arrow-right', cls: 'is-small' })));
}
