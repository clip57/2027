// D-126 („Horyzont”, etap 2): linia dnia — niebo nad Warszawą dla daty i godziny, punkty planu jako wieże na horyzoncie, dawki jako światła pod nim.
// Dwie skale: „now” (okno kilku godzin wokół chwili „teraz”) i „day” (cały dzień). Punkt wybiera się dotknięciem, przeciągnięciem albo strzałkami.
// Wszystkie liczby z planu dnia: szerokość wieży to czas trwania, okna w wieży to strony, pytania albo serie, świecące — wykonane.
import { h } from './dom.js';
import { icon } from './icons.js';
import { blend } from './hz.js';
import { mix, skyColors, skyRange, sunAlt, sunTimes } from './sky.js';
import { reduced } from './motion.js';

export const KIND_NAME = { mpw: 'MPW', cfa: 'CFA', thesis: 'praca', studies: 'studia', exam: 'egzamin' };
export const KIND_ICON = { mpw: 'landmark', cfa: 'graduation-cap', thesis: 'pencil', studies: 'book-open', exam: 'landmark', train: 'dumbbell', meal: 'utensils', shop: 'shopping-cart', sleep: 'moon', work: 'briefcase', free: 'sun', home: 'house' };
export const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const toMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const QUIET = new Set(['home', 'free', 'work']);
export const isQuiet = kind => QUIET.has(kind);

/** Pas nieba z prawdziwych barw kolejnych chwil: trzy warstwy (środek, horyzont, zenit). */
export const skyBand = cols => { const g = i => blend('90deg', cols.map(c => c[i])); return h('div', { class: 'hz-band', 'aria-hidden': 'true' }, [1, 3, 0].map(i => h('i', { style: { backgroundImage: g(i), backgroundColor: cols[0][i] } }))); };

/**
 * @param {{ date: string, points: any[], doses: any[], scale: 'now'|'day', t: number, live: boolean, now: number, state: (p: any) => string, taken: (d: any) => boolean, windows: (p: any) => number,
 *   width: number, onSky: (cols: string[], frac: number) => void, onPick: (min: number, byKey: boolean, from: number) => void }} o
 */
export function skyline(o) {
  const { date, points: P } = o, near = o.scale === 'now';
  let W = Math.max(280, o.width), t = o.t, picked = false;   // picked — punkt wskazany klawiaturą w dniu innym niż dziś
  const wide = () => W >= 760;
  const span = () => (near ? (W >= 1000 ? [t - 250, t + 450] : wide() ? [t - 180, t + 320] : [t - 118, t + 206]) : [wide() ? 400 : 405, 1440]);
  const X = m => { const [a, b] = span(); return (m - a) / (b - a) * W; };
  const arc = h('div', { class: 'hz-arc' }), sun = h('i', { class: 'hz-sun' }), beam = h('i', { class: 'hz-beam' });
  const sky = h('div', { class: 'hz-sky', 'aria-hidden': 'true' }, arc, beam, sun), needle = h('i', { class: 'hz-needle' });
  const towers = P.map(p => { const n = Math.min(48, o.windows(p)), el = h('div', { class: `hz-tw is-${o.state(p)}`, 'data-domain': p.domain, 'data-kind': p.kind });
    return { p, el, room: 0, win: n ? h('span', { class: 'hz-win', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i', {}))) : null }; });
  const rest = h('div', { class: 'hz-scale' }), city = h('div', { class: 'hz-city' }, towers.map(x => x.el));
  const rail = h('div', { class: 'hz-rail', role: 'slider', tabindex: '0', 'aria-label': 'Punkt dnia', 'aria-orientation': 'horizontal' }, city, needle, rest);
  const el = h('div', { class: `hz-line is-${o.scale}` }, sky, rail);
  let band = null;
  const size = () => { const w = wide(); el.style.setProperty('--ww', `${w ? 148 : near ? 96 : 104}px`); el.style.setProperty('--os', `${w ? 40 : near ? 34 : 70}px`); if (!near) { band?.remove(); band = skyBand(skyRange(date, ...span(), 46)); sky.prepend(band); } };

  const guess = (s, ic) => [...s].length * (wide() ? 8.2 : 7) + (ic ? 28 : 0) + 10;   // przybliżona szerokość podpisu; o tym, czy się mieści, decyduje pomiar w fit()
  const short = n => (/saun/i.test(n) ? 'Sauna' : n.split(' ')[0]);
  function label(x, wid) {
    const { p } = x, min = near || wide() ? 24 : 12, name = KIND_NAME[p.kind];
    if (p.b && wid > min) return [h('b', {}, p.b.blok), wid > 24 + guess(name) && h('span', {}, name)];
    if (['thesis', 'studies', 'exam'].includes(p.kind) && wid > min) return [icon(KIND_ICON[p.kind], { size: Math.min(20, wid - 2) }), wid > guess(name, 1) && h('span', {}, name)];
    if (p.kind === 'train' && wid > min) { const n = wid > guess(p.name, 1) ? p.name : short(p.name); return [icon('dumbbell', { size: Math.min(20, wid - 2) }), wid > guess(n, 1) && h('span', {}, n)]; }
    if (p.kind === 'meal' && wid > 15) return [icon(p.prep != null ? 'chef-hat' : 'utensils', { size: Math.min(20, wid - 2) }), wid > guess(p.name, 1) && h('span', {}, p.name)];
    if (p.kind === 'shop' && wid > 24) return [icon('shopping-cart', { size: 20 }), wid > guess('zakupy', 1) && h('span', {}, 'zakupy')];
    const n = { sleep: 'Sen', work: p.name }[p.kind]; return [n && wid > guess(n) && h('span', {}, n)];   // pozostałe wieże są za niskie na podpis
  }
  // Podpis, który mimo szacunku się nie mieści, znika — zostaje litera albo ikona
  function fit() {
    if (!el.isConnected) return;
    // Najpierw wszystkie pomiary, potem usuwanie — inaczej każda wieża wymusza ponowne przeliczenie układu (D-135)
    const over = [];
    for (const x of towers) { if (x.el.hidden) continue; const s = x.el.querySelector(':scope > span:not(.hz-win)'); if (s && /** @type {HTMLElement} */ (s).offsetLeft + /** @type {HTMLElement} */ (s).offsetWidth > x.room - 2) over.push([x, s]); }
    for (const [x, s] of over) { s.remove(); mark(x); }
  }
  const mark = x => { const k = [...x.el.children].filter(c => !c.classList.contains('hz-win')); x.el.classList.toggle('is-bare', !k.length); x.el.classList.toggle('is-ic', k.length === 1 && k[0].tagName.toLowerCase() === 'svg'); };

  function draw() {
    const [a, b] = span(), alt = sunAlt(date, t), cols = skyColors(alt), x = X(t), day = alt > -.833;
    sky.style.setProperty('--glow', alt > 3 ? mix(cols[3], '#ffffff', .4) : alt > -8 ? '#fff0c8' : mix(cols[3], '#dfe6ff', .55));
    o.onSky(cols, x / W);
    // droga słońca: kropki co 15 minut, wysokość ściśnięta tak, by nie wchodziła na nagłówek
    const { rise, set } = sunTimes(date), k = wide() ? 6.4 : 5.4, top = wide() ? 190 : 132, Y = m => top * (1 - Math.exp(-Math.max(0, sunAlt(date, m)) * k / top));
    const step = near || wide() ? 60 : 180, inView = q => q > 12 && q < W - 12, hours = []; for (let m = Math.ceil(a / step) * step; m <= b; m += step) if (inView(X(m))) hours.push(m);
    arc.replaceChildren(...Array.from({ length: Math.ceil((set - rise) / 15) }, (_, i) => rise + i * 15).filter(m => m > a && m < b).map(m => h('i', { style: { left: `${X(m).toFixed(1)}px`, bottom: `${Y(m).toFixed(1)}px` } })));
    const showNow = near || o.live || picked; sun.hidden = !day || !showNow; sun.style.left = `${x}px`; sun.style.bottom = `${Y(t)}px`;
    beam.style.left = needle.style.left = `${x}px`; needle.hidden = beam.hidden = !showNow; beam.classList.toggle('is-day', day);
    for (const w of towers) {
      const { p, el: e } = w, x0 = Math.max(near ? -60 : 0, X(p.m0)), x1 = Math.min(near ? W + 60 : W, X(near ? p.m1 : Math.min(p.m1, 1440))), wd = x1 - x0 - 2, cur = showNow && p.m0 <= t && t < p.m1;
      e.hidden = wd <= 0 || x1 < 0 || x0 > W; if (e.hidden) continue;
      e.classList.toggle('is-now', cur); e.style.left = `${x0}px`; e.style.width = `${Math.max(2, wd)}px`;
      let left = Math.max(0, -x0); const passed = x - x0, tail = near && cur && passed >= wd * .55;   // podpis zostaje w kadrze i nie wchodzi pod wskazówkę
      if (near && cur && !tail) left = Math.max(left, passed + 4);
      const wid = (tail ? passed - 4 : wd) - left, kids = label(w, wid).filter(Boolean);
      e.style.setProperty('--gone', `${cur ? Math.max(0, Math.min(1, passed / wd)) * 100 : 0}%`); e.style.setProperty('--left', `${left}px`); w.room = tail ? passed - 5 : wd;
      e.replaceChildren(...kids); if (w.win && wd > 15) e.append(w.win); mark(w);
    }
    // podziałka godzin, dawki i wschód/zachód
    const N = hours.filter(m => !(showNow && Math.abs(X(m) - x) < 34)).map(m => h('time', { style: { left: `${X(m)}px` } }, String(m / 60 % 24)));
    if (showNow) N.push(h('time', { class: 'is-now', style: { left: `${Math.max(20, Math.min(W - 20, x))}px` } }, hm(t)));
    const by = {}; for (const d of o.doses) (by[d.time] ||= []).push(d);
    for (const [at, l] of Object.entries(by)) { const q = X(toMin(at)); if (q >= 0 && q <= W) N.push(h('span', { class: 'hz-dose', 'data-domain': 'care', style: { left: `${q}px` } }, l.map(d => h('i', { class: o.taken(d) ? 'is-on' : '' })))); }
    for (const [m, n] of [[rise, 'wschód'], [set, 'zachód']]) { const q = X(Number(m)); if (q > 0 && q < W && !(showNow && Math.abs(q - x) < 60)) N.push(h('span', { class: 'hz-suntime', style: { left: `${Math.max(66, Math.min(W - 62, q))}px` } }, `${n} ${hm(Number(m))}`)); }
    rest.replaceChildren(...N);
    const c = P.find(p => p.m0 <= t && t < p.m1);
    rail.setAttribute('aria-valuemin', String(lo())); rail.setAttribute('aria-valuemax', '1439'); rail.setAttribute('aria-valuenow', String(Math.max(lo(), Math.round(t))));
    rail.setAttribute('aria-valuetext', c ? `${c.from}–${c.to}, ${c.b ? `${KIND_NAME[c.kind]} blok ${c.b.blok}: ` : ''}${c.name}` : hm(t));
    fit();
  }
  const lo = () => Math.min(P[0]?.m0 ?? 0, Math.max(0, Math.round(o.t)));
  const set = (m, pick = false) => { if (pick) picked = true; t = Math.max(lo(), Math.min(1439, Math.round(m))); draw(); };
  // Przejazd do wybranej chwili: pasek jedzie, a niebo zmienia się po drodze według położenia słońca (bez ruchu — od razu)
  function glide(from, to) {
    if (reduced()) return; const d0 = from + 0, start = to - Math.max(-300, Math.min(300, to - d0)), ms = 520 + Math.min(700, Math.abs(to - start) * 4), t0 = performance.now(); let on = true;
    rail.addEventListener('pointerdown', () => { on = false; }, { once: true });
    const frame = n => { if (!on || !el.isConnected) return; const k = Math.min(1, Math.max(0, n - t0) / ms); set(to + (start - to) * (1 - k) ** 3); if (k < 1) requestAnimationFrame(frame); };
    set(start); requestAnimationFrame(frame);
  }
  /** @type {{ x:number, t:number, moved:boolean, span:number[] } | null} */ let drag = null;
  rail.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, t, moved: false, span: span() }; rail.setPointerCapture?.(e.pointerId); });
  rail.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; if (!o.live) return; drag.moved = true; set(drag.t + (near ? -dx : dx) * (drag.span[1] - drag.span[0]) / W); });
  const end = e => { if (!drag) return; const s = drag; drag = null; if (e.type === 'pointercancel') { t = s.t; draw(); return; }
    if (!s.moved) { const m = s.span[0] + (e.clientX - rail.getBoundingClientRect().left) / W * (s.span[1] - s.span[0]), p = P.find(q => q.m0 <= m && m < q.m1); if (!p) return; t = o.live && p.m0 <= o.now && o.now < p.m1 ? o.now : p.m0; }
    o.onPick(t, false, s.t); };
  rail.addEventListener('pointerup', end); rail.addEventListener('pointercancel', end);
  rail.addEventListener('keydown', e => { if (!near && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); o.onPick(t, false, t); return; } const i = P.findIndex(p => p.m0 <= t && t < p.m1), n = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: P.length - 1 }[e.key]; if (n == null) return; e.preventDefault(); if (P[n]) o.onPick(P[n].m0, true, t); });
  size(); draw();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { const w = el.clientWidth; if (!w || Math.abs(w - W) < 1) return; W = w; size(); draw(); }) : null; ro?.observe(el);
  globalThis.document?.fonts?.ready?.then(fit);
  return { el, rail, set, glide, now: m => { o.now = m; }, fit };
}

const HEIGHT = { mpw: 100, cfa: 100, thesis: 100, studies: 100, exam: 100, train: 82, work: 62, meal: 40, shop: 40, sleep: 30, home: 14, free: 14 };
/** Sylwetka dnia (06:45–24:00): niebo tej daty i punkty jako wieże; ta sama miara godzin w każdym dniu. Ozdoba — treść obok zawsze tekstem. */
export function silhouette(date, points, state, { from = 405, to = 1440 } = {}) {
  const pr = m => (Math.max(from, Math.min(to, m)) - from) / (to - from) * 100;
  return h('div', { class: 'hz-sil', 'aria-hidden': 'true' }, skyBand(skyRange(date, from, to, 32)), h('span', { class: 'hz-sil-w' }, points.filter(p => p.m0 < to && p.m1 > from).map(p =>
    h('i', { class: `is-${state(p)}`, 'data-domain': p.domain, 'data-kind': p.kind, style: { left: `${pr(p.m0).toFixed(2)}%`, width: `calc(${(pr(p.m1) - pr(p.m0)).toFixed(2)}% - 1.5px)`, height: `${HEIGHT[p.kind] || 14}%` } }, p.b ? p.b.blok : null))));
}

