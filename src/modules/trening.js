// Moduł Trening (Etap 5): plan z TRENING.html (= REKOMPOZYCJA s.9–17), faza z kalendarza (D-017),
// dziennik serii (wykonana, ciężar, powtórzenia, RIR) zapisywany trwale zdarzeniami train.set (D-008),
// mapa mięśni z free-exercise-db (domena publiczna).
import { h, clear, add, fmt, plural, numberOf } from '../ui/dom.js';
import { kgReps, parts, rich } from '../ui/text.js';
import { checkBtn } from '../ui/check.js';
import { progressRing, segmented, section, statGrid, stat, sheet } from '../ui/components.js';
import { unlockAudio, timersChanged } from '../ui/signal.js';
import { restNow, setRest, restStale, restSignal } from '../ui/live.js';
import { icon } from '../ui/icons.js';
import { movementPlayer } from '../ui/movement.js';
import { barChart, lineChart, sparkline } from '../ui/charts.js';
import { sessions, weekly, muscleSets, exerciseHistory, records, streakWeeks, weekStart, restSeconds, nextSet, TRAIN_FROM } from '../core/calc/training.js';
import { bodyMap, MUSCLE_PL } from '../ui/bodymap.js';
import { SRC } from '../core/data.js';
import { resolveDay, dayPlan, PLAN_START, PLAN_END, TRAIN_START } from '../core/resolver.js';
import { addDays, headDate, listDate, weekday, longDate, shortDate } from '../core/dates.js';
import muscles from '../data/muscles.json' with { type: 'json' };
import { region, swap } from '../ui/patch.js';
import { sheetBody, phaseList, phaseLabel, dayNoteCard } from './trening_sheets.js';
import { sessionLog } from './trening_log.js';
import { summarize } from '../core/trainlog.js';
import { renderFocus } from './trening_focus.js';

const T = SRC.training;
const M = muscles.exercises;
/** @type {[string, string, number][]} */
const TABS = [['pon', 'PN', 1], ['wt', 'WT', 2], ['sr', 'ŚR', 3], ['czw', 'CZW', 4], ['pt', 'PT', 5], ['sob', 'SOB', 6], ['nd', 'ND', 7]];
const strip = html => (html || '').replace(/<[^>]+>/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const serie = n => (n === 1 ? 'seria' : n >= 2 && n <= 4 ? 'serie' : 'serii');
// Parametry ćwiczenia z planu (wiersz źródłowy `raw` ma pierwszeństwo — zawiera też zakres ruchu i progresję).
export const spec = e => (e.raw ? { reps: e.raw[2], rir: e.raw[3], rest: e.raw[4], range: e.raw[5], prog: e.raw[6] } : { reps: e.reps, rir: e.rir, rest: e.rest });
const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// Licznik przerwy między seriami (D-068): stan wyłącznie interfejsu, w pamięci karty — nie trafia do dziennika zdarzeń
// ani do pliku synchronizacji. Czas liczony od znacznika startu (poprawny także po wygaszeniu ekranu telefonu).
// D-114: stan wspólny z pigułką „na żywo” (ui/live.js) — przerwa widoczna i sygnalizowana także w innych modułach.
export function startRest(e, set, of, date, next, href = location.hash) {   // D-126: z „Dziś” — odnośnik do trybu skupienia treningu
  const r = restSeconds(spec(e).rest);
  setRest(r && next ? { key: `${date}|${e.id}|${set}`, date, name: e.name, set, of, next, start: Date.now(), ...r, label: spec(e).rest, href } : null);
  if (restNow()) unlockAudio();   // odhaczenie serii = gest użytkownika — Safari odblokowuje dźwięk sygnału końca przerwy (F-T1)
}
function restBar() {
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

// Czas treningu: stoper (start/stop zapisywany w dzienniku) lub wpis ręczny w minutach (zdarzenie train.session).
function sessionTimer(store, date, ctx, msg) {
  if (!store) return null;
  const cur = store.state.trainSessions[date] || {};
  const running = cur.start && !cur.end;
  const saveSess = async (patch, note = null) => {
    try { await store.record('train.session', { date, start: cur.start ?? null, end: cur.end ?? null, minutes: cur.minutes ?? null, ...patch }); ctx.rerender(); if (note) ctx.flash(note, 'info'); }
    catch (e) { clear(msg).append(h('div', { class: 'banner err' }, e.message)); }
  };
  // B4 (audyt 23.10.2026): stoper zapomniany na ponad MAX_MIN (jak pole ręczne) dawał ≥ 1440 min — zapis odrzucany, stopera nie dało się zatrzymać.
  // Teraz zatrzymanie zawsze się zapisuje; czas nierealny (lub nieczytelny początek) — bez minut, z prośbą o wpis ręczny.
  const MAX_MIN = 600;
  const stop = () => {
    const end = new Date().toISOString(), m = Math.max(1, Math.round((Date.parse(end) - Date.parse(cur.start)) / 60000));
    if (Number.isFinite(m) && m <= MAX_MIN) return saveSess({ end, minutes: m });
    return saveSess({ end, minutes: cur.minutes ?? null }, `Stoper działał ${Number.isFinite(m) ? `${Math.floor(m / 60)} h ${m % 60} min` : 'zbyt długo'} — zatrzymany bez zapisu czasu. Wpisz czas treningu ręcznie (pole „lub wpisz”).`);
  };
  const clock = h('strong', { class: 'tm-clock' });
  if (running) {
    const tick = () => { const m = Math.max(0, (Date.now() - Date.parse(cur.start)) / 60000); clock.textContent = `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}:${String(Math.floor((m * 60) % 60)).padStart(2, '0')}`; };
    tick(); const id = setInterval(() => (clock.isConnected ? tick() : clearInterval(id)), 1000);
  }
  const minutes = h('input', { type: 'number', min: '0', max: '600', step: '1', inputmode: 'numeric', value: cur.minutes ?? '', placeholder: 'min', 'aria-label': 'Czas treningu w minutach',
    // Wpis ręczny kończy też działający stoper (B4) — inaczej zostawał „start” bez „end” i stoper biegł dalej
    onchange: e => { const n = numberOf(e.target), v = n == null ? null : Math.round(n); if (Number.isNaN(v)) return badNum(e.target, cur.minutes, msg); if (v === null || (v >= 0 && v < 1440)) saveSess({ minutes: v, ...(running && { end: new Date().toISOString() }) }); } });
  return h('div', { class: 'hero-tr-map tm' },
    h('div', {}, h('p', { class: 'eyebrow' }, 'Czas treningu'),
      running ? h('p', { class: 'tm-run' }, clock, h('span', { class: 'muted' }, ` od ${new Date(cur.start).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`))
        : h('p', { class: 'muted' }, cur.minutes ? `Zapisano: ${cur.minutes} min` : 'Nie zapisano czasu')),
    h('div', { class: 'row' },
      running ? h('button', { class: 'primary', onclick: stop }, icon('square', { size: 18 }), h('span', {}, 'Zakończ trening'))
        : h('button', { onclick: () => saveSess({ start: new Date().toISOString(), end: null }) }, icon('play', { size: 18 }), h('span', {}, cur.minutes ? 'Uruchom ponownie' : 'Rozpocznij trening')),
      h('label', { class: 'tm-man' }, h('span', {}, 'lub wpisz:'), minutes, h('span', {}, 'min'))));
}

// W2: wpis nieodczytany przez przeglądarkę (np. „62,5”, gdy pole nie przyjmuje przecinka) — bez zapisu (wcześniej zapisywał się jako puste pole
// i kasował wartość), komunikat i przywrócenie poprzedniej wartości
function badNum(el, prev, msg) {
  el.value = prev ?? '';
  clear(msg).append(h('div', { class: 'banner err', role: 'alert' }, 'Nie odczytano liczby — wpisz ją jeszcze raz (np. 62,5). Poprzednia wartość bez zmian.'));
}
const sheetDialog = sheet;   // wspólny arkusz: nazwa dostępna, usunięcie po Esc (B3)

const muscleLegend = m => h('div', { class: 'bm-legend' },
  h('p', {}, h('span', { class: 'sw sw-p' }), h('strong', {}, 'Główne: '), m.primary.map(x => MUSCLE_PL[x] || x).join(', ') || '—'),
  m.secondary.length > 0 && h('p', {}, h('span', { class: 'sw sw-s' }), h('strong', {}, 'Pomocnicze: '), m.secondary.map(x => MUSCLE_PL[x] || x).join(', ')));

export function techniqueDialog(name) {
  const i = T.info[name], m = M[name];
  sheetDialog(name,
    h('p', { class: 'muted' }, `${i.en} · ${i.p}${i.ft ? ` · ${i.ft}` : ''}`),
    h('h3', {}, 'Jak wykonać — schemat ruchu'),
    movementPlayer(name),
    m && h('div', { class: 'tech-map' }, bodyMap(m, { size: 'lg' }), muscleLegend(m),
      h('p', { class: 'muted small' }, `Mięśnie: free-exercise-db (domena publiczna), rekord „${m.src_name}”${m.match === 'closest' ? ' — najbliższy odpowiednik w zbiorze' : ''}.`)),
    i.s && h('p', {}, h('strong', {}, 'Ustawienie: '), i.s),
    i.c?.length && [h('h3', {}, 'Kluczowe punkty'), h('ul', { class: 'tech-list' }, i.c.map(x => h('li', {}, x)))],
    i.r && h('p', {}, h('strong', {}, 'Zakres ruchu: '), rich(i.r)),
    i.e?.length && [h('h3', {}, 'Najczęstsze błędy'), h('ul', { class: 'tech-list err' }, i.e.map(x => h('li', {}, x)))],
    i.m && h('p', { class: 'muted' }, h('strong', {}, 'Ruch: '), i.m),
    i.vid?.length && [h('h3', {}, 'Wideo'), h('ul', { class: 'tech-list' }, i.vid.map(([id, who, title]) =>
      h('li', {}, h('a', { href: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, target: '_blank', rel: 'noopener' }, title), ` — ${who}`)))]);
}

function infoDialog(text) {
  const [title, ...rest] = text.replace(/\s*✕\s*/, '|').split('|');
  sheetDialog(title.trim(), h('p', { class: 'sheet-text' }, rest.join(' ').trim()));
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

// M4 (D-114): ikony arkuszy z danych (emoji w training.json → ikona Lucide; tekst danych bez zmian)
const SHEET_IC = { '🦵': 'bone', '♨️': 'thermometer-sun' };
const VIEWS = [{ value: 'sesja', label: 'Trening' }, { value: 'stat', label: 'Statystyki' }, { value: 'historia', label: 'Historia' }];

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderTrening(root, ctx) {
  const view = ctx.params.get('v') || 'sesja';
  // D-114: tryb skupienia — pełny ekran bez przełącznika widoków (te same zapisy serii, ta sama przerwa)
  if (view === 'fokus') return renderFocus(root, ctx, { spec, lastResult, startRest, techniqueDialog });
  // M2 (audyt 10.11.2026): Statystyki i Historia z nagłówkiem strony (h1) — w widoku sesji tytułem jest nazwa sesji dnia
  if (view !== 'sesja') add(root, h('header', { class: 'tr-head' }, h('h1', {}, view === 'stat' ? 'Statystyki treningów' : 'Historia treningów')));
  add(root, h('div', { class: 'controls' }, segmented('Widok', VIEWS, view, v => { location.hash = `#/trening?v=${v}`; })));
  if (view === 'stat') return renderStats(root, ctx);
  if (view === 'historia') return renderHistory(root, ctx);
  return renderSession(root, ctx);
}

function renderSession(root, ctx) {
  const { store, today } = ctx;
  const date = ctx.params.get('d') || today;
  // U4 (audyt 23.10.2026): pasek dni z tygodnia WYBRANEGO dnia (np. otwartego z Kalendarza albo Historii), nie zawsze bieżącego
  const monday = addDays(date, 1 - weekday(date)), thisMonday = addDays(today, 1 - weekday(today));
  const r = resolveDay(date);
  const key = r.session;   // sesja dnia z planu tygodnia i wyjątków dat (D-087); null = bez treningu
  const phase = r.phase ?? 0;
  const msg = h('div', { role: 'status', 'aria-live': 'polite' });
  let log = store?.state?.train || {};
  // Zapisy szeregowane w kolejce: kolejny zapis tej samej serii widzi wynik poprzedniego.
  let queue = Promise.resolve();
  /** @param {any} ex @param {any} set @param {any} patch @param {boolean | 'point'} [rerender] */
  const save = (ex, set, patch, rerender = false) => (queue = queue.then(() => saveNow(ex, set, patch, rerender)));
  const saveNow = async (ex, set, patch, rerender) => {
    if (!store) return;
    // Bieżący stan z magazynu (nie z chwili renderowania) — inaczej zapis ciężaru kasowałby odhaczenie serii.
    const cur = store.state.train[`${date}|${ex}|${set}`] || { done: false, kg: null, reps: null, rir: null };
    try {
      await store.record('train.set', { date, ex, set, done: cur.done, kg: cur.kg ?? null, reps: cur.reps ?? null, rir: cur.rir ?? null, ...patch });
      if (rerender === 'point') refresh(ex); else if (rerender) ctx.rerender();
      else if ('kg' in patch || 'reps' in patch) progressOnly(ex);   // F-T2: tylko linia postępu (fokus w polu zostaje)
    } catch (e) { clear(msg).append(h('div', { class: 'banner err' }, e.message)); }
  };
  const exercises = T.days[key] || [];
  const plan = exercises.map(e => ({ e, n: e.series[String(phase)] }));
  const total = plan.reduce((a, x) => a + x.n, 0);
  // Stan pochodny serii — przeliczany po odhaczeniu serii (P2: punktowe odświeżanie zamiast przerysowania widoku)
  let done, nx, sessNow;
  const derive = () => {
    done = plan.reduce((a, x) => a + [...Array(x.n)].filter((_, i) => log[`${date}|${x.e.id}|${i + 1}`]?.done).length, 0);
    nx = nextSet(plan, log, date);
    // Podsumowanie sesji tylko z wpisów tego dnia (ten sam wynik co z całego dziennika, bez przeglądania go w całości)
    const dayLog = {};
    for (const k in log) if (k.startsWith(`${date}|`)) dayLog[k] = log[k];
    const sess = store?.state?.trainSessions?.[date];
    sessNow = sessions(dayLog, sess ? { [date]: sess } : {}).find(x => x.date === date);
  };
  derive();
  const sessionMuscles = { primary: [...new Set(plan.filter(x => x.n > 0).flatMap(x => M[x.e.name]?.primary || []))] };
  sessionMuscles.secondary = [...new Set(plan.filter(x => x.n > 0).flatMap(x => M[x.e.name]?.secondary || []))].filter(m => !sessionMuscles.primary.includes(m));
  // Arkusze (System kolana, Sauna): z danych ustrukturyzowanych (D-105); awaryjnie — dawny, spłaszczony tekst
  /** @type {{ label: string, ic?: string, open: () => void }[]} */
  const sheets = T.sheetsData
    ? T.sheetsData.map(sh => ({ label: sh.title, ic: SHEET_IC[sh.icon] || 'info', open: () => sheetDialog(sh.title, ...sheetBody(sh)) }))
    : T.sheets.filter(s => s.length > 5).map(sh => ({ label: sh.split('✕')[0].trim(), open: () => infoDialog(sh) }));
  // „Ostatnio” = wyniki z dni wcześniejszych niż ten dzień — zapisy tego dnia ich nie zmieniają, więc liczone raz na widok (P2)
  const lastMemo = new Map();
  const lastOf = exId => { if (!lastMemo.has(exId)) lastMemo.set(exId, lastResult(log, exId, date)); return lastMemo.get(exId); };
  const lastLine = e => { const l = lastOf(e.id); return l ? ` · ostatnio ${l.sets.map(kgReps).join(' · ')}` : ''; };

  // --- przełączanie tygodni (U4; w granicach planu, ← → na komputerze) i pasek dni z nazwami sesji
  const wk = n => `#/trening?d=${addDays(date, 7 * n)}`;
  add(root, h('div', { class: 'row daynav tr-weeknav' },
    monday > addDays(PLAN_START, 1 - weekday(PLAN_START)) && h('a', { class: 'btn dz-nav tr-step', href: wk(-1), 'aria-label': 'Poprzedni tydzień' }, icon('chevron-left', { size: 18 }), h('span', {}, 'Poprzedni', h('span', { class: 'tr-long' }, ' tydzień'))),
    h('span', { class: 'tr-week' }, `Tydzień ${shortDate(monday)}–${shortDate(addDays(monday, 6))}`),
    monday !== thisMonday && h('a', { class: 'btn dz-nav tr-now', href: '#/trening' }, 'Ten tydzień'),
    addDays(monday, 7) <= PLAN_END && h('a', { class: 'btn dz-nav tr-step', href: wk(1), 'aria-label': 'Następny tydzień' }, h('span', {}, 'Następny', h('span', { class: 'tr-long' }, ' tydzień')), icon('chevron-right', { size: 18 }))));
  const days = h('div', { class: 'day-strip', role: 'tablist', 'aria-label': 'Dzień tygodnia' },
    TABS.map(([, lab, n]) => {
      const d = addDays(monday, n - 1), w = dayPlan(d);
      return h('a', { class: `ds${d === date ? ' is-on' : ''}${d === today ? ' is-today' : ''}`, href: `#/trening?d=${d}`, role: 'tab', 'aria-selected': String(d === date) },
        h('span', { class: 'ds-d' }, lab), h('span', { class: 'ds-t' }, shortDate(d)), h('span', { class: 'ds-s' }, w.outside ? '—' : w.sessionName.replace('Bez treningu, ', '')));
    }));
  add(root, days, msg);
  // wybrany dzień widoczny także na wąskim ekranie: przewinięcie samego paska w poziomie (bez przewijania strony — przerysowanie po zapisie serii)
  requestAnimationFrame(() => {
    const on = days.querySelector('.ds.is-on');
    if (!on || days.scrollWidth <= days.clientWidth) return;
    const a = days.getBoundingClientRect(), r = on.getBoundingClientRect();
    days.scrollLeft += r.left - a.left - (a.width - r.width) / 2;
  });

  // --- nagłówek sesji
  const hero = region(() => h('section', { class: 'hero-tr' },
    h('div', { class: 'hero-tr-main' },
      h('p', { class: 'eyebrow' }, parts(`${headDate(date)}${r.outside ? '' : ` · Faza ${phase}`}`)),
      h('h1', {}, r.sessionLabel),
      r.note && h('p', {}, r.note),
      total > 0 && h('p', { class: 'muted' }, `${exercises.filter((_, i) => plan[i].n > 0).length} ćwiczeń · ${total} ${serie(total)}`),
      h('div', { class: 'row' }, sheets.map(sh => h('button', { class: 'chip-b', onclick: sh.open }, sh.ic && icon(sh.ic, { size: 16 }), h('span', {}, sh.label))))),
    total > 0 && h('div', { class: 'hero-tr-side' }, progressRing(done, total, 'Wykonane serie'), h('span', { class: 'muted' }, `${done} / ${total} serii`)),
    // Następna seria z planu albo podsumowanie ukończonej sesji (wyłącznie z dziennika — D-069)
    total > 0 && (nx
      ? h('div', { class: 'tr-next' },
        h('div', {}, h('p', { class: 'eyebrow' }, done ? 'Następna seria' : 'Pierwsza seria'),
          h('p', { class: 'tr-next-t' }, `${nx.e.name} · seria ${nx.set} z ${nx.of}`),
          h('p', { class: 'muted' }, `plan: ${spec(nx.e).reps} powt. · RIR ${spec(nx.e).rir} · przerwa ${spec(nx.e).rest}${lastLine(nx.e)}`)),
        h('div', { class: 'tr-next-act' },
          // D-114: tryb skupienia — jedna seria naraz, duże cyfry, ekran nie gaśnie
          h('a', { class: 'btn primary tr-focus', href: `#/trening?v=fokus&d=${date}` }, icon('focus', { size: 18 }), h('span', {}, 'Tryb skupienia')),
          h('a', { class: 'btn', href: `#ex-${nx.e.id}` }, icon('chevron-down', { size: 18 }), h('span', {}, 'Przejdź do ćwiczenia'))))
      : h('div', { class: 'tr-next tr-done' },
        h('span', { class: 'tr-done-ic' }, icon('circle-check', { size: 22 })),
        h('div', {}, h('p', { class: 'tr-next-t' }, 'Sesja ukończona'),
          h('p', { class: 'muted' }, `${sessNow.sets} ${plural(sessNow.sets, 'seria', 'serie', 'serii')} · ${fmt(Math.round(sessNow.volume))} kg objętości · ${fmt(sessNow.reps)} powt.${sessNow.minutes ? ` · ${sessNow.minutes} min` : ' · czas nie zapisany'}`)))),
    !r.outside && sessionTimer(store, date, ctx, msg),
    total > 0 && h('div', { class: 'hero-tr-map' }, bodyMap(sessionMuscles, { size: 'md', title: 'Mięśnie w tej sesji' }), muscleLegend(sessionMuscles))));
  add(root, hero.el);

  if (!exercises.length) {
    add(root, h('div', { class: 'panel' },
      h('p', {}, r.dayType === 'rest_sauna2' ? 'Dzień bez treningu. Dwie rundy sauny według protokołu (arkusz „Sauna”). Kolagen, witamina C i tauryna przed sauną — godziny w Suplementacji.'
        : r.dayType === 'swim' ? 'Basen 55 min (5 rozgrzewka + 45 właściwa część + 5 schłodzenie).' : r.zero ? `Dzień zero — bez treningu. Treningi od ${longDate(addDays(date, 1))}.`
          : r.after ? `Poza planem — plan zakończył się ${longDate(PLAN_END)}.` : r.outside ? (PLAN_START === TRAIN_START ? `Poza planem — plan i treningi zaczynają się ${longDate(PLAN_START)}.` : `Poza planem — plan zaczyna się ${longDate(PLAN_START)}, treningi od ${longDate(TRAIN_START)}.`)
          : r.dayType === 'free' ? (date < TRAIN_START ? `Dzień bez treningu. Treningi od ${longDate(TRAIN_START)}.` : 'Dzień bez treningu.') : 'Brak zaplanowanych ćwiczeń.')));
    add(root, sessionLog(store, date, r, ctx, msg));   // D-106: basen (niedziela), czwartek z sauną, dni wolne — dziennik szczegółów
    return;
  }
  // Ćwiczenie spoza aktywnej fazy: zapis dobrowolny, wyraźnie oznaczony (opt: true).
  function optionalSets(e) {
    const rows = Object.values(log).filter(v => v.date === date && v.ex === e.id).sort((a, b) => a.set - b.set);
    return h('div', { class: 'opt' },
      h('p', { class: 'opt-note' }, icon('triangle-alert', { size: 16 }), ` To ćwiczenie nie jest elementem Fazy ${phase}. Zapis serii jest opcjonalny i oznaczany w statystykach.`),
      rows.length > 0 && h('div', { class: 'sets' }, h('div', { class: 'set set-h' }, h('span', {}, 'Seria'), h('span', {}, 'kg'), h('span', {}, 'powt.'), h('span', {}, 'RIR'), h('span', {})),
        rows.map(v => h('div', { class: `set${v.done ? ' is-done' : ''}` },
          checkBtn({ key: `${date}|${e.id}|${v.set}`, on: !!v.done, label: String(v.set), aria: `${e.name}, seria opcjonalna ${v.set} ${v.done ? 'wykonana' : 'do wykonania'}`,
            onclick: () => save(e.id, v.set, { done: !v.done, opt: true }, true) }),
          ...['kg', 'reps', 'rir'].map(field => h('input', { type: 'number', inputmode: 'decimal', step: field === 'kg' ? '0.5' : '1', min: '0',
            placeholder: field === 'kg' ? 'kg' : field === 'reps' ? 'powt.' : 'RIR', value: v[field] ?? '', 'aria-label': `${e.name}, seria opcjonalna ${v.set}: ${field}`,
            onchange: ev => { const x = numberOf(ev.target); if (Number.isNaN(x)) return badNum(ev.target, v[field], msg); if (x === null || Number.isFinite(x)) save(e.id, v.set, { [field]: x, opt: true }); } })),
          h('span', { class: 'set-copy-sp' })))),
      rows.length < 10 && h('button', { class: 'opt-add', onclick: () => save(e.id, rows.length + 1, { done: false, opt: true }, true) }, '+ Dodaj serię (opcjonalnie)'));
  }
  // Rozgrzewka i schłodzenie: numerowana lista (D-105); teksty następnego dnia, doklejone przez ekstrakcję na końcu schłodzenia, są w notatkach właściwego dnia
  const phaseBlock = (kind, label) => {
    const p = T[`${kind}Data`]?.[key], text = T[kind][key];
    if (!p && !text) return null;
    return h('details', { class: 'meal' }, h('summary', {}, h('span', { class: 'meal-n' }, p ? phaseLabel(kind, p) : label)),
      h('div', { class: 'why-body' }, p ? phaseList(p) : h('p', {}, text.replace(/^(Rozgrzewka|Schłodzenie) 10 min ▾\s*/, ''))));
  };
  add(root, dayNoteCard(T.dayNotes?.[key], key), sessionLog(store, date, r, ctx, msg), phaseBlock('warmup', [icon('flame', { size: 16 }), 'Rozgrzewka · 10 min']));

  const article = ({ e, n }, idx) => {
    const rom = e.raw ? spec(e) : null;
    const { reps, rir, rest: pause } = spec(e);
    const last = lastOf(e.id);
    const exDone = [...Array(n)].filter((_, i) => log[`${date}|${e.id}|${i + 1}`]?.done).length;
    const sets = [...Array(n)].map((_, i) => {
      const s = i + 1, v = log[`${date}|${e.id}|${s}`] || {}, prev = log[`${date}|${e.id}|${s - 1}`];
      const num = (field, ph, step) => h('input', { type: 'number', inputmode: 'decimal', step, min: '0', placeholder: ph, value: v[field] ?? '',
        'aria-label': `${e.name}, seria ${s}: ${ph}`,
        onchange: ev => { const x = numberOf(ev.target); if (Number.isNaN(x)) return badNum(ev.target, v[field], msg); if (x === null || Number.isFinite(x)) save(e.id, s, { [field]: x }); } });
      return h('div', { class: `set${v.done ? ' is-done' : ''}` },
        checkBtn({ key: `${date}|${e.id}|${s}`, on: !!v.done, label: String(s), aria: `Seria ${s} ${v.done ? 'wykonana' : 'do wykonania'}`,
          onclick: () => {
            const key = `${date}|${e.id}|${s}`;
            if (!v.done && date === ctx.today) startRest(e, s, n, date, nextSet(plan, { ...store?.state?.train, [key]: { done: true } }, date));
            else if (v.done && restNow()?.key === key) setRest(null);
            save(e.id, s, { done: !v.done }, 'point');
          } }),
        num('kg', 'kg', '0.5'), num('reps', 'powt.', '1'), num('rir', 'RIR', '1'),
        s > 1 && prev && (prev.kg != null || prev.reps != null) && !v.kg && !v.reps
          ? h('button', { class: 'set-copy', title: 'Skopiuj z poprzedniej serii', 'aria-label': `Skopiuj wartości serii ${s - 1}`,
            onclick: () => save(e.id, s, { kg: prev.kg ?? null, reps: prev.reps ?? null, rir: prev.rir ?? null }, true) }, icon('copy', { size: 16 }))
          : h('span', { class: 'set-copy-sp' }));
    });
    return h('article', { class: `ex${n > 0 && exDone === n ? ' is-complete' : ''}${nx?.e === e ? ' is-next' : ''}`, id: `ex-${e.id}` },
      h('div', { class: 'ex-top' },
        h('div', { class: 'ex-main' },
          h('div', { class: 'ex-head' }, h('span', { class: 'ex-n' }, n > 0 && exDone === n ? '✓' : String(idx + 1)),
            h('div', { class: 'ex-title' }, h('h3', {}, e.name), h('p', { class: 'muted' }, T.info[e.name]?.en || ''))),
          h('p', { class: 'ex-plan' },
            h('span', { class: 'kpi' }, h('b', {}, String(n)), serie(n)), h('span', { class: 'kpi' }, h('b', {}, reps), 'powt.'),
            h('span', { class: 'kpi' }, h('b', {}, rir), 'RIR'), h('span', { class: 'kpi' }, h('b', {}, pause), 'przerwa')),
          rom && h('p', { class: 'ex-note' }, `Zakres: ${rom.range} · progresja: ${rom.prog}`),
          e.note_html && h('p', { class: 'ex-note' }, strip(e.note_html)),
          last && h('p', { class: 'ex-last' }, `Ostatnio (${listDate(last.date)}): `,
            last.sets.map(kgReps).join(' · ')),
          exProgress(e.name),
          h('button', { class: 'ex-tech', onclick: () => techniqueDialog(e.name) }, 'Technika i mięśnie')),
        M[e.name] && h('button', { class: 'ex-map', onclick: () => techniqueDialog(e.name), 'aria-label': `Mapa mięśni: ${e.name}` }, bodyMap(M[e.name], { size: 'sm' }))),
      n === 0 ? optionalSets(e) :
        h('div', { class: 'sets' }, h('div', { class: 'set set-h' }, h('span', {}, 'Seria'), h('span', {}, 'kg'), h('span', {}, 'powt.'), h('span', {}, 'RIR'), h('span', {})), sets));
  };
  // F-T2 (D-113): postęp ćwiczenia w sesji — szacowany 1RM (Epley) z ostatnich 8 sesji do tego dnia i wyróżnienie rekordu po zapisie serii
  function exProgress(name) {
    const hist = exerciseHistory(store?.state?.train || {}, name).filter(x => x.date <= date && x.bestE1rm > 0).slice(-8);
    if (!hist.length) return null;
    const today = hist.find(x => x.date === date), prev = hist.filter(x => x.date < date);
    const prevBest = prev.length ? Math.max(...prev.map(x => x.bestE1rm)) : 0;
    const pr = today && prevBest > 0 && today.bestE1rm > prevBest;
    const best = hist.reduce((a, x) => (x.bestE1rm > a.bestE1rm ? x : a), hist[0]);
    return h('div', { class: `ex-prog${pr ? ' is-pr' : ''}`, style: { '--dc': 'var(--train)' } },
      hist.length > 1 && sparkline(hist.map(x => x.bestE1rm), { kind: 'line', w: 96, h: 28,
        label: `Szacowany 1RM w ostatnich ${hist.length} sesjach: ${hist.map(x => `${shortDate(x.date)} ${fmt(x.bestE1rm, 1)} kg`).join(', ')}` }),
      h('span', { class: 'ex-prog-t' }, pr ? [icon('sparkles', { size: 14 }), `Rekord: szac. 1RM ${fmt(today.bestE1rm, 1)} kg (było ${fmt(prevBest, 1)} kg)`]
        : h('span', {}, 'Szac. 1RM: ', parts(`${today ? `dziś ${fmt(today.bestE1rm, 1)} kg · ` : ''}najlepszy ${fmt(best.bestE1rm, 1)} kg`), ' ', h('span', { class: 'nw' }, `(${listDate(best.date)})`))));
  }
  function progressOnly(exId) {
    const a = arts.get(exId); if (!a) return;
    const old = a.el.querySelector('.ex-prog'), nw = exProgress(a.x.e.name);
    if (old && nw) old.replaceWith(nw); else if (old) old.remove(); else if (nw) a.el.querySelector('.ex-tech')?.before(nw);
  }
  const arts = new Map();
  add(root, h('div', { class: 'ex-list' }, plan.map((x, idx) => { const el = article(x, idx); arts.set(x.e.id, { el, x, idx }); return el; })));
  const restBox = region(() => (restNow()?.date === date ? restBar() : null));
  add(root, phaseBlock('cooldown', [icon('snowflake', { size: 16 }), 'Schłodzenie · 10 min']), restBox.el);
  // P2: po odhaczeniu serii — nagłówek sesji, karta tego ćwiczenia, wyróżnienie następnego ćwiczenia i licznik przerwy
  function refresh(exId) {
    log = store.state.train;
    derive();
    hero.refresh();
    const a = arts.get(exId);
    if (a) a.el = swap(a.el, article(a.x, a.idx));
    for (const [id, o] of arts) o.el.classList?.toggle('is-next', nx?.e.id === id);
    restBox.refresh();
  }
}

// ---------------- Statystyki (styl Hevy) ----------------
function renderStats(root, ctx) {
  const { store, today } = ctx;
  const train = store?.state?.train || {}, sess = store?.state?.trainSessions || {}, details = store?.state?.trainDetails || {};
  const all = sessions(train, sess, details);
  if (!all.length) {
    add(root, h('div', { class: 'panel' }, h('h2', {}, 'Statystyki'),
      h('p', {}, 'Brak zapisanych treningów. Statystyki pojawią się po zapisaniu pierwszych serii lub czasu treningu.')));
    return;
  }
  const withMin = all.filter(s => s.minutes);
  const totalMin = withMin.reduce((a, s) => a + s.minutes, 0);
  const vol = all.reduce((a, s) => a + s.volume, 0);
  // M3 (audyt 10.11.2026): bez tygodni sprzed startu treningów (puste słupki z datami sprzed planu)
  const wk = weekly(train, sess, 12, today, details).filter(w => w.week >= weekStart(TRAIN_FROM));
  const streak = streakWeeks(train, sess, today, details);
  const wkLabel = w => shortDate(w.week);
  const range = ctx.params.get('r') || '7';
  const from = addDays(today, -(Number(range) - 1));
  const ms = muscleSets(train, from, today);
  const msSorted = Object.entries(ms).sort((a, b) => b[1] - a[1]);
  const top = msSorted.slice(0, 3).map(([m]) => m);
  const names = [...new Set(Object.values(train).map(v => Object.values(SRC.training.days).flat().find(e => e.id === v.ex)?.name).filter(Boolean))]
    .filter(n => exerciseHistory(train, n).length).sort((a, b) => a.localeCompare(b, 'pl'));
  const exName = ctx.params.get('ex') || names[0];
  const hist = exName ? exerciseHistory(train, exName) : [];
  const recs = records(train);
  const go = o => { const p = new URLSearchParams({ v: 'stat', r: range, ex: exName || '', ...o }); location.hash = `#/trening?${p}`; };

  add(root,
    statGrid(
      stat('Treningi', String(all.length), `seria: ${streak} ${plural(streak, 'tydzień', 'tygodnie', 'tygodni')} z rzędu`),
      stat('Czas łącznie', totalMin >= 60 ? `${Math.floor(totalMin / 60)} h ${totalMin % 60} min` : `${totalMin} min`, withMin.length ? `średnio ${Math.round(totalMin / withMin.length)} min (${withMin.length} z czasem)` : 'brak zapisanego czasu'),
      (() => { const ns = all.reduce((a, s) => a + s.sets, 0);
        return stat('Objętość', `${fmt(Math.round(vol))} kg`, `${fmt(ns)} ${plural(ns, 'seria', 'serie', 'serii')} · ${fmt(all.reduce((a, s) => a + s.reps, 0))} powt.`); })(),
      stat('Rekordy', String(recs.filter(r => r.e1rm).length), 'ćwiczeń z szacowanym 1RM')),
    h('div', { class: 'st-duo' }, section('st-vol', 'Objętość tygodniowa (kg × powt.)', wk.some(w => w.volume > 0)
      ? barChart(wk.map(w => ({ label: wkLabel(w), value: w.volume, hl: w.week === weekStart(today) })), { title: 'Objętość tygodniowa', unit: ' kg', fmt: v => fmt(Math.round(v)) })
      : h('p', { class: 'muted st-empty' }, 'Brak serii z ciężarem i powtórzeniami — wykres pojawi się po wpisaniu kg i powtórzeń.')),
    section('st-time', 'Czas treningów tygodniowo (min)', wk.some(w => w.minutes > 0)
      ? barChart(wk.map(w => ({ label: wkLabel(w), value: w.minutes, hl: w.week === weekStart(today) })), { title: 'Czas tygodniowo', unit: ' min' })
      : h('p', { class: 'muted st-empty' }, 'Brak zapisanego czasu treningów — zapisz go stoperem albo wpisz ręcznie w widoku Trening.'))),
    section('st-mus', 'Serie na grupę mięśni',
      h('div', { class: 'controls' }, segmented('Okres', [{ value: '7', label: '7 dni' }, { value: '28', label: '28 dni' }], range, r => go({ r }))),
      msSorted.length === 0 ? h('p', { class: 'muted' }, 'Brak serii w tym okresie.') : h('div', { class: 'mus-grid' },
        bodyMap({ primary: top, secondary: msSorted.slice(3).map(([m]) => m) }, { size: 'md', title: 'Najczęściej trenowane grupy mięśni' }),
        h('div', { class: 'mus-bars' }, msSorted.map(([m, n]) => h('div', { class: 'mus-row' },
          h('span', {}, MUSCLE_PL[m] || m), h('span', { class: 'prog-bar' }, h('span', { class: 'prog-fill', style: { width: `${(n / msSorted[0][1]) * 100}%`, background: 'var(--train)' } })),
          h('strong', {}, fmt(n, 1)))))),
      h('p', { class: 'muted small' }, 'Mięsień główny ćwiczenia = 1 seria, pomocniczy = 0,5 serii. Mapa: najczęściej trenowane (pełny kolor) i pozostałe.')),
    names.length > 0 && section('st-ex', 'Postęp ćwiczenia',
      h('label', { class: 'field' }, h('span', {}, 'Ćwiczenie'), h('select', { onchange: e => go({ ex: e.target.value }) }, names.map(n => h('option', { value: n, selected: n === exName }, n)))),
      hist.filter(x => x.bestE1rm).length >= 2 ? h('div', { class: 'st-duo' }, h('div', {}, h('p', { class: 'eyebrow' }, 'Szacowany 1RM (Epley)'), lineChart(hist.filter(x => x.bestE1rm).map(x => ({ label: shortDate(x.date), value: x.bestE1rm })), { title: 'Szacowany 1RM', unit: ' kg', fmt: v => fmt(v, 1) })),
        h('div', {}, h('p', { class: 'eyebrow' }, 'Najcięższa seria (kg)'), lineChart(hist.filter(x => x.topKg).map(x => ({ label: shortDate(x.date), value: x.topKg })), { title: 'Najcięższa seria', unit: ' kg', fmt: v => fmt(v, 1) })))
        : h('p', { class: 'muted' }, hist.some(x => x.bestE1rm)
          ? `Jedna sesja z wynikiem (szacowany 1RM ${fmt(hist.find(x => x.bestE1rm).bestE1rm, 1)} kg). Wykres postępu pojawi się po drugiej sesji.`
          : 'Wpisz ciężar i powtórzenia, aby zobaczyć wykres postępu.'),
      h('div', { class: 'scroll-x' }, h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, ['Data', 'Serie', 'Najlepsza seria', '1RM', 'Objętość'].map(x => h('th', {}, x)))),
        h('tbody', {}, hist.slice().reverse().map(x => h('tr', {}, h('td', {}, shortDate(x.date)), h('td', {}, String(x.sets)),
          h('td', { class: 'nw' }, x.bestSet?.kg ? kgReps(x.bestSet) : '—'), h('td', { class: 'nw' }, x.bestE1rm ? `${fmt(x.bestE1rm, 1)} kg` : '—'),
          h('td', { class: 'nw' }, x.volume ? `${fmt(x.volume)} kg` : '—'))))))),
    recs.length > 0 && section('st-pr', 'Rekordy osobiste',
      h('div', { class: 'scroll-x' }, h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, ['Ćwiczenie', '1RM (szac.)', 'Maks. ciężar', 'Maks. powt.', 'Najlepsza seria (objętość)'].map(x => h('th', {}, x)))),
        h('tbody', {}, recs.map(r => h('tr', {}, h('td', {}, r.name),
          h('td', { class: 'nw' }, r.e1rm ? `${fmt(r.e1rm.value, 1)} kg` : '—'), h('td', { class: 'nw' }, r.kg ? `${fmt(r.kg.value, 1)} kg` : '—'),
          h('td', {}, r.reps ? String(r.reps.value) : '—'), h('td', {}, r.volume ? [h('span', { class: 'nw' }, `${fmt(r.volume.value)} kg`), ' ', h('span', { class: 'nw' }, `(${kgReps(r.volume)})`)] : '—'))))))));
}

// ---------------- Historia sesji ----------------
function renderHistory(root, ctx) {
  const { store } = ctx;
  const all = sessions(store?.state?.train || {}, store?.state?.trainSessions || {}, store?.state?.trainDetails || {}).reverse();
  add(root, all.length === 0 ? h('div', { class: 'panel' }, h('p', {}, 'Brak zapisanych treningów.')) :
    h('div', { class: 'hist-list' }, all.map(s => h('a', { class: 'hist-item', href: `#/trening?d=${s.date}` },
      h('div', { class: 'hist-h' }, h('strong', {}, `${dayPlan(s.date).sessionName} · ${listDate(s.date)}`),
        h('span', { class: 'muted' }, s.minutes ? `${s.minutes} min` : 'czas nie zapisany')),
      h('p', { class: 'hist-k' }, h('span', {}, `${s.sets} ${plural(s.sets, 'seria', 'serie', 'serii')}`), h('span', {}, `${fmt(Math.round(s.volume))} kg`), h('span', {}, `${fmt(s.reps)} powt.`),
        s.optional > 0 && h('span', { class: 'opt-tag' }, `${s.optional} ${plural(s.optional, 'opcjonalna', 'opcjonalne', 'opcjonalnych')}`)),
      s.detail && summarize(s.detail) && h('p', { class: 'hist-d' }, summarize(s.detail)),
      h('p', { class: 'muted small' }, s.exercises.join(' · '))))));
}
