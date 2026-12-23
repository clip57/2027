// D-130 („Horyzont”, etap 4): przejście między modułami — stare niebo rozsuwa się od linii horyzontu, a wykres nowego widoku wschodzi od dołu.
// Zwykły element `aria-hidden` z jednorazową animacją CSS: niczego nie opóźnia (nowy widok jest już pod spodem), nie przyjmuje dotyku, znika po 700 ms.
// Bez ruchu: przy ograniczeniu ruchu w systemie, ustawieniu „Ruch: spokojny”, w tle i w stylu „Poprzedni”.
import { h } from './dom.js';
import { isHoryzont } from './prefs.js';
import { reduced } from './motion.js';

export const CURTAIN_MS = 700;
let live = null;

/** Kurtyna w barwach nieba, które właśnie było na ekranie. Zwraca element albo null, gdy ruch jest wyłączony. */
export function curtain() {
  live?.remove(); live = null;
  if (!isHoryzont() || reduced() || document.hidden) return null;
  const el = h('div', { class: 'hz-curtain', 'aria-hidden': 'true' }, h('i', {}), h('i', {})), now = getComputedStyle(document.documentElement);
  for (const k of ['--n0', '--n1', '--n2', '--n3']) el.style.setProperty(k, now.getPropertyValue(k));
  document.body.append(el); live = el;
  setTimeout(() => { el.remove(); if (live === el) live = null; }, CURTAIN_MS);
  return el;
}
