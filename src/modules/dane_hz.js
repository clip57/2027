// D-131 („Horyzont”, etap 5): Dane i synchronizacja — liczba zdarzeń w dzienniku, zapisy z ostatnich 60 dni na horyzoncie i dziennik według rodzaju.
// Sekcje (synchronizacja, stan zapisu, aktualizacja, kontrola stanów, kopie…) buduje dane.js, wspólnie dla obu stylów; tutaj tylko nagłówek i układ.
import { h, add, fmt } from '../ui/dom.js';
import { head } from '../ui/hz-head.js';
import { columns, probe } from '../ui/hz-chart.js';
import { more } from '../ui/hz.js';
import { count, dateText, frame } from './dieta_hz_kit.js';
import { addDays, diffDays, shortDate, ymd } from '../core/dates.js';

const DAYS = 60;
// Rodzaj zdarzenia: [nazwa, dziedzina]; zdarzenia tego samego rodzaju (dodanie, usunięcie) razem
/** @type {Record<string, [string, string]>} */
const KINDS = { dose: ['Dawki suplementów', 'care'], setting: ['Odhaczenia i ustawienia', 'home'], 'train.set': ['Serie treningu', 'train'], 'train.session': ['Sesje treningu', 'train'], 'train.detail': ['Szczegóły treningu', 'train'],
  'care.done': ['Kroki pielęgnacji', 'care'], 'care.def': ['Plan pielęgnacji', 'care'], 'mpw.done': ['Bloki MPW', 'mpw'], 'mpw.err.put': ['Błędy MPW', 'mpw'], 'mpw.err.del': ['Błędy MPW', 'mpw'],
  'cfa.done': ['Bloki CFA', 'cfa'], 'cfa.err.put': ['Błędy CFA', 'cfa'], 'cfa.err.del': ['Błędy CFA', 'cfa'], 'inv.count': ['Stany zapasów', 'diet'], 'inv.move': ['Zakupy i korekty', 'diet'], 'inv.dayshift': ['Przesunięcia zużycia', 'diet'],
  'cat.upsert': ['Własne pozycje', 'diet'], 'cat.delete': ['Własne pozycje', 'diet'], 'prep.step': ['Kroki meal prepu', 'prep'], 'prep.test': ['Testy meal prepu', 'prep'], 'private.pack': ['Pakiet prywatny', 'home'], archive: ['Archiwum', 'home'] };
const kindOf = e => KINDS[e.t === 'setting' && String(e.d?.key || '').startsWith('supp.dose:') ? 'dose' : e.t] || ['Z nowszej wersji aplikacji', 'home'];

/** Zapisy dzień po dniu (czas z zegara zdarzenia) i sumy według rodzaju — jedno przejście po dzienniku. @param {any[]} events @param {string} today */
export function journal(events, today) {
  const days = Array.from({ length: DAYS }, (_, i) => ({ d: addDays(today, i - DAYS + 1), v: 0, k: new Map() })), sums = new Map(), byHour = new Map();
  for (const e of events) {
    const [name, domain] = kindOf(e), s = sums.get(name) || { name, domain, n: 0 }; s.n++; sums.set(name, s);
    const ms = parseInt(e.hlc, 10), hour = Math.floor(ms / 3600000); if (!byHour.has(hour)) byHour.set(hour, Number.isFinite(ms) ? diffDays(ymd(new Date(ms)), today) : -1);
    const back = byHour.get(hour); if (back >= 0 && back < DAYS) { const c = days[DAYS - 1 - back]; c.v++; c.k.set(name, (c.k.get(name) || 0) + 1); }
  }
  return { days, kinds: [...sums.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'pl')) };
}

const kindRow = max => k => h('li', { 'data-domain': k.domain }, h('span', {}, k.name), h('i', { 'aria-hidden': 'true' }, h('i', { style: { width: `${k.n / max * 100}%` } })), h('b', {}, fmt(k.n)));

/** Nagłówek i dwie kolumny. Zwraca miejsca na sekcje: `main` (synchronizacja, stan, aktualizacja) i `side` (dziennik, kontrola, przypomnienia, diagnostyka, kopie). */
export function dataFrame(root, ctx, { mode, version, ok, unsent, backups }) {
  const events = ctx.store?.allEvents() || [], { days, kinds } = journal(events, ctx.today), pic = columns(days.map(x => ({ v: x.v, on: true })), { height: 144 });
  const top1 = x => [...x.k].sort((a, b) => b[1] - a[1])[0], last = backups.map(b => b.at).sort().at(-1);
  const chart = probe(pic.svg, { label: `Zapisy z ostatnich ${DAYS} dni`, n: DAYS, start: DAYS - 1, cls: 'is-pn', onMove: pic.move,
    read: i => { const x = days[i]; return [i === DAYS - 1 ? 'Dziś' : dateText(x.d), x.v ? count(x.v, 'zapis', 'zapisy', 'zapisów') : 'bez zapisów', x.v > 0 && `najwięcej: ${top1(x)[0].replace(/^[A-ZŁŚŻ](?=[a-ząćęłńóśźż])/, c => c.toLowerCase())} (${fmt(top1(x)[1])})`]; } });
  const n = events.length, word = count(n, 'zdarzenie', 'zdarzenia', 'zdarzeń').replace(/^[\d\s]+/, '');
  const el = head({ domain: 'home', name: 'Dane i synchronizacja', main: h('p', { class: 'hz-dn-t', 'aria-hidden': 'true' }, 'Dane i synchronizacja'), num: String(n), unit: word, id: [mode[0].toUpperCase() + mode.slice(1), `wersja ${version}`], light: chart.light, chart,
    facts: [['Zapis', ok ? 'działa' : 'niedostępny', ok && 'sprawdzany odczytem'], ['Niewysłane plikiem', unsent ? count(unsent, 'zmiana', 'zmiany', 'zmian') : 'brak'], ['Kopie automatyczne', backups.length ? String(backups.length) : 'brak', last && `ostatnia ${shortDate(ymd(new Date(last)))}`], ['To urządzenie', h('span', { class: 'hz-dn-id' }, ctx.store?.device || '—')]] });
  const max = kinds[0]?.n || 1, side = h('div', { class: 'hz-dn' }, h('section', { class: 'panel hz-dn-k', 'aria-labelledby': 'h-dz' }, h('h2', { id: 'h-dz' }, 'Dziennik według rodzaju'), kinds.length ? h('ul', {}, kinds.map(kindRow(max))) : h('p', { class: 'muted' }, 'Dziennik jest pusty.'))), main = h('div', { class: 'hz-dn' });
  root.classList.add('is-hz'); add(root, frame('home', el, 'is-dane', main, side));
  return { main, side };
}

/** Kontrola stanów: tabela zwinięta, w tytule liczba pozycji w każdym stanie. @param {string[]} states @param {Element} table */
export const stockTable = (states, table) => more('dn-inv', Object.entries(states.reduce((a, s) => ({ ...a, [s]: (a[s] || 0) + 1 }), /** @type {Record<string, number>} */ ({}))).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])).map(([s, n]) => `${s}: ${n}`).join(', '), false, table);
const ORDER = ['Pilne', 'Średni', 'Brak stanu', 'OK', 'Nieśledzony'];
