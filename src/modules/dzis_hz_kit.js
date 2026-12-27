// D-126 („Horyzont”, etap 2): stan widoku „Dziś” — plan dnia z resolvera, odhaczenia z dziennika i zapisy (te same zdarzenia co w modułach).
import { h, fmt, plural } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { swipeRow } from '../ui/gestures.js';
import { markToggled } from '../ui/check.js';
import { sfx } from '../ui/signal.js';
import { nb, tile } from '../ui/hz.js';
import { timerChip } from '../ui/components.js';
import { sourceIndex } from '../ui/gauges.js';
import { catalogById, SRC } from '../core/data.js';
import { resolveDay } from '../core/resolver.js';
import { shortDate } from '../core/dates.js';
import { dayPoints, pointNow } from '../core/calc/day-points.js';
import { readBlock } from '../core/calc/block-read.js';
import { hhmmNow, toMin } from '../core/calc/now.js';
import { doseDone, doseKey } from '../core/calc/checks.js';
import { careModel, isDone, placeSlotProgress, progress, slotDefs, stepsFor } from '../core/calc/care.js';
import { sizeText } from '../ui/text.js';
import { prepStages } from './mealprep_data.js';
import { lastResult, spec, startRest } from './trening_data.js';
import { nextSet } from '../core/calc/training.js';
import { MPW_PLAN } from './mpw.js';
import { CFA_PLAN } from './cfa.js';
import { suppName } from './dzis_data.js';

export const n = (x, one, few, many) => `${fmt(x)} ${plural(x, one, few, many)}`;
export const blocksText = k => n(k, 'blok', 'bloki', 'bloków');
export const planOf = b => (b.egzamin === 'MPW' ? MPW_PLAN : CFA_PLAN);
export const total = P => P.D.bloki.length;

const READ = new Map(), INDEX = {};
/** Odczyt bloku z pamięci (plan się nie zmienia). */
export const read = b => { const k = `${planOf(b).id}|${b.nr}`; if (!READ.has(k)) READ.set(k, readBlock(b)); return READ.get(k); };
export const indexOf = P => (INDEX[P.id] ||= sourceIndex(P.D.bloki, read));
export const sizeOf = b => sizeText(read(b));

// Nazwa i ilość dawki; dawki prywatne mają nazwę w danych użytkownika
export const doseName = d => suppName(d.supp, d) === d.supp ? catalogById[d.supp]?.name || d.supp : suppName(d.supp, d);
export const doseForm = d => SRC.supplements.supplements[d.supp]?.form || '';
export const dosesText = l => l.map(d => `${doseName(d)} ${d.label}`).join(', ');
/** Dawki pogrupowane po godzinach. @returns {[string, any[]][]} */
export const byTime = l => { const g = {}; for (const d of l) (g[d.time] ||= []).push(d); return Object.entries(g).sort((a, b) => (a[0] < b[0] ? -1 : 1)); };

/** Stan widoku jednego dnia. `t` — chwila oglądana (podgląd innego punktu), `now` — prawdziwa minuta doby. */
export function model(ctx, date, peek = null) {
  const st = ctx.store?.state || null, r = resolveDay(date), points = dayPoints(r), live = date === ctx.today, hhmm = hhmmNow(), now = toMin(hhmm), t = live && peek != null ? peek : now;
  const past = date < ctx.today, open = !!st && date <= ctx.today;   // odhaczać dawki, kroki i pielęgnację można do dziś włącznie
  /** @type {((m: number) => void)[]} */ const live$ = [];
  const c = { ctx, st, date, r, points, live, now, t, hhmm, past, open, peek: live && t !== now, sets: st?.train || {}, onTick: f => { live$.push(f); return f; }, ticks: live$ };

  // Zapis: zdarzenie, przerysowanie w miejscu, komunikat z „Cofnij”
  const save = async (list, text = '', undo = null, ic = 'undo-2') => {
    try { if (list.length === 1) await ctx.store.record(...list[0]); else await ctx.store.recordMany(list); } catch (e) { ctx.flash(e.message || String(e)); return false; }
    ctx.rerender();
    if (text) ctx.flash(text, 'ok', undo ? { action: { label: 'Cofnij', icon: ic, aria: `Cofnij: ${text}`, run: async () => { await (undo.length === 1 ? ctx.store.record(...undo[0]) : ctx.store.recordMany(undo)); ctx.rerender(); } } } : undefined);
    return true;
  };
  c.save = save;

  // Bloki nauki
  c.done = b => !!st?.[planOf(b).fields.done]?.has(b.nr);
  c.late = b => !c.done(b) && (b.data < ctx.today || (b.data === ctx.today && b.godz.slice(6, 11) <= hhmm));
  c.toggleBlock = b => { const P = planOf(b), v = !c.done(b), ev = x => [P.types.done, { block: b.nr, done: x, ...P.doneExtra }]; markToggled(`${P.id}|${b.nr}`); if (v) sfx('check'); return save([ev(v)], `${P.name}, blok ${b.blok}: ${v ? 'wykonany' : 'odhaczenie cofnięte'}`, [ev(!v)]); };

  // Dawki
  c.taken = d => doseDone(st?.settings, date, d);
  c.takeDoses = l => { const v = !l.every(c.taken), ev = x => l.map(d => ['setting', { key: doseKey(date, d), value: x }]); markToggled(...l.map(d => doseKey(date, d)), `${date}|${l[0].time}`); if (v) sfx('check'); return save(ev(v), v ? `${l.length === 1 ? doseName(l[0]) : n(l.length, 'dawka', 'dawki', 'dawek')}: przyjęte` : 'Odhaczenie cofnięte', ev(!v)); };

  // Serie treningu
  c.exercises = (r.training || []).filter(e => e.seriesToday);
  c.setsOf = e => Array.from({ length: e.seriesToday || 0 }, (_, i) => ({ set: i + 1, done: false, kg: null, reps: null, rir: null, ...c.sets[`${date}|${e.id}|${i + 1}`] }));
  const LAST = new Map(); c.lastOf = e => { if (!LAST.has(e.id)) LAST.set(e.id, lastResult(c.sets, e.id, date)); return LAST.get(e.id); };
  c.setsTotal = c.exercises.reduce((a, e) => a + e.seriesToday, 0); c.setsDone = c.exercises.reduce((a, e) => a + c.setsOf(e).filter(x => x.done).length, 0);
  c.saveSet = (e, set, patch) => { const cur = c.sets[`${date}|${e.id}|${set}`] || {}; return ['train.set', { date, ex: e.id, set, done: cur.done || false, kg: cur.kg ?? null, reps: cur.reps ?? null, rir: cur.rir ?? null, ...patch }]; };
  c.finishSet = async (e, set, patch) => {
    const cur = c.sets[`${date}|${e.id}|${set}`] || {}, plan = c.exercises.map(x => ({ e: x, n: x.seriesToday })); sfx('check'); markToggled(`${date}|${e.id}|${set}`);
    if (!(await save([c.saveSet(e, set, { ...patch, done: true })], `${e.name}, seria ${set}: wykonana`, [c.saveSet(e, set, { done: false, kg: cur.kg ?? null, reps: cur.reps ?? null })]))) return;
    const nx = nextSet(plan, ctx.store.state.train, date); if (live) startRest(e, set, e.seriesToday, date, nx, `#/trening?v=fokus&d=${date}`); if (!nx) sfx('done');
  };

  // Meal prep: karty etapu, kolejny krok i postęp
  let stages = null; c.stages = () => (stages ||= prepStages(date, st?.prep, st?.privatePack || null));
  c.prepOf = p => { if (p.prep == null) return null; const s = c.stages().find(x => x.phase === p.prep); if (!s) return null;
    const all = s.cards.flatMap(k => k.steps), card = s.cards.find(k => k.steps.some(x => !x.done)) || null, next = card?.steps.find(x => !x.done) || null; return { cards: s.cards, total: all.length, done: all.filter(x => x.done).length, card, next, i: next ? card.steps.indexOf(next) : -1 }; };
  c.toggleStep = (card, x) => { const ev = v => ['prep.step', { date, card: x.pk.card, idx: x.pk.idx, done: v }]; markToggled(`mp|${x.key}`); if (!x.done) sfx('check'); return save([ev(!x.done)], x.done ? 'Odhaczenie cofnięte' : `${card.title}: krok wykonany`, [ev(x.done)]); };

  // Pielęgnacja: kroki przypięte do punktu (krok ze slotu, którego dziś nie ma, trafia tam, gdzie w module)
  const cm = careModel(st?.careDefs || []); let placed = null; c.hasCare = !cm.empty;
  c.careOf = p => { if (cm.empty) return [];
    if (!placed) { placed = {}; for (const s of stepsFor(cm, date)) { if (!s.slot || s.asNeeded) continue; const at = Object.keys(placeSlotProgress({ [s.slot]: { done: 0, total: 1 } }, r.slots, slotDefs(SRC.dayTemplate)))[0]; if (at) (placed[at] ||= []).push(s); } }
    return (placed[p.id] || []).map(s => ({ s, done: isDone(st.careDone, date, s.id), product: s.product && cm.product[s.product]?.name })); };
  c.toggleCare = ({ s, done }) => { const ev = v => ['care.done', { date, step: s.id, done: v }]; markToggled(`care|${s.id}`); if (!done) sfx('check'); return save([ev(!done)], done ? 'Odhaczenie cofnięte' : 'Krok pielęgnacji wykonany', [ev(done)]); };
  c.careProgress = () => (cm.empty ? null : progress(stepsFor(cm, date), st.careDone, date));

  c.current = () => (live ? pointNow(date, points, t) : null);
  c.state = p => (p.b ? (c.done(p.b) ? 'done' : c.late(p.b) ? 'late' : 'plan') : past || (live && p.m1 <= now) ? 'past' : 'plan');
  return c;
}

/** Punkty dnia od danej minuty; jednakowe bloki studiów, pracy dyplomowej albo pracy zawodowej jako jeden punkt od pierwszego do ostatniego. */
export function joined(c, from = -1) {
  const seen = new Set();
  return c.points.filter(p => p.m0 > from).flatMap(p => { const key = p.sl.block && !p.b ? p.kind + p.title : p.kind === 'work' ? 'work' : null; if (!key) return [p]; if (seen.has(key)) return []; seen.add(key);
    const z = c.points.filter(x => x.kind === p.kind && x.title === p.title && x.m0 >= p.m0).at(-1); return [{ ...p, to: z.to, m1: z.m1 }]; });
}

// ---- Listy odhaczane: dawki, kroki przygotowania, pielęgnacja — w panelu „Teraz” i w rozwiniętych wierszach
export const checkRow = (c, o, li, body) => { const el = h('li', { class: li }, c.open ? tile(o) : h('span', { class: 'hz-tile is-icon', 'data-domain': o.domain, 'aria-hidden': 'true' }, o.letter || icon(o.ic, { size: 22 })), body);
  // gest: przesunięcie wiersza w prawo — wykonane, w lewo — cofnięcie (odpowiednik: kafel w wierszu)
  return c.open ? swipeRow(el, o.on ? { left: { label: 'Cofnij', ic: 'undo-2', tone: 'neutral', run: o.onclick } } : { right: { label: 'Gotowe', ic: 'check', run: o.onclick } }) : el; };
export const doseList = (c, l, form = false) => h('ul', { class: 'hz-doses', 'data-domain': 'care' }, l.map(d => { const on = c.taken(d), f = form && doseForm(d);
  return checkRow(c, { key: doseKey(c.date, d), on, ic: 'pill', domain: 'care', aria: `${doseName(d)} ${d.label}, ${d.time}: ${on ? 'przyjęte' : 'do przyjęcia'}`, onclick: () => c.takeDoses([d]) }, on ? 'is-done' : null,
    [h('div', {}, h('b', {}, doseName(d)), f && h('span', {}, nb(f)), d.note && h('i', {}, nb(d.note))), h('strong', {}, nb(d.label))]); }));
export const timer = (c, key, min, label) => timerChip(key, min, label, c.ctx.flash, { startLabel: `${min} min` });
export const stepList = (c, card) => h('ol', { class: 'hz-steps', 'data-domain': 'diet' }, card.steps.map((x, i) => checkRow(c, { key: `mp|${x.key}`, on: x.done, letter: x.list ? undefined : String(i + 1), ic: 'package-check', domain: 'diet', aria: `${card.title}, krok ${i + 1}: ${x.done ? 'wykonany' : 'do wykonania'}`, onclick: () => c.toggleStep(card, x) }, x.done ? 'is-done' : null,
  [h('p', {}, nb(x.text)), x.min && !x.done && c.live && timer(c, `mp|${x.key}`, x.min, card.title)])));
export const careList = (c, l) => h('ul', { class: 'hz-doses', 'data-domain': 'care' }, l.map(x => checkRow(c, { key: `care|${x.s.id}`, on: x.done, ic: 'sparkles', domain: 'care', aria: `Pielęgnacja, ${x.s.text}: ${x.done ? 'wykonane' : 'do wykonania'}`, onclick: () => c.toggleCare(x) }, x.done ? 'is-done' : null,
  [h('div', {}, h('b', {}, nb(x.s.text)), x.product && h('span', {}, x.product), x.s.warn && h('i', {}, nb(x.s.warn))), x.s.wait > 0 && !x.done && c.live && timer(c, `care|${c.date}|${x.s.id}`, x.s.wait, `Odczekaj po: ${x.s.text}`)])));
export const careTitle = l => `Pielęgnacja: ${l.filter(x => x.done).length} z ${n(l.length, 'kroku', 'kroków', 'kroków')}`;

// ---- Trening: wyniki słowami
export const isTimed = e => /\d ?s/.test(spec(e).reps);
export const setsText = (e, l) => {   // serie z tym samym ciężarem w jednym zapisie: „52,5 kg × 10, 9, 8”
  if (l.every(s => s.kg == null)) return `${l.map(s => s.reps ?? '–').join(', ')}${isTimed(e) ? '\u00a0s' : '\u00a0powt.'}`;
  /** @type {{ kg:number|null, r:any[] }[]} */ const g = []; for (const s of l) { const z = g[g.length - 1]; if (z && z.kg === s.kg) z.r.push(s.reps ?? '–'); else g.push({ kg: s.kg, r: [s.reps ?? '–'] }); }
  return g.map(x => `${x.kg == null ? '–' : fmt(x.kg, 2)}\u00a0kg × ${x.r.join(', ')}`).join('; ');
};
export const lastText = (c, e) => { const l = c.lastOf(e); return l ? { date: shortDate(l.date), text: setsText(e, l.sets) } : null; };

// ---- Posiłek: ilość składnika tak, jak w planie („120 (1 szt.)” to gramy albo mililitry — jednostka z planu przy liczbie)
export const amount = i => nb(String(i.label || '').trim().replace(/^(\d+(?:[.,]\d+)?)(?=$| \()/, (m, x) => `${x} ${i.use?.unit === 'ml' ? 'ml' : 'g'}`).replace(/(\d)\.(\d)/g, '$1,$2'));
export const ingredientsText = m => m.items.map(i => `${i.name} ${amount(i)}`).join(', ');
export const macros = (x, d = 0) => h('p', { class: 'hz-macros' }, [['B', x.p], ['W', x.c], ['T', x.f]].map(([k, v]) => h('span', {}, h('i', {}, /** @type {string} */ (k)), `${fmt(/** @type {number} */ (v), d)} g`)));
export const ingredients = (m, big = false) => h('ul', { class: `hz-ingr${big ? ' is-big' : ''}`, 'data-domain': 'diet' }, m.items.map((i, j) => h('li', {}, h('span', {}, big && i.kcal > 0 && h('i', { class: `hz-key is-s${j % 6}`, 'aria-hidden': 'true' }), nb(i.name)), h('b', {}, amount(i)), h('small', {}, `${fmt(i.kcal)} kcal`))));
