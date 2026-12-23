// D-128: „Realizacja, 14 dni” (src/core/calc/realization.js) — okno od 14 dni wstecz do wczoraj, procent bez zaokrąglania w górę.
import test from 'node:test';
import assert from 'node:assert/strict';
import { realization } from '../../src/core/calc/realization.js';
import { addDays } from '../../src/core/dates.js';

const TODAY = '2027-01-20', at = (ago, n = 1) => Array.from({ length: n }, (_, i) => ({ data: addDays(TODAY, -ago), nr: `${ago}/${i}` }));

test('D-128: początek planu — bez bloków przed dziś nie ma procentu', () => {
  assert.deepEqual(realization([...at(0, 4), ...at(-1, 4)], () => true, TODAY), { planned: 0, done: 0, pct: null });
});
test('D-128: okno bez bloków (przerwa dłuższa niż 14 dni) — bloki sprzed okna się nie liczą', () => {
  assert.deepEqual(realization([...at(15, 6), ...at(-3, 2)], () => false, TODAY), { planned: 0, done: 0, pct: null });
});
test('D-128: wszystko wykonane — 100%, dzisiejsze niewykonane nie obniżają wyniku', () => {
  assert.deepEqual(realization([...at(14, 3), ...at(1, 2), ...at(0, 5)], b => b.data < TODAY, TODAY), { planned: 5, done: 5, pct: 100 });
});
test('D-128: nic nie wykonane — 0%, nie brak wyniku', () => {
  assert.deepEqual(realization(at(2, 7), () => false, TODAY), { planned: 7, done: 0, pct: 0 });
});
test('D-128: dni bez bloków w oknie nie zmieniają wyniku', () => {
  assert.deepEqual(realization([...at(13, 1), ...at(2, 3)], b => b.nr !== '2/0', TODAY), { planned: 4, done: 3, pct: 75 });
});
test('D-128: 100% tylko przy komplecie — 99,6% to 99', () => {
  assert.deepEqual(realization(at(5, 250), b => b.nr !== '5/7', TODAY), { planned: 250, done: 249, pct: 99 });
});
