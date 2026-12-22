// Magazyn prototypu: przelicznik stanu z aplikacji (`reduce`), a zdarzenia przykładowe (fikcyjne odhaczenia, ciężary i stany zapasów)
// powstają w przeglądarce dla wybranej chwili. Nic nie jest zapisywane na urządzeniu ani wysyłane.
import { reduce } from '#app/core/storage/store.js';
import { doseKey } from '#app/core/calc/checks.js';
import { cfaByDay, mpwByDay } from '#app/core/data.js';
import { resolveDay, inPlan } from '#app/core/resolver.js';
import { allItems } from '#app/core/calc/inventory.js';
import { consumptionForDay } from '#app/core/calc/consumption.js';
import { careDefsFromPlan, careModel, stepsFor } from '#app/core/calc/care.js';
import { addDays, weekday } from '#app/core/dates.js';
import { spec, kgStart } from './cwicz.js';
import { CFA_PLAN_VERSION, MPW_PLAN_VERSION } from '#app/core/storage/validate.js';

const START = '2026-11-24', DEV = 'dprzyklad01';
function pielegnacja() { // tylko teksty zastępcze: prawdziwy plan jest wyłącznie w danych użytkownika
  const k = (i, pora, group, text, x = {}) => ({ id: `s${i}`, pora, group, order: i, text, ...x });
  return careDefsFromPlan({ format: '2027-care', schema: 1, products: [1, 2, 3].map(i => ({ id: `p${i}`, name: `Produkt przykładowy ${i}`, area: ['twarz', 'wlosy', 'cialo'][i - 1], status: 'uzywany' })),
    steps: [k(1, 'rano', 'Twarz', 'Krok poranny 1', { product: 'p1', slot: 'slot.0700' }), k(2, 'rano', 'Twarz', 'Krok poranny 2', { wait: 10, slot: 'slot.0700' }), k(3, 'dzien', 'Twarz', 'Krok w ciągu dnia'),
      k(4, 'wieczor', 'Włosy', 'Krok wieczorny w poniedziałek i piątek', { product: 'p2', days: [1, 5], slot: 'slot.2145' }), k(5, 'wieczor', 'Ciało', 'Krok wieczorny w środę i niedzielę', { product: 'p3', days: [3, 7], slot: 'slot.2145' }), k(6, 'wieczor', 'Twarz', 'Krok wieczorny codzienny', { product: 'p1', slot: 'slot.2145' })] });
}

function przyklad(TODAY, NOW) {
  let seed = 7, n = 0; const ev = [], rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const push = (t, d, date, time = '12:00') => { const ms = Date.parse(`${date}T${time}:00+01:00`) + (n % 50) * 10; n++; ev.push({ id: `p:${n}`, hlc: `${String(ms).padStart(13, '0')}:${String(n % 10000).padStart(4, '0')}:${DEV}`, dev: DEV, t, d, at: new Date(ms).toISOString(), v: 1 }); };
  const opieka = pielegnacja(), krokiP = careModel(opieka.map(d => ({ ...d.data, id: d.id, kind: d.kind }))); opieka.forEach(d => push('care.def', d, START, '08:00'));
  for (let d = START; d <= TODAY; d = addDays(d, 1)) {
    if (!inPlan(d)) continue;
    const r = resolveDay(d), past = d < TODAY;
    for (const x of stepsFor(krokiP, d)) if (past ? rnd() > .08 : NOW > { rano: '07:30', dzien: '13:30', wieczor: '22:00' }[x.pora]) push('care.done', { date: d, step: x.id, done: true }, d, { rano: '07:20', dzien: '13:25', wieczor: '21:50' }[x.pora]);
    for (const x of r.doses || []) { if (!past && x.time > NOW) continue; if (past && rnd() < .07) continue; push('setting', { key: doseKey(d, x), value: true }, d, x.time); }
    if (r.training?.length && (past ? rnd() > .05 : NOW > '18:15')) {
      const wk = Math.floor((Date.parse(d) - Date.parse(START)) / 6048e5), wszystkie = r.training.reduce((a, e) => a + (e.seriesToday || 0), 0);
      let ile = past ? 99 : NOW >= '19:35' ? 99 : Math.max(1, Math.round(wszystkie * ((+NOW.slice(0, 2) * 60 + +NOW.slice(3)) - 1095) / 80));
      r.training.forEach((ex, i) => { const q = spec(ex), czasem = / s/.test(q.reps), [a, b] = (q.reps.match(/\d+/g) || [10, 12]).map(Number), k0 = kgStart(ex), krok = k0 > 15 ? 2.5 : 1;
        for (let s = 1; s <= (ex.seriesToday || 0); s++) { if (ile-- <= 0) return; const kg = k0 ? Math.round((k0 + wk * (k0 > 35 ? 1.25 : .4)) / krok) * krok : null;
          push('train.set', { date: d, ex: ex.id, set: s, done: true, kg, reps: Math.max(a, Math.min(b || a, (b || a) - s + 1 + (wk + i) % 2)), rir: czasem ? null : 2 }, d, '18:40'); } });
      if (past) push('train.session', { date: d, minutes: 66 + Math.round(rnd() * 16) }, d, '19:36');
    }
  }
  for (const [by, t, plan, keep] of [[cfaByDay, 'cfa.done', CFA_PLAN_VERSION, .94], [mpwByDay, 'mpw.done', MPW_PLAN_VERSION, .93]])
    for (const [d, list] of Object.entries(by)) for (const b of list) {
      if (d > TODAY) continue; const kon = b.godz.slice(6, 11);
      if (d < TODAY ? d < addDays(TODAY, -6) || rnd() < keep : kon <= NOW) push(t, { block: b.nr, done: true, plan }, d, kon);
    }
  // Stany zapasów: policzone przedwczoraj na różną liczbę dni, potem zakupy w ostatni czwartek
  const licz = addDays(TODAY, -2), DNI = [34, 26, 12, 41, 19, 6, 28, 55, 15, 9, 23, 37];
  allItems().forEach((it, i) => { if (it.tracked === false) return; let dz = 0; for (let k = 0; k < 14; k++) dz += consumptionForDay(addDays(TODAY, k))[it.id] || 0; dz /= 14; if (!dz) return;
    const dni = it.shelfLife === 'short' ? [5.4, 2.6, 7.2, 3.4, 6.3][i % 5] : it.category === 'Suplementy' ? [46, 24, 60, 14, 33][i % 5] : DNI[i % DNI.length], q = dz * dni, z = q > 20 ? 5 : 1;
    push('inv.count', { prod: it.id, qty: Math.max(z, Math.round(q / z) * z), date: licz }, licz, '20:00'); });
  [['Wartość pieniądza w czasie', 'Błąd rachunkowy', 'QM'], ['Duration i wypukłość', 'Pomylony wzór', 'FI'], ['Standard III(C)', 'Zła interpretacja', 'ETH']].forEach(([temat, blad, dzial], i) => push('cfa.err.put', { id: `e${i}`, data: { data: addDays(TODAY, -i * 3 - 1), dzial, temat, rodzaj: ['obliczenie', 'wiedza', 'interpretacja'][i], regula: 'Wpis przykładowy' } }, addDays(TODAY, -i * 3 - 1)));
  [['Terminy raportu bieżącego', 'Zły termin', 'Prawo'], ['Cena teoretyczna prawa poboru', 'Błąd rachunkowy', 'Obliczenia']].forEach(([temat, blad, dzial], i) => push('mpw.err.put', { id: `m${i}`, data: { data: addDays(TODAY, -i * 4 - 1), dzial, temat, rodzaj: ['wiedza', 'obliczenie'][i], regula: 'Wpis przykładowy' } }, addDays(TODAY, -i * 4 - 1)));
  if (NOW > '08:00') [0, 1].forEach(i => push('prep.step', { date: TODAY, card: 'k3', idx: 100 + i, done: true }, TODAY, '07:40'));
  return ev;
}

export function magazyn() {
  let baza = [], moje = [], n = 0; const m = { state: null, chwila: null };
  m.ustaw = (date, hhmm) => { m.chwila = [date, hhmm]; baza = przyklad(date, hhmm); m.state = reduce([...baza, ...moje]); };
  const teraz = () => `${m.chwila[0]}T${m.chwila[1]}:00`;
  m.record = (t, d) => { n++; moje.push({ id: `m:${n}`, hlc: `${4e12 + n}:0000:${DEV}`, dev: DEV, t, d, at: teraz(), v: 1 }); m.state = reduce([...baza, ...moje]); };
  m.recordMany = l => { l.forEach(([t, d]) => { n++; moje.push({ id: `m:${n}`, hlc: `${4e12 + n}:0000:${DEV}`, dev: DEV, t, d, at: teraz(), v: 1 }); }); m.state = reduce([...baza, ...moje]); };
  m.wyczysc = () => { moje = []; m.ustaw(...m.chwila); };
  Object.defineProperty(m, 'zmiany', { get: () => moje.length });
  Object.defineProperty(m, 'events', { get: () => [...baza, ...moje] });
  return m;
}
