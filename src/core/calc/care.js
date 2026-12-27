// Pielęgnacja (D-094): harmonogram kroków z definicji użytkownika (zdarzenia `care.def`) i odhaczeń (`care.done`).
// Treść planu (kroki, produkty) pochodzi wyłącznie z danych użytkownika — w repozytorium jest tylko ta logika (D-035).
// Tylko odczyt, bez DOM — testy w tests/unit/care.test.mjs.
//
// Krok:    { id, kind: 'step', pora: 'rano'|'dzien'|'wieczor', group, order, text, product?, note?, warn?, wait? (min),
//            days? [1–7, pn = 1], from?, until? (RRRR-MM-DD, włącznie), asNeeded? (doraźnie — bez liczenia postępu), slot? (id slotu planu dnia),
//            remind? (GG:MM — alarm w pliku .ics, `careEvents` w core/ics.js; D-137),
//            cycle? { on, off } — cykl dni liczony od `from` (np. 3 dni kroku, 1 dzień przerwy; D-097) }
// Produkt: { id, kind: 'product', name, area, status?: 'uzywany'|'zapas'|'skonczony', opened?, note?, order? }
import { weekday, addDays, shortDate, diffDays } from '../dates.js';
import { SRC } from '../data.js';

// D-121: plan od Dnia zero (`phases.start` = `phases.zero`, 23.11.2026) — w Dniu zero tylko kroki wieczorne; dni sprzed startu planu bez kroków (ukryte)
const START = SRC.phases.start, ZERO = /** @type {any} */ (SRC.phases).zero || null;

export const PORY = [
  { id: 'rano', label: 'Rano', icon: 'sun' },
  { id: 'dzien', label: 'W ciągu dnia', icon: 'sun-medium' },
  { id: 'wieczor', label: 'Wieczór', icon: 'moon' },
];
export const AREAS = [
  ['twarz', 'Twarz'], ['wlosy', 'Włosy'], ['cialo', 'Ciało'], ['jama', 'Jama ustna'], ['oczy', 'Oczy i nos'], ['detale', 'Pozostałe'],
];
export const STATUS = [['uzywany', 'W użyciu'], ['zapas', 'W zapasie'], ['skonczony', 'Skończony']];
export const DAY_SHORT = ['PN', 'WT', 'ŚR', 'CZW', 'PT', 'SOB', 'ND'];
const PORA_IDX = Object.fromEntries(PORY.map((p, i) => [p.id, i]));

// Definicje → model: kroki w kolejności pory i `order`, produkty wg `order` i nazwy
export function careModel(defs = []) {
  const steps = defs.filter(d => d.kind === 'step' && PORA_IDX[d.pora] != null)
    .sort((a, b) => PORA_IDX[a.pora] - PORA_IDX[b.pora] || (a.order ?? 0) - (b.order ?? 0) || String(a.id).localeCompare(String(b.id)));
  const products = defs.filter(d => d.kind === 'product')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name), 'pl'));
  return { steps, products, product: Object.fromEntries(products.map(p => [p.id, p])), empty: !steps.length && !products.length };
}

// Cykl (D-097): dzień kroku, gdy (dni od `from`) mod (on + off) < on; bez `from` albo z niepoprawnym cyklem — codziennie
const inCycle = (s, date) => {
  const c = s.cycle, on = Number(c?.on), off = Number(c?.off);
  if (!c || !s.from || !(on > 0) || !(off >= 0)) return true;
  const n = diffDays(s.from, date);
  return n >= 0 && n % (on + off) < on;
};
export const activeOn = (s, date) => date >= START && (date !== ZERO || s.pora === 'wieczor') && (!s.days?.length || s.days.includes(weekday(date))) && (!s.from || date >= s.from) && (!s.until || date <= s.until)
  && inCycle(s, date);
export const doneKey = (date, id) => `${date}|${id}`;
export const isDone = (done, date, id) => done?.[doneKey(date, id)] === true;

export function stepsFor(model, date) { return model.steps.filter(s => activeOn(s, date)); }

// Postęp dnia: doraźne kroki nie są liczone (są widoczne, można je odhaczyć)
export function progress(list, done, date) {
  const req = list.filter(s => !s.asNeeded);
  return { done: req.filter(s => isDone(done, date, s.id)).length, total: req.length };
}

// Pory dnia z grupami (kolejność grup = kolejność pierwszego kroku w porze)
export function byPora(list) {
  return PORY.map(p => {
    const steps = list.filter(s => s.pora === p.id), groups = [];
    for (const s of steps) {
      let g = groups.find(x => x.name === (s.group || ''));
      if (!g) groups.push(g = { name: s.group || '', steps: [] });
      g.steps.push(s);
    }
    return { ...p, steps, groups };
  }).filter(p => p.steps.length);
}

// Postęp kroków przypisanych do slotów planu dnia (Dziś — bez nazw produktów, jak dawki suplementów: D-041)
export function slotProgress(model, done, date) {
  const out = {};
  for (const s of stepsFor(model, date)) {
    if (!s.slot || s.asNeeded) continue;
    const o = (out[s.slot] ||= { done: 0, total: 0 });
    o.total++; if (isDone(done, date, s.id)) o.done++;
  }
  return out;
}

// Definicje slotów planu dnia, do których można przypiąć krok: szablon, warianty dnia (czwartek, niedziela z basenem…) i układ dni
// z blokiem M — każdy identyfikator z godziną (`from`) i nazwą (`title_src`); `dayTemplate` = SRC.dayTemplate
export const slotDefs = dayTemplate => [...dayTemplate.slots, ...Object.values(dayTemplate.variants || {}).flatMap(v => v.slots),
  ...['home', 'wash'].map(k => dayTemplate.mTraining?.[k]), dayTemplate.careHours?.morning].filter(Boolean);

// Postęp kroków na slotach konkretnego dnia (D-111): krok przypięty do slotu, którego tego dnia nie ma (inny wariant dnia — np. niedziela
// świąteczna bez „basenu”: slot.2015n → zwykły slot 20:15), trafia do slotu dnia obejmującego godzinę przypiętego slotu, a gdy żaden jej
// nie obejmuje — do ostatniego wcześniejszego. Slot spoza definicji (usunięty z planu) — bez znacznika, jak dotąd.
const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const covers = (s, m) => { const f = toMin(s.from), t = toMin(s.to); return t > f ? m >= f && m < t : t < f && (m >= f || m < t); };
export function placeSlotProgress(prog, daySlots, defs) {
  const ids = new Set(daySlots.map(s => s.id)), at = new Map(), out = {};
  for (const d of defs) if (!at.has(d.id)) at.set(d.id, d.from);
  const put = (id, p) => { const o = (out[id] ||= { done: 0, total: 0 }); o.done += p.done; o.total += p.total; };
  for (const [id, p] of Object.entries(prog)) {
    if (ids.has(id)) { put(id, p); continue; }
    if (!at.has(id)) continue;
    const m = toMin(at.get(id));
    const host = daySlots.find(s => covers(s, m)) || daySlots.filter(s => toMin(s.from) <= m).at(-1);
    if (host) put(host.id, p);
  }
  return out;
}

// Opis reguły kroku: „codziennie”, „PN, ŚR”, „doraźnie”, z okresem („do 11.10”, „od 12.10”)
const cycleText = c => `cykl: ${c.on} ${c.on === 1 ? 'dzień' : 'dni'} tak, ${c.off} ${c.off === 1 ? 'dzień' : 'dni'} przerwy`;
export function ruleText(s) {
  const days = s.cycle?.on > 0 ? cycleText(s.cycle)
    : !s.days?.length || s.days.length === 7 ? 'codziennie' : [...s.days].sort((a, b) => a - b).map(d => DAY_SHORT[d - 1]).join(', ');
  const period = [s.from && `od ${shortDate(s.from)}`, s.until && `do ${shortDate(s.until)}`].filter(Boolean).join(' ');
  return [s.asNeeded ? 'doraźnie' : days, period].filter(Boolean).join(' · ');
}

// Produkt: w których krokach i kiedy jest używany
export function productUse(model, pid) {
  return model.steps.filter(s => s.product === pid).map(s => ({ step: s, pora: PORY[PORA_IDX[s.pora]].label, rule: ruleText(s) }));
}

// Tydzień od poniedziałku: postęp każdego dnia i kroki, które nie są codzienne (rotacje, szampony, raz w tygodniu)
export function weekGrid(model, done, monday) {
  return [...Array(7)].map((_, i) => {
    const date = addDays(monday, i), list = stepsFor(model, date);
    return { date, ...progress(list, done, date), special: list.filter(s => !s.asNeeded && ((s.days?.length && s.days.length < 7) || s.cycle)) };
  });
}

// Zmiany w planie w najbliższych dniach (koniec lub początek kroku z okresem) — do „Wymaga uwagi”
export function upcomingChanges(model, today, horizon = 14) {
  const end = addDays(today, horizon), out = [];
  for (const s of model.steps) {
    if (s.until && s.until >= today && s.until < end) out.push({ date: addDays(s.until, 1), step: s, kind: 'koniec' });
    if (s.from && s.from > today && s.from <= end) out.push({ date: s.from, step: s, kind: 'start' });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// Sloty planu dnia do przypięcia kroku (B9, audyt 23.10.2026): każdy identyfikator raz, godzina i nazwa z definicji w szablonie; slot, który
// nie występuje w większości dni (warianty dnia: czwartek, niedziela z basenem, dni z blokiem M), z opisem dni wyliczonym z kalendarza planu —
// dni tygodnia i okres (wcześniej opis zgadywany z końcówki identyfikatora: sloty czwartkowe „(sobota)”, część pozycji powtórzona).
// `dates` — dni planu, `templateOf(date)` — sloty szablonu tego dnia, `defs` — definicje slotów (`id`, `from`, `title_src`). Wynik: [[id, etykieta]].
const WD = ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'];
export function slotOptions(dates, templateOf, defs) {
  const def = new Map();
  for (const s of defs) if (!def.has(s.id)) def.set(s.id, s);
  const used = new Map();
  for (const d of dates) for (const s of templateOf(d)) {
    const p = s.id.split('.');   // „slot.1745.1” — druga część slotu przyciętego wokół bloku (okno „Wolne”) — ten sam slot co „slot.1745”
    const id = p.length > 2 && /^\d+$/.test(p[p.length - 1]) ? p.slice(0, -1).join('.') : s.id;
    if (!def.has(id)) continue;
    const l = used.get(id) || used.set(id, []).get(id);
    if (l[l.length - 1] !== d) l.push(d);
  }
  const perWd = {};
  for (const d of dates) perWd[weekday(d)] = (perWd[weekday(d)] || 0) + 1;
  return [...used].map(([id, days]) => {
    const s = def.get(id), wds = [...new Set(days.map(weekday))].sort((a, b) => a - b);
    const every = wds.reduce((n, w) => n + perWd[w], 0) === days.length;   // każdy taki dzień tygodnia w planie
    const period = days.length === 1 ? shortDate(days[0]) : `${shortDate(days[0])}–${shortDate(days[days.length - 1])}`;
    const hint = days.length >= dates.length * 0.6 ? '' : ` (${wds.map(w => WD[w - 1]).join(', ')}${every ? '' : `, ${period}`})`;
    return { id, from: s.from, label: `${s.from} · ${s.title_src}${hint}` };
  }).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0)).map(x => [x.id, x.label]);
}

// Plik importu planu (format `2027-care`) — tworzony poza repozytorium z dokumentu użytkownika
export const isCarePlan = o => !!o && o.format === '2027-care' && Array.isArray(o.steps) && Array.isArray(o.products);
export function careDefsFromPlan(o) {
  const defs = [];
  for (const p of o.products) { const { id, ...data } = p; defs.push({ id, kind: 'product', data }); }
  for (const s of o.steps) { const { id, ...data } = s; defs.push({ id, kind: 'step', data }); }
  return defs;
}

/**
 * D-139: import planu jako całość — co zapisać i co pokazać przed zatwierdzeniem. Krok, którego nie ma w pliku, kończy się wczoraj (historia zostaje),
 * a zaplanowany na później znika; produkt spoza pliku jest „skończony”. Lista pusta w pliku niczego nie kończy.
 * @param {any} o plik planu @param {any[]} defs bieżące definicje (`state.careDefs`) @param {string} day dzień importu
 */
export function carePlanImport(o, defs, day) {
  const file = careDefsFromPlan(o), inFile = new Set(file.map(d => `${d.kind}|${d.id}`)), prev = addDays(day, -1), closing = [];
  const info = { added: 0, ended: /** @type {string[]} */ ([]), dropped: /** @type {string[]} */ ([]), finished: /** @type {string[]} */ ([]) };
  const has = new Set(defs.map(d => `${d.kind}|${d.id}`));
  info.added = file.filter(d => !has.has(`${d.kind}|${d.id}`)).length;
  for (const { id, kind, ...data } of defs) {
    if (inFile.has(`${kind}|${id}`) || !file.some(d => d.kind === kind)) continue;
    if (kind === 'product') { if (data.status !== 'skonczony') { info.finished.push(data.name); closing.push({ id, kind, data: { ...data, status: 'skonczony' } }); } }
    else if (data.until && data.until < day) continue;
    else if (data.from && data.from >= day) { info.dropped.push(data.text); closing.push({ id, kind, data: {}, deleted: true }); }
    else { info.ended.push(data.text); closing.push({ id, kind, data: { ...data, until: prev } }); }
  }
  return { defs: [...file, ...closing], info };
}
