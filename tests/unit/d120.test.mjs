// D-120 (23.11.2026, decyzje użytkownika): godziny bloków CFA i MPW dopasowane do planu dnia, symulacje MPW, dni bez treningu, „Praca”
// D-123 (19.12.2026): nowe plany CFA i MPW — godziny bloków z plików planu; mechanizmy D-120 (blok w slocie wg godziny, wieczór, „Praca”) sprawdzane na nowych danych
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolveDay, dayPlan } from '../../src/core/resolver.js';
import { SRC, cfaByDay, mpwByDay } from '../../src/core/data.js';
import cfaJson from '../../src/data/cfa.json' with { type: 'json' };
import mpwJson from '../../src/data/mpw.json' with { type: 'json' };

const at = (d, from) => resolveDay(d).slots.find(s => s.from === from);
const line = d => resolveDay(d).slots.map(s => `${s.from}–${s.to} ${s.title}`);
const times = (d, plan = mpwByDay) => (plan[d] || []).map(b => `${b.blok} ${b.godz}`);

test('D-120, D-123: pliki planów bez zmian — w D-123 bez przesunięć (`studyMoves` i `mpwShift` usunięte), bloki od 19.12.2026; liczba bloków bez zmian', () => {
  assert.equal(SRC.cfa.D.bloki.length, cfaJson.D.bloki.length);
  assert.equal(SRC.mpw.D.bloki.length, mpwJson.D.bloki.length);
  assert.ok(cfaJson.D.bloki.every(b => !('godz_src' in b)) && mpwJson.D.bloki.every(b => !('godz_src' in b)));
  assert.ok(SRC.cfa.D.bloki.every(b => !('godz_src' in b)) && SRC.mpw.D.bloki.every(b => !('godz_src' in b)), 'w aplikacji godziny z pliku planu');
  assert.deepEqual([SRC.week.studyMoves, SRC.week.mpwShift], [undefined, undefined]);
  for (const D of [cfaJson.D, mpwJson.D]) assert.ok(D.bloki.every(b => b.data >= '2026-12-27'), `${D.version}: D-136 — bloki sprzed 27.12 usunięte`);
  assert.deepEqual([...times('2026-12-26'), ...times('2026-12-26', cfaByDay)], []);
});

test('D-120, D-123: dni robocze od 01.02.2027 — „Praca” do 15:23, bloki N 15:30 (D-136: 02.02 — CFA), Q 16:40, X 21:00 i CFA Y 22:00 (kolacja 20:50); czwartki 07.01–18.03 — zakupy 15:30 i MPW P, S, V; czwartki po planie MPW — zakupy 19:05 po saunie', () => {
  assert.deepEqual([...times('2027-02-02'), ...times('2027-02-02', cfaByDay)], ['Q 16:40–17:33', 'X 21:00–21:53', 'N 15:30–16:23', 'Y 22:00–22:53'], 'D-136: MPW Q, X; CFA N, Y');
  assert.deepEqual(line('2027-02-02').filter(l => l >= '20:35' && l < '23'), ['20:40–20:50 Przygotowywanie kolacji i zmywanie', '20:50–21:00 Kolacja', '21:00–21:53 Nauka MPW',
    '21:53–22:00 Przygotowywanie posiłków, melisy i wieczorna pielęgnacja', '22:00–22:53 CFA blok Y', '22:53–23:00 Wieczorna toaleta']);
  assert.deepEqual(times('2027-03-22', cfaByDay), ['N 15:30–16:23', 'Q 16:40–17:33', 'X 21:00–21:53', 'Y 22:00–22:53']);
  assert.deepEqual([...times('2027-02-04'), ...times('2027-02-04', cfaByDay)], ['P 16:00–16:53', 'S 17:00–17:53', 'V 18:00–18:53', 'Y 22:00–22:53']);
  assert.deepEqual(line('2027-02-04').filter(l => l >= '15:30' && l < '16'), ['15:30–16:00 Zakupy']);
  assert.deepEqual(line('2027-02-04').filter(l => l >= '20:50' && l < '23'), ['21:00–21:53 Relaks', '21:53–22:00 Przygotowywanie posiłków, melisy i wieczorna pielęgnacja', '22:00–22:53 CFA blok Y', '22:53–23:00 Wieczorna toaleta'],
    'czwartek z blokiem o 22:00 — relaks z kolacją do 21:53 (D-123: rozpoznanie po godzinie, nie po literze J)');
  assert.equal(at('2027-02-04', '21:00').meal, 'supper', 'czwartek: kolacja w czasie relaksu');
  assert.deepEqual(line('2027-04-01').filter(l => l >= '19:05' && l < '22'), ['19:05–20:25 Zakupy', '20:25–20:40 Wieczorne mycie głowy i suszenie', '20:40–20:50 Przygotowywanie kolacji i zmywanie',
    '20:50–21:00 Kolacja', '21:00–21:53 CFA blok X', '21:53–22:00 Przygotowywanie posiłków, melisy i wieczorna pielęgnacja']);
});

test('D-120, D-123: weekendy — D-136: bez porannego pisania do egzaminu CFA, bloki od 08:00; zjazd: bloki po 15:23 (20.02 — MPW R, U, W po 60 min, D-136); niedziela zjazdowa z blokiem 21:00 — wieczór przesunięty', () => {
  assert.deepEqual([times('2027-02-14', cfaByDay), times('2027-02-14').slice(0, 4)],   // D-136: 14.02 bez pisania — MPW od 08:00
    [['G 12:20–13:13'], ['B 08:00–08:53', 'C 09:10–10:03', 'D 10:10–11:03', 'E 11:20–12:13']]);
  assert.deepEqual(resolveDay('2027-02-14').slots.filter(s => s.block === 'praca'), []);
  assert.equal(resolveDay('2027-02-14').blocks, null);
  assert.deepEqual(times('2027-02-20'), ['R 16:40–17:40', 'U 17:40–18:40', 'W 18:40–19:40']);
  assert.equal(resolveDay('2027-02-20').slots.filter(s => s.block === 'studia').length, 7);
  assert.deepEqual(line('2027-02-20').filter(l => l >= '19:40' && l < '20:45'), ['19:40–19:52 Zmywanie popołudniowe', '19:52–20:15 Relaks · białko (dieta NT)', '20:15–20:45 Prysznic całego ciała']);
  assert.deepEqual(at('2027-02-20', '19:52').doses.map(d => d.supp), ['kreatyna'], 'D-123: kreatyna z białkiem po blokach (19:52), nie w slocie prysznica');
  assert.deepEqual(times('2027-04-04', cfaByDay), ['N 15:30–16:23', 'Q 16:40–17:33', 'X 21:00–21:53', 'Y 22:00–22:53']);
  // niedziela zjazdowa: wieczór jak w dni z blokiem o 21:00 (relaks 19:45–20:05, prysznic 20:05–20:35, kolacja 20:50–21:00)
  assert.deepEqual(line('2027-02-07').filter(l => l >= '19:30' && l < '21:00'), ['19:30–19:45 Powrót do domu', '19:45–20:05 Relaks', '20:05–20:35 Prysznic całego ciała', '20:35–20:50 Przygotowywanie kolacji i zmywanie', '20:50–21:00 Kolacja']);
  assert.deepEqual(times('2027-05-08', cfaByDay)[0], 'B 08:00–08:53');
});

test('D-120, D-123: symulacje MPW (21.02, 27.02, 06.03, 13.03, 17.03), dni bez treningu (20.02, 21.02, 17.03, 19.03) i egzamin MPW 20.03', () => {
  const free = d => { const p = dayPlan(d); return [p.dayType, p.session, p.diet, p.sauna]; };
  for (const d of ['2027-02-20', '2027-02-21', '2027-03-17', '2027-03-19']) assert.deepEqual(free(d), ['free', null, 'NT', 0], d);
  assert.deepEqual(SRC.mpw.D.mockCFA, ['2027-02-21', '2027-02-27', '2027-03-06', '2027-03-13', '2027-03-17']);
  assert.deepEqual(times('2027-02-21'), ['R 16:40–17:40', 'U 17:40–18:40', 'W 18:40–19:40']);
  assert.ok(!resolveDay('2027-02-21').slots.some(s => /Basen/.test(s.title)));
  assert.deepEqual(at('2027-02-21', '19:52').items.filter(i => i.kind === 'meal').map(i => i.text), ['Białko (dieta NT) (19:52)']);
  assert.deepEqual(times('2027-02-27'), ['F 11:20–12:20', 'H 12:20–13:20', 'I 13:20–14:20']);
  assert.deepEqual(times('2027-02-27', cfaByDay), ['L 14:30–15:23', 'N 15:30–16:23', 'Q 16:40–17:33']);
  assert.equal(at('2027-02-27', '14:20').meal, 'lunch');
  assert.deepEqual(at('2027-02-27', '14:20').doses.map(d => d.time), ['14:20', '14:20'], 'dawki lunchu z lunchem');
  assert.deepEqual(times('2027-03-06').slice(5), ['K 13:30–14:30', 'M 14:30–15:30', 'O 15:30–16:30', 'S 17:00–17:53']);
  assert.deepEqual(line('2027-03-06').filter(l => l >= '16:30' && l < '21:53'), ['16:30–16:45 Przygotowywanie obiadu', '16:45–17:00 Przerwa obiadowa', '17:00–17:53 MPW blok S',
    '17:53–18:00 Zmywanie popołudniowe', '18:00–18:20 Transport na siłownię i przebieranie', '18:20–18:30 Rozgrzewka', '18:30–19:50 Trening siłowy: LOWER 2', '19:50–20:00 Prysznic',
    '20:00–20:20 Sauna', '20:20–20:30 Chłodzenie i przebieranie', '20:30–20:40 Powrót do domu', '20:40–20:55 Wieczorne mycie głowy i suszenie',
    '20:55–21:00 Przygotowywanie kolacji i zmywanie', '21:00–21:53 Relaks']);
  assert.deepEqual(at('2027-03-06', '20:30').doses.map(d => d.supp), ['kreatyna'], 'kreatyna z posiłkiem po treningu 20:30');
  assert.deepEqual(times('2027-03-17'), ['R 16:40–17:40', 'U 17:40–18:40', 'W 18:40–19:40']);
  assert.equal(at('2027-03-17', '19:52').title, 'Czas wolny · białko (dieta NT)');
  // D-123: 19.03 — dzień przed egzaminem (wolne od pracy, bez treningu): nauka do 18:40, potem czas wolny
  assert.equal(dayPlan('2027-03-19').variant, 'd123_1903');
  assert.deepEqual(times('2027-03-19').slice(-2), ['Q 16:40–17:33', 'U 17:40–18:40']);
  assert.deepEqual(line('2027-03-19').filter(l => l >= '17:33' && l < '20:35'), ['17:33–17:40 Zmywanie popołudniowe', '17:40–18:40 Nauka MPW', '18:40–20:15 Czas wolny', '20:15–20:25 Białko (dieta NT)', '20:25–20:45 Wieczorne mycie głowy i suszenie']);
  // D-123: egzamin MPW 20.03 (start 11:00) — blok egzaminu 08:00–15:23, bez bloków nauki; dalej zwykła sobota
  assert.deepEqual([SRC.mpw.exam, SRC.mpw.examTime], ['2027-03-20', '11:00']);
  assert.deepEqual([times('2027-03-20').length, times('2027-03-20', cfaByDay).length], [0, 0]);
  assert.equal(resolveDay('2027-03-20').slots.filter(s => s.block === 'egzamin').length, 7);
  for (const d of ['2027-02-20', '2027-02-21', '2027-03-17', '2027-03-19']) assert.equal(resolveDay(d).training, null, `${d}: brak sesji`);
});

test('D-120, D-123: „Praca” 08:00–15:23 w dni robocze od 01.02.2027 (styczeń wolny; bez świąt, weekendów i dni wolnych 19.03, 10–13.05, 17–31.05 — D-136); 2026 — „Czas własny”', () => {
  const work = d => resolveDay(d).slots.filter(s => s.role === 'cfa' && s.title === 'Praca').length;
  assert.deepEqual([SRC.week.work.from, SRC.week.work.leave], ['2027-02-01', ['2027-03-19', '2027-05-10', '2027-05-11', '2027-05-12', '2027-05-13', '2027-05-17', '2027-05-18', '2027-05-19', '2027-05-20', '2027-05-21', '2027-05-24', '2027-05-25', '2027-05-26', '2027-05-28', '2027-05-31']]);
  for (const d of ['2027-02-01', '2027-02-02', '2027-03-17', '2027-03-18', '2027-05-07', '2027-05-14', '2027-06-01', '2027-12-31']) assert.equal(work(d), 7, d);
  for (const d of ['2026-12-23', '2027-01-01', '2027-01-04', '2027-01-29', '2027-01-06', '2027-01-09', '2027-03-19', '2027-03-29', '2027-05-10', '2027-05-13', '2027-05-17', '2027-05-27', '2027-05-31', '2027-12-24']) assert.equal(work(d), 0, d);
});

test('D-120: kontrola planu dnia (tools/verify/day_check.mjs) — każdy dzień do 31.12.2027 bez błędów', () => {
  const out = execFileSync('node', ['tools/verify/day_check.mjs'], { cwd: new URL('../../', import.meta.url).pathname, encoding: 'utf8' });
  assert.match(out, /BŁĘDÓW: 0/);
  assert.ok(!/KOLACJA W TRAKCIE|kolacja .* w trakcie bloku/.test(out));
});
