// Walidacja zdarzeń (schemat 1). Każde zdarzenie z pliku lub bazy przechodzi tę kontrolę;
// zdarzenia niepoprawne trafiają do kwarantanny zamiast psuć stan (D-008).
import { isValidDay } from '../dates.js';

export const SCHEMA = 1;
// Najwyższy dopuszczalny numer bloku CFA: 451 (D-116: plan CFA Level I 2027; wcześniej 432 — plan D-086; v3: 416, v5 z D-087: 421, v7 z D-090: 409 bloków).
// Limitu nie zmniejszamy — zdarzenia zapisane przy dłuższym planie nie mogą trafić do kwarantanny. Test: plan z cfa.json mieści się w limicie.
export const CFA_BLOCKS = 451;
// Wersja numeracji bloków CFA, do której należą odhaczenia (D-098: plan v13 liczony od zera, numery bloków nie są zgodne z v12).
// D-099: plan v14 zachowywał numerację v13 dla bloków 1–192 (te same bloki), więc wersja znacznika zostawała 13.
// D-101: plan CFA V3 (od 13.10, 326 bloków) ma nową numerację, a dni sprzed 12.10 są wykreślone z kalendarza — odhaczenia sprzed V3 (znacznik < 14) nie liczą się.
// D-103: plan CFA V44 (od 16.10, 313 bloków, SchweserNotes 2026) ma nową numerację bloków (1–313) — odhaczenia z V3 (znacznik 14) nie liczą się.
// D-116: nowy plan CFA Level I 2027 (od 20.11.2026, 451 bloków) — nowa numeracja, odhaczenia z V44 (znacznik 15) nie liczą się.
// D-123: nowy plan CFA Level I 2027 (od 19.12.2026, 396 bloków) — nowa numeracja, odhaczenia z planu D-116 (znacznik 16) nie liczą się.
// Nowe zdarzenia `cfa.done` niosą `plan`; zdarzenia bez pola (v12 i starsze) zostają w bazie i eksporcie, ale nie liczą się w stanie.
// D-132: plan CFA Level I 2027 w wersji 5 (od 25.12.2026, 374 bloki) — nowa numeracja, odhaczenia z planu D-123 (znacznik 17) nie liczą się.
// D-136: plan CFA w wersji 9 (od 27.12.2026, 374 bloki, inny układ) — odhaczenia z planu D-132 (znacznik 18) nie liczą się.
export const CFA_PLAN_VERSION = 19;
// Plan MPW (D-095): 354 bloki; limit z zapasem na aktualizacje planu (tak jak CFA — nie zmniejszamy). Test: plan z mpw.json mieści się w limicie.
export const MPW_BLOCKS = 400;
// D-123: wersja planu MPW w odhaczeniach `mpw.done` (jak `cfa.done` — D-098). Nowy plan MPW 2027 (od 20.12.2026, 394 bloki) ma inną treść pod tymi
// samymi numerami — liczą się tylko odhaczenia z `plan` ≥ 2; dawne (bez pola, plan v8) zostają w bazie i eksporcie, ale nie liczą się w stanie.
// D-132: plan MPW 2027 w wersji 5 (od 24.12.2026, 393 bloki) — jak wyżej: liczą się odhaczenia z `plan` ≥ 3.
// D-136: plan MPW w wersji 9 (od 27.12.2026, 393 bloki, inny układ) — liczą się odhaczenia z `plan` ≥ 4.
export const MPW_PLAN_VERSION = 4;
// Meal Prep: górna granica klucza kroku w zdarzeniu `prep.step` — bez zmian od Etapu 4 (R3, audyt 23.10.2026: klucze kart mieszczą się w niej zawsze —
// `prepKey` w mealprep.js; zmiana granicy rozjechałaby walidację między wersjami aplikacji)
export const PREP_IDX_LIMIT = 200;
const isStr = v => typeof v === 'string' && v.length > 0 && v.length < 5000;
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isId = v => isStr(v) && /^[A-Za-z0-9_.:\-|]{1,200}$/.test(v);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const plain = (v, depth = 0) => depth < 8 && (v === null || ['string', 'number', 'boolean'].includes(typeof v) ||
  (Array.isArray(v) && v.length < 10000 && v.every(x => plain(x, depth + 1))) ||
  (isObj(v) && Object.keys(v).length < 500 && Object.values(v).every(x => plain(x, depth + 1))));

const PAYLOAD = {
  'inv.count': d => isId(d.prod) && isNum(d.qty) && d.qty >= 0 && isValidDay(d.date),
  'inv.dayshift': d => isValidDay(d.date) && (d.dir === 1 || d.dir === -1),
  'inv.move': d => isId(d.prod) && isNum(d.qty) && d.qty !== 0 && isValidDay(d.date) && ['purchase', 'adjust'].includes(d.kind),
  'cat.upsert': d => isObj(d.item) && isId(d.item.id) && d.item.id.startsWith('custom_') && isStr(d.item.name) && isStr(d.item.unit) && plain(d.item),
  'cat.delete': d => isId(d.id) && d.id.startsWith('custom_'),
  'cfa.done': d => Number.isInteger(d.block) && d.block >= 1 && d.block <= CFA_BLOCKS && typeof d.done === 'boolean' && (d.plan == null || Number.isInteger(d.plan)),
  'cfa.err.put': d => isId(d.id) && isObj(d.data) && plain(d.data),
  'cfa.err.del': d => isId(d.id),
  // Plan MPW (D-095): postęp bloków i error log — ta sama postać co cfa.*, osobne typy
  'mpw.done': d => Number.isInteger(d.block) && d.block >= 1 && d.block <= MPW_BLOCKS && typeof d.done === 'boolean' && (d.plan == null || Number.isInteger(d.plan)),
  'mpw.err.put': d => isId(d.id) && isObj(d.data) && plain(d.data),
  'mpw.err.del': d => isId(d.id),
  'train.set': d => isValidDay(d.date) && isId(d.ex) && Number.isInteger(d.set) && d.set >= 1 && d.set <= 10 && typeof d.done === 'boolean' &&
    ['kg', 'reps', 'rir'].every(k => d[k] == null || isNum(d[k])) && (d.opt == null || typeof d.opt === 'boolean'),
  'setting': d => isId(d.key) && plain(d.value),
  'train.session': d => isValidDay(d.date) && ['minutes'].every(k => d[k] == null || (isNum(d[k]) && d[k] >= 0 && d[k] < 1440))
    && ['start', 'end'].every(k => d[k] == null || isStr(d[k])) && (d.note == null || typeof d.note === 'string'),
  // Szczegóły sesji (D-106): basen, rower, kolano, sauna, notatka — jeden dokument na dzień. Celowo tylko data i zwykły JSON:
  // nowsza wersja może dodać pole lub poszerzyć zakres, a starsza nie może wtedy odrzucać importu ani wierszy z chmury.
  // Pola i zakresy sprawdza formularz przed zapisem (fieldOk w core/trainlog.js); odczyt toleruje wartości nieznane.
  'train.detail': d => isValidDay(d.date) && plain(d),
  // Krok karty Meal Prep: klucz z `prepKey` (mealprep.js) — bloki 0–1: numer bloku × 100 + numer kroku; dalsze bloki: karta `<id>.b<blok>` i numer kroku
  'prep.step': d => isValidDay(d.date) && isId(d.card) && Number.isInteger(d.idx) && d.idx >= 0 && d.idx < PREP_IDX_LIMIT && typeof d.done === 'boolean',
  'prep.test': d => isId(d.id) && isValidDay(d.date) && typeof d.pass === 'boolean' && (d.value == null || isStr(d.value)),
  'private.pack': d => isObj(d.pack) && d.pack.format === '2027-private' && plain(d.pack),
  'archive': d => isId(d.kind) && plain(d.data),
  // Pielęgnacja (D-094): definicja kroku albo produktu (ostatnia zmiana wygrywa; `deleted` — usunięcie) i odhaczenie kroku w dniu.
  // Treść planu pochodzi wyłącznie z danych użytkownika (import pliku / edycja w aplikacji) — nie ma jej w repozytorium (D-035).
  'care.def': d => isId(d.id) && ['step', 'product'].includes(d.kind) && isObj(d.data) && plain(d.data) && (d.deleted == null || typeof d.deleted === 'boolean'),
  'care.done': d => isValidDay(d.date) && isId(d.step) && typeof d.done === 'boolean',
};
export const EVENT_TYPES = Object.keys(PAYLOAD);

// Koperta zdarzenia (wspólna dla wszystkich wersji aplikacji). Poprawna koperta + nieznany typ = zdarzenie
// z nowszej wersji: ZACHOWUJEMY je (nie kasujemy, nie przenosimy do kwarantanny), tylko nie przetwarzamy.
export function validateEnvelope(e) {
  if (!isObj(e)) return 'zdarzenie nie jest obiektem';
  if (!isId(e.id)) return 'brak lub błędne id';
  if (!isStr(e.hlc) || !/^\d{13}:\d{4}:[A-Za-z0-9_-]+$/.test(e.hlc)) return 'błędny znacznik czasu (hlc)';
  if (!isId(e.dev)) return 'brak identyfikatora urządzenia';
  if (typeof e.t !== 'string' || !/^[a-z][a-z0-9.]{0,40}$/.test(e.t)) return 'błędny typ zdarzenia';
  if (!isObj(e.d)) return 'niepoprawna treść zdarzenia';
  return null;
}
// Treść typu z nowszej wersji: wystarczy, że to czysty JSON (bez limitu głębokości typów znanych).
const jsonLike = (v, depth = 0) => depth < 64 && (v === null || ['string', 'number', 'boolean'].includes(typeof v) ||
  (Array.isArray(v) && v.every(x => jsonLike(x, depth + 1))) || (isObj(v) && Object.values(v).every(x => jsonLike(x, depth + 1))));
export const isKnownType = t => Object.prototype.hasOwnProperty.call(PAYLOAD, t);

// 'ok' — znany typ, poprawna treść; 'future' — poprawna koperta, typ z nowszej wersji; inaczej: opis błędu.
export function classifyEvent(e) {
  const env = validateEnvelope(e);
  if (env) return env;
  if (!isKnownType(e.t)) return jsonLike(e.d) ? 'future' : 'niepoprawna treść zdarzenia';
  return PAYLOAD[e.t](e.d) ? 'ok' : `niepoprawna treść zdarzenia ${e.t}`;
}

export function validateEvent(e) {
  if (!isObj(e)) return 'zdarzenie nie jest obiektem';
  if (!isId(e.id)) return 'brak lub błędne id';
  if (!isStr(e.hlc) || !/^\d{13}:\d{4}:[A-Za-z0-9_-]+$/.test(e.hlc)) return 'błędny znacznik czasu (hlc)';
  if (!isId(e.dev)) return 'brak identyfikatora urządzenia';
  if (!PAYLOAD[e.t]) return `nieznany typ zdarzenia: ${String(e.t).slice(0, 40)}`;
  if (!isObj(e.d) || !PAYLOAD[e.t](e.d)) return `niepoprawna treść zdarzenia ${e.t}`;
  return null;
}
