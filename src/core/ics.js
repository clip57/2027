// Eksport planu do kalendarza (I1, audyt 25.09.2026): plik iCalendar (RFC 5545) z przypomnieniami (VALARM) — dawki
// suplementów, bloki CFA i recall, bloki MPW (D-095), trening, zakupy (czwartki — D-097). Generowany lokalnie z resolvera; bez serwera i bez kont.
// Godziny w strefie Europe/Warsaw (TZID + VTIMEZONE z regułami czasu letniego) — zmiana czasu 25.10.2026 bez przesunięć.
// UID stały dla dnia i punktu planu: ponowny import po zmianie planu aktualizuje wydarzenia zamiast je dublować.
import { resolveDay, cfaSourceLine, PLAN_START, PLAN_END } from './resolver.js';
import { scheduleFor } from './calc/supplements.js';
import { addDays, diffDays } from './dates.js';
import { isSim } from './calc/mpw.js';
import { SRC } from './data.js';
import { clocks, ownMatters } from './calc/matters.js';
import { activeOn } from './calc/care.js';

export const ICS_KINDS = [['supp', 'Suplementy (pory dawek)'], ['cfa', 'Bloki CFA i recall'], ['mpw', 'Bloki MPW'], ['train', 'Trening, basen i sauna'], ['shop', 'Zakupy w czwartek'],
  ['thesis', 'Praca dyplomowa'], ['studies', 'Studia'], ['todo', 'Egzaminy, terminy i Twoje sprawy'], ['morning', 'Poranek o 07:00'], ['care', 'Pielęgnacja (kroki z przypomnieniem)']];   // D-134, D-137
export const ICS_OFF = ['morning'];   // domyślnie odznaczone: codzienny alarm tylko na życzenie
const TZ = ['BEGIN:VTIMEZONE', 'TZID:Europe/Warsaw',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];

// Tekst: ukośnik, średnik, przecinek i nowa linia poprzedzone „\” (RFC 5545 §3.3.11)
export const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Zawijanie linii do 75 oktetów UTF-8 (kontynuacja = CRLF + spacja), bez dzielenia znaków wielobajtowych
export function fold(line) {
  const enc = new TextEncoder(), out = [];
  let cur = '', size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; }
    cur += ch; size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const local = (date, hhmm) => `${date.replace(/-/g, '')}T${hhmm.replace(':', '')}00`;
const stamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function event({ uid, date, from, to, summary, desc, alarm, now, rrule = '' }) {
  const endDate = to <= from ? addDays(date, 1) : date;   // punkt przechodzący przez północ
  return ['BEGIN:VEVENT', `UID:${uid}@p2027`, `DTSTAMP:${stamp(now)}`,
    `DTSTART;TZID=Europe/Warsaw:${local(date, from)}`, `DTEND;TZID=Europe/Warsaw:${local(endDate, to)}`, rrule && `RRULE:${rrule}`,
    `SUMMARY:${icsText(summary)}`, desc && `DESCRIPTION:${icsText(desc)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(summary)}`, `TRIGGER:${alarm}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean);
}
// D-134: termin bez godziny — wydarzenie całodniowe z alarmem o 09:00 (tego dnia albo `before` dni wcześniej)
const allDay = ({ uid, date, summary, desc, before = 0, now }) => ['BEGIN:VEVENT', `UID:${uid}@p2027`, `DTSTAMP:${stamp(now)}`, `DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(date, 1).replace(/-/g, '')}`, 'TRANSP:TRANSPARENT',
  `SUMMARY:${icsText(summary)}`, desc && `DESCRIPTION:${icsText(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(summary)}`, `TRIGGER:${before ? `-PT${before * 24 - 9}H` : 'PT9H'}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean);
const plus = (hhmm, min) => { const t = Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) + min; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

export function planEvents(date, kinds, now = new Date()) {
  const r = resolveDay(date), ev = [];
  if (r.outside) return ev;
  if (kinds.includes('supp')) for (const g of scheduleFor(date)) {
    ev.push(event({ uid: `${date}-supp-${g.time.replace(':', '')}`, date, from: g.time, to: plus(g.time, 5), now, alarm: 'PT0M',
      summary: `Suplementy ${g.time}`, desc: `${g.situation}\n${g.doses.map(d => `${d.name} — ${d.label}${d.note ? ` (${d.note})` : ''}`).join('\n')}` }));
  }
  for (const s of r.slots) {
    if (kinds.includes('cfa') && s.role === 'cfa' && s.cfa?.length)
      ev.push(event({ uid: `${date}-${s.id}`, date, from: s.from, to: s.to, now, alarm: '-PT2M', summary: s.title.startsWith('Mock') ? s.title : `${s.title}: ${s.cfa[0].temat}`,
        desc: s.cfa.map(b => `${b.temat}\n${cfaSourceLine(b)}`).join('\n\n') }));
    if (kinds.includes('cfa') && s.role === 'recall' && s.recall)
      ev.push(event({ uid: `${date}-${s.id}`, date, from: s.from, to: s.to, now, alarm: '-PT5M', summary: 'CFA Active Recall', desc: s.desc }));
    // Trening główny (także basen w niedzielę i 2 rundy sauny w czwartek — sloty wariantów dnia mają ten sam klucz `main`, B5) i sauna po treningu
    if (kinds.includes('train') && s.role === 'activity' && r.dayType !== 'free' && s.title !== 'Wolne' && (s.key === 'main' || (s.key === 'sauna' && r.sauna > 0)))
      ev.push(event({ uid: `${date}-${s.id}`, date, from: s.from, to: s.to, now, alarm: s.key === 'main' ? '-PT30M' : '-PT5M', summary: s.title,
        desc: s.key === 'main' ? [r.sessionLabel, s.desc].filter(Boolean).join('\n') : 'Sauna po treningu — protokół w module Trening (arkusz „Sauna”).' }));
    if (kinds.includes('shop') && s.shop)
      ev.push(event({ uid: `${date}-${s.id}`, date, from: s.from, to: s.to, now, alarm: '-PT15M', summary: 'Zakupy', desc: 'Lista „Do kupienia” w module Zapasy.' }));
  }
  // D-134: studia i pisanie pracy — kolejne godziny (przerwa do 30 min) jako jedno wydarzenie; poranny wpis pomiarów
  const run = (kind, pick, name) => { if (!kinds.includes(kind)) return;
    const min = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), g = /** @type {any[][]} */ ([]);
    for (const s of r.slots.filter(pick)) { const l = g.at(-1); if (l && min(s.from) - min(l.at(-1).to) <= 30) l.push(s); else g.push([s]); }
    for (const l of g) ev.push(event({ uid: `${date}-${kind}-${l[0].from.replace(':', '')}`, date, from: l[0].from, to: l.at(-1).to, now, alarm: '-PT15M', summary: kind === 'thesis' ? l[0].title : name, desc: kind === 'thesis' ? [...new Set(l.map(s => s.desc).filter(Boolean))].join('\n') : r.blocks?.desc || '' })); };
  run('studies', s => s.block === 'studia', 'Studia podyplomowe'); run('thesis', s => s.block === 'praca', 'Pisanie pracy');
  if (kinds.includes('morning') && !r.zero) ev.push(event({ uid: `${date}-poranek`, date, from: '07:00', to: '07:05', now, alarm: 'PT0M', summary: 'Poranek: waga, ciśnienie, sen', desc: 'Na czczo, po toalecie. Wpis w aplikacji: Dziś, Poranek.' }));
  // MPW (D-095): bloki wg godzin z planu MPW; symulacja (3 bloki po 60 min; D-123: arkusz KNF) jako jedno wydarzenie; D-120: pozostałe bloki dnia osobno
  // (np. P1–P7 i P7 o 22:00 obok symulacji), a gdy litera powtarza się w dniu (blok przeniesiony z soboty) — numer bloku w identyfikatorze
  if (kinds.includes('mpw') && r.mpw.blocks.length) {
    const bl = r.mpw.blocks, sim = r.mpw.isSim ? bl.filter(isSim) : [];
    if (sim.length) ev.push(event({ uid: `${date}-mpw-sim`, date, from: sim.map(b => b.godz.slice(0, 5)).sort()[0], to: sim.map(b => b.godz.slice(-5)).sort().at(-1),
      now, alarm: '-PT15M', summary: 'Symulacja egzaminu MPW', desc: sim[0].temat }));
    for (const b of bl.filter(x => !sim.includes(x))) ev.push(event({ uid: `${date}-mpw-${b.blok}${bl.filter(x => x.blok === b.blok).length > 1 ? `-${b.nr}` : ''}`, date,
      from: b.godz.slice(0, 5), to: b.godz.slice(-5), now, alarm: '-PT2M', summary: `MPW blok ${b.blok}: ${b.temat}`, desc: `${b.temat}\n${cfaSourceLine(b)}` }));
  }
  return ev.flat();   // lista linii (bez zawijania)
}

/** Egzaminy, terminy i własne sprawy od `from` — wszystkie naprzód, niezależnie od okresu eksportu (terminy bywają odległe). */
export function matterEvents(from, settings, now = new Date()) {
  const ev = [], day = (uid, date, summary, desc, before = 0) => { if (addDays(date, -before) >= from) ev.push(allDay({ uid: `${uid}${before ? `-${before}` : ''}`, date, summary, desc, before, now })); };
  for (const [date, b] of /** @type {[string, any][]} */ (Object.entries(SRC.week.blocks))) if (b.kind === 'egzamin') { day(`egzamin-${date}`, date, b.short, b.desc); day(`egzamin-${date}`, date, b.short, b.desc, 7); }
  day('egzamin-cfa', SRC.cfa.exam, 'Egzamin CFA Level I', 'Godzina według rezerwacji.'); day('egzamin-cfa', SRC.cfa.exam, 'Egzamin CFA Level I', 'Godzina według rezerwacji.', 7);
  for (const x of clocks(settings, from)) if (!x.done) { day(`zegar-${x.id}`, x.date, `Termin: ${x.title}`, x.note); day(`zegar-${x.id}`, x.date, `Termin: ${x.title}`, x.note, 7); }
  for (const x of ownMatters(settings)) if (!x.done && x.date >= from) { if (x.time) ev.push(event({ uid: `sprawa-${x.id}`, date: x.date, from: x.time, to: plus(x.time, x.min), now, alarm: '-PT1H', summary: x.title, desc: x.note })); else day(`sprawa-${x.id}`, x.date, x.title, x.note); }
  return ev.flat();
}

// Identyfikator wydarzenia bez treści: id kroku dodanego w aplikacji zawiera początek jego nazwy (FNV-1a, stały dla kroku)
const mask = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ /** @type {number} */ (c.codePointAt(0)), 16777619); return (x >>> 0).toString(36); };
/** Kroki pielęgnacji z godziną przypomnienia (`remind`, D-137): wydarzenie cykliczne do końca kroku albo planu, niezależnie od okresu eksportu.
 *  Bez treści kroku i nazwy produktu — kalendarz jest poza aplikacją i jej szyfrowaniem. Cykl N dni kroku = N serii co (on + off) dni. */
export function careEvents(from, defs, now = new Date()) {
  const ev = [], DAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  for (const s of defs || []) {
    if (s.kind !== 'step' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.remind || '')) continue;
    const end = s.until && s.until < PLAN_END ? s.until : PLAN_END, on = Number(s.cycle?.on) || 0, n = s.from && on > 0 ? on + (Number(s.cycle.off) || 0) : 0;
    const by = s.days?.length && s.days.length < 7 ? `;BYDAY=${[...s.days].sort((a, b) => a - b).map(d => DAY[d - 1]).join(',')}` : '';
    for (let i = 0; i < (n ? on : 1); i++) {
      let d = [from, PLAN_START, s.from || ''].sort().at(-1);
      while (d <= end && !(activeOn(s, d) && (!n || diffDays(s.from, d) % n === i))) d = addDays(d, 1);
      if (d > end) continue;
      ev.push(event({ uid: `care-${mask(s.id)}${n ? `-${i}` : ''}`, date: d, from: s.remind, to: plus(s.remind, 5), now, alarm: 'PT0M', summary: 'Pielęgnacja', desc: 'Krok z planu. Szczegóły w aplikacji: Pielęgnacja.',
        rrule: `${n ? `FREQ=DAILY;INTERVAL=${n}${by}` : by ? `FREQ=WEEKLY${by}` : 'FREQ=DAILY'};UNTIL=${end.replace(/-/g, '')}T225959Z` }));
    }
  }
  return ev.flat();
}

export function buildIcs(from, days, kinds, now = new Date(), settings = null, care = null) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//2027//Plan dnia//PL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Plan 2027', 'X-WR-TIMEZONE:Europe/Warsaw', ...TZ];
  let n = 0;
  for (let i = 0; i < days; i++) { const ev = planEvents(addDays(from, i), kinds, now); n += ev.filter(l => l === 'BEGIN:VEVENT').length; lines.push(...ev); }
  if (kinds.includes('todo')) { const ev = matterEvents(from, settings, now); n += ev.filter(l => l === 'BEGIN:VEVENT').length; lines.push(...ev); }
  if (kinds.includes('care')) { const ev = careEvents(from, care, now); n += ev.filter(l => l === 'BEGIN:VEVENT').length; lines.push(...ev); }
  lines.push('END:VCALENDAR');
  return { text: lines.map(fold).join('\r\n') + '\r\n', count: n };
}
