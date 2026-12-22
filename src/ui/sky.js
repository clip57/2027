// D-125 („Horyzont”): niebo nad Warszawą i położenie światła na horyzoncie. Czysta geometria (bez sieci i bez lokalizacji urządzenia):
// wysokość słońca z daty i minuty doby, barwy nieba z wysokości słońca, `light()` — ułamek dnia, w którym stoi źródło światła („teraz”).
// Używane tylko w wyglądzie „Horyzont” (tokeny: tokens.css, reguły: horyzont.css); w obecnym wyglądzie nic nie liczy.
const RAD = Math.PI / 180, LAT = 52.23, LON = 21.01;   // Warszawa

// Czas letni w Polsce: od ostatniej niedzieli marca do ostatniej niedzieli października (granica dnia — jak daty planu)
const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return new Date(d.getTime() - d.getUTCDay() * 864e5).toISOString().slice(0, 10); };
export const isSummer = date => { const y = Number(date.slice(0, 4)); return date >= lastSunday(y, 2) && date < lastSunday(y, 9); };
const dayOfYear = date => Math.round((Date.parse(`${date}T00:00Z`) - Date.parse(`${date.slice(0, 4)}-01-01T00:00Z`)) / 864e5) + 1;

// Wysokość słońca nad horyzontem (stopnie) dla daty i minuty doby czasu urzędowego; równanie czasu i deklinacja — przybliżenie do ok. 0,5°
export function sunAlt(date, min) {
  const n = dayOfYear(date), b = 2 * Math.PI * (n - 81) / 364;
  const eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dec = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365) * RAD;
  const hour = (min - (isSummer(date) ? 60 : 0) + 4 * (LON - 15) + eq - 720) / 4 * RAD, lat = LAT * RAD;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour)) / RAD;
}
// Wschód i zachód (minuty doby): środek tarczy 0,833° pod horyzontem (refrakcja i promień słońca)
export function sunTimes(date) {
  const noon = isSummer(date) ? 780 : 720;
  const find = (a, b, rising) => { for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if ((sunAlt(date, c) > -.833) === rising) b = c; else a = c; } return Math.round((a + b) / 2); };
  return { rise: find(120, noon, true), set: find(noon, 1430, false) };
}

// Barwy nieba od zenitu do horyzontu dla wysokości słońca: noc, zmierzch astronomiczny, zmierzch, wschód/zachód, ranek, dzień (OKLab przez CSS)
/** @typedef {[number, string, string, string, string]} Stop */
/** @type {Stop[]} */
const STOPS = [[-18, '#02030d', '#060a26', '#0f1650', '#232a7d'], [-11, '#04061c', '#11145a', '#4b1f94', '#b02a86'], [-6, '#070b38', '#2a1c8c', '#b8248a', '#ff6a3a'],
  [-.8, '#0b1766', '#4a2bbd', '#ea3d72', '#ffa62c'], [6, '#041d74', '#1150c2', '#4a90ea', '#ffcf86'], [17, '#002e88', '#0a57c8', '#3a90ea', '#b9e0ff']];
// Ta sama skala w jasnym motywie: pastele tych samych pór (ciemny tekst na niebie)
/** @type {Stop[]} */
const PALE = [[-18, '#e8eaf8', '#d8dbf6', '#c0c5f2', '#9fa6ec'], [-11, '#e8e6f8', '#d9d2f7', '#ddbdef', '#ea9fd0'], [-6, '#e8e8f9', '#dcd3f8', '#f5c0dc', '#ffab8c'],
  [-.8, '#e9edfb', '#e2dafa', '#fbbfca', '#ffc06c'], [6, '#e5effd', '#cbe0fb', '#aed1f9', '#ffdb98'], [17, '#deedfe', '#bddbfc', '#99c9f9', '#d3ecff']];
export const mix = (a, b, k) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
export function skyColors(alt, pale = false) {
  const S = pale ? PALE : STOPS, a = Math.max(S[0][0], Math.min(S[S.length - 1][0], alt));
  let i = 0; while (i < S.length - 2 && a > S[i + 1][0]) i++;
  const k = (a - S[i][0]) / (S[i + 1][0] - S[i][0]);
  return /** @type {const} */ ([1, 2, 3, 4]).map(j => mix(S[i][j], S[i + 1][j], k));
}

// D-126 (linia dnia): barwy nieba dla kolejnych chwil od–do (minuty doby) — pas dnia, sylwetka, wstęga planu
export const skyRange = (date, a, b, n) => Array.from({ length: n + 1 }, (_, k) => skyColors(sunAlt(date, Math.round(a + (b - a) * k / n))));
// Barwa pisma na niebie (biel albo czerń) — wyższy kontrast z barwą tła
const lin = v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const lumOf = c => [1, 3, 5].reduce((s, i, j) => s + lin(parseInt(c.slice(i, i + 2), 16)) * [.2126, .7152, .0722][j], 0);
export const inkOn = c => { const l = lumOf(c); return 1.05 / (l + .05) > (l + .05) / .05 ? '#ffffff' : '#000000'; };

// Położenie światła na horyzoncie: 06:00 przy lewej krawędzi, północ przy prawej (tak jak czas na wszystkich ekranach); noc przed 06:00 — przy lewej
export const light = min => Math.round(Math.max(.04, Math.min(.96, (min - 360) / 1080)) * 1000) / 1000;

// Zmienne na <html>: --hf (światło), --n0…--n3 i --m0…--m3 (niebo dla „Dziś” w ciemnym i jasnym motywie). Wywoływane przy przerysowaniu i co 30 s razem z zegarem widoku.
export function paintSky(root, date, min) {
  root.style.setProperty('--hf', String(light(min)));
  const alt = sunAlt(date, min);
  skyColors(alt).forEach((c, i) => root.style.setProperty(`--n${i}`, c)); skyColors(alt, true).forEach((c, i) => root.style.setProperty(`--m${i}`, c));
}
export function clearSky(root) { for (const k of ['--hf', ...[0, 1, 2, 3].flatMap(i => [`--n${i}`, `--m${i}`])]) root.style.removeProperty(k); }
