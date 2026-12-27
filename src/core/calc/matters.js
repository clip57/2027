// D-134: Sprawy i zegary planu. Sprawy — własne terminy użytkownika (`setting` `sprawa:<id>`), zegary — terminy liczone od startu planu i terminy egzaminów
// (`setting` `zegar:<id>`: true albo data wykonania). Bez nowych typów zdarzeń; zegary są opisane tylko tym, co mówi plan albo urząd.
import { SRC } from '../data.js';
import { TRAIN_START, resolveDay, thesisInfo } from '../resolver.js';
import { addDays, diffDays, isValidDay } from '../dates.js';
import { dayPoints } from './day-points.js';
import { toMin } from './now.js';
import { lastGirths } from './body.js';

/** @typedef {{ id: string, own: boolean, from: string, date: string, time: string|null, min: number, title: string, brief?: string, note: string, href: string|null, act?: string, optional?: boolean, done: boolean, key: string, mark: any }} Matter */
export const OWN = 'sprawa:', CLOCK = 'zegar:';
const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

/** Własne sprawy z dziennika (także zrobione). @returns {Matter[]} */
export function ownMatters(s) {
  return Object.entries(s || {}).filter(([k, v]) => k.startsWith(OWN) && v && typeof v === 'object' && v.text && isValidDay(v.date)).map(([key, v]) => ({ id: key.slice(OWN.length), own: true, from: v.date, date: v.date,
    time: isTime(v.time) ? v.time : null, min: v.min > 0 ? v.min : 60, title: String(v.text), note: v.note ? String(v.note) : '', href: null, done: v.done === true, key, mark: { ...v, done: v.done !== true } }));
}

const EXAMS = ['2027-03-20', '2027-05-13'];   // terminy niżej dotyczą tylko tych dat egzaminów
/** Zegary planu. @returns {Matter[]} */
export function clocks(s, today) {
  const S = TRAIN_START, out = /** @type {Matter[]} */ ([]), val = id => s?.[CLOCK + id];
  /** @param {string} id @param {string} from @param {string} date @param {string} title @param {string} note @param {any} [o] */
  const put = (id, from, date, title, note, o = {}) => out.push({ id, own: false, from, date, time: null, min: 0, title, note, href: null, done: val(id) === true, key: CLOCK + id, mark: val(id) !== true, ...o });
  put('rir3', addDays(S, 13), addDays(S, 19), 'Kalibracja skali RIR, tydzień 3', 'Jedna seria do upadku, tylko izolacja górnej części ciała. Nieobowiązkowe.', { optional: true, href: '#/rekompozycja?s=s19' });
  put('rdl', addDays(S, 28), addDays(S, 41), 'Martwy ciąg rumuński: 8–10 powtórzeń, RIR 2–3', 'Plan zmienia zakres po 4 tygodniach.', { href: '#/trening' });
  put('rir8', addDays(S, 48), addDays(S, 54), 'Kalibracja skali RIR, tydzień 8', 'Jedna seria do upadku, tylko izolacja górnej części ciała. Nieobowiązkowe.', { optional: true, href: '#/rekompozycja?s=s19' });
  for (const f of SRC.phases.phases) if (f.phase > 0) put(`tempo${f.phase}`, addDays(f.from, 14), addDays(f.from, 20), `Dwa tygodnie Fazy ${f.phase}: sprawdź tempo masy`, 'Plan: tempo szybsze niż −0,5% tygodniowo oznacza +150–250 kcal.', { href: '#/dzis?v=pomiary' });
  put('mela', addDays(S, 49), addDays(S, 56), 'Melatonina: mija 8 tygodni', 'Opis planu: „przez 4–8 tygodni, potem odstaw”. Harmonogram dawek ma ją dalej. Zapytaj lekarza albo farmaceutę.', { brief: 'Preparat na 4–8 tygodni: mija ósmy tydzień', href: '#/suplementy' });
  put('d3', addDays(S, 70), addDays(S, 84), 'Witamina D3: badanie kontrolne', 'Plan przewiduje kontrolę po 10–12 tygodniach.', { brief: 'Badanie kontrolne po 10–12 tygodniach suplementacji', href: '#/rekompozycja?s=s6' });
  // Powtarzalne: następny termin liczony od ostatniego wykonania
  const b = isValidDay(val('bia')) ? val('bia') : null, g = lastGirths(s, today);
  put('bia', addDays(b || S, 42), addDays(b || S, 56), 'Pomiar BIA', 'Co 6–8 tygodni, to samo urządzenie: rano, na czczo, nigdy po saunie ani treningu.', { done: false, mark: today, href: '#/rekompozycja?s=s19' });
  put('obwody', addDays(g || S, 28), addDays(g || S, 34), 'Wszystkie obwody i zdjęcia sylwetki', 'Co 4 tygodnie. Obwody wpiszesz w Poranku, zdjęcia zostają w Zdjęciach.', { done: false, act: 'poranek' });
  if (SRC.mpw.exam === EXAMS[0]) put('mpw-oplata', '2027-01-04', '2027-03-05', 'Egzamin MPW: zgłoszenie i opłata 500 zł', 'Dowód wpłaty musi być w KNF 14 dni przed egzaminem. Datę i godzinę potwierdź w komunikacie KNF.', { href: 'https://www.knf.gov.pl' });
  if (SRC.cfa.exam === EXAMS[1]) {
    put('cfa-rejestracja', '2026-12-25', '2027-02-10', 'CFA Level I: rejestracja na maj', 'Ostatni dzień rejestracji. Przy płatności fakturą termin mija 1 stycznia.', { href: 'https://www.cfainstitute.org/programs/cfa-program/dates-fees' });
    put('cfa-termin', '2027-01-04', '2027-02-16', 'CFA Level I: wybór miejsca i godziny', 'Ostatni dzień na wybór terminu egzaminu. Bez niego opłata przepada.', { href: 'https://www.cfainstitute.org/programs/cfa-program/dates-fees' });
  }
  for (const x of thesisInfo().deadlines) put(`praca-${x.id}`, addDays(x.date, -14), x.date, x.text, '', { href: '#/praca' });   // D-136: terminy złożenia obu prac
  return out;
}

const order = (a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : (a.time || '99').localeCompare(b.time || '99'));
/** Wszystko w grupach: po terminie, teraz (okno trwa albo dziś), później, zrobione. Nieobowiązkowy zegar po terminie znika. */
export function board(s, today) {
  const all = [...ownMatters(s), ...clocks(s, today)].sort(order), open = all.filter(x => !x.done && !(x.optional && x.date < today));
  return { late: open.filter(x => x.date < today), now: open.filter(x => x.date >= today && x.from <= today), later: open.filter(x => x.from > today), done: all.filter(x => x.done).reverse() };
}
/** Do karty w „Dziś”: po terminie, trwające i własne z najbliższych 7 dni. */
export function near(s, today) { const b = board(s, today); return [...b.late, ...[...b.now, ...b.later.filter(x => x.own && diffDays(today, x.date) <= 7)].sort(order)]; }

const BUSY = new Set(['mpw', 'cfa', 'thesis', 'studies', 'exam', 'train', 'work']);
/** Punkty planu, z którymi zachodzi sprawa o danej godzinie. @returns {import('./day-points.js').DayPoint[]} */
export function clash(date, time, min = 60) {
  const r = isValidDay(date) && isTime(time) ? resolveDay(date) : null; if (!r || r.outside) return [];
  const a = toMin(time), z = a + (min || 60);
  return dayPoints(r).filter(p => BUSY.has(p.kind) && p.m0 < z && p.m1 > a);
}
