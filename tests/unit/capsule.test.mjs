// D-126: kapsuła „Dziś” — krótkie nazwy punktów planu dla każdego dnia planu; dodatkowe pola bloku (zbiór, powroty, podstawa) z plików planów.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shortName } from '../../src/ui/capsule.js';
import { dayPoints } from '../../src/core/calc/day-points.js';
import { PLAN_END, PLAN_START, resolveDay } from '../../src/core/resolver.js';
import { taskExtras } from '../../src/core/plan-split.js';
import { SRC } from '../../src/core/data.js';
import { addDays } from '../../src/core/dates.js';

test('D-126: każdy punkt każdego dnia planu ma krótką nazwę mieszczącą się w kapsule', () => {
  const names = new Map();
  for (let d = PLAN_START; d <= PLAN_END; d = addDays(d, 1)) for (const p of dayPoints(resolveDay(d))) { const n = shortName(p); if (!names.has(n)) names.set(n, `${d} ${p.from} ${p.title}`); }
  assert.ok(names.size > 20, 'za mało nazw — sprawdź dayPoints');
  for (const [n, where] of names) { assert.ok(typeof n === 'string' && n.trim() === n && n.length >= 2, `pusta nazwa: ${where}`); assert.ok([...n].length <= 12, `za długa „${n}”: ${where}`); assert.ok(!/\p{Extended_Pictographic}|undefined|null/u.test(n), n); }
  assert.ok(names.has('MPW Q') && names.has('CFA Y') && names.has('Trening') && names.has('Meal prep') && names.has('Sen') && names.has('Pisanie') && names.has('Egzamin'));
});

test('D-126: strony zbioru aktów, powroty i podstawa bloku pochodzą wprost z pól planu — nic nie ginie', () => {
  for (const t of SRC.mpw.D.bloki) {
    const x = taskExtras(t);
    assert.equal(x.collection, t.strony_zbioru || '', `blok ${t.nr}`);
    if (t.powroty) assert.equal(x.back.join(', '), t.powroty.split(/[,|]\s*/).map(v => v.trim()).filter(Boolean).join(', '), `blok ${t.nr}`);
    assert.equal(x.basis.length, (t.zaleznosci || '').split(/[,|]/).filter(v => v.trim()).length, `blok ${t.nr}`);
  }
  // D-133: plan v7 odsyła do osobnych plików aktów, bez stron zbioru; pole nadal obsługiwane, gdyby wróciło
  assert.equal(SRC.mpw.D.bloki.filter(t => t.strony_zbioru).length, 0);
  assert.equal(taskExtras({ strony_zbioru: '12–14' }).collection, '12–14');
  assert.deepEqual(taskExtras(null), { collection: '', back: [], basis: [], review: '', minutes: 0, weight: '', sources: [], modules: [] });
});
