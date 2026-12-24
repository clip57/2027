// Widok tygodnia (I3, audyt 25.09.2026): 7 dni od poniedziałku, wyłącznie z resolvera dnia (trening, sauna, dieta, CFA,
// recall, MPW, zakupy (czwartki — D-097), wyjątki dat D-087, dni poza planem D-088). Bez nowych danych.
import { PLAN_END, PLAN_START, resolveDay } from '../resolver.js';
import { SRC } from '../data.js';
import { addDays, weekday } from '../dates.js';
import { dayPoints } from './day-points.js';
import { mpwDaySpan } from './mpw.js';

export const mondayOf = date => addDays(date, 1 - weekday(date));

export function weekSummary(date) {
  const monday = mondayOf(date);
  return [...Array(7)].map((_, i) => {
    const d = addDays(monday, i), r = resolveDay(d);
    return {
      date: d, weekday: r.weekday, dayName: r.dayName, outside: r.outside, zero: r.zero, phase: r.phase,
      training: r.sessionLabel, dayType: r.dayType, sauna: r.sauna,
      diet: r.dietVariant, kcal: r.kcal, noDiet: r.noDiet,   // D-100: dni przed startem diety
      cfa: r.cfa.blocks.length, mock: r.cfa.isMock, recall: r.cfa.recall,
      mpw: r.mpw.blocks.length, mpwSim: r.mpw.isSim, mpwSpan: mpwDaySpan(r.mpw.blocks),   // plan MPW (D-095); godziny z bloków (B6)
      blocks: [r.blocks?.short, r.thesis?.short].filter(Boolean).join(' · ') || null,   // weekendy 8:00–15:23 (D-096), praca dyplomowa w dni robocze (D-123)
      shopping: r.slots.find(s => s.shop)?.from || null,   // godzina zakupów (D-097: czwartki)
      note: r.note, exception: r.exception && r.exception !== 'D-088' ? r.exception : null,
    };
  });
}

// ---- D-130 („Horyzont”, etap 4): godziny planu tydzień po tygodniu i ważne daty — z tych samych punktów dnia co „Dziś”.
export const AREAS = /** @type {const} */ (['mpw', 'cfa', 'thesis', 'studies', 'train']);
/** Minuty zajęć dnia według dziedzin (egzaminy i obrona osobno — nie są nauką). @returns {Record<string, number>} */
export function dayMinutes(points) {
  const out = Object.fromEntries(AREAS.map(k => [k, 0]));
  for (const p of points) if (p.kind in out) out[p.kind] += p.m1 - p.m0;
  return out;
}

let YEAR = null;
/** Wszystkie tygodnie planu z minutami dziedzin; plan się nie zmienia, więc liczone raz. `facts` — studia, święta, egzaminy. @returns {{ from: string, min: Record<string, number>, sum: number, facts: { date: string, text: string }[] }[]} */
export function planWeeks() {
  if (YEAR) return YEAR;
  const out = [];
  for (let m = mondayOf(PLAN_START); m <= PLAN_END; m = addDays(m, 7)) {
    const min = Object.fromEntries(AREAS.map(k => [k, 0])), facts = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(m, i), r = resolveDay(date); if (r.outside) continue;
      const d = dayMinutes(dayPoints(r)); for (const k of AREAS) min[k] += d[k];
      if (r.blocks) facts.push({ date, text: r.blocks.kind === 'egzamin' ? r.blocks.title : r.blocks.short });
      if (date === SRC.cfa.exam) facts.push({ date, text: 'Egzamin CFA' });
    }
    out.push({ from: m, min, sum: AREAS.reduce((a, k) => a + min[k], 0), facts });
  }
  return (YEAR = out);
}

/** Ważne daty planu od `from`: egzaminy, obrona, zjazdy, fazy, arkusze egzaminacyjne. @returns {{ date: string, area: string, text: string }[]} */
export function milestones(from) {
  const out = [{ date: SRC.mpw.exam, area: 'mpw', text: 'Egzamin MPW' }, { date: SRC.cfa.exam, area: 'cfa', text: 'Egzamin CFA' }], meet = {};
  for (const [date, b] of /** @type {[string, any][]} */ (Object.entries(SRC.week.blocks))) {
    if (/^Obrona/.test(b.title)) out.push({ date, area: 'thesis', text: 'Obrona pracy dyplomowej' });
    else if (b.kind === 'studia') (meet[b.desc.replace(/^Studia podyplomowe — /, '')] ||= []).push(date);
  }
  for (const [name, l] of Object.entries(meet)) out.push({ date: l[0], area: 'studies', text: `Studia: ${name}${l.length > 1 ? `, ${l.length} dni` : ''}` });
  for (const f of SRC.phases.phases) out.push({ date: f.from, area: 'train', text: `Początek Fazy ${f.phase}` });
  const M = /** @type {any} */ (SRC.mpw.D), C = /** @type {any} */ (SRC.cfa.D);
  for (const d of M.mockCFA) out.push({ date: d, area: 'mpw', text: `Arkusz MPW z ${M.simTest[d]}` });
  for (const d of C.mockCFA) out.push({ date: d, area: 'cfa', text: `Mock CFA: ${/** @type {any} */ (C).mockName[d]}` });
  return out.filter(x => x.date >= from).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
