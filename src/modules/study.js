// Wspólny widok planu nauki (CFA — Etap 5, D-086…D-093; MPW — D-095): harmonogram, trwały postęp i error log.
// Jeden kod dla obu planów — różnice (dane, typy zdarzeń, recall, widok „Plan”) opisuje konfiguracja `P` w cfa.js / mpw.js.
// Daty lokalne (naprawa błędu UTC z v1/v2).
import { h, clear, fmt, plural, add } from '../ui/dom.js';
import { checkBtn, checkInput } from '../ui/check.js';
import { gen, parts, ratio } from '../ui/text.js';
import { segmented, progressRing, section, timerChip, sheet } from '../ui/components.js';
import { segRing } from '../ui/rings.js';
import { completionDates, tempo } from '../core/calc/tempo.js';
import { renderStudyFocus, taskDetails } from './study_focus.js';
import { areaChart, heatmap } from '../ui/charts.js';
import { cfaSourceLine, sourceText } from '../core/resolver.js';
import { SRC } from '../core/data.js';
import { addDays, diffDays, headDate, listDate, shortDate, dayShort, weekday, parse } from '../core/dates.js';
import { previewEvents, apply } from '../core/sync/bundle.js';
import { cfaErrorLogEvents } from '../core/migrate/cfa.js';
import { sha256 } from '../core/hash.js';
import { cfaPace } from '../core/calc/cfa.js';
import { icon } from '../ui/icons.js';
import { region, swap } from '../ui/patch.js';
import { isHoryzont } from '../ui/prefs.js';

const KINDS = ['brak wiedzy', 'pomyłka rachunkowa', 'niezrozumienie pytania', 'błąd interpretacyjny', 'błąd pamięciowy', 'pośpiech', 'błędna strategia'];
const VIEWS = [{ value: 'dzien', label: 'Dzień' }, { value: 'harmonogram', label: 'Harmonogram' }, { value: 'kalendarz', label: 'Kalendarz' },
  { value: 'log', label: 'Error log' }, { value: 'plan', label: 'Plan' }];
const harmoPast = {};   // U-b: rozwinięcie minionych dni harmonogramu (pamięć modułu, osobno dla każdego planu)

/* P — konfiguracja planu:
   id, name, D, byDay, exam, eyebrow, types { done, errPut, errDel }, fields { done, errors }, modeClass,
   recall (CFA: { days, key, done, stats } | null), mock { word, day(date) }, meta(b), tasks + taskOf(b) + tasksReady() (MPW: zadania bloków spoza
   pakietu aplikacji — U6), log { placeholder, csv, importV3 },
   plan(root, s) — widok „Plan” (s: done, pace, late, rs, link). */
export function renderStudy(root, ctx, P) {
  const { store, today } = ctx;
  const D = P.D, EXAM = P.exam, R = P.recall;
  root.dataset.plan = P.id;   // D-124: barwa planu — w widokach MPW wspólne reguły nauki (--cfa) biorą --mpw
  const view = ctx.params.get('v') || 'dzien';
  const link = o => `#/${P.id}?${new URLSearchParams({ v: view, ...Object.fromEntries(ctx.params), ...o })}`;
  // Ten sam adres nie wywołuje hashchange (np. drugi wpis error logu z rzędu) — wtedy przerysowanie wprost
  const go = o => { const to = link(o); if (location.hash === to) ctx.rerender(); else location.hash = to; };
  // Stan pochodny z dziennika — zmienne (nie stałe): po punktowym odświeżeniu (P2) obsługa kliknięć w niezmienionych
  // fragmentach widoku czyta już bieżące wartości.
  let done, pace, late, settings, rs, tm;
  const derive = () => {
    done = store?.state?.[P.fields.done] || new Set();
    // Tempo względem harmonogramu (D-070): wyłącznie daty bloków z planu i dziennik postępu
    pace = cfaPace(D.bloki, done, today);
    late = pace.overdue.length;
    // Recall 22:00 (I11, tylko CFA): odhaczenie jako ustawienie `cfa.recall:<data>` (istniejący typ `setting`)
    settings = store?.state?.settings || {};
    rs = R ? R.stats(settings, today) : null;
    // D-119: szacunek tempa — daty odhaczeń z dziennika zdarzeń (prawdziwe dane), oznaczany zawsze jako szacunek
    tm = tempo({ dates: completionDates(store?.allEvents?.() || [], P.types.done, done), total: D.bloki.length, doneCount: done.size, today, planEnd: D.stat.end });
  };
  derive();
  // Po zapisie: widok dnia i harmonogramu odświeżają tylko zmienione fragmenty (P2); pozostałe widoki — pełne przerysowanie
  /** @type {(nrs?: any) => void} */ let update = () => ctx.rerender();
  const after = nrs => { derive(); update(nrs); };
  const msg = h('div', { role: 'status', 'aria-live': 'polite' });
  const err = e => clear(msg).append(h('div', { class: 'banner err' }, e.message || String(e)));
  const toggle = async (nr, value) => {
    if (!store) return err(new Error('Baza danych jest niedostępna.'));
    try { await store.record(P.types.done, { block: nr, done: value, ...P.doneExtra }); after([nr]); } catch (e) { err(e); }
  };
  // D-116: termin egzaminu może być jeszcze nieznany (plan CFA 2027) — odliczanie do końca planu
  const toExam = EXAM ? diffDays(today, EXAM) : null, toEnd = diffDays(today, D.stat.end), toStart = diffDays(today, D.stat.start);
  // D-114 etap 2: tryb skupienia — jeden blok naraz, minutnik 53 min (te same zapisy co widok dnia)
  if (view === 'fokus') return renderStudyFocus(root, ctx, P, { done: () => store?.state?.[P.fields.done] || new Set(), toggle });
  const toggleRecall = async (date, value) => {
    if (!store) return err(new Error('Baza danych jest niedostępna.'));
    try { await store.record('setting', { key: R.key(date), value }); after([]); } catch (e) { err(e); }
  };

  // D-119: dwa plany jednocześnie (D-116) — odnośnik do drugiego planu, gdy dziś trwa
  const other = [{ id: 'cfa', name: 'CFA', D: SRC.cfa.D }, { id: 'mpw', name: 'MPW', D: SRC.mpw.D }].find(x => x.id !== P.id && today >= x.D.stat.start && today <= x.D.stat.end) || null;
  const hero = region(() => { const doneCount = done.size, hoursDone = Math.round(doneCount * 53 / 60 * 10) / 10;
  return h('section', { class: `hero-tr hero-cfa hero-${P.id}` },
    h('div', { class: 'hero-tr-main' },
      // D-126 („Horyzont”): przejście między planami w nagłówku — dolny pasek ma wspólną zakładkę „Nauka”
      other && isHoryzont() && h('nav', { class: 'hz-scales', 'aria-label': 'Plan nauki' }, [{ id: 'mpw', name: 'MPW' }, { id: 'cfa', name: 'CFA' }].map(x => h('a', { href: `#/${x.id}`, 'aria-current': x.id === P.id ? 'page' : null }, x.name))),
      h('p', { class: 'eyebrow' }, parts(P.eyebrow)),
      h('h1', {}, toExam == null ? (toEnd >= 0 ? `${toEnd} ${plural(toEnd, 'dzień', 'dni', 'dni')} do końca planu` : 'Po planie')
        : toExam > 0 ? `${toExam} ${plural(toExam, 'dzień', 'dni', 'dni')} do egzaminu` : toExam === 0 ? 'Egzamin dziś' : 'Po egzaminie'),
      h('p', { class: 'muted' }, parts(`${ratio(doneCount, D.bloki.length)} bloków · ${ratio(fmt(hoursDone, 1), fmt(D.stat.godziny, 2))} h netto`))),
    h('div', { class: 'hero-tr-side' }, progressRing(doneCount, D.bloki.length, 'Wykonane bloki')),
    // Plan jeszcze się nie zaczął (MPW przed 17.11): podgląd i odliczanie do startu
    toStart > 0 && h('div', { class: 'cf-pace' }, h('span', { class: 'chip cf-start' }, icon('calendar-clock', { size: 16 }),
      `Start planu: ${listDate(D.stat.start)} (za ${toStart} ${plural(toStart, 'dzień', 'dni', 'dni')})`)),
    // D-124: znaczniki w jednym rzędzie na całą szerokość — najważniejsze pierwsze; na telefonie reszta po przesunięciu w bok
    pace.due > 0 && h('div', { class: 'cf-pace', role: 'group', 'aria-label': 'Tempo planu', tabindex: '0' },
      late ? h('a', { class: 'chip cf-late', href: `#/${P.id}?v=harmonogram&zal=1` }, icon('calendar-clock', { size: 16 }), `Zaległe: ${late} ${plural(late, 'blok', 'bloki', 'bloków')}`)
        : h('span', { class: 'chip cf-ok' }, icon('circle-check', { size: 16 }), 'Na bieżąco'),
      tm.ok && !tm.finished && h('span', { class: `chip cf-tempo${tm.delta > 0 ? ' is-late' : ''}`, title: 'Szacunek z tempa ostatnich dni (bloki odhaczone ÷ dni)' },
        icon('activity', { size: 16 }), `Szacunek: koniec ok. ${shortDate(tm.end)}${tm.end.slice(0, 4) === today.slice(0, 4) ? '' : `.${tm.end.slice(0, 4)}`}`),
      other && !isHoryzont() && h('a', { class: 'chip cf-other', href: `#/${other.id}` }, icon(other.id === 'mpw' ? 'landmark' : 'graduation-cap', { size: 16 }), `Równolegle: ${other.name}`),
      h('span', { class: 'chip' }, `Plan do wczoraj: ${pace.doneDue} / ${pace.due}`),
      pace.ahead > 0 && h('span', { class: 'chip' }, `Z wyprzedzeniem: ${pace.ahead}`),
      rs?.due > 0 && h('span', { class: 'chip cf-recall-chip' }, `Recall: ${rs.doneDue} / ${rs.due}`)),
    track()); });
  // D-119: ścieżka planu — od startu do końca planu (egzaminu): wypełnienie = bloki wykonane, znacznik = ile wg planu do dziś
  function track() {
    const n = D.bloki.length, due = D.bloki.filter(b => b.data <= today).length, pct = x => `${Math.min(100, (x / n) * 100)}%`;
    return h('div', { class: 'cf-track', role: 'img', 'aria-label': `Ścieżka planu: wykonane ${done.size} z ${n} bloków, wg planu do dziś ${due}` },
      h('span', { class: 'cf-track-bar' }, h('span', { class: 'cf-track-f', style: { width: pct(done.size) } }), due > 0 && due < n && h('span', { class: 'cf-track-m', style: { left: pct(due) } })),
      h('span', { class: 'cf-track-l' }, h('span', {}, `${dayShort(D.stat.start)} ${shortDate(D.stat.start)}`),
        due > 0 && due < n && h('span', { class: 'cf-track-d' }, `wg planu: ${due}`), h('span', {}, `${EXAM ? 'egzamin' : 'koniec'} ${shortDate(EXAM || D.stat.end)}`)));
  }
  add(root, hero.el,
  msg,
  h('div', { class: 'controls' }, segmented('Widok', VIEWS, view, v => go({ v }))),
  // U6: zadania bloków nie wczytały się (np. brak połączenia przy pierwszym otwarciu wariantu web) — reszta planu działa
  P.tasks && !P.tasksReady() && h('p', { class: 'banner warn cf-task-na' }, 'Zadania bloków są chwilowo niedostępne — połącz się z internetem i otwórz moduł ponownie. Harmonogram i odhaczanie działają.'));

  // D-119: karta „Teraz / Następny” — blok trwający (wg godzin z planu) albo najbliższy; liczone przy rysowaniu
  const nowKick = b => {
    const [a, z] = (b.godz.match(/\d{1,2}:\d{2}/g) || []).map(t => t.split(':').map(Number)).map(([x, y]) => x * 60 + y);
    const n = new Date(), m = n.getHours() * 60 + n.getMinutes();
    if (a == null) return 'Następny blok';
    if (m >= a && (z == null || m < z)) return `Teraz · zostało ${z - m} min`;
    return m < a ? `Następny · za ${a - m < 60 ? `${a - m} min` : `${Math.floor((a - m) / 60)} h ${(a - m) % 60} min`}` : 'Następny blok';
  };
  const blockRow = (b, next = false) => h('div', { class: `cfa-row${done.has(b.nr) ? ' is-done' : ''}${next ? ' is-next' : ''}` },
    checkBtn({ key: `${P.id}|${b.nr}`, on: done.has(b.nr), label: b.blok, aria: `Blok ${b.nr} ${done.has(b.nr) ? 'wykonany' : 'do wykonania'}`,
      onclick: () => toggle(b.nr, !done.has(b.nr)) }),
    h('div', { class: 'cfa-body' },
      next && b.data === today && h('p', { class: 'cf-kick' }, nowKick(b)),
      // D-119: tytuł = temat, pod nim źródło jako informacja (tom, dział, strony) — pełna nazwa pliku w podpowiedzi
      h('p', { class: 'cfa-topic' }, b.temat),
      h('p', { class: 'cfa-src', title: cfaSourceLine(b) }, sourceText(b)),
      h('p', { class: 'cfa-meta' }, h('span', { class: `mode ${P.modeClass[b.tryb] || ''}` }, b.tryb), h('span', { class: 'muted' }, `${b.godz} · nr ${b.nr}`),
        P.meta?.(b)),
      // F-N2 (D-113): licznik bloku 53 min przy następnym bloku dnia (stan interfejsu, sygnał na koniec — bez zapisu w dzienniku)
      next && b.data === today && !done.has(b.nr) && h('p', { class: 'cf-timer' }, timerChip(`study|${P.id}|${b.nr}`, 53, `Blok ${b.blok}: ${b.temat}`, ctx.flash, { startLabel: 'Start 53 min' }),
        h('a', { class: 'btn cf-focus', href: `#/${P.id}?v=fokus&d=${b.data}` }, icon('focus', { size: 16 }), h('span', {}, 'Tryb skupienia'))),
      // Zadania bloku (instrukcja wykonania z planu; D-123: także wskazówka, kryterium, pytanie kontrolne, materiały) — zwinięte, bez przerysowania przy
      // odhaczaniu innych bloków; U6: treść spoza pakietu (`taskOf`)
      P.tasks && P.taskOf(b) && taskDetails('cf-task', P.taskOf(b))));

  // ---------------- Dzień
  if (view === 'dzien') {
    const first = D.stat.start, last = D.stat.end;
    let date = ctx.params.get('d') || (today < first ? first : today > last ? last : today);
    const blocks = P.byDay[date] || [];
    const isMock = D.mockCFA.includes(date);
    const recall = !!R && R.days().includes(date);
    const markAll = value => async () => {
      try { await store.recordMany(blocks.filter(b => done.has(b.nr) !== value).map(b => [P.types.done, { block: b.nr, done: value, ...P.doneExtra }])); after(); } catch (e) { err(e); }
    };
    // Zaległe z poprzednich dni i panel dnia — odświeżane po odhaczeniu (P2)
    // D-119: zaległe jako jeden pasek — liczba, najstarszy dzień, 3 najstarsze bloki; pełna lista w arkuszu „Plan nadrabiania”
    const sheetRows = new Map();
    const catchUp = () => {
      sheetRows.clear();
      const byD = pace.overdue.reduce((m, b) => ((m[b.data] ||= []).push(b), m), {});
      sheet(`Plan nadrabiania · ${late} ${plural(late, 'blok', 'bloki', 'bloków')}`,
        h('p', { class: 'muted' }, `Od najstarszych. Przy obecnym planie ${tm.ok && !tm.finished ? `i tempie (${fmt(tm.rate, 1)} bloku dziennie) ` : ''}każdy odhaczony blok zmniejsza zaległość.`),
        Object.entries(byD).map(([d, bl]) => h('section', { class: 'cf-cu-day' }, h('h3', {}, `${dayShort(d)} ${shortDate(d)}`),
          h('div', { class: 'cfa-list' }, bl.map(b => { const el = blockRow(b); sheetRows.set(b.nr, el); return el; }))))).el.dataset.plan = P.id;
    };
    const backlog = region(() => date === today && late > 0 && h('section', { class: 'panel cf-backlog', 'aria-labelledby': 'cf-bl-h' },
        h('div', { class: 'cf-bl-top' },
          h('h2', { id: 'cf-bl-h' }, icon('calendar-clock', { size: 20 }), `Zaległe z poprzednich dni: ${late}`),
          h('button', { class: 'cf-bl-open', onclick: catchUp }, icon('list-todo', { size: 16 }), h('span', {}, 'Plan nadrabiania'))),
        h('span', { class: 'cf-bl-bar', role: 'img', 'aria-label': `Plan do wczoraj: wykonane ${pace.doneDue} z ${pace.due}, zaległe ${late}` },
          h('span', { class: 'cf-bl-f', style: { width: `${pace.due ? (pace.doneDue / pace.due) * 100 : 0}%` } })),
        h('p', { class: 'muted' }, parts(`Najstarszy: ${listDate(pace.overdue[0].data)} · plan do wczoraj ${ratio(pace.doneDue, pace.due)}.`), ' Najstarsze bloki:'),
        h('div', { class: 'cfa-list' }, pace.overdue.slice(0, 3).map(b => blockRow(b)))));
    const panel = region(() => {
      const dDone = blocks.filter(b => done.has(b.nr)).length;
      const rDone = recall && R.done(settings, date);
      const nextBlock = date === today ? blocks.find(b => !done.has(b.nr)) : null;
      return h('div', { class: 'panel' },
        h('div', { class: 'cfa-dayhead' },
          h('div', {}, h('h2', {}, headDate(date)),
            h('p', { class: 'muted' }, `${blocks.length ? `${dDone} / ${blocks.length} ${gen(blocks.length, 'bloku', 'bloków')}` : 'bez bloków'}${isMock ? ` · ${P.mock.day(date)}` : ''}${R ? (recall ? ' · recall 22:00' : ' · bez recall') : ''}`),
            nextBlock && h('p', { class: 'cf-next' }, `Następny: blok ${nextBlock.blok} · ${nextBlock.godz} · ${nextBlock.temat}`)),
          // D6 (audyt 31.10): dzień bez bloków — znacznik „wolne” zamiast pierścienia 0 / 1 (0 %)
          blocks.length ? h('span', { class: 'cf-dayring' }, segRing(blocks.map(b => ({ v: done.has(b.nr) ? 1 : 0, tone: done.has(b.nr) ? 'done' : b === nextBlock ? 'next' : 'todo' })),
            { size: 64, stroke: 7, gap: 4, label: `Bloki dnia: ${dDone} z ${blocks.length}` }), h('span', { class: 'cf-dayring-n', 'aria-hidden': 'true' }, ratio(dDone, blocks.length)))
            : h('span', { class: 'cf-free' }, date > first && date < last ? 'wolne' : 'poza planem')),
        blocks.length ? h('div', { class: 'cfa-list' }, blocks.map(b => blockRow(b, b === nextBlock)))
          : h('p', {}, date > first && date < last ? 'Dzień wolny w planie — brak bloków.' : 'Brak bloków w tym dniu (poza planem).'),
        recall && h('div', { class: `cfa-row cf-recall${rDone ? ' is-done' : ''}` },
          checkBtn({ key: `recall|${date}`, on: rDone, label: 'R', aria: `Recall 22:00 ${rDone ? 'wykonany' : 'do wykonania'}`,
            onclick: () => toggleRecall(date, !R.done(settings, date)) }),
          h('div', { class: 'cfa-body' }, h('p', { class: 'cfa-topic' }, 'CFA Active Recall — sesja 53 min'),
            h('p', { class: 'cfa-meta' }, h('span', { class: 'mode m-ar' }, 'ACTIVE RECALL'), h('span', { class: 'muted' }, '22:00–22:53')))),
        blocks.length > 0 && h('div', { class: 'row' },
          // Wszystkie bloki dnia jednym zapisem (B8)
          h('button', { onclick: markAll(true) }, 'Oznacz cały dzień'),
          h('button', { onclick: markAll(false) }, 'Wyczyść dzień')));
    });
    update = nrs => { hero.refresh(); backlog.refresh(); panel.refresh();
      for (const nr of nrs || []) { const el = sheetRows.get(nr), b = D.bloki.find(x => x.nr === nr); if (el?.isConnected && b) sheetRows.set(nr, swap(el, blockRow(b))); } };
    add(root, h('div', { class: 'row daynav' },
      date > first && h('a', { class: 'btn dz-nav', href: link({ d: addDays(date, -1) }) }, icon('chevron-left', { size: 18 }), h('span', {}, 'Poprzedni dzień')),
      date !== today && today >= first && today <= last && h('a', { class: 'btn dz-nav', href: link({ d: today }) }, 'Dziś'),
      date < last && h('a', { class: 'btn dz-nav', href: link({ d: addDays(date, 1) }) }, h('span', {}, 'Następny dzień'), icon('chevron-right', { size: 18 }))),
      // Zaległe bloki z wcześniejszych dni (tylko w widoku dnia bieżącego): najstarsze najpierw, odhaczane jak w harmonogramie
      backlog.el, panel.el);
  }

  // ---------------- Harmonogram z filtrami
  if (view === 'harmonogram') {
    const q = (ctx.params.get('q') || '').toLowerCase();
    const kat = ctx.params.get('kat') || '', tryb = ctx.params.get('tryb') || '', todo = ctx.params.get('todo') === '1', zal = ctx.params.get('zal') === '1';
    const sel = (name, label, opts, val) => h('label', { class: 'field' }, h('span', {}, label),
      h('select', { onchange: e => go({ [name]: e.target.value }) }, h('option', { value: '' }, 'wszystkie'), opts.map(o => h('option', { value: o, selected: o === val }, o))));
    const list = D.bloki.filter(b => (!kat || b.kategoria === kat) && (!tryb || b.tryb === tryb) && (!todo || !done.has(b.nr)) && (!zal || (b.data < today && !done.has(b.nr)))
      && (!q || `${b.temat} ${b.zrodlo} ${b.zakres} ${b.data} ${b.knf || ''}`.toLowerCase().includes(q)));
    const byDay = list.reduce((m, b) => ((m[b.data] ||= []).push(b), m), {});
    const lateLabel = region(() => h('label', { class: 'chk' }, checkInput(h('input', { type: 'checkbox', checked: zal, onchange: e => go({ zal: e.target.checked ? '1' : '' }) })), ` tylko zaległe (przed dziś: ${late})`));
    add(root, h('div', { class: 'panel filters' },
      h('label', { class: 'field' }, h('span', {}, 'Szukaj'), h('input', { type: 'search', value: ctx.params.get('q') || '', placeholder: P.searchHint || 'temat, źródło, strony, data',
        onchange: e => go({ q: e.target.value }) })),
      sel('kat', 'Kategoria', Object.keys(D.stat.kat), kat),
      sel('tryb', 'Tryb', Object.keys(D.stat.tryb), tryb),
      h('label', { class: 'chk' }, checkInput(h('input', { type: 'checkbox', checked: todo, onchange: e => go({ todo: e.target.checked ? '1' : '' }) })), ' tylko niewykonane'),
      lateLabel.el,
      h('p', { class: 'muted' }, `${list.length} ${plural(list.length, 'blok', 'bloki', 'bloków')} w ${Object.keys(byDay).length} ${plural(Object.keys(byDay).length, 'dniu', 'dniach', 'dniach')}`)),
    null);
    // P2: wiersze i nagłówki dni zapamiętane — po odhaczeniu zamieniany jest tylko wiersz bloku i licznik jego dnia
    const rowOf = new Map(), headOf = new Map();
    const dayPanel = ([d, bl]) => {
      const head = region(() => h('h2', { class: 'cfa-dh' }, h('a', { href: `#/${P.id}?v=dzien&d=${d}` }, `${dayShort(d)} ${shortDate(d)}`),
        h('span', { class: 'muted' }, ` · ${ratio(bl.filter(b => done.has(b.nr)).length, bl.length)}`)));
      headOf.set(d, head);
      return h('section', { class: 'panel' }, head.el,
        h('div', { class: 'cfa-list' }, bl.map(b => { const el = blockRow(b); rowOf.set(b.nr, el); return el; })));   // bez indeksu jako „next”
    };
    // U-b: harmonogram zaczyna się od dziś; minione dni zwinięte i budowane dopiero po rozwinięciu (bez filtrów „zaległe” / wyszukiwania)
    const days = Object.entries(byDay), past = zal || q ? [] : days.filter(([d]) => d < today);
    const pastHead = region(() => { const pb = past.flatMap(([, bl]) => bl);
      return h('h2', {}, `Minione dni (${past.length}) · wykonane ${pb.filter(b => done.has(b.nr)).length} z ${pb.length} ${gen(pb.length, 'bloku', 'bloków')}`); });
    if (past.length) {
      const box = h('div', {});
      add(root, h('details', { class: 'panel fold cf-past', open: harmoPast[P.id] || null, ontoggle: e => {
        harmoPast[P.id] = e.target.open;
        if (e.target.open && !box.firstChild) add(box, past.map(dayPanel));
      } }, h('summary', {}, pastHead.el), box));
    }
    // D-119: ścieżka — nagłówki tygodni (zakres dat i wykonanie tygodnia) między dniami
    let wk = '';
    const weekOf = d => addDays(d, 1 - weekday(d)), weekHead = new Map();
    add(root, days.filter(x => !past.includes(x)).flatMap(x => {
      const w = weekOf(x[0]), out = [];
      if (w !== wk && !q && !zal) { wk = w;
        const head = region(() => { const wb = D.bloki.filter(b => b.data >= w && b.data <= addDays(w, 6));
          return h('h2', { class: 'cf-week' }, h('span', {}, `Tydzień ${shortDate(w)}–${shortDate(addDays(w, 6))}`), h('span', { class: 'muted' }, `${wb.filter(b => done.has(b.nr)).length} / ${wb.length} ${gen(wb.length, 'bloku', 'bloków')}`)); });
        weekHead.set(w, head); out.push(head.el); }
      out.push(dayPanel(x));
      return out;
    }));
    // Filtry „tylko niewykonane” / „tylko zaległe” zmieniają skład listy — wtedy pełne przerysowanie (jak dotąd)
    if (!todo && !zal) update = nrs => {
      hero.refresh(); lateLabel.refresh(); if (past.length) pastHead.refresh();
      for (const nr of nrs || []) {
        const b = D.bloki.find(x => x.nr === nr), el = rowOf.get(nr);
        if (el?.isConnected) rowOf.set(nr, swap(el, blockRow(b)));
        if (b) { headOf.get(b.data)?.refresh(); weekHead.get(weekOf(b.data))?.refresh(); }
      }
    };
  }

  // ---------------- Kalendarz
  if (view === 'kalendarz') {
    const months = [...new Set(Object.keys(P.byDay).map(d => d.slice(0, 7)).concat(EXAM ? [EXAM.slice(0, 7)] : []))].sort();
    add(root, h('div', { class: 'cal-legend' },
      h('span', { class: 'cl c-0' }, '0%'), h('span', { class: 'cl c-1' }, 'część'), h('span', { class: 'cl c-2' }, '100%'),
      h('span', { class: 'cl c-mock' }, P.mock.word.toLowerCase()), h('span', { class: 'cl c-exam' }, 'egzamin')));
    for (const ym of months) {
      const [y, m] = ym.split('-').map(Number);
      const first = `${ym}-01`, days = new Date(y, m, 0).getDate();
      const cells = [...Array(weekday(first) - 1)].map(() => h('span', { class: 'cal-e' }));
      for (let i = 1; i <= days; i++) {
        const d = `${ym}-${String(i).padStart(2, '0')}`, bl = P.byDay[d] || [];
        const k = bl.filter(b => done.has(b.nr)).length;
        const cls = d === EXAM ? 'c-exam' : !bl.length ? 'c-none' : D.mockCFA.includes(d) ? 'c-mock' : k === bl.length ? 'c-2' : k > 0 ? 'c-1' : 'c-0';
        cells.push(bl.length || d === EXAM
          ? h('a', { class: `cal-d ${cls}${d === today ? ' is-today' : ''}${d < today && bl.length && k < bl.length ? ' is-late' : ''}`, href: `#/${P.id}?v=dzien&d=${d}`,
            'aria-label': `${headDate(d)}: ${bl.length ? `${k} z ${bl.length} ${plural(bl.length, 'bloku', 'bloków', 'bloków')}` : 'egzamin'}`, style: { '--v': bl.length ? String(k / bl.length) : '0' } },
            // D-119: nasycenie koloru = część bloków dnia wykonana (zamiast „0/3” w każdej komórce); kropki = liczba bloków
            h('span', {}, String(i)), bl.length ? h('small', { class: 'cal-dots', 'aria-hidden': 'true' }, bl.map(b => h('i', { class: done.has(b.nr) ? 'is-on' : null }))) : h('small', {}, 'egz.'))
          : h('span', { class: 'cal-d c-none' }, h('span', {}, String(i))));
      }
      add(root, section(`cal-${ym}`, parse(first).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' }),
        h('div', { class: 'cal' }, ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'].map(x => h('span', { class: 'cal-h' }, x)), cells)));
    }
  }

  // ---------------- Error log
  if (view === 'log') {
    const all = [...(store?.state?.[P.fields.errors] || [])].sort((a, b) => (a.data < b.data ? 1 : -1));
    const lk = ctx.params.get('lk') || '', lq = (ctx.params.get('lq') || '').toLowerCase();
    const entries = all.filter(x => (!lk || x.rodzaj === lk) && (!lq || `${x.temat} ${x.regula} ${x.data}`.toLowerCase().includes(lq)));
    const edit = ctx.params.get('e');
    const cur = entries.find(x => x.id === edit) || {};
    const f = {
      data: h('input', { type: 'date', value: cur.data || today }),
      temat: h('input', { value: cur.temat || '', placeholder: P.log.placeholder }),
      rodzaj: h('select', {}, KINDS.map(k => h('option', { value: k, selected: k === (cur.rodzaj || KINDS[0]) }, k))),
      regula: h('textarea', { rows: '3', placeholder: 'prawidłowa reguła / wniosek' }, cur.regula || ''),
    };
    const saveEntry = async () => {
      if (!f.temat.value.trim()) return err(new Error('Podaj temat lub źródło.'));
      const id = cur.id || `e_${Date.now().toString(36)}`;
      try {
        await store.record(P.types.errPut, { id, data: { egz: P.name, data: f.data.value, temat: f.temat.value.trim(), rodzaj: f.rodzaj.value, regula: f.regula.value.trim() } });
        ctx.flash(cur.id ? 'Zapisano zmiany wpisu.' : 'Dodano wpis do error logu.'); go({ e: '' });
      } catch (e) { err(e); }
    };
    // Import CSV zgodny z v3 — tylko CFA (plik error logu z poprzedniej wersji aplikacji CFA)
    const csvInput = P.log.importV3 && h('input', { type: 'file', accept: '.csv,text/csv', hidden: true, onchange: async () => {
      const file = csvInput.files[0]; if (!file) return;
      try {
        const pv = previewEvents(store, await cfaErrorLogEvents(await file.text(), sha256), 'cfa-errors');
        if (!pv.ok) return err(new Error(pv.errors.join(' ')));
        if (!confirm(`Nowe wpisy: ${pv.fresh.length}, już znane: ${pv.known}. Zaimportować?`)) return;
        const n = await apply(store, pv); ctx.flash(`Zaimportowano ${n} wpisów.`); ctx.rerender();
      } catch (e) { err(e); }
    } });
    const counts = KINDS.map(k => [k, all.filter(x => x.rodzaj === k).length]).filter(([, n]) => n);
    add(root, h('section', { class: 'panel' }, h('h2', {}, cur.id ? 'Edytuj wpis' : 'Nowy wpis'),
      h('div', { class: 'form-grid' },
        h('label', { class: 'field' }, h('span', {}, 'Data'), f.data),
        h('label', { class: 'field' }, h('span', {}, 'Temat / źródło'), f.temat),
        h('label', { class: 'field' }, h('span', {}, 'Rodzaj błędu'), f.rodzaj),
        h('label', { class: 'field wide' }, h('span', {}, 'Prawidłowa reguła'), f.regula)),
      h('div', { class: 'row' }, h('button', { class: 'primary', disabled: !store, onclick: saveEntry }, cur.id ? 'Zapisz zmiany' : 'Dodaj wpis'),
        cur.id && h('button', { onclick: () => go({ e: '' }) }, 'Anuluj'))),
    // Filtr wg rodzaju błędu i wyszukiwanie (powtórka przed egzaminem) — tylko widok, bez zmian w danych
    all.length > 0 && h('div', { class: 'cf-search field' }, h('span', {}, 'Szukaj w error logu'),
      h('input', { type: 'search', value: ctx.params.get('lq') || '', placeholder: 'temat, reguła, data', 'aria-label': 'Szukaj w error logu', onchange: e => go({ lq: e.target.value }) })),
    counts.length > 0 && h('div', { class: 'cf-kinds', role: 'group', 'aria-label': 'Rodzaj błędu' },
      h('button', { class: 'chip-b', 'aria-pressed': String(!lk), onclick: () => go({ lk: '' }) }, `Wszystkie: ${all.length}`),
      counts.map(([k, n]) => h('button', { class: 'chip-b', 'aria-pressed': String(lk === k), onclick: () => go({ lk: lk === k ? '' : k }) }, `${k}: ${n}`))),
    h('div', { class: 'row' },
      h('button', { disabled: !all.length, onclick: () => {
        const head = 'egzamin;data;temat_zrodlo;rodzaj_bledu;prawidlowa_regula';
        const rows = all.map(e => [e.egz || P.name, e.data, e.temat, e.rodzaj, e.regula].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'));
        const file = new File(['﻿' + head + '\n' + rows.join('\n')], P.log.csv, { type: 'text/csv' });
        const a = h('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove();
      } }, 'Eksport CSV'),
      csvInput && h('button', { disabled: !store, onclick: () => { csvInput.value = ''; csvInput.click(); } }, 'Import CSV (v3)'), csvInput),
    entries.length === 0 ? h('p', { class: 'muted' }, all.length ? 'Brak wpisów spełniających filtr.' : 'Error log jest pusty.') :
      h('div', { class: 'log-list' }, entries.map(e => h('article', { class: 'log-item' },
        h('div', { class: 'log-head' }, h('span', { class: 'mode m-an' }, e.rodzaj), h('span', { class: 'muted' }, e.data)),
        h('p', { class: 'log-t' }, e.temat),
        e.regula && h('p', { class: 'log-r' }, e.regula),
        h('div', { class: 'row' },
          h('button', { onclick: () => go({ e: e.id }) }, 'Edytuj'),
          h('button', { class: 'danger', onclick: async () => {
            if (!confirm('Usunąć wpis?')) return;
            try { await store.record(P.types.errDel, { id: e.id }); ctx.flash('Usunięto wpis.'); ctx.rerender(); } catch (x) { err(x); }
          } }, 'Usuń'))))));
  }

  // ---------------- Plan (działy / obszary, mocki / symulacje, statystyki) — zależny od planu
  if (view === 'plan') { add(root, tempoPanel(), progressPanel()); P.plan(root, { done, pace, late, rs }); }

  // D-119: szacunek tempa — bloki dziennie z ostatnich dni (daty odhaczeń), tempo wymagane do końca planu i przewidywany koniec
  function tempoPanel() {
    const end = D.stat.end, endTxt = `${dayShort(end)} ${shortDate(end)}.${end.slice(0, 4)}`;
    const body = tm.finished ? [h('p', { class: 'cf-tempo-v' }, 'Wszystkie bloki wykonane')]
      : !tm.ok ? [h('p', { class: 'cf-tempo-v' }, 'Szacunek jeszcze niedostępny'),
        h('p', { class: 'muted' }, tm.reason === 'short' ? `Potrzeba co najmniej 7 dni od pierwszego odhaczenia (jeszcze ${tm.wait} ${plural(tm.wait, 'dzień', 'dni', 'dni')}).`
          : tm.reason === 'zero' ? 'W ostatnich dniach nie odhaczono żadnego bloku.' : 'Szacunek pojawi się po pierwszych odhaczonych blokach.')]
      : [h('p', { class: 'cf-tempo-v' }, `Przy obecnym tempie koniec ok. ${dayShort(tm.end)} ${shortDate(tm.end)}.${tm.end.slice(0, 4)}`),
        h('p', { class: `cf-tempo-d${tm.delta > 0 ? ' is-late' : ''}` }, tm.delta > 0 ? `${tm.delta} ${plural(tm.delta, 'dzień', 'dni', 'dni')} po końcu planu (${endTxt})`
          : tm.delta < 0 ? `${-tm.delta} ${plural(-tm.delta, 'dzień', 'dni', 'dni')} przed końcem planu (${endTxt})` : `w dniu końca planu (${endTxt})`)];
    const meter = (label, v, max, cls) => h('div', { class: `cf-tm-row ${cls}` }, h('span', { class: 'cf-tm-l' }, label),
      h('span', { class: 'cf-tm-bar' }, h('span', { style: { width: `${max ? Math.min(100, (v / max) * 100) : 0}%` } })), h('strong', {}, fmt(v, 1)));
    const max = Math.max(tm.rate || 0, tm.need || 0, 0.1);
    return h('section', { class: 'panel cf-tempo-p', 'aria-labelledby': 'cf-tm-h' },
      h('h2', { id: 'cf-tm-h' }, icon('activity', { size: 20 }), 'Tempo', h('span', { class: 'cf-est' }, 'szacunek')),
      ...body,
      h('div', { class: 'cf-tm' },
        tm.ok && !tm.finished && meter(`Obecne (${tm.span} dni)`, tm.rate, max, 'is-now'),
        !tm.finished && meter('Wymagane do końca planu', tm.need, max, 'is-need'),
        h('p', { class: 'muted small' }, 'Bloki dziennie. Obecne tempo — z dat odhaczeń zapisanych w aplikacji (dni kalendarzowe, łącznie z wolnymi); to prognoza, nie wynik.')));
  }

  // F-N1 / F-N3 (D-113): postęp względem planu — bloki wykonane (wg dnia bloku w planie) narastająco na tle planu, z kreską „dziś”,
  // i mapa wykonania dni (tygodnie × dni). Wyłącznie z planu i dziennika postępu.
  function progressPanel() {
    const days = [...new Set(D.bloki.map(b => b.data))].sort(), by = new Map(days.map(d => [d, D.bloki.filter(b => b.data === d)]));
    let cp = 0, cd = 0, /** @type {number | null} */ mark = null;
    const planCum = [], doneCum = [];
    days.forEach((d, i) => { const l = by.get(d); cp += l.length; cd += l.filter(b => done.has(b.nr)).length;
      planCum.push(cp); doneCum.push(d <= today ? cd : null); if (d <= today) mark = i; });
    const dueNow = mark == null ? 0 : planCum[mark], doneNow = mark == null ? 0 : doneCum[mark];
    const mon = d => addDays(d, 1 - weekday(d)), first = mon(days[0]), last = days[days.length - 1];
    const weeks = [];
    for (let w = first; w <= last; w = addDays(w, 7)) weeks.push([...Array(7)].map((_, i) => { const d = addDays(w, i), l = by.get(d);
      if (d < days[0] || d > last) return null;
      return { date: d, today: d === today, v: !l ? null : d > today ? null : l.filter(b => done.has(b.nr)).length / l.length,
        title: `${dayShort(d)} ${shortDate(d)}: ${l ? `${l.filter(b => done.has(b.nr)).length} / ${l.length} ${gen(l.length, 'bloku', 'bloków')}` : 'bez bloków'}` }; }));
    return h('section', { class: 'panel cf-progress', 'aria-labelledby': 'cf-prog-h', style: { '--ch': 'var(--cfa)' } },
      h('div', { class: 'cf-prog-head' }, h('h2', { id: 'cf-prog-h' }, 'Postęp względem planu'),
        h('p', { class: 'muted' }, mark == null ? `Plan zaczyna się ${dayShort(days[0])} ${shortDate(days[0])}.` : `Do dziś wg planu: ${dueNow} ${plural(dueNow, 'blok', 'bloki', 'bloków')} · wykonane z nich: ${doneNow} (${dueNow ? Math.round((doneNow / dueNow) * 100) : 0}%)`)),
      h('div', { class: 'cf-prog-grid' },
        h('div', { class: 'cf-prog-chart' }, areaChart(days.map(d => `${dayShort(d)} ${shortDate(d)}`), [{ values: planCum, cls: 'is-plan', fill: false }, { values: doneCum }],
          { title: `Bloki narastająco: plan ${D.bloki.length}, do dziś wg planu ${dueNow}, wykonane z nich ${doneNow}`, width: matchMedia('(min-width: 900px)').matches ? 560 : 320, height: 150, max: D.bloki.length, mark: mark ?? -1, names: ['plan', 'wykonane'] }),
          h('p', { class: 'cf-legend' }, h('span', { class: 'lg-done' }, 'wykonane'), h('span', { class: 'lg-plan' }, 'plan'), mark != null && h('span', { class: 'lg-today' }, 'dziś'))),
        h('div', { class: 'cf-heat' }, h('p', { class: 'muted small' }, 'Wykonanie dni'),
          heatmap(weeks, { label: `Wykonanie bloków w dniach planu: ${weeks.flat().filter(c => c?.v === 1).length} dni w całości` }),
          h('p', { class: 'cf-legend' }, h('span', { class: 'lg-h0' }, '0%'), h('span', { class: 'lg-h4' }, '100%')))));
  }
}

// Wiersz statystyk trybów — wspólny dla obu planów
export const modeStats = (D, done) => Object.entries(D.stat.tryb).map(([k, n]) =>
  [h('dt', {}, k), h('dd', {}, `${n} ${plural(n, 'blok', 'bloki', 'bloków')} · wykonane ${D.bloki.filter(b => b.tryb === k && done.has(b.nr)).length}`)]);
