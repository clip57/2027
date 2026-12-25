// Diagnostyka spójności danych (I8, audyt 25.09.2026): tylko odczyt, nic nie zmienia w dzienniku. Wynik = lista kontroli
// { id, level: 'ok' | 'info' | 'warn', title, detail, href } — widok w module Dane, test w tests/unit/diagnostics.test.mjs.
import { stockInfo, allItems } from './inventory.js';
import { SRC } from '../data.js';
import { addDays, listDate, longDate, shortDate } from '../dates.js';
import { PLAN_START, TRAIN_START } from '../resolver.js';
import { packStatus, markersIn } from '../private.js';
import rekomp from '../../data/rekomp.json' with { type: 'json' };
import { careModel } from './care.js';

const STALE_DAYS = 14;

/** @param {any} state @param {{ today?: string, custom?: any[], quarantined?: number, health?: any, cloud?: any }} [o] */
export function diagnose(state, { today, custom = [], quarantined = 0, health = null, cloud = null } = {}) {
  const out = [];
  const push = (id, level, title, detail = '', href = null) => out.push({ id, level, title, detail, href });
  if (health && !health.ok) push('storage', 'warn', 'Zapis niedostępny', health.error || 'Baza danych nie działa — zmiany nie są zapisywane.');

  // Zapasy: braki wg planu (stan 0 i niepokryte zużycie — K1: stan nie schodzi poniżej zera) i dawno nieaktualizowane pozycje
  const items = [...allItems(), ...custom].filter(it => it.tracked !== false);
  const short = [], stale = [], unknown = [];
  const since = addDays(today, -STALE_DAYS);
  for (const it of items) {
    const si = stockInfo(state.inv, it.id, today);
    if (si == null) { unknown.push(it.name); continue; }
    if (si.shortSince) short.push(`${it.name} (od ${shortDate(si.shortSince)})`);
    const last = [...(state.inv.counts[it.id] || []), ...(state.inv.moves[it.id] || [])].reduce((m, x) => (x.date > m ? x.date : m), '');
    if (last && last < since) stale.push(it.name);
  }
  push('short', short.length ? 'warn' : 'ok', short.length ? `Braki wg planu: ${short.length}` : 'Brak braków wg planu',
    short.length ? `${short.slice(0, 6).join(', ')}${short.length > 6 ? '…' : ''} — kup albo wpisz rzeczywisty stan w Zapasach.` : '', short.length ? '#/zapasy?s=CRITICAL' : null);
  push('stale', stale.length ? 'info' : 'ok', stale.length ? `Bez inwentaryzacji i zakupów od ponad ${STALE_DAYS} dni: ${stale.length}` : `Stany aktualizowane w ostatnich ${STALE_DAYS} dniach`,
    stale.length ? `${stale.slice(0, 6).join(', ')}${stale.length > 6 ? '…' : ''} — prognoza liczona z planu może się rozjechać z rzeczywistością; sprawdź stan.` : '', stale.length ? '#/zapasy' : null);
  if (unknown.length) push('unknown', 'info', `Pozycje bez stanu: ${unknown.length}`, 'Bez inwentaryzacji nie ma prognozy ani listy zakupów dla tych pozycji.', '#/zapasy');

  // CFA: bloki odhaczone z datą w przyszłości (np. pomyłka przy odhaczaniu harmonogramu)
  const future = SRC.cfa.D.bloki.filter(b => b.data > today && state.cfaDone.has(b.nr));
  push('cfa-future', future.length ? 'warn' : 'ok', future.length ? `Bloki CFA odhaczone z przyszłą datą: ${future.length}` : 'Brak bloków CFA odhaczonych „na zapas”',
    future.length ? future.slice(0, 5).map(b => `nr ${b.nr} (${listDate(b.data)})`).join(', ') : '', future.length ? `#/cfa?v=dzien&d=${future[0].data}` : null);
  // MPW (D-095): to samo dla planu MPW
  const mFuture = SRC.mpw.D.bloki.filter(b => b.data > today && state.mpwDone?.has(b.nr));
  push('mpw-future', mFuture.length ? 'warn' : 'ok', mFuture.length ? `Bloki MPW odhaczone z przyszłą datą: ${mFuture.length}` : 'Brak bloków MPW odhaczonych „na zapas”',
    mFuture.length ? mFuture.slice(0, 5).map(b => `nr ${b.nr} (${listDate(b.data)})`).join(', ') : '', mFuture.length ? `#/mpw?v=dzien&d=${mFuture[0].data}` : null);

  // Dziennik: kwarantanna i zdarzenia z nowszej wersji
  // `quarantined` — wpisy nieodzyskane (R1: także wiersze z chmury, których ta wersja nie przyjmuje); odzyskane wpisy nie są liczone
  push('quarantine', quarantined ? 'warn' : 'ok', quarantined ? `W kwarantannie: ${quarantined} wpisów` : 'Kwarantanna pusta',
    quarantined ? 'Wpisy uszkodzone albo zapisane przez nowszą wersję aplikacji (odłożone przy otwarciu bazy lub pobrane z chmury; surowa kopia zachowana). Po aktualizacji aplikacji rozpoznane wpisy wracają automatycznie przy uruchomieniu.' : '');
  const up = state.unprocessed?.count || 0;
  push('future', up ? 'warn' : 'ok', up ? `Zdarzenia z nowszej wersji aplikacji: ${up}` : 'Wszystkie zdarzenia rozpoznane',
    up ? `Zachowane, ale pomijane w obliczeniach (${Object.keys(state.unprocessed.types).join(', ')}). Zaktualizuj aplikację.` : '');

  // Start treningów (D-088, D-100): serie i czasy treningu sprzed startu treningów (`phases.trainStart`) zostają w dzienniku, poza statystykami
  const pre = Object.values(state.train || {}).filter(s => s.date < TRAIN_START).length
    + Object.keys(state.trainSessions || {}).filter(d => d < TRAIN_START).length
    + Object.keys(state.trainDetails || {}).filter(d => d < TRAIN_START).length;   // D-106: szczegóły sesji
  if (pre) push('pre-start', 'info', `Wpisy treningowe sprzed startu planu: ${pre}`, `Zachowane w dzienniku i w synchronizacji; statystyki i historia liczone od ${longDate(TRAIN_START)} (D-088, D-100).`);

  // Pakiet prywatny (D-091): czy pasuje do danych aplikacji (znaczniki) i do bieżącej wersji planu
  const pk = packStatus(state.privatePack, { start: PLAN_START, markers: { 'rek-priv': /** @type {any} */ (rekomp).markers ?? markersIn(rekomp), 'mp-why': markersIn(SRC.mealprep) } });
  if (!pk.imported) push('private', 'info', 'Pakiet prywatny nie jest zaimportowany', 'Część treści Rekompozycji i Meal Prep jest ukryta — zaimportuj plik 2027-prywatne.json w tym module.');
  else if (!pk.ok) push('private', 'warn', 'Pakiet prywatny nie pasuje do danych aplikacji',
    [pk.missingSections.length && `brak sekcji: ${pk.missingSections.join(', ')}`, ...Object.entries(pk.missing).map(([id, l]) => `${id}: brak fragmentów ${l.join(', ')}`)]
      .filter(Boolean).join('; ') + '. Zaimportuj w tym module plik uzupełnienia (2027-prywatne-uzupelnienie.json) albo pakiet wygenerowany ponownie ze źródeł.', '#/rekompozycja');
  else if (!pk.current) push('private', 'info', `Pakiet prywatny z wcześniejszej wersji planu${pk.created ? ` (utworzony ${pk.created})` : ''}`,
    `Treść jest kompletna, ale pakiet nie ma oznaczenia planu od ${longDate(PLAN_START)}. Zaktualizuj go: python3 tools/extract/private_pack_lib.py <stary.json> <nowy.json>, potem zaimportuj nowy plik (zastąpi poprzedni).`);
  else push('private', 'ok', `Pakiet prywatny aktualny (plan od ${longDate(pk.planStart)})`);

  // Pielęgnacja (D-094): plan z danych użytkownika — kroki wskazujące produkt, którego nie ma (np. usunięty)
  const cm = careModel(state.careDefs || []);
  if (!cm.empty) {
    const orphan = cm.steps.filter(x => x.product && !cm.product[x.product]);
    push('care', orphan.length ? 'warn' : 'ok', orphan.length ? `Pielęgnacja: kroki bez istniejącego produktu: ${orphan.length}` : `Plan pielęgnacji: ${cm.steps.length} kroków, ${cm.products.length} produktów`,
      orphan.length ? `${orphan.slice(0, 4).map(x => x.text).join(', ')} — wybierz produkt w edycji kroku.` : '', orphan.length ? '#/pielegnacja?v=plan' : null);
  }

  // Chmura: zmiany czekające na wysłanie ponad dobę
  if (cloud?.config) {
    const old = cloud.lastSync && Date.now() - Date.parse(cloud.lastSync) > 24 * 3600e3;
    const lvl = cloud.pending && (old || !cloud.lastSync) ? 'warn' : 'ok';
    push('cloud', lvl, lvl === 'warn' ? `Chmura: ${cloud.pending} zmian czeka na wysłanie` : 'Chmura: synchronizacja na bieżąco',
      lvl === 'warn' ? `Ostatnia synchronizacja: ${cloud.lastSync ? new Date(cloud.lastSync).toLocaleString('pl-PL') : 'jeszcze nie'}. Użyj „Synchronizuj teraz”.` : '');
  }
  return out;
}
