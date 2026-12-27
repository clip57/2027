// D-126 („Horyzont”): panel „Teraz” — pole światła dziedziny, w której trwa punkt dnia. Każdy rodzaj punktu ma własne odczyty:
// nauka (źródło, strony, zadania), trening (seria, ciężar, parametry), posiłek (skład), przygotowanie (kroki), studia, pisanie, praca, sen.
import { h, fmt, numberOf } from '../ui/dom.js';
import { btn, link, more, nb, numWidth, roundBtn, roundLink } from '../ui/hz.js';
import { cells, dials, spectrum } from '../ui/gauges.js';
import { hm } from '../ui/skyline.js';
import { SRC } from '../core/data.js';
import { addDays, dayShort, longDate, range, shortDate } from '../core/dates.js';
import { PLAN_END, resolveDay, thesisBlocks, thesisInfo } from '../core/resolver.js';
import { dayPoints } from '../core/calc/day-points.js';
import { minLabel, toMin } from '../core/calc/now.js';
import { nextSet } from '../core/calc/training.js';
import { nextShopping, shoppingList, allItems } from '../core/calc/inventory.js';
import { spec } from './trening_data.js';
import { techniqueDialog } from './trening_parts.js';
import { blocksText, careList, careTitle, doseList, ingredients, isTimed, lastText, macros, n, planOf, sizeOf, timer, total } from './dzis_hz_kit.js';
import { details, mainTask, modeText, reading } from './dzis_hz_read.js';
import { warmupList } from './dzis_hz_rows.js';

const span2 = (...rows) => h('dl', { class: 'hz-big' }, rows.filter(Boolean).map(([k, v, cls]) => h('div', { class: cls || null }, h('dt', {}, k), h('dd', {}, v))));
const pairs = (...rows) => h('dl', { class: 'hz-dl' }, rows.filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
const isAct = q => !['home', 'free'].includes(q.kind);
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const nameOf = q => (q.b ? `${planOf(q.b).name} ${q.b.blok}: ${q.name}` : cap(q.name));

/** @typedef {{ domain:string, title:string, id?:any[], sub?:any, main?:any, extra?:any, acts?:any[], lists?:any, rest?:any, cls?:string, when?:any }} Panel */
/** Panel: po lewej pora, nazwa i działania, w środku treść, po prawej szczegóły i to, co dalej (na telefonie jedno pod drugim). */
function frame(c, p, /** @type {Panel} */ o) {
  return h('section', { class: `hz-panel ${o.cls || ''}`.trim(), 'data-domain': o.domain, 'aria-labelledby': 'hz-now-h' },
    h('div', { class: 'hz-pl' }, h('div', { class: 'hz-pn' }, o.when || when(c, p), h('h2', { id: 'hz-now-h', class: String(o.title).length > 56 ? 'is-long' : null }, nb(o.title)), o.id?.filter(Boolean).length > 0 && h('p', { class: 'hz-pid' }, o.id.filter(Boolean).map((x, i) => (i ? h('span', {}, x) : h('strong', {}, x)))), o.sub && h('p', { class: 'hz-psub' }, o.sub)),
      o.acts?.filter(Boolean).length > 0 && h('div', { class: 'hz-pa' }, o.acts), o.lists?.some?.(Boolean) && h('div', { class: 'hz-pd' }, o.lists)),
    (o.main || o.extra) && h('div', { class: 'hz-ps' }, o.main && h('div', { class: 'hz-pm' }, o.main), o.extra && h('div', { class: 'hz-px' }, o.extra)),
    o.rest && h('div', { class: 'hz-pr' }, o.rest));
}
// Pora punktu: mały wiersz, bo najważniejsze jest to, co robisz. Minuty odświeżane w miejscu z zegarem widoku.
function when(c, p, to = p.to, end = p.m1, word = 'zostało') {
  const live = p.m0 <= c.t && c.t < p.m1; if (!live || c.peek) return h('p', { class: 'hz-pw' }, h('b', {}, p.from), h('span', {}, `do ${to}`));
  const left = h('i', {}, `${word} ${minLabel(Math.max(0, end - c.now))}`); c.onTick(m => { left.textContent = `${word} ${minLabel(Math.max(0, end - m))}`; });
  return h('p', { class: 'hz-pw is-live' }, h('b', {}, 'Teraz'), h('span', {}, `do ${to}`), left);
}
const timeline = (title, l) => l.length > 0 && h('div', { class: 'hz-tl' }, h('h3', {}, title), h('dl', { class: 'hz-dl' }, l.map(([a, b, x]) => h('div', {}, h('dt', {}, a), h('dd', {}, h('b', {}, nb(b)), x && h('span', {}, x))))));
// Co w przerwach między blokami: posiłki, dawki i drobne zadania, od teraz do końca zajęć
const breaks = (c, a, z) => c.points.filter(q => q.m0 >= a && q.m0 < z && q.m1 > c.t && (q.meal || q.tasks.length || q.doses.length)).map(q => { const d = q.doses.length ? n(q.doses.length, 'dawka', 'dawki', 'dawek') : '';
  return q.meal ? [q.mealTime || q.from, q.name, [`${fmt(q.kcal ?? q.meal.total.kcal)} kcal`, d].filter(Boolean).join(', ')] : [q.tasks[0]?.match(/\((\d\d:\d\d)\)/)?.[1] || q.doses[0]?.time || q.from, q.tasks.map(x => x.replace(/ \(\d\d:\d\d\)/, '')).join(', ') || 'Dawki', d]; }).filter(x => toMin(x[0]) >= c.t - 10);
// Zjazdy studiów z planu dni: nazwa i daty
let MEET = null; const meetings = () => (MEET ||= Object.entries(Object.entries(SRC.week.blocks).filter(([, b]) => b.kind === 'studia').reduce((m, [d, b]) => { (m[cap(b.desc.replace(/^Studia podyplomowe — /, '').split(',')[0])] ||= []).push(d); return m; }, /** @type {Record<string,string[]>} */ ({}))));
// Plan pisania: wszystkie bloki pracy dyplomowej (weekendy i dni robocze) — liczone raz
// D-136: obie prace (magisterska i dyplomowa); poranki z grudnia 2026 zostają tylko w planie dnia
const THESIS_FROM = '2026-12-27';
let THESIS = null; export const thesisPlan = () => (THESIS ||= [...range(THESIS_FROM, PLAN_END)].filter(d => thesisBlocks(d).length).map(d => ({ d, l: dayPoints(resolveDay(d)).filter(q => q.kind === 'thesis') })).filter(x => x.l.length));
/** Najbliższy termin pisania: złożenie rozdziału albo pracy, obrona. @param {string} from @param {string} [part] @returns {{ date: string, part: string, text: string } | undefined} */
export const nextDue = (from, part) => [...thesisInfo().deadlines, ...(defence() ? [{ date: defence(), part: 'pod', text: 'Obrona pracy dyplomowej' }] : [])].filter(x => x.date >= from && (!part || x.part === part)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
export const minutes = l => l.reduce((a, q) => a + q.m1 - q.m0, 0);
export const defence = () => Object.entries(SRC.week.blocks).find(([, b]) => /Obrona/.test(b.title))?.[0];

export function nowPanel(c, p) {
  const then = (from = p.m1) => { const q = c.points.find(x => x.m0 >= from && isAct(x) && !(p.sl.block && x.sl.block === p.sl.block && x.kind === p.kind)); return q && h('p', { class: 'hz-then' }, 'Potem ', h('b', {}, nb(nameOf(q))), ` o\u00a0${q.mealTime || q.from}`); };
  const doses = p.doses.length > 0 && h('div', { class: 'hz-li' }, h('h3', {}, `Dawki o ${[...new Set(p.doses.map(d => d.time))].join(', ')}`), doseList(c, p.doses)), care = c.careOf(p), cares = care.length > 0 && h('div', { class: 'hz-li' }, h('h3', {}, careTitle(care)), careList(c, care)), lists = [doses, cares];
  if (p.b) return study(c, p, lists);
  if (p.kind === 'train' && p.sl.key === 'main' && c.exercises.length) return training(c, p, lists, then());
  if (p.kind === 'train') { const w = p.sl.key === 'warmup' && SRC.training.warmupData[c.r.session], sauna = (p.sl.key === 'sauna' || /saun/i.test(p.name)) && SRC.training.sheetsData.find(s => s.id === 'sauna');
    return frame(c, p, { domain: 'train', title: cap(p.name), id: [c.r.sessionLabel], lists, rest: then(), acts: [link('Cały trening', `#/trening?d=${c.date}`, { ic: 'dumbbell' })],
      main: w ? warmupList(w.items) : sauna ? pairs(...(sauna.summary || []).map(x => [x.label, [h('b', {}, nb(x.value)), x.note && h('span', {}, nb(x.note))]])) : p.tasks.length > 0 ? taskList(p) : c.r.note ? h('p', { class: 'hz-pp' }, nb(c.r.note)) : null }); }
  if (p.prep != null) return prep(c, p, lists, then());
  if (p.meal) { const m = p.meal, i = c.r.meals.indexOf(m);
    return frame(c, p, { domain: 'diet', title: cap(p.name), id: [`Posiłek ${i + 1} z ${c.r.meals.length}`, `dziś ${fmt(c.r.kcal)} kcal`], main: [h('div', { class: 'hz-kcal' }, h('p', { class: 'hz-num-v' }, h('b', {}, fmt(p.kcal ?? m.total.kcal)), h('span', {}, 'kcal')), macros(m.total)), spectrum(m), ingredients(m, true)],
      acts: [link('Jadłospis dnia', `#/dieta?d=${c.date}`, { ic: 'utensils' }), roundLink('chef-hat', 'Meal prep dnia', `#/mealprep${c.live ? '' : `?d=${c.date}`}`)], lists, rest: [p.tasks.length > 0 && taskList(p), then()] }); }
  if (p.kind === 'thesis') { const l = c.points.filter(x => x.kind === 'thesis'), T = thesisPlan().filter(x => x.l[0].sl.thesis === p.sl.thesis), before = T.filter(x => x.d < c.date).flatMap(x => x.l).concat(l.filter(x => x.m1 <= c.t)), all = T.flatMap(x => x.l), D = nextDue(c.date, p.sl.thesis);
    return frame(c, p, { domain: 'thesis', title: p.name, id: [`Blok ${l.indexOf(p) + 1} z ${l.length} dziś`, p.desc], main: span2(['Zostało w planie', minLabel(minutes(all) - minutes(before)), 'is-lead'], ['Za Tobą według planu', minLabel(minutes(before))], D && [/^Obrona/.test(D.text) ? 'Obrona' : /^Rozdział/.test(D.text) ? 'Termin rozdziału' : 'Termin złożenia', shortDate(D.date)]), lists,
      rest: [timeline('Następne dni pisania', T.filter(x => x.d > c.date).slice(0, 6).map(x => [`${dayShort(x.d)} ${shortDate(x.d)}`, `${x.l[0].from}–${x.l[x.l.length - 1].to}`, blocksText(x.l.length)])), then()] }); }
  if (p.kind === 'studies' || p.kind === 'exam' || (p.sl.block && p.kind === 'free')) return wholeDay(c, p, lists, then);
  if (p.kind === 'sleep') { const D = p.night ? c.date : addDays(c.date, 1), j = resolveDay(D), P = dayPoints(j), b = P.find(x => x.b)?.b, k = P.filter(x => x.b).length;
    return frame(c, p, { domain: 'regen', title: p.night ? 'Sen' : 'Dobranoc', id: ['Sen 8 h', 'pobudka 07:00'], lists, rest: then(), main: j.outside ? null : pairs([p.night ? 'Dziś' : 'Jutro', h('b', {}, longDate(D))], ['Trening', j.sessionLabel], ['Nauka', k ? blocksText(k) : j.blocks?.short || 'bez bloków'], b && ['Pierwszy blok', nb(`${b.godz.slice(0, 5)}, ${planOf(b).name} ${b.blok}: ${b.temat}`)]) }); }
  if (p.kind === 'work') { const l = c.points.filter(x => x.kind === 'work'), z = l[l.length - 1], after = c.points.filter(x => x.m0 >= z.m1 && (x.b || (x.kind === 'train' && x.sl.key === 'main') || x.kind === 'shop')).slice(0, 5);
    return frame(c, p, { domain: 'home', cls: 'is-quiet', title: p.title, id: [`Blok ${l.indexOf(p) + 1} z ${l.length}`], main: span2(['Koniec pracy', z.to, 'is-lead'], ['Bloki pracy', `${l.length} × ${p.m1 - p.m0} min`]), extra: timeline('W przerwach', breaks(c, l[0].m0, z.m1)) || null, lists,
      rest: [timeline('Po pracy', after.map(x => [x.from, nameOf(x), x.b ? sizeOf(x.b) : x.kind === 'train' ? c.r.sessionLabel : ''])), then()] }); }
  if (p.kind === 'shop') return shopping(c, p, lists, then());
  // Dom i czas własny: otwarte niebo, na pierwszym planie zadania punktu i to, co dalej
  return frame(c, p, { domain: 'home', cls: 'is-quiet', title: cap(p.title), id: p.kind === 'free' && p.title !== 'Czas własny' ? ['Czas własny'] : [], main: p.tasks.length > 0 && taskList(p), lists, rest: then() });
}
const taskList = p => h('ul', { class: 'hz-tasks' }, p.tasks.map(z => h('li', {}, nb(z))));

/** Panel wybranego bloku w Nauce: ta sama treść co „Teraz”; blok z innego dnia bez „zostało”. */
export function blockPanel(c, b, o = {}) {
  const own = b.data === c.date, from = b.godz.slice(0, 5), to = b.godz.slice(6, 11);
  return study(c, { b, bs: [b], doses: [], tasks: [], from, to, m0: own ? toMin(from) : -1, m1: own ? toMin(to) : -1 }, [], o);
}
function study(c, p, lists, { focus = null, timer: tm = null } = {}) {
  const b = p.b, P = planOf(b), on = c.done(b), task = mainTask(b);
  return frame(c, p, { domain: P.id, cls: on ? 'is-done' : '', title: b.temat, id: [`${P.name}, blok ${b.blok}`, [modeText(b), sizeOf(b)].filter(Boolean).join(', '), `nr ${b.nr} z ${total(P)}`], main: reading(c, b, true), extra: task && h('div', { class: 'hz-task' }, h('h3', {}, 'Zadania'), h('p', {}, nb(task))),
    acts: [btn(on ? 'Wykonany, cofnij' : 'Blok wykonany', () => c.toggleBlock(b), { ic: on ? 'undo-2' : 'check', cls: on ? 'is-quiet' : 'is-main', disabled: c.st ? null : true }), roundLink('focus', 'Tryb skupienia', focus || `#/${P.id}?v=fokus&d=${b.data}`), tm], lists,
    rest: [p.bs.length > 1 && h('p', { class: 'hz-pp' }, `W tym punkcie także: ${p.bs.slice(1).map(x => `${planOf(x).name} ${x.blok}, ${nb(x.temat)}`).join('; ')}.`), more('hz-det', 'Wskazówka, kryterium, materiały', globalThis.innerWidth >= 1000, details(b, { task: false }))] });
}

// Trening: jedna seria naraz. Wartości podpowiadane (poprzednia seria dziś albo ostatnia sesja) zapisują się dopiero po „Seria wykonana”
/** @type {{ key:string, kg?:number|null, reps?:number|null } | null} */ let draft = null;
function training(c, p, lists, then) {
  const l = c.exercises, nx = nextSet(l.map(e => ({ e, n: e.seriesToday })), c.sets, c.date);
  const list = h('ol', { class: 'hz-prog', 'data-domain': 'train' }, l.map(x => { const q = spec(x), k = c.setsOf(x).filter(z => z.done).length; return h('li', { class: nx?.e === x ? 'is-now' : null }, cells(x.seriesToday, k), h('span', {}, nb(x.name)), h('b', {}, `${x.seriesToday} × ${q.reps}`), h('small', {}, [q.rir && q.rir !== '—' && `RIR ${q.rir}`, nb(q.rest)].filter(Boolean).join(', '))); }));
  if (!nx) return frame(c, p, { domain: 'train', cls: 'is-done', title: 'Wszystkie serie wykonane', id: [c.r.sessionLabel, n(c.setsTotal, 'seria', 'serie', 'serii')], acts: [link('Zobacz trening', `#/trening?d=${c.date}`, { ic: 'dumbbell' })], lists, rest: [list, then] });
  const { e, set } = nx, q = spec(e), i = l.indexOf(e), key = `${c.date}|${e.id}|${set}`, S = c.setsOf(e), last = c.lastOf(e), same = last?.sets.find(x => x.set === set) || last?.sets[last.sets.length - 1], note = [q.prog, e.note_html?.replace(/<[^>]+>/g, '')].filter(Boolean).map(x => String(x).replace(/\.$/, '')).join('. ');
  if (draft?.key !== key) draft = { key };
  const own = f => (f in draft ? draft[f] : S[set - 1][f] ?? S[set - 2]?.[f] ?? same?.[f] ?? null), goal = (String(q.reps).match(/\d+/g) || []).map(Number), body = S.every(x => x.kg == null) && !!last && last.sets.every(x => x.kg == null);
  const field = (f, name, unit, step, first) => {
    const show = () => { const v = own(f); input.value = v == null ? '' : fmt(v, 2); input.style.width = numWidth(input.value); };
    const input = h('input', { class: 'hz-num-in', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '–', 'aria-label': `${e.name}, seria ${set}: ${name}`, onfocus: ev => ev.target.select(), onchange: () => { const x = numberOf(input); if (Number.isNaN(x)) c.ctx.flash('Nie odczytano liczby — wpisz ją jeszcze raz (np. 62,5).'); else draft[f] = x == null ? null : f === 'reps' ? Math.round(x) : x; show(); } });
    const move = d => { const v = own(f); draft[f] = v == null ? first : Math.max(0, Math.round((v + d * step) * 100) / 100); show(); }; show();
    return h('div', { class: 'hz-num' }, h('p', { class: 'hz-num-v' }, input, h('span', {}, unit)), roundBtn('minus', `${name}: mniej`, () => move(-1)), roundBtn('plus', `${name}: więcej`, () => move(1)));
  };
  const text = lastText(c, e), finish = () => { const patch = {}; for (const f of ['kg', 'reps']) { const v = own(f); if (v != null) patch[f] = v; } draft = null; c.finishSet(e, set, patch); };
  return frame(c, p, { domain: 'train', title: e.name, id: [`Ćwiczenie ${i + 1} z ${l.length}, seria ${set} z ${e.seriesToday}`, `${c.setsDone} z ${n(c.setsTotal, 'serii', 'serii', 'serii')}`, c.r.sessionName],
    main: [h('div', { class: 'hz-nums' }, !body && field('kg', 'Ciężar', 'kg', 2.5, 20), field('reps', isTimed(e) ? 'Czas' : 'Powtórzenia', isTimed(e) ? 's' : 'powt.', 1, goal[goal.length - 1] || 10), h('p', { class: 'hz-num-o' }, `Cel ${nb(q.reps)}`, text && [`, ostatnio ${text.date}: `, h('b', {}, text.text)]))],
    acts: [btn('Seria wykonana', finish, { ic: 'check', cls: 'is-main', disabled: c.st ? null : true }), roundLink('focus', 'Tryb skupienia', `#/trening?v=fokus&d=${c.date}`), roundBtn('info', `Technika i mięśnie: ${e.name}`, () => techniqueDialog(e.name))],
    lists: [h('div', { class: 'hz-tq' }, dials(q), note && h('p', { class: 'hz-pp' }, nb(`${note}.`))), ...lists], rest: [list, then] });
}

// Przygotowanie posiłków: bieżący krok z gramaturą dużym pismem, reszta karty pod spodem, obok postęp kart etapu
function prep(c, p, lists, then) {
  const q = c.prepOf(p), all = `#/mealprep${c.live ? '' : `?d=${c.date}`}`; if (!q || !q.total) return frame(c, p, { domain: 'diet', title: cap(p.name), main: p.tasks.length > 0 && taskList(p), lists, rest: then });
  const { card, next, i } = q, ahead = next ? card.steps.map((x, j) => /** @type {[any, number]} */ ([x, j])).slice(i + 1).filter(([x]) => !x.done) : [];
  return frame(c, p, { domain: 'diet', cls: next ? '' : 'is-done', title: next ? card.title : 'Wszystkie kroki wykonane', id: ['Meal prep', `${q.done} z ${n(q.total, 'kroku', 'kroków', 'kroków')}`], sub: next ? [h('b', {}, `Krok ${i + 1} z ${card.steps.length}`), card.time && `, ${card.time}`] : p.name,
    main: next && h('p', { class: 'hz-step' }, nb(next.text)), extra: ahead.length > 0 && h('ol', { class: 'hz-ahead' }, ahead.map(([x, j]) => h('li', {}, h('b', {}, j + 1), h('span', {}, nb(x.text)), x.min && h('i', {}, `${x.min} min`)))),
    acts: [next && btn('Krok wykonany', () => c.toggleStep(card, next), { ic: 'check', cls: 'is-main', disabled: c.open ? null : true }), next?.min && timer(c, `mp|${next.key}`, next.min, card.title), roundLink('focus', 'Tryb gotowania', `#/mealprep?v=fokus${c.live ? '' : `&d=${c.date}`}`), !next && link('Cały meal prep', all, { ic: 'chef-hat' })], lists,
    rest: [h('ol', { class: 'hz-prog', 'data-domain': 'diet' }, q.cards.map(x => h('li', { class: x === card ? 'is-now' : null }, cells(x.steps.length, x.steps.filter(z => z.done).length), h('span', {}, nb(x.title)), h('b', {}, `${x.steps.filter(z => z.done).length} z ${x.steps.length}`), x.time && h('small', {}, x.time)))), then] });
}

// Zajęcia na cały dzień: studia, egzamin, obrona, dzień wolny
function wholeDay(c, p, lists, then) {
  const l = c.points.filter(x => x.kind === p.kind && x.sl.block === p.sl.block), end = l[l.length - 1], studies = p.kind === 'studies', S = /start (\d\d):(\d\d) \((\d+) pytań, (\d+) minut/.exec(p.desc), a = S ? Number(S[1]) * 60 + Number(S[2]) : 0, z = S ? a + Number(S[4]) : 0;   // godzina, liczba pytań i czas z opisu dnia egzaminu
  const domain = p.kind === 'exam' ? (/MPW/.test(p.title) ? 'mpw' : /Obrona/.test(p.title) ? 'thesis' : 'cfa') : p.domain;
  return frame(c, p, { domain, cls: p.kind === 'free' ? 'is-quiet' : '', when: S ? (c.t < a ? when(c, p, hm(z), a, 'start za') : c.t < z ? when(c, p, hm(z), z) : when(c, p)) : when(c, p, end.to, end.m1), id: [studies ? `Blok ${l.indexOf(p) + 1} z ${l.length}` : S ? 'Egzamin' : p.sl.block !== 'wyjazd' && 'Cały dzień', studies && `blok do ${p.to}`], title: p.title.replace(/ - studia$/, ''), sub: nb((S ? p.desc.split(' — ')[0] : p.desc).replace(/ — /g, ', ')) || null,
    main: S ? span2(['Start', hm(a), 'is-lead'], ['Arkusz', `${S[3]} pytań`], ['Czas', `${S[4]} min`]) : span2(['Godziny', `${l[0].from}–${end.to}`, 'is-lead'], studies && ['Bloki', `${l.length} × ${p.m1 - p.m0} min`]), extra: studies && timeline('W przerwach', breaks(c, l[0].m0, end.m1)), lists,
    rest: studies ? [then(end.m1), timeline('Następne zjazdy', meetings().filter(([, d]) => d[0] > c.date && !d.includes(addDays(c.date, 1))).map(([k, d]) => [d.map(shortDate).join('–'), k, '']))] : then() });
}

function shopping(c, p, lists, then) {
  const L = c.st ? shoppingList(c.st.inv, c.date, [...allItems(), ...(c.st.catalogUser || [])]) : [], sh = nextShopping(c.date, Math.floor(c.now / 60), c.now % 60);
  return frame(c, p, { domain: 'diet', title: 'Zakupy', id: c.live && sh.date !== c.date ? [`następne ${dayShort(sh.date)} ${shortDate(sh.date)}`] : [], main: L.length > 0 ? [span2(['Do kupienia', n(L.length, 'pozycja', 'pozycje', 'pozycji'), 'is-lead'], ['Opakowania', String(L.reduce((a, x) => a + (x.packs || 0), 0))]), h('ul', { class: 'hz-ingr' }, L.slice(0, 24).map(x => h('li', {}, h('span', {}, nb(x.name)), h('b', {}, `${x.packs} × ${fmt(x.packSize, 1)} ${x.unit}`)))), L.length > 24 && h('p', { class: 'hz-pp' }, `i ${L.length - 24} więcej`)] : p.tasks.length > 0 && taskList(p),
    acts: [link('Tryb zakupów', '#/zapasy?a=zakupy', { ic: 'shopping-cart', cls: 'is-main' })], lists, rest: then });
}
