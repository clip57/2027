// Kroki przypięte do punktu dnia: przygotowanie posiłków (Meal prep) i pielęgnacja. Te same dane i odhaczenia co w modułach.
import { h, nb, ile, kafel, fmt } from './kit.js';
import { krokiDnia, krokOdhacz, minutnik } from './dieta.js';
import { careModel, stepsFor, slotProgress, placeSlotProgress, slotDefs, isDone } from '#app/core/calc/care.js';
import { SRC } from '#app/core/data.js';

// Meal prep punktu: karty etapu, kolejny krok, liczby
export function prepPunktu(ctx, p, data = ctx.date) {
  if (p.prep == null) return null;
  const F = krokiDnia(ctx, data).find(f => f.f === p.prep), K = F.karty.map(k => ({ ...k, ok: k.kroki.filter(x => x.ok).length })), S = K.flatMap(k => k.kroki), k = K.find(x => x.ok < x.kroki.length), nx = k?.kroki.find(x => !x.ok);
  return { K, n: S.length, ok: S.filter(x => x.ok).length, k, nx, i: nx ? k.kroki.indexOf(nx) : -1 };
}
// Pielęgnacja punktu: krok przypięty do godziny, której tego dnia nie ma, trafia tam, gdzie w aplikacji
export function pielPunktu(ctx, p, d = ctx.dzien) {
  const m = ctx.opieka ||= careModel(ctx.store.state.careDefs || []); if (m.empty) return [];
  const L = d._piel ||= (() => { const o = {}; for (const s of stepsFor(m, d.date)) { if (!s.slot || s.asNeeded) continue; const g = Object.keys(placeSlotProgress({ [s.slot]: { done: 0, total: 1 } }, d.slots, slotDefs(SRC.dayTemplate)))[0]; if (g) (o[g] ||= []).push(s); } return o; })();
  return (L[p.id] || []).map(s => ({ s, ok: isDone(ctx.store.state.careDone, d.date, s.id), prod: s.product && m.product[s.product]?.name }));
}
export function pielLista(ctx, l, data = ctx.date) {
  return h('ul', { class: 'dawki' }, l.map(({ s, ok, prod }) => h('li', { class: ok ? 'is-ok' : '' }, kafel({ on: ok, zn: 'pielegnacja', dz: 'daw', label: `Pielęgnacja: ${s.text}`, onclick: () => { ctx.store.record('care.done', { date: data, step: s.id, done: !ok }); ctx.odswiez(); ctx.flash(ok ? 'Odhaczenie cofnięte' : 'Krok wykonany', () => { ctx.store.record('care.done', { date: data, step: s.id, done: ok }); ctx.odswiez(); }); } }),
    h('div', {}, h('b', {}, nb(s.text)), prod && h('span', {}, prod), s.warn && h('i', {}, nb(s.warn))), s.wait > 0 && !ok && data === ctx.date ? minutnik(ctx, `piel|${s.id}`, s.wait, s.text) : h('strong', {}, ''))));
}
export const pielTxt = l => `Pielęgnacja: ${l.filter(x => x.ok).length} z ${ile(l.length, 'kroku', 'kroków', 'kroków')}`;
// Karta kroków w rozwiniętym wierszu planu
export const prepKarty = (ctx, q, data) => q.K.map(k => h('div', { class: 'prk' }, h('h4', {}, nb(k.tytul), h('span', {}, `${k.ok} z ${k.kroki.length}`)), h('ul', { class: 'mkl', 'data-dz': 'jed' }, k.kroki.map((x, i) => h('li', { class: x.ok ? 'is-ok' : '' }, kafel({ on: x.ok, litera: String(i + 1), dz: 'jed', label: `${k.tytul}: ${x.txt}`, onclick: () => krokOdhacz(ctx, data, x) }), h('p', {}, nb(x.txt)), x.min && !x.ok && data === ctx.date && minutnik(ctx, x.kl, x.min, k.tytul))))));
export { krokOdhacz, minutnik, fmt, slotProgress };
