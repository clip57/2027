// D-129: części widoku treningu wspólne dla obu wyglądów — pasek przerwy, mapa i opis mięśni, okno techniki, okna „System kolana” i „Sauna”.
import { h } from '../ui/dom.js';
import { rich } from '../ui/text.js';
import { sheet } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { movementPlayer } from '../ui/movement.js';
import { bodyMap, MUSCLE_PL } from '../ui/bodymap.js';
import { timersChanged } from '../ui/signal.js';
import { restNow, restSignal, restStale, setRest } from '../ui/live.js';
import { M, T } from './trening_data.js';
import { sheetBody } from './trening_sheets.js';

const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function restBar() {
  let rest = restNow();
  if (!rest) return null;
  if (restStale(rest)) { setRest(null); return null; } // dawno zakończona — nie wracamy do niej
  const time = h('strong', { class: 'tr-rest-t' }), note = h('span', { class: 'tr-rest-n' }), fill = h('span', { class: 'tr-rest-fill' });
  const live = h('span', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  let ready = false;
  const bar = h('section', { class: 'tr-rest', 'aria-label': 'Przerwa między seriami' },
    h('span', { class: 'tr-rest-ic' }, icon('timer', { size: 20 })),
    h('div', { class: 'tr-rest-main' }, note, time, h('span', { class: 'tr-rest-next' }, `Następnie: ${rest.next.e.name} · seria ${rest.next.set} z ${rest.next.of}`),
      h('span', { class: 'tr-rest-bar', role: 'presentation' }, fill)),
    h('div', { class: 'tr-rest-act' },
      h('button', { onclick: () => { rest.min += 30; rest.max += 30; ready = false; rest.signaled = false; tick(); timersChanged(); } }, '+30 s'),
      h('button', { 'aria-label': 'Pomiń przerwę', onclick: () => { bar.remove(); setRest(null); } }, icon('skip-forward', { size: 18 }), h('span', {}, 'Pomiń'))),
    live);
  function tick() {
    if (restNow() !== rest) return false;   // przerwa zakończona albo zastąpiona (np. w pigułce „na żywo”)
    const el = (Date.now() - rest.start) / 1000, left = rest.min - el;
    time.textContent = left > 0 ? mmss(Math.ceil(left)) : `+${mmss(-left)}`;
    fill.style.width = `${Math.min(100, (el / rest.min) * 100)}%`;
    note.textContent = left > 0 ? `Przerwa · plan ${rest.label}` : el < rest.max ? `Możesz zaczynać · plan ${rest.label}` : 'Przerwa zakończona';
    bar.classList.toggle('is-ready', left <= 0);
    if (left <= 0 && !ready) {
      ready = true; live.textContent = `Przerwa zakończona. Następnie: ${rest.next.e.name}, seria ${rest.next.set}.`;
      restSignal();   // raz na przerwę, tylko w chwili końca (nie po powrocie do widoku); „+30 s” — ponownie (wspólne z pigułką)
    }
    return true;
  }
  tick();
  const id = setInterval(() => { if (restNow() !== rest || !bar.isConnected) { clearInterval(id); if (bar.isConnected && !restNow()) bar.remove(); } else tick(); }, 1000); // nowy widok = nowy pasek
  return bar;
}

export const muscleLegend = m => h('div', { class: 'bm-legend' },
  h('p', {}, h('span', { class: 'sw sw-p' }), h('strong', {}, 'Główne: '), m.primary.map(x => MUSCLE_PL[x] || x).join(', ') || '—'),
  m.secondary.length > 0 && h('p', {}, h('span', { class: 'sw sw-s' }), h('strong', {}, 'Pomocnicze: '), m.secondary.map(x => MUSCLE_PL[x] || x).join(', ')));

/** Technika ćwiczenia: ruch, mapa mięśni, ustawienie, punkty, zakres, błędy, wideo — treść okna, a w „Horyzoncie” także rozwijanej części ćwiczenia. */
export function techniqueBody(name, size = 'lg') {
  const i = T.info[name], m = M[name];
  return [
    h('p', { class: 'muted' }, `${i.en} · ${i.p}${i.ft ? ` · ${i.ft}` : ''}`),
    h('h3', {}, 'Jak wykonać — schemat ruchu'),
    movementPlayer(name),
    m && h('div', { class: 'tech-map' }, bodyMap(m, { size }), muscleLegend(m),
      h('p', { class: 'muted small' }, `Mięśnie: free-exercise-db (domena publiczna), rekord „${m.src_name}”${m.match === 'closest' ? ' — najbliższy odpowiednik w zbiorze' : ''}.`)),
    i.s && h('p', {}, h('strong', {}, 'Ustawienie: '), i.s),
    i.c?.length && [h('h3', {}, 'Kluczowe punkty'), h('ul', { class: 'tech-list' }, i.c.map(x => h('li', {}, x)))],
    i.r && h('p', {}, h('strong', {}, 'Zakres ruchu: '), rich(i.r)),
    i.e?.length && [h('h3', {}, 'Najczęstsze błędy'), h('ul', { class: 'tech-list err' }, i.e.map(x => h('li', {}, x)))],
    i.m && h('p', { class: 'muted' }, h('strong', {}, 'Ruch: '), i.m),
    i.vid?.length && [h('h3', {}, 'Wideo'), h('ul', { class: 'tech-list' }, i.vid.map(([id, who, title]) =>
      h('li', {}, h('a', { href: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, target: '_blank', rel: 'noopener' }, title), ` — ${who}`)))]];
}
export const techniqueDialog = name => sheet(name, ...techniqueBody(name));

function infoDialog(text) {
  const [title, ...rest] = text.replace(/\s*✕\s*/, '|').split('|');
  sheet(title.trim(), h('p', { class: 'sheet-text' }, rest.join(' ').trim()));
}

// M4 (D-114): ikony arkuszy z danych (emoji w training.json → ikona Lucide; tekst danych bez zmian)
const SHEET_IC = { '🦵': 'bone', '♨️': 'thermometer-sun' };
// Arkusze (System kolana, Sauna): z danych ustrukturyzowanych (D-105); awaryjnie — dawny, spłaszczony tekst
/** @type {{ label: string, ic?: string, open: () => void }[]} */
export const SHEETS = T.sheetsData
  ? T.sheetsData.map(sh => ({ label: sh.title, ic: SHEET_IC[sh.icon] || 'info', open: () => sheet(sh.title, ...sheetBody(sh)) }))
  : T.sheets.filter(s => s.length > 5).map(sh => ({ label: sh.split('✕')[0].trim(), open: () => infoDialog(sh) }));
/** Mięśnie całej sesji: główne i pomocnicze (bez powtórzeń). */
export function sessionMuscles(plan) {
  const l = plan.filter(x => x.n > 0), primary = [...new Set(l.flatMap(x => M[x.e.name]?.primary || []))];
  return { primary, secondary: [...new Set(l.flatMap(x => M[x.e.name]?.secondary || []))].filter(m => !primary.includes(m)) };
}
