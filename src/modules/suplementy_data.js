// D-129: dane Suplementacji wspólne dla obu stylów — zapas preparatów i regularność z zapisanych odhaczeń. Wydzielone z suplementy.js bez zmiany wyniku.
import { scheduleFor } from '../core/calc/supplements.js';
import { doseDone } from '../core/calc/checks.js';
import { forecast, runway, statusInfo, stockAt } from '../core/calc/inventory.js';
import { catalogById } from '../core/data.js';
import { inPlan, PLAN_START } from '../core/resolver.js';
import { addDays, range } from '../core/dates.js';

/** Zapas preparatów (ten sam dziennik co Zapasy): stan, prognoza i status; `low` — aktywne z pilnym albo średnim stanem, od najkrótszego. */
export function suppStocks(inv, overview, today, shop) {
  const stockOf = s => {
    if (!inv || !s.tracked || !catalogById[s.id]) return null;
    const st = stockAt(inv, s.id, today);
    if (st == null) return { st: null };
    const fc = forecast(s.id, st, today);
    return { st, fc, info: statusInfo(catalogById[s.id], st, fc), rw: runway(catalogById[s.id], fc, shop.inDays) };
  };
  const stocks = Object.fromEntries(overview.map(s => [s.id, stockOf(s)]));
  const low = overview.filter(s => s.active && ['CRITICAL', 'WARNING'].includes(stocks[s.id]?.info?.code))
    .sort((a, b) => (stocks[a.id].fc?.days ?? 0) - (stocks[b.id].fc?.days ?? 0));
  return { stocks, low };
}

/** Regularność z najwyżej 28 dni: preparat × dzień. Okno zaczyna się od pierwszego dnia z odhaczeniem; `null` — brak odhaczeń. */
export function regularityData(settings, today) {
  const first = Object.keys(settings).filter(k => k.startsWith('supp.dose:') && settings[k] === true).map(k => k.slice(10, 20)).sort()[0];
  if (!first || first > today) return null;
  const start = [first, addDays(today, -27), PLAN_START].sort().at(-1);
  const days = [...range(start, today)].filter(d => inPlan(d));
  const rows = new Map(); let due = 0, got = 0;
  days.forEach((d, i) => { for (const dose of scheduleFor(d).flatMap(g => g.doses)) {
    const r = rows.get(dose.supp) || rows.set(dose.supp, { id: dose.supp, name: dose.name, cells: new Map() }).get(dose.supp);
    const c = r.cells.get(i) || { n: 0, k: 0 }; c.n++; if (doseDone(settings, d, dose)) c.k++; r.cells.set(i, c);
    if (d < today) { due++; if (doseDone(settings, d, dose)) got++; } } });
  return { start, days, rows, due, got };
}
