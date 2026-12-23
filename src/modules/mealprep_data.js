// D-129: dane Meal Prep wspólne dla obu stylów — gramatura z planu dnia, klucze kroków, kolejność faz, etapy dnia i składniki na jutro. Wydzielone z mealprep.js bez zmian.
import { fmt } from '../ui/dom.js';
import { plain } from '../ui/text.js';
import { SRC, plan, catalogById } from '../core/data.js';
import { resolveDay } from '../core/resolver.js';
import { addDays } from '../core/dates.js';
import { coverage } from '../core/calc/inventory.js';

// {produkt} -> gramatura z planu diety na dany dzień; brak pozycji w planie = jawna informacja
export function resolveText(text, phase, variant, pack) {
  const p = plan(variant, phase);
  return text.replace(/\{(\w+):?(\d+)?\}/g, (m, key, idx) => {
    if (key === 'private') {
      const sec = pack?.sections?.find(s => s.id === 'mp-why');
      const block = sec?.blocks?.find(b => b.marker === Number(idx));
      return block ? block.text : '[fragment w pakiecie prywatnym — zaimportuj go w module Dane]';
    }
    for (const meal of p.meals) for (const it of meal.items) if (it.prod === key && it.use) {
      const unit = it.use.unit === 'szt.' ? ' szt.' : ` ${it.use.unit}`;
      return `${fmt(it.use.qty, 2)}${unit}`;
    }
    return `(brak w planie: ${catalogById[key]?.name || key})`;
  });
}

// Produkty katalogu użyte w karcie (znaczniki {produkt} w krokach i notatkach)
export const cardProds = c => [...new Set([...JSON.stringify(c.blocks).matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(k => catalogById[k]))];

// Klucz kroku karty w zdarzeniu `prep.step` (Etap 4): numer bloku karty × 100 + numer kroku w bloku — bez zmian dla bloków 0–1 (wszystkie dotychczasowe
// karty i zapisane odhaczenia). R3 (audyt 23.10.2026): dalsze bloki kroków (od trzeciego) zapisują się jako karta `<id>.b<numer bloku>` z numerem kroku,
// więc `idx` jest zawsze < 200 — mieści się w walidacji każdej wersji aplikacji (`PREP_IDX_LIMIT`) i zapis z pliku lub chmury nie trafia
// na starszym urządzeniu do kwarantanny. Test w mealprep.test.mjs: klucze wszystkich kart planu unikalne i zgodne z walidacją.
export const prepKey = (card, block, item) => (block < 2 ? { card, idx: block * 100 + item } : { card: `${card}.b${block}`, idx: item });
export const prepKeyText = (date, k) => `${date}|${k.card}|${k.idx}`;
export const timerMin = text => { const m = text.match(/(\d+)(?:–(\d+))?\s*min/); return m ? Number(m[2] || m[1]) : null; };

// Fazy w kolejności dnia: „Wieczór poprzedniego dnia” (karty 21:45–21:55) wykonuje się wieczorem tego dnia na jutro,
// więc jest po „Wieczorze”, a jej ilości pochodzą z planu jutra (B1: na granicy faz, np. 11.11 → 12.11 — Faza 0 → Faza 1, płatki 85 g).
// Identyfikatory sekcji (`mp-ph-<nr>`) = numer fazy w MEAL_PREP.
export const EVE = 0;
export const ORDER = [...SRC.mealprep.phases.keys()].filter(i => i !== EVE && SRC.mealprep.phases[i].cards.some(Boolean))
  .concat(EVE, [...SRC.mealprep.phases.keys()].filter(i => i !== EVE && !SRC.mealprep.phases[i].cards.some(Boolean)));
// D-124: ikona karty z zestawu Lucide wg identyfikatora (emoji w `mealprep.json` bez zmian — tylko sposób wyświetlania)
export const CARD_IC = { k1: 'leaf', k2: 'moon', k3: 'zap', k4: 'soup', k5: 'wheat', k6: 'cup-soda', k7: 'coffee', k8: 'leafy-green', k9: 'drumstick', k10: 'cooking-pot', k11: 'salad' };
/** Etapy dnia z krokami i gramaturą (D-126, „Dziś”): te same klucze odhaczeń, ilości i kolejność co w module. `phase` 0 — wieczór na jutro. */
export function prepStages(date, done = {}, pack = null) {
  const r = resolveDay(date), rt = resolveDay(addDays(date, 1)), byId = Object.fromEntries(SRC.mealprep.cards.map(c => [c.id, c]));
  const order = r.noDiet ? (rt.noDiet ? [] : [EVE]) : ORDER;
  return order.map(pi => { const d = pi === EVE ? rt : r;
    return { phase: pi, title: SRC.mealprep.phases[pi].title, cards: SRC.mealprep.phases[pi].cards.map(id => byId[id]).filter(Boolean).map(c => ({ id: c.id, title: c.title.replace(/^\d+ · /, ''), time: c.time,
      steps: c.blocks.flatMap((b, bi) => (b.items || []).map((it, i) => { const pk = prepKey(c.id, bi, i), key = prepKeyText(date, pk); return { pk, key, done: !!done[key], text: plain(resolveText(it, d.phase ?? 0, d.dietVariant, pack)), min: timerMin(it) }; })) })) }; });
}
export const dietLabel = v => (v === 'T' ? 'dzień treningowy' : 'dzień nietreningowy');

/** Dzień Meal Prep dla widoku „Horyzont”: fazy → karty → części (kroki albo nota), składniki na jutro i braki przy kartach. Klucze, kolejność i ilości jak w stylu „Poprzedni”. */
export function prepDay(store, date) {
  const r = resolveDay(date), tomorrow = addDays(date, 1), rt = resolveDay(tomorrow), pack = store?.state?.privatePack || null, done = store?.state?.prep || {}, byId = Object.fromEntries(SRC.mealprep.cards.map(c => [c.id, c]));
  const text = (t, d = r) => plain(resolveText(t, d.phase ?? 0, d.dietVariant, pack)), order = r.noDiet ? (rt.noDiet ? [] : [EVE]) : ORDER, inv = store?.state?.inv;
  const cover = inv ? coverage(inv, SRC.mealprep.cards.filter(c => c.id).flatMap(cardProds), date, tomorrow) : [], known = cover.filter(x => x.stock != null), short = known.filter(x => x.short), ids = new Set(short.map(x => x.prod));
  const stages = order.map(pi => { const d = pi === EVE ? rt : r; return { phase: pi, title: SRC.mealprep.phases[pi].title, cards: SRC.mealprep.phases[pi].cards.map(id => byId[id]).filter(Boolean).map(c => {
    const parts = c.blocks.map((b, bi) => (b.items ? { type: b.type, steps: b.items.map((it, i) => { const pk = prepKey(c.id, bi, i), key = prepKeyText(date, pk); return { pk, key, done: !!done[key], text: text(it, d), min: timerMin(it), list: b.type !== 'steps' }; }) } : { type: b.type, text: text(b.text, d) }));
    return { id: c.id, no: c.title.match(/^\d+/)?.[0] || '', title: c.title.replace(/^\d+ · /, ''), time: c.time, parts, steps: parts.flatMap(p => p.steps || []), short: cardProds(c).filter(k => ids.has(k)).map(k => catalogById[k].name) };
  }) }; }).filter(x => x.cards.length), work = stages.filter(s => s.cards.some(c => c.steps.length));
  return { r, rt, tomorrow, stages: work, extra: stages.filter(s => !work.includes(s)).flatMap(s => s.cards), cards: work.flatMap(s => s.cards), known, short, text, inv: !!inv };
}
