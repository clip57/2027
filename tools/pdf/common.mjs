// Wspólne reguły dokumentów (przeglądarka i Node): wzorzec tygodniowy bez dat, fazy jako tygodnie planu, usuwanie dat z tekstów.
// Daty kalendarza z danych aplikacji służą wyłącznie do policzenia odstępów (tydzień / dzień planu) — do dokumentów trafiają tylko wzorce.

export const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
export const DAYS_SHORT = ['PN', 'WT', 'ŚR', 'CZW', 'PT', 'SOB', 'ND'];
export const DAYS_GEN = ['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'];
export const SESSION_DAY = { pon: 1, wt: 2, sr: 3, czw: 4, pt: 5, sob: 6, nd: 7 };

const D = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const diffDays = (a, b) => Math.round((D(b) - D(a)) / 86400000);
const dm = s => `${s.slice(8, 10)}.${s.slice(5, 7)}`;

// Tydzień planu: tydzień 1 zaczyna się Dniem zero (pierwszy poniedziałek planu). Zwraca { week, wd (1–7), day (1…) }
export function planPos(zero, date) {
  const n = diffDays(zero, date);
  return { week: Math.floor(n / 7) + 1, wd: (n % 7 + 7) % 7 + 1, day: n + 1 };
}

// Fazy (D-121): Faza 0 od dnia po Dniu zero, kolejne od poniedziałku — opis w tygodniach planu
export function phaseInfo(phases) {
  const zero = phases.zero || phases.start;
  const list = phases.phases.map((p, i) => {
    const next = phases.phases[i + 1];
    const a = planPos(zero, p.from), b = next ? planPos(zero, addDaysISO(next.from, -1)) : null;
    const days = next ? diffDays(p.from, next.from) : null;
    const weeks = a.week === (b?.week ?? -1) ? `tydzień ${a.week}` : b ? `tygodnie ${a.week}–${b.week}` : `od tygodnia ${a.week}`;
    const span = b ? `${weeks} (${days % 7 === 0 ? `${days / 7} ${days / 7 === 1 ? 'tydzień' : days / 7 < 5 ? 'tygodnie' : 'tygodni'}` : `${days} dni`})` : `${weeks} — do końca planu`;
    return { phase: p.phase, from: p.from, startWeek: a.week, startWd: a.wd, endWeek: b?.week ?? null, days, weeks, span,
      fromDM: dm(p.from), toDM: next ? dm(addDaysISO(next.from, -1)) : null };
  });
  return { zero, list };
}
export function addDaysISO(s, n) {
  const t = new Date(D(s) + n * 86400000);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

// Usuwanie dat i numerów decyzji z tekstów (Rekompozycja, Meal Prep, Bezpieczeństwo). Zmiany wyłącznie w odniesieniach do kalendarza —
// treść merytoryczna bez zmian. `ph` — wynik phaseInfo().
export function makeUndate(ph) {
  const P = Object.fromEntries(ph.list.map(p => [p.phase, p]));
  const fixed = [
    // cytowania z błędnymi latami w danych (Mifflin–St Jeor 1990, Roza i Shizgal 1984) — bez lat
    ['(Mifflin 1928, Harris-Benedict/Roza 2027)', '(Mifflin–St Jeor, Harris-Benedict w wersji Rozy i Shizgala)'],
    ['Decydują o tym dane z 18.09.2026, najnowszego pomiaru:', 'Decydują o tym dane z najnowszego pomiaru (punkt startowy):'],
    ['do wyczerpania zapasu (ostatni dzień 21.03.2027), potem niekontynuowane', 'czasowo, do końca okresu ustalonego w planie suplementacji, potem niekontynuowane'],
    ['Glukozamina, chondroityna, Boswellia: do 21.03.2027.', 'Glukozamina, chondroityna, Boswellia: czasowo, w okresie ustalonym w planie suplementacji.'],
    ['do wyczerpania zapasu (21.03.2027)', 'czasowo, w okresie ustalonym w planie suplementacji'],
    ['Szczyt formy to wrzesień 2024:', 'Szczyt formy (najlepszy dotychczasowy blok):'],
    ['najlepszy blok (Q3 2024, 11 sesji)', 'najlepszy blok (11 sesji)'],
    ['Wyciskanie 60 kg × 9 we wrześniu 2024 to udokumentowany szczyt', 'Wyciskanie 60 kg × 9 w szczycie formy to udokumentowany wynik'],
    ['zmiana dat faz wymaga Twojej decyzji', 'zmiana długości faz wymaga Twojej decyzji'],
    ['(brzmienie po sprostowaniu z 7.10.2021)', '(brzmienie po sprostowaniu)'],
  ];
  return text => {
    let t = String(text);
    for (const [a, b] of fixed) t = t.split(a).join(b);
    // daty w fragmentach prywatnych — ogólnym wzorcem, bez treści w repozytorium (D-135)
    t = t.replace(/\((?:stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|paźdz|listop|grud)\p{L}* 20\d\d, /gu, '(').replace(/epizodzie z 20\d\d r\./g, 'epizodzie urazowym');
    // „Faza 1 od 07.12.2026” → „Faza 1 od tygodnia 3”
    t = t.replace(/Faza (\d) od \d{2}\.\d{2}\.\d{4}/g, (m, p) => (P[p] ? `Faza ${p} od tygodnia ${P[p].startWeek}` : m));
    t = t.replace('Fazy zmieniają się według kalendarza:', 'Fazy zmieniają się według kalendarza planu:');
    // „Faza 0 (24.11–06.12)”, „Faza 2 (od 11.01)” → „Faza 0 (tygodnie 1–2 …)”
    t = t.replace(/Faza (\d) \((?:od )?\d{2}\.\d{2}(?:–\d{2}\.\d{2})?\)/g, (m, p) => (P[p] ? `Faza ${p} (${P[p].weeks})` : m));
    // komórki tabel „24.11–06.12”, „od 11.01” (okres fazy)
    for (const p of ph.list) {
      if (p.toDM) t = t.split(`${p.fromDM}–${p.toDM}`).join(p.span);
      else t = t.split(`od ${p.fromDM}`).join(p.span);
    }
    // numery decyzji projektu: „(D-022)”, „(D-001, D-015, D-016)”, „(D-017, D-121)”
    t = t.replace(/\s*\((?:D-\d{3}[a-z]?)(?:,\s*D-\d{3}[a-z]?)*\)/g, '');
    return t;
  };
}

// Kontrola: wzorce dat kalendarza (dd.mm, dd.mm.rrrr, rrrr-mm-dd, miesiąc + rok). Zwraca listę trafień (do raportu).
const MONTHS = 'stycz|luty|lute|lutego|marzec|marca|kwiecień|kwietnia|maj|maja|czerwiec|czerwca|lipiec|lipca|sierpień|sierpnia|wrzesień|września|wrześniu|październik|października|listopad|listopada|grudzień|grudnia';
const DATE_RE = new RegExp(`\\b\\d{1,2}\\.\\d{2}(?:\\.\\d{2,4})?\\b|\\b20\\d{2}-\\d{2}-\\d{2}\\b|\\b(?:${MONTHS})\\s+20\\d{2}\\b|\\b(?:19|20)\\d{2}\\b`, 'gi');
export function dateHits(text) { return [...String(text).matchAll(DATE_RE)].map(m => ({ m: m[0], ctx: String(text).slice(Math.max(0, m.index - 50), m.index + m[0].length + 30) })); }

export const qtyLabel = label => (/^[\d,]+$/.test(String(label).trim()) ? `${String(label).trim()} g` : String(label));
export const pl = (n, d = 1) => (n == null ? '—' : Number(n).toLocaleString('pl-PL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
