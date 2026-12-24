// D-126 („Horyzont”, etap 2): punkty dnia (core/calc/day-points.js) i odczyt bloków nauki (core/calc/block-read.js) na wszystkich dniach i blokach planu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SRC, mpwBloki } from '../../src/core/data.js';
import { resolveDay, PLAN_START, PLAN_END } from '../../src/core/resolver.js';
import { addDays } from '../../src/core/dates.js';
import { corePlan } from '../../src/core/plan-split.js';
import { KIND_DOMAIN, dayPoints, elapsed, pointAt, pointNow } from '../../src/core/calc/day-points.js';
import { modeText, rangeCount, readBlock, readMaterial, shortRead } from '../../src/core/calc/block-read.js';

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
    if (o.questions) assert.equal(`${o.questions}`, String(f.objetosc_zrodla).match(/^\d+/)[0], `pytania — ${where}`);
    // nic nie ginie: każda liczba z planu jest w odczycie
    const got = JSON.stringify(o), nums = String(b.do_przeczytania).replace(/ \(\d+ s\.\)/g, '').match(/\d+/g) || [];
    for (const n of nums) assert.ok(got.includes(n), `brak „${n}” — ${where}`);
  });
});

test('odczyt bloku (D-132): źródło i strony, kilka aktów w bloku, zadania Curriculum, bank LES, arkusze KNF, własne karty', () => {
  const m = plans[0][1], c = plans[1][1], by = Object.fromEntries([...m, ...c].map(b => [b.id, b])), of = id => readBlock(by[id]);
  assert.deepEqual(of('M001').rows, [{ what: 'Sobczyk', scope: [], pages: [['s.', '9–21']], n: 13 }]);
  assert.deepEqual(of('C001').rows, [{ what: 'Schweser, książka 1: Quantitative Methods, Economics, Corporate Finance', scope: [], pages: [['s.', '18–25']], n: 8 }]);
  assert.deepEqual(of('C207').rows, [{ what: 'Curriculum 2027, tom 8: Alternative Investments', scope: ['Learning Module 2'], pages: [['s.', '53–60']], n: 8 }]);
  assert.deepEqual(of('M252').rows.map(r => [r.what, r.pages[0][1], r.n]), [['Nadzór finansowy', '59–66', 8], ['Nadzór kapitałowy', '46, 48', 2]]);
  const k = of('C038'); assert.deepEqual([k.rows.length, k.rows[0].code, k.rows[0].tasks, k.rows[0].of, k.questions, k.unit], [3, 'R3', '1–3', '6', 13, 'zada']);
  assert.deepEqual(of('C248').rows[0].les, [{ r: 'R44', n: 4 }, { r: 'R59', n: 5 }, { r: 'R79', n: 5 }]);
  const p = of('M028'); assert.deepEqual([p.pool[0].tests[0], p.pool[0].tests.length, p.questions], [{ k: '27.03.2022', nr: '21, 47, 69, 71', n: 4 }, 4, 17]);
  assert.deepEqual(of('M285').rows.map(r => r.what), ['Własne karty', 'Ustawa o obrocie']);
  assert.deepEqual([of('M274').questions, of('C158').unit], [0, 'kazus'], 'arkusz KNF trwa trzy bloki — bez liczby pytań przy każdym');
  assert.equal(shortRead(by.M252), 's. 59–66 | s. 46, 48'); assert.equal(rangeCount('32–37, 39–40, 148–149'), 10);
});

test('„Co czytasz” (D-132): każdy blok lektury ma źródła zgodne z wierszami odczytu, a przy nich strony z zakresem — tekst planu bez strat', () => {
  const flat = t => String(t).replace(/[\s.;:]/g, '');
  for (const [, , full] of plans) for (const b of full.filter(x => x.tryb === 'LEKTURA')) {
    const M = readMaterial(b.material);
    assert.equal(flat(M.map(x => x.name + x.items.join('')).join('')), flat(b.material), b.id);
    assert.equal(M.length, readBlock(b).rows.length, `${b.id}: ${b.material}`);
  }
  assert.deepEqual(readMaterial('Ustawa A: s. 1–5 (art. 1–2); s. 7 (art. 3). Ustawa B: s. 9 (art. 4).'), [{ name: 'Ustawa A', items: ['s. 1–5 (art. 1–2)', 's. 7 (art. 3)'] }, { name: 'Ustawa B', items: ['s. 9 (art. 4)'] }]);
  assert.deepEqual(readMaterial(''), []);
});
