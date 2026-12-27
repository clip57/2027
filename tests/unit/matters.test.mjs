// D-134: Sprawy i zegary planu — terminy liczone od startu planu, własne sprawy z `setting`, kalendarz .ics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { board, clash, clocks, near, ownMatters } from '../../src/core/calc/matters.js';
import { buildIcs, planEvents } from '../../src/core/ics.js';

const NOW = new Date('2026-12-25T12:00:00Z'), by = (s, d) => Object.fromEntries(clocks(s, d).map(x => [x.id, x]));
const own = (o = {}) => ({ text: 'Wizyta', date: '2027-01-12', time: '16:45', min: 60, note: '', done: false, ...o });

test('zegary: daty z planu (start 24.11, Faza 2 od 11.01)', () => {
  const c = by({}, '2026-12-25'), span = id => `${c[id].from} ${c[id].date}`;
  assert.equal(span('rdl'), '2026-12-22 2027-01-04'); assert.equal(span('rir8'), '2027-01-11 2027-01-17'); assert.equal(span('tempo2'), '2027-01-25 2027-01-31');
  assert.equal(span('mela'), '2027-01-12 2027-01-19'); assert.equal(span('d3'), '2027-02-02 2027-02-16');
  assert.deepEqual([c['mpw-oplata'].date, c['cfa-rejestracja'].date, c['cfa-termin'].date], ['2027-03-05', '2027-02-10', '2027-02-16']);
});
test('zegary powtarzalne liczą się od ostatniego wykonania', () => {
  assert.equal(by({ 'zegar:bia': '2027-01-10' }, '2027-01-20').bia.date, '2027-03-07'); assert.equal(by({ 'body.biodra:2027-01-10': 100 }, '2027-01-20').obwody.from, '2027-02-07');
});
test('grupy: po terminie, teraz, później, zrobione; nieobowiązkowe po terminie znikają', () => {
  const s = { 'sprawa:a': own({ date: '2027-01-10' }), 'sprawa:b': own(), 'sprawa:c': own({ date: '2027-02-20' }), 'sprawa:d': own({ done: true }), 'sprawa:x': null, 'sprawa:y': { text: 'bez daty' }, 'zegar:rdl': true }, b = board(s, '2027-01-12');
  assert.deepEqual(b.late.filter(x => x.own).map(x => x.id), ['a']); assert.ok(b.now.some(x => x.id === 'b') && b.later.some(x => x.id === 'c')); assert.deepEqual(b.done.map(x => x.id).sort(), ['d', 'rdl']);
  assert.ok(![...b.late, ...b.now].some(x => x.id === 'rir3'), 'kalibracja z 3. tygodnia nie zostaje jako zaległa'); assert.equal(ownMatters(s).length, 4);
  const n = near(s, '2027-01-12').map(x => x.id); assert.ok(n.includes('b') && !n.includes('c')); assert.ok(near({}, '2027-01-12').every(x => x.id !== 'mela' || x.brief), 'krótka nazwa bez nazwy preparatu (D-041)');
});
test('kolizja z planem dnia tylko dla godziny w zajęciach', () => {
  assert.ok(clash('2027-01-12', '16:45', 60).length > 0); assert.deepEqual(clash('2027-01-12', '', 60), []); assert.deepEqual(clash('2027-01-12', '04:00', 30), []); assert.deepEqual(clash('2020-01-01', '10:00'), []);
});
test('.ics: terminy, egzaminy i sprawy niezależnie od okresu, studia, praca i Poranek', () => {
  const s = { 'sprawa:a': own({ text: 'Wizyta, kontrola' }), 'sprawa:b': own({ time: null }), 'sprawa:c': own({ done: true }) }, { text, count } = buildIcs('2026-12-25', 7, ['todo'], NOW, s), t = text.replace(/\r\n /g, '');
  const n = x => (t.match(new RegExp(x, 'g')) || []).length; assert.equal(n('BEGIN:VEVENT'), count); assert.equal(n('BEGIN:VALARM'), count); assert.equal(new Set(t.match(/^UID:.*$/gm)).size, count);
  assert.match(t, /SUMMARY:Wizyta\\, kontrola/); assert.match(t, /DTSTART;TZID=Europe\/Warsaw:20270112T164500/); assert.match(t, /UID:sprawa-b@p2027\r\nDTSTAMP:\w+\r\nDTSTART;VALUE=DATE:20270112/); assert.ok(!/sprawa-c/.test(t));
  assert.match(t, /DTSTART;VALUE=DATE:20270513/); assert.match(t, /TRIGGER:-PT159H/); assert.match(t, /SUMMARY:Egzamin MPW 11:00/);
  const one = (d, k) => planEvents(d, [k], NOW).join('\n'), c = x => (x.match(/BEGIN:VEVENT/g) || []).length;
  assert.equal(c(one('2027-02-06', 'studies')), 1); assert.match(one('2027-02-06', 'studies'), /T080000[\s\S]*T152300/);
  assert.equal(c(one('2027-01-09', 'studies')), 0, 'D-136: zjazd III 23–24.01'); assert.match(one('2027-01-23', 'studies'), /T101000[\s\S]*T173300/); assert.match(one('2027-01-24', 'studies'), /T122000[\s\S]*T173300/);
  assert.equal(c(one('2027-04-11', 'thesis')), 0, 'D-136: bez pisania w kwietniu'); assert.match(one('2027-01-04', 'thesis'), /SUMMARY:Pisanie pracy magisterskiej/); assert.match(one('2027-05-17', 'thesis'), /SUMMARY:Pisanie pracy dyplomowej/);
  assert.match(one('2027-01-12', 'morning'), /T070000/); assert.equal(one('2026-11-23', 'morning'), '');
});
