// D-126: drobne części wspólne widoków „Horyzontu” — SVG bez innerHTML, twarde spacje, przyciski, kafel odhaczenia, wiersz z rozwijaniem.
import { h } from './dom.js';
import { icon } from './icons.js';
import { plain } from './text.js';
import { checkBtn } from './check.js';
import { today } from '../core/dates.js';

const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, String(v)); n.append(...kids.flat(9).filter(c => c != null && c !== false)); return n; };

/** Przejście barw mieszane w OKLab, gdy przeglądarka to potrafi (w starszych — zwykłe przejście, bez pustego tła). */
const OKLAB = !!globalThis.CSS?.supports?.('background', 'linear-gradient(90deg in oklab, red, blue)');
export const blend = (dir, cols) => `linear-gradient(${dir}${OKLAB ? ' in oklab' : ''},${cols.join(',')})`;

/** Tekst z planu do wyświetlenia: zapis liczb jak w całej aplikacji, bez rozrywania liczby od jednostki i bez wiszących jednoliterowych słów. */
export const nb = t => plain(t).replace(/(^|[\s(„])([AaIiOoUuWwZz])\s/g, '$1$2\u00a0')
  .replace(/(\d)\s(°C|kg|g|mg|µg|mcg|ml|l|min|h|s|kcal|cm|szt\.|sztuk[ai]?|kaps\.|tabl\.|krople?|kropli|krom\S*|plast\S*|garś\S*|szczyp\S*|łyż\S*|powt\.)(?=$|[\s,.;:)])/g, '$1\u00a0$2')
  .replace(/(część|części|pytania|minuty|blok|tom|nr|str\.|art\.|rozdz\.|pkt|LES|MPW|Exam|Sesja|Dział|Faza) (?=\d)/g, '$1\u00a0').replace(/ \/ /g, '\u00a0/ ');
/** Zakres stron łamie się tylko po przecinku. */
export const ranges = t => { const l = String(t).split(', '); return l.flatMap((x, i) => (i < l.length - 1 ? [h('span', { class: 'nw' }, `${x},`), ' '] : [h('span', { class: 'nw' }, x)])); };

/** @typedef {{ ic?: string|null, cls?: string, disabled?: boolean|null, title?: string, id?: string, 'aria-pressed'?: string, 'aria-current'?: string|null, 'aria-label'?: string }} BtnOpt */
/** @type {(label: any, onclick: (e?: any) => void, o?: BtnOpt) => HTMLElement} */
export const btn = (label, onclick, { ic = null, cls = '', ...rest } = {}) => h('button', { type: 'button', class: `hz-btn ${cls}`.trim(), onclick, ...rest }, ic && icon(ic, { size: 20 }), h('span', {}, label));
/** @type {(label: any, href: string, o?: BtnOpt) => HTMLElement} */
export const link = (label, href, { ic = null, cls = '', ...rest } = {}) => h('a', { class: `hz-btn ${cls}`.trim(), href, ...rest }, ic && icon(ic, { size: 20 }), h('span', {}, label));
export const roundBtn = (ic, label, onclick, cls = '', rest = {}) => h('button', { type: 'button', class: `hz-round ${cls}`.trim(), 'aria-label': label, title: label, onclick, ...rest }, icon(ic, { size: 22 }));
export const roundLink = (ic, label, href, cls = '') => h('a', { class: `hz-round ${cls}`.trim(), href, 'aria-label': label, title: label }, icon(ic, { size: 22 }));

/** Szerokość pola z dużą liczbą (em): cyfry są równe, przecinek węższy. */
export const numWidth = v => { const t = String(v || '–'), c = (t.match(/[,.]/g) || []).length; return `${(Math.max(1, t.length - c) * .66 + c * .3 + .06).toFixed(2)}em`; };
/** Kafel odhaczenia 44 px (wspólny checkBtn): litera bloku albo ikona, po odhaczeniu znacznik.
 * @param {{ key:string, on:boolean, letter?:string, ic?:string, domain:string, aria:string, onclick:() => void, now?:boolean, late?:boolean, disabled?:boolean }} o */
export const tile = ({ key, on, letter, ic, domain, aria, onclick, now = false, late = false, disabled = false }) => { const b = checkBtn({ key, on, aria, onclick, disabled, label: letter ?? icon(ic || 'check', { size: 22 }), cls: `hz-tile${now ? ' is-now' : ''}${late ? ' is-late' : ''}` }); b.dataset.domain = domain; return b; };
/** Kafel z ikoną — punkt planu bez odhaczania. */
export const iconTile = (ic, domain) => h('span', { class: 'hz-tile is-icon', 'data-domain': domain, 'aria-hidden': 'true' }, icon(ic, { size: 22 }));
export const more = (key, title, open, ...body) => h('details', { class: 'hz-more', open: open || null, id: key }, h('summary', {}, h('span', {}, title), icon('chevron-down', { size: 20 })), h('div', { class: 'hz-more-b' }, body));
export const facts = (...rows) => h('dl', { class: 'hz-dl' }, rows.filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));

/**
 * `pick` — zamiast rozwijania wybór wiersza (szczegóły obok listy).
 * Wiersz planu: godzina, kafel, nazwa, wartość, treść i rozwijane szczegóły (budowane dopiero po otwarciu). Otwarcie pamiętane w `openRows` do przeładowania.
 * @param {{ id?: string, key: string, time: string, sub?: any, tile: any, title: string, value?: any, body?: any, details?: (() => any) | null, domain: string, cls?: string, tag?: string, pick?: (() => void) | null, picked?: boolean }} o
 */
export function row(o) {
  let box = null;
  const open = () => openRows.has(o.key), head = nb(o.title);
  const btnEl = o.details ? h('button', { type: 'button', class: 'hz-row-b', 'aria-expanded': String(open()), onclick: () => { if (open()) openRows.delete(o.key); else openRows.add(o.key); paint(); } }, head) : o.pick ? h('button', { type: 'button', class: 'hz-row-b', 'aria-pressed': String(!!o.picked), onclick: o.pick }, head) : null;
  const el = h('article', { class: `hz-row ${o.cls || ''}`.trim(), 'data-domain': o.domain, id: o.id || null },
    h('div', { class: 'hz-row-t' }, h('time', {}, o.time), o.sub && h('small', {}, o.sub)), o.tile,
    h('div', { class: 'hz-row-c' }, h('div', { class: 'hz-row-h' }, h(o.tag || 'h3', {}, btnEl || head), o.value && h('strong', {}, o.value), o.details && icon('chevron-down', { size: 20, cls: 'hz-row-ch' })), o.body));
  const paint = () => { btnEl?.setAttribute('aria-expanded', String(open())); box?.remove(); box = null; if (o.details && open()) { box = h('div', { class: 'hz-row-d' }, o.details()); el.append(box); } };
  if (o.details && open()) paint();
  return el;
}
export const openRows = new Set();

/** Pole wyboru z podpisem nad polem. @param {string} label @param {[string, string][]} opts @param {string} value @param {(v: string) => void} on */
export const choose = (label, opts, value, on) => h('label', { class: 'hz-fl' }, h('span', {}, label), h('select', { onchange: e => on(e.target.value) }, opts.map(([k, t]) => h('option', { value: k, selected: k === value }, t))));
/** Pole szukania z ikoną; wynik po każdej literze. */
export const finder = (label, hint, value, on) => h('label', { class: 'hz-find' }, icon('search', { size: 20 }), h('input', { type: 'search', 'aria-label': label, placeholder: hint, value: value || '', oninput: e => on(e.target.value) }));

/** Skale czasu „Horyzontu”: ta sama linia w czterech przybliżeniach. `cur` — wybrana skala, `date` — oglądany dzień. */
export function scales(cur, date) {
  const now = today(), l = [['now', 'Teraz', '#/dzis'], ['day', 'Dzień', date === now ? '#/dzis?s=dzien' : `#/dzis?d=${date}`], ['week', 'Tydzień', `#/dzis?v=tydzien&d=${date}`], ['month', 'Miesiąc', `#/kalendarz?m=${date.slice(0, 7)}`]];
  return h('nav', { class: 'hz-scales', 'aria-label': 'Skala czasu' }, l.map(([id, name, href]) => h('a', { href, 'aria-current': id === cur ? 'page' : null }, name)));
}
