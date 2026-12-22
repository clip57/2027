// Wspólne klocki prototypu „Horyzont 2”. DOM budowany przez h()/add() z aplikacji (bez innerHTML).
import { h, add, clear, fmt, numberOf } from '#app/ui/dom.js';
// 101 stron, nie „101 strona”: liczba pojedyncza tylko dla samej jedynki
export const plural = (n, a, b, c) => { const x = Math.abs(n), y = x % 100, z = x % 10; return x === 1 ? a : z >= 2 && z <= 4 && (y < 12 || y > 14) ? b : c; };
import { dayShort, shortDate, parse } from '#app/core/dates.js';
export { h, add, clear, fmt, numberOf };

const NS = 'http://www.w3.org/2000/svg';
export const s = (t, a = {}, ...k) => { const n = document.createElementNS(NS, t); for (const [x, v] of Object.entries(a)) if (v != null && v !== false) n.setAttribute(x, String(v)); n.append(...k.flat(9).filter(c => c != null && c !== false)); return n; };

// Znaki na jednej linii horyzontu (z audytu) oraz drobne znaki sterujące
const Z = {
  dzis: 'M7 18.5a5 5 0 0 1 10 0M12 6.5v3M4.9 10.4l2 2M19.1 10.4l-2 2', kalendarz: 'M6 18.5V12M10 18.5V8M14 18.5v-4M18 18.5V6',
  dieta: 'M4.5 10h15c0 4.6-3.2 8.5-7.5 8.5S4.5 14.6 4.5 10ZM12 4.5v2.5', trening: 'M4.2 11.8v4.2M7.4 8.5v10M16.6 8.5v10M19.8 11.8v4.2M7.4 13.9h9.2',
  nauka: 'M12 18.5v-10C10 6.6 7 6.2 4 6.8v9.6c3-.5 6-.2 8 2.1 2-2.3 5-2.6 8-2.1V6.8c-3-.6-6-.2-8 1.7', zapasy: 'M4.5 18.5V13h7v5.5M12.5 18.5V13h7v5.5M8.5 13V7.500h7V13',
  mealprep: 'M6 18.5v-7h12v7M3.8 11.5h16.4M9.5 8h5', suplementy: 'M8.8 18.5V9.2a3.2 3.2 0 0 1 6.4 0v9.3M8.8 13.2h6.4', pielegnacja: 'M12 5c2.900 3.600 4.700 6 4.700 8.700a4.700 4.700 0 0 1-9.400 0C7.300 11 9.100 8.600 12 5Z',
  rekompozycja: 'M4 14.500c4.500 0 4.500-7.500 8-7.500s3.500 7.500 8 7.500', bezpieczenstwo: 'M12 18.500c-3.900-1.700-5.500-4.200-5.500-7.200V7L12 4.800 17.500 7v4.300c0 3-1.600 5.500-5.500 7.200Z', dane: 'M8 15V6.500M5.300 9.200 8 6.500l2.700 2.700M16 6.500V15M13.300 12.300 16 15l2.700-2.700',
  ustawienia: 'M5 9h8M17 9h2M5 14.500h2M11 14.500h8M15 7v4M9 12.500v4', wiecej: 'M6 12v.01M12 12v.01M18 12v.01', dom: 'M6 18.500v-7l6-5 6 5v7', praca: 'M5 18.500V9.500h14v9M9.500 9.500V6.500h5v3', sen: 'M16.500 15.500A6.500 6.500 0 0 1 9 6.500a6.500 6.500 0 1 0 7.500 9Z', studia: 'M3.500 9.500 12 5.500l8.500 4-8.500 4ZM7 11.500v4.500c3 2 7 2 10 0v-4.500', pisanie: 'M6 18.500l1-4.500L16 5l3 3-9 9ZM14 7l3 3', zakupy: 'M4 6h2.500l2 8.500h8.500L19 8.500H7.200M9.500 18.300v.01M16 18.300v.01', wolne: 'M5 18.500c3-6 11-6 14 0M12 14V6M12 9l4-2.500',
  ptaszek: 'M5.500 12.500l4.300 4.300L18.500 7.500', dzwiek: 'M4.500 14V10h3.200L12 6.200v11.600L7.700 14ZM15.200 9.500a3.600 3.600 0 0 1 0 5M17.700 7a7 7 0 0 1 0 10', x: 'M7 7l10 10M17 7 7 17', plus: 'M12 6v12M6 12h12', minus: 'M6 12h12', prawo: 'M9.500 6l6 6-6 6', lewo: 'M14.500 6l-6 6 6 6', dol: 'M6 9.500l6 6 6-6', skup: 'M5 9V5.500h3.500M15.500 5.500H19V9M19 15v3.500h-3.500M8.500 18.500H5V15', minutnik: 'M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM12 9.500V13l2.500 1.500M9.500 3h5', film: 'M5 6h14v12H5ZM10.500 9.500l4 2.500-4 2.500Z', link: 'M10 14l8-8M12.500 5.500H18.500V11.500M16.500 14v4.500h-11v-11H10', slonce: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400', uwaga: 'M12 4.500 20.500 19h-17ZM12 10v4M12 16.500v.01', zegar: 'M12 20a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15ZM12 8.500v4l2.800 1.700', cofnij: 'M8.500 7 5 10.500 8.500 14M5 10.500h9a5 5 0 0 1 0 10h-2', szukaj: 'M10.500 16.500a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM15 15l4.500 4.500', oko: 'M3.5 12s3.2-5.5 8.5-5.5 8.5 5.5 8.5 5.5-3.2 5.5-8.5 5.5S3.5 12 3.5 12ZM12 14.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z', dotyk: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2', cel: 'M12 19.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', pauza: 'M8.5 6v12M15.5 6v12', graj: 'M8 5.5l10.5 6.5L8 18.5Z', obrot: 'M5 8.5h14v7H5ZM8 5l2-2 2 2M16 19l-2 2-2-2', kopiuj: 'M8.500 8.500V5h10.500v10.500H15.500M5 8.500h10.500V19H5Z',
};
const BEZ = new Set(['dzwiek', 'ustawienia', 'wiecej', 'sen', 'studia', 'pisanie', 'zakupy', 'ptaszek', 'x', 'plus', 'minus', 'prawo', 'lewo', 'dol', 'skup', 'minutnik', 'film', 'link', 'slonce', 'uwaga', 'zegar', 'cofnij', 'szukaj', 'kopiuj', 'cel', 'pauza', 'graj', 'obrot', 'oko', 'dotyk', 'minus']);
export const znak = (n, w = 24, gr) => s('svg', { viewBox: '0 0 24 24', width: w, height: w, fill: 'none', stroke: 'currentColor', 'stroke-width': gr || (n === 'wiecej' ? 2.8 : n === 'ptaszek' ? 2.4 : 1.7), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: Z[n] + (BEZ.has(n) ? '' : 'M3 18.500h18') }));

// Twarda spacja po jednoliterowych słowach i przed jednostkami
export const nb = t => String(t).replace(/(^|[\s(„])([AaIiOoUuWwZz])\s/g, '$1$2\u00a0').replace(/(\d)\s(°C|kg|g|mg|µg|mcg|ml|l|min|h|s|kcal|cm|szt\.|sztuk[ai]?|kaps\.|tabl\.|krople?|kropli|krom\S*|plast\S*|garś\S*|szczyp\S*|łyż\S*|powt\.|%)(?=$|[\s,.;:)])/g, '$1\u00a0$2').replace(/(część|części|pytania|minuty|blok|tom|nr|str\.|art\.|rozdz\.|pkt|LES|MPW|Exam|Sesja|Dział|Faza) (?=\d)/g, '$1\u00a0').replace(/ \/ /g, '\u00a0/ ');   // ukośnik zostaje na końcu wiersza
export const ile = (n, a, b, c, d = 0) => `${fmt(n, d)}\u00a0${plural(n, a, b, c)}`;
export const bloki = n => ile(n, 'blok', 'bloki', 'bloków');
export const zIlu = (n, jeden, wiele) => `${n}\u00a0${n === 1 ? jeden : wiele}`;   // po „z”: „3 z 3 bloków”, „0 z 1 bloku”
export const min0 = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
export const czas = m => (m >= 60 ? `${Math.floor(m / 60)}\u00a0h${m % 60 ? ` ${m % 60}\u00a0min` : ''}` : `${m}\u00a0min`);
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const dataKrotka = d => { const x = parse(d); return `${x.getDate()}\u00a0${MIES[x.getMonth()]}`; };
export const dzienData = d => `${dayShort(d)} ${shortDate(d)}`;

// Dziedziny: nazwa, znak, czy ma kolor. Barwy w hor.css (--mpw, --cfa, …)
export const DZ = {
  mpw: ['MPW', 'nauka'], cfa: ['CFA', 'nauka'], tre: ['Trening', 'trening'], jed: ['Posiłki', 'dieta'], pra: ['Praca dyplomowa', 'pisanie'], stu: ['Studia', 'studia'], egz: ['Egzamin', 'nauka'],
  wor: ['Praca', 'praca'], sen: ['Sen', 'sen'], zak: ['Zakupy', 'zakupy'], wol: ['Czas własny', 'wolne'], dom: ['Dom', 'dom'],
};

export const guzik = (tekst, onclick, { cls = '', zn, ...a } = {}) => h('button', { type: 'button', class: `g ${cls}`, onclick, ...a }, zn && zn !== 'prawo' && znak(zn, 20), tekst && h('span', {}, tekst), zn === 'prawo' && znak(zn, 20));
export const okragly = (zn, label, onclick, cls = '') => h('button', { type: 'button', class: `ok ${cls}`, 'aria-label': label, title: label, onclick }, znak(zn, 22));
// Kafel-przełącznik: litera albo znak, po odhaczeniu ptaszek. Rola pola wyboru, cel co najmniej 44 px.
export function kafel({ on, label, litera, zn, dz, onclick, teraz, zalegly, cls = '' }) {
  return h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(!!on), 'aria-label': label, class: `kafel${teraz ? ' is-teraz' : ''}${zalegly ? ' is-zal' : ''} ${cls}`, 'data-dz': dz, onclick },
    on ? znak('ptaszek', 24) : litera ? h('b', {}, litera) : znak(zn || 'ptaszek', 24));
}
export const ikona = (zn, dz, cls = '') => h('span', { class: `kafel is-ikona ${cls}`, 'data-dz': dz, 'aria-hidden': 'true' }, znak(zn, 24));
// Zakładki: jedna aktywna, reszta przygaszona
export const zakladki = (label, lista, akt, on, cls = '') => h('div', { class: `zakl ${cls}`, role: 'group', 'aria-label': label }, lista.map(([k, n, l]) => h('button', { type: 'button', 'aria-pressed': String(k === akt), onclick: () => on(k) }, n, l != null && h('i', {}, l))));
export const rozwin = (tytul, otw, ...k) => h('details', { class: 'roz', open: otw || null }, h('summary', {}, h('span', {}, tytul), znak('dol', 20)), h('div', { class: 'roz-t' }, k));
// Odczyt: podpis nad dużą wartością
export const od = (podpis, wartosc, cls = '') => h('div', { class: `od ${cls}` }, h('dt', {}, podpis), h('dd', {}, wartosc));
export const wiersze = (...w) => h('dl', { class: 'opis' }, w.filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
export const komorki = (n, ok, dz, { teraz = 0, of = '' } = {}) => h('span', { class: 'komorki', 'data-dz': dz, role: 'img', 'aria-label': `${ok} z ${n}${of ? ' ' + of : ''}` }, [...Array(n)].map((_, i) => h('i', { class: i < ok ? 'on' : i === ok && teraz ? 'cz' : '', style: i === ok && teraz ? { '--cz': `${Math.round(teraz * 100)}%` } : null })));
