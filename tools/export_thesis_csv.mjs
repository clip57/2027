// D-123, D-136: eksport planu pisania obu prac do CSV — bloki z planu dnia (`resolveDay`: `week.thesis`, z nazwą pracy i etapem;
// minione poranki 12 i 13.12.2026 z `week.blocks`) od podanej daty (domyślnie dziś) do końca kalendarza. Dwa pliki: PRACA_DYPLOMOWA_BLOKI.csv
// (wiersz = blok, suma narastająco) i PRACA_DYPLOMOWA_DNI.csv (wiersz = dzień: bloki, netto, bloki nauki CFA / MPW tego dnia, uwagi).
// Układ jak w `export_plans_csv.mjs`: UTF-8 z BOM, separator „,”, końce wierszy CRLF.
// Użycie: node tools/export_thesis_csv.mjs <katalog wyjściowy> [od RRRR-MM-DD] — pliki poza repozytorium.
import fs from 'node:fs';
import path from 'node:path';
import { cfaByDay, mpwByDay } from '../src/core/data.js';
import { resolveDay, thesisInfo, PLAN_END } from '../src/core/resolver.js';
import { range, dayName, weekday, today, isValidDay } from '../src/core/dates.js';

const [out, from = today()] = process.argv.slice(2);
if (!out || !isValidDay(from)) { console.error('Użycie: node tools/export_thesis_csv.mjs <katalog wyjściowy> [od RRRR-MM-DD]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const cell = v => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const write = (file, cols, rows) => {
  fs.writeFileSync(path.join(out, file), '\ufeff' + [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\r\n') + '\r\n', 'utf8');
  console.log(`${file}: ${rows.length} wierszy`);
};
const min = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hm = x => `${Math.floor(x / 60)} h ${String(x % 60).padStart(2, '0')} min`;
const kind = (d, th) => (weekday(d) <= 5 ? (th[0].from < '15:23' ? 'dzień wolny od pracy' : 'dzień roboczy — po pracy') : th.length >= 7 ? 'weekend — cały dzień' : 'weekend — rano');

const part = s => (s.thesis ? thesisInfo().parts[s.thesis].short : 'Praca dyplomowa');

const blocks = [], days = [];
let total = 0;
for (const d of range(from, PLAN_END)) {
  const r = resolveDay(d), th = r.slots.filter(s => s.block === 'praca');
  if (!th.length) continue;
  const net = th.reduce((a, s) => a + min(s.to) - min(s.from), 0), base = { data: d, dzien: dayName(d), rodzaj: kind(d, th) };
  th.forEach((s, i) => {
    total += min(s.to) - min(s.from);
    blocks.push({ nr: blocks.length + 1, ...base, praca: part(s), etap: s.thesis ? s.desc : '', blok_dnia: `${i + 1}/${th.length}`, od: s.from, do: s.to, minuty: min(s.to) - min(s.from), narastajaco_min: total, narastajaco: hm(total) });
  });
  const study = [...(cfaByDay[d] || []).map(b => ['CFA', b]), ...(mpwByDay[d] || []).map(b => ['MPW', b])]
    .sort((a, b) => a[1].godz.localeCompare(b[1].godz)).map(([p, b]) => `${p} ${b.blok} ${b.godz}`);
  days.push({ ...base, praca: [...new Set(th.map(part))].join('; '), etapy: [...new Set(th.filter(s => s.thesis).map(s => s.desc))].join('; '), bloki: th.length, godziny: th.map(s => `${s.from}–${s.to}`).join('; '), netto_min: net, netto: hm(net), narastajaco_min: total, narastajaco: hm(total),
    nauka_cfa_mpw: study.join('; '), uwagi: r.blocks && r.blocks.kind !== 'praca' ? r.blocks.short : '' });
}
write('PRACA_DYPLOMOWA_BLOKI.csv', ['nr', 'data', 'dzien', 'rodzaj', 'praca', 'etap', 'blok_dnia', 'od', 'do', 'minuty', 'narastajaco_min', 'narastajaco'], blocks);
write('PRACA_DYPLOMOWA_DNI.csv', ['data', 'dzien', 'rodzaj', 'praca', 'etapy', 'bloki', 'godziny', 'netto_min', 'netto', 'narastajaco_min', 'narastajaco', 'nauka_cfa_mpw', 'uwagi'], days);
console.log(`Razem: ${days.length} dni, ${blocks.length} bloków, ${hm(total)} netto (${days[0]?.data} – ${days.at(-1)?.data})`);
