// D-128 („Horyzont”, etap 3): realizacja planu nauki z ostatnich dni — bloki zaplanowane od `days` dni wstecz do wczoraj i ile z nich jest dziś odhaczonych
// (także z opóźnieniem). Blok z dzisiaj nie obniża wyniku. Zastępuje w „Horyzoncie” szacunek tempa, który zakłada równe dni; w stylu „Poprzedni” zostaje tempo.
// Bez DOM — testy w tests/unit/realization.test.mjs.
import { addDays } from '../dates.js';

/**
 * @param {{ data: string }[]} blocks @param {(b: any) => boolean} isDone @param {string} today @param {number} [days]
 * @returns {{ planned: number, done: number, pct: number | null }} pct — pełne procenty w dół (99,6% to 99); null, gdy w oknie nie było bloków
 */
export function realization(blocks, isDone, today, days = 14) {
  const from = addDays(today, -days), list = blocks.filter(b => b.data >= from && b.data < today), done = list.filter(isDone).length;
  return { planned: list.length, done, pct: list.length ? Math.floor(done * 100 / list.length) : null };
}
