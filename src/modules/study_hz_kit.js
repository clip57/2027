// D-128 („Horyzont”, etap 3): stan widoku Nauki — plan, odhaczenia, wiersze bloków i punktowe odświeżanie. Zapisy te same co w stylu „Poprzedni” (study_data.js).
import { h, plural } from '../ui/dom.js';
import { swap } from '../ui/patch.js';
import { nb } from '../ui/hz.js';
import { addDays, dayShort, shortDate } from '../core/dates.js';
import { minLabel, toMin } from '../core/calc/now.js';
import { studyState } from './study_data.js';
import { blocksText, model, n, read } from './dzis_hz_kit.js';
import { blockRow } from './dzis_hz_rows.js';

const WIDE = globalThis.matchMedia?.('(min-width: 1000px)');
let redraw = null;   // zmiana szerokości przez próg 1000 px (obrót tabletu, okno na komputerze): układ widoku jest inny, więc przerysowanie
WIDE?.addEventListener?.('change', () => redraw?.());
export const isWide = () => !!WIDE?.matches;

export const dateText = d => `${dayShort(d)} ${shortDate(d)}`;
export const pagesText = k => n(k, 'strona', 'strony', 'stron');
// Czas z godzin bloku, strony z odczytu bloku (pola liczbowe planu nie trafiają do pakietu — plan-split.js)
export const lengthOf = b => toMin(b.godz.slice(6, 11)) - toMin(b.godz.slice(0, 5));
export const minutesOf = l => l.reduce((a, b) => a + lengthOf(b), 0);
export const pagesOf = l => l.reduce((a, b) => a + read(b).pages, 0);
/** „5 h 18 min, 60 stron” */
export const loadText = l => [minLabel(minutesOf(l)), pagesOf(l) > 0 && pagesText(pagesOf(l))].filter(Boolean).join(', ');
/** „4 z 6 bloków” */
export const ofBlocks = (k, z) => `${k} z ${z} ${plural(z, 'bloku', 'bloków', 'bloków')}`;
export const mute = (...t) => h('p', { class: 'hz-mute' }, t.map(x => (typeof x === 'string' ? nb(x) : x)));

/** Stan widoku planu `P`: `c` — model wierszy z „Dziś”, `done`, `late`, `pace`, `tm`; `row()` rejestruje wiersze, `on()` fragmenty do odświeżenia po zapisie. */
export function studyModel(root, ctx, P) {
  const rows = [], subs = [], par = new URLSearchParams(ctx.params);
  const s = /** @type {any} */ ({ ctx, P, D: P.D, today: ctx.today, wide: isWide(), par });
  // Zapis w wierszu odświeża tylko zmienione fragmenty; gdy widoku już nie ma (np. „Cofnij” po przejściu dalej) — zwykłe przerysowanie
  const own = { ...ctx, rerender: () => { if (root.isConnected) after(); else ctx.rerender(); } };
  const derive = () => { s.c = Object.assign(s.c || {}, model(own, ctx.today)); Object.assign(s, studyState(P, ctx.store, ctx.today)); s.done = new Set(s.done); };
  derive(); redraw = () => root.isConnected && ctx.rerender();
  s.isDone = b => s.done.has(b.nr); s.count = l => l.filter(s.isDone).length; s.lateIn = l => l.filter(b => b.data < ctx.today && !s.isDone(b)).length;
  s.url = (o = {}) => { const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== '' && v !== false).map(([k, v]) => [k, String(v)])).toString(); return `#/${P.id}${q ? `?${q}` : ''}`; };
  s.dayUrl = (d, o = {}) => s.url({ d: d === ctx.today ? null : d, ...o });
  // Filtry w adresie bez przerysowania strony (wpis historii zachowuje swój znacznik przewinięcia)
  s.keep = o => { for (const [k, v] of Object.entries(o)) if (v) par.set(k, v); else par.delete(k); history.replaceState(history.state, '', `#/${P.id}?${par}`); };
  s.row = (b, o = {}) => { const el = blockRow(s.c, b, o); rows.push({ el, b, o }); return el; };
  s.rows = (l, o) => h('div', { class: 'hz-rows' }, l.map(b => s.row(b, o)));
  s.on = f => { subs.push(f); return f; };
  function after() {
    const prev = s.done; derive(); const changed = new Set(s.D.bloki.filter(b => prev.has(b.nr) !== s.done.has(b.nr)).map(b => b.nr));
    for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; if (!r.el.isConnected) { rows.splice(i, 1); continue; }
      if (changed.has(r.b.nr)) { const next = blockRow(s.c, r.b, r.o); next.style.cssText = r.el.style.cssText; swap(r.el, next); r.el = next; } }
    subs.forEach(f => f(changed));
  }
  return s;
}

/** Trwający albo najbliższy niewykonany blok planu (dziś po bieżącej godzinie, potem kolejne dni). */
export function nearest(s) {
  const by = s.P.byDay, free = (d, from = '') => (by[d] || []).filter(b => !s.isDone(b) && b.godz.slice(6, 11) > from).sort((a, b) => (a.godz < b.godz ? -1 : 1))[0];
  const now = free(s.today, s.c.hhmm); if (now) return now;
  for (let d = addDays(s.today, 1); d <= s.D.stat.end; d = addDays(d, 1)) { const b = free(d); if (b) return b; }
  return null;
}
export { blocksText };
