// Pielęgnacja (D-094): walidacja typów `care.def` / `care.done`, stan, reguły harmonogramu i import planu.
// Wyłącznie dane syntetyczne („[DANE TESTOWE]”) — plan użytkownika nie trafia do repozytorium (D-035).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../../src/core/storage/store.js';
import { MemoryAdapter } from '../../src/core/storage/adapter-memory.js';
import { validateEvent, classifyEvent } from '../../src/core/storage/validate.js';
import { careModel, stepsFor, progress, byPora, slotProgress, ruleText, productUse, weekGrid, upcomingChanges, isCarePlan, careDefsFromPlan } from '../../src/core/calc/care.js';
import { preview, apply } from '../../src/core/sync/bundle.js';

const PLAN = {
  format: '2027-care', schema: 1,
  products: [
    { id: 'p.a', name: '[DANE TESTOWE] Produkt A', area: 'twarz', status: 'uzywany' },
    { id: 'p.b', name: '[DANE TESTOWE] Produkt B', area: 'wlosy', status: 'zapas' },
    { id: 'p.c', name: '[DANE TESTOWE] Produkt C', area: 'cialo' },
  ],
  steps: [
    { id: 's.r1', pora: 'rano', group: 'Twarz', order: 1, text: 'Mycie', product: 'p.a', slot: 'slot.0700' },
    { id: 's.r2', pora: 'rano', group: 'Twarz', order: 2, text: 'Krem', warn: 'Odczekaj', wait: 10, slot: 'slot.0700' },
    { id: 's.d1', pora: 'dzien', group: 'Twarz', order: 1, text: 'Doraźnie', asNeeded: true },
    { id: 's.w1', pora: 'wieczor', group: 'Włosy', order: 1, text: 'Szampon PN i PT', product: 'p.b', days: [1, 5], until: '2026-12-06', slot: 'slot.2035' },
    { id: 's.w2', pora: 'wieczor', group: 'Włosy', order: 1, text: 'Szampon PN', product: 'p.b', days: [1], from: '2026-12-07', slot: 'slot.2035' },
    { id: 's.w3', pora: 'wieczor', group: 'Ciało', order: 2, text: 'Niedziela i środa', product: 'p.c', days: [3, 7] },
  ],
};

test('care.def i care.done: walidacja treści i zgodność koperty', () => {
  const ev = (t, d) => ({ id: `${t}:x`, hlc: '1790000000000:0000:dtest', dev: 'dtest', t, d, v: 1 });
  assert.equal(validateEvent(ev('care.def', { id: 's.1', kind: 'step', data: { text: 'x' } })), null);
  assert.equal(validateEvent(ev('care.def', { id: 's.1', kind: 'step', data: {}, deleted: true })), null);
  assert.ok(validateEvent(ev('care.def', { id: 's.1', kind: 'inne', data: {} })));
  assert.ok(validateEvent(ev('care.def', { id: 's 1', kind: 'step', data: {} })), 'identyfikator bez spacji');
  assert.equal(validateEvent(ev('care.done', { date: '2026-11-30', step: 's.1', done: true })), null);
  assert.ok(validateEvent(ev('care.done', { date: '2026-13-05', step: 's.1', done: true })));
  assert.equal(classifyEvent(ev('care.done', { date: '2026-11-30', step: 's.1', done: false })), 'ok');
});

test('Store: definicje (ostatnia zmiana wygrywa, usunięcie) i odhaczenia w stanie', async () => {
  const s = await new Store(new MemoryAdapter()).open();
  assert.deepEqual([s.state.careDefs, s.state.careDone], [[], {}]);
  await s.record('care.def', { id: 's.1', kind: 'step', data: { pora: 'rano', text: 'A' } });
  await s.record('care.def', { id: 's.1', kind: 'step', data: { pora: 'rano', text: 'B' } });
  await s.record('care.def', { id: 's.2', kind: 'step', data: { pora: 'rano', text: 'C' } });
  await s.record('care.done', { date: '2026-11-30', step: 's.1', done: true });
  assert.deepEqual(s.state.careDefs.map(d => [d.id, d.text]), [['s.1', 'B'], ['s.2', 'C']]);
  assert.equal(s.state.careDone['2026-11-30|s.1'], true);
  await s.record('care.def', { id: 's.2', kind: 'step', data: {}, deleted: true });
  await s.record('care.done', { date: '2026-11-30', step: 's.1', done: false });
  assert.deepEqual(s.state.careDefs.map(d => d.id), ['s.1']);
  assert.equal(s.state.careDone['2026-11-30|s.1'], false);
});

test('reguły: dni tygodnia, okres od–do, doraźne poza postępem, pory i grupy, sloty planu dnia', () => {
  const m = careModel(careDefsFromPlan(PLAN).map(d => ({ ...d.data, id: d.id, kind: d.kind })));
  assert.deepEqual(m.steps.map(s => s.id), ['s.r1', 's.r2', 's.d1', 's.w1', 's.w2', 's.w3']);
  const ids = d => stepsFor(m, d).map(s => s.id);
  assert.deepEqual(ids('2026-11-30'), ['s.r1', 's.r2', 's.d1', 's.w1']);          // pn, szampon do 11.10
  assert.deepEqual(ids('2026-12-04'), ['s.r1', 's.r2', 's.d1', 's.w1']);          // pt
  assert.deepEqual(ids('2026-12-11'), ['s.r1', 's.r2', 's.d1']);                  // pt po 11.10 — bez szamponu
  assert.deepEqual(ids('2026-12-07'), ['s.r1', 's.r2', 's.d1', 's.w2']);          // pn od 12.10
  assert.deepEqual(ids('2026-12-02'), ['s.r1', 's.r2', 's.d1', 's.w3']);          // śr
  assert.deepEqual(ids('2026-12-06'), ['s.r1', 's.r2', 's.d1', 's.w3']);          // nd
  const done = { '2026-11-30|s.r1': true, '2026-11-30|s.d1': true, '2026-11-30|s.w1': false };
  assert.deepEqual(progress(stepsFor(m, '2026-11-30'), done, '2026-11-30'), { done: 1, total: 3 });
  assert.deepEqual(byPora(stepsFor(m, '2026-12-02')).map(p => [p.id, p.groups.map(g => g.name)]), [['rano', ['Twarz']], ['dzien', ['Twarz']], ['wieczor', ['Ciało']]]);
  assert.deepEqual(slotProgress(m, done, '2026-11-30'), { 'slot.0700': { done: 1, total: 2 }, 'slot.2035': { done: 0, total: 1 } });
  assert.deepEqual(m.steps.map(ruleText), ['codziennie', 'codziennie', 'doraźnie', 'PN, PT · do 06.12', 'PN · od 07.12', 'ŚR, ND']);
  assert.deepEqual(productUse(m, 'p.b').map(u => u.rule), ['PN, PT · do 06.12', 'PN · od 07.12']);
});

test('tydzień i zapowiedź zmian w planie', () => {
  const m = careModel(careDefsFromPlan(PLAN).map(d => ({ ...d.data, id: d.id, kind: d.kind })));
  const w = weekGrid(m, { '2026-11-30|s.r1': true }, '2026-11-30');
  assert.deepEqual(w.map(d => d.date), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.deepEqual(w.map(d => d.total), [3, 2, 3, 2, 3, 2, 3]);
  assert.equal(w[0].done, 1);
  assert.deepEqual(w.map(d => d.special.map(s => s.id)), [['s.w1'], [], ['s.w3'], [], ['s.w1'], [], ['s.w3']]);
  assert.deepEqual(upcomingChanges(m, '2026-11-26').map(x => [x.date, x.step.id, x.kind]), [['2026-12-07', 's.w1', 'koniec'], ['2026-12-07', 's.w2', 'start']]);
  assert.deepEqual(upcomingChanges(m, '2026-12-15'), []);
});

test('import planu (format 2027-care): podgląd, zapis, ponowny import bez zmian, zmieniona definicja = nowa wersja', async () => {
  assert.ok(isCarePlan(PLAN) && !isCarePlan({ format: '2027-care' }));
  const s = await new Store(new MemoryAdapter()).open();
  const pv = await preview(s, PLAN);
  assert.deepEqual([pv.ok, pv.kind, pv.fresh.length, pv.byType['care.def']], [true, 'care', 9, 9]);
  await apply(s, pv);
  assert.equal(careModel(s.state.careDefs).steps.length, 6);
  assert.equal((await preview(s, PLAN)).fresh.length, 0, 'ten sam plik — nic nowego');
  const changed = structuredClone(PLAN); changed.products[0].status = 'skonczony';
  const pv2 = await preview(s, changed);
  assert.deepEqual([pv2.fresh.length, pv2.conflicts.length, pv2.conflicts[0].winner], [1, 1, 'plik']);
  await apply(s, pv2);
  assert.equal(careModel(s.state.careDefs).product['p.a'].status, 'skonczony');
});

test('B9 (audyt 23.10.2026): sloty do przypięcia kroku — każdy raz, dni z kalendarza planu (bez „(sobota)” dla slotów czwartkowych)', async () => {
  const { SRC } = await import('../../src/core/data.js');
  const { templateFor, PLAN_START, PLAN_END } = await import('../../src/core/resolver.js');
  const { range } = await import('../../src/core/dates.js');
  const { slotOptions } = await import('../../src/core/calc/care.js');
  const defs = [...SRC.dayTemplate.slots, ...Object.values(SRC.dayTemplate.variants).flatMap(v => v.slots), SRC.dayTemplate.mTraining.home, SRC.dayTemplate.mTraining.wash];
  const o = slotOptions([...range(PLAN_START, PLAN_END)], templateFor, defs);
  const label = id => o.find(x => x[0] === id)?.[1];
  assert.equal(new Set(o.map(x => x[0])).size, o.length, 'bez powtórzeń');
  assert.ok(!o.some(x => /sobota/.test(x[1])), 'żaden slot nie jest opisany „sobota”');
  for (const s of SRC.dayTemplate.slots) assert.ok(label(s.id), `slot szablonu ${s.id} na liście`);
  assert.equal(label('slot.0700'), '07:00 · Pobudka', 'slot codzienny bez opisu dni');
  assert.equal(label('slot.1745z'), undefined, 'D-121: zakupy 17:45 (22.10 i 29.10) sprzed startu planu — poza listą');
  assert.match(label('slot.1530j'), /\(czw, 07\.01–03\.06\)$/, 'D-116: wariant czwartek_st do ostatniego czwartku planu MPW; D-136: i w czwartek 03.06 z blokami pisania 16:00–18:53');
  assert.match(label('slot.2015n'), /\(nd, /);
  assert.match(label('slot.1905b'), /\(czw, 31\.12\)$/, 'dni wariantu z kalendarza: 31.12 bez zakupów (D-109; 24.12 — dzień bez treningu i sauny, D-121)');
  assert.equal(label('slot.1940c'), undefined, 'slot nieużywany w planie (wariant czwartek_k) — poza listą wyboru');
  assert.ok(!o.some(x => /\.\d+$/.test(x[0].split('.').slice(2).join('.'))), 'części przyciętych slotów („slot.1745.1”) jako ten sam slot');
});

test('D-111: krok przypięty do slotu innego wariantu dnia — znacznik w slocie tego dnia o tej porze (niedziele świąteczne bez basenu)', async () => {
  const { SRC } = await import('../../src/core/data.js');
  const { resolveDay } = await import('../../src/core/resolver.js');
  const { placeSlotProgress, slotDefs } = await import('../../src/core/calc/care.js');
  const defs = slotDefs(SRC.dayTemplate);
  const ids = d => resolveDay(d).slots.map(s => s.id);
  // niedziela z basenem: slot wariantu jest w planie — bez zmian
  assert.ok(ids('2026-12-20').includes('slot.2015n'));
  assert.deepEqual(placeSlotProgress({ 'slot.2015n': { done: 1, total: 2 } }, resolveDay('2026-12-20').slots, defs), { 'slot.2015n': { done: 1, total: 2 } });
  // 27.12 i 28.03 (święta, D-096): bez wariantu „basen” — krok trafia do zwykłego slotu 20:15 i sumuje się z jego krokami
  for (const d of ['2026-12-27']) {
    assert.ok(!ids(d).includes('slot.2015n') && ids(d).includes('slot.2015'), `${d}: zwykły slot 20:15`);
    assert.deepEqual(placeSlotProgress({ 'slot.2015n': { done: 0, total: 1 }, 'slot.2015': { done: 1, total: 1 } }, resolveDay(d).slots, defs), { 'slot.2015': { done: 1, total: 2 } });
  }
  // D-138: od 28.12 niedziela bez basenu ma mycie o 20:25 pod identyfikatorem slotu niedzielnego — kroki trafiają wprost; druga część poranka do wyboru w edycji
  for (const d of ['2027-01-24', '2027-03-28']) assert.equal(resolveDay(d).slots.find(s => s.id === 'slot.2015n')?.from, '20:25', d);
  assert.ok(defs.some(s => s.id === 'slot.0752') && ids('2026-12-28').includes('slot.0752') && !ids('2026-12-27').includes('slot.0752'));
  // godzina bez slotu, który ją obejmuje — ostatni wcześniejszy; slot spoza definicji — bez znacznika
  const day = [{ id: 'a', from: '07:00', to: '08:00' }, { id: 'b', from: '09:00', to: '10:00' }, { id: 'sen', from: '23:00', to: '07:00' }];
  const own = [{ id: 'x', from: '08:30' }, { id: 'y', from: '06:00' }, { id: 'z', from: '23:30' }];
  assert.deepEqual(placeSlotProgress({ x: { done: 0, total: 1 }, y: { done: 1, total: 1 }, z: { done: 0, total: 1 }, nieznany: { done: 0, total: 3 } }, day, own),
    { a: { done: 0, total: 1 }, sen: { done: 1, total: 2 } });
  assert.deepEqual(placeSlotProgress({ x: { done: 0, total: 1 } }, [], own), {}, 'dzień bez planu — bez znaczników');
});

test('D-139: import planu jako całość — brakujące kroki kończą się wczoraj, powrót do wcześniejszej wersji działa', async () => {
  const s = await new Store(new MemoryAdapter()).open(), day = '2026-12-05', def = id => s.state.careDefs.find(d => d.id === id);
  await apply(s, await preview(s, PLAN, day)); await s.record('care.done', { date: '2026-12-04', step: 's.r2', done: true });
  const B = { ...PLAN, products: PLAN.products.filter(p => p.id !== 'p.c'), steps: PLAN.steps.filter(x => !['s.r2', 's.w2'].includes(x.id)).map(x => (x.id === 's.r1' ? { ...x, text: 'Mycie 2' } : x)) };
  const pv = await preview(s, B, day);
  assert.deepEqual(pv.care, { added: 0, changed: 1, ended: ['Krem'], dropped: ['Szampon PN'], finished: ['[DANE TESTOWE] Produkt C'] });
  await apply(s, pv);
  assert.equal(def('s.r2').until, '2026-12-04'); assert.equal(def('s.w2'), undefined); assert.equal(def('p.c').status, 'skonczony'); assert.equal(def('s.r1').text, 'Mycie 2');
  const m = careModel(s.state.careDefs);
  assert.ok(stepsFor(m, '2026-12-04').some(x => x.id === 's.r2') && s.state.careDone['2026-12-04|s.r2'], 'historia zostaje');
  assert.ok(!stepsFor(m, day).some(x => x.id === 's.r2'));
  assert.equal((await preview(s, B, '2026-12-09')).fresh.length, 0, 'ten sam plik później — nic nowego');
  for (const [plan, text] of [[PLAN, 'Mycie'], [B, 'Mycie 2'], [PLAN, 'Mycie']]) {
    await apply(s, await preview(s, plan, day)); assert.equal(def('s.r1').text, text); assert.equal((await preview(s, plan, day)).fresh.length, 0);
  }
  assert.equal(def('s.r2').until, undefined); assert.ok(def('s.w2')); assert.equal(def('p.c').status, undefined);
  await s.record('care.def', { id: 's.r1', kind: 'step', data: {}, deleted: true });
  await apply(s, await preview(s, PLAN, day)); assert.equal(def('s.r1').text, 'Mycie', 'krok usunięty ręcznie wraca z pliku');
  assert.deepEqual((await preview(s, { ...PLAN, products: [] }, day)).care.finished, [], 'pusta lista w pliku niczego nie kończy');
});

test('D-139: ten sam import na dwóch urządzeniach — te same identyfikatory, bez dubli po synchronizacji', async () => {
  const a = await new Store(new MemoryAdapter()).open(), b = await new Store(new MemoryAdapter()).open(), day = '2026-12-05';
  await apply(a, await preview(a, PLAN, day)); await b.appendMany(a.allEvents());
  const B = { ...PLAN, steps: PLAN.steps.slice(1) };
  for (const s of [a, b]) { await apply(s, await preview(s, B, day)); await apply(s, await preview(s, PLAN, day)); }
  assert.deepEqual(a.allEvents().map(e => e.id).sort(), b.allEvents().map(e => e.id).sort());
});
