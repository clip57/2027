// D-124: jeden zapis liczb i znaków w całym interfejsie (daty — core/dates.js: headDate, listDate, spanDate; procent — `pct()` w dom.js).
// – przecinek dziesiętny („66,5 g”), procent bez odstępu („28%”), postęp „4 / 6”, makroskładniki „B 31 · W 66,5 · T 27,4 g”;
// – teksty źródłowe (src/data) wyłącznie przy wyświetlaniu: kropka dziesiętna → przecinek, „35 %” → „35%”, emoji → ikona. Dane bez zmian.
import { h, fmt, plural } from './dom.js';
import { icon } from './icons.js';

/** Makroskładniki w jednej linii: „B 31 · W 66,5 · T 27,4 g”. @param {{ p: number, c: number, f: number }} m */
export const macroText = (m, d = 1) => `B ${fmt(m.p, d)} · W ${fmt(m.c, d)} · T ${fmt(m.f, d)} g`;

/** Postęp „4 / 6” (zawsze z odstępami). */
export const ratio = (k, n) => `${k} / ${n}`;

/** Rzeczownik po „z N” i „k / N”: „0 / 1 bloku”, „2 z 6 bloków”. */
export const gen = (n, one, many) => (n === 1 ? one : many);

const UNITS = /** @type {Record<string, [string, string, string]>} */ ({ zada: ['zadanie', 'zadania', 'zadań'], kazus: ['kazus', 'kazusy', 'kazusów'] });
/** Rozmiar bloku nauki słowami (D-126): „10 stron”, „14 pytań” albo pusty tekst, gdy plan nie podaje liczby. @param {{ pages: number, questions: number, unit?: string }} o */
export const sizeText = o => (o.questions ? `${o.questions} ${plural(o.questions, ...(UNITS[o.unit] || ['pytanie', 'pytania', 'pytań']))}` : o.pages ? `${o.pages} ${plural(o.pages, 'strona', 'strony', 'stron')}` : '');

/** Punkty zakresu KNF z planu (D-132): blok z kilkoma częściami ma punkty rozdzielone „ | ” — bez powtórzeń, po średniku. @param {string} t */
export const knfText = t => [...new Set(String(t).replace(/KNF /g, '').split(' | '))].join('; ');

/** Liczba dni z ułamkiem: „1 dzień”, „4 dni”, „4,5 dnia”. */
export const daysText = n => { const v = Math.round(n * 10) / 10; return `${fmt(v, 1)} ${Number.isInteger(v) ? plural(v, 'dzień', 'dni', 'dni') : 'dnia'}`; };

/** Tekst dzielony wyłącznie przy kropce „ · ” — data, „Faza 2” i makroskładniki nie rozrywają się między wierszami (treść bez zmian). */
export const parts = t => String(t).split(' · ').flatMap((x, i) => [i ? ' · ' : null, h('span', { class: 'nw' }, x)]).filter(Boolean);

/** Seria treningu: „52,5 kg × 11”; brak wartości — kreska. @param {{ kg?: number | null, reps?: number | null }} x */
export const kgReps = x => `${x.kg == null ? '–' : fmt(x.kg, 2)} kg × ${x.reps ?? '–'}`;

const UNIT = '(?:(?:kg|mg|µg|g|ml|l|h|cm|mm|min)(?![a-ząćęłńóśźż])|łyż)';
const DOT = new RegExp(`(^|[^\\d.])(\\d+)\\.(\\d+)(?=(?:[–-]\\d+(?:[.,]\\d+)?)?[ \\u00a0]?${UNIT})`, 'g');   // także pierwszy koniec zakresu „1.5–2.5 g”
/** Tekst źródłowy w zapisie interfejsu: „0.5 g” → „0,5 g”, „35 %” → „35%”. Numery paragrafów, KNF i adresy (bez jednostki) bez zmian. */
export const plain = t => String(t).replace(DOT, '$1$2,$3').replace(/(\d)[ \u00a0]+%/g, '$1%');

// Emoji z tekstów źródłowych → ikona (albo kropka poziomu bólu kolana — te same kolory co w arkuszu „System kolana”). Ikona ma nazwę,
// gdy sama niesie treść (przyciski „System kolana” i „Sauna”, znak bez słowa w komórce tabeli); obok słowa — tylko ozdoba.
const MARK = { '✅': ['circle-check', 'mk-ok', 'tak'], '❌': ['circle-x', 'mk-no', 'nie'], '⚠️': ['triangle-alert', 'mk-warn', 'uwaga'],
  '🦵': ['bone', '', 'System kolana'], '♨️': ['thermometer-sun', '', 'Sauna'], '🟢': [null, 'lv-g'], '🟡': [null, 'lv-y'], '🔴': [null, 'lv-r'] };
const SPLIT = new RegExp(`(${Object.keys(MARK).join('|')})`, 'u');
/** Tekst źródłowy → fragmenty do h(): zapis liczb jak w `plain()`, emoji jako ikony (nazwa dostępna, gdy obok nie ma słowa). */
export function rich(t) {
  const bits = plain(t).split(SPLIT).filter(Boolean), only = bits.length === 1;
  return bits.map(x => {
    const m = MARK[x];
    if (!m) return x;
    if (!m[0]) return h('span', { class: `mk ${m[1]}`, 'aria-hidden': 'true' }, h('span', { class: 'lv-dot' }));   // za kropką zawsze jest nazwa poziomu
    return icon(m[0], { size: 16, label: only || !m[1] ? m[2] : null, cls: `mk ${m[1]}`.trim() });
  });
}
