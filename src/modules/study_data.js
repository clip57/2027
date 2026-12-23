// D-128 („Horyzont”, etap 3): dane i zapisy planu nauki — jeden kod dla obu wyglądów (study.js — „Poprzedni”, study_hz*.js — „Horyzont”).
// Wydzielone ze study.js bez zmiany działania: stan pochodny z dziennika, filtry harmonogramu, dziennik błędów (wpis, eksport i import CSV), szeregi postępu.
import { h } from '../ui/dom.js';
import { completionDates, tempo } from '../core/calc/tempo.js';
import { cfaPace } from '../core/calc/cfa.js';
import { addDays, dayShort, shortDate, weekday } from '../core/dates.js';
import { gen } from '../ui/text.js';
import { previewEvents, apply } from '../core/sync/bundle.js';
import { cfaErrorLogEvents } from '../core/migrate/cfa.js';
import { sha256 } from '../core/hash.js';

export const KINDS = ['brak wiedzy', 'pomyłka rachunkowa', 'niezrozumienie pytania', 'błąd interpretacyjny', 'błąd pamięciowy', 'pośpiech', 'błędna strategia'];

/** Oglądany dzień planu: z adresu albo dziś (przed startem — pierwszy, po planie — ostatni dzień). */
export const planDate = (P, params, today) => params.get('d') || (today < P.D.stat.start ? P.D.stat.start : today > P.D.stat.end ? P.D.stat.end : today);

/** Stan pochodny z dziennika: wykonane bloki, tempo względem harmonogramu (D-070), recall (I11), szacunek tempa z dat odhaczeń (D-119). */
export function studyState(P, store, today) {
  const D = P.D, done = store?.state?.[P.fields.done] || new Set(), pace = cfaPace(D.bloki, done, today), settings = store?.state?.settings || {};
  return { done, pace, late: pace.overdue.length, settings, rs: P.recall ? P.recall.stats(settings, today) : null,
    tm: tempo({ dates: completionDates(store?.allEvents?.() || [], P.types.done, done), total: D.bloki.length, doneCount: done.size, today, planEnd: D.stat.end }) };
}

// ---- Zapisy (te same zdarzenia w obu wyglądach)
export const doneEvent = (P, nr, value) => [P.types.done, { block: nr, done: value, ...P.doneExtra }];
/** Wszystkie bloki dnia jednym zapisem (B8): tylko te, które zmieniają stan. */
export const markDay = (P, blocks, done, value) => blocks.filter(b => done.has(b.nr) !== value).map(b => doneEvent(P, b.nr, value));

// ---- Harmonogram: filtry w adresie
export function filterBlocks(P, params, done, today) {
  const q = (params.get('q') || '').toLowerCase(), kat = params.get('kat') || '', tryb = params.get('tryb') || '', todo = params.get('todo') === '1', zal = params.get('zal') === '1';
  const list = P.D.bloki.filter(b => (!kat || b.kategoria === kat) && (!tryb || b.tryb === tryb) && (!todo || !done.has(b.nr)) && (!zal || (b.data < today && !done.has(b.nr)))
    && (!q || `${b.temat} ${b.zrodlo} ${b.zakres} ${b.data} ${b.knf || ''}`.toLowerCase().includes(q)));
  /** @type {Record<string, any[]>} */ const byDay = list.reduce((m, b) => ((m[b.data] ||= []).push(b), m), {});
  return { q, kat, tryb, todo, zal, list, byDay };
}
export const weekOf = d => addDays(d, 1 - weekday(d));
export const groupByDay = blocks => /** @type {[string, any[]][]} */ (Object.entries(blocks.reduce((m, b) => ((m[b.data] ||= []).push(b), m), /** @type {Record<string, any[]>} */ ({}))));
/** Miesiące planu z miesiącem egzaminu. */
export const planMonths = P => [...new Set(Object.keys(P.byDay).map(d => d.slice(0, 7)).concat(P.exam ? [P.exam.slice(0, 7)] : []))].sort();

// ---- Dziennik błędów
export function errorEntries(P, store, params) {
  const all = [...(store?.state?.[P.fields.errors] || [])].sort((a, b) => (a.data < b.data ? 1 : -1));
  const lk = params.get('lk') || '', lq = (params.get('lq') || '').toLowerCase();
  const entries = all.filter(x => (!lk || x.rodzaj === lk) && (!lq || `${x.temat} ${x.regula} ${x.data}`.toLowerCase().includes(lq)));
  return { all, lk, lq, entries, cur: entries.find(x => x.id === params.get('e')) || {}, counts: /** @type {[string, number][]} */ (KINDS.map(k => [k, all.filter(x => x.rodzaj === k).length])).filter(([, n]) => n) };
}
export const errorPut = (P, id, v) => [P.types.errPut, { id: id || `e_${Date.now().toString(36)}`, data: { egz: P.name, data: v.data, temat: v.temat.trim(), rodzaj: v.rodzaj, regula: v.regula.trim() } }];
export function exportErrors(P, all) {
  const head = 'egzamin;data;temat_zrodlo;rodzaj_bledu;prawidlowa_regula';
  const rows = all.map(e => [e.egz || P.name, e.data, e.temat, e.rodzaj, e.regula].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'));
  const file = new File(['\ufeff' + head + '\n' + rows.join('\n')], P.log.csv, { type: 'text/csv' });
  const a = h('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove();
}
/** Import CSV zgodny z v3 — tylko CFA (plik dziennika błędów z poprzedniej wersji aplikacji CFA). Zwraca ukryte pole pliku albo false. */
export function importErrors(P, ctx, err) {
  const { store } = ctx;
  const input = P.log.importV3 && h('input', { type: 'file', accept: '.csv,text/csv', hidden: true, onchange: async () => {
    const file = input.files[0]; if (!file) return;
    try {
      const pv = previewEvents(store, await cfaErrorLogEvents(await file.text(), sha256), 'cfa-errors');
      if (!pv.ok) return err(new Error(pv.errors.join(' ')));
      if (!confirm(`Nowe wpisy: ${pv.fresh.length}, już znane: ${pv.known}. Zaimportować?`)) return;
      const n = await apply(store, pv); ctx.flash(`Zaimportowano ${n} wpisów.`); ctx.rerender();
    } catch (e) { err(e); }
  } });
  return input;
}

// ---- Postęp na tle planu (F-N1): bloki narastająco według dnia bloku w planie; `mark` — ostatni dzień planu do dziś
export function progressSeries(P, done, today) {
  const D = P.D, days = [...new Set(D.bloki.map(b => b.data))].sort(), by = new Map(days.map(d => [d, D.bloki.filter(b => b.data === d)]));
  let cp = 0, cd = 0, /** @type {number | null} */ mark = null;
  /** @type {number[]} */ const planCum = [], /** @type {(number|null)[]} */ doneCum = [];
  days.forEach((d, i) => { const l = by.get(d); cp += l.length; cd += l.filter(b => done.has(b.nr)).length;
    planCum.push(cp); doneCum.push(d <= today ? cd : null); if (d <= today) mark = i; });
  return { days, by, planCum, doneCum, mark, dueNow: mark == null ? 0 : planCum[mark], doneNow: mark == null ? 0 : doneCum[mark] };
}
export const dayTitle = (d, l, done) => `${dayShort(d)} ${shortDate(d)}: ${l ? `${l.filter(b => done.has(b.nr)).length} / ${l.length} ${gen(l.length, 'bloku', 'bloków')}` : 'bez bloków'}`;
