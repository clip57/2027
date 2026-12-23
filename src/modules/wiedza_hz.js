// D-131 („Horyzont”, etap 5): czytanie dokumentów — Plan rekompozycji i Poradnik bezpieczeństwa. Wspólny zapis tekstu (znaczniki źródeł, fragmenty prywatne,
// podkreślone trafienia) i układ „spis + artykuł”. Treść źródłowa bez zmian; tabele jako przyrządy: wiedza_tab_hz.js.
import { h, plural } from '../ui/dom.js';
import { rich } from '../ui/text.js';
import { icon } from '../ui/icons.js';
import { link, nb } from '../ui/hz.js';
import { instrument, scaleBar, scalesOf } from './wiedza_tab_hz.js';

const TAGS = /(PRAWO|ORGAN|PARAMETR|MOJA REK\.|✅ bez zmian|⚠️ korekta)/, TAG = { PRAWO: 'law', ORGAN: 'law', PARAMETR: 'par', 'MOJA REK.': 'own', '✅ bez zmian': 'ok', '⚠️ korekta': 'fix' };
const BOX = { key: ['target', 'Najważniejsze'], cal: ['calendar', 'Harmonogram'], stop: ['triangle-alert', 'Uwaga'], go: ['circle-check', 'Tak działaj'] };
const SKIP = new Set(['type', 'kind', 'ordered', 'private', 'id']);

/** Sam tekst treści (bez nazw pól i znaczników prywatnych) — do szukania. */
export const words = v => (typeof v === 'string' ? v.replace(/\{private:\d+\}/g, ' ') : Array.isArray(v) ? v.map(words).join('\n') : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => !SKIP.has(k)).map(([, x]) => words(x)).join('\n') : '');
/** Liczba trafień szukanego tekstu. */
export const hits = (text, q) => (q ? text.toLowerCase().split(q).length - 1 : 0);

/** Podkreślenie trafień w tekście. @param {string} t @param {string} q */
export function mark(t, q) {
  if (!q) return [t]; const out = [], low = t.toLowerCase(); let i = 0;
  for (let k = low.indexOf(q); k >= 0; k = low.indexOf(q, i)) { if (k > i) out.push(t.slice(i, k)); out.push(h('mark', {}, t.slice(k, k + q.length))); i = k + q.length; }
  out.push(t.slice(i)); return out;
}

/** Zapis treści dokumentu. @param {{ q?: string, pack?: any, tags?: boolean, phase?: number, dow?: number }} o `pack` — pakiet prywatny, `phase` i `dow` — bieżąca faza i dzień tygodnia (świecą w tabelach) */
export function writer({ q = '', pack = null, tags = false, phase = -1, dow = -1 } = {}) {
  const priv = pack?.sections?.find(s => s.id === 'rek-priv'), plainText = t => rich(t).flatMap(x => (typeof x === 'string' ? mark(nb(x), q) : [x]));
  /** @param {any} t */
  const T = t => String(t ?? '').split(/(\{private:\d+\})/).filter(Boolean).flatMap(part => {
    const m = /^\{private:(\d+)\}$/.exec(part); if (m) { const b = priv?.blocks?.find(x => x.marker === Number(m[1])); return [b ? h('span', { class: 'priv-in', title: 'z pakietu prywatnego' }, b.text) : h('span', { class: 'hz-ks-m' }, icon('lock-keyhole', { size: 14 }), ' fragment w pakiecie prywatnym')]; }
    return tags ? part.split(TAGS).filter(Boolean).flatMap(x => (TAG[x] ? [h('span', { class: `hz-ks-g is-${TAG[x]}` }, rich(x))] : plainText(x))) : plainText(part);
  });
  function table(b) {
    const own = instrument(b, T, phase, dow), g = b.head[0] === '#' ? 1 : 0, S = own ? null : scalesOf(b, g);
    const el = own || h('div', { class: 'hz-tab-o hz-ks-to', tabindex: '0', role: 'group', 'aria-label': b.caption || `Tabela: ${b.head[g]}` }, h('table', { class: `hz-tab hz-ks-tb${b.head.length <= 2 ? ' is-two' : ''}` }, h('thead', {}, h('tr', {}, b.head.map(c => h('th', { scope: 'col' }, T(c))))),
      h('tbody', {}, b.rows.map((r, w) => h('tr', {}, r.map((c, i) => h(i === g ? 'th' : 'td', { scope: i === g ? 'row' : null, 'data-l': i === g ? null : b.head[i], class: !c || c === '—' ? 'is-none' : null, colspan: i === r.length - 1 && r.length < b.head.length ? String(b.head.length - i) : null }, h('span', {}, T(c)), scaleBar(S[w][i]))))))));
    return b.caption ? h('figure', { class: 'hz-ks-f' }, h('figcaption', {}, T(b.caption)), el) : el;
  }
  const box = (kind, ic, label, ...body) => h('aside', { class: `hz-ks-b is-${kind}` }, label && h('h4', {}, icon(ic, { size: 20 }), h('span', {}, label)), body);
  /** @param {any} b */
  function block(b) {
    switch (b.type) {
      case 'h3': return h('h3', {}, T(b.text));
      case 'h4': return h('h4', {}, T(b.text));
      case 'small': return h('p', { class: 'hz-mute' }, T(b.text));
      case 'old': return h('p', { class: 'hz-mute' }, T(b.text));
      case 'list': return h(b.ordered ? 'ol' : 'ul', { class: 'hz-ks-l' }, b.items.map(i => h('li', {}, T(i))));
      case 'table': return table(b);
      case 'box': return box(b.kind, BOX[b.kind]?.[0] || 'info', b.label || BOX[b.kind]?.[1] || 'Informacja', h('p', {}, T(b.text)));
      case 'decision': return box('dec', 'pencil', 'Decyzja użytkownika, obowiązuje', h('p', {}, T(b.text)));
      case 'original': return h('details', { class: 'hz-more' }, h('summary', {}, h('span', {}, 'Pierwotne uzasadnienie (nie stanowi obecnej decyzji)'), icon('chevron-down', { size: 20 })), h('div', { class: 'hz-more-b' }, h('p', { class: 'hz-mute' }, T(b.text))));
      case 'card': return box(b.kind, '', null, b.kind === 'rt' && h('p', { class: 'hz-mute' }, 'Korekta'), b.blocks.map(block));
      default: return h('p', {}, T(b.text));
    }
  }
  return { T, block };
}

/** Bloki sekcji z pakietu prywatnego w kształcie bloków dokumentu. */
export const packBlocks = l => l.map(b => (b.type === 'h' ? { type: 'h3', text: b.text } : b.type === 'table' ? { type: 'table', head: b.rows[0] || [], rows: b.rows.slice(1) } : b));

/**
 * Spis i artykuł. Telefon: najpierw spis, po wyborze artykuł z powrotem do spisu; komputer: obok siebie (bez wyboru — pierwsza pozycja, `is-auto`).
 * @param {{ items: { id: string, num: string, title: string, note?: string|null, now?: boolean, hits?: number }[], all: any[], cur: string|null, auto?: string|null, url: (id: string|null) => string, body: (id: string) => any, domain: string, label: string, back: string, none: any, after?: any }} o
 */
export function reader({ items, all, cur, auto = null, url, body, domain, label, back, none, after = null }) {
  const id = cur ?? auto, i = all.findIndex(x => x.id === id), x = all[i], step = (y, ic) => y && link(y.title, url(y.id), { ic, cls: `is-quiet${ic === 'chevron-right' ? ' is-end' : ''}` });
  return h('div', { class: `hz-ks${cur == null ? ' is-auto' : ''}` },
    h('nav', { class: 'hz-ks-s', 'data-domain': domain, 'aria-label': label }, items.map(y => h('a', { href: url(y.id), class: y.now ? 'is-now' : null, 'aria-current': y.id === id ? 'true' : null }, h('b', {}, y.num), h('span', {}, nb(y.title)), y.hits ? h('small', {}, `${y.hits} ${plural(y.hits, 'trafienie', 'trafienia', 'trafień')}`) : y.note && h('small', {}, y.note))), !items.length && none, after),
    x && h('article', { class: 'hz-ks-a', 'data-domain': domain }, link(back, url(null), { ic: 'chevron-left', cls: 'is-quiet hz-ks-r' }), h('header', {}, h('b', {}, x.num), h('h2', {}, nb(x.title))), body(x.id), h('div', { class: 'hz-acts hz-ks-n' }, step(all[i - 1], 'chevron-left'), step(all[i + 1], 'chevron-right'))));
}
/** Po wyborze pozycji początek artykułu w oknie (na komputerze tylko, gdy uciekł z ekranu). */
export const toArticle = root => requestAnimationFrame(() => { const a = root.querySelector('.hz-ks-a'); if (!a) return; const y = a.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .5) a.scrollIntoView({ block: 'start' }); });
