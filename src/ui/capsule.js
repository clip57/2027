// D-126 („Horyzont”, etap 2): kapsuła „Dziś” w dolnym pasku — horyzont z barwą nieba o tej godzinie, pierścień z upływem bieżącego punktu planu.
// W „Dziś” podpis to data; w innych modułach — co teraz trwa i do której (zamiast pigułki „na żywo” z punktem planu). Odświeżana z zegarem aplikacji (30 s).
import { h } from './dom.js';
import { svg } from './hz.js';
import { today, dayShort, shortDate } from '../core/dates.js';
import { resolveDay } from '../core/resolver.js';
import { dayPoints, elapsed, pointNow } from '../core/calc/day-points.js';
import { hhmmNow, toMin } from '../core/calc/now.js';

const C = 2 * Math.PI * 15, SHORT = { train: 'Trening', shop: 'Zakupy', thesis: 'Pisanie', studies: 'Studia', exam: 'Egzamin', work: 'Praca', sleep: 'Sen', free: 'Czas własny' };
/** Krótka nazwa punktu — mieści się w kapsule. */
export const shortName = p => p.b ? `${p.b.egzamin === 'MPW' ? 'MPW' : 'CFA'} ${p.b.blok}` : p.kind === 'meal' ? (p.prep != null && !p.meal ? 'Meal prep' : p.name.split(/[ ,]/)[0]) : SHORT[p.kind] || p.title.split(/[ ,]/)[0];

let el = null, on = false, day = { date: '', points: [] };
function now() {
  const d = today(), m = toMin(hhmmNow());
  if (day.date !== d) { const r = resolveDay(d); day = { date: d, points: r.outside ? [] : dayPoints(r) }; }
  return { d, m, p: pointNow(d, day.points, m) };
}
/** Odnośnik do „Dziś” w dolnym pasku. */
export function capsule(current) {
  on = current; const ring = cls => svg('circle', { cx: 18, cy: 18, r: 15, class: cls });
  el = h('a', { class: 'hz-cap', href: '#/dzis', 'aria-current': on ? 'page' : null }, h('span', { class: 'hz-cap-n', 'aria-hidden': 'true' }, svg('svg', { viewBox: '0 0 36 36' }, ring('is-all'), ring('is-on'))), h('span', { class: 'hz-cap-t' }, h('b'), h('i')));
  capsuleTick(); return el;
}
export function capsuleTick() {
  if (!el) return;
  const { d, m, p } = now(), date = `${dayShort(d)} ${shortDate(d)}`, name = on || !p ? 'Dziś' : shortName(p), sub = on || !p ? date : `do ${p.to}`;
  el.querySelector('b').textContent = name; el.querySelector('i').textContent = sub; el.setAttribute('aria-label', on || !p ? `${name} ${sub}` : `${name} ${sub}, przejdź do „Dziś”`);
  el.dataset.domain = p?.domain || 'home'; const f = p ? elapsed(p, m) : 0, ring = el.querySelector('circle.is-on');
  ring.setAttribute('stroke-dasharray', `${(C * f).toFixed(2)} ${C.toFixed(2)}`); ring.toggleAttribute('hidden', f <= 0);
}
/** Czy kapsuła jest na ekranie (telefon) — wtedy pigułka „na żywo” nie powtarza punktu planu. */
export const capsuleShown = () => !!el?.isConnected && !!el.offsetParent;
