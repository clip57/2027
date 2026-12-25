// D-134: Poranek — masa, ciśnienie, sen i obwody. Bez nowych typów zdarzeń: `setting` z kluczem `body.<pole>:RRRR-MM-DD` (jeden klucz na pole i dzień,
// więc wpisy z dwóch urządzeń się nie nadpisują); null — wartość usunięta. Progi wyłącznie z planu rekompozycji (sekcje 2, 3, 18–20).
import { addDays, diffDays } from '../dates.js';
import { toMin } from './now.js';

export const GIRTHS = /** @type {[string, string][]} */ ([['talia', 'Talia'], ['pas', 'Pas'], ['biodra', 'Biodra'], ['klatka', 'Klatka'], ['biceps', 'Biceps'], ['udo', 'Udo'], ['przedramie', 'Przedramię'], ['lydka', 'Łydka'], ['szyja', 'Szyja']]);
const WEEKLY = ['talia', 'pas'];
export const HEIGHT_KEY = 'body.height';
export const TEMPO = Object.freeze({ slow: -.3, fast: -.5 });   // % masy tygodniowo (sekcja 2)
export const SLEEP_MIN = 390;                                    // 6,5 h (sekcja 18)
export const PLAN_SLEEP = Object.freeze({ bed: '23:00', up: '07:00' });
export const DECIDE_DAYS = 21;                                   // „min. 3 tygodnie” danych
const MIN_DAYS = 3;                                              // średnia z 7 dni dopiero od trzech pomiarów

export const bodyKey = (field, date) => `body.${field}:${date}`;
export const bodyOf = (settings, field, date) => settings?.[bodyKey(field, date)] ?? null;
/** Wszystkie wpisy pola od najstarszego. @returns {{ date: string, v: any }[]} */
export function series(settings, field) {
  const p = `body.${field}:`;
  return Object.keys(settings || {}).filter(k => k.startsWith(p) && settings[k] != null).map(k => ({ date: k.slice(p.length), v: settings[k] })).sort((a, b) => (a.date < b.date ? -1 : 1));
}
/** Czy są jakiekolwiek pomiary (treść wrażliwa w pliku synchronizacji — D-135). */
export const hasBody = s => Object.keys(s || {}).some(k => k.startsWith('body.') && s[k] != null);
/** Wpis dnia. */
export const dayBody = (s, date) => ({ kg: bodyOf(s, 'kg', date), sys: bodyOf(s, 'sys', date), dia: bodyOf(s, 'dia', date), bed: bodyOf(s, 'bed', date), up: bodyOf(s, 'up', date) });

/** Średnia masy z 7 dni kończących się `date`. @returns {{ v: number, n: number } | null} */
export function mean7(s, date) {
  const l = [...Array(7)].map((_, i) => bodyOf(s, 'kg', addDays(date, -i))).filter(v => v != null);
  return l.length < MIN_DAYS ? null : { v: l.reduce((a, b) => a + b, 0) / l.length, n: l.length };
}
/** Tempo: średnia z 7 dni wobec średniej sprzed tygodnia. @returns {{ kg: number, pct: number, code: 'in'|'fast'|'slow'|'flat'|'up' } | null} */
export function tempo(s, date) {
  const b = mean7(s, date), a = mean7(s, addDays(date, -7));
  if (!a || !b) return null;
  const kg = b.v - a.v, pct = Math.round(kg / a.v * 1000) / 10 || 0;
  return { kg, pct, code: pct < TEMPO.fast ? 'fast' : pct <= TEMPO.slow ? 'in' : pct < -.1 ? 'slow' : pct <= .1 ? 'flat' : 'up' };
}
/** Od ilu dni są pomiary masy; przed upływem trzech tygodni plan nie pozwala na decyzje. */
export const dataDays = (s, date) => { const f = series(s, 'kg').find(x => x.date <= date); return f ? diffDays(f.date, date) + 1 : 0; };

/** Długość snu w minutach (przez północ). */
export const sleepMin = (bed, up) => (bed && up ? (toMin(up) - toMin(bed) + 1440) % 1440 : null);
/** Zaśnięcie w oknie 23:00 ± 30 min. */
export const inWindow = bed => { const m = toMin(bed); return m >= 1350 && m <= 1410; };
export function nights(s, date) {
  const l = [...Array(7)].map((_, i) => bodyOf(s, 'bed', addDays(date, -i))).filter(Boolean);
  return { n: l.length, ok: l.filter(inWindow).length };
}

const lastOf = (s, fields, before) => fields.map(f => series(s, f).filter(x => x.date <= before).at(-1)?.date).filter(Boolean).sort().at(-1) || null;
/** Ostatni pełniejszy pomiar obwodów (inne niż cotygodniowa talia i pas). */
export const lastGirths = (s, date) => lastOf(s, GIRTHS.map(x => x[0]).filter(f => !WEEKLY.includes(f)), date);
/** Które obwody wypadają dziś: talia i pas co 7 dni, wszystkie co 28 dni; dzień z wpisem nie prosi ponownie. */
export function girthsDue(s, date) {
  const w = lastOf(s, WEEKLY, date), a = lastGirths(s, date);
  return { all: !a || diffDays(a, date) >= 28, waist: !w || diffDays(w, date) >= 7 };
}
/** Talia / wzrost — główne kryterium planu; wzrost wpisuje użytkownik. */
export function whtr(s, date) { const t = series(s, 'talia').filter(x => x.date <= date).at(-1), w = s?.[HEIGHT_KEY]; return t && w ? { v: t.v / w, date: t.date } : null; }

const LIMIT = { kg: [30, 250, 'Waga', 'kg'], sys: [60, 260, 'Ciśnienie skurczowe', 'mmHg'], dia: [30, 160, 'Ciśnienie rozkurczowe', 'mmHg'] };
/** Kontrola wpisu; pierwszy błąd albo null. @param {Record<string, any>} v wartości pól (null — puste, NaN — nieczytelne) @returns {{ field: string, text: string } | null} */
export function check(v) {
  const range = (f, [a, z, name, unit]) => (v[f] != null && !(v[f] >= a && v[f] <= z) ? { field: f, text: `${name}: podaj liczbę od ${a} do ${z} ${unit}.` } : null);
  for (const f of ['kg', 'sys', 'dia']) { const e = range(f, LIMIT[f]); if (e) return e; }
  for (const [f, name] of GIRTHS) { const e = range(f, [10, 250, name, 'cm']); if (e) return e; }
  const h = range('height', [100, 250, 'Wzrost', 'cm']); if (h) return h;
  if ((v.sys == null) !== (v.dia == null)) return { field: v.sys == null ? 'sys' : 'dia', text: 'Ciśnienie: podaj obie wartości.' };
  if (v.sys != null && v.sys <= v.dia) return { field: 'sys', text: 'Ciśnienie: pierwsza wartość powinna być większa od drugiej.' };
  if (!v.bed !== !v.up) return { field: v.bed ? 'up' : 'bed', text: 'Sen: podaj godzinę zaśnięcia i pobudki.' };
  return null;
}
/** Zdarzenia tylko dla pól, które się zmieniły. */
export function bodyEvents(s, date, v) {
  return Object.entries(v).map(([f, x]) => [f === 'height' ? HEIGHT_KEY : bodyKey(f, date), x === '' ? null : x]).filter(([k, x]) => (s?.[k] ?? null) !== (x ?? null)).map(([key, value]) => /** @type {[any, any]} */ (['setting', { key, value: value ?? null }]));
}
