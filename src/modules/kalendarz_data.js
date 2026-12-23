// Kalendarz: wspólne daty obu wersji widoku (D-131) — miesiąc z adresu w granicach planu i wybrany dzień.
import { parse } from '../core/dates.js';
import { PLAN_END, PLAN_START } from '../core/resolver.js';

export const FIRST = PLAN_START.slice(0, 7), LAST = PLAN_END.slice(0, 7);
export const monthName = ym => parse(`${ym}-01`).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
export const nextMonth = (ym, n) => { const d = parse(`${ym}-01`); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const clampMonth = ym => (ym < FIRST ? FIRST : ym > LAST ? LAST : ym);
export const daysIn = ym => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
/** Miesiąc i dzień z adresu: `m=rrrr-mm`, `d=rrrr-mm-dd`; bez dnia — dziś, gdy jest w wyświetlanym miesiącu. */
export function chosen(params, today) {
  const m = params.get('m') || '', d = params.get('d') || '', ym = clampMonth(/^\d{4}-\d{2}$/.test(m) ? m : today.slice(0, 7));
  return { ym, sel: /^\d{4}-\d{2}-\d{2}$/.test(d) && d.startsWith(ym) ? d : today.startsWith(ym) ? today : null };
}
