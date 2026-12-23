// D-126: wspólne dane i drobne części widoku „Dziś” dla obu stylów — obecnego (dzis.js) i „Horyzontu” (dzis_hz.js). Wyłącznie z resolvera
// i dziennika zdarzeń, więc oba widoki pokazują te same liczby.
import { h, plural } from '../ui/dom.js';
import { cloudStatus } from '../core/sync/cloud-local.js';
import { PLAN_START, resolveDay } from '../core/resolver.js';
import { doseDone } from '../core/calc/checks.js';
import { addDays, listDate } from '../core/dates.js';
import { SRC } from '../core/data.js';
import { stockAt, forecast, statusInfo, shoppingList, nextShopping, allItems } from '../core/calc/inventory.js';
import { sessions, weekStart } from '../core/calc/training.js';

export const suppName = (id, d) => d?.name || SRC.supplements.supplements[id]?.name || id;   // D-121: dawki prywatne — nazwa w danych

// ---- Dane dashboardu — wyłącznie z resolvera i dziennika zdarzeń (bez metryk fikcyjnych) ----
export function dayData(r, date, store, today) {
  const st = store?.state;
  const planned = (r.training || []).reduce((a, e) => a + e.seriesToday, 0);
  const done = (r.training || []).reduce((a, e) => a + [...Array(e.seriesToday)].filter((_, i) => st?.train?.[`${date}|${e.id}|${i + 1}`]?.done).length, 0);
  const cfaToday = r.cfa.blocks.filter(b => st?.cfaDone?.has(b.nr)).length;
  const cfaAll = st?.cfaDone?.size || 0;
  const mpwToday = r.mpw.blocks.filter(b => st?.mpwDone?.has(b.nr)).length;
  const mpwAll = st?.mpwDone?.size || 0;
  const prepTotal = SRC.mealprep.cards.reduce((n, c) => n + c.blocks.filter(b => b.items).reduce((k, b) => k + b.items.length, 0), 0);
  const prepDone = st ? Object.entries(st.prep || {}).filter(([k, v]) => k.startsWith(`${date}|`) && v).length : 0;
  let inv = null;
  if (st) {
    const items = [...allItems(), ...(st.catalogUser || [])];
    const rows = items.map(it => { const s = stockAt(st.inv, it.id, today); return { it, st: s, info: statusInfo(it, s, forecast(it.id, s, today)) }; });
    inv = { critical: rows.filter(x => x.info.code === 'CRITICAL'), warning: rows.filter(x => x.info.code === 'WARNING').length, ok: rows.filter(x => x.info.code === 'OK').length,
      known: rows.filter(x => x.st != null).length,
      shop: nextShopping(today, new Date().getHours(), new Date().getMinutes()), toBuy: shoppingList(st.inv, today, items).length };
  }
  // D-113: mini-wykresy z dziennika — serie wykonane w 14 dniach do `date`; bloki nauki wykonane w 10 ostatnich dniach planu (≤ `date`)
  const setsByDay = {};
  for (const [k, v] of Object.entries(st?.train || {})) if (v?.done) { const d = k.slice(0, 10); setsByDay[d] = (setsByDay[d] || 0) + 1; }
  const trainSpark = [...Array(14)].map((_, i) => { const d = addDays(date, i - 13); return d < PLAN_START ? null : setsByDay[d] || 0; });
  const studySpark = (D, doneSet) => {
    const days = [...new Set(D.bloki.map(b => b.data))].filter(d => d <= date).sort().slice(-10);
    return { days, done: days.map(d => D.bloki.filter(b => b.data === d && doneSet?.has(b.nr)).length), max: Math.max(1, ...days.map(d => D.bloki.filter(b => b.data === d).length)) };
  };
  return { planned, done, cfaToday, cfaAll, mpwToday, mpwAll, prepTotal, prepDone, inv, trainSpark,
    cfaSpark: studySpark(SRC.cfa.D, st?.cfaDone), mpwSpark: studySpark(SRC.mpw.D, st?.mpwDone) };
}

// D-113: podział stanów Zapasów (pilne / średnie / OK) jako pasek proporcji — z tych samych obliczeń co moduł Zapasy
export const statusStrip = inv => { const c = inv.critical.length, n = Math.max(1, c + inv.warning + inv.ok);
  return h('span', { class: 'mt-strip', role: 'img', 'aria-label': `Pilne ${c}, średnie ${inv.warning}, OK ${inv.ok}` },
    [['CRITICAL', c], ['WARNING', inv.warning], ['OK', inv.ok]].filter(([, v]) => v).map(([k, v]) => h('span', { class: `s-${k}`, style: { flexGrow: String(v / n) } }))); };

// Siatka aktywności: ostatnie 6 tygodni × 7 dni; kropka = dzień z zapisanym treningiem (seria lub czas)
export function activityGrid(store, today) {
  const days = new Set(sessions(store?.state?.train || {}, store?.state?.trainSessions || {}, store?.state?.trainDetails || {}).map(s => s.date));
  const start = addDays(weekStart(today), -35);
  const cols = [...Array(6)].map((_, w) => [...Array(7)].map((_, d) => addDays(start, w * 7 + d)));
  const n = [...days].filter(d => d >= start && d <= today).length;
  return h('div', { class: 'dz-act' },
    h('div', { class: 'dz-grid-dots', role: 'img', 'aria-label': `Treningi w ostatnich 6 tygodniach: ${n}` },
      ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'].map((l, i) => [h('span', { class: 'dz-dl', 'aria-hidden': 'true' }, l),
        cols.map(c => h('span', { class: `dz-dot${days.has(c[i]) ? ' is-on' : ''}${c[i] === today ? ' is-today' : ''}${c[i] > today ? ' is-future' : ''}`, title: `${listDate(c[i])}${days.has(c[i]) ? ' · trening' : ''}` }))])),
    h('p', { class: 'dz-foot' }, n ? `${n} ${plural(n, 'dzień', 'dni', 'dni')} z treningiem w 6 tygodni` : 'Brak zapisanych treningów — pojawią się po zapisaniu serii lub czasu.'));
}

// F-D2 (D-113): akcja w miejscu dla sygnału — od razu do czynności (tryb zakupów, dzisiejsze bloki), obok przejścia do modułu
export const ATTN_ACT = {
  shop: () => ({ label: 'Tryb zakupów', ic: 'shopping-cart', href: '#/zapasy?a=zakupy' }),
  cfa: ctx => ({ label: 'Bloki dziś', ic: 'graduation-cap', href: `#/cfa?v=dzien&d=${ctx.today}` }),
  mpw: ctx => ({ label: 'Bloki dziś', ic: 'landmark', href: `#/mpw?v=dzien&d=${ctx.today}` }),
  recall: ctx => ({ label: 'Recall dziś', ic: 'check', href: `#/cfa?v=dzien&d=${ctx.today}` }),
};

// Sygnały zależne od bazy (niewysłane zmiany, chmura) — odczyt w tle, dopisywane do „Wymaga uwagi” bez opóźniania reszty widoku
/** @returns {Promise<{ level: string, text: string, href: string }[]>} */
export async function storeSignals(ctx) {
  if (!ctx.store) return [];
  const cloud = await cloudStatus(ctx.store).catch(() => null);
  if (cloud?.config) return cloud.pending && (!cloud.lastSync || Date.now() - Date.parse(cloud.lastSync) > 24 * 3600e3)
    ? [{ level: 'warn', text: `Chmura: ${cloud.pending} zmian czeka na wysłanie`, href: '#/dane' }] : [];
  const exp = await ctx.store.adapter.getMeta('lastExport').catch(() => null);
  const own = ctx.store.allEvents().filter(e => e.dev === ctx.store.device && (!exp || e.hlc > exp.hlc)).length;
  return own && (!exp || Date.now() - Date.parse(exp.at) > 24 * 3600e3)
    ? [{ level: 'info', text: `Niewysłane zmiany z tego urządzenia: ${own} — wyślij plik synchronizacji`, href: '#/dane' }] : [];
}

// F-G3 (D-113): wykonanie planu dnia z dziennika — serie, bloki CFA / MPW, dawki (tylko dni do dziś)
export function dayExec(st, d) {
  const r = resolveDay(d);
  if (r.outside) return null;
  const sets = (r.training || []).reduce((a, e) => a + e.seriesToday, 0);
  const setsDone = (r.training || []).reduce((a, e) => a + [...Array(e.seriesToday)].filter((_, i) => st?.train?.[`${d}|${e.id}|${i + 1}`]?.done).length, 0);
  const doses = r.slots.flatMap(x => x.doses);
  const rows = [['Serie', setsDone, sets], ['CFA', r.cfa.blocks.filter(b => st?.cfaDone?.has(b.nr)).length, r.cfa.blocks.length],
    ['MPW', r.mpw.blocks.filter(b => st?.mpwDone?.has(b.nr)).length, r.mpw.blocks.length],
    ['Dawki', doses.filter(x => doseDone(st?.settings, d, x)).length, doses.length]].filter(x => x[2] > 0);
  return { rows, done: rows.reduce((a, x) => a + x[1], 0), total: rows.reduce((a, x) => a + x[2], 0) };
}
