// D-126 („Horyzont”, etap 2): punkty dnia (core/calc/day-points.js) i odczyt bloków nauki (core/calc/block-read.js) na wszystkich dniach i blokach planu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SRC, mpwBloki } from '../../src/core/data.js';
import { resolveDay, PLAN_START, PLAN_END } from '../../src/core/resolver.js';
import { addDays } from '../../src/core/dates.js';
import { corePlan } from '../../src/core/plan-split.js';
import { KIND_DOMAIN, dayPoints, elapsed, pointAt, pointNow } from '../../src/core/calc/day-points.js';
import { modeText, rangeCount, readBlock, shortRead } from '../../src/core/calc/block-read.js';

const days = []; for (let d = PLAN_START; d <= PLAN_END; d = addDays(d, 1)) days.push(d);

test('punkty dnia: każdy slot ma rodzaj i dziedzinę, godziny i nazwy bez zmian, na wszystkich dniach planu', () => {
  for (const d of days) {
    const r = resolveDay(d), P = dayPoints(r);
    assert.equal(P.length, r.slots.length, d);
    P.forEach((p, i) => { const s = r.slots[i]; assert.equal(p.id, s.id); assert.equal(p.from, s.from); assert.equal(p.to, s.to); assert.ok(p.m1 > p.m0, `${d} ${p.from}–${p.to}`); assert.ok(KIND_DOMAIN[p.kind] && p.domain, `${d} ${p.title}`); assert.ok(p.name, `${d} ${p.from}: bez nazwy`); });
  }
});

test('punkty dnia: każdy blok nauki dnia trafia do dokładnie jednego punktu (poza blokami w godzinach zdarzenia, D-116)', () => {
  let n = 0;
  for (const d of days) {
    const r = resolveDay(d), own = dayPoints(r).flatMap(p => p.bs.map(b => b.id)), all = [...r.mpw.blocks, ...r.cfa.blocks].map(b => b.id);
    assert.equal(new Set(own).size, own.length, `${d}: blok w dwóch punktach`);
    const lost = all.filter(id => !own.includes(id));
    for (const id of lost) assert.ok(r.slots.some(s => (s.desc || '').includes('kolizja')), `${d}: blok ${id} bez punktu`);
    n += own.length;
  }
  assert.ok(n > 700, `bloki w punktach: ${n}`);
});

test('punkt trwający: w ciągu dnia, po północy (sen poprzedniej nocy) i ułamek czasu', () => {
  const d = '2027-01-12', P = dayPoints(resolveDay(d)), m = 16 * 60 + 52, p = P[pointAt(P, m)];
  assert.equal(p.kind, 'mpw'); assert.equal(p.b.data, d); assert.equal(p.from, '16:40'); assert.ok(Math.abs(elapsed(p, m) - 12 / 53) < 1e-9);
  const n = pointNow(d, P, 180); assert.equal(n.kind, 'sleep'); assert.equal(n.night, true); assert.ok(n.m0 < 0 && n.to === P[0].from);
  assert.equal(pointNow(d, P, m), p); assert.equal(pointAt(P, 60), -1);
});

const plans = [['mpw', corePlan('mpw', SRC.mpw).D.bloki, mpwBloki], ['cfa', corePlan('cfa', SRC.cfa).D.bloki, SRC.cfa.D.bloki]];
test('odczyt bloku: wszystkie bloki obu planów, wyłącznie z pól obecnych w pakiecie, zgodnie z liczbą stron i pytań w planie', () => {
  for (const [id, core, full] of plans) core.forEach((b, i) => {
    const o = readBlock(b), f = full[i], where = `${id} ${b.nr}: ${b.do_przeczytania}`;
    assert.ok(o.rows.length || o.pool?.length, where); assert.ok(shortRead(b, o), where); assert.ok(modeText(b), where);
    if (f.tryb === 'LEKTURA' && Number(f.liczba_stron)) assert.equal(o.pages, Number(f.liczba_stron), `strony — ${where}`);
    if (id === 'cfa' && b.tryb === 'PYTANIA') assert.equal(o.questions, Number(f.nowe_pytania) + Number(f.liczba_powtorkowych || 0), `pytania — ${where}`);
    // nic nie ginie: każda liczba z planu jest w odczycie
    const got = JSON.stringify(o), nums = String(b.do_przeczytania).replace(/ \(\d+ s\.\)/g, '').match(/\d+/g) || [];
    for (const n of nums) assert.ok(got.includes(n), `brak „${n}” — ${where}`);
  });
});

test('odczyt bloku: kod, nazwa aktu, strony, zakres, pula zadań, LES i klucz', () => {
  const m = plans[0][1], c = plans[1][1], law = readBlock(m[104]);
  assert.deepEqual(law.rows[0], { code: 'A04', what: 'Ustawa o rachunkowości', pages: [['PDF', '32–37, 39–40, 148–149']], n: 10, scope: ['art. 19–25 i przepisy o usługowym prowadzeniu', 'art. 26–27'] });
  assert.deepEqual(readBlock(m[60]).rows[0].pages, [['druk', '157–168'], ['PDF', '158–169']]);
  const pool = readBlock(m[8]).pool; assert.deepEqual(pool[0].tests[0], { k: 'A', nr: '50, 98', n: 2 }); assert.deepEqual(pool[0].scope, ['Sobczyk 9–26, przykłady']);
  assert.deepEqual(readBlock(c[139]).rows[0].les, [{ r: 'R44', n: 4 }, { r: 'R59', n: 5 }, { r: 'R79', n: 5 }]);
  const q = readBlock(c[2]); assert.equal(q.rows[0].tasks, '1–10'); assert.equal(q.rows[0].key, '53'); assert.equal(q.questions, 10);
  assert.equal(shortRead(m[104]), 'A04, PDF 32–37, 39–40, 148–149'); assert.equal(rangeCount('32–37, 39–40, 148–149'), 10);
});
