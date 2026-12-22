// Serie treningu: odczyt i zapis tym samym zdarzeniem co w aplikacji (`train.set`)
import { fmt } from './kit.js';
import { spec, bezKg, naCzas } from './cwicz.js';
import { shortDate, dayShort } from '#app/core/dates.js';
export const serie = (ctx, e, d = ctx.date) => Array.from({ length: e.seriesToday || 0 }, (_, i) => ctx.store.state.train[`${d}|${e.id}|${i + 1}`] || { date: d, ex: e.id, set: i + 1, done: false });
export const krokKg = e => (/hantl|bokiem|Rozpiętki|opadzie|Step/.test(e.name) ? 1 : 2.5);
export const setTxt = (e, s) => (bezKg(e) || s.kg == null ? `${s.reps ?? '–'}${naCzas(e) ? ' s' : ' powt.'}` : `${fmt(s.kg, 1)} kg × ${s.reps ?? '–'}`);
// Serie z tym samym ciężarem w jednym zapisie: „52,5 kg × 10, 9, 8”
export function setyTxt(e, l) {
  if (bezKg(e) || l.every(s => s.kg == null)) return `${l.map(s => s.reps ?? '–').join(', ')}${naCzas(e) ? ' s' : ' powt.'}`;
  const g = []; for (const s of l) { if (g.at(-1)?.kg === s.kg) g.at(-1).r.push(s.reps ?? '–'); else g.push({ kg: s.kg, r: [s.reps ?? '–'] }); }
  return g.map(x => `${x.kg == null ? '–' : fmt(x.kg, 1)} kg × ${x.r.join(', ')}`.replace(/ /g, '\u00a0')).join('; ');
}
export function ostatnio(ctx, e, d = ctx.date) {
  let best = null; const T = ctx.store.state.train;
  for (const k in T) { const s = T[k]; if (s.ex === e.id && s.done && s.date < d && (!best || s.date > best)) best = s.date; }
  if (!best) return null;
  const sety = Object.values(T).filter(s => s.ex === e.id && s.date === best && s.done).sort((a, b) => a.set - b.set), txt = setyTxt(e, sety);
  return { data: best, dataTxt: `${dayShort(best)} ${shortDate(best)}`, sety, txt, rir: sety[0].rir };
}
export function nastepna(ctx, l) { for (const e of l) for (const s of serie(ctx, e)) if (!s.done) return { e, s: s.set }; return null; }
export function zapiszSerie(ctx, e, s, zm = {}, gotowe = true) {
  const st = serie(ctx, e)[s - 1], os = ostatnio(ctx, e), pop = serie(ctx, e)[s - 2], cel = +(spec(e).reps.match(/\d+/g) || [10]).at(-1);
  const n = { date: ctx.date, ex: e.id, set: s, done: gotowe ? !st.done : st.done, kg: bezKg(e) ? null : st.kg ?? pop?.kg ?? os?.sety[0]?.kg ?? null, reps: st.reps ?? cel, rir: st.rir ?? null, ...zm };
  ctx.store.record('train.set', n); ctx.odswiez();
  if (gotowe) ctx.flash(n.done ? `${e.name}, seria ${s}: ${setTxt(e, n)}. Przerwa ${spec(e).rest}` : `Seria ${s}: odhaczenie cofnięte`, () => { ctx.store.record('train.set', { ...n, done: !n.done }); ctx.odswiez(); });
}
