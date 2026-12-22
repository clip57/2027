// Parametry ćwiczenia z planu: wiersz źródłowy (`raw`) niesie też zakres ruchu i progresję.
import { SRC } from '#app/core/data.js';
import { MUSCLE_PL } from '#app/ui/bodymap.js';
import muscles from '#app/data/muscles.json' with { type: 'json' };
export const T = SRC.training;
export const spec = e => (e.raw ? { reps: e.raw[2], rir: e.raw[3], rest: e.raw[4], range: e.raw[5], prog: e.raw[6] } : { reps: e.reps, rir: e.rir, rest: e.rest });
export const uwaga = e => (e.note_html ? e.note_html.replace(/<[^>]+>/g, '') : '');
export const info = n => T.info[n] || {};
const MI = muscles.exercises;
export const miesnie = n => { const m = MI[n]; return m ? { primary: m.primary, secondary: m.secondary, pl: m.primary.map(x => MUSCLE_PL[x] || x), pl2: m.secondary.map(x => MUSCLE_PL[x] || x) } : null; };
export const naCzas = e => / s/.test(spec(e).reps);
// Bez ciężaru: ćwiczenia z masą ciała i izometria
const BEZ = new Set(['rcrunch', 'crunch', 'iso', 'iso-side', 'iso-knee']);
export const bezKg = e => BEZ.has(info(e.name).v);
// Orientacyjne ciężary tylko do danych przykładowych (start z uwagi w planie, gdy jest)
const KG = { 'push-h': 45, 'push-d': 40, 'push-v': 17.5, 'pull-h': 45, 'pull-v': 40, 'row-bent': 40, chin: 25, fly: 10, rfly: 7.5, raise: 6, curl: 20, ext: 17.5, skull: 17.5, lpress: 70, hinge: 45, kext: 30, kflex: 32.5, plantar: 50, hipup: 60, step: 10, abd: 35 };
export const kgStart = e => (bezKg(e) ? 0 : +(uwaga(e).match(/~(\d+)/)?.[1] || 0) || KG[info(e.name).v] || 25);
