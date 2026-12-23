// D-129: operacje na zapasach i okna wspólne dla obu stylów — zapisy z „Cofnij”, własne pozycje, paragon, historia, kopia, raport, operacje zbiorcze.
// Wydzielone z zapasy.js bez zmiany działania; widoki: zapasy.js („Poprzedni”) i zapasy_hz.js („Horyzont”).
import { h, clear, fmt, add } from '../ui/dom.js';
import { stockAt, INV_TYPES, lastOperation, undoOperation, stockInfo, forecast, statusInfo } from '../core/calc/inventory.js';
import { randomId } from '../core/ids.js';
import { icon } from '../ui/icons.js';
import { sheet as dialog } from '../ui/components.js';
import { parseReceipt } from '../core/receipt.js';
import { reduce } from '../core/storage/store.js';
import { exportBundle, preview, apply } from '../core/sync/bundle.js';
import { consumptionForDay } from '../core/calc/consumption.js';
import { catalogById, SRC } from '../core/data.js';

// Nazwy z Tabeli bezpieczeństwa — link „Przechowywanie” tylko przy identycznej nazwie (bez zgadywania powiązań)
export const SAFE = new Set(SRC.safety.rows.map(r => r.Produkt));

export const CATS = ['Wszystko', 'Śniadanie', 'Lunch', 'Przekąska', 'Po treningu', 'Obiad', 'Kolacja', 'Napoje', 'Suplementy'];
export const SORTS = [['days', 'Najmniej dni'], ['urgent', 'Najpilniejsze'], ['shop', 'Do zakupów'],
  ['name', 'Nazwa A–Z'], ['cat', 'Kategoria'], ['most', 'Najwięcej dni']];
const rank = { CRITICAL: 0, WARNING: 1, UNKNOWN: 2, OK: 3, UNTRACKED: 4 };
/** Porównania do sortowania pozycji; `inShop(id)` — czy pozycja jest na liście zakupów. */
export const sorter = inShop => {
  const days = r => (r.fc ? r.fc.days : Infinity);
  return { days: (a, b) => days(a) - days(b), most: (a, b) => days(b) - days(a),
    urgent: (a, b) => rank[a.status] - rank[b.status] || days(a) - days(b),
    shop: (a, b) => (inShop(b.it.id) - inShop(a.it.id)) || days(a) - days(b),
    name: (a, b) => a.it.name.localeCompare(b.it.name, 'pl'),
    cat: (a, b) => (a.it.category || '').localeCompare(b.it.category || '', 'pl') || a.it.name.localeCompare(b.it.name, 'pl') };
};
const DN = ['Nd', 'Pn', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'], MN = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const UNITS = ['g', 'kaps.', 'szt.', 'ml', 'tabl.'];
export const v31Date = d => { const [y, m, dd] = d.split('-').map(Number); const x = new Date(y, m - 1, dd); return `${DN[x.getDay()]}, ${dd} ${MN[m - 1]}`; };

/** Wiersz na pozycję katalogu: stan na dziś, prognoza, zużycie dnia i status — jedno źródło liczb obu widoków. */
export const stockRows = (store, items, today) => items.map(it => {
  const si = stockInfo(store.state.inv, it.id, today), st = si ? si.qty : null, fc = forecast(it.id, st, today);
  const daily = consumptionForDay(today)[it.id] ?? it.daily_v31 ?? 0, info = statusInfo(it, st, fc);
  return { it, st, si, fc, daily, info, status: info.code };
});

/**
 * @param {import('../core/types').Ctx} ctx
 * @param {{ items: any[], day: any, rows: () => any[], refresh: (prods: string[]) => void, err: (e: any) => void }} o  `refresh` — punktowe odświeżenie po zmianie jednej pozycji
 */
export function zapasyTools(ctx, { items, day, rows, refresh, err }) {
  const { store, today } = ctx;
  // Zmiana stanu jednej pozycji (stan, zakup, korekta) — punktowe odświeżanie (P2); pozostałe zapisy — pełne przerysowanie
  const save = async (type, data, text) => {
    try {
      await store.record(type, data);
      // D-113 (F-G5): komunikat z „Cofnij” — cofa dokładnie tę operację (stos operacji B1), także po kolejnych zmianach innych pozycji
      if (text) { const op = INV_TYPES.includes(type) ? lastOperation(store.allEvents()) : null;
        ctx.flash(text, 'info', op ? { action: { label: 'Cofnij', aria: 'Cofnij tę zmianę', icon: 'undo-2', run: () => undo(op) } } : undefined); }
      if ((type === 'inv.count' || type === 'inv.move') && data.prod) refresh([data.prod]); else ctx.rerender();
    } catch (e) { err(e); }
  };
  // Wiele zmian naraz (operacje zbiorcze, plan zakupów, paragon, przywrócenie stanu): jedna transakcja i jedno przeliczenie (B8)
  const many = list => store.recordMany(list);
  // Zapis zbiorczy jako JEDNA operacja (B1): wspólny `op` w zdarzeniach zapasów — „Cofnij” cofa całość, nie tylko ostatnią pozycję
  const manyOp = list => { const op = `op:${randomId(10)}`; return many(list.map(([t, d]) => (INV_TYPES.includes(t) ? [t, { ...d, op }] : [t, d]))); };
  const nameOf = id => catalogById[id]?.name || (store.state.catalogUser || []).find(c => c.id === id)?.name || id;
  const desc = e => (e.t === 'inv.count' ? `${nameOf(e.d.prod)}: stan ${fmt(e.d.qty, 1)}`
    : e.t === 'inv.move' ? `${nameOf(e.d.prod)}: ${e.d.qty > 0 ? '+' : ''}${fmt(e.d.qty, 1)} (${e.d.kind === 'purchase' ? 'zakup' : 'korekta'})`
      : `korekta dnia ${e.d.date} (${e.d.dir > 0 ? 'cofnięcie zużycia' : 'odliczenie dnia'})`) + (e.d.undo ? ' · cofnięcie' : '');
  const opText = op => (op.events.length === 1 ? desc(op.events[0]) : `${op.events.length} zmian naraz (${[...new Set(op.events.map(e => nameOf(e.d.prod || '')).filter(Boolean))].slice(0, 3).join(', ')}${op.events.length > 3 ? '…' : ''})`);
  const undoable = () => store.allEvents().filter(e => INV_TYPES.includes(e.t)).sort((a, b) => (a.hlc < b.hlc ? -1 : 1));

  // „Cofnij” (B1): cała ostatnia operacja, stan liczony tak, jakby jej nie było (z zużyciem od poprzedniej inwentaryzacji) — core/calc/inventory.js
  async function undo(op) {
    if (!op) return;
    const { list, unknown } = undoOperation(store.state.inv, op, today);
    const prods = [...new Set(op.events.map(e => e.d.prod).filter(Boolean))];
    try {
      await many(list);
      const names = unknown.map(nameOf), few = names.slice(0, 3).join(', ') + (names.length > 3 ? ` i ${names.length - 3} innych` : '');
      ctx.flash(`Cofnięto: ${opText(op)}${unknown.length ? `. Bez wcześniejszego stanu (stan bez zmian): ${few}` : ''}`);
      if (prods.length === 1 && !op.events.some(e => e.t === 'inv.dayshift')) refresh(prods); else ctx.rerender();
    } catch (e) { err(e); }
  }

  // Dodanie albo edycja (U-c) własnej pozycji: edycja = ten sam identyfikator, nowe `cat.upsert` (wygrywa późniejsza zmiana)
  function addDialog(edit = null) {
    const f = {};
    const field = (label, el) => h('label', { class: 'field' }, h('span', {}, label), el);
    const input = (key, props) => (f[key] = h('input', props));
    /** @param {string} key @param {any[][]} opts @param {any} cur */
    const select = (key, opts, cur) => (f[key] = h('select', {}, opts.map(o => h('option', { value: o[0], selected: o[0] === cur || null }, o[1]))));
    const val = x => (x == null ? null : String(x));
    const dlg = dialog(edit ? `Edytuj pozycję: ${edit.name}` : 'Dodaj nową pozycję',
      field('Nazwa', input('name', { placeholder: 'np. Cynk organiczny, Dorsz', value: val(edit?.name) })),
      field('Kategoria', select('cat', CATS.slice(1).concat(['Inne']).map(c => [c, c]), edit?.category)),
      field('Trwałość', select('shelf', [['short', 'Świeże (≤ 7 dni, alert < 2 dni)'], ['long', 'Trwałe (> 7 dni, alert < 7 dni)']], edit?.shelfLife)),
      field('Jednostka', select('unit', UNITS.map(u => [u, u]), edit?.unit)),
      field('Zużycie dzienne', input('daily', { type: 'number', step: 'any', min: '0', placeholder: 'np. 5 lub 0,3', value: val(edit?.daily_v31) })),
      !edit && field('Stan początkowy', input('stock', { type: 'number', step: 'any', min: '0', placeholder: 'puste = bez stanu' })),
      field('Opakowanie', input('pack', { type: 'number', step: 'any', min: '1', placeholder: 'np. 400 lub 500', value: val(edit?.packSize) })),
      field('Limit (opcjonalnie)', input('max', { type: 'number', step: 'any', min: '0', placeholder: 'brak', value: val(edit?.maxLimit) })),
      field('Notatka', input('note', { placeholder: 'np. rano na czczo', value: val(edit?.note) })),
      edit && h('p', { class: 'muted' }, 'Stan zmienisz polem „Stan” na liście pozycji.'),
      h('button', { class: 'primary', onclick: async () => {
        const name = f.name.value.trim();
        if (!name) { dlg.error(new Error('Podaj nazwę pozycji.')); f.name.focus(); return; }
        const id = edit ? edit.id : `custom_${name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}_${Date.now().toString(36)}`;
        const item = { id, name, category: f.cat.value, unit: f.unit.value, shelfLife: f.shelf.value,
          packSize: Number(f.pack.value) || 1, daily_v31: Number(f.daily.value) || 0 };
        if (Number(f.max.value) > 0) item.maxLimit = Number(f.max.value);
        if (f.note.value.trim()) item.note = f.note.value.trim();
        try {
          // B2: puste pole = pozycja bez stanu (nie 0 — „⛔ BRAK” i od razu na liście zakupów)
          const raw = edit ? '' : f.stock.value.trim(), q = raw === '' ? NaN : Number(raw);
          if (raw !== '' && !(Number.isFinite(q) && q >= 0)) { dlg.error(new Error('Stan początkowy: podaj liczbę ≥ 0 albo zostaw pole puste.')); f.stock.focus(); return; }
          const withStock = Number.isFinite(q) && q >= 0;
          await manyOp([['cat.upsert', { item }], ...(withStock ? [['inv.count', { prod: id, qty: q, date: today }]] : [])]);
          dlg.close(); ctx.flash(edit ? `Zapisano zmiany: ${name}.` : `Dodano pozycję: ${name}${withStock ? '' : ' (bez stanu — ustaw go polem „Stan”)'}.`); ctx.rerender();
        } catch (e) { dlg.error(e); }
      } }, edit ? 'Zapisz zmiany' : 'Zapisz pozycję'));
  }

  // Paragon (I7): tekst („banan 1,2 kg”, „kefir 2 × 400 ml”) albo dotychczasowy JSON ({"banan": 1200}) → podgląd → zapis
  function receiptDialog() {
    const ta = h('textarea', { rows: '8', 'aria-label': 'Treść paragonu', placeholder: 'banan 1,2 kg\nkefir 2 × 400 ml\njajka 10 szt.\npłatki owsiane 2   (2 opakowania)' });
    const pv = h('div', { class: 'rc-preview', role: 'status', 'aria-live': 'polite' });
    let parsed = null;
    const read = () => {
      const txt = ta.value.trim();
      if (txt.startsWith('{')) {
        let obj;
        try { obj = JSON.parse(txt); } catch { throw new Error('To nie jest poprawny JSON.'); }
        const amount = v => parseFloat(String(v && typeof v === 'object' ? (v.qty ?? v.amount ?? 0) : v).replace(',', '.'));
        const byId = id => catalogById[id] || store.state.catalogUser.find(c => c.id === id);
        return { rows: Object.entries(obj).map(([k, v]) => ({ raw: k, item: byId(k), qty: amount(v), note: '' })).filter(x => x.item && Number.isFinite(x.qty) && x.qty > 0),
          unknown: Object.keys(obj).filter(k => !byId(k)) };
      }
      return parseReceipt(txt, items.filter(i => i.tracked !== false));
    };
    const check = () => {
      try { parsed = read(); } catch (e) { parsed = null; clear(pv); return dlg.error(e); }
      clear(dlg.el.querySelector('.sheet-msg'));
      add(clear(pv),
        parsed.rows.length ? h('ul', { class: 'rc-list' }, parsed.rows.map(x => h('li', {}, h('span', { class: 'rc-n' }, x.item.name),
          h('strong', {}, `${fmt(x.qty, 1)} ${x.item.unit}`), h('span', { class: 'muted' }, x.note || x.raw))))
          : h('p', {}, 'Nie rozpoznano żadnej pozycji.'),
        parsed.unknown.length > 0 && h('p', { class: 'muted' }, `Pominięte (${parsed.unknown.length}): ${parsed.unknown.join(' · ')}`));
      save1.disabled = save2.disabled = !parsed.rows.length;
    };
    const apply = async mode => {
      if (!parsed?.rows.length) return dlg.error(new Error('Najpierw sprawdź paragon — nie rozpoznano żadnej pozycji.'));
      try {
        await manyOp(parsed.rows.map(x => (mode === 'add' ? ['inv.move', { prod: x.item.id, qty: x.qty, date: today, kind: 'purchase' }]
          : ['inv.count', { prod: x.item.id, qty: x.qty, date: today }])));
        dlg.close();
        ctx.flash(`Paragon: ${parsed.rows.length} pozycji${parsed.unknown.length ? `, pominięto: ${parsed.unknown.length}` : ''}.`, 'info');
        ctx.rerender();
      } catch (e) { dlg.error(e); }
    };
    const save1 = h('button', { class: 'primary', disabled: true, onclick: () => apply('add') }, icon('plus', { size: 18 }), 'Dodaj do zapasów');
    const save2 = h('button', { disabled: true, onclick: () => { if (confirm('Zastąpić dotychczasowe stany wartościami z paragonu?')) apply('set'); } }, icon('refresh-cw', { size: 18 }), 'Zastąp stany');
    ta.addEventListener('input', () => { parsed = null; save1.disabled = save2.disabled = true; });
    const dlg = dialog('Importuj rachunek / paragon',
      h('p', { class: 'muted' }, 'Wklej pozycje z paragonu, po jednej w wierszu: nazwa i ilość (kg, g, l, ml, szt., op). Sama liczba bez jednostki = liczba opakowań. Działa też dotychczasowy format JSON z identyfikatorami, np. {"banan": 1200}.'),
      ta,
      h('div', { class: 'row' }, h('button', { onclick: check }, icon('list-checks', { size: 18 }), 'Sprawdź')),
      pv,
      h('div', { class: 'row' }, save1, save2),
      h('details', {}, h('summary', {}, 'Identyfikatory pozycji (format JSON)'), h('p', { class: 'muted' }, items.map(i => i.id).join(', '))));
  }

  function historyDialog() {
    const hidden = new Set(store.state.settings['zapasy.hidden'] || []);
    const clearedAt = store.state.settings['zapasy.clearedAt'] || '';
    const evs = undoable().filter(e => !hidden.has(e.id) && e.hlc > clearedAt).slice(-120).reverse();
    const restore = async e => {
      if (!confirm(`⚠️ PEŁNE PRZYWRÓCENIE STANU\n\nMagazyn wróci do stanu z chwili: ${new Date(e.at).toLocaleString('pl-PL')}.\nZmiany wprowadzone później zostaną zastąpione.\n(Możesz to cofnąć przyciskiem „↩ Cofnij”).\n\nKontynuować?`)) return;
      const past = reduce(store.allEvents().filter(x => x.hlc <= e.hlc));
      try {
        await manyOp(items.filter(it => it.tracked !== false).map(it => [it, stockAt(past.inv, it.id, today)]).filter(([, q]) => q != null)
          .map(([it, q]) => ['inv.count', { prod: it.id, qty: Math.max(0, q), date: today }]));
        dlg.close(); ctx.flash(`Przywrócono stan z: ${new Date(e.at).toLocaleString('pl-PL')}`); ctx.rerender();
      } catch (x) { dlg.error(x); }
    };
    const dlg = dialog('Historia i cofanie zmian',
      evs.length === 0 ? h('p', {}, 'Brak zapisanych zmian.') :
        h('ul', { class: 'hist' }, evs.map(e => h('li', {},
          h('span', { class: 'muted' }, `${new Date(e.at).toLocaleString('pl-PL')} · ${e.dev === store.device ? 'to urządzenie' : 'inne urządzenie'}`),
          h('span', {}, desc(e)),
          h('span', { class: 'row' },
            h('button', { onclick: () => restore(e) }, icon('undo-2', { size: 16 }), 'Przywróć ten stan'),
            h('button', { onclick: async () => {
              try { await store.record('setting', { key: 'zapasy.hidden', value: [...hidden, e.id] }); dlg.close(); historyDialog(); } catch (x) { dlg.error(x); }
            } }, 'Usuń wpis'))))),
      evs.length > 0 && h('button', { class: 'danger', onclick: async () => {
        if (!confirm('Wyczyścić rejestr historii? Wpisy znikną z listy; stany magazynu się nie zmienią.')) return;
        try { await store.record('setting', { key: 'zapasy.clearedAt', value: evs[0].hlc }); dlg.close(); ctx.flash('Wyczyszczono rejestr historii.'); ctx.rerender(); } catch (x) { dlg.error(x); }
      } }, icon('trash-2', { size: 18 }), 'Wyczyść rejestr historii'),
      h('p', { class: 'muted' }, 'Usunięcie wpisu lub wyczyszczenie rejestru ukrywa wpisy na liście. Same zdarzenia pozostają w dzienniku, aby synchronizacja między urządzeniami działała poprawnie.'));
  }

  function backupDialog() {
    const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      const f = input.files[0]; if (!f) return;
      let pv;
      try { pv = await preview(store, JSON.parse(await f.text())); } catch (e) { return dlg.error(new Error(`Nie można odczytać pliku: ${e.message}`)); }
      if (!pv.ok) return dlg.error(new Error(pv.errors.join(' ')));
      if (!confirm(`Plik: ${f.name}\nNowe zmiany: ${pv.fresh.length}, już znane: ${pv.known}, konflikty: ${pv.conflicts.length}.\n\nScalić dane?`)) return;
      try { const n = await apply(store, pv); dlg.close(); ctx.flash(`Wczytano kopię: ${n} zmian.`); ctx.rerender(); } catch (e) { dlg.error(e); }
    } });
    const dlg = dialog('Kopia zapasowa (plik .json)',
      h('p', { class: 'muted' }, 'Kopia zawiera wszystkie dane aplikacji (także zapasy) i jest tym samym plikiem co synchronizacja przez iCloud. Wczytanie scala dane — nic nie jest nadpisywane.'),
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: async () => {
          const b = await exportBundle(store);
          const file = new File([JSON.stringify(b)], `2027-kopia-${today}.json`, { type: 'application/json' });
          if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
          const a = h('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove();
        } }, icon('download', { size: 18 }), 'Pobierz kopię do pliku (.json)'),
        h('button', { onclick: () => { input.value = ''; input.click(); } }, icon('folder-open', { size: 18 }), 'Wczytaj plik JSON'), input));
  }

  async function aiStatus() {
    const groups = { CRITICAL: [], WARNING: [], OK: [] };
    for (const r of rows()) {
      const line = `• ${r.it.name} [${r.it.category} | ${r.info.group || '—'}]: masz ${r.st == null ? '?' : fmt(r.st, 2)} ${r.it.unit} (starczy do: ${r.st != null && r.st <= 0 ? (r.si?.shortSince ? `BRAK od ${v31Date(r.si.shortSince)}` : 'DZIŚ (Brak)') : r.fc?.lastCovered ? v31Date(r.fc.lastCovered) : '—'}, dzienna porcja: ${fmt(r.daily, 3)} ${r.it.unit})`;
      (groups[r.status] || groups.OK).push(line);
    }
    const text = `Cześć! Oto mój aktualny bilans zapasów spożywczych (${new Date().toLocaleDateString('pl-PL')}, Faza ${day.phase ?? 0}, ${day.dietVariant === 'T' ? 'dzień treningowy' : 'dzień nietreningowy'}):\n\n`
      + `🚨 PILNE BRAKI (Świeże < 2 dni / Trwałe < 7 dni / Suplementy < 10 dni):\n${groups.CRITICAL.join('\n') || 'Brak braków!'}\n\n`
      + `⚠️ ŚREDNI STAN:\n${groups.WARNING.join('\n') || 'Wszystko zabezpieczone.'}\n\n`
      + `🟢 WYSTARCZAJĄCY ZAPAS:\n${groups.OK.join('\n') || 'Brak pozycji z dużym zapasem.'}\n\n`
      + '👉 Na podstawie powyższego stanu pomóż mi zaplanować zakupy lub podpowiedz alternatywy.';
    try { await navigator.clipboard.writeText(text); ctx.flash('Skopiowano raport zapasów do schowka.'); }
    catch { ctx.flash('Nie udało się skopiować raportu.'); }
  }

  const zeroAll = async () => {
      if (!confirm('Wyzerować stany wszystkich pozycji? Zmianę można cofnąć w historii.')) return;
      try { await manyOp(rows().filter(r => r.it.tracked !== false).map(r => ['inv.count', { prod: r.it.id, qty: 0, date: today }]));
        ctx.flash('Wyzerowano stany.'); ctx.rerender(); } catch (e) { err(e); }
  };
  const factoryList = async () => {
      const custom = store.state.catalogUser || [];
      if (!custom.length) return ctx.flash('Lista jest już fabryczna.') || ctx.rerender();
      if (!confirm(`Usunąć ${custom.length} własnych pozycji? Stany fabrycznych pozycji zostaną bez zmian.`)) return;
      try { await many(custom.map(c => ['cat.delete', { id: c.id }]));
        ctx.flash('Przywrócono listę fabryczną.'); ctx.rerender(); } catch (e) { err(e); }
  };
  return { save, many, manyOp, nameOf, opText, undo, addDialog, receiptDialog, historyDialog, backupDialog, aiStatus, zeroAll, factoryList };
}
