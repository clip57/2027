// D-126 („Horyzont”, etap 2): punkty dnia — sloty z resolveDay() z rozpoznanym rodzajem i podpiętym blokiem nauki, posiłkiem i etapem Meal prep.
// Tylko odczyt z danych planu; godziny, tytuły i kolejność zawsze z resolvera (nic nie jest tu przeliczane ani dopowiadane).
import { resolveDay } from '../resolver.js';
import { addDays } from '../dates.js';
import { toMin } from './now.js';

/** @typedef {{ id:string, from:string, to:string, m0:number, m1:number, kind:string, domain:string, b:any, bs:any[], name:string, title:string, desc:string, meal:any, kcal:number|null,
 *  mealTime:string|null, tasks:string[], doses:any[], prep:number|null, sl:any, night?:boolean }} DayPoint */

// Rodzaj punktu → dziedzina barwy (rampy światła w tokens.css)
export const KIND_DOMAIN = Object.freeze({ mpw: 'mpw', cfa: 'cfa', thesis: 'thesis', studies: 'studies', exam: 'exam', train: 'train', meal: 'diet', shop: 'prep', sleep: 'regen', work: 'home', free: 'home', home: 'home' });
// Punkty przygotowania posiłków i etap Meal prep, którego dotyczą (0 — wieczór na jutro, 1 — rano, 2 — obiad, 3 — kolacja)
const PREP = /** @type {[RegExp, number][]} */ ([[/^Poranne przygotowywanie/, 1], [/^Przygotowywanie obiadu/, 2], [/^Przygotowywanie kolacji/, 3], [/^Przygotowywanie posiłków, melisy/, 0]]);

/** Rodzaj punktu dnia. @returns {string} */
export function kindOf(sl, b = null) {
  if (b) return b.egzamin === 'MPW' ? 'mpw' : 'cfa';
  if (sl.shop) return 'shop';
  if (sl.thesis) return 'thesis';
  if (sl.block) return sl.block === 'studia' ? 'studies' : sl.block === 'egzamin' ? 'exam' : sl.block === 'praca' ? 'thesis' : 'free';
  if (sl.work) return 'work';
  if (/^Sen/.test(sl.title)) return 'sleep';
  if (sl.own || sl.title === 'Czas własny' || sl.title === 'Wolne' || /^Wieczór wolny/.test(sl.title)) return 'free';
  if (sl.role === 'meal') return 'meal';
  if (sl.domain === 'train' && sl.role === 'activity') return 'train';
  return 'home';
}

/** Bloki nauki przypisane do slotu: podpięte przez resolver, a w slocie „Nauka MPW” bez podpięcia — zaczynające się w jego godzinach. */
function blocksOf(sl, r) {
  const own = [...(sl.mpw ? [sl.mpw].flat() : []), ...(sl.cfa || [])];
  if (own.length || sl.role !== 'cfa' || sl.own || sl.work || sl.block) return own;
  const a = toMin(sl.from), z = toMin(sl.to) <= a ? toMin(sl.to) + 1440 : toMin(sl.to);
  return [...r.mpw.blocks, ...r.cfa.blocks].filter(b => { const t = toMin(b.godz.slice(0, 5)); return t >= a && t < z; });
}

/** Punkty jednego dnia (wynik resolveDay). @returns {DayPoint[]} */
export function dayPoints(r) {
  return r.slots.map(sl => {
    const bs = blocksOf(sl, r), b = bs[0] || null;
    const prep = b ? null : PREP.find(x => x[0].test(sl.title))?.[1] ?? null, kind = prep != null ? 'meal' : kindOf(sl, b);
    const m0 = toMin(sl.from); let m1 = toMin(sl.to); if (m1 <= m0) m1 += 1440;
    const item = sl.items.find(i => i.kind === 'meal'), meal = item ? r.meals.find(m => m.id === item.meal) || null : null;
    return { id: sl.id, from: sl.from, to: sl.to, m0, m1, kind, domain: KIND_DOMAIN[kind], b, bs, name: b ? b.temat : meal ? sl.mealName || meal.name : sl.title.replace(/^Trening siłowy: /, ''),
      title: sl.title, desc: sl.desc || '', meal, kcal: meal ? sl.kcal ?? null : null, mealTime: item?.time || null, tasks: sl.items.filter(i => i.kind === 'task').map(i => i.text), doses: sl.doses || [], prep, sl };
  });
}

/** Indeks punktu trwającego w minucie `m` (−1 — przed pierwszym punktem). */
export function pointAt(points, m) { let k = -1; points.forEach((p, i) => { if (p.m0 <= m && m < p.m1) k = i; }); return k; }

/** Punkt trwający w minucie `m`; przed pierwszym punktem dnia trwa jeszcze sen z poprzedniej nocy. @returns {DayPoint | null} */
export function pointNow(date, points, m) {
  const i = pointAt(points, m); if (i >= 0) return points[i];
  if (!points[0] || m >= points[0].m0) return null;
  const s = dayPoints(resolveDay(addDays(date, -1))).at(-1);
  return s?.kind === 'sleep' ? { ...s, m0: s.m0 - 1440, m1: points[0].m0, to: points[0].from, night: true, doses: [] } : null;
}

/** Grupy sąsiednich bloków (nauka, praca dyplomowa, studia) tego samego rodzaju — do planu na dalszą część dnia. */
export const isStudy = p => p.kind === 'mpw' || p.kind === 'cfa';
/** Wartość 0–1: ile z punktu już minęło. */
export const elapsed = (p, m) => Math.min(1, Math.max(0, (m - p.m0) / (p.m1 - p.m0)));
