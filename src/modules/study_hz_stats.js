// D-128 („Horyzont”, etap 3): Nauka — dziennik błędów i zakładka Plan (postęp na tle planu, tempo, etapy, arkusze, źródła, obszary, kategorie, tryby).
import { h, add, clear, fmt } from '../ui/dom.js';
import { region } from '../ui/patch.js';
import { btn, facts, nb } from '../ui/hz.js';
import { scene } from '../ui/hz-head.js';
import { barRow, hill, legend, probe } from '../ui/hz-chart.js';
import { diffDays, shortDate } from '../core/dates.js';
import { modeText, rangeCount } from '../core/calc/block-read.js';
import { KINDS, errorEntries, errorPut, exportErrors, importErrors, progressSeries } from './study_data.js';
import { n, read } from './dzis_hz_kit.js';
import { blocksText, dateText, minutesOf, mute, pagesText } from './study_hz_kit.js';
import { choose, finder } from './study_hz_plan.js';

// ---- Dziennik błędów
const field = (label, el) => h('label', { class: 'hz-fl' }, h('span', {}, label), el);
export function errorLog(box, s) {
  const { P, ctx, par, today } = s, { store } = ctx, state = () => errorEntries(P, store, par), msg = h('div', { role: 'status', 'aria-live': 'polite' }), err = e => { clear(msg).append(h('div', { class: 'banner err' }, e.message || String(e))); };
  const go = o => { s.keep(o); ctx.rerender(); }, { all, cur, counts } = state(), entries = n(all.length, 'wpis', 'wpisy', 'wpisów');
  const list = region(() => { const { entries: l } = state(); return !l.length ? mute(all.length ? 'Brak wpisów spełniających filtr.' : 'Dziennik błędów jest pusty. Zapisz pierwszą regułę po błędzie w zadaniu.')
    : h('ul', { class: 'hz-err' }, l.map(e => h('li', { 'data-domain': P.id }, h('p', { class: 'hz-err-h' }, h('b', {}, nb(e.temat)), h('time', { datetime: e.data }, dateText(e.data))), h('p', {}, h('span', { class: 'hz-code' }, e.rodzaj)), e.regula && h('p', { class: 'hz-err-r' }, nb(e.regula)),
      h('div', { class: 'hz-acts' }, btn('Edytuj', () => go({ e: e.id }), { ic: 'pencil', cls: 'is-small' }), btn('Usuń', () => remove(e), { ic: 'trash-2', cls: 'is-small' }))))); });
  const remove = async e => { if (!confirm('Usunąć wpis?')) return; try { await store.record(P.types.errDel, { id: e.id }); ctx.flash('Usunięto wpis.'); go({ e: '' }); } catch (x) { err(x); } };
  const f = { data: h('input', { type: 'date', value: cur.data || today }), temat: h('input', { type: 'text', value: cur.temat || '', placeholder: P.log.placeholder }), rodzaj: h('select', {}, KINDS.map(k => h('option', { value: k, selected: k === (cur.rodzaj || KINDS[0]) }, k))), regula: h('textarea', { rows: '3', placeholder: 'Prawidłowa reguła, wniosek' }, cur.regula || '') };
  const save = async () => { if (!f.temat.value.trim()) { f.temat.focus(); return err(new Error('Podaj temat lub źródło.')); }
    try { await store.record(...errorPut(P, cur.id, { data: f.data.value, temat: f.temat.value, rodzaj: f.rodzaj.value, regula: f.regula.value })); ctx.flash(cur.id ? 'Zapisano zmiany wpisu.' : 'Dodano wpis do dziennika błędów.'); go({ e: '' }); } catch (e) { err(e); } };
  const csv = importErrors(P, ctx, err), narrow = o => { s.keep(o); list.refresh(); };
  add(box, h('section', { class: 'hz-list', 'aria-labelledby': 'hz-log-h' }, h('h2', { id: 'hz-log-h' }, all.length ? `Dziennik błędów: ${entries}` : 'Dziennik błędów'), counts.length > 0 && mute(counts.map(([k, x]) => `${k} ${x}`).join(', ')),
    all.length > 0 && h('div', { class: 'hz-filt is-two' }, finder('Szukaj w dzienniku błędów', 'Temat, reguła, data', par.get('lq'), v => narrow({ lq: v.trim() })), choose('Rodzaj błędu', [['', `wszystkie: ${all.length}`], ...counts.map(([k, x]) => /** @type {[string, string]} */ ([k, `${k}: ${x}`]))], par.get('lk') || '', v => narrow({ lk: v }))),
    list.el, h('div', { class: 'hz-acts' }, all.length > 0 && btn('Eksport CSV', () => exportErrors(P, all), { ic: 'download', cls: 'is-small' }), csv && btn('Import CSV (v3)', () => { csv.value = ''; csv.click(); }, { ic: 'folder-open', cls: 'is-small', disabled: store ? null : true }), csv)),
  h('section', { class: 'hz-form', 'aria-labelledby': 'hz-form-h' }, h('h2', { id: 'hz-form-h' }, cur.id ? 'Edytuj wpis' : 'Nowy wpis'), msg, field('Data', f.data), field('Temat albo źródło', f.temat), field('Rodzaj błędu', f.rodzaj), field('Prawidłowa reguła', f.regula),
    h('div', { class: 'hz-acts' }, btn(cur.id ? 'Zapisz zmiany' : 'Dodaj wpis', save, { ic: cur.id ? 'check' : 'plus', cls: 'is-main', disabled: store ? null : true }), cur.id && btn('Anuluj', () => go({ e: '' })))));
}

// ---- Plan
/** Obszary KNF bloku lektury — ta sama reguła, którą policzono obszary w planie. */
const areasOf = b => (b.tryb !== 'LEKTURA' || !b.knf ? [] : [...new Set(b.knf.split(/\s*[|/,;]\s*/).map(t => t.split('–')[0]).filter(c => /^\d+(\.\d+)*$/.test(c)).map(c => { const p = c.split('.'); return p[0] === '1' && p.length > 1 ? `1.${p[1]}` : p[0]; }))]);
let SOURCES = null;
/** Źródła lektury MPW: blok z dwoma aktami liczy się przy obu, strony trafiają do właściwego. @returns {{ name: string, l: any[], pages: number }[]} */
function sources(D) {
  if (SOURCES) return SOURCES; const M = new Map();
  for (const b of D.bloki) { const seen = new Set(), rows = read(b).rows; for (const w of rows) { const p = w.pages.find(x => x[0] === 'PDF' || x[0] === 'druk'); if (!w.code && !p) continue;
    const k = w.code || w.what, x = M.get(k) || { name: w.code ? `${w.code} ${w.what}` : w.what, l: [], pages: 0 }; x.pages += w.n || rangeCount(p?.[1] || ''); if (!seen.has(k)) { seen.add(k); x.l.push(b); } M.set(k, x); } }
  return (SOURCES = [...M.values()]);
}
const span = l => (l[0].data === l[l.length - 1].data ? shortDate(l[0].data) : `${shortDate(l[0].data)}–${shortDate(l[l.length - 1].data)}`);
const opened = new Set();

export function planView(box, s) {
  const { P, D, today, tm, pace, rs } = s, B = D.bloki, id = P.id, left = B.length - s.done.size, S = progressSeries(P, s.done, today), at = Math.max(0, S.mark ?? 0), len = S.days.length;
  const late = l => (s.lateIn(l) ? `, ${n(s.lateIn(l), 'zaległy', 'zaległe', 'zaległych')}` : ''), item = (title, l, sub) => l.length > 0 && barRow({ title, n: l.length, done: s.count(l), late: s.lateIn(l), sub: `${sub}${late(l)}` });
  const group = (key, title, items) => { const l = items.filter(Boolean), k = `${id}|${key}`; if (!l.length) return null; const list = h('ul', { class: 'hz-brs' }), cut = !s.wide && l.length > 10 && !opened.has(k);
    add(list, cut ? l.slice(0, 8) : l); const all = cut && btn(`Pokaż pozostałe: ${l.length - 8}`, () => { opened.add(k); add(list, l.slice(8)); all.remove(); }, { ic: 'chevron-down', cls: 'is-small' }); return h('section', { class: 'hz-gr' }, h('h2', {}, title), list, all); };
  const pic = hill({ id, plan: S.planCum, done: S.doneCum, now: S.mark, height: s.wide ? 240 : 170 }), ch = probe(pic.svg, { label: 'Bloki narastająco', n: len, start: at, onMove: pic.move, read: i => [dateText(S.days[i]), `plan ${S.planCum[i]}`, S.doneCum[i] != null && `wykonane ${S.doneCum[i]}`] });
  const mx = Math.max(tm.rate || 0, tm.need || 0, .1), pace1 = (t, v, on) => h('li', { class: on ? 'is-on' : null }, h('p', {}, h('span', {}, t), h('strong', {}, fmt(v, 1))), h('i', { class: 'hz-bar' }, h('i', { style: { width: `${v / mx * 100}%` } })));
  const total = diffDays(D.stat.start, D.stat.end) + 1, where = d => diffDays(D.stat.start, d) / total * 100, inPlan = today >= D.stat.start && today <= D.stat.end;
  add(box, scene(id, 'Postęp na tle planu', ch, { light: ch.light, legend: legend([['is-on', 'wykonane'], ['', 'plan']]) }),
    h('section', { class: 'hz-tempo' }, h('h2', {}, 'Tempo'), mute(`Plan kończy się ${dateText(D.stat.end)}.${D.stat.end.slice(0, 4)}. ${left ? `Zostało ${blocksText(left)}, ${fmt(minutesOf(B.filter(b => !s.isDone(b))) / 60, 1)} h.` : 'Wszystkie bloki wykonane.'}${tm.ok ? '' : ' Własne tempo pojawi się po tygodniu odhaczania.'}`),
      left > 0 && h('ul', { class: 'hz-tps' }, tm.ok && !tm.finished && pace1(`Ostatnie ${tm.span} dni, bloków dziennie`, tm.rate, true), pace1('Potrzebne do końca planu', tm.need, false)),
      facts(pace.due > 0 && ['Plan do wczoraj', `${pace.doneDue} z ${pace.due}`], pace.ahead > 0 && ['Z wyprzedzeniem', String(pace.ahead)], rs?.due > 0 && ['Recall', `${rs.doneDue} z ${rs.due}`])),
    D.etapy?.length > 0 && h('section', { class: 'hz-ph', 'data-domain': id }, h('h2', {}, 'Etapy'), h('ol', {}, D.etapy.map(e => { const l = B.filter(b => b.etap === e.nazwa), k = s.count(l); return h('li', {}, h('p', {}, h('b', {}, nb(e.nazwa)), h('span', {}, `${e.od === e.do ? shortDate(e.od) : `${shortDate(e.od)}–${shortDate(e.do)}`}, ${k} z ${l.length}`)),
      h('span', { class: 'hz-ph-a', 'aria-hidden': 'true' }, h('i', { style: { left: `${where(e.od)}%`, width: `${Math.max(1.2, (diffDays(e.od, e.do) + 1) / total * 100)}%`, '--ok': `${l.length ? k / l.length * 100 : 0}%` } }), inPlan && h('u', { style: { left: `${where(today)}%` } }))); }))),
    h('section', { class: 'hz-mk', 'data-domain': id }, h('h2', {}, id === 'mpw' ? 'Arkusze egzaminacyjne' : 'Arkusze LES'), h('ol', {}, D.mockCFA.map(d => { const l = P.byDay[d] || [], m = l.filter(b => b.tryb === 'ARKUSZ'), x = m.length ? m : l, q = P.mock.questions || x.reduce((a, b) => a + read(b).questions, 0); if (!x.length) return null;
      return h('li', {}, h('time', { datetime: d }, h('a', { href: s.dayUrl(d) }, dateText(d))), h('div', {}, h('b', {}, P.mock.title(d)), h('span', {}, `${x.map(b => b.blok).join(', ')}, ${x[0].godz.slice(0, 5)}–${x[x.length - 1].godz.slice(6, 11)}${q ? `, ${n(q, 'pytanie', 'pytania', 'pytań').replace(' ', '\u00a0')}` : ''}`)), h('strong', {}, s.count(x) === x.length ? 'wykonany' : d < today ? 'zaległy' : d === today ? 'dziś' : `za ${n(diffDays(today, d), 'dzień', 'dni', 'dni')}`)); }))),
    id === 'mpw' ? group('src', 'Źródła lektury', sources(D).map(x => item(x.name, x.l, `${pagesText(x.pages)}, ${span(x.l)}`)))
      : group('src', 'Działy CFA, pierwsze przejście', D.cfa.map(x => { const l = B.filter(b => b.topic === x.kod); return item(`${x.kod} ${x.tytul}`, l, l.length ? `${span(l)}, ${pagesText(x.strony)} lektury` : ''); })),
    id === 'mpw' && group('knf', 'Obszary KNF', D.cfa.map(x => { const code = x.tytul.match(/^KNF ([\d.]+)/)?.[1], l = B.filter(b => areasOf(b).includes(code)); return item(x.tytul.replace(/^KNF ([\d.]+) — /, '$1 '), l, l.length ? span(l) : ''); })),
    group('kat', 'Kategorie', Object.keys(D.stat.kat).map(k => { const l = B.filter(b => b.kategoria === k); return item(k, l, `${fmt(minutesOf(l) / 60, 1)} h`); })), group('tryb', 'Tryby pracy', Object.keys(D.stat.tryb).map(k => { const l = B.filter(b => b.tryb === k), t = modeText({ tryb: k }); return item(t[0].toUpperCase() + t.slice(1), l, `${fmt(minutesOf(l) / 60, 1)} h`); })));
}
