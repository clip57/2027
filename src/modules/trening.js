// Moduł Trening (Etap 5): plan z TRENING.html (= REKOMPOZYCJA s.9–17), faza z kalendarza (D-017),
// dziennik serii (wykonana, ciężar, powtórzenia, RIR) zapisywany trwale zdarzeniami train.set (D-008),
// mapa mięśni z free-exercise-db (domena publiczna).
import { h, clear, add, fmt, plural, numberOf } from '../ui/dom.js';
import { kgReps, parts } from '../ui/text.js';
import { checkBtn } from '../ui/check.js';
import { progressRing, segmented, section, statGrid, stat } from '../ui/components.js';
import { restNow, setRest } from '../ui/live.js';
import { icon } from '../ui/icons.js';
import { sleepHint } from './poranek.js';
import { barChart, lineChart, sparkline } from '../ui/charts.js';
import { sessions, weekly, muscleSets, exerciseHistory, records, streakWeeks, weekStart, nextSet, TRAIN_FROM } from '../core/calc/training.js';
import { bodyMap, MUSCLE_PL } from '../ui/bodymap.js';
import { dayPlan, PLAN_START, PLAN_END } from '../core/resolver.js';
import { addDays, headDate, listDate, weekday, shortDate } from '../core/dates.js';
import { region, swap } from '../ui/patch.js';
import { phaseList, phaseLabel, dayNoteCard } from './trening_sheets.js';
import { sessionLog } from './trening_log.js';
import { summarize } from '../core/trainlog.js';
import { renderFocus } from './trening_focus.js';
import { isHoryzont } from '../ui/prefs.js';
import { daySummary, exerciseNames, exerciseProgress, lastResult, M, restDayText, sessionClock, sessionPlan, setSaver, spec, startRest, T } from './trening_data.js';
import { muscleLegend, restBar, sessionMuscles as musclesOf, SHEETS as sheets, techniqueDialog } from './trening_parts.js';
import { renderTreningHz } from './trening_hz.js';
import { renderTrainFocusHz } from './trening_focus_hz.js';

/** @type {[string, string, number][]} */
const TABS = [['pon', 'PN', 1], ['wt', 'WT', 2], ['sr', 'ŚR', 3], ['czw', 'CZW', 4], ['pt', 'PT', 5], ['sob', 'SOB', 6], ['nd', 'ND', 7]];
const strip = html => (html || '').replace(/<[^>]+>/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const serie = n => (n === 1 ? 'seria' : n >= 2 && n <= 4 ? 'serie' : 'serii');
// W2: wpis nieodczytany przez przeglądarkę (np. „62,5”, gdy pole nie przyjmuje przecinka) — bez zapisu (wcześniej zapisywał się jako puste pole
// i kasował wartość), komunikat i przywrócenie poprzedniej wartości
export function badNum(el, prev, msg) {
  el.value = prev ?? '';
  clear(msg).append(h('div', { class: 'banner err', role: 'alert' }, 'Nie odczytano liczby — wpisz ją jeszcze raz (np. 62,5). Poprzednia wartość bez zmian.'));
}

// Czas treningu: stoper (start/stop zapisywany w dzienniku) lub wpis ręczny w minutach (zdarzenie train.session).
function sessionTimer(store, date, ctx, msg) {
  if (!store) return null;
  const { cur, running, start, stop, setMinutes } = sessionClock(store, date, { after: note => { ctx.rerender(); if (note) ctx.flash(note, 'info'); }, fail: e => clear(msg).append(h('div', { class: 'banner err' }, e.message)) });
  const clock = h('strong', { class: 'tm-clock' });
  if (running) {
    const tick = () => { const m = Math.max(0, (Date.now() - Date.parse(cur.start)) / 60000); clock.textContent = `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}:${String(Math.floor((m * 60) % 60)).padStart(2, '0')}`; };
    tick(); const id = setInterval(() => (clock.isConnected ? tick() : clearInterval(id)), 1000);
  }
  const minutes = h('input', { type: 'number', min: '0', max: '600', step: '1', inputmode: 'numeric', value: cur.minutes ?? '', placeholder: 'min', 'aria-label': 'Czas treningu w minutach',
    onchange: e => { const n = numberOf(e.target), v = n == null ? null : Math.round(n); if (Number.isNaN(v)) return badNum(e.target, cur.minutes, msg); setMinutes(v); } });
  return h('div', { class: 'hero-tr-map tm' },
    h('div', {}, h('p', { class: 'eyebrow' }, 'Czas treningu'),
      running ? h('p', { class: 'tm-run' }, clock, h('span', { class: 'muted' }, ` od ${new Date(cur.start).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}`))
        : h('p', { class: 'muted' }, cur.minutes ? `Zapisano: ${cur.minutes} min` : 'Nie zapisano czasu')),
    h('div', { class: 'row' },
      running ? h('button', { class: 'primary', onclick: stop }, icon('square', { size: 18 }), h('span', {}, 'Zakończ trening'))
        : h('button', { onclick: start }, icon('play', { size: 18 }), h('span', {}, cur.minutes ? 'Uruchom ponownie' : 'Rozpocznij trening')),
      h('label', { class: 'tm-man' }, h('span', {}, 'lub wpisz:'), minutes, h('span', {}, 'min'))));
}

const VIEWS = [{ value: 'sesja', label: 'Trening' }, { value: 'stat', label: 'Statystyki' }, { value: 'historia', label: 'Historia' }];

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderTrening(root, ctx) {
  const view = ctx.params.get('v') || 'sesja';
  // D-114: tryb skupienia — pełny ekran bez przełącznika widoków (te same zapisy serii, ta sama przerwa)
  if (view === 'fokus' && isHoryzont()) return renderTrainFocusHz(root, ctx);
  if (view === 'fokus') return renderFocus(root, ctx, { spec, lastResult, startRest, techniqueDialog });
  if (isHoryzont()) return renderTreningHz(root, ctx, view);   // D-129: osobny widok stylu „Horyzont” (ten sam plan i dziennik)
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
  const { r, phase, exercises, plan, total } = sessionPlan(date), key = r.session;   // sesja dnia z planu tygodnia i wyjątków dat (D-087); null = bez treningu
  const msg = h('div', { role: 'status', 'aria-live': 'polite' });
  let log = store?.state?.train || {};
  // Zapis w kolejce (setSaver); po zapisie: punktowo, całość albo — przy wpisie w polu — tylko linia postępu (F-T2: fokus w polu zostaje)
  const queued = setSaver(store, date, { after: (ex, patch, mode) => { if (mode === 'point') refresh(ex); else if (mode) ctx.rerender(); else if ('kg' in patch || 'reps' in patch) progressOnly(ex); },
    fail: e => clear(msg).append(h('div', { class: 'banner err' }, e.message)) });
  /** @param {any} ex @param {any} set @param {any} patch @param {boolean | 'point'} [rerender] */
  const save = (ex, set, patch, rerender = false) => queued(ex, set, patch, rerender);
  // Stan pochodny serii — przeliczany po odhaczeniu serii (P2: punktowe odświeżanie zamiast przerysowania widoku)
  let done, nx, sessNow;
  const derive = () => {
    done = plan.reduce((a, x) => a + [...Array(x.n)].filter((_, i) => log[`${date}|${x.e.id}|${i + 1}`]?.done).length, 0);
    nx = nextSet(plan, log, date);
    sessNow = daySummary(store?.state, date);
  };
  derive();
  const sessionMuscles = musclesOf(plan);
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

  const night = exercises.length > 0 && sleepHint(store?.state?.settings, date);   // D-134: tylko podpowiedź po krótkiej nocy
  if (night) add(root, h('p', { class: 'mat-hint', role: 'note' }, icon('info', { size: 18 }), h('span', {}, night)));
  if (!exercises.length) {
    add(root, h('div', { class: 'panel' },
      h('p', {}, restDayText(r, date))));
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
    const p = exerciseProgress(store?.state?.train || {}, name, date);
    if (!p) return null;
    const { hist, today, prevBest, pr, best } = p;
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
  const names = exerciseNames(train);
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
