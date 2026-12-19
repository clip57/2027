// Widok tygodnia (I3, audyt 25.09.2026): 7 dni od poniedziałku, wyłącznie z resolvera dnia (trening, sauna, dieta, CFA,
// recall, MPW, zakupy (czwartki — D-097), wyjątki dat D-087, dni poza planem D-088). Bez nowych danych.
import { resolveDay } from '../resolver.js';
import { addDays, weekday } from '../dates.js';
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
