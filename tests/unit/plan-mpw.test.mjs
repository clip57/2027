// Plan MPW (D-095, D-123, D-132): spójność planu z mpw.json (D-132: 393 bloki, 84 dni, 24.12.2026–19.03.2027, egzamin 20.03.2027 11:00), typy zdarzeń
// `mpw.done` (z wersją planu — D-123) / `mpw.err.*`, zakładka MPW 12.11.2026–20.03.2027 (potem CFA), dzień bez zmian w szablonie godzin, integracje (uwaga, ⌘K, .ics).
// Plan MPW v8 (D-096, D-116, 392 bloki z blokami A–C i P1–P7) nie jest już w danych — jego testy zastąpione (raport D-123).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SRC, mpwByDay } from '../../src/core/data.js';
import { addDays, dayName, range } from '../../src/core/dates.js';
import { MPW_BLOCKS, validateEvent, CFA_PLAN_VERSION, MPW_PLAN_VERSION } from '../../src/core/storage/validate.js';
import fs from 'node:fs';
import { Store } from '../../src/core/storage/store.js';
import { MemoryAdapter } from '../../src/core/storage/adapter-memory.js';
import { resolveDay, dayPlan } from '../../src/core/resolver.js';
import { byId, isTab, modulesOn } from '../../src/modules/registry.js';
import { mpwSources, mpwFreeDays, mpwDaySpan } from '../../src/core/calc/mpw.js';
import { attention } from '../../src/core/calc/attention.js';
import { cfaPace } from '../../src/core/calc/cfa.js';
import { planEvents } from '../../src/core/ics.js';
import { buildIndex, search } from '../../src/core/search.js';
import mpwJson from '../../src/data/mpw.json' with { type: 'json' };
import { exportBundle, preview, apply } from '../../src/core/sync/bundle.js';

const D = SRC.mpw.D, B = D.bloki, PL = { plan: MPW_PLAN_VERSION };
// D-123: plan z pliku bez przesunięć (`studyMoves`, `mpwShift` usunięte) — w aplikacji te same daty i godziny
const RAW = mpwJson.D.bloki, rawByDay = RAW.reduce((m, b) => ((m[b.data] ||= []).push(b), m), {});
const START = '2026-12-27', END = '2027-03-19', FREE = [];   // D-136: bloki MPW każdego dnia
// litera bloku = stała godzina: 53 min; bloki arkuszy (symulacji) i 19.03 — 60 min; P, S, V — czwartki 07.01–18.03 (zakupy 15:30)
const TIMES = { B: '08:00–08:53', C: '09:10–10:03', D: '10:10–11:03', E: '11:20–12:13', G: '12:20–13:13', J: '13:30–14:23', L: '14:30–15:23', N: '15:30–16:23', Q: '16:40–17:33',
  X: '21:00–21:53', Y: '22:00–22:53', P: '16:00–16:53', S: '17:00–17:53', V: '18:00–18:53',
  R: '16:40–17:40', U: '17:40–18:40', W: '18:40–19:40', F: '11:20–12:20', H: '12:20–13:20', I: '13:20–14:20', K: '13:30–14:30', M: '14:30–15:30', O: '15:30–16:30' };
const min = x => +x.slice(0, 2) * 60 + +x.slice(3, 5), len = b => { const [f, e] = b.godz.split('–'); return min(e) - min(f); };

test('MPW (D-136): 393 bloki 1–393, 83 dni 27.12.2026–19.03.2027 (codziennie), litery = stałe godziny, bloki także w święta, egzamin 20.03.2027 11:00', () => {
  assert.equal(B.length, 393);
  assert.deepEqual(B.map(b => b.nr), [...Array(393)].map((_, i) => i + 1));
  assert.deepEqual([D.version, D.stat.start, D.stat.start_src, D.stat.end, SRC.mpw.exam, SRC.mpw.examTime], ['MPW_2027_393_20261227', START, START, END, '2027-03-20', '11:00']);
  assert.deepEqual(Object.keys(rawByDay).sort(), [...range(START, END)].filter(d => !FREE.includes(d)));
  assert.deepEqual(Object.keys(mpwByDay).sort(), Object.keys(rawByDay).sort());
  assert.deepEqual(mpwFreeDays(), []);
  assert.deepEqual(['2026-12-26', '2026-12-27', '2027-01-01'].map(d => (mpwByDay[d] || []).map(b => b.blok).join('')), ['', 'DEGLQ', 'LNQY'], 'bloki MPW w święta');
  for (const b of B) {
    assert.equal(b.dzien, dayName(b.data), `nr ${b.nr}`);
    assert.equal(b.godz, TIMES[b.blok], `nr ${b.nr}: litera ${b.blok}`);
  }
  const key = b => `${b.data} ${b.godz}`;
  assert.ok(B.every((b, i) => !i || key(b) > key(B[i - 1])), 'numeracja w kolejności dat i godzin');
  assert.deepEqual(B.map(key), RAW.map(key), 'D-123: daty i godziny z pliku');
  assert.ok(RAW.every(b => !('godz_src' in b)) && B.every(b => !('godz_src' in b)));
  assert.deepEqual([SRC.week.studyMoves, SRC.week.mpwShift], [undefined, undefined]);
  // P, V — tylko czwartki 07.01–18.03 (S także w dni arkuszy 06/13.03); bloki 60 min — dni arkuszy i 19.03 (blok U 17:40)
  assert.ok(B.filter(b => ['P', 'V'].includes(b.blok) && b.data !== '2027-01-24').every(b => dayPlan(b.data).variant === 'czwartek_st'), 'P, V w czwartki (poza 24.01 — powrót z wyjazdu, D-136)');
  assert.ok(B.filter(b => len(b) === 60).every(b => D.mockCFA.includes(b.data) || ['2027-02-20', '2027-03-19'].includes(b.data)), 'bloki 60 min w dni arkuszy, 20.02 po zjeździe V i 19.03');
  assert.ok(B.every(b => b.egzamin === 'MPW'));
  assert.ok(MPW_BLOCKS >= B.length, 'plan mieści się w limicie walidacji');
});

test('MPW (D-136): statystyki, etapy, obszary KNF i arkusze (symulacje) zgodne z blokami', () => {
  const count = key => B.reduce((m, b) => ((m[b[key]] = (m[b[key]] || 0) + 1), m), {});
  assert.deepEqual(count('kategoria'), D.stat.kat);
  assert.deepEqual(count('tryb'), D.stat.tryb);
  assert.deepEqual(D.stat.tryb, { LEKTURA: 258, PYTANIA: 63, ARKUSZ: 15, OMÓWIENIE: 15, 'POWTÓRKA': 42 });
  assert.equal(D.stat.dni, Object.keys(rawByDay).length);
  assert.equal(D.stat.godziny, Math.round(B.reduce((a, b) => a + len(b), 0) / 60 * 100) / 100);
  assert.deepEqual([D.stat.godziny, D.stat.uklad], [349.37, '1–10 bloków dziennie']);
  assert.equal(D.etapy.reduce((n, e) => n + e.bl, 0), B.length);
  for (const e of D.etapy) {
    const bl = B.filter(b => b.etap === e.nazwa);
    assert.deepEqual([bl.length, bl[0].data, bl.at(-1).data], [e.bl, e.od, e.do], e.nazwa);
  }
  assert.ok(D.cfa.length > 10 && D.cfa.every(a => a.bloki > 0 && a.start <= a.koniecd && /^KNF \d+(\.\d+)? — /.test(a.tytul)), 'obszary KNF');
  // arkusze: 5 symulacji po 3 bloki, arkusz KNF z datą testu; 180 min, a 06.03 i 13.03 — bloki E, G, K o 11:20 (166 min z przerwami planu)
  assert.deepEqual(D.mockCFA, ['2027-02-21', '2027-02-27', '2027-03-06', '2027-03-13', '2027-03-17']);
  for (const d of D.mockCFA) {
    const sim = mpwByDay[d].filter(b => b.tryb === 'ARKUSZ');
    assert.deepEqual([sim.length, sim.reduce((a, b) => a + len(b), 0)], [3, ['2027-03-06', '2027-03-13'].includes(d) ? 166 : 180], d);
    assert.match(D.simTest[d], /^\d\d\.\d\d\.\d{4}$/);
  }
  assert.equal(B.filter(b => b.tryb === 'ARKUSZ').length, 15);
  // Źródła lektury: każdy blok LEKTURA w co najmniej jednym źródle (D-132: blok z kilkoma aktami przy każdym z nich)
  const src = mpwSources();
  assert.deepEqual([...new Set(src.flatMap(s => s.nrs))].sort((a, b) => a - b), B.filter(b => b.tryb === 'LEKTURA').map(b => b.nr));
  assert.equal(D.stat.tryb.LEKTURA, D.stat.kat['Prawo MPW'] + D.stat.kat['Literatura MPW']);
  assert.deepEqual([src[0].label, src.find(s => s.label === 'Hull').nrs.length], ['Sobczyk', 8]);
  assert.ok(src.every(s => s.label && !/\.pdf/i.test(s.label)), 'nazwa źródła bez pliku');
  assert.equal(D.fpEnd, '2027-03-05');
  assert.ok(B.filter(b => b.data > D.fpEnd).every(b => b.tryb !== 'LEKTURA'), 'lektura do fpEnd');
});

test('D-123, D-132, D-136: odhaczenia MPW z poprzednich planów (bez pola plan, plan 1, 2 i 3) nie liczą się, ale zostają w bazie; nowe niosą wersję planu', async () => {
  assert.equal(MPW_PLAN_VERSION, 4);
  const s = await new Store(new MemoryAdapter()).open();
  await s.record('mpw.done', { block: 3, done: true });            // plan v8 (D-096) — bez znacznika
  await s.record('mpw.done', { block: 4, done: true, plan: 1 });
  await s.record('mpw.done', { block: 6, done: true, plan: 2 });   // plan D-123 (394 bloki)
  await s.record('mpw.done', { block: 7, done: true, plan: 3 });   // plany D-132 i D-133 — inny układ bloków
  await s.record('mpw.done', { block: 5, done: true, ...PL });
  assert.deepEqual([...s.state.mpwDone], [5]);
  await s.record('mpw.done', { block: 3, done: true, ...PL });
  assert.deepEqual([...s.state.mpwDone].sort((a, b) => a - b), [3, 5]);
  assert.equal(s.allEvents().filter(e => e.t === 'mpw.done').length, 6, 'wszystkie zdarzenia zostają w bazie i eksporcie');
  const ev = d => ({ id: 'mpw.done:x', hlc: '1790000000000:0000:dtest', dev: 'dtest', t: 'mpw.done', d, v: 1 });
  assert.ok(validateEvent(ev({ block: 1, done: true, plan: 'v2' })));
  assert.ok(validateEvent(ev({ block: 1, done: true, plan: 1.5 })));
  assert.equal(validateEvent(ev({ block: 1, done: true, ...PL })), null);
  assert.match(fs.readFileSync(new URL('../../src/modules/mpw.js', import.meta.url), 'utf8'), /doneExtra: \{ plan: MPW_PLAN_VERSION \}/);
});

test('mpw.done i mpw.err.*: walidacja, stan niezależny od CFA (ten sam numer bloku), LWW, usunięcie wpisu', async () => {
  const ev = (t, d) => ({ id: `${t}:x`, hlc: '1790000000000:0000:dtest', dev: 'dtest', t, d, v: 1 });
  assert.equal(validateEvent(ev('mpw.done', { block: 393, done: true, ...PL })), null);
  assert.ok(validateEvent(ev('mpw.done', { block: MPW_BLOCKS + 1, done: true })));
  assert.ok(validateEvent(ev('mpw.done', { block: 0, done: true })));
  assert.equal(validateEvent(ev('mpw.err.put', { id: 'e_1', data: { egz: 'MPW', temat: 'x' } })), null);
  assert.equal(validateEvent(ev('mpw.err.del', { id: 'e_1' })), null);
  const s = await new Store(new MemoryAdapter()).open();
  assert.deepEqual([s.state.mpwDone.size, s.state.mpwErrors], [0, []]);
  await s.record('mpw.done', { block: 1, done: true, ...PL });
  await s.record('cfa.done', { block: 2, done: true, plan: CFA_PLAN_VERSION });
  assert.deepEqual([[...s.state.mpwDone], [...s.state.cfaDone]], [[1], [2]]);
  await s.record('mpw.done', { block: 1, done: false, ...PL });
  await s.record('mpw.err.put', { id: 'e_1', data: { egz: 'MPW', temat: 'KSH', rodzaj: 'pośpiech' } });
  await s.record('cfa.err.put', { id: 'e_1', data: { egz: 'CFA', temat: 'FI' } });
  assert.equal(s.state.mpwDone.size, 0);
  assert.deepEqual(s.state.mpwErrors.map(e => e.temat), ['KSH']);
  assert.deepEqual(s.state.cfaErrors.map(e => e.temat), ['FI'], 'ten sam identyfikator wpisu w obu planach — osobne rekordy');
  await s.record('mpw.err.del', { id: 'e_1' });
  assert.deepEqual([s.state.mpwErrors.length, s.state.cfaErrors.length], [0, 1]);
});

test('Zakładka (D-095, D-116, D-123): CFA do 11.11.2026, MPW 12.11.2026–20.03.2027 (egzamin MPW), od 21.03.2027 znów CFA; drugi plan nauki w „Więcej”; w grupie „Nauka” moduł z zakładką pierwszy', () => {
  assert.deepEqual([byId.mpw.tabFrom, byId.mpw.tabUntil], ['2026-11-12', SRC.mpw.exam]);
  assert.deepEqual([byId.cfa.tabUntil, byId.cfa.tabFrom], [addDays(byId.mpw.tabFrom, -1), addDays(SRC.mpw.exam, 1)]);
  const tabs = d => modulesOn(d).filter(m => m.tab).map(m => m.id);
  const nauka = d => modulesOn(d).filter(m => m.group === 'Nauka').map(m => m.id);
  assert.deepEqual(tabs('2026-09-29'), ['dzis', 'dieta', 'trening', 'cfa']);
  assert.deepEqual(tabs('2026-11-11'), ['dzis', 'dieta', 'trening', 'cfa']);
  assert.deepEqual(tabs('2026-11-12'), ['dzis', 'dieta', 'trening', 'mpw']);
  assert.deepEqual(tabs('2027-03-20'), ['dzis', 'dieta', 'trening', 'mpw']);
  assert.deepEqual(tabs('2027-03-21'), ['dzis', 'dieta', 'trening', 'cfa']);
  assert.deepEqual(tabs('2027-12-31'), ['dzis', 'dieta', 'trening', 'cfa']);
  assert.deepEqual([nauka('2026-10-01'), nauka('2026-12-21'), nauka('2027-04-01')], [['cfa', 'mpw', 'praca'], ['mpw', 'cfa', 'praca'], ['cfa', 'mpw', 'praca']], 'D-132: Praca dyplomowa w grupie „Nauka”');
  assert.equal(modulesOn('2026-12-21').length, 14, 'z modułami Kalendarz (D-097) i Praca dyplomowa (D-132)');
  assert.ok(!isTab(byId.mpw, '2026-11-11') && isTab(byId.mpw, '2026-11-12') && isTab(byId.mpw, '2027-03-20') && !isTab(byId.mpw, '2027-03-21'));
  assert.ok(isTab(byId.cfa, '2026-11-11') && !isTab(byId.cfa, '2026-11-12') && !isTab(byId.cfa, '2027-03-20') && isTab(byId.cfa, '2027-03-21'));
});

test('Dzień z MPW (D-136): bloki w resolverze, szablon godzin bez zmian (decyzja 29.09.2026), arkusze; bloki CFA równolegle w swoich slotach', () => {
  const r = resolveDay('2026-12-28');   // poniedziałek: MPW C, D, N, Q, Y (6–10) i CFA B, G, J, L
  assert.deepEqual([r.mpw.inPlan, r.mpw.blocks.map(b => b.nr), r.mpw.isSim], [true, [6, 7, 8, 9, 10], false]);
  // szablon bez zmian, poza 22:00 — blok MPW Y zamiast „Wieczoru wolnego” (D-120)
  assert.deepEqual(r.slots.map(s => `${s.id} ${s.from}–${s.to}`), SRC.dayTemplate.slots.flatMap(s => ({ 'slot.2200': ['slot.mpw.Y.2200 22:00–22:53'], 'slot.0715': ['slot.0715 07:15–07:52', 'slot.0752 07:52–08:00'],
    'slot.2015': ['slot.2015 20:15–20:25'], 'slot.2035': ['slot.2035 20:25–20:45'] })[s.id] || [`${s.id} ${s.from}–${s.to}`]));   // D-138: godziny pielęgnacji
  // bloki MPW w karcie „Nauka MPW” (D-095) — slot w ich czasie je nazywa (bez treści bloków); blok bez slotu nauki (22:00) ma własny slot
  assert.deepEqual(r.slots.filter(s => s.mpw).map(s => `${s.from} ${s.mpw.blok}`), ['22:00 Y']);
  assert.deepEqual(r.slots.filter(s => (s.cfa || []).length).map(s => s.title), ['CFA blok B', 'CFA blok G', 'CFA blok J', 'CFA blok L'], 'plan CFA równolegle');
  assert.deepEqual(r.slots.filter(s => s.title === 'Nauka MPW').map(s => `${s.from} ${s.desc}`),
    ['09:10 Blok C 09:10–10:03 — w karcie „Nauka MPW”', '10:10 Blok D 10:10–11:03 — w karcie „Nauka MPW”', '15:30 Blok N 15:30–16:23 — w karcie „Nauka MPW”', '16:40 Blok Q 16:40–17:33 — w karcie „Nauka MPW”', '22:00 Blok Y 22:00–22:53 — w karcie „Nauka MPW”']);
  assert.ok(!JSON.stringify(r.slots).includes(r.mpw.blocks[0].temat), 'bez tematów bloków MPW w slotach');
  assert.equal(resolveDay('2027-02-27').mpw.isSim, true);
  assert.deepEqual([resolveDay('2026-12-27').mpw.inPlan, resolveDay('2026-12-27').mpw.blocks.length], [true, 5], 'bloki MPW w niedzielę świąteczną');
  assert.deepEqual([resolveDay('2027-02-19').mpw.inPlan, resolveDay('2027-02-19').mpw.blocks.length], [true, 4]);
  assert.deepEqual(['2026-12-26', START, END, '2027-03-20'].map(d => resolveDay(d).mpw.inPlan), [false, true, true, false], 'D-136: plan 27.12–19.03');
  // dzień arkusza 06.03: rano powtórka, arkusz 11:20–14:30 (E, G w slotach szablonu „Nauka MPW”, K w slocie wariantu), omówienie 14:30, 15:30 i 17:00; notatka dnia z tą samą godziną
  const p = resolveDay('2027-03-06');
  assert.deepEqual(p.slots.filter(s => s.mpw).map(s => `${s.from} ${s.mpw.blok}`), ['13:30 K', '14:30 M', '15:30 O', '17:00 S']);
  assert.equal(p.slots.filter(s => s.title === 'Nauka MPW' && s.from < '13:30').length, 5);
  assert.equal(p.mpw.blocks.length, 9);
  for (const d of D.mockCFA) { const s = mpwDaySpan(mpwByDay[d]).sim; assert.ok(resolveDay(d).note.includes(`Symulacja MPW ${s.from}–${s.to}`), `${d}: notatka ${resolveDay(d).note}`); }
});

test('Wymaga uwagi (D-116, D-132): zaległe bloki CFA i MPW równolegle — MPW do egzaminu MPW, CFA do końca planu CFA', async () => {
  const s = await new Store(new MemoryAdapter()).open();
  const ids = d => attention(s.state, { today: d }).map(x => x.id);
  assert.deepEqual(ids('2026-11-11'), []);
  assert.deepEqual(ids('2026-12-27'), [], 'pierwszy dzień planu MPW — bez zaległości');
  const mpw = attention(s.state, { today: '2026-12-28' }).find(x => x.id === 'mpw');
  assert.equal(mpw.text, `Zaległe bloki MPW: ${cfaPace(B, new Set(), '2026-12-28').overdue.length}`);
  assert.equal(mpw.href, '#/mpw?v=harmonogram&zal=1');
  assert.ok(ids('2026-12-28').includes('cfa'));
  await s.recordMany(B.filter(b => b.data < '2026-12-28').map(b => ['mpw.done', { block: b.nr, done: true, ...PL }]));
  assert.ok(!ids('2026-12-28').includes('mpw'));
  assert.ok(!ids('2027-03-21').includes('mpw'), 'po egzaminie MPW');
  assert.ok(ids('2027-05-12').includes('cfa') && !ids('2027-05-13').includes('cfa'));
});

test('.ics: bloki MPW w godzinach planu MPW; arkusz (symulacja) jako jedno wydarzenie', () => {
  const NOW = new Date('2026-11-01T12:00:00Z');
  const day = planEvents('2026-12-28', ['mpw'], NOW).join('\n');
  assert.equal((day.match(/BEGIN:VEVENT/g) || []).length, 5);
  assert.match(day, /DTSTART;TZID=Europe\/Warsaw:20261228T153000/);
  assert.match(day, /DTSTART;TZID=Europe\/Warsaw:20261228T164000/);
  assert.match(day, /DTEND;TZID=Europe\/Warsaw:20261228T225300/);   // Y 22:00–22:53
  assert.match(day, /UID:2026-12-28-mpw-N@p2027/);
  const sim = planEvents('2027-02-27', ['mpw'], NOW).join('\n');
  assert.equal((sim.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.match(sim, /SUMMARY:Symulacja egzaminu MPW/);
  assert.match(sim, /DTSTART;TZID=Europe\/Warsaw:20270227T112000/);
  assert.match(sim, /DTEND;TZID=Europe\/Warsaw:20270227T142000/);
  assert.equal((planEvents('2027-03-06', ['mpw'], NOW).join('\n').match(/BEGIN:VEVENT/g) || []).length, 7, '6 bloków osobno i arkusz jako jedno wydarzenie');
  assert.equal((planEvents('2027-03-19', ['mpw'], NOW).join('\n').match(/BEGIN:VEVENT/g) || []).length, 10, 'dzień przed egzaminem — 10 bloków');
  for (const d of Object.keys(mpwByDay)) {   // identyfikatory wydarzeń dnia bez powtórzeń
    const e = planEvents(d, ['mpw'], NOW).join('\n'), uids = e.match(/UID:[^\r\n]+/g) || [];
    assert.equal(new Set(uids).size, uids.length, d);
  }
  assert.equal(planEvents('2026-12-26', ['cfa'], NOW).length, 0, 'D-136: bez bloków CFA przed 27.12');
  assert.equal((planEvents('2026-12-28', ['cfa'], NOW).join('\n').match(/BEGIN:VEVENT/g) || []).length, 4, 'CFA B, G, J, L równolegle z MPW');
});

test('⌘K: bloki MPW i error log MPW', () => {
  const idx = buildIndex({ mpwErrors: [{ id: 'e1', temat: '[TEST] próg wezwania', rodzaj: 'pośpiech' }] }, '2026-12-27');
  assert.ok(search(idx, 'odsetki proste').some(x => x.kind === 'mpw' && x.href === '#/mpw?v=dzien&d=2026-12-27'), 'pierwszy blok planu D-136');
  assert.ok(search(idx, 'arkusz mpw 3').some(x => x.kind === 'mpw' && x.href === '#/mpw?v=dzien&d=2027-03-06'));
  assert.ok(search(idx, 'prog wezwania').some(x => x.kind === 'mpwerr' && x.href === '#/mpw?v=log'));
  assert.ok(search(idx, 'mpw').some(x => x.kind === 'mod'));
});

test('Synchronizacja plikiem: postęp i error log MPW między urządzeniami (format 2027-sync bez zmian), import idempotentny', async () => {
  const phone = await new Store(new MemoryAdapter()).open(), mac = await new Store(new MemoryAdapter()).open();
  await phone.recordMany([['mpw.done', { block: 1, done: true, ...PL }], ['mpw.err.put', { id: 'e_p', data: { egz: 'MPW', temat: '[TEST] A' } }]]);
  await mac.record('mpw.done', { block: 2, done: true, ...PL });
  const rt = o => JSON.parse(JSON.stringify(o));
  const file = rt(await exportBundle(phone));
  assert.deepEqual(Object.keys(file).sort(), ['count', 'device', 'events', 'exportedAt', 'format', 'schema', 'sha256']);
  await apply(mac, await preview(mac, file));
  await apply(phone, await preview(phone, rt(await exportBundle(mac))));
  assert.deepEqual([[...phone.state.mpwDone].sort(), [...mac.state.mpwDone].sort()], [[1, 2], [1, 2]]);
  assert.deepEqual(mac.state.mpwErrors.map(e => e.temat), ['[TEST] A']);
  assert.equal((await preview(mac, file)).fresh.length, 0);
});

test('B6 (audyt 23.10.2026): czas nauki MPW dnia z godzin bloków — czwartki 07.01–18.03 od 16:00, arkusze (symulacje), dzień przed egzaminem', () => {
  const s = d => mpwDaySpan(mpwByDay[d]);
  assert.deepEqual(s('2026-12-28').all, { n: 5, from: '09:10', to: '22:53', min: 265 }, 'zwykły dzień: C, D rano, N 15:30, Q 16:40, Y 22:00');
  assert.equal(s('2026-12-28').sim, null);
  assert.deepEqual(s('2027-01-04').all, { n: 6, from: '08:00', to: '21:53', min: 318 }, 'styczeń bez pracy — bloki także rano (D-123)');
  assert.deepEqual(s('2027-01-07').all, { n: 7, from: '08:00', to: '22:53', min: 371 }, 'czwartek: P, S, V 16:00–18:53 i Y 22:00 (D-136)');
  assert.deepEqual([s('2027-02-21').sim, s('2027-02-21').rest], [{ n: 3, from: '16:40', to: '19:40', min: 180 }, null], 'arkusz 180 min 16:40–19:40');
  assert.deepEqual([s('2027-03-06').rest.from, s('2027-03-06').rest.to, s('2027-03-06').rest.n, s('2027-03-06').sim.from, s('2027-03-06').sim.to], ['08:00', '17:53', 6, '11:20', '14:30'], 'powtórka rano, arkusz 11:20 (D-132), omówienie od 14:30');
  assert.deepEqual(s('2027-03-19').all, { n: 10, from: '08:00', to: '18:40', min: 537 }, 'dzień przed egzaminem');
  assert.deepEqual(mpwDaySpan([]), { all: null, sim: null, rest: null });
  for (const [d, bl] of Object.entries(mpwByDay)) assert.equal(s(d).all.from, bl.map(b => b.godz.slice(0, 5)).sort()[0], d);
});

test('D-123: każdy zapis odhaczenia bloku w kodzie aplikacji niesie wersję planu (inaczej reduce() go pomija)', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
  const bad = [];
  for (const f of walk('src')) {
    const code = fs.readFileSync(f, 'utf8');
    for (const m of code.matchAll(/record(?:Many)?\(\s*'(?:mpw|cfa)\.done',\s*\{[^}]*\}/g)) if (!/plan:/.test(m[0])) bad.push(`${f}: ${m[0]}`);
    for (const m of code.matchAll(/\[P\.types\.done, \{[^}]*\}\]|record\(P\.types\.done, \{[^}]*\}/g)) if (!/doneExtra|plan:/.test(m[0])) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
