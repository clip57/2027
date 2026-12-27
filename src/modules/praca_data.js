// D-136: opis dnia pisania dla obu wyglądów — która praca i jakie etapy (z planu dnia, bez tematów prac).
import { thesisInfo } from '../core/resolver.js';

/** „Praca magisterska, Rozdział III; Rozdział IV”. @param {{ l: any[] }} x dzień z `thesisPlan()` @returns {string} */
export const stagesOf = x => `${thesisInfo().parts[x.l[0].sl.thesis].short}, ${[...new Set(x.l.map(q => q.desc))].join('; ')}`;
