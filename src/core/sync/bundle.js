// Synchronizacja wariant A (D-033): plik 2027-sync.json w iCloud Drive.
// Ten sam plik jest kopią zapasową. Import: walidacja -> podgląd -> kopia -> scalenie (idempotentne).
import { classifyEvent, SCHEMA } from '../storage/validate.js';
import { lwwKey } from '../storage/store.js';
import { migrateZapasyV31, isZapasyV31 } from '../migrate/zapasy-v31.js';
import { isPrivatePack, isPrivateSupplement, mergeSupplement, privatePackEvent } from '../private.js';
import { sha256 } from '../hash.js';
import { cfaProgressEvents, cfaProgressNotice } from '../migrate/cfa.js';
import { isCarePlan, careDefsFromPlan } from '../calc/care.js';
import { validPrivateDose, PRIVATE_DOSES_KEY } from '../resolver.js';
export { sha256 };

export const FORMAT = '2027-sync';
export const PRIVATE_DOSES_FORMAT = '2027-private-doses';   // D-121: dawki z prywatnego pliku użytkownika

const canonical = events => JSON.stringify([...events].sort((a, b) => (a.id < b.id ? -1 : 1)));

export async function exportBundle(store) {
  const events = store.allEvents();
  return { format: FORMAT, schema: SCHEMA, exportedAt: new Date().toISOString(), device: store.device,
    count: events.length, sha256: await sha256(canonical(events)), events };
}

// Rozpoznaje plik: synchronizacja 2027, stara kopia ZAPASY v31 albo pakiet prywatny (D-035).
export async function preview(store, obj) {
  const errors = [];
  let kind, events = [], notice = null;
  if (obj && obj.format === FORMAT) {
    kind = 'sync';
    if (!Array.isArray(obj.events)) errors.push('Plik nie zawiera listy zdarzeń');
    else {
      if (obj.count !== obj.events.length) errors.push(`Niezgodna liczba zdarzeń (${obj.count} ≠ ${obj.events.length})`);
      if (obj.sha256 !== await sha256(canonical(obj.events))) errors.push('Suma kontrolna się nie zgadza — plik jest uszkodzony lub zmieniony');
      events = obj.events;
    }
  } else if (isZapasyV31(obj)) {
    kind = 'zapasy-v31';
    try { events = migrateZapasyV31(obj); } catch (e) { errors.push(e.message); }
  } else if (isPrivatePack(obj)) {
    kind = 'private';
    try { events = [await privatePackEvent(obj, store)]; } catch (e) { errors.push(e.message); }
  } else if (isPrivateSupplement(obj)) {
    kind = 'private-supplement';
    try { events = [await privatePackEvent(mergeSupplement(store.state?.privatePack, obj), store)]; } catch (e) { errors.push(e.message); }
  } else if (isCarePlan(obj)) {
    // Plan pielęgnacji (D-094): każda definicja kroku i produktu jako `care.def`. Identyfikator zdarzenia z treści — ponowny import
    // tego samego pliku niczego nie dodaje; zmieniona definicja = nowa wersja (wygrywa późniejsza zmiana).
    kind = 'care';
    for (const d of careDefsFromPlan(obj)) {
      const h = (await sha256(JSON.stringify(d))).slice(0, 16);
      events.push({ ...store.makeEvent('care.def', d), id: `care.def:${d.id}:${h}` });
    }
  } else if (obj && obj.format === PRIVATE_DOSES_FORMAT) {
    // D-121: dawki prywatne (np. leki) — plik użytkownika poza repozytorium; cała lista jako jedno ustawienie `supp.private` (LWW — nowszy
    // plik zastępuje poprzedni). Identyfikator z treści — ponowny import tego samego pliku niczego nie dodaje.
    kind = 'private-doses';
    const list = Array.isArray(obj.doses) ? obj.doses : null;
    const bad = list ? list.filter(d => !validPrivateDose(d)) : [];
    const ids = list ? list.map(d => d?.id) : [];
    if (!list || !list.length) errors.push('Plik nie zawiera listy dawek (`doses`)');
    else if (bad.length) errors.push(`Niepoprawne dawki: ${bad.length} (wymagane: id, time GG:MM, name, label; opcjonalnie from, until RRRR-MM-DD, weekdays 1–7, note)`);
    else if (new Set(ids).size !== ids.length) errors.push('Powtórzony identyfikator dawki (`id`)');
    else {
      const value = list.map(d => Object.fromEntries(['id', 'time', 'name', 'label', 'from', 'until', 'weekdays', 'note'].filter(k => d[k] != null).map(k => [k, d[k]])));
      const h = (await sha256(JSON.stringify(value))).slice(0, 16);
      events.push({ ...store.makeEvent('setting', { key: PRIVATE_DOSES_KEY, value }), id: `setting:${PRIVATE_DOSES_KEY}:${h}` });
    }
  } else if (obj && Array.isArray(obj.wykonane)) {
    // R2: plik postępu z innego planu CFA jest blokowany; z poprzedniej wersji — przeliczany; bez wersji — import z ostrzeżeniem
    kind = 'cfa-progress';
    notice = cfaProgressNotice(obj);
    if (notice.blocked) { errors.push(notice.text); notice = null; } else events = cfaProgressEvents(obj);
  } else {
    return { ok: false, kind: 'unknown', errors: ['Nie rozpoznano pliku. Obsługiwane: kopia 2027 (2027-sync.json), kopia ZAPASY v31, postęp CFA (postep-nauki.json), error log CFA (error-log.csv), pakiet prywatny, plan pielęgnacji, dawki prywatne.'] };
  }
  const pv = previewEvents(store, events, kind, errors);
  // Informacje o pliku (pola istniejące w formacie od początku — bez zmiany formatu)
  if (kind === 'sync') pv.file = { exportedAt: obj.exportedAt || null, device: obj.device || null, schema: obj.schema ?? null };
  if (notice) pv.notice = notice;
  return pv;
}

export function previewEvents(store, events, kind, errors = []) {
  const invalid = [], valid = [], future = { count: 0, types: {} };
  for (const e of events) {
    const c = classifyEvent(e);
    if (c === 'ok') valid.push(e);
    else if (c === 'future') { valid.push(e); future.count++; future.types[e.t] = (future.types[e.t] || 0) + 1; } // zachowane, nie blokują importu
    else invalid.push(`${e?.id ?? '?'}: ${c}`);
  }
  if (invalid.length) errors.push(`${invalid.length} uszkodzonych zdarzeń, np. ${invalid[0]}`);
  const fresh = valid.filter(e => !store.events.has(e.id));
  // Konflikt = nowe zdarzenie dotyczy rekordu, który lokalnie ma inną wersję.
  const latest = new Map();
  for (const x of store.allEvents()) { const k = lwwKey(x); if (k && (!latest.has(k) || latest.get(k).hlc < x.hlc)) latest.set(k, x); }
  const conflicts = [];
  for (const e of fresh) {
    const k = lwwKey(e), local = k && latest.get(k);
    if (local) conflicts.push({ key: k, winner: e.hlc > local.hlc ? 'plik' : 'lokalnie', local, incoming: e });
  }
  const byType = fresh.reduce((m, e) => ((m[e.t] = (m[e.t] || 0) + 1), m), {});
  return { ok: errors.length === 0, kind, errors, total: events.length, fresh, known: events.length - fresh.length, conflicts, byType,
    future: { count: fresh.filter(e => classifyEvent(e) === 'future').length, types: future.types } };
}

export async function apply(store, pv) {
  if (!pv.ok) throw new Error('Nie można zastosować importu z błędami');
  const n = await store.appendMany(pv.fresh, `przed importem (${pv.kind})`);
  await store.adapter.setMeta('lastImport', { at: new Date().toISOString(), kind: pv.kind, added: n, file: pv.file || null });
  return n;
}
