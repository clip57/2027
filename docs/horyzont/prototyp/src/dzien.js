// Punkty dnia: sloty resolvera z rozpoznaną dziedziną i podpiętym blokiem nauki, posiłkiem, dawkami. Tylko odczyt z danych aplikacji.
import { resolveDay } from '#app/core/resolver.js';
import { addDays } from '#app/core/dates.js';
import { min0 } from './kit.js';

const cache = new Map();
const LIT = { prep: 'dom', regen: 'dom' };
// Punkty przygotowania posiłków i etap Meal prep, którego dotyczą (0 to wieczór na jutro)
const PREP = [[/^Poranne przygotowywanie/, 1], [/^Przygotowywanie obiadu/, 2], [/^Przygotowywanie kolacji/, 3], [/^Przygotowywanie posiłków, melisy/, 0]];
function dziedzina(sl, b) {
  if (b) return b.egzamin === 'MPW' ? 'mpw' : 'cfa';
  if (sl.shop) return 'zak';
  if (sl.thesis) return 'pra';
  if (sl.block === 'studia') return 'stu';
  if (sl.block === 'egzamin') return 'egz';
  if (sl.block === 'praca') return 'pra';
  if (sl.block) return 'wol';
  if (sl.work) return 'wor';
  if (/^Sen/.test(sl.title)) return 'sen';
  if (sl.own || sl.title === 'Czas własny' || sl.title === 'Wolne' || /^Wieczór wolny/.test(sl.title)) return 'wol';
  if (sl.role === 'meal') return 'jed';
  if (sl.domain === 'train' && sl.role === 'activity') return 'tre';
  return LIT[sl.domain] || 'dom';
}
export function dzien(date) {
  if (cache.has(date)) return cache.get(date);
  const r = resolveDay(date), bl = [...r.mpw.blocks, ...r.cfa.blocks];
  const punkty = r.slots.map(sl => {
    const b = sl.mpw || sl.cfa?.[0] || (sl.role === 'cfa' && !sl.own && !sl.work && !sl.block ? bl.find(x => x.godz.slice(0, 5) === sl.from) : null) || null;
    const prep = b ? null : PREP.find(x => x[0].test(sl.title))?.[1] ?? null, dz = prep != null ? 'jed' : dziedzina(sl, b), m0 = min0(sl.from); let m1 = min0(sl.to); if (m1 <= m0) m1 += 1440;
    const meal = sl.items.find(i => i.kind === 'meal'), posilek = meal ? r.meals.find(m => m.id === meal.meal) : null;
    // nazwa posiłku na pierwszym miejscu („Przekąska”, nie „Przerwa żywieniowa”), godzina z pozycji planu
    const nazwa = b ? b.temat : posilek ? sl.mealName || posilek.name : sl.title.replace(/^Trening siłowy: /, '');
    return { id: sl.id, od: sl.from, do: sl.to, m0, m1, dz, b, plan: b ? dz : null, nazwa, tytul: sl.title, desc: b || sl.block === 'studia' ? sl.desc : sl.desc, posilek, kcal: posilek ? sl.kcal : null, godzPos: meal?.time || null,
      zadania: sl.items.filter(i => i.kind === 'task').map(i => i.text), dawki: sl.doses || [], klucz: sl.key, prep, sl };
  });
  const d = { ...r, bloki: bl.slice().sort((a, b) => (a.godz < b.godz ? -1 : 1)), punkty };
  cache.set(date, d);
  return d;
}
// Indeks bieżącego punktu: ostatni, który już się zaczął
export function biezacy(p, m) { let k = -1; p.forEach((x, i) => { if (x.m0 <= m && m < x.m1) k = i; }); return k; }
// Bieżący punkt o danej minucie; przed pierwszym punktem dnia trwa jeszcze sen z poprzedniej nocy
export function terazPunkt(date, m) { const P = dzien(date).punkty, i = biezacy(P, m); if (i >= 0) return P[i]; const s = P[0] && m < P[0].m0 ? dzien(addDays(date, -1)).punkty.at(-1) : null; return s?.dz === 'sen' ? { ...s, m0: s.m0 - 1440, m1: P[0].m0, do: P[0].od, noc: true, dawki: [] } : null; }
export const klawisz = p => p.b ? `${p.plan}:${p.b.nr}` : p.id;
