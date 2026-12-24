// U6 (audyt 23.10.2026): plany nauki (CFA, MPW) w pakiecie aplikacji bez pól, których aplikacja nie używa, a zadania bloków — poza pakietem
// (wczytywane przy otwarciu modułu MPW: `plan-tasks.js`). Pliki src/data/*.json się nie zmieniają: podział robi build (tools/build.mjs), a w Node
// (testy, narzędzia) dane są pełne. Test `plan-split.test.mjs`: żadne usuwane pole nie występuje w kodzie aplikacji (src/), a zadania tylko przez
// `planTasks` — nowe użycie pola = usunięcie go z listy DROP.
import { readMaterial } from './calc/block-read.js';

export const DROP = {
  // Plan CFA Level I 2027 (D-123, D-132): kolumny analityczne planu (strony, bank pytań, powiązania, kody, zależności)
  // bez użycia w widoku — w pliku danych zostają. Zadania bloków z instrukcjami i odsyłaczami — część osobna (LAZY). `sekcje`, `egzamin`, `id`, `rodzaj`
  // zostają w pakiecie (nazwy kolidują z polami i tekstami w kodzie).
  cfa: {
    plan: [],
    block: ['tom_i_rok', 'strony_pdf', 'liczba_stron', 'cwiczenia_2027', 'nowe_pytania',
      'liczba_powtorkowych', 'bloki_pierwszego_podejscia', 'pytania_mocka', 'schweser',
      'powiazane_bloki_mpw', 'dzial_cfa', 'komorka', 'minuty', 'liczba_pytan', 'temat_kod', 'odpowiednik_final',
      'waga_na_egzaminie',   // waga działu jest w `D.cfa[].waga`
      'klucz_pytan'],   // klucz zadań CFA to strony rozwiązań — te same są w polu `pytania` (test w plan-split.test.mjs)
  },
  // Plan MPW 2027 (D-123, D-132) — jak CFA
  mpw: {
    plan: [],
    block: ['komorka', 'minuty', 'liczba_pytan', 'temat_kod', 'odpowiednik_final', 'kody_tematow',
      'liczba_stron', 'strony_drukowane', 'strony_pdf', 'powiazane_bloki_cfa'],
  },
};
// Pola bloku wczytywane osobno (study.js — „Zadania bloku” w MPW i CFA): zadania i — od D-123 — wskazówka, kryterium ukończenia, pytanie kontrolne
// i odsyłacze do materiałów; od D-132 — „Co czytasz” (`material`, tylko lektura: w innych blokach powtarza źródło albo listę pytań), lista pytań z numerami
// i stronami, klucz odpowiedzi KNF i waga na egzaminie. Część osobna: { nr: { pole: tekst } } (tylko pola niepuste).
const TASK_FIELDS = ['zadania', 'material', 'pytania', 'wskazowka', 'kryterium_ukonczenia', 'pytanie_kontrolne', 'odsylacze_do_materialow'];
// D-126 („Horyzont”): strony w zbiorze aktów, powiązania między blokami, moduły i czas egzaminacyjny — tylko do odczytu przez `taskExtras`.
export const LAZY = { mpw: [...TASK_FIELDS, 'klucz_pytan', 'waga_na_egzaminie', 'strony_zbioru', 'powroty', 'zaleznosci'],
  cfa: [...TASK_FIELDS, 'powroty', 'zaleznosci', 'lm_2027', 'pytania_powtorkowe', 'minuty_egzaminacyjne'] };
export const PLAN_IDS = Object.keys(DROP);

const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

// Plan w pakiecie aplikacji: bez pól DROP i bez pól LAZY
export function corePlan(id, json) {
  const drop = DROP[id] || { plan: [], block: [] }, lazy = LAZY[id] || [];
  const block = [...drop.block, ...lazy];
  return { ...json, D: { ...omit(json.D, drop.plan), bloki: json.D.bloki.map(b => omit(b, block)) } };
}

// Część wczytywana osobno: { plan, fields, version, files, texts, values: { nr: { pole: wartość } } } — bloki bez żadnego z pól pominięte.
// D-123: w odsyłaczach adres (ścieżka pliku użytkownika albo https — powtarzane w setkach bloków) zapisany jako „@n” — numer w `files`
// (kotwica `#page=` zostaje przy bloku); teksty pól SHARED (kilkanaście wzorów na setki bloków) — jako liczba: numer w `texts`.
// `unpackPart` odtwarza pełne wartości (plan-tasks.js, plan-tasks.web.js).
const LINKS = 'odsylacze_do_materialow', SEP = ' → ', SHARED = ['wskazowka', 'kryterium_ukonczenia', 'pytanie_kontrolne', 'waga_na_egzaminie'];
export function lazyPart(id, json) {
  const fields = LAZY[id];
  if (!fields) return null;
  const pick = b => Object.fromEntries(fields.filter(f => b[f] != null && b[f] !== '' && (f !== 'material' || b.tryb === 'LEKTURA') && (f !== 'minuty_egzaminacyjne' || b[f] !== '0')).map(f => [f, b[f]]));
  const values = Object.fromEntries(json.D.bloki.map(b => [b.nr, pick(b)]).filter(([, v]) => Object.keys(v).length));
  const files = [], at = new Map();
  for (const v of Object.values(values)) if (typeof v[LINKS] === 'string') v[LINKS] = v[LINKS].split(' | ').map(x => {
    const i = x.indexOf(SEP), target = i < 0 ? '' : x.slice(i + SEP.length);
    if (!target || target.startsWith('@')) return x;
    const [file, hash = ''] = target.split(/(?=#)/);
    if (!at.has(file)) { at.set(file, files.length); files.push(file); }
    return `${x.slice(0, i)}${SEP}@${at.get(file)}${hash}`;
  }).join(' | ');
  const texts = [], tx = new Map();
  for (const v of Object.values(values)) for (const f of SHARED) if (typeof v[f] === 'string') {
    if (!tx.has(v[f])) { tx.set(v[f], texts.length); texts.push(v[f]); }
    v[f] = tx.get(v[f]);
  }
  return { plan: id, fields, version: json.D.version ?? null, files, texts, values };
}
// Wartości części osobnej z pełnymi odsyłaczami (odwrotność kodowania „@n” w `lazyPart`)
export function unpackPart(part) {
  if (!part?.values) return null;
  const files = Array.isArray(part.files) ? part.files : [], texts = Array.isArray(part.texts) ? part.texts : [];
  if (!files.length && !texts.length) return part.values;
  const full = s => s.split(' | ').map(x => x.replace(/( → )@(\d+)(?=#|$)/, (m, sep, n) => (files[Number(n)] != null ? sep + files[Number(n)] : m))).join(' | ');
  const one = v => {
    if (!v || typeof v !== 'object') return v;
    const o = { ...v };
    if (typeof o[LINKS] === 'string') o[LINKS] = full(o[LINKS]);
    for (const f of SHARED) if (typeof o[f] === 'number') o[f] = texts[o[f]] ?? '';
    return o;
  };
  return Object.fromEntries(Object.entries(part.values).map(([nr, v]) => [nr, one(v)]));
}

// D-123: części „Zadań bloku” do wyświetlenia — [{ label, text }], [{ label, items, hidden? }] (listy — D-132; `hidden`: odpowiedzi pokazywane dopiero po
// dotknięciu) albo [{ label, links: [{ label, href | null, title }] }] (odsyłacze: „etykieta → adres | …”;
// adres https — odnośnik, ścieżka do pliku użytkownika — sama etykieta z nazwą pliku w podpowiedzi). Kolejność stała; pierwsza część (zadania) bez etykiety.
const LABELS = { zadania: '', material: 'Co czytasz', pytania: 'Pytania', klucz_pytan: 'Klucz odpowiedzi', wskazowka: 'Wskazówka', kryterium_ukonczenia: 'Kryterium ukończenia', pytanie_kontrolne: 'Pytanie kontrolne', odsylacze_do_materialow: 'Materiały' };
const fileTitle = target => { try { return decodeURIComponent(target).replace(/^\.\//, '').replace(/#page=(\d+)$/, ' — s. PDF $1'); } catch { return target; } };
/** @typedef {{ label: string, text?: string, items?: string[], hidden?: boolean, links?: { label: string, href: string|null, title: string }[] }} TaskPart @returns {TaskPart[]} */
export function taskParts(t) {
  if (!t || typeof t !== 'object') return typeof t === 'string' && t ? [{ label: '', text: t }] : [];
  return Object.keys(LABELS).filter(k => t[k]).map(k => k === 'material' ? { label: LABELS[k], items: readMaterial(t[k]).flatMap((x, _i, l) => (l.length > 1 || !x.items.length ? [x.name, ...x.items] : x.items)) }
    : k === 'pytania' || k === 'klucz_pytan' ? { label: LABELS[k], items: String(t[k]).split(' | '), ...(k === 'klucz_pytan' ? { hidden: true } : {}) }
    : k === 'pytanie_kontrolne' && String(t[k]).includes(' | ') ? { label: LABELS[k], items: String(t[k]).split(' | ') }
    : k !== 'odsylacze_do_materialow' ? { label: LABELS[k], text: t[k] }
    : { label: LABELS[k], links: String(t[k]).split(' | ').map(x => x.split(' → ')).filter(x => x[0]).map(([label, target = '']) => {
      const web = /^https:\/\/[^\s]+$/.test(target.trim());
      return { label: label.trim(), href: web ? target.trim() : null, title: web ? target.trim() : fileTitle(target.trim()) };
    }) });
}

/** D-126: pozostałe szczegóły bloku z części osobnej. `collection` — strony w zbiorze aktów (źródła rozdzielone „; ”), `back`/`basis` — identyfikatory bloków,
 *  do których ten blok wraca i na których się opiera, `review` — pytania powtórkowe, `minutes` — czas egzaminacyjny, `modules` — moduły programu CFA. */
export function taskExtras(t) {
  const x = t && typeof t === 'object' ? t : {}, ids = s => String(s || '').split(/[,|]\s*/).map(v => v.trim()).filter(Boolean);
  return { collection: String(x.strony_zbioru || ''),
    back: ids(x.powroty), basis: ids(x.zaleznosci), review: String(x.pytania_powtorkowe || ''), minutes: Number(x.minuty_egzaminacyjne) || 0, weight: String(x.waga_na_egzaminie || ''), sources: readMaterial(x.material), modules: ids(x.lm_2027) };
}
