// D-128 („Horyzont”, etap 3): wykresy modułów — suwak odczytu (mysz, dotyk, klawiatura), panorama planu, grzbiet planu narastająco, słupki dni i pasek postępu.
// Wyłącznie prawdziwe dane; rysunek ma opis słowny (aria), a odczyt pod nim jest zawsze tekstem.
import { add, clear, h } from './dom.js';
import { nb, svg } from './hz.js';

/**
 * Wykres jako suwak: wskaźnik myszy, palec albo strzałki wybierają pozycję; odczyt pojawia się pod spodem, a światło nagłówka idzie za wskaźnikiem i wraca po zjechaniu.
 * @param {Element} chart @param {{ label: string, n: number, start?: number, read: (i: number) => any[], onMove?: (i: number) => void, onPick?: (i: number) => void, cls?: string, keep?: boolean }} o `keep` — wybór zostaje po zjechaniu ze wskaźnikiem (odczyt z przyciskiem poza wykresem)
 * @returns {{ el: HTMLElement, out: HTMLElement, light: number }}
 */
export function probe(chart, { label, n, start = 0, read, onMove, onPick, cls = '', keep = false }) {
  const out = h('p', { class: 'hz-pb-t' }), el = h('div', { class: `hz-pb ${cls}`.trim(), role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(n - 1) }, chart), at = k => (k + .5) / n;
  let i = start, base = null;
  const light = k => { const p = /** @type {HTMLElement|null} */ (el.closest('.hz-mh, .hz-scn')); if (!p) return; base ??= p.style.getPropertyValue('--f'); p.style.setProperty('--f', k == null ? base : at(k).toFixed(4)); };
  const set = (k, move = true) => { i = Math.max(0, Math.min(n - 1, k)); const t = read(i).filter(Boolean); el.setAttribute('aria-valuenow', String(i)); el.setAttribute('aria-valuetext', t.join(', ')); clear(out); add(out, t.map((x, j) => h(j ? 'span' : 'b', {}, nb(x)))); onMove?.(i); if (move) light(i); };
  const point = e => { const r = el.getBoundingClientRect(); set(Math.floor((e.clientX - r.left) / r.width * n)); }, home = () => { if (keep) return; set(start, false); light(null); };
  el.addEventListener('pointerdown', point); el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) point(e); }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') home(); }); el.addEventListener('blur', home);
  if (onPick) el.addEventListener('click', () => onPick(i));
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7, Home: -n, End: n }[e.key];
    if (d) { e.preventDefault(); set(i + d); } else if (e.key === 'Enter' && onPick) { e.preventDefault(); onPick(i); }
  });
  set(start, false);
  return { el, out, light: at(start) };
}

const box = (x, y, w, hh) => `M${x} ${y.toFixed(1)}h${w}v${hh.toFixed(1)}h-${w}z`;
const canvas = (n, H) => svg('svg', { viewBox: `0 0 ${n * 10} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
const hand = (s, H) => { const r = svg('rect', { y: 0, width: 10, height: H, class: 'hz-ct-h' }); s.append(r); return i => r.setAttribute('x', String(i * 10)); };

/**
 * Panorama planu: kolumna to dzień, komórka to blok. `cells` — stany bloków dnia od dołu, `top` — znacznik arkusza, `full` — pełna kolumna (egzamin), `now` — dzisiejszy dzień.
 * @param {{ cells: ('on'|'late'|'plan')[], top?: boolean, full?: boolean }[]} days @param {{ now?: number|null, cell?: number }} o
 */
export function panorama(days, { now = null, cell = 10 } = {}) {
  const H = Math.max(1, ...days.map(d => d.cells.length)) * cell + 14, s = canvas(days.length, H), p = { plan: '', on: '', late: '', top: '' };
  days.forEach((d, i) => { const x = i * 10 + 1; d.cells.forEach((c, j) => { p[c] += box(x, H - (j + 1) * cell, 8, cell - 2); }); if (d.full) p.on += box(x, 0, 8, H); if (d.top) p.top += box(x, H - d.cells.length * cell - 6, 8, 4); });
  s.append(svg('path', { d: p.plan, class: 'hz-ct' }), svg('path', { d: p.on, class: 'hz-ct is-on' }), svg('path', { d: p.late, class: 'hz-ct is-late' }), svg('path', { d: p.top, class: 'hz-ct-a' }));
  if (now != null) s.append(svg('rect', { x: now * 10 - 1, y: 0, width: 3, height: H, class: 'hz-ct-t' }));
  return { svg: s, move: hand(s, H) };
}

/** Słupki dni: wysokość to wartość, jasne — dni za Tobą. @param {{ v: number, on?: boolean }[]} days */
export function columns(days, { height = 96 } = {}) {
  const s = canvas(days.length, height), mx = Math.max(1, ...days.map(d => d.v)), p = { on: '', plan: '' };
  days.forEach((d, i) => { if (d.v > 0) { const v = d.v / mx * (height - 14); p[d.on ? 'on' : 'plan'] += box(i * 10 + 1, height - v, 8, v); } });
  s.append(svg('path', { d: p.plan, class: 'hz-ct' }), svg('path', { d: p.on, class: 'hz-ct is-on' }));
  return { svg: s, move: hand(s, height) };
}

/**
 * Plan narastająco jako grzbiet z ciemnego szkła, wykonanie jako światło, najjaśniejsze przy dniu dzisiejszym; kreska — dziś.
 * @param {{ id: string, plan: number[], done: (number|null)[], now?: number|null, height?: number }} o
 */
export function hill({ id, plan, done, now = null, height: H = 170 }) {
  const W = 1000, n = plan.length, mx = plan[n - 1] || 1, x = i => i / Math.max(1, n - 1) * W, y = v => H - 2 - v / mx * (H - 16), pts = l => l.map((v, i) => (v == null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean), P = pts(plan), D = pts(done), c = x(now ?? 0);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('defs', {}, svg('linearGradient', { id: `hzp-${id}`, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, class: 'hz-hl-1' }), svg('stop', { offset: 1, class: 'hz-hl-2' })),
      svg('radialGradient', { id: `hzd-${id}`, gradientUnits: 'userSpaceOnUse', cx: c, cy: H, r: Math.max(160, c) }, svg('stop', { offset: 0, class: 'hz-hl-3' }), svg('stop', { offset: .34, class: 'hz-hl-4' }), svg('stop', { offset: 1, class: 'hz-hl-5' }))),
    svg('path', { d: `M0,${H} L${P.join(' L')} L${W},${H} Z`, fill: `url(#hzp-${id})` }), D.length > 1 && svg('path', { d: `M0,${H} L${D.join(' L')} L${x(D.length - 1).toFixed(1)},${H} Z`, fill: `url(#hzd-${id})` }),
    svg('path', { d: `M${P.join(' L')}`, class: 'hz-hl-l' }), now != null && svg('rect', { x: c - 1, y: 0, width: 2, height: H, class: 'hz-ct-t' }));
  const r = svg('rect', { y: 0, width: 1.5, height: H, class: 'hz-hl-h' }); s.append(r);
  return { svg: s, move: i => r.setAttribute('x', String(x(i))) };
}

/** Pasek postępu: do 48 pozycji każda jest osobną komórką, dalej jeden pasek z podziałem; zawsze z opisem słownym. */
export function bar(n, done, late = 0) {
  const say = { class: `hz-cb${n > 48 ? ' is-flow' : ''}`, role: 'img', 'aria-label': `${done} z ${n}${late ? `, zaległe ${late}` : ''}` };
  if (n <= 48) return h('span', say, Array.from({ length: n }, (_, i) => h('i', { class: i < done ? 'is-on' : i < done + late ? 'is-late' : null })));
  return h('span', say, [['is-on', done], ['is-late', late], [null, n - done - late]].map(([c, k]) => Number(k) > 0 && h('i', { class: c, style: { flex: String(k) } })));
}
/** Pozycja z paskiem: nazwa, „12 z 40”, pasek, dopisek. */
export const barRow = ({ title, value = null, n, done, late = 0, sub = null }) => h('li', { class: 'hz-br' }, h('p', {}, h('b', {}, nb(title)), h('strong', {}, value ?? `${done} z ${n}`)), bar(n, done, late), sub && h('small', {}, nb(sub)));
/** Legenda wykresu. @param {[string, string][]} l [klasa znacznika, opis] */
export const legend = l => h('p', { class: 'hz-lg' }, l.map(([c, t]) => h('span', {}, h('i', { class: c || null }), t)));
