// D-129 („Horyzont”, etap 3): dane i zapisy treningu — jeden kod dla obu wyglądów (trening.js — „Poprzedni”, trening_hz*.js — „Horyzont”, „Dziś”).
// Wydzielone z trening.js bez zmiany działania: parametry ćwiczeń, ostatnie wyniki, licznik przerwy, kolejka zapisów serii, czas sesji, postęp 1RM.
import { SRC } from '../core/data.js';
import { dayPlan, resolveDay, PLAN_END, PLAN_START, TRAIN_START } from '../core/resolver.js';
import { addDays, longDate } from '../core/dates.js';
import { exerciseHistory, restSeconds, sessions, sets, TRAIN_FROM } from '../core/calc/training.js';
import { unlockAudio } from '../ui/signal.js';
import { restNow, setRest } from '../ui/live.js';
import muscles from '../data/muscles.json' with { type: 'json' };

export const T = SRC.training;
export const M = muscles.exercises;

// Parametry ćwiczenia z planu (wiersz źródłowy `raw` ma pierwszeństwo — zawiera też zakres ruchu i progresję).
export const spec = e => (e.raw ? { reps: e.raw[2], rir: e.raw[3], rest: e.raw[4], range: e.raw[5], prog: e.raw[6] } : { reps: e.reps, rir: e.rir, rest: e.rest });

// Licznik przerwy między seriami (D-068): stan wyłącznie interfejsu, w pamięci karty — nie trafia do dziennika zdarzeń
// ani do pliku synchronizacji. Czas liczony od znacznika startu (poprawny także po wygaszeniu ekranu telefonu).
// D-114: stan wspólny z pigułką „na żywo” (ui/live.js) — przerwa widoczna i sygnalizowana także w innych modułach.
export function startRest(e, set, of, date, next, href = location.hash) {   // D-126: z „Dziś” — odnośnik do trybu skupienia treningu
  const r = restSeconds(spec(e).rest);
  setRest(r && next ? { key: `${date}|${e.id}|${set}`, date, name: e.name, set, of, next, start: Date.now(), ...r, label: spec(e).rest, href } : null);
  if (restNow()) unlockAudio();   // odhaczenie serii = gest użytkownika — Safari odblokowuje dźwięk sygnału końca przerwy (F-T1)
}
// Ostatnie wyniki ćwiczenia z wcześniejszego dnia (do podpowiedzi „ostatnio”).
export function lastResult(train, exId, before) {
  const byDate = {};
  for (const [k, v] of Object.entries(train)) {
    const [d, ex, set] = k.split('|');
    if (ex === exId && d < before && d >= TRAIN_FROM && (v.kg != null || v.reps != null)) (byDate[d] ||= []).push({ set: Number(set), ...v });
  }
  const d = Object.keys(byDate).sort().pop();
  return d ? { date: d, sets: byDate[d].sort((a, b) => a.set - b.set) } : null;
}

/** Plan sesji dnia: ćwiczenia ze wszystkich faz i liczba serii w fazie tego dnia. */
export function sessionPlan(date) {
  const r = resolveDay(date), phase = r.phase ?? 0, exercises = T.days[r.session] || [];
  const plan = exercises.map(e => ({ e, n: e.series[String(phase)] }));
  return { r, phase, exercises, plan, total: plan.reduce((a, x) => a + x.n, 0) };
}

/** Podsumowanie jednego dnia — tylko z wpisów tego dnia (ten sam wynik co z całego dziennika, bez przeglądania go w całości). */
export function daySummary(state, date) {
  const dayLog = {}, log = state?.train || {}, sess = state?.trainSessions?.[date];
  for (const k in log) if (k.startsWith(`${date}|`)) dayLog[k] = log[k];
  return sessions(dayLog, sess ? { [date]: sess } : {}).find(x => x.date === date);
}

/**
 * Zapis serii szeregowany w kolejce: kolejny zapis tej samej serii widzi wynik poprzedniego. Bieżący stan z magazynu (nie z chwili renderowania) —
 * inaczej zapis ciężaru kasowałby odhaczenie serii.
 */
export function setSaver(store, date, { after, fail }) {
  let queue = Promise.resolve();
  const now = async (ex, set, patch, mode) => {
    if (!store) return;
    const cur = store.state.train[`${date}|${ex}|${set}`] || { done: false, kg: null, reps: null, rir: null };
    try { await store.record('train.set', { date, ex, set, done: cur.done, kg: cur.kg ?? null, reps: cur.reps ?? null, rir: cur.rir ?? null, ...patch }); after(ex, patch, mode); } catch (e) { fail(e); }
  };
  return (ex, set, patch, mode = null) => (queue = queue.then(() => now(ex, set, patch, mode)));
}

/** Czas treningu (zdarzenie train.session): stoper albo wpis ręczny. */
export function sessionClock(store, date, { after, fail }) {
  const cur = store.state.trainSessions[date] || {};
  const running = !!cur.start && !cur.end;
  const save = async (patch, note = null) => {
    try { await store.record('train.session', { date, start: cur.start ?? null, end: cur.end ?? null, minutes: cur.minutes ?? null, ...patch }); after(note); } catch (e) { fail(e); }
  };
  // B4 (audyt 23.10.2026): stoper zapomniany na ponad MAX_MIN (jak pole ręczne) dawał ≥ 1440 min — zapis odrzucany, stopera nie dało się zatrzymać.
  // Teraz zatrzymanie zawsze się zapisuje; czas nierealny (lub nieczytelny początek) — bez minut, z prośbą o wpis ręczny.
  const MAX_MIN = 600;
  const stop = () => {
    const end = new Date().toISOString(), m = Math.max(1, Math.round((Date.parse(end) - Date.parse(cur.start)) / 60000));
    if (Number.isFinite(m) && m <= MAX_MIN) return save({ end, minutes: m });
    return save({ end, minutes: cur.minutes ?? null }, `Stoper działał ${Number.isFinite(m) ? `${Math.floor(m / 60)} h ${m % 60} min` : 'zbyt długo'} — zatrzymany bez zapisu czasu. Wpisz czas treningu ręcznie (pole „lub wpisz”).`);
  };
  // Wpis ręczny kończy też działający stoper (B4) — inaczej zostawał „start” bez „end” i stoper biegł dalej
  const setMinutes = v => (v === null || (v >= 0 && v < 1440) ? save({ minutes: v, ...(running && { end: new Date().toISOString() }) }) : null);
  return { cur, running, stop, setMinutes, start: () => save({ start: new Date().toISOString(), end: null }) };
}

// F-T2 (D-113): postęp ćwiczenia — szacowany 1RM (Epley) z ostatnich sesji do tego dnia i rekord po zapisie serii
export function exerciseProgress(train, name, date, max = 8) {
  const hist = exerciseHistory(train, name).filter(x => x.date <= date && x.bestE1rm > 0).slice(-max);
  if (!hist.length) return null;
  const today = hist.find(x => x.date === date), prev = hist.filter(x => x.date < date);
  const prevBest = prev.length ? Math.max(...prev.map(x => x.bestE1rm)) : 0;
  return { hist, today, prevBest, pr: !!today && prevBest > 0 && today.bestE1rm > prevBest, best: hist.reduce((a, x) => (x.bestE1rm > a.bestE1rm ? x : a), hist[0]) };
}

/** Opis dnia bez ćwiczeń siłowych: sauna, basen, dzień wolny, poza planem. */
export function restDayText(r, date) {
  if (r.dayType === 'rest_sauna2') return 'Dzień bez treningu. Dwie rundy sauny według protokołu (arkusz „Sauna”). Kolagen, witamina C i tauryna przed sauną — godziny w Suplementacji.';
  if (r.dayType === 'swim') return 'Basen 55 min (5 rozgrzewka + 45 właściwa część + 5 schłodzenie).';
  if (r.zero) return `Dzień zero — bez treningu. Treningi od ${longDate(addDays(date, 1))}.`;
  if (r.after) return `Poza planem — plan zakończył się ${longDate(PLAN_END)}.`;
  if (r.outside) return PLAN_START === TRAIN_START ? `Poza planem — plan i treningi zaczynają się ${longDate(PLAN_START)}.` : `Poza planem — plan zaczyna się ${longDate(PLAN_START)}, treningi od ${longDate(TRAIN_START)}.`;
  if (r.dayType === 'free') return date < TRAIN_START ? `Dzień bez treningu. Treningi od ${longDate(TRAIN_START)}.` : 'Dzień bez treningu.';
  return 'Brak zaplanowanych ćwiczeń.';
}

/** Serie na grupę mięśni i ćwiczenia z historią — listy wyboru statystyk. */
export const exerciseNames = train => [...new Set(Object.values(train).map(v => Object.values(T.days).flat().find(e => e.id === v.ex)?.name).filter(Boolean))]
  .filter(n => exerciseHistory(train, n).length).sort((a, b) => a.localeCompare(b, 'pl'));
/** Poprzednia sesja o tej samej nazwie (UPPER 1 → UPPER 1). */
export const previousSession = (all, session, date) => (session ? all.filter(x => x.date < date && x.sets > 0 && dayPlan(x.date).session === session).pop() || null : null);
/** Ćwiczenie bez ciężaru: najlepsza liczba powtórzeń (albo sekund) w kolejnych sesjach do tego dnia. */
export function repsHistory(train, name, date) {
  const by = {}; for (const x of sets(train)) if (x.name === name && x.date <= date && x.reps > 0) by[x.date] = Math.max(by[x.date] || 0, x.reps);
  return Object.entries(by).sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, reps]) => ({ date: d, value: reps }));
}
