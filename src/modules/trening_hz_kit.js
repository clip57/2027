// D-129 („Horyzont”, etap 3): stan widoku treningu — plan dnia, serie, podpowiedzi, zapis i punktowe odświeżanie. Zapisy te same co w stylu „Poprzedni”.
import { h, numberOf, plural } from '../ui/dom.js';
import { nb } from '../ui/hz.js';
import { markToggled } from '../ui/check.js';
import { restNow, setRest } from '../ui/live.js';
import { sfx } from '../ui/signal.js';
import { nextSet } from '../core/calc/training.js';
import { dayShort, shortDate } from '../core/dates.js';
import { daySummary, lastResult, sessionPlan, setSaver, spec, startRest, T } from './trening_data.js';
import { isTimed, setsText } from './dzis_hz_kit.js';

const WIDE = globalThis.matchMedia?.('(min-width: 1000px)');
let redraw = null;   // zmiana szerokości przez próg 1000 px: układ jest inny, więc przerysowanie
WIDE?.addEventListener?.('change', () => redraw?.());
export const isWide = () => !!WIDE?.matches;

export const dateText = d => `${dayShort(d)} ${shortDate(d)}`;
export const count = (k, one, few, many) => `${k} ${plural(k, one, few, many)}`;
export const setsWord = k => count(k, 'seria', 'serie', 'serii');
export const list = (...l) => l.filter(Boolean).join(', ');
export const mute = t => h('p', { class: 'hz-mute' }, typeof t === 'string' ? nb(t) : t);
export const strip = html => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const BAD = 'Nie odczytano liczby — wpisz ją jeszcze raz (np. 62,5). Poprzednia wartość bez zmian.';
export { isTimed, setsText };

const BODY = new Set(['rcrunch', 'crunch', 'iso', 'iso-side', 'iso-knee']);
/** Ćwiczenie z masą ciała albo izometria: wynikiem są powtórzenia lub sekundy (chyba że wpisano ciężar). */
export const isBody = e => BODY.has(T.info[e.name]?.v);
/** Krok ciężaru: hantle i ćwiczenia bokiem 1 kg, sztanga i maszyny 2,5 kg. */
export const stepKg = e => (/hantl|bokiem|Rozpiętki|opadzie|Step/i.test(e.name) ? 1 : 2.5);

/** Serie dnia z dziennika: zawsze `n` pozycji, brakujące puste. */
export const setsOn = (log, date, e, n) => Array.from({ length: n }, (_, i) => ({ done: false, kg: null, reps: null, rir: null, ...log[`${date}|${e.id}|${i + 1}`], set: i + 1 }));

/** Stan widoku: `log`, `done`, `nx` (następna seria), `sum`; `on()` rejestruje fragmenty odświeżane po zapisie. */
export function trainModel(root, ctx) {
  const { store, today } = ctx, date = ctx.params.get('d') || today, subs = [], LAST = new Map();
  const s = /** @type {any} */ ({ ctx, store, today, date, wide: isWide(), live: date === today, ...sessionPlan(date) }); s.active = s.plan.filter(x => x.n > 0);
  const derive = () => { s.log = store?.state?.train || {}; s.done = s.active.reduce((a, x) => a + s.sets(x.e, x.n).filter(y => y.done).length, 0); s.nx = nextSet(s.plan, s.log, date); s.sum = daySummary(store?.state, date); };
  s.sets = (e, n) => setsOn(s.log, date, e, n);
  // „Ostatnio” to wyniki z dni wcześniejszych, więc zapisy tego dnia ich nie zmieniają
  s.last = e => { if (!LAST.has(e.id)) LAST.set(e.id, lastResult(s.log, e.id, date)); return LAST.get(e.id); };
  /** Podpowiedź wartości serii: poprzednia seria dziś, potem ta sama seria z ostatniej sesji, potem jej ostatnia. */
  s.hint = (e, l, set, f) => l[set - 2]?.[f] ?? (() => { const x = s.last(e)?.sets; return (x?.find(y => y.set === set) || x?.[x.length - 1])?.[f] ?? null; })();
  derive(); redraw = () => root.isConnected && ctx.rerender();
  s.on = f => { subs.push(f); return f; };
  s.fail = e => ctx.flash(e.message || String(e), 'err');
  s.save = setSaver(store, date, { fail: s.fail, after: (ex, patch, mode) => { if (!root.isConnected) return ctx.rerender(); derive(); return subs.forEach(f => f(ex, mode)); } });
  s.touch = () => { derive(); subs.forEach(f => f(null, 'point')); };
  /** Odhaczenie albo cofnięcie serii; puste pola przyjmują wartości podpowiedziane (te, które widać w polu). */
  s.toggle = (e, n, set) => {
    const l = s.sets(e, n), v = l[set - 1], key = `${date}|${e.id}|${set}`; markToggled(key);
    if (v.done) { if (restNow()?.key === key) setRest(null); return s.save(e.id, set, { done: false }, 'point'); }
    const patch = /** @type {any} */ ({ done: true }); for (const f of ['kg', 'reps']) if (v[f] == null) { const x = s.hint(e, l, set, f); if (x != null) patch[f] = x; }
    const after = nextSet(s.plan, { ...s.log, [key]: { done: true } }, date); sfx(after ? 'check' : 'done');
    if (s.live) startRest(e, set, n, date, after);
    return s.save(e.id, set, patch, 'point');
  };
  /** Wartość z pola: nieczytelna zostawia zapis bez zmian (W2), pusta go czyści. */
  s.field = (input, was, put, round = false) => { const x = numberOf(input); if (Number.isNaN(x) || x < 0) { input.value = was ?? ''; ctx.flash(BAD, 'err'); return; } put(x == null ? null : round ? Math.round(x) : x); };
  return s;
}
export const planText = (e, n) => { const q = spec(e); return `${n} × ${q.reps}${isTimed(e) ? '' : ' powt.'}`; };
