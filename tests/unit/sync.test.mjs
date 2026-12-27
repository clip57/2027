import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../../src/core/storage/store.js';
import { MemoryAdapter } from '../../src/core/storage/adapter-memory.js';
import { exportBundle, preview, apply } from '../../src/core/sync/bundle.js';
import { cfaProgressEvents, cfaErrorLogEvents, parseCsv } from '../../src/core/migrate/cfa.js';
import { SRC } from '../../src/core/data.js';
import { sha256 } from '../../src/core/hash.js';
import { CFA_PLAN_VERSION } from '../../src/core/storage/validate.js';

const open = async () => new Store(new MemoryAdapter()).open();
const roundTrip = o => JSON.parse(JSON.stringify(o));

test('iPhone ↔ Mac: wymiana plików scala dane obu urządzeń', async () => {
  const phone = await open(), mac = await open();
  await phone.record('cfa.done', { block: 1, done: true, plan: CFA_PLAN_VERSION });
  await mac.record('cfa.done', { block: 2, done: true, plan: CFA_PLAN_VERSION });
  await apply(mac, await preview(mac, roundTrip(await exportBundle(phone))));
  await apply(phone, await preview(phone, roundTrip(await exportBundle(mac))));
  assert.deepEqual([...phone.state.cfaDone].sort(), [1, 2]);
  assert.deepEqual([...mac.state.cfaDone].sort(), [1, 2]);
  assert.equal(phone.allEvents().length, mac.allEvents().length);
});

test('import idempotentny: ten sam plik drugi raz nic nie dodaje', async () => {
  const a = await open(), b = await open();
  await a.record('setting', { key: 'shopDay', value: 6 });
  const f = roundTrip(await exportBundle(a));
  assert.equal(await apply(b, await preview(b, f)), 1);
  const pv = await preview(b, f);
  assert.equal(pv.fresh.length, 0);
  assert.equal(await apply(b, pv), 0);
});

test('konflikt: ta sama pozycja zmieniona na obu urządzeniach — wygrywa późniejsza, deterministycznie', async () => {
  const a = await open(), b = await open();
  await a.record('train.set', { date: '2026-09-22', ex: 'ex.wt.1', set: 1, done: true, kg: 100 });
  await new Promise(r => setTimeout(r, 5));
  await b.record('train.set', { date: '2026-09-22', ex: 'ex.wt.1', set: 1, done: true, kg: 110 });
  const pvA = await preview(a, roundTrip(await exportBundle(b)));
  assert.equal(pvA.conflicts.length, 1);
  assert.equal(pvA.conflicts[0].winner, 'plik');
  await apply(a, pvA);
  await apply(b, await preview(b, roundTrip(await exportBundle(a))));
  assert.equal(a.state.train['2026-09-22|ex.wt.1|1'].kg, 110);
  assert.equal(b.state.train['2026-09-22|ex.wt.1|1'].kg, 110);
  assert.equal(a.state.superseded.length, 1, 'przegrana wersja zachowana');
});

test('plik zmieniony ręcznie lub uszkodzony jest odrzucany (suma kontrolna)', async () => {
  const a = await open(), b = await open();
  await a.record('cfa.done', { block: 1, done: true, plan: CFA_PLAN_VERSION });
  const f = roundTrip(await exportBundle(a));
  f.events[0].d.block = 2;
  const pv = await preview(b, f);
  assert.equal(pv.ok, false);
  assert.match(pv.errors.join(), /Suma kontrolna/);
  await assert.rejects(() => apply(b, pv));
});

test('nierozpoznany plik — jasny komunikat', async () => {
  const pv = await preview(await open(), { foo: 1 });
  assert.equal(pv.ok, false);
  assert.match(pv.errors[0], /Nie rozpoznano pliku/);
});

test('import tworzy kopię zapasową stanu sprzed importu', async () => {
  const a = await open(), b = await open();
  await b.record('cfa.done', { block: 9, done: true, plan: CFA_PLAN_VERSION });
  await a.record('cfa.done', { block: 1, done: true, plan: CFA_PLAN_VERSION });
  await apply(b, await preview(b, roundTrip(await exportBundle(a))));
  const backups = await b.adapter.getBackups();
  assert.equal(backups.length, 1);
  assert.equal(backups[0].events.length, 1);
});

test('CFA v3: postep-nauki.json i error-log.csv (średniki, cudzysłowy, BOM)', async () => {
  const s = await open();
  // R2: plik postępu bieżącego planu (plan CFA 2027, D-116) — numery spoza planu pominięte
  const ev = cfaProgressEvents({ wersja: SRC.cfa.D.version, zapis: '2026-11-22T10:00:00.000Z', wykonane: [1, 2, 3, 999] });
  assert.equal(ev.length, 3);
  const csv = '\ufeffegzamin;data;temat_zrodlo;rodzaj_bledu;prawidlowa_regula\n"CFA";"2026-09-22";"QM; TVM";"pośpiech";"PV = FV/(1+r)^n, ""dokładnie"""\n';
  assert.deepEqual(parseCsv(csv)[1], ['CFA', '2026-09-22', 'QM; TVM', 'pośpiech', 'PV = FV/(1+r)^n, "dokładnie"']);
  const errs = await cfaErrorLogEvents(csv, sha256);
  assert.equal(await s.appendMany([...ev, ...errs], 'test'), 4);
  assert.equal(s.state.cfaErrors[0].temat, 'QM; TVM');
  assert.equal(await s.appendMany([...cfaProgressEvents({ wersja: SRC.cfa.D.version, zapis: '2026-11-22T10:00:00.000Z', wykonane: [1, 2, 3] })], 'test'), 0, 'idempotentne');
});

test('R2 (audyt 23.10.2026), D-116, D-123, D-132, D-136: postep-nauki.json z innego planu CFA (V3, V44, plany D-116, D-123 i D-132) zablokowany, bez wersji — z ostrzeżeniem', async () => {
  const { cfaProgressPlan, cfaProgressNotice } = await import('../../src/core/migrate/cfa.js');
  const D = SRC.cfa.D, s = await open();
  // inna wersja planu (np. V3 z D-101 — numeracja bloków niezgodna z planem 2027)
  const v3 = { wersja: 'CFA_20261013_326_CUR265_P31_A12_M0610_V3', zapis: '2026-10-14T20:00:00.000Z', wykonane: [1, 2, 3] };
  assert.equal(cfaProgressPlan(v3).status, 'foreign');
  assert.throws(() => cfaProgressEvents(v3), /z planu „CFA_20261013_326_CUR265_P31_A12_M0610_V3”/);
  let pv = await preview(s, v3);
  assert.equal(pv.ok, false);
  assert.match(pv.errors.join(' '), /import zablokowany/);
  // plik bez wersji zapisany przed powstaniem bieżącego planu, bez daty, z numerami spoza planu
  for (const o of [{ zapis: '2026-11-10T10:00:00.000Z', wykonane: [1] }, { wykonane: [1] }, { zapis: '2026-11-22T10:00:00.000Z', wykonane: [1] }, { zapis: '2026-12-27T18:00:00.000Z', wykonane: [1, D.bloki.length + 1] }]) {
    assert.equal(cfaProgressPlan(o).status, 'foreign', JSON.stringify(o));
    assert.equal((await preview(s, o)).ok, false);
  }
  // bieżący plan — bez ostrzeżenia; opis bloków do oznaczenia
  pv = await preview(s, { wersja: D.version, zapis: '2026-12-27T18:00:00.000Z', wykonane: [1, 2] });
  assert.equal(pv.ok, true);
  assert.equal(pv.notice.level, 'info');
  assert.match(pv.notice.text, /Bloki do oznaczenia: 2 — od nr 1 \(27\.12 B\) do nr 2 \(27\.12 C\)/);
  // plik bez wersji z okresu bieżącego planu (od 27.12 — D-136) — dozwolony z ostrzeżeniem
  pv = await preview(s, { zapis: '2026-12-27T18:00:00.000Z', wykonane: [1, 2] });
  assert.deepEqual([pv.ok, pv.notice.level, pv.fresh.length], [true, 'warn', 2]);
  assert.match(pv.notice.text, /bez oznaczenia wersji planu/);
  // D-116: plan CFA 2027 nie ma poprzedniej wersji — postęp z V44 (D-103) to inny plan, import zablokowany
  assert.equal(D.previousVersion, null);
  const v44 = { wersja: 'CFA_20261016_SCHWESER2026_V44_FINAL', zapis: '2026-10-30T12:00:00.000Z', wykonane: [1, 2] };
  assert.equal(cfaProgressPlan(v44).status, 'foreign');
  assert.equal((await preview(s, v44)).ok, false);
  assert.match(cfaProgressNotice(v44).text, /import zablokowany/);
  // D-123: postęp z planu D-116 (451 bloków) — inny plan
  const d116 = { wersja: 'CFA_L1_2027_451_20261120', zapis: '2026-12-10T12:00:00.000Z', wykonane: [1, 2] };
  assert.equal(cfaProgressPlan(d116).status, 'foreign');
  assert.equal((await preview(s, d116)).ok, false);
  // D-132: postęp z planu D-123 (396 bloków) — inny plan, także plik bez wersji zapisany przed 25.12
  const d123 = { wersja: 'CFA_L1_2027_396_20261219', zapis: '2026-12-23T12:00:00.000Z', wykonane: [1, 2] };
  assert.equal(cfaProgressPlan(d123).status, 'foreign');
  assert.equal(cfaProgressPlan({ zapis: d123.zapis, wykonane: [1] }).status, 'foreign');
  // D-136: postęp z planu D-132/D-133 (te same 374 bloki, inne daty i kolejność) — inny plan
  const d132 = { wersja: 'CFA_L1_2027_374_20261225', zapis: '2026-12-26T12:00:00.000Z', wykonane: [1, 2] };
  assert.equal(cfaProgressPlan(d132).status, 'foreign');
  assert.equal(cfaProgressPlan({ zapis: d132.zapis, wykonane: [1] }).status, 'foreign');
});
