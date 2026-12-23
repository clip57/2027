// Pielęgnacja: dane obu wersji widoku (D-131) — sloty planu dnia do przypięcia kroku i użycie produktu z odhaczeń.
import { SRC } from '../core/data.js';
import { PLAN_END, PLAN_START, templateFor } from '../core/resolver.js';
import { range } from '../core/dates.js';
import { slotDefs, slotOptions } from '../core/calc/care.js';

// Sloty planu dnia, do których można przypiąć krok (postęp widoczny w „Dziś”): szablon, warianty dnia i układ dni z blokiem M — każdy raz,
// z dniami wyliczonymi z kalendarza planu (B9); lista liczona przy pierwszym użyciu
const SLOT_DEFS = slotDefs(SRC.dayTemplate);
let slotList = null;
export const SLOTS = () => (slotList ||= slotOptions([...range(PLAN_START, PLAN_END)], templateFor, SLOT_DEFS));
export const slotLabel = id => SLOTS().find(x => x[0] === id)?.[1] || (d => (d ? `${d.from} · ${d.title_src} (nie występuje w planie)` : id))(SLOT_DEFS.find(x => x.id === id));

// D-119: użycie produktu z odhaczeń kroków (`care.done`) — liczba i data ostatniego użycia (bez nowych danych)
export function usage(model, done, pid) {
  const ids = new Set(model.steps.filter(x => x.product === pid).map(x => x.id));
  let n = 0, last = '';
  for (const [k, v] of Object.entries(done)) if (v === true && ids.has(k.slice(11)) && k.slice(0, 10) >= PLAN_START) { n++; if (k.slice(0, 10) > last) last = k.slice(0, 10); }   // D-121: bez dni sprzed startu
  return { n, last };
}
