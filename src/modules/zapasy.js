// Moduł Zapasy (Etap 4, odsłona 2): odwzorowanie funkcji pierwotnego pliku ZAPASY_DIETA.html
// na nowej architekturze — stan liczony z inwentaryzacji i planu (D-003, D-027), zapis zdarzeniami,
// bez dat zakodowanych na sztywno i bez wstawiania danych do innerHTML.
import { h, clear, fmt, plural, add, numberOf } from '../ui/dom.js';
import { shoppingList, nextShopping, allItems, runway, lastOperation, stockSeries, usedBetween } from '../core/calc/inventory.js';
import { shopKey, shopChecked, settingEvents } from '../core/calc/checks.js';
import { areaChart } from '../ui/charts.js';
import { checkInput } from '../ui/check.js';
import { daysText, parts } from '../ui/text.js';
import { icon } from '../ui/icons.js';
import { sheet as dialog, statusBadge } from '../ui/components.js';
import { addDays, dayShort, headDate, longDate, shortDate, diffDays } from '../core/dates.js';
import { resolveDay, inPlan, PLAN_START, PLAN_END } from '../core/resolver.js';
import { region, holdFocus } from '../ui/patch.js';
import { CATS, SAFE, SORTS, sorter, stockRows, v31Date, zapasyTools } from './zapasy_tools.js';
import { renderZapasyHz } from './zapasy_hz.js';
import { isHoryzont } from '../ui/prefs.js';

// W1 (audyt 31.10.2026): pole „Stan” bez surowych ułamków („3.666667”) — wartość do 1 miejsca po przecinku (zapis bez zmian, dopiero wpis użytkownika)
const inputQty = q => String(Math.round(q * 10) / 10);
// Rozwinięte sekcje przetrwają przerysowanie widoku po zapisie (np. kilka korekt z rzędu) — stan wyłącznie interfejsu.
const opened = new Set();
const keepOpen = key => ({ open: opened.has(key) || null, ontoggle: e => { if (e.target.open) opened.add(key); else opened.delete(key); } });

/** @param {HTMLElement} root @param {import('../core/types').Ctx} ctx */
export function renderZapasy(root, ctx) {
  const { store, today } = ctx;
  if (!store) {
    add(root, h('h1', {}, 'Zapasy'), h('div', { class: 'banner err' }, 'Baza danych jest niedostępna — stany nie mogą być wyświetlone ani zapisane.'));
    return;
  }
  if (isHoryzont()) return renderZapasyHz(root, ctx);
  const cat = ctx.params.get('c') || 'Wszystko';
  const sort = ctx.params.get('sort') || 'days';
  const filter = ctx.params.get('s') || 'all';
  const query = ctx.params.get('q') || '';
  const goto = (o = {}) => {
    const p = new URLSearchParams({ c: cat, sort, s: filter, q: query, ...o });
    [...p].forEach(([k, v]) => { if (!v || (k === 's' && v === 'all') || (k === 'c' && v === 'Wszystko')) p.delete(k); });
    location.hash = `#/zapasy${p.toString() ? `?${p}` : ''}`;
  };
  const msg = h('div', { role: 'status', 'aria-live': 'polite' });
  const err = e => clear(msg).append(h('div', { class: 'banner err' }, e.message || String(e)));
  const items = [...allItems(), ...(store.state.catalogUser || [])];
  const day = resolveDay(today);
  const { save, many, manyOp, opText, undo, addDialog, receiptDialog, historyDialog, backupDialog, aiStatus, zeroAll, factoryList } = zapasyTools(ctx, { items, day, err, rows: () => rows, refresh: prods => refresh(prods) });
  const shop = nextShopping(today, new Date().getHours(), new Date().getMinutes());
  const shopOutside = !inPlan(shop.date);
  const shopOutsideText = today > PLAN_END ? `plan zakończył się ${longDate(PLAN_END)}` : today < PLAN_START ? `plan zaczyna się ${longDate(PLAN_START)}` : `w planie nie ma już zakupów (koniec planu ${longDate(PLAN_END)})`;
  // B3: po końcu slotu zakupów najbliższe zakupy przesuwają się — prognozy „przed zakupami” liczone od nowa (przerysowanie w tle)
  ctx.tick?.(() => { const x = new Date(); if (nextShopping(today, x.getHours(), x.getMinutes()).date !== shop.date) ctx.soft?.(); });
  const cmp = sorter(id => shopIds.has(id));
  // Stan pochodny — zmienne (nie stałe): po punktowym odświeżeniu (P2) przyciski i okna czytają bieżące wartości
  /** @type {any} */ let rows, list, shopIds, counts, soonest, last, packs, known, byNeed, outNow, oldest;
  /** @type {any[]} */ let visible = undefined;
  const compute = () => {
    rows = stockRows(store, items, today);
    list = shoppingList(store.state.inv, today, items);
    shopIds = new Set(list.map(x => x.id));
    counts = rows.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {});
    soonest = rows.filter(r => r.fc?.runOut && r.st > 0).sort((a, b) => (a.fc.runOut < b.fc.runOut ? -1 : 1))[0];
    // Ostatnia operacja na zapasach do „Cofnij” (B1): najnowsza niecofnięta; zapis zbiorczy = jedna operacja, same cofnięcia pomijane
    last = lastOperation(store.allEvents());
    packs = list.reduce((n, x) => n + x.packs, 0);
    const out = rows.filter(r => r.st != null && r.st <= 0 && r.it.tracked !== false);
    outNow = out.length; oldest = out.filter(r => r.si?.shortSince).sort((a, b) => (a.si.shortSince < b.si.shortSince ? -1 : 1))[0] || out[0];
    known = rows.filter(r => r.st != null && r.it.tracked !== false).length;
    // Kolejność listy zakupów wg pilności (najwcześniejszy brak najpierw) — ta sama lista co w oknie planu zakupów
    const runOut = id => rows.find(r => r.it.id === id)?.fc?.runOut || '9999-12-31';
    byNeed = list.slice().sort((a, b) => (runOut(a.id) < runOut(b.id) ? -1 : runOut(a.id) > runOut(b.id) ? 1 : a.name.localeCompare(b.name, 'pl')));
    visible = rows.filter(r => (cat === 'Wszystko' || r.it.category === cat)
      && (filter === 'all' || (filter === 'shop' ? shopIds.has(r.it.id) : r.status === filter))
      && (!query || r.it.name.toLowerCase().includes(query.toLowerCase())));
    visible = visible.sort(cmp[sort] || cmp.days);
  };
  compute();

  // ---------- nagłówek
  add(root, h('header', { class: 'zp-head' }, h('h1', {}, 'Zapasy'),
    h('div', { class: 'topline' }, h('span', { class: 'date' }, headDate(today)),
      // M5 (audyt 10.11): poza planem bez fazy i rodzaju dnia (zużycie z planu = 0)
      day.outside ? h('span', { class: 'chip zp-outside' }, 'poza planem')
        : [h('span', { class: 'chip' }, `Faza ${day.phase ?? 0}`), h('span', { class: 'chip' }, day.dietVariant === 'T' ? 'dzień treningowy' : 'dzień nietreningowy')])), msg);

  // ---------- przegląd: zdrowie magazynu (pasek z liczników statusów) i najbliższe zakupy (D-072)
  const seg = k => (counts[k] || 0) / (rows.length || 1) * 100;
  const dash = region(() => h('section', { class: 'dash', 'aria-label': 'Przegląd zapasów' },
    h('div', { class: 'dash-box zp-health' }, h('p', { class: 'dash-l' }, 'Stan magazynu'),
      h('p', { class: 'dash-v' }, `${rows.length} pozycji`),
      h('span', { class: 'zp-hbar', role: 'img', 'aria-label': `Pilne ${counts.CRITICAL || 0}, średnie ${counts.WARNING || 0}, wystarczające ${counts.OK || 0}, bez stanu ${counts.UNKNOWN || 0}` },
        ['CRITICAL', 'WARNING', 'OK', 'UNKNOWN'].map(k => h('span', { class: `s-${k}`, style: { width: `${seg(k)}%` } }))),
      h('p', { class: 'zp-legend' },
        [['CRITICAL', 'pilne'], ['WARNING', 'średnie'], ['OK', 'OK'], ['UNKNOWN', 'bez stanu']].filter(([k]) => counts[k]).map(([k, l]) =>
          h('span', {}, h('span', { class: `dot-s s-${k}`, 'aria-hidden': 'true' }), `${counts[k]} ${l}`))),
      soonest && h('p', { class: 'muted' }, `Najbliższy brak: ${soonest.it.name} (${dayShort(soonest.fc.runOut)} ${shortDate(soonest.fc.runOut)})`)),
    // D-113: liczby przeglądu — najbliższe zakupy i braki teraz (stan 0, K1) — z tych samych obliczeń co lista
    // M5: zakupy poza planem (po jego końcu) — bez daty „najbliższych zakupów” (w planie ich nie ma)
    h('div', { class: 'dash-box zp-next' }, h('p', { class: 'dash-l' }, 'Najbliższe zakupy'),
      shopOutside ? [h('p', { class: 'dash-v zp-big' }, 'poza planem'), h('p', { class: 'muted' }, shopOutsideText)]
        : [h('p', { class: 'dash-v zp-big' }, `${dayShort(shop.date)} ${shortDate(shop.date)}`),
          h('p', { class: 'muted' }, `${shop.inDays === 0 ? 'dzisiaj' : `za ${shop.inDays} ${plural(shop.inDays, 'dzień', 'dni', 'dni')}`} · ${list.length} ${plural(list.length, 'pozycja', 'pozycje', 'pozycji')} · ${packs} ${plural(packs, 'opakowanie', 'opakowania', 'opakowań')}`)]),
    h('div', { class: `dash-box zp-out${outNow ? ' is-alert' : ''}` }, h('p', { class: 'dash-l' }, 'Brak teraz'),
      h('p', { class: 'dash-v zp-big' }, String(outNow), h('span', { class: 'unit' }, ` ${plural(outNow, 'pozycja', 'pozycje', 'pozycji')}`)),
      h('p', { class: 'muted' }, outNow ? (oldest.si?.shortSince ? `najdłużej: ${oldest.it.name} (od ${dayShort(oldest.si.shortSince)} ${shortDate(oldest.si.shortSince)})` : `m.in. ${oldest.it.name}`) : 'wszystkie śledzone pozycje są na stanie'))));
  add(root, dash.el);

  // ---------- akcje: zwarta siatka ikon (wszystkie funkcje D-046 bez zmian)
  const act = (ic, label, onclick, extra = {}) => h('button', { class: 'zp-act', onclick, ...extra }, icon(ic, { size: 20 }), h('span', {}, label));
  const actions = region(() => h('div', { class: 'actions', role: 'group', 'aria-label': 'Narzędzia zapasów' },
    act('shopping-cart', 'Zakupy', () => shopDialog(), { class: 'zp-act primary' }),
    act('plus', 'Dodaj', () => addDialog()),
    act('receipt', 'Paragon', () => receiptDialog()),
    act('undo-2', 'Cofnij', () => undo(last), { disabled: !last, title: last ? `Cofnij: ${opText(last)}` : 'Brak zmian do cofnięcia' }),
    act('history', 'Historia', () => historyDialog()),
    act('clipboard-list', 'Raport', () => aiStatus(), { 'aria-label': 'Raport zapasów do schowka', title: 'Skopiuj raport zapasów (tekst dla asystenta) do schowka' }),
    act('save', 'Kopia', () => backupDialog())));
  add(root, actions.el);

  // ---------- do kupienia: najpilniejsze pozycje z listy zakupów, „Kupione” jednym dotknięciem (D-072)
  const shopCard = region(() => h('section', { class: 'zp-shop', 'aria-labelledby': 'zp-shop-h' },
    h('div', { class: 'zp-shop-h' }, h('h2', { id: 'zp-shop-h' }, icon('shopping-cart', { size: 18 }), 'Do kupienia'),
      h('span', { class: 'zp-shop-d' }, `${dayShort(shop.date)} ${shortDate(shop.date)} · ${shop.inDays === 0 ? 'dzisiaj' : `za ${shop.inDays} ${plural(shop.inDays, 'dzień', 'dni', 'dni')}`}`)),
    h('p', { class: 'muted' }, `Następne zakupy: ${list.length} ${plural(list.length, 'pozycja', 'pozycje', 'pozycji')} · ${packs} ${plural(packs, 'opakowanie', 'opakowania', 'opakowań')}. Najpilniejsze:`),
    list.length === 0 ? h('p', { class: 'muted' }, known ? 'Nic nie trzeba kupować — zapasy wystarczą.' : 'Ustaw stany pozycji, aby wyliczyć zakupy.') :
      h('ul', { class: 'zp-buy' }, byNeed.slice(0, 5).map(x => h('li', {},
        h('span', { class: 'zp-buy-n' }, x.name, h('span', { class: 'muted' }, `${x.packs} × ${fmt(x.packSize)} ${x.unit} · masz ${fmt(x.current, 1)}`)),
        h('button', { class: 'zp-buy-b', 'aria-label': `Kupione: ${x.name}, +${fmt(x.toBuy)} ${x.unit}`,
          onclick: () => save('inv.move', { prod: x.id, qty: x.toBuy, date: today, kind: 'purchase' }, `${x.name}: +${fmt(x.toBuy)} ${x.unit} (kupione)`) },
          icon('check', { size: 16 }), h('span', {}, `+${fmt(x.toBuy)} ${x.unit}`))))),
    list.length > 5 && h('button', { class: 'zp-more-b', onclick: () => shopDialog() }, `Pełny plan zakupów (${list.length})`)));

  // ---------- korekta zużycia dnia (rzadko) — zwinięta
  const dayFix = h('details', { class: 'daycard', ...keepOpen('dayfix') },
    h('summary', {}, icon('sliders-horizontal', { size: 18 }), h('span', {}, 'Korekta zużycia dnia'),
      h('span', { class: 'muted' }, 'zużycie liczone automatycznie z planu')),
    h('p', { class: 'muted' }, `${headDate(today)} · ${day.dietVariant === 'T' ? 'dzień treningowy' : 'dzień nietreningowy'} · Faza ${day.phase ?? 0}. Użyj, gdy rzeczywiste zużycie różni się od planu o cały dzień.`),
    h('div', { class: 'row' },
      h('button', { onclick: () => save('inv.dayshift', { date: today, dir: 1 }, 'Cofnięto zużycie jednego dnia.') }, '+1 dzień (cofnij zużycie)'),
      h('button', { onclick: () => save('inv.dayshift', { date: today, dir: -1 }, 'Odliczono zużycie jednego dnia.') }, '−1 dzień (odlicz)')));

  // ---------- filtry, wyszukiwarka, sortowanie, kategorie
  const zmain = h('div', { class: 'zp-main' });
  const counters = region(() => h('div', { class: 'counters', role: 'group', 'aria-label': 'Filtr statusu' },
    [['CRITICAL', 'Pilne'], ['WARNING', 'Średnie'], ['OK', 'OK']].map(([k, lab]) =>
      h('button', { class: `counter c-${k}${filter === k ? ' is-on' : ''}`, 'aria-pressed': String(filter === k),
        onclick: () => goto({ s: filter === k ? 'all' : k }) }, h('span', { class: `dot-s s-${k}`, 'aria-hidden': 'true' }), h('strong', {}, String(counts[k] || 0)), h('span', {}, lab))),
    // U-c: filtr „Do zakupów” (pozycje z listy najbliższych zakupów) — był w logice (s=shop), bez przycisku
    h('button', { class: `counter c-shop${filter === 'shop' ? ' is-on' : ''}`, 'aria-pressed': String(filter === 'shop'),
      onclick: () => goto({ s: filter === 'shop' ? 'all' : 'shop' }) }, icon('shopping-cart', { size: 14 }), h('strong', {}, String(list.length)), h('span', {}, 'Do zakupów'))));
  add(zmain, counters.el,
    h('div', { class: 'toolbar' },
      // U-c: filtrowanie na bieżąco podczas pisania (bez przerysowania widoku — fokus i klawiatura zostają); adres aktualizowany bez zdarzenia
      h('input', { type: 'search', id: 'zp-q', value: query, placeholder: 'Szukaj pozycji…', 'aria-label': 'Szukaj pozycji',
        oninput: e => liveSearch(e.target.value) }),
      h('select', { 'aria-label': 'Sortowanie', onchange: e => goto({ sort: e.target.value }) },
        SORTS.map(([v, lab]) => h('option', { value: v, selected: v === sort }, lab)))),
    h('div', { class: 'pills' }, CATS.map(c => h('button', { class: `pill-b${c === cat ? ' is-on' : ''}`, 'aria-pressed': String(c === cat),
      onclick: () => goto({ c }) }, c))));

  // ---------- lista pozycji

  // U-c: wyszukiwanie na bieżąco — zawężanie ukrywa pozycje już wyświetlone; poszerzenie poza zapytanie z adresu przerysowuje widok
  const empty = h('p', { class: 'muted zp-empty', hidden: true }, 'Brak pozycji pasujących do wyszukiwania.');
  let searchTimer = null;
  function liveSearch(v) {
    const t = v.trim().toLowerCase();
    const p = new URLSearchParams(location.hash.split('?')[1] || '');
    if (t) p.set('q', v.trim()); else p.delete('q');
    history.replaceState(history.state, '', `#/zapasy${p.toString() ? `?${p}` : ''}`);
    if (query && !t.includes(query.toLowerCase())) { clearTimeout(searchTimer); searchTimer = setTimeout(() => ctx.rerender(), 300); return; }
    narrow(t);
  }
  function narrow(t) {
    let n = 0;
    zmain.querySelectorAll('.inv-item').forEach(el => { const hit = !t || el.querySelector('h3').textContent.toLowerCase().includes(t); el.hidden = !hit; n += hit; });
    empty.hidden = n > 0 || visible.length === 0;
  }
  add(zmain, empty,
    // U-g: znaczenie pola „Stan” (D-027 — inwentaryzacja na koniec dnia; od następnego dnia odliczane zużycie z planu)
    h('p', { class: 'muted zp-hint', id: 'zp-stan-hint' }, icon('info', { size: 14 }),
      'Pole „Stan” to ilość na koniec dzisiejszego dnia — wpisz, ile zostanie po dzisiejszych posiłkach. Od jutra aplikacja odlicza zużycie z planu.'));
  const itemEl = r => {
      const it = r.it;
      const runsOutBeforeShopping = r.fc?.runOut && r.fc.runOut <= shop.date;
      const lowAfter = ['CRITICAL', 'WARNING'].includes(r.status);
      const rw = r.st != null && it.tracked !== false && r.daily > 0 ? runway(it, r.fc, shop.inDays) : null;
      return h('article', { class: `inv-item st-${r.status}`, id: `zp-${it.id}` },
        h('div', { class: 'inv-head' },
          h('h3', {}, it.name),
          statusBadge(r.status, r.info.label, { class: `pill pill-${r.status} sb sb-${r.status}` })),
        h('p', { class: 'inv-sum' },
          h('span', { class: 'tag' }, it.category === 'Suplementy' ? 'SUPLEMENT' : it.shelfLife === 'short' ? 'ŚWIEŻE (≤7D)' : 'TRWAŁE (>7D)'),
          h('span', { class: 'inv-meta' },
            r.st == null ? 'Stan nieznany — ustaw stan poniżej.' :
            r.st <= 0 ? (r.si?.shortSince ? `Brak od ${dayShort(r.si.shortSince)} ${shortDate(r.si.shortSince)} · wg planu zabrakło ${fmt(r.si.deficit, 1)} ${it.unit}` : 'Brak — stan 0') :
            r.fc?.lastCovered ? `Wystarczy do: ${v31Date(r.fc.lastCovered)}` : r.daily ? 'Wystarczy do: dziś' : 'Nie jest zużywana'),
          r.st != null && it.tracked !== false && r.daily > 0 && h('span', { class: runsOutBeforeShopping || r.st <= 0 ? 'inv-warn' : lowAfter ? 'inv-ok inv-low' : 'inv-ok' },
            (() => {
              if (r.st <= 0) return [icon('triangle-alert', { size: 14 }), `Brak na ${shop.inDays} ${plural(shop.inDays, 'dzień', 'dni', 'dni')} przed zakupami`];
              // B7: status v31 (pilne / średnie) liczony od dziś zostaje (D-046); komunikat mówi wprost, że do zakupów wystarczy,
              // ale zapas jest krótki — zamiast sprzecznego zestawienia „pilne” + „✓ wystarczy”
              if (!runsOutBeforeShopping) return lowAfter ? `✓ Wystarczy do zakupów (${dayShort(shop.date)} ${shortDate(shop.date)}) · zapas ${r.status === 'CRITICAL' ? 'pilny' : 'średni'}${shopIds.has(it.id) ? ' — na liście zakupów' : ''}` : '✓ Wystarczy do zakupów';
              const d = Math.max(1, diffDays(r.fc.runOut, shop.date));
              return [icon('triangle-alert', { size: 14 }), `Skończy się ${d} ${plural(d, 'dzień', 'dni', 'dni')} przed zakupami`];
            })())),
        // Pasek zapasu: dni pokrycia na tle 14 dni (suplementy 30) z kreską dnia zakupów
        rw && h('span', { class: 'zp-run', role: 'img', 'aria-label': `Zapas na ${daysText(rw.days)}, zakupy za ${shop.inDays} ${plural(shop.inDays, 'dzień', 'dni', 'dni')}` },
          h('span', { class: 'zp-run-f', style: { width: `${rw.pct}%` } }), h('span', { class: 'zp-run-s', style: { left: `${rw.shopPct}%` } })),
        it.tracked === false ? h('p', { class: 'muted' }, 'Pozycja nieśledzona (zapas wieloletni).') :
          h('div', { class: 'inv-actions' },
            h('label', { class: 'inv-set' }, h('span', { class: 'sr-only' }, 'Stan'),
              h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', value: r.st == null ? '' : inputQty(r.st),
                'aria-label': `Stan: ${it.name}`, 'aria-describedby': 'zp-stan-hint', title: 'Stan na koniec dzisiejszego dnia',
                // B2 (audyt 23.10.2026): puste albo nieczytelne pole (np. przecinek, którego przeglądarka nie przyjęła) NIE jest zerem —
                // Number('') === 0 zapisywało „⛔ BRAK”; wtedy stan bez zmian, pole wraca do wartości z planu
                onchange: e => {
                  const raw = e.target.value.trim(), n = numberOf(e.target), v = n == null ? NaN : n;   // W2: badInput = nieczytelne
                  if (Number.isFinite(v) && v >= 0) return save('inv.count', { prod: it.id, qty: v, date: today }, `${it.name}: stan ${fmt(v, 1)} ${it.unit}`);
                  e.target.value = r.st == null ? '' : inputQty(r.st);
                  ctx.flash(raw === '' && !e.target.validity?.badInput ? `${it.name}: puste pole „Stan” — stan bez zmian. Brak pozycji wpisz jako 0.` : `${it.name}: niepoprawna wartość — stan bez zmian.`, 'info');
                } }),
              h('span', {}, it.unit)),
            h('button', { class: 'zp-pack', 'aria-label': `+ opakowanie (${fmt(it.packSize || 1)} ${it.unit}): ${it.name}`,
              onclick: () => save('inv.move', { prod: it.id, qty: it.packSize || 1, date: today, kind: 'purchase' }, `${it.name}: +${fmt(it.packSize || 1)} ${it.unit}`) },
              icon('plus', { size: 16 }), h('span', {}, `${fmt(it.packSize || 1)} ${it.unit}`)),
            moreBox()),
        it.tracked === false && moreBox());
      // Szczegóły i rzadsze korekty — zwinięte (w wierszu czynności; po rozwinięciu zajmują całą szerokość)
      // F-Z4 (D-113): historia stanu (14 dni) i prognoza (14 dni) na wykresie + zużycie wg planu — liczone dopiero po rozwinięciu
      function histBox() {
        const box = h('div', { class: 'zp-hist' });
        const fill = () => {
          if (box.firstChild || r.st == null || it.tracked === false) return;
          const from = addDays(today, -13), to = addDays(today, 14), ser = stockSeries(store.state.inv, it.id, from, to);
          const past = ser.map((p, i) => (i <= 13 && p.date >= PLAN_START ? p.qty : null)), fut = ser.map((p, i) => (i >= 13 ? p.qty : null));
          const back = ser.find(p => p.qty != null && p.date >= PLAN_START);   // D-121: dni sprzed startu planu bez historii
          add(box, h('p', { class: 'zp-hist-h' }, h('strong', {}, 'Stan w czasie'), h('span', { class: 'muted' }, ' · 14 dni wstecz i prognoza wg planu')),
            h('div', { class: 'zp-hist-c', style: { '--ch': `var(--${r.status === 'CRITICAL' ? 'danger' : r.status === 'WARNING' ? 'warning' : 'success'})` } },
              areaChart(ser.map(p => `${dayShort(p.date)} ${shortDate(p.date)}`), [{ values: past }, { values: fut, cls: 'is-plan', fill: false }],
                { title: `${it.name}: stan ${back ? `${shortDate(back.date)} ${fmt(back.qty, 1)} ${it.unit}, ` : ''}dziś ${fmt(r.st, 1)} ${it.unit}, prognoza ${shortDate(to)} ${fmt(ser[ser.length - 1].qty ?? 0, 1)} ${it.unit}`,
                  height: 96, mark: 13, fmt: v => `${fmt(v, 0)} ${it.unit}`, names: ['stan', 'prognoza'] })),
            h('p', { class: 'muted small' }, parts(`Zużycie wg planu: ostatnie 14 dni ${fmt(usedBetween(it.id, addDays(today, -13), today), 1)} ${it.unit} · następne 14 dni ${fmt(usedBetween(it.id, addDays(today, 1), to), 1)} ${it.unit}`),
              r.si?.shortSince ? ` · brak od ${dayShort(r.si.shortSince)} ${shortDate(r.si.shortSince)}` : r.fc?.runOut ? ` · skończy się ${dayShort(r.fc.runOut)} ${shortDate(r.fc.runOut)}` : ''));
        };
        return { box, fill };
      }
      function moreBox() {
        const ko = keepOpen(`more:${it.id}`), hb = histBox();
        if (ko.open) hb.fill();
        return h('details', { class: 'zp-more', open: ko.open, ontoggle: e => { ko.ontoggle(e); if (e.target.open) hb.fill(); } }, h('summary', { 'aria-label': `Szczegóły i korekty: ${it.name}` }, icon('ellipsis', { size: 18 }), h('span', {}, 'Więcej')),
          hb.box,
          h('p', { class: 'inv-tags' },
            it.packSize && h('span', { class: 'tag' }, `Opakowanie ${fmt(it.packSize)} ${it.unit}`),
            it.maxLimit && h('span', { class: 'tag' }, `Limit: ${fmt(it.maxLimit)} ${it.unit}`),
            r.daily > 0 && h('span', { class: 'tag' }, `${fmt(r.daily, 2)} ${it.unit}/d`),
            it.note && h('span', { class: 'tag' }, it.note),
            h('span', { class: 'tag' }, it.category),
            SAFE.has(it.name) && h('a', { class: 'btn zp-safe', href: `#/bezpieczenstwo?q=${encodeURIComponent(it.name)}` }, 'Przechowywanie →')),
          it.tracked !== false && h('div', { class: 'row' },
            // K1: „− porcja” najwyżej do zera (stan nie bywa ujemny)
            h('button', { disabled: !(r.st > 0) || null, onclick: () => save('inv.move', { prod: it.id, qty: -Math.min(r.daily || 1, r.st), date: today, kind: 'adjust' }, `${it.name}: −1 porcja`) }, '− porcja'),
            h('button', { onclick: () => save('inv.move', { prod: it.id, qty: (r.daily || 1), date: today, kind: 'adjust' }, `${it.name}: +1 porcja`) }, '+ porcja'),
            String(it.id).startsWith('custom_') && h('button', { 'aria-label': `Edytuj ${it.name}`, onclick: () => addDialog(it) }, icon('pencil', { size: 16 }), 'Edytuj'),
            String(it.id).startsWith('custom_') && h('button', { class: 'danger', 'aria-label': `Usuń ${it.name}`,
              onclick: () => confirm(`Usunąć pozycję „${it.name}”?`) && save('cat.delete', { id: it.id }, `Usunięto ${it.name}.`) }, 'Usuń pozycję'))); }
  };
  const artOf = new Map();
  const invList = h('div', { class: 'inv' }, visible.length === 0 ? h('p', { class: 'muted' }, 'Brak pozycji dla tego widoku.') :
    visible.map(r => { const el = itemEl(r); artOf.set(r.it.id, el); return el; }));
  add(zmain, invList);

  // P2: po zmianie stanu pozycji — przegląd, „Do kupienia”, liczniki, „Cofnij” i karta tej pozycji; skład i kolejność listy
  // (filtr statusu, sortowanie) jak po pełnym przerysowaniu, ale przez przestawienie istniejących kart zamiast budowania ich od nowa.
  function refresh(prods) {
    compute();
    if (!visible.length || !artOf.size) return ctx.rerender();   // pusta lista przed lub po zmianie — pełne przerysowanie
    dash.refresh(); actions.refresh(); shopCard.refresh(); counters.refresh();
    const rowOf = new Map(visible.map(r => [r.it.id, r]));
    // Karty zmienionych pozycji — zbudowane od nowa i wstawione we właściwe miejsce; pozostałe karty zachowują wzajemną
    // kolejność (ich klucze sortowania i filtra się nie zmieniły), więc nie są przenoszone.
    const back = [];
    for (const id of prods) { const el = artOf.get(id); if (el) { back.push([id, holdFocus(el)]); el.remove(); artOf.delete(id); } }
    for (const [id, el] of artOf) if (!rowOf.has(id)) { el.remove(); artOf.delete(id); }
    for (const [id, r] of rowOf) if (!artOf.has(id)) artOf.set(id, itemEl(r));
    let next = null;
    for (let i = visible.length - 1; i >= 0; i--) { const el = artOf.get(visible[i].it.id); if (el.parentNode !== invList) invList.insertBefore(el, next); next = el; }
    for (const [id, restore] of back) restore(artOf.get(id));
    narrow((/** @type {HTMLInputElement | null} */ (document.getElementById('zp-q'))?.value || '').trim().toLowerCase());
  }

  // D-113 (F-G1): polecenie z palety ⌘K — `a=zakupy` otwiera plan zakupów, `a=dodaj` okno nowej pozycji; parametr zdejmowany z adresu
  const act0 = ctx.params.get('a');
  if (act0 === 'zakupy' || act0 === 'dodaj') {
    const p = new URLSearchParams(location.hash.split('?')[1] || ''); p.delete('a');
    history.replaceState(history.state, '', `#/zapasy${p.toString() ? `?${p}` : ''}`);
    setTimeout(() => (act0 === 'zakupy' ? shopDialog() : addDialog()), 0);
  }

  // ---------- operacje zbiorcze (rzadkie, nieodwracalne bez historii) — zwinięte
  add(zmain, h('details', { class: 'zp-bulk' }, h('summary', {}, 'Operacje zbiorcze'), h('div', { class: 'row bulk' },
    h('button', { class: 'danger', onclick: zeroAll }, 'Zeruj stany'),
    h('button', { onclick: factoryList }, 'Fabryczna lista'))));

  // Układ: telefon — przegląd, zakupy, akcje, lista; komputer — lista + przyklejona kolumna zakupów (D-072)
  add(root, h('div', { class: 'zp-layout' }, zmain, h('aside', { class: 'zp-aside', 'aria-label': 'Zakupy i korekty' }, shopCard.el, dayFix)));

  // ================= okna (pozostałe: zapasy_tools.js) =================
  // Tryb zakupów (D-113, F-Z2/F-Z3/F-Z5): lista na najbliższe zakupy pogrupowana wg kategorii; odhaczenia zapisywane jako `setting`
  // `zapasy.shop:<data zakupów>|<pozycja>` — wspólne dla urządzeń (iPhone w sklepie, MacBook) i zachowane po zamknięciu okna;
  // ilość do kupienia można zmienić (domyślnie wyliczona); „Kupione” dodaje zaznaczone pozycje jedną operacją (jedno „Cofnij”) i czyści odhaczenia.
  function shopDialog() {
    const settings = () => store.state.settings || {};
    const isOn = id => shopChecked(settings(), shop.date, id);
    const qty = new Map(list.map(x => [x.id, x.toBuy]));
    const bar = h('span', { class: 'prog-fill' });
    const txt = h('span', { class: 'prog-t' });
    const buyBtn = h('button', { class: 'primary' });
    const rowsEl = new Map();
    const upd = () => {
      const n = list.filter(x => isOn(x.id)).length;
      const pct = list.length ? Math.round((n / list.length) * 100) : 100;
      txt.textContent = `${n} / ${list.length} (${pct}%)`; bar.style.width = `${pct}%`;
      clear(buyBtn).append(icon('check', { size: 18 }), h('span', {}, n ? `Kupione — dodaj do stanu (${n})` : 'Dodaj wszystkie do stanu'));
      for (const [id, li] of rowsEl) { const on = isOn(id); li.classList.toggle('is-done', on); li.querySelector('input[type=checkbox]').checked = on; }
    };
    const toggle = async (x, on) => {
      try { await store.record('setting', { key: shopKey(shop.date, x.id), value: on }); upd(); } catch (e) { dlg.error(e); }
    };
    const chosen = () => list.filter(x => isOn(x.id));
    const listText = () => (chosen().length ? chosen() : list).map(x => `${x.name}: ${fmt(qty.get(x.id))} ${x.unit}`).join('\n');
    const remindersHref = text => `shortcuts://run-shortcut?name=DodajZakupySpozywcze&input=text&text=${encodeURIComponent(text)}`;
    const groups = [...new Set(byNeed.map(x => x.category || 'Inne'))].sort((a, b) => CATS.indexOf(a) - CATS.indexOf(b));
    const row = x => {
      const q = h('input', { type: 'number', inputmode: 'decimal', step: 'any', min: '0', value: String(x.toBuy), class: 'shop-q', 'aria-label': `Ilość do kupienia: ${x.name} (${x.unit})`,
        onchange: e => { const v = numberOf(e.target); if (Number.isFinite(v) && v > 0) qty.set(x.id, v); else { e.target.value = String(qty.get(x.id)); ctx.flash(`${x.name}: niepoprawna ilość — bez zmian.`, 'info'); } } });
      const li = h('li', {},
        h('label', {}, checkInput(h('input', { type: 'checkbox', checked: isOn(x.id), onchange: e => toggle(x, e.target.checked) })), h('span', { class: 'f-n' }, x.name)),
        h('span', { class: 'f-q shop-qw' }, q, h('span', { class: 'muted' }, x.unit)),
        h('span', { class: 'muted block' }, `${x.packs} × ${fmt(x.packSize)} ${x.unit} · na ${x.targetDays} dni · masz ${fmt(x.current, 1)} ${x.unit}${x.overLimit ? ' · przekracza limit' : ''}`));
      rowsEl.set(x.id, li);
      return li;
    };
    const dlg = dialog(`Zakupy — ${dayShort(shop.date)} ${shortDate(shop.date)}`,
      h('div', { class: 'prog' }, h('span', { class: 'prog-bar' }, bar), txt),
      list.length > 0 && h('p', { class: 'muted shop-note' }, 'Odhaczenia widać na wszystkich urządzeniach (synchronizacja). Ilość możesz zmienić przed „Kupione”.'),
      list.length === 0 ? h('p', {}, 'Nic nie trzeba kupować — zapasy wystarczą.') :
        groups.map(g => h('section', { class: 'shop-group' }, h('h3', {}, g, h('span', { class: 'muted' }, ` · ${byNeed.filter(x => (x.category || 'Inne') === g).length}`)),
          h('ul', { class: 'shop-list' }, byNeed.filter(x => (x.category || 'Inne') === g).map(row)))),
      list.length > 0 && h('div', { class: 'row shop-acts' },
        buyBtn,
        h('button', { onclick: async () => {
          const on = chosen(); if (!on.length) return;
          try { await many(settingEvents(on.map(x => shopKey(shop.date, x.id)), false)); upd(); } catch (e) { dlg.error(e); }
        } }, icon('x', { size: 18 }), 'Odznacz wszystko'),
        h('button', { onclick: async () => {
          try { await navigator.clipboard.writeText(listText()); ctx.flash('Lista skopiowana do schowka.'); } catch { ctx.flash('Nie udało się skopiować listy.'); }
          dlg.close();
        } }, icon('copy', { size: 18 }), 'Kopiuj listę'),
        // D8: Reminders — zaznaczone pozycje w chwili dotknięcia (jak „Kopiuj listę”)
        h('a', { class: 'btn', href: remindersHref(listText()), onclick: e => { e.currentTarget.href = remindersHref(listText()); } },
          icon('smartphone', { size: 18 }), 'Do Reminders')));
    buyBtn.onclick = async () => {
      const on = chosen(), pick = on.length ? on : list;
      if (!confirm(on.length ? `Dodać ${pick.length} zaznaczonych pozycji do stanu magazynu?` : `Dodać wszystkie ${pick.length} wyliczone zakupy do stanu magazynu?`)) return;
      try {
        await manyOp([...pick.map(x => ['inv.move', { prod: x.id, qty: qty.get(x.id), date: today, kind: 'purchase' }]),
          ...settingEvents(on.map(x => shopKey(shop.date, x.id)), false)]);
        const op = lastOperation(store.allEvents());
        dlg.close(); ctx.flash(`Zaktualizowano stany dla ${pick.length} pozycji.`, 'info', op ? { action: { label: 'Cofnij', aria: 'Cofnij tę zmianę', icon: 'undo-2', run: () => undo(op) } } : undefined); ctx.rerender();
      } catch (e) { dlg.error(e); }
    };
    dlg.el.classList.add('shop-dialog');
    upd();
  }
}
