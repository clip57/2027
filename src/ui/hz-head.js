// D-128 („Horyzont”, etap 3): nagłówek modułu — scena w barwie dziedziny: zakładki i największa liczba na niebie, wykres stojący na horyzoncie, pod nim odczyt, bieżąca
// pozycja i fakty. Ten sam układ dla Nauki, Treningu i Zapasów; w `scene()` małe niebo na wykres w treści strony.
import { h } from './dom.js';
import { nb } from './hz.js';

const lit = l => (l || []).filter(x => x != null && x !== false && x !== '');

// Górny pasek ma barwy sceny tylko wtedy, gdy pod nim jest scena (jasny motyw — niżej jest jasna treść)
const past = 'IntersectionObserver' in globalThis ? new IntersectionObserver(es => { for (const e of es) e.target.parentElement?.classList.toggle('is-past', !e.isIntersecting && e.boundingClientRect.bottom < 56); }, { rootMargin: '-48px 0px 0px 0px' }) : null;
export const watchScene = el => past?.observe(el);

/** Zakładki: odsyłacze (`aria-current`), aktywna przewinięta do widoku. @param {string} label @param {[string, string, string, (number|null)?][]} items [klucz, nazwa, adres, licznik] @param {string} cur */
export function tabs(label, items, cur, cls = '') {
  const el = h('nav', { class: `hz-tabs ${cls}`.trim(), 'aria-label': label }, items.map(([k, name, href, n]) => h('a', { href, 'aria-current': k === cur ? 'page' : null }, name, n > 0 && h('i', {}, n))));
  requestAnimationFrame(() => { const a = el.querySelector('[aria-current]'); if (a instanceof HTMLElement && el.scrollWidth > el.clientWidth) { const x = a.offsetLeft - el.offsetLeft; if (x < el.scrollLeft || x + a.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = x - (el.clientWidth - a.offsetWidth) / 2; } });
  return el;
}

/**
 * Nagłówek modułu. `chart` — wynik `probe()` (wykres i odczyt), `light` — położenie światła 0–1, `under` — wysokość podpisów pod horyzontem (px).
 * @param {{ domain: string, name: string, main?: any, views?: any, num: string|number, unit?: string, id?: any[], chart?: { el: Element, out?: Element } | null, light?: number, under?: number,
 *   title?: string|null, sub?: any, body?: any, actions?: any, extra?: any, facts?: any[], short?: boolean }} o
 */
export function head(o) {
  const len = String(o.num).length, now = [o.title, o.sub, o.body, o.actions, o.extra].some(Boolean), facts = lit(o.facts);
  return h('header', { class: `hz-mh${o.short ? ' is-short' : ''}`, 'data-domain': o.domain, style: { '--f': (o.light ?? .5).toFixed(4), '--pod': `${o.under || 0}px` } }, h('h1', { class: 'sr-only' }, o.name),
    h('div', { class: 'hz-mh-sky' }, o.main, o.views,
      h('div', { class: 'hz-mh-n' }, h('p', { class: `hz-mh-v${len > 4 ? ' is-5' : len > 3 ? ' is-4' : len > 2 ? ' is-3' : ''}` }, h('b', {}, o.num), o.unit && h('span', {}, o.unit)), o.id && h('p', { class: 'hz-mh-id' }, lit(o.id).map((x, i) => h(i ? 'span' : 'strong', {}, x)))),
      h('div', { class: `hz-sc${o.chart ? '' : ' is-empty'}` }, o.chart?.el)),
    h('div', { class: 'hz-mh-gr' }, o.chart?.out,
      now && h('div', { class: 'hz-mh-now' }, o.title && h('h2', { class: String(o.title).length > 56 ? 'is-long' : null }, nb(o.title)), o.sub && h('p', { class: 'hz-mh-s' }, o.sub), o.body && h('div', { class: 'hz-mh-b' }, o.body), o.actions && h('div', { class: 'hz-pa' }, o.actions), o.extra),
      facts.length > 0 && h('dl', { class: 'hz-mh-f' }, facts.map(([k, v, m]) => h('div', {}, h('dt', {}, k), h('dd', {}, v, m && h('small', {}, m)))))));
}

/** Wykres w treści strony: tytuł, małe niebo dziedziny, dane na horyzoncie, pod spodem odczyt i legenda. */
export const scene = (domain, title, chart, { light = .5, legend = null, sub = null } = {}) => h('section', { class: 'hz-scn', 'data-domain': domain, style: { '--f': light.toFixed(4), '--pod': '0px' } },
  h('h2', {}, title), sub && h('p', { class: 'hz-scn-p' }, sub), h('div', { class: 'hz-sc' }, chart.el), h('div', { class: 'hz-scn-g' }, chart.out, legend));

/** Widok bez nieba (Kalendarz, Więcej, Ustawienia, Bezpieczeństwo…): nagłówek na zwykłym tle, więc paski mają barwy motywu od początku. */
export function flat(root) { root.classList.add('is-hz', 'is-past', 'is-flat'); }
