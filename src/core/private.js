// Pakiet prywatny (D-035): treści wrażliwe spoza repozytorium, importowane z pliku.
// Treść jest wyłącznie tekstem (bez HTML) — renderowana przez textContent, więc nie może wstrzyknąć kodu.
import { sha256 } from './hash.js';

export const isPrivatePack = o => !!o && o.format === '2027-private' && Array.isArray(o.sections);

export async function privatePackEvent(o, store) {
  for (const s of o.sections) {
    if (typeof s.id !== 'string' || typeof s.title !== 'string' || !Array.isArray(s.blocks)) throw new Error('Pakiet prywatny: niepoprawna sekcja');
  }
  const h = (await sha256(JSON.stringify(o))).slice(0, 16);
  return { ...store.makeEvent('private.pack', { pack: o }), id: `private:${h}` };
}

// D-135: uzupełnienie pakietu — osobny plik z brakującymi fragmentami. Osobny format, żeby wcześniejsza wersja aplikacji go nie rozpoznała
// i nie zastąpiła nim całego pakietu. Wynik: jeden pełny pakiet (ten sam typ zdarzenia); fragment o tym samym znaczniku jest zastępowany.
export const isPrivateSupplement = o => !!o && o.format === '2027-private-supplement' && Array.isArray(o.sections);

export function mergeSupplement(pack, sup) {
  if (!pack) throw new Error('Uzupełnienie dokłada fragmenty do pakietu prywatnego — najpierw zaimportuj plik 2027-prywatne.json');
  const by = new Map(sup.sections.map(s => [s.id, s]));
  for (const s of sup.sections) {
    if (!Array.isArray(s.blocks) || !s.blocks.length || s.blocks.some(b => !Number.isInteger(b?.marker) || typeof b.text !== 'string')) throw new Error('Uzupełnienie pakietu: niepoprawna sekcja');
    if (!pack.sections.some(x => x.id === s.id)) throw new Error(`Uzupełnienie pakietu: brak sekcji ${s.id} w zaimportowanym pakiecie`);
  }
  return { ...pack, sections: pack.sections.map(s => {
    const add = by.get(s.id)?.blocks; if (!add) return s;
    const own = new Set(add.map(b => b.marker));
    return { ...s, blocks: [...s.blocks.filter(b => !own.has(b.marker)), ...add].sort((a, b) => (a.marker ?? 0) - (b.marker ?? 0)) };
  }) };
}

// Zgodność zaimportowanego pakietu z bieżącą wersją aplikacji i planu (D-091): wszystkie znaczniki {private:N} z danych
// Rekompozycji i Meal Prep mają swój fragment, sekcje s1 i s21 są obecne, metadane `plan.start` = start planu.
// Tylko odczyt — nic nie zmienia; stary pakiet działa dalej, a Diagnostyka podpowiada aktualizację.
const REQUIRED = ['rek-s1', 'rek-s21', 'mp-why', 'rek-priv'];
export const markersIn = obj => [...new Set([...JSON.stringify(obj).matchAll(/\{private:(\d+)\}/g)].map(m => Number(m[1])))].sort((a, b) => a - b);

export function packStatus(pack, { start, markers }) {
  if (!pack) return { imported: false };
  const by = Object.fromEntries((pack.sections || []).map(s => [s.id, s]));
  const missingSections = REQUIRED.filter(id => !by[id]);
  const missing = Object.fromEntries(Object.entries(markers).map(([id, want]) => {
    const have = new Set((by[id]?.blocks || []).map(b => b.marker));
    return [id, want.filter(m => !have.has(m))];
  }).filter(([, list]) => list.length));
  return { imported: true, created: pack.created || null, planStart: pack.plan?.start || null,
    current: pack.plan?.start === start, missingSections, missing, ok: !missingSections.length && !Object.keys(missing).length };
}
