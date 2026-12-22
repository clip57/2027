// Małe sceny: każdy moduł w spisie „Więcej” ma swój horyzont, a na nim prawdziwe dane z tej chwili
import { h, s, nb } from './kit.js';
import { niebo, slonce, nieba, pasNieba } from './horyzont.js';
import { krokiDnia, zapasDni } from './dieta.js';
import { rokDane } from './rok.js';
import { dzien } from './dzien.js';
import { SRC } from '#app/core/data.js';
import { PLAN_START, PLAN_END } from '#app/core/resolver.js';
import { addDays, diffDays } from '#app/core/dates.js';

const it = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Kapsułki stojące w szeregu: tyle, ile dawek albo kroków dnia
export const kapsulki = (n, ok) => h('span', { class: 'sc-k' }, it(n, i => h('i', { class: i < ok ? 'on' : i === ok ? 'nx' : '' })));
export const wiezeKart = ctx => { const K = krokiDnia(ctx, ctx.date).flatMap(f => f.karty), nx = K.find(k => k.kroki.some(x => !x.ok)); return h('span', { class: 'sc-w' }, K.map(k => h('i', { class: k === nx ? 'nx' : '' }, k.kroki.map(x => h('u', { class: x.ok ? 'on' : '' }))))); };
export function promienie(ctx) {
  const { l, zakup } = zapasDni(ctx), W = 150, H = 66, C = 28, p = l.slice(0, 26), rh = H / p.length, X = d => Math.min(d, C) / C * W;
  return s('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', class: 'sc-z' }, p.map((d, i) => s('rect', { x: 0, y: (i * rh).toFixed(2), width: Math.max(2, X(d)).toFixed(1), height: (rh - .8).toFixed(2), class: d < zakup ? 'zal' : '' })), s('rect', { x: X(zakup) - .6, y: 0, width: 1.2, height: H, class: 'm' }));
}
// Skala temperatur: barwa jest daną, od mrozu do odgrzewania
export const TX = t => (t + 25) / 110 * 100;
export const termometr = (duzy = false) => h('span', { class: `sc-t${duzy ? ' is-duzy' : ''}` }, h('i', {}), h('em', { style: { left: `${TX(4)}%`, right: `${100 - TX(63)}%` } }, duzy && nb('poza chłodzeniem maks. 2 h')), [-18, 4, 63, 75].map(t => h('u', { style: { left: `${TX(t)}%` } }, duzy && h('b', {}, `${t < 0 ? '−' : ''}${Math.abs(t)}°`))));
// Fazy jako teren: szerokość to dni, wysokość to średnie kalorie fazy
export function teren(ctx) {
  const F = SRC.phases.phases, n = diffDays(PLAN_START, PLAN_END), kc = F.map(f => { const l = it(7, i => dzien(addDays(f.from, i))).filter(d => !d.noDiet && d.kcal && d.phase === f.phase); return l.reduce((a, d) => a + d.kcal, 0) / (l.length || 1); }), mn = Math.min(...kc) - 260, mx = Math.max(...kc);
  return h('span', { class: 'sc-f' }, F.map((f, i) => { const od = Math.max(0, diffDays(PLAN_START, f.from)), do_ = F[i + 1] ? diffDays(PLAN_START, F[i + 1].from) : n; return h('i', { class: ctx.date >= f.from ? 'on' : '', style: { flex: Math.max(14, do_ - od), height: `${Math.round((kc[i] - mn) / (mx - mn) * 100)}%` } }, h('b', {}, String(f.phase))); }));
}
// Godziny pisania tydzień po tygodniu, od dziś do końca sierpnia, obrona jako maszt
export function pisanie(ctx) {
  const MI = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie'], T = rokDane().filter(w => w.od >= '2026-12-28' && w.od < '2027-08-23').map(w => [w.od, w.dni.reduce((a, d) => a + d.punkty.filter(p => p.dz === 'pra').reduce((q, p) => q + p.m1 - p.m0, 0), 0)]), mx = Math.max(...T.map(x => x[1]), 1), io = T.findIndex(([o]) => addDays(o, 7) > '2027-06-21');
  return h('span', { class: 'sc-p is-sz' }, T.map(([o, m], i) => { const p = addDays(o, 6), mi = p.slice(8) <= '07' ? MI[+p.slice(5, 7) - 1] : null; return h('span', { class: i === io ? 'is-m' : '' }, h('i', { class: addDays(o, 7) <= ctx.date ? 'on' : addDays(o, 0) <= ctx.date ? 'nx' : '', style: { height: `${m ? Math.max(8, m / mx * 100) : 0}%` } }), mi && h('b', {}, mi)); }));
}
export function dziennik28(ctx) { const m = {}; for (const e of ctx.store.events) { const d = e.at.slice(0, 10); m[d] = (m[d] || 0) + 1; } const D = it(28, i => m[addDays(ctx.date, i - 27)] || 0), mx = Math.max(...D, 1); return h('span', { class: 'sc-p is-d' }, D.map(v => h('i', { class: 'on', style: { height: `${v ? Math.max(6, v / mx * 100) : 0}%` } }))); }
export const dzienNoc = d => h('span', { class: 'sc-n' }, pasNieba(nieba(d, 0, 1439, 36)));
export const niebo17 = d => { const n = niebo(slonce(d, 1020)); return { '--n0': n[0], '--n1': n[1], '--n2': n[2], '--n3': n[3] }; };
export const nieboTeraz = ctx => { const n = niebo(slonce(ctx.date, ctx.t)); return { '--n0': n[0], '--n1': n[1], '--n2': n[2], '--n3': n[3] }; };
