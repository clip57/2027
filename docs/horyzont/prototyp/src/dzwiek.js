// Dwa krótkie dźwięki z WebAudio: sygnał minutnika i odpowiedź na odhaczenie. Bez plików, działa offline.
let ac = null;
const ton = (f, od, ile, gl) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + od; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gl, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + ile); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + ile + .02); };
// Przeglądarka oddaje dźwięk dopiero po dotknięciu, więc `gotowy()` wołamy przy starcie minutnika
export function gotowy() { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return false; try { ac ||= new A(); if (ac.state === 'suspended') ac.resume(); return true; } catch { return false; } }
export const sygnal = () => gotowy() && [[659, 0], [880, .17], [1175, .34]].forEach(([f, t]) => ton(f, t, .42, .16));
export const stuk = () => gotowy() && (ton(1320, 0, .07, .07), ton(1980, .035, .09, .045));
