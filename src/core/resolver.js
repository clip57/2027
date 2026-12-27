// Resolver dnia: data -> kompletny opis dnia. Jedyne miejsce, w którym łączą się
// kalendarz faz (D-017), typ dnia (D-018), dieta, suplementy (D-001), trening, CFA i szablon godzin (D-004).
import { SRC, plan, cfaByDay, mpwByDay } from './data.js';
import { weekday, dayName, isValidDay } from './dates.js';

const CFA_FIRST = SRC.cfa.D.stat.start, CFA_LAST = SRC.cfa.D.stat.end;
const NIGHT_RECALL = new Set((SRC.cfa.D.nightRecall || []).map(r => r.data));   // D-101: dni sesji recall 22:00 z planu CFA
// D-116: plan z listą `nightRecall` (także pustą) wyznacza recall sam — plan CFA Level I 2027 nie ma sesji recall 22:00
const RECALL_FROM_PLAN = Array.isArray(SRC.cfa.D.nightRecall);
// Szablon dnia mocka (D-019: sesje S1/S2 w slotach A–E) — tylko w planach z blokami mocka oznaczonymi S1/S2; D-116: plan 2027 ma zwykłe litery (`mockSessions: false`)
const MOCKS = new Set(SRC.cfa.D.mockSessions === false ? [] : SRC.cfa.D.mockCFA);
// Plan MPW (D-095; v8 — D-096): 16.11.2026–20.03.2027 — bloki A–C 15:30–18:23 nie zmieniają szablonu godzin (osobna karta w „Dziś”);
// bloki P1–P7 (powtórka całości, 8:00–15:23 w wybrane weekendy) zajmują sloty A–G o tych samych godzinach; w czwartki od 07.01
// (D-097) bloki A–C są 30 min później i mają własne sloty wariantu „czwartek_st” (`mpwSlot`)
// D-123: plan MPW 2027 (20.12.2026–19.03.2027) — bloki wg godzin z planu; litera P to zwykły blok (czwartek 16:00); powtórka całości P1–P7 (plan v8)
// rozpoznawana po numerze litery (`isRev`)
const MPW_FIRST = SRC.mpw.D.stat.start, MPW_LAST = SRC.mpw.D.stat.end, SIMS = new Set(SRC.mpw.D.mockCFA);
const isRev = b => /^P\d+$/.test(b.blok);
const mpwSlotBlocks = date => (mpwByDay[date] || []).filter(isRev);
// Weekendowe bloki 8:00–15:23 (D-096): studia, rozmowa, praca magisterska, święta, egzamin MPW — sloty A–G
export const dayBlocks = date => SRC.week.blocks?.[date] || null;
const BLOCKS_END = '15:23';
// D-116: wydarzenia weekendu o stałym terminie (zajęcia, egzamin) mają pierwszeństwo przed blokami nauki w slocie; praca magisterska, rozmowa i święta — nie
const FIXED = new Set(['studia', 'egzamin']);
const MEAL_NAMES = { breakfast: 'Śniadanie', lunch: 'Lunch', snack: 'Przekąska', post: 'Posiłek potreningowy',
  dinner: 'Obiad', supper: 'Kolacja', drinks: 'Napoje' };

// Plan (D-088, D-103c): kalendarz, dieta, trening i realny początek planu — daty z `phases.json` (`start`, `end`; obecnie 23.11.2026–31.12.2027 — D-117, D-121; plan CFA ma własny zakres — `cfa.json`, 20.11.2026–12.05.2027). Dni
// wcześniejsze i późniejsze są poza planem — bez treningu, dawek, bloków i zużycia w Zapasach. D-121: plan od Dnia zero 23.11.2026 (dni wcześniejsze ukryte).
// Zdarzenia z dni poza planem zostają w dzienniku (eksport, synchronizacja, analiza) — pomijają je tylko widoki i obliczenia planu.
export const PLAN_START = SRC.phases.start;
export const PLAN_END = SRC.phases.end || '9999-12-31';
export const DAY_ZERO = /** @type {any} */ (SRC.phases).zero || null;   // D-121: Dzień zero 23.11.2026 = pierwszy dzień planu (`phases.zero`)
// D-100…D-103c: realny początek planu, start diety i treningów — z `phases.json` (`realStart`, `dietStart`, `trainStart`; D-121: 24.11.2026 — dzień po Dniu zero).
// Flaga `noDiet` (dni planu przed startem diety) przy starcie diety = starcie planu nie występuje
export const PLAN_REAL_START = SRC.phases.realStart || PLAN_START;
export const DIET_START = SRC.phases.dietStart || PLAN_START;
export const TRAIN_START = SRC.phases.trainStart || PLAN_START;
export const inPlan = date => date >= PLAN_START && date <= PLAN_END;
// D-123, D-136: pisanie pracy magisterskiej i pracy dyplomowej (`week.thesis`: dni, godziny bloków wg dnia tygodnia, praca i etap od danego bloku — `stages`). Sloty nauki o godzinie bloku dostają tytuł pisania, blok bez slotu (21:00) — własny slot jak blok MPW; bez odhaczeń.
const THESIS = /** @type {any} */ (SRC.week).thesis || null;
const THESIS_DAYS = new Set(THESIS?.days || []);
// `dateTimes` — godziny dla konkretnej daty, w pozostałe dni — wg dnia tygodnia (`times`)
/** @param {string} date @returns {{ godz: string, part: string, stage: string }[]} */
export const thesisBlocks = date => (THESIS_DAYS.has(date) && inPlan(date)
  ? (THESIS.dateTimes?.[date] || THESIS.times[String(weekday(date))] || []).map(/** @param {string} godz */ godz => {
    const s = THESIS.stages.findLast(x => x.from <= `${date} ${godz.slice(0, 5)}`);
    return { godz, part: s.part, stage: s.text };
  }) : []);
/** Obie prace: nazwy, terminy złożenia. @returns {{ parts: Record<string, { title: string, short: string }>, deadlines: { id: string, date: string, part: string, text: string }[] }} */
export const thesisInfo = () => ({ parts: THESIS.parts, deadlines: THESIS.deadlines });
const thesisShort = l => `${THESIS.parts[l[0].part].short} · ${l.length} ${l.length === 1 ? 'blok' : l.length < 5 ? 'bloki' : 'bloków'}`;
export const isZero = date => date === DAY_ZERO;

export function phaseFor(date) {
  let ph = null;
  for (const p of SRC.phases.phases) if (date >= p.from) ph = p.phase;
  return ph; // null = przed Fazą 0 (fazy z `phases.json`; D-121: Faza 0 od 24.11.2026, Faza 1 od 07.12, Faza 2 od 11.01.2027)
}

// Dzień z blokiem J (plan CFA v14, D-099: 21:00–21:53 w dni poza pt i sob) — wieczór układany inaczej (kolacja przed blokiem).
export const hasJ = date => (cfaByDay[date] || []).some(b => b.blok === 'J');   // litera J planów sprzed D-123 (21:00); w aplikacji wieczór wg godziny — `block21`
// D-120: wieczór układany wg godziny bloku nauki (CFA albo MPW): blok o 21:00 → kolacja 20:50–21:00 (dawniej: dzień z blokiem J)
const startsAt = (date, t) => [...(cfaByDay[date] || []), ...(mpwByDay[date] || []), ...thesisBlocks(date)].some(b => b.godz.startsWith(t));
export const block21 = date => startsAt(date, '21:00');
// D-123: bloki układów D-101/D-103 rozpoznawane po godzinie, nie po literze (litery planów się zmieniają — w planie D-123 „L” to 14:30, „J” 13:30):
// „M” = blok CFA 19:40, „K” / „L” = bloki CFA 17:40 / 18:40 (L kończy się 19:33)
const cfaAt = (date, t) => (cfaByDay[date] || []).find(b => b.godz.startsWith(t));
const SUPPER_J = '20:50';   // kolacja 20:50–21:00 w dni z blokiem J (D-099); chondroityna idzie z kolacją
const POST_M = '19:15';     // posiłek potreningowy 19:15 (zamiast 20:15 / 19:30 w niedzielę) w dni treningowe z blokiem M (D-103)
// D-103: dzień TRENINGOWY z blokiem M 19:40–20:33 — trening 18:15–19:15, powrót do domu z posiłkiem 19:15–19:25, prysznic i mycie głowy 19:25–19:40, bez sauny.
// Czwartki (osobny wariant) i dni z blokami K/L (bez treningu — okno treningowe zajęte) nie należą do tej grupy.
export const mTrainDay = date => {
  if (!cfaAt(date, '19:40') || cfaAt(date, '17:40') || cfaAt(date, '18:40')) return false;
  const d = dayPlan(date);
  return !d.outside && d.dayType !== 'free' && !String(d.variant || '').startsWith('czwartek');
};
// Godzina dawki w danym dniu (D-099, D-103: kreatyna z posiłkiem potreningowym 19:15; D-103b: w niedzielę bez treningu — bez basenu — kreatyna 19:30 idzie z posiłkiem 20:15,
// bo w dni z blokami L/M slot na 19:30 nie niesie dawek i dawka znikała z widoku dnia)
export const doseTime = (time, date) => (dayPlan(date).doseTimes?.[time] ?? (time === '21:00' && block21(date) ? SUPPER_J
  : (time === '20:15' || time === '19:30') && mTrainDay(date) ? POST_M
    : time === '19:30' && dayPlan(date).dayType === 'free' ? '20:15' : time));

export function dosesFor(date) {
  if (!inPlan(date) || isZero(date)) return [];   // suplementacja od dnia 1 planu (D-088, D-097)
  const wd = weekday(date);
  const doses = SRC.supplements.doses.filter(d =>
    d.weekdays.includes(wd) && inValidity(d, date));
  const priv = PRIVATE_DOSES.filter(d => (!d.weekdays || d.weekdays.includes(wd)) && (!d.from || date >= d.from) && (!d.until || date <= d.until));
  return [...doses, ...priv].map(d => ({ ...d, time: doseTime(d.time, date) }));   // D-099, D-103, D-103b
}

// D-121: dawki z prywatnego pliku użytkownika (np. leki) — plik poza repozytorium, import w „Dane” → ustawienie `supp.private` (lista dawek).
// Każda dawka: { id, time GG:MM, name, label, from?, until? (RRRR-MM-DD, włącznie), weekdays? [1–7], note? }. Odhaczanie jak dawki planu
// (`supp.dose:…|<supp>`, supp = `priv.<id>`); bez zużycia w Zapasach i bez pozycji w katalogu. Treść dawek nigdy nie trafia do repozytorium.
export const PRIVATE_DOSES_KEY = 'supp.private';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^\d{2}:\d{2}$/;
const str = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
/** @param {any} d */
export const validPrivateDose = d => !!d && typeof d === 'object' && typeof d.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(d.id) && TIME_RE.test(d.time)
  && str(d.name, 120) && str(d.label, 60) && (d.from == null || DATE_RE.test(d.from)) && (d.until == null || DATE_RE.test(d.until))
  && (d.weekdays == null || (Array.isArray(d.weekdays) && d.weekdays.length > 0 && d.weekdays.every(w => Number.isInteger(w) && w >= 1 && w <= 7)))
  && (d.note == null || str(d.note, 200));
/** @type {any[]} */
let PRIVATE_DOSES = [];
/** Lista dawek prywatnych z ustawienia `supp.private` (wywołuje aplikacja przed każdym rysowaniem). @param {any} list */
export function setPrivateDoses(list) {
  PRIVATE_DOSES = (Array.isArray(list) ? list : []).filter(validPrivateDose).map(d => Object.freeze({ time: d.time, supp: `priv.${d.id}`, qty: 0, label: d.label,
    name: d.name, note: d.note || undefined, from: d.from, until: d.until, weekdays: d.weekdays, situation_src: 'Dawki z pliku prywatnego', src: 'private', private: true }));
}
export const privateDoses = () => PRIVATE_DOSES;
// Okres przyjmowania preparatów czasowych (D-015; `validity` w `supplements.json`, obecnie 18.10.2026–31.12.2027 — D-117). `from` i `until` opcjonalne
// (D-116: czwartkowe dawki 17:15 wracają od 19.03 bez daty końca).
export function inValidity(d, date) {
  return !d.validity || ((!d.validity.from || date >= d.validity.from) && (!d.validity.until || date <= d.validity.until));
}

// Plan dnia tygodnia (D-018) z wyjątkami dla konkretnych dat (`week.json` → `exceptions`; D-087, D-096, D-103, D-103b: np. 01–02.11 i 03–11.11 bez treningu,
// święta, czwartki od 07.01) — trening, sauna, dieta, recall.
export function dayPlan(date) {
  // eslint-disable-next-line no-restricted-syntax -- dayPlan() sama: tydzień bazowy + wyjątki dat
  const w = SRC.week.days[String(weekday(date))];
  // D-102, D-103b: plan CFA ma własny zakres (`nightRecall`) — recall CFA także w ewentualnych dniach sprzed startu planu, które są historią
  if (!inPlan(date)) return { ...w, dayType: 'free', session: null, sessionName: 'Poza planem', sauna: 0, recall: NIGHT_RECALL.has(date), variant: null,
    outside: true, after: date > PLAN_END, note: null, decision: 'D-088' };
  const x = SRC.week.exceptions?.[date];
  let d = x ? { ...w, ...x } : w;
  // D-101: sesje recall 22:00 wg harmonogramu CFA (`nightRecall`: codziennie poza 23.10 i 25.10) zamiast reguły „bez pt i sob”
  if (RECALL_FROM_PLAN && date >= CFA_FIRST && date <= CFA_LAST) d = { ...d, recall: NIGHT_RECALL.has(date) };
  // Dzień zero (D-097, D-121: 23.11.2026 — pierwszy dzień planu): bez diety, treningu, suplementów i zużycia w Zapasach; nauka i recall wg planu,
  // pielęgnacja tylko wieczorna (`calc/care.js`)
  if (isZero(date)) return { ...d, dayType: 'free', session: null, sessionName: 'Dzień zero', sauna: 0, diet: 'NT', variant: null, noDiet: true,
    zero: true, note: 'Dzień zero: bez diety, suplementów i treningu — nauka wg planu, pielęgnacja wieczorna (D-121)', decision: 'D-121' };
  return date < DIET_START ? { ...d, noDiet: true } : d;   // D-100: dni planu przed startem diety (przy starcie diety = start planu — nigdy)
}

// Szablon godzin dnia z wariantem dnia (poza dniem mocka): niedziela „basen” (D-094), czwartek „czwartek” — sauna i zakupy,
// od 07.01 „czwartek_st” — zakupy 15:30 i bloki MPW 30 min później (D-097). Soboty bez zakupów (plan CFA v12, D-097).
export const templateFor = (date, isMock = MOCKS.has(date)) => careHours(dayTemplateFor(date, isMock), date);

function dayTemplateFor(date, isMock) {
  const base = baseTemplate(date, isMock);
  if (mTrainDay(date)) return trainingBeforeM(block21(date) ? jEvening(base) : base, date);   // D-103: najpierw wieczór z J, potem układ z blokiem M
  const t = mycieBeforeM(base, date);
  return trimTrainWindow(block21(date) ? jEvening(t) : relaxBefore22(t, date), date);
}

// D-138: godziny pielęgnacji od 28.12.2026 (`careHours` w day_template.json) — rano gotowanie do 07:52 i druga część pielęgnacji, wieczorem mycie od 20:25
// (przed blokiem o 21:00 do 20:40, poza tym do 20:45; soboty z wieczorem przesuniętym przez symulację 20:40–20:55). Czas oddaje slot przed myciem albo gotowanie.
// Sloty zastępcze dostają identyfikatory szablonu, żeby kroki pielęgnacji trafiały tam wprost (niedziela bez basenu: mycie = `slot.2015n`).
function careHours(list, date) {
  const c = SRC.dayTemplate.careHours;
  if (!c || date < c.from || date > PLAN_END) return list;
  const late = list.some(s => s.id === c.late.slot), alias = { [c.late.slot]: 'slot.2035', 'slot.2045.v120': 'slot.2045', 'slot.2153.v120': 'slot.2145' };
  const out = list.flatMap(s => (s.id === 'slot.0715' ? [{ ...s, to: c.prepTo, decision: c.decision }, c.morning] : [late && alias[s.id] ? { ...s, id: alias[s.id] } : s]));
  const i = out.findIndex(s => s.id === 'slot.2035');
  if (i < 1 || out[i + 1]?.id !== 'slot.2045') return out;
  const from = late ? out[i].from : c.wash.from, to = late ? c.late.to : block21(date) ? c.wash.to21 : c.wash.to;
  out[i - 1] = { ...out[i - 1], to: from };
  out[i] = { ...out[i], id: weekday(date) === 7 ? 'slot.2015n' : 'slot.2035', from, to, decision: c.decision };
  out[i + 1] = { ...out[i + 1], from: to };
  return out;
}

function baseTemplate(date, isMock) {
  const name = dayPlan(date).variant;
  const v = !isMock && name && SRC.dayTemplate.variants?.[name];
  if (!v) return SRC.dayTemplate.slots;
  const out = [];
  for (const s of SRC.dayTemplate.slots) {
    if (s.id === v.replaces[0]) out.push(...v.slots);
    if (!v.replaces.includes(s.id)) out.push(s);
  }
  return out;
}

// Dni treningowe z blokiem M 19:40–20:33 (D-103, polecenie użytkownika 16.10.2026): trening skrócony do 18:15–19:15, potem „Powrót do domu” 19:15–19:25 z posiłkiem
// potreningowym o 19:15 (zamiast 20:15) i „Prysznic i mycie głowy” 19:25–19:40. Sauna, chłodzenie i dawne mycie głowy odpadają (nie mieszczą się przed blokiem M);
// przygotowywanie kolacji zaczyna się tuż po bloku M. Kroki z usuniętych slotów (prysznic, woda z sodem, przebranie) przechodzą do nowych slotów — poza opisem
// wychładzania po saunie. Układ w `day_template.json` → `mTraining`.
function trainingBeforeM(list, date) {
  const m = cfaAt(date, '19:40'), t = SRC.dayTemplate.mTraining;
  const a = list.findIndex(s => s.id.startsWith('slot.1815')), z = list.findIndex(s => s.id === 'slot.2045');   // trening … przygotowywanie kolacji
  if (!m || !t || a < 0 || z <= a) return list;
  const dropped = list.slice(a + 1, z), tasks = ids => dropped.filter(s => ids.includes(s.id)).flatMap(s => s.items.filter(i => i.kind === 'task'));
  const home = { ...t.home, items: [...t.home.items, ...tasks(['slot.2005']).filter(i => !/wychłodzen/i.test(i.text))] };   // woda z sodem, przebranie
  const wash = { ...t.wash, items: tasks(['slot.1935', 'slot.2015n']) };                                                      // prysznic (+ pielęgnacja po basenie)
  return [...list.slice(0, a), { ...list[a], to: t.trainTo, decision: 'D-103' }, home, wash,
    { ...list[z], from: m.godz.slice(6), decision: 'D-103' }, ...list.slice(z + 1)];
}

// Dni bez treningu z blokami po południu (D-103: 23.10, od D-101 także 03–11.11): okno treningowe („Wolne”) nie może pokrywać się z blokami K, L, M — sloty „train”
// są pomniejszane o czas bloków (bez tego karta „Teraz” pokazywała „Wolne” zamiast bloku). Sloty z treścią (czwartek) i dni treningowe bez zmian.
function trimTrainWindow(list, date) {
  if (dayPlan(date).dayType !== 'free' || dayPlan(date).outside) return list;   // dni poza planem (D-103c) zostają przy szablonie podstawowym
  const tpl = new Set(list.filter(s => s.role === 'cfa').map(s => `${s.from}–${s.to}`));   // D-123: blok w slocie szablonu rozpoznany po godzinie, nie po literze
  const cuts = [...(cfaByDay[date] || []), ...(mpwByDay[date] || [])].filter(b => !tpl.has(b.godz)).map(b => b.godz.split('–')).sort();
  if (!cuts.length) return list;
  return list.flatMap(s => {
    if (s.domain !== 'train') return [s];
    let parts = [[s.from, s.to]];
    for (const [cf, ct] of cuts) parts = parts.flatMap(([f, t]) => (t <= cf || f >= ct) ? [[f, t]] : [f < cf ? [f, cf] : null, t > ct ? [ct, t] : null].filter(Boolean));
    return parts.filter(([f, t]) => toMin(t) - toMin(f) >= 1).map(([f, t], i) => ({ ...s, id: i ? `${s.id}.${i}` : s.id, from: f, to: t }));
  });
}

// Dni z blokiem M 19:40–20:33 bez treningu (D-101: 22.10, 29.10 i 03–11.11; D-103b: także 17.10, 01.11 i 02.11): posiłek po saunie / potreningowy o 20:15 zostaje w trakcie bloku (decyzja użytkownika), a mycie głowy
// (`slot.2035`) jest skrócone i leży tuż przed blokiem M — między blokami L i M (19:33–19:40) albo, gdy nie ma bloku L, 19:30–19:40. Zwolnione 10 min dostaje slot
// z posiłkiem (powrót do domu), sąsiednie sloty „Wolne” (okno treningowe w dni bez treningu) są odpowiednio przycięte. Czwartki 22/29.10 mają to już w wariancie `czwartek_zl` (wariant `czwartek_k` dla 15.10 jest od D-103b nieużywany).
function mycieBeforeM(list, date) {
  const m = cfaAt(date, '19:40'), l = (cfaByDay[date] || []).find(b => b.godz.endsWith('19:33'));
  const i = list.findIndex(s => s.id === 'slot.2035');
  if (!m || i < 1 || list[i].from < '20:00' || dayPlan(date).outside) return list;   // brak bloku M, brak slotu mycia (niedziela z basenem), mycie już przed blokiem (czwartek_k) albo dzień poza planem (D-103c: 16–17.10 mają tylko bloki CFA)
  const to = m.godz.slice(0, 5), from = l ? l.godz.slice(6) : earlier(to);
  const out = [];
  for (const s of list) {
    if (s.id === 'slot.2035') continue;
    if (s.id === list[i - 1].id) out.push({ ...s, to: list[i].to, decision: 'D-101' });   // posiłek (powrót do domu) przejmuje zwolniony czas po myciu
    else if (s.domain === 'train' && s.from < to && s.to > from) {                        // okno treningowe (w dni bez treningu — „Wolne”) przycięte wokół mycia
      if (s.from >= from && s.to <= to) continue;
      out.push({ ...s, from: s.from < from ? s.from : to, to: s.to > to ? s.to : from });
    } else out.push(s);
  }
  const at = out.findIndex(s => s.from >= to);   // mycie przed pierwszym slotem zaczynającym się nie wcześniej niż blok M
  out.splice(at < 0 ? out.length : at, 0, { ...list[i], from, to, decision: 'D-101' });
  return out;
}

// Wieczór w dni z blokiem J 21:00–21:53 (D-099, polecenie użytkownika 08.10.2026): slot z posiłkiem potreningowym („Powrót do domu” — w czwartek „Zakupy”,
// w niedzielę „Powrót do domu” po basenie) skrócony o 10 min (20:15–20:25), kolejne sloty o 10 min wcześniej, kolacja (z chondroityną) 20:50–21:00,
// „Przygotowywanie posiłków, melisy i wieczorna pielęgnacja” 21:53–22:00. Inne dni bez zmian.
const toMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const fromMin = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const earlier = (t, n = 10) => fromMin(toMin(t) - n);
function jEvening(list) {
  const post = list.findIndex(s => s.items.some(i => i.kind === 'meal' && i.meal === 'post'));
  const sup = list.findIndex(s => s.id === 'slot.2100'), tail = list.findIndex(s => s.id === 'slot.2145');
  if (post < 0 || sup <= post || tail <= sup) return list;
  // D-120: niedziela z basenem — 10 min oddaje „Relaks” po powrocie (posiłek po basenie bez zmian), nie slot z posiłkiem
  const donor = list[post + 1]?.id === 'slot.1945n' ? post + 1 : post;
  return list.map((s, i) => {
    if (i === donor) return { ...s, to: earlier(s.to), decision: 'D-099' };
    if (i > donor && i < sup) return { ...s, from: earlier(s.from), to: earlier(s.to), decision: 'D-099' };
    if (i === sup) return { ...s, from: SUPPER_J, to: '21:00', title_src: 'Kolacja', decision: 'D-099',
      items: s.items.map(it => (it.kind === 'meal' && it.meal === 'supper' ? { ...it, time: SUPPER_J } : it)) };
    if (i === tail) return { ...s, from: '21:53', decision: 'D-099' };
    return s;
  });
}

// D-120: czwartek z blokiem nauki o 22:00 (bez bloku o 21:00) — relaks z kolacją 21:00–21:53, przygotowanie melisy i pielęgnacja 21:53–22:00
// (D-123: blok rozpoznany po godzinie — w planie D-123 to CFA Y albo MPW Y)
function relaxBefore22(list, date) {
  if (!String(dayPlan(date).variant || '').startsWith('czwartek') || !startsAt(date, '22:00')) return list;
  return list.map(s => (s.id === 'slot.2100' ? { ...s, to: '21:53', decision: 'D-120' } : s.id === 'slot.2145' ? { ...s, from: '21:53', decision: 'D-120' } : s));
}

// U1 (audyt 23.10.2026): slot nauki bez bloku poza okresem planu CFA (od 12.11 przez 4,5 miesiąca — 9 slotów dziennie z tekstem „Brak bloku CFA —
// Poza okresem planu nauki”) to „Czas własny” (`own` — „Dziś” pokazuje go lżej). Slot, w którego czasie wypadają bloki MPW A–C (plan MPW ma osobną
// kartę „Nauka MPW”, a szablon godzin dnia się nie zmienia — D-095), nazywa je wprost z godzinami bloków. Godziny slotów bez zmian.
// Nazwa slotu bloku CFA: „CFA blok E”, a dla bloków bez litery slotu — „CFA — blok dodatkowy” (D-116)
const cfaTitle = letter => (/^[A-Z]\d?$/.test(letter) ? `CFA blok ${letter}` : `CFA — blok ${letter.toLowerCase()}`);
const overlaps = (godz, from, to) => { const [f, t] = godz.split('–'); return f < to && t > from; };
const WORK = /** @type {any} */ (SRC.week).work;
// D-120: dni robocze od 2027 (poza świętami z `week.work.holidays`) — „Czas własny” 08:00–15:23 to „Praca”; D-123: od 01.02.2027, bez dni wolnych od pracy
// (`week.work.leave`: 19.03, 10–13.05 i 17–31.05.2027 — D-136)
const workSlot = (date, s) => !!WORK && date >= WORK.from && weekday(date) <= 5 && !WORK.holidays.includes(date) && !(WORK.leave || []).includes(date)
  && s.from >= WORK.slotFrom && s.to <= WORK.slotTo
  && !dayPlan(date).outside && dayBlocks(date)?.kind !== 'wolne';
function ownTime(s, mpw, date) {
  const list = mpw.filter(b => !isRev(b) && overlaps(b.godz, s.from, s.to));
  if (!list.length) return workSlot(date, s) ? { title: 'Praca', desc: '', cfa: [], own: true, work: true } : { title: 'Czas własny', desc: '', cfa: [], own: true };
  return { title: 'Nauka MPW', domain: 'mpw', desc: `${list.length === 1 ? 'Blok' : 'Bloki'} ${list.map(b => `${b.blok} ${b.godz}`).join(', ')} — w karcie „Nauka MPW”`, cfa: [] };
}

export function mealsFor(variant, phase) {
  const p = plan(variant, phase);
  return p.meals.map(m => ({
    id: m.id,
    name: m.id === 'post' && variant === 'NT' ? 'Posiłek po saunie' : MEAL_NAMES[m.id], // D-018
    label_src: m.label_src, total: m.total, items: m.items,
  }));
}

export function resolveDay(date) {
  if (!isValidDay(date)) throw new TypeError(`Nieprawidłowa data: ${date}`);
  const wd = weekday(date);
  const w = dayPlan(date);
  const phase = phaseFor(date);
  const effPhase = phase ?? 0;
  const p = plan(w.diet, effPhase);
  const noDiet = !!w.noDiet;   // D-100: dzień planu przed startem diety — bez posiłków i kcal, bez zużycia żywności (od D-101 dane tego nie używają)
  const inCfa = date >= CFA_FIRST && date <= CFA_LAST;
  const blocks = cfaByDay[date] || [];
  const isMock = MOCKS.has(date);
  const doses = dosesFor(date);
  const wb = dayBlocks(date), mpwAll = mpwByDay[date] || [], mpwP = mpwSlotBlocks(date), thesis = thesisBlocks(date);
  const thesisSlot = b => ({ title: THESIS.parts[b.part].title, desc: b.stage, cfa: [], block: 'praca', thesis: b.part });
  const exercises = w.session && SRC.training.days[w.session]; // basen (nd) nie ma listy ćwiczeń w TRENING
  const session = exercises ? exercises.map(e => ({ ...e, seriesToday: e.series[String(effPhase)] })) : null;

  // D-018; D-120: dieta NT w dzień bez sauny i treningu (święta, dni bez treningu) — posiłek „po treningu” z planu diety NT to białko
  const mealName = key => (key === 'post' && w.diet === 'NT' ? (w.sauna ? 'Posiłek po saunie' : 'Białko (dieta NT)') : MEAL_NAMES[key]);
  const mTrain = mTrainDay(date), sauna = mTrain ? 0 : w.sauna;   // D-103: w dni treningowe z blokiem M nie ma sauny (po treningu od razu dom, prysznic i blok M)
  const note = w.note || (mTrain && w.sauna ? 'Bez sauny: blok M o 19:40, trening do 19:15 (D-103)' : null);
  const sessionLabel = sauna === 1 ? `${w.sessionName} + sauna` : w.sessionName; // D-040
  const free = w.dayType === 'free' || !!w.zero;   // dzień bez treningu i sauny (D-087): całe okno treningowe wolne
  const tpl = templateFor(date, isMock);
  const slots = tpl.map(s => {
    // Podpunkty: suplementy z tekstu PLAN_DNIA są ukryte — pokazywane są wyłącznie dawki z SUPLEMENTACJI (D-001).
    const items = (s.items || []).filter(i => i.kind === 'task' || (i.kind === 'meal' && !noDiet)).map(i => i.kind === 'meal'
      ? { kind: 'meal', meal: i.meal, time: i.time, text: `${mealName(i.meal)} (${i.time})`, kcal: p.meals.find(m => m.id === i.meal)?.total.kcal ?? null }
      : { kind: 'task', text: i.text, decision: i.decision });
    // `key` — rola slotu w szablonie (np. aktywność: warmup / main / sauna, posiłek: id posiłku); także w wariantach dnia o innych identyfikatorach slotów
    const out = { id: s.id, key: s.key ?? null, from: s.from, to: s.to, domain: s.domain, role: s.role, title: s.title_src, desc: '', items, shop: !!s.shop,
      doses: doses.filter(d => d.time >= s.from && (s.to < s.from || d.time < s.to)) };
    if (s.role === 'cfa') {
      // D-116: plany CFA i MPW równolegle (20.11.2026–20.03.2027). Kolejność w slocie: stałe wydarzenie weekendu (studia, egzamin) → blok CFA →
      // blok MPW w slocie (P1–P7, czwartek od 07.01) → pozostałe bloki weekendu (praca magisterska, rozmowa, święta — sloty bez nauki) →
      // „Czas własny” albo „Nauka MPW” (bloki A–C w karcie MPW). Blok CFA zasłonięty stałym wydarzeniem — w opisie slotu (kolizja do decyzji).
      const letter = isMock && SRC.week.mock.replace[s.key] ? SRC.week.mock.replace[s.key] : s.key;
      // D-120: blok CFA w slocie wg godziny początku (godziny bloków przesunięte decyzją — litera nie wskazuje już slotu); dni mocka z sesjami S1/S2 — wg litery
      const bl = !inCfa ? [] : isMock ? blocks.filter(b => b.blok === letter) : blocks.filter(b => b.godz.startsWith(s.from));
      const pb = (s.mpwSlot ? mpwAll : mpwP).find(b => b.godz.startsWith(s.from));
      // D-120: praca dyplomowa do 11:03 (`until`); D-123: blok weekendu od godziny (`from` — egzamin końcowy studiów 05.06 od 11:20, rano praca dyplomowa)
      const inBlock = wb && s.from >= (wb.from || '00:00')
        && (wb.kind === 'wolne' ? !mpwAll.some(b => !isRev(b) && overlaps(b.godz, s.from, s.to)) : s.to <= (wb.until || BLOCKS_END));
      if (inBlock && FIXED.has(wb.kind)) Object.assign(out, { title: wb.title, cfa: [], block: wb.kind,
        desc: bl.length ? `${wb.desc} · kolizja z planem CFA: ${bl.map(b => `blok ${b.blok} ${b.godz} — ${b.temat}`).join('; ')}` : wb.desc });
      else if (bl.length && isMock && letter.startsWith('S')) {
        // Bloki sesji przypisane tylko do pierwszego slotu sesji (A lub C); drugi slot = kontynuacja.
        const first = Object.entries(SRC.week.mock.replace).find(([, v]) => v === letter)[0] === s.key;
        Object.assign(out, { title: `Mock CFA — sesja ${letter[1]}`, desc: first ? '' : `Kontynuacja sesji (${bl[0].godz})`, cfa: first ? bl : [] });
      }
      else if (bl.length) Object.assign(out, { title: cfaTitle(bl[0].blok), cfa: bl });
      else if (pb) Object.assign(out, { title: `MPW blok ${pb.blok}`, domain: 'mpw', desc: pb.temat, cfa: [], mpw: pb });   // D-096: P1–P7 w slotach A–G; D-097: czwartek
      else if (thesis.some(b => b.godz.startsWith(s.from))) Object.assign(out, thesisSlot(thesis.find(b => b.godz.startsWith(s.from))));   // D-123
      else if (s.mpwSlot) Object.assign(out, ownTime(s, mpwAll, date));
      else if (inBlock) Object.assign(out, { title: wb.title, desc: wb.desc, cfa: [], block: wb.kind });
      else if (isMock) Object.assign(out, { title: 'Wolne', desc: 'Dzień mocka — brak bloku w planie (D-036)', cfa: [] });
      else Object.assign(out, ownTime(s, mpwAll, date));
    } else if (s.role === 'meal') {
      const m = p.meals.find(x => x.id === s.key);
      Object.assign(out, { meal: s.key, kcal: m && !noDiet ? m.total.kcal : null, mealName: mealName(s.key) });
    } else if (s.role === 'activity') {
      out.title = SRC.week.activity[w.dayType]?.[s.key] ?? 'Wolne';   // Dzień zero (D-097) — bez zajęć
      if (s.key === 'main' && w.session && SRC.training.days[w.session] && w.dayType.startsWith('strength')) out.title = `Trening siłowy: ${w.sessionName}`;
      if (s.key === 'main' && note) out.desc = note;   // wyjątek dnia (D-087), np. trening kalibracyjny
    } else if (free && s.domain === 'train') {
      Object.assign(out, { title: 'Wolne', items: [] });
    } else if (s.role === 'recall') {
      const on = inCfa && w.recall;
      Object.assign(out, { recall: on, title: on ? 'CFA Active Recall' : 'Wieczór wolny', own: !inCfa || !NIGHT_RECALL.size,   // U1: poza planem CFA — bez opisu „Poza okresem planu nauki”
        desc: on ? 'Sesja active recall (53 min)' : (inCfa && NIGHT_RECALL.size ? 'Brak sesji recall tego dnia (wg harmonogramu CFA)' : '') });
    }
    // D-136: wyjazd — wszystko poza posiłkami i snem w godzinach wyjazdu to „Wyjazd” (dawki zostają w swoich godzinach, domowe czynności znikają)
    if (wb?.kind === 'wyjazd' && s.from >= wb.from && s.to > s.from && s.to <= wb.until) {
      if (s.role === 'meal') Object.assign(out, { title: out.mealName, items: out.items.filter(i => i.kind === 'meal') });
      else Object.assign(out, { title: wb.title, desc: wb.desc, cfa: [], block: wb.kind, items: [], recall: false, own: false });
    }
    return out;
  });

  // Bloki bez slotu nauki w swoich godzinach (D-099: J 21:00; D-116: blok dodatkowy; D-120: bloki CFA i MPW o 21:00 i 22:00, MPW C 17:40 itd.) — własny slot
  // w miejscu godziny bloku. Slot „Wieczór wolny” (recall) w tym czasie znika — jego zadania (melisa) i dawki przechodzą do slotu bloku. Eksport ICS i licznik
  // bloków dostają slot automatycznie.
  const carried = new Set(slots.flatMap(x => (x.cfa || []).map(b => b.nr)));
  const covered = b => slots.some(x => x.role === 'cfa' && !x.block && (x.mpw === b || (!x.mpw && !(x.cfa || []).length && overlaps(b.godz, x.from, x.to))));
  const extra = [...(inCfa ? blocks.filter(b => !carried.has(b.nr)).map(b => ({ b, plan: 'cfa' })) : []),
    ...mpwAll.filter(b => !covered(b)).map(b => ({ b, plan: 'mpw' }))].sort((x, y) => (x.b.godz < y.b.godz ? -1 : 1));
  const domain = SRC.dayTemplate.slots.find(x => x.role === 'cfa')?.domain;
  for (const { b, plan } of extra) {
    const [from, to] = b.godz.split('–');
    const gone = slots.filter(x => x.role === 'recall' && x.from < to && x.to > from);
    for (const g of gone) slots.splice(slots.indexOf(g), 1);
    const at = slots.findIndex(x => x.to > x.from && x.from >= from);   // przed pierwszym slotem zaczynającym się nie wcześniej niż blok
    const letter = b.blok;
    const base = { from, to, domain, role: 'cfa', items: gone.flatMap(g => g.items.filter(i => i.kind === 'task')), shop: false,
      doses: doses.filter(d => d.time >= from && d.time < to), extra: true, decision: 'D-120' };
    const add = plan === 'cfa'
      ? { ...base, id: `slot.cfa.${letter}.${from.replace(":", "")}`, title: cfaTitle(letter), desc: '', cfa: [b] }
      : { ...base, id: `slot.mpw.${letter}.${from.replace(":", "")}`, title: 'Nauka MPW', domain: 'mpw', desc: `Blok ${letter} ${b.godz} — w karcie „Nauka MPW”`, cfa: [], mpw: b };
    slots.splice(at < 0 ? slots.length : at, 0, add);
  }
  // D-123: blok pracy dyplomowej bez slotu nauki w swoich godzinach (21:00) — własny slot przed pierwszym slotem od godziny bloku
  for (const b of thesis.filter(b => !slots.some(x => x.thesis && x.from === b.godz.slice(0, 5)))) {
    const [from, to] = b.godz.split('–');
    const at = slots.findIndex(x => x.to > x.from && x.from >= from);
    slots.splice(at < 0 ? slots.length : at, 0, { id: `slot.thesis.${from.replace(':', '')}`, key: null, from, to, domain, role: 'cfa', items: [], shop: false,
      doses: doses.filter(d => d.time >= from && d.time < to), extra: true, decision: 'D-123', ...thesisSlot(b) });
  }

  return {
    date, weekday: wd, dayName: dayName(date), phase, outside: !!w.outside, zero: !!w.zero, after: !!w.after, dayType: w.dayType, session: w.session, sessionName: w.sessionName, sessionLabel,
    note, exception: w.decision || null,
    sauna, dietVariant: w.diet, noDiet, preStart: date < PLAN_REAL_START, kcal: noDiet ? null : p.total.kcal, meals: noDiet ? [] : mealsFor(w.diet, effPhase),
    doses, training: session, cfa: { inPlan: inCfa, blocks, isMock, recall: inCfa && w.recall },
    mpw: { inPlan: date >= MPW_FIRST && date <= MPW_LAST, blocks: mpwByDay[date] || [], isSim: SIMS.has(date) }, blocks: wb,
    thesis: thesis.length ? { short: thesisShort(thesis), blocks: thesis } : null, slots,
  };
}

// Linia źródła bloku CFA (D-039), np. „Curriculum 2026 Vol 1 (QM), s. 3–13 (11 s.)”.
export const cfaSourceLine = b => [b.zrodlo, b.do_przeczytania].filter(Boolean).join(', ');
// D-119: linia źródła do wyświetlania (informacja zamiast nazwy pliku): „CFA Level I 2027 Vol 1. Quantitative Methods.pdf” + „PDF 157–168 · druk 147–158”
// → „Vol 1 · Quantitative Methods · s. 147–158 (12 s.)”. Strony drukowane (jak w książce); inne źródła (MPW) — bez zmian, rozdzielone kropką.
export function sourceText(b) {
  // D-123: SchweserNotes — „SchweserNotes 2027 Book 1 QUANTITATIVE …” → „SchweserNotes Book 1 · QUANTITATIVE …” (nazwa pliku ze spacją przed „.pdf”)
  // D-123: arkusze MPW — źródło to adres arkusza KNF (zostaje w podpowiedzi), w tekście tylko opis („Arkusz KNF z …”)
  const z = /^https?:\/\//.test(b.zrodlo || '') ? '' : String(b.zrodlo || '').replace(/\s*\.pdf$/i, '').trim().replace(/^CFA Level I \d{4} (Vol \d+)\.\s*/, '$1 · ').replace(/^SchweserNotes \d{4} (Book \d+)\s+/, 'SchweserNotes $1 · ');
  const r = String(b.do_przeczytania || '');
  if (b.objetosc_zrodla) return r || z;   // D-132: plan w wersji 5 — nazwa źródła jest już w opisie („Ustawa o obrocie, s. 1–5”)
  const m = r.match(/^PDF\s+\d+(?:[–-]\d+)?\s*·\s*druk\s+(\d+)(?:[–-](\d+))?$/);
  const pages = m ? (m[2] ? `s. ${m[1]}–${m[2]} (${Number(m[2]) - Number(m[1]) + 1} s.)` : `s. ${m[1]}`) : r;
  return [z, pages].filter(Boolean).join(' · ');
}
