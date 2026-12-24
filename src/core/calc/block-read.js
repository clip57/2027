// D-126: odczyt bloku nauki — pole „do_przeczytania” rozłożone na wiersze: co, które strony, ile, zadania, arkusze KNF i pytania z LES.
// D-132: zapis planów w wersji 5 („Ustawa o obrocie, s. 1–5, 7”, „R3: tom 1, LM 3, zadania 1–3 z 6; …”, „KNF 27.03.2022: 21, 47; 9.10.2022: 40”).
// Wyłącznie pola obecne w pakiecie (bez listy DROP z plan-split.js). Nic nie jest dopowiadane: czego nie da się rozłożyć, zostaje w całości w `what`.

const RX = { pages: /^(.+?), s\. (\d+(?:–\d+)?(?:, \d+(?:–\d+)?)*)$/, sch: /^Schweser, książka (\d)$/, cur: /^Curriculum(?: 2027)?, tom (\d+)(?:, (Learning Module \d+))?$/,
  task: /^(R\d+): tom (\d+), LM (\d+), zadania (.+) z (\d+)$/, les: /^(R\d+): (\d+)$/, test: /^(?:KNF )?(\d{1,2}\.\d{2}\.\d{4}): ([\d, –]+)$/ };
const VOLS = { 1: 'Quantitative Methods', 2: 'Economics', 3: 'Corporate Finance', 4: 'Financial Statement Analysis', 5: 'Equities', 6: 'Fixed Income', 7: 'Derivatives', 8: 'Alternative Investments', 9: 'Portfolio Management', 10: 'Ethical and Professional Standards' };
const BOOKS = { 1: 'Quantitative Methods, Economics, Corporate Finance', 2: 'Financial Statement Analysis, Equities', 3: 'Fixed Income, Derivatives', 4: 'Alternative Investments, Portfolio Construction, Ethics' };
const CARDS = 'Własne karty. Sprawdź: ', BANK = 'Bank pytań w Learning Ecosystem, ';

/** Liczba pozycji w zakresie: „32–37, 39–40” → 8. */
export const rangeCount = t => [...String(t).matchAll(/(\d+)(?:–(\d+))?/g)].reduce((a, [, x, y]) => a + (y ? Math.max(0, Number(y) - Number(x)) + 1 : 1), 0);
const upper = t => t.charAt(0).toUpperCase() + t.slice(1);

function source(name) {
  let m;
  if ((m = name.match(RX.sch))) return { what: `${name}: ${BOOKS[m[1]]}`, scope: [] };
  if ((m = name.match(RX.cur))) return { what: `Curriculum 2027, tom ${m[1]}: ${VOLS[m[1]]}`, scope: m[2] ? [m[2]] : [] };
  return { what: upper(name), scope: [] };
}

/** @typedef {{ code?:string, what:string, pages:[string,string][], n:number, scope:string[], tasks?:string, of?:string, les?:{ r:string, n:number }[] }} ReadRow
 *  @typedef {{ tests:{ k:string, nr:string, n:number }[], scope:string[] }} PoolRow */
/** Odczyt bloku. `questions` i `unit` — liczba pytań, zadań albo kazusów z planu (`objetosc_zrodla`); arkusz KNF trwa trzy bloki, więc bez liczby przy każdym.
 *  @returns {{ rows:ReadRow[], pool:PoolRow[]|null, pages:number, questions:number, unit:string }} */
export function readBlock(b) {
  const text = String(b.do_przeczytania || ''), size = String(b.objetosc_zrodla || '').match(/^(\d+) (pyta|zada|kazus)/);
  const sum = size && !(b.egzamin === 'MPW' && b.tryb === 'ARKUSZ') ? { questions: Number(size[1]), unit: size[2] } : { questions: 0, unit: '' };
  /** @type {ReadRow[]} */ const rows = []; let m;
  const tests = text.split('; ').map(x => x.match(RX.test));
  if (text.startsWith('KNF ') && tests.every(Boolean)) return { rows, pool: [{ tests: tests.map(q => ({ k: q[1], nr: q[2], n: rangeCount(q[2]) })), scope: [] }], pages: 0, ...sum };
  if (text.startsWith(BANK)) {
    const les = text.slice(BANK.length).split(', ').map(x => x.match(RX.les));
    if (les.every(Boolean)) return { rows: [{ what: 'Bank pytań w Learning Ecosystem', pages: [], n: 0, scope: [], les: les.map(q => ({ r: q[1], n: Number(q[2]) })) }], pool: null, pages: 0, ...sum };
  }
  const cards = text.startsWith(CARDS); if (cards) rows.push({ what: 'Własne karty', pages: [], n: 0, scope: [] });
  for (const t of (cards ? text.slice(CARDS.length) : text).split('; ').filter(Boolean)) {
    if ((m = t.match(RX.task))) rows.push({ code: m[1], what: `Curriculum 2027, tom ${m[2]}: ${VOLS[m[2]]}, LM ${m[3]}`, pages: [], n: 0, scope: [], tasks: m[4], of: m[5] });
    else if ((m = t.match(RX.pages))) rows.push({ ...source(m[1]), pages: [['s.', m[2]]], n: rangeCount(m[2]) });
    else rows.push({ what: upper(t), pages: [], n: 0, scope: [] });
  }
  return { rows, pool: null, pages: b.tryb === 'LEKTURA' ? rows.reduce((a, w) => a + w.n, 0) : 0, ...sum };
}

/** Jedna linia do list: „s. 32–37, 39–40”, „R3 zad. 1–3”, „27.03.2022: 21, 47” — bez dopowiadania. */
export function shortRead(b, o = readBlock(b)) {
  if (o.pool) return o.pool.map(p => p.tests.map(t => `${t.k}: ${t.nr}`).join('; ')).join(' | ');
  return o.rows.map(x => (x.les ? x.les.map(q => `${q.r} × ${q.n}`).join(', ')
    : [x.code, x.pages[0] && `${x.pages[0][0]} ${x.pages[0][1]}`, x.tasks && `zad. ${x.tasks}`].filter(Boolean).join(', ') || x.what)).join(' | ');
}

/** D-132: „Co czytasz” (pole `material` bloku lektury) — źródła, a przy każdym strony z artykułami, podrozdziałami albo celami LOS. Tekst bez zmian, tylko podzielony.
 *  @returns {{ name:string, items:string[] }[]} */
export function readMaterial(text) {
  const t = String(text || '').trim().replace(/\.$/, ''); if (!t) return [];
  const m = t.match(/^([^;()]+?): (s\. [^.;()]+)\. (.+)$/);   // książka: „Autor, Tytuł: s. 9–21, w pliku PDF te same numery. 1.1 …; 1.2 …”
  if (m) return [{ name: m[1], items: [m[2], ...m[3].split(/; |\. (?=R\d+\. )/)] }];
  return t.split(/(?<=\))\. (?=[^;]+?: s\. )/).map(x => {   // akty: „Nazwa: s. 1–5 (art. 1–2); s. 7 (art. 3). Druga nazwa: s. …”
    const i = x.search(/: s\. \d/); return i < 0 ? { name: x, items: [] } : { name: x.slice(0, i), items: x.slice(i + 2).split(/; (?=s\. )/) };
  });
}

const MODES = { LEKTURA: 'lektura', PRAKTYKA: 'praktyka', PYTANIA: 'pytania', ARKUSZ: 'arkusz', 'OMÓWIENIE': 'omówienie', 'POWTÓRKA': 'powtórka' };
/** Tryb bloku małymi literami; nieznany — jak w planie. */
export const modeText = b => MODES[b.tryb] || String(b.tryb || '').toLowerCase();
