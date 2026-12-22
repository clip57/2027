// Budowanie DOM bez innerHTML: dane użytkownika i źródłowe trafiają wyłącznie do textContent/atrybutów (W-1 z audytu).
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    // Zmienne CSS (--nazwa) wymagają setProperty — przypisanie przez Object.assign byłoby po cichu pominięte.
    else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) { if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x; }
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
export const clear = el => { while (el.firstChild) el.firstChild.remove(); return el; };
export const fmt = (n, d = 0) => n == null ? '—' : Number(n).toLocaleString('pl-PL', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const pct = (n, d = 0) => `${fmt(n, d)}%`;   // D-124: procent zawsze bez odstępu

// Odmiana rzeczownika po liczbie (dzień/dni, pozycja/pozycje/pozycji).
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (Math.abs(n) === 1) return one;   // D-124: tylko jedynka (101 → „101 stron”, wcześniej „101 strona”)
  if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return few;
  return many;
}

// Dołączanie dzieci z pominięciem wartości false/null i spłaszczaniem tablic (jak w h()).
export function add(parent, ...kids) {
  for (const c of kids.flat(Infinity)) if (c != null && c !== false && c !== '') parent.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return parent;
}

// Wartość pola liczbowego (W2, audyt 31.10.2026): null — pole puste (usunięcie wartości), NaN — wpis, którego przeglądarka nie odczytała
// (np. przecinek dziesiętny w przeglądarce bez obsługi polskiego formatu: `value` jest wtedy pusty, ale `validity.badInput` = true) —
// wcześniej taki wpis zapisywał się jak puste pole i po cichu kasował ciężar serii. Przecinek w polu tekstowym zamieniany na kropkę.
export function numberOf(el) {
  if (el.validity?.badInput) return NaN;
  const raw = String(el.value ?? '').trim().replace(',', '.');
  return raw === '' ? null : Number(raw);
}
