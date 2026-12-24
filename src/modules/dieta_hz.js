// D-129 („Horyzont”, etap 5): Dieta — kcal dnia, kolumna na posiłek (wysokość to kalorie, części to białko, węglowodany i tłuszcz), posiłki ze składem, zapas składników i różnice między fazami.
// Wartości 1:1 z planu diety (core/calc/diet.js, D-007); `?d=` — plan dnia, `?f=&w=` — podgląd fazy i rodzaju dnia, jak w stylu „Poprzedni”.
import { add, fmt, h, pct } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { link, more, nb } from '../ui/hz.js';
import { head, tabs } from '../ui/hz-head.js';
import { spectrum } from '../ui/gauges.js';
import { dietSummary, mealTimes, nextMeal, phaseDiff } from '../core/calc/diet.js';
import { inPlan, phaseFor, PLAN_END, PLAN_START, resolveDay } from '../core/resolver.js';
import { catalogById } from '../core/data.js';
import { longDate, shortDate } from '../core/dates.js';
import { hhmmNow } from '../core/calc/now.js';
import { amount, macros } from './dzis_hz_kit.js';
import { dateText, dayHead, dietTabs, frame, lasts, stockRow } from './dieta_hz_kit.js';

const SHORT = { 'Posiłek potreningowy': 'Po treningu', 'Posiłek po saunie': 'Po saunie' }, name = m => SHORT[m.name] || m.name;
const share = t => { const k = [t.p * 4, t.c * 4, t.f * 9], all = k.reduce((a, b) => a + b, 0) || 1; return k.map(x => x / all); };
const word = v => (v === 'T' ? 'dzień treningowy' : 'dzień nietreningowy');

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderDietaHz(root, ctx) {
  root.classList.add('is-hz'); const { today, params, store } = ctx, raw = params.get('d'), valid = !!raw && /^\d{4}-\d{2}-\d{2}$/.test(raw), date = valid ? raw : today, r = resolveDay(date), own = !r.outside && !r.noDiet && r.dietVariant ? r.dietVariant : null;
  const phase = Number(params.get('f') ?? phaseFor(date) ?? 0), kind = params.get('w') || own || resolveDay(today).dietVariant || 'T', S = dietSummary(phase, kind), real = !!own && phase === (phaseFor(date) ?? 0) && kind === own, live = real && date === today;
  const times = mealTimes(r.slots || []), next = live ? nextMeal(S.meals, times, hhmmNow()) : null, meals = S.meals.slice().sort((a, b) => (times[a.id] || '99').localeCompare(times[b.id] || '99')); if (live) ctx.tick?.(() => { if (nextMeal(S.meals, times, hhmmNow())?.id !== next?.id) ctx.soft?.(); });
  const inv = store?.state?.inv, cache = new Map(), stock = p => { if (!p) return null; if (!cache.has(p)) cache.set(p, stockRow(inv, p, today)); return cache.get(p); };
  const at = d => (d === today ? '#/dieta' : inPlan(d) ? `#/dieta?d=${d}` : null), pick = (f, w) => (own && f === (phaseFor(date) ?? 0) && w === own ? at(date) : `#/dieta?${valid && date !== today ? `d=${date}&` : ''}f=${f}&w=${w}`);
  add(root, frame('diet', header(), 'is-dieta', h('div', { class: 'hz-pick' }, tabs('Faza', [0, 1, 2].map(f => /** @type {[string, string, string]} */ ([String(f), `Faza ${f}`, pick(f, kind)])), String(phase)), tabs('Rodzaj dnia', [['T', 'Dzień treningowy', pick(phase, 'T')], ['NT', 'Nietreningowy', pick(phase, 'NT')]], kind)), notice(),
    h('div', { class: 'is-duo hz-view-in' }, h('section', { class: 'hz-mp-l', 'aria-label': 'Posiłki' }, dayHead(date, today, real ? [shortDate(date), r.sessionLabel].filter(Boolean).join(', ') : 'podgląd planu', at), meals.map(meal)), h('div', { class: 'hz-side2' }, stocks(), diffs(), h('section', {}, h('h2', {}, 'Więcej o planie'),
      more('dt-opt', `Zamienniki, opcjonalnie: ${S.optional.length}`, false, h('ul', { class: 'hz-sk' }, S.optional.map((i, j) => item(i, j)))), more('dt-spice', `Przyprawy: ${S.spices.length}`, false, h('p', {}, S.spices.join(', '))))))));

  function header() {
    const top = Math.max(...meals.map(m => m.total.kcal)), i = next ? meals.findIndex(m => m.id === next.id) : -1;
    const el = h('div', { class: 'hz-ml' }, meals.map(m => h('a', { href: `#dt-${m.id}`, class: `${next?.id === m.id ? 'is-now' : ''}${m.total.kcal / top < .45 ? ' is-low' : ''}`, 'aria-label': `${name(m)}${times[m.id] ? ` ${times[m.id]}` : ''}, ${fmt(m.total.kcal)} kcal` }, h('b', {}, fmt(m.total.kcal)), h('span', { class: 'hz-ml-s', style: { height: `${Math.max(16, m.total.kcal / top * 112).toFixed(0)}px` } }, share(m.total).map((x, j) => h('i', { class: `is-e${j}`, style: { flex: x.toFixed(4) } }))), h('span', { class: 'hz-ml-p' }, h('time', {}, times[m.id] || 'dzień'), h('small', {}, name(m))))));
    const key = (j, t) => [h('i', { class: `hz-mk-e is-e${j}` }), t], fact = (j, t, k) => [key(j, t), `${fmt(S.total[k])} g`, `${pct(S.pct[k], 1)} energii`];
    return head({ domain: 'diet', name: 'Dieta', main: dietTabs('dieta'), num: String(S.total.kcal), unit: 'kcal', under: 56, light: i < 0 ? .5 : (i + .5) / meals.length, chart: { el }, id: [real || date !== today ? dateText(date) : 'Podgląd', `Faza ${phase}`, word(kind)], title: next ? name(next) : live ? 'Posiłki z godziną za Tobą' : null,
      sub: next && [h('b', {}, next.time), `, ${fmt(next.total.kcal)} kcal`], body: next && [macros(next.total, 1), h('p', { class: 'hz-ml-i' }, next.items.map(x => h('span', {}, nb(x.name), ' ', h('b', {}, amount(x)))))], actions: link('Kroki przygotowania', `#/mealprep${date === today || !inPlan(date) ? '' : `?d=${date}`}`, { ic: 'chef-hat', cls: 'is-main' }), facts: [fact(0, 'Białko', 'p'), fact(1, 'Węglowodany', 'c'), fact(2, 'Tłuszcz', 'f')] });
  }
  // Podgląd innego planu zawsze nazwany, z powrotem do planu dnia; dni poza planem i bez diety — z wyjaśnieniem
  function notice() {
    const t = raw && !valid ? 'Nieczytelna data w adresie. Poniżej plan na dziś.' : r.outside ? `${date === today ? 'Dziś poza planem' : `${dateText(date)}: dzień poza planem`}. ${date > PLAN_END ? `Plan zakończył się ${longDate(PLAN_END)}` : `Plan zaczyna się ${longDate(PLAN_START)}`}. Poniżej jadłospis wybrany przełącznikami.` : r.noDiet ? `${date === today ? 'Dziś' : dateText(date)}: dzień bez diety. Poniżej jadłospis wybrany przełącznikami.` : !real ? `To podgląd: Faza ${phase}, ${word(kind)}. ${date === today ? 'Dziś' : `W dniu ${dateText(date)}`} obowiązuje Faza ${phaseFor(date) ?? 0}, ${word(own)}.` : null;
    return t && h('div', { class: 'hz-nota is-line', role: 'note' }, icon('info', { size: 20 }), h('span', {}, nb(t)), !r.outside && !r.noDiet && !real && link(date === today ? 'Plan na dziś' : 'Plan dnia', at(date), { cls: 'is-quiet' }));
  }
  function item(i, j, box = false) {
    const z = box ? stock(i.prod) : null, warn = z?.status === 'CRITICAL';
    return h('li', {}, h('span', { class: 'hz-sk-n' }, box && h('i', { class: `hz-key is-s${j % 6}`, 'aria-hidden': 'true' }), h('span', {}, nb(i.name), warn && h('em', {}, icon('triangle-alert', { size: 16 }), nb(z.st <= 0 ? 'brak w zapasach' : `zapas ${lasts(z)}`)))), h('b', {}, amount(i)), h('small', {}, h('strong', {}, `${fmt(i.kcal, 1)} kcal`), [['B', i.p], ['W', i.c], ['T', i.f]].map(([k, v]) => h('span', {}, `${k} ${fmt(/** @type {number} */ (v), 1)}`))));
  }
  function meal(m) { return h('article', { class: `hz-mp is-meal${next?.id === m.id ? ' is-now' : ''}`, id: `dt-${m.id}`, 'data-domain': 'diet' }, h('header', {}, h('time', {}, times[m.id] || ''), h('h3', {}, name(m)), h('strong', {}, `${fmt(m.total.kcal)} kcal`), macros(m.total, 1)), spectrum(m), h('ul', { class: 'hz-sk' }, m.items.map((i, j) => item(i, j, true)))); }
  function stocks() {
    if (!inv) return null; const l = [...new Set(S.meals.flatMap(m => m.items.map(i => i.prod)).filter(p => p && catalogById[p]))].map(stock).filter(z => z && ['CRITICAL', 'WARNING'].includes(z.status)).sort((a, b) => (a.fc?.days ?? 0) - (b.fc?.days ?? 0)), list = x => h('ul', { class: 'hz-lk' }, x.map(z => h('li', {}, h('b', {}, nb(z.it.name)), h('strong', {}, nb(`${fmt(z.st, 1)} ${z.it.unit}`)), h('small', {}, z.status === 'CRITICAL' && icon('triangle-alert', { size: 16 }), lasts(z)))));
    return h('section', {}, h('h2', {}, 'Składniki na wyczerpaniu'), l.length ? [list(l.slice(0, 8)), l.length > 8 && more('dt-low', `Pokaż pozostałe: ${l.length - 8}`, false, list(l.slice(8)))] : h('p', { class: 'hz-mute' }, Object.keys(inv.counts).length ? 'Wszystkie składniki tego planu mają wystarczający zapas.' : 'Brak stanów. Ustaw je w Zapasach.'),
      h('div', { class: 'hz-acts' }, l.length ? link('Lista zakupów', '#/zapasy?a=zakupy', { ic: 'shopping-cart', cls: 'is-quiet' }) : link('Zapasy', '#/zapasy', { ic: 'package', cls: 'is-quiet' }), link('Bezpieczeństwo żywności', '#/bezpieczenstwo', { ic: 'shield-check', cls: 'is-quiet' })));
  }
  function diffs() {
    const other = [0, 1, 2].filter(p => p !== phase), rows = new Map(); for (const p of other) for (const x of phaseDiff(kind, phase, p)) { if (!rows.has(x.name)) rows.set(x.name, {}); rows.get(x.name)[p] = [amount({ label: x.from }), amount({ label: x.to })]; }
    const cell = v => (v ? (/\(/.test(v[0] + v[1]) ? [h('span', { class: 'nw' }, v[0]), ' → ', h('span', { class: 'nw' }, v[1])] : h('span', { class: 'nw' }, `${v[0].replace(/\s?g$/, '')} → ${v[1]}`)) : 'bez zmian');
    return h('section', {}, h('h2', {}, 'Różnice między fazami'), !rows.size ? h('p', { class: 'hz-mute' }, 'Brak różnic.') : h('div', { class: 'hz-tab-o' }, h('table', { class: 'hz-tab is-wrap' }, h('thead', {}, h('tr', {}, h('th', {}, 'Składnik'), other.map(p => h('th', {}, `Faza ${phase} → ${p}`)))), h('tbody', {}, [...rows].map(([n, v]) => h('tr', {}, h('th', { scope: 'row' }, nb(n)), other.map(p => h('td', {}, cell(v[p])))))))));
  }
}
