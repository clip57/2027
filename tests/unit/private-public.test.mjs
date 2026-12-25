// D-135: publiczne dane nie zawierają treści o zdrowiu ani wartości zależnych od masy ciała; uzupełnienie pakietu prywatnego.
// Zdania przeniesione do pakietu rozpoznajemy po skrótach SHA-256 — bez ich treści w repozytorium (D-035).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { mergeSupplement, isPrivatePack, isPrivateSupplement, packStatus, markersIn } from '../../src/core/private.js';
import { preview, apply } from '../../src/core/sync/bundle.js';
import { Store } from '../../src/core/storage/store.js';
import { MemoryAdapter } from '../../src/core/storage/adapter-memory.js';
import { SRC } from '../../src/core/data.js';
import { PLAN_START } from '../../src/core/resolver.js';

const DIR = new URL('../../src/data/', import.meta.url);
const rekomp = JSON.parse(fs.readFileSync(new URL('rekomp.json', DIR), 'utf8'));
const MOVED = new Set([
  '0e87b80ac58e1480', '15d9d6d7229b9759', '33d93bfa8bb35185', '3c81f2d1a7e1f6b4', '4378fa35ae7d7e3d', '451543a041be80e8',
  '456dc03fea1d9b98', '47c21f2f03496d70', '499de16b0200d0c7', '50702a09e3cec101', '51d561e23ab415c2', '5b0e793ae1dfc7e3',
  '5d9b3a5bcc76bb8c', '5e90cbbf976081e6', '63ed3aceb2bf6e05', '76e735b1c2cd7533', '7974c5a4903267c2', '903d8c36b4b9adeb',
  '90bbf74f54053e30', '950ce6b2cc9dc90a', '95515a12a2981eca', 'c4b714899867c8db', 'ca7b69d6e9888863', 'cafa2fab87c70320',
  'cd0f55286c42273d', 'e051d90a610b1b13', 'e54eb316690f861e', 'f9ebbed0c4efd68d',
]);
const strings = function* (v) { if (typeof v === 'string') yield v; else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* strings(x); };
const digest = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
// Ogólne wzorce: wyniki badań, wartości na kilogram masy w tabelach, tempo w kg, obwody z ułamkiem, data zdarzenia sprzed planu
const GENERAL = [/\bAST\b|\bALT\b|\bCK\b/, / · (?:\d+,\d+) g\/kg/, /\d,\d+ kg\/tydz/, /\b(?:łydka|talia|pas|udo|biceps|biodra|klatka|szyja)\b[^.]{0,12}\d+(?:,\d)? ?cm/i,
  /leczeni\w+ witamin|udokumentowany deficyt|więzadł|\(\p{L}+ 20(?:1\d|2[0-5]), /u];

test('publiczne dane: bez zdań przeniesionych do pakietu prywatnego i bez wzorców danych o zdrowiu', () => {
  assert.ok(MOVED.size > 20);
  for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json'))) {
    const plan = /^(cfa|mpw)/.test(f);   // materiały do egzaminów — tekst bez danych użytkownika; same skróty zdań
    for (const s of strings(JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8')))) {
      for (const x of s.replace(/\{private:\d+\}/g, ' ').split(/(?<=[.!?])\s+/)) assert.ok(!MOVED.has(digest(x.replace(/\s+/g, ' ').trim())), `${f}: zdanie z pakietu prywatnego wróciło do danych publicznych`);
      if (!plan) for (const r of GENERAL) assert.ok(!r.test(s), `${f}: wzorzec danych o zdrowiu ${r}`);
    }
  }
});

const T = n => `[DANE TESTOWE] fragment ${n}`, markers = markersIn(rekomp);
const pack = upTo => ({ format: '2027-private', schema: 1, created: '2026-11-23', plan: { start: PLAN_START }, sections: [
  { id: 'rek-s1', title: T('s1'), blocks: [{ type: 'p', text: T('s1') }] }, { id: 'rek-s21', title: T('s21'), blocks: [] },
  { id: 'mp-why', title: T('mp'), blocks: markersIn(SRC.mealprep).map(n => ({ type: 'p', text: T(n), marker: n })) },
  { id: 'rek-priv', title: T('rek'), blocks: markers.filter(n => n <= upTo).map(n => ({ type: 'p', text: T(n), marker: n })) }] });
const sup = { format: '2027-private-supplement', schema: 1, created: '2026-12-25', sections: [{ id: 'rek-priv', title: T('rek'), blocks: markers.filter(n => n > 30).map(n => ({ type: 'p', text: T(n), marker: n })) }] };
const M = { start: PLAN_START, markers: { 'rek-priv': markers, 'mp-why': markersIn(SRC.mealprep) } };

test('uzupełnienie pakietu: osobny format, komplet fragmentów, ponowny import niczego nie dodaje', async () => {
  assert.equal(isPrivatePack(sup), false, 'wcześniejsza wersja aplikacji nie może wziąć uzupełnienia za cały pakiet');
  assert.equal(isPrivateSupplement(sup), true);
  assert.equal(markers.length, rekomp.private_fragments);
  assert.equal(packStatus(pack(30), M).ok, false);
  const s = await new Store(new MemoryAdapter()).open();
  const none = await preview(s, sup);
  assert.equal(none.ok, false); assert.match(none.errors[0], /najpierw zaimportuj/);
  await s.record('private.pack', { pack: pack(30) });
  const pv = await preview(s, sup);
  assert.deepEqual([pv.ok, pv.kind, pv.fresh.length], [true, 'private-supplement', 1]);
  await apply(s, pv);
  const st = packStatus(s.state.privatePack, M);
  assert.deepEqual([st.ok, st.current, st.created], [true, true, '2026-11-23']);
  assert.equal(s.state.privatePack.sections[0].blocks[0].text, T('s1'), 'reszta pakietu bez zmian');
  assert.equal((await preview(s, sup)).fresh.length, 0);
});

test('uzupełnienie: błędna sekcja albo brak sekcji w pakiecie — odmowa, pakiet nietknięty', () => {
  const p = pack(30), copy = structuredClone(p);
  assert.throws(() => mergeSupplement(p, { ...sup, sections: [{ id: 'rek-priv', blocks: [{ text: 'x' }] }] }), /niepoprawna sekcja/);
  assert.throws(() => mergeSupplement(p, { ...sup, sections: [{ ...sup.sections[0], id: 'obca' }] }), /brak sekcji obca/);
  mergeSupplement(p, sup);
  assert.deepEqual(p, copy);
});
