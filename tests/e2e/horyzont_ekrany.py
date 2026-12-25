"""D-129 „Horyzont”, etapy 3–5: te same kontrole wyglądu dla każdego przebudowanego modułu — rozmiary okna 320–1920 px i pismo 125%, cele dotyku, język, kontrast z pikseli.
Uruchomienie: python3 tests/e2e/horyzont_ekrany.py [moduł…] [rozmiary] [jezyk] [kontrast]   (bez argumentów — wszystko; po trzy przeglądarki naraz). Działanie modułów: horyzont_trening.py i dalsze. Dane syntetyczne."""
import asyncio, os, re, sys
os.environ.setdefault('LOOK', 'horyzont')
from horyzont import URL, at, boot, contrast, ok, results
from horyzont_moduly import CUT, SMALL
from hz_seed import seed
from e2e import odmiana_zla
from playwright.async_api import async_playwright

DAY, TIME = '2027-01-12', '18:40'; D = (2027, 1, 12, 18, 40)
MORE = "document.querySelectorAll('main .hz-more > button[aria-expanded=\"false\"], main .hz-row-m[aria-expanded=\"false\"], main .hz-exp[aria-expanded=\"false\"]').forEach((e, i) => { if (i < 6) e.click(); }); document.querySelectorAll('main details:not([open])').forEach((e, i) => { if (i < 4) e.open = true; })"
# Moduł → (widoki, daty dodatkowe do kontroli języka)
MODS = {
  'dane': (['dane'], [(2026, 11, 23, 9, 0), (2028, 1, 3, 9, 0)]),
  'bezpieczenstwo': (['bezpieczenstwo', 'bezpieczenstwo?q=brokółów', 'bezpieczenstwo?m=tabela&s=Jaja', 'bezpieczenstwo?m=poradnik'] + [f'bezpieczenstwo?m=poradnik&g={i}' for i in range(11)], [(2026, 11, 23, 9, 0)]),
  'rekompozycja': (['rekompozycja', 'rekompozycja?q=sen'] + [f'rekompozycja?s=s{i}' for i in range(1, 25)], [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 5, 13, 19, 0), (2027, 12, 31, 20, 0), (2028, 1, 3, 9, 0)]),
  'wiecej': (['wiecej', 'ustawienia'], [(2026, 11, 23, 9, 0), (2027, 5, 13, 19, 0), (2027, 12, 31, 21, 0), (2028, 1, 3, 9, 0)]),
  'pielegnacja': (['pielegnacja', 'pielegnacja?d=2027-01-10', 'pielegnacja?v=tydzien', 'pielegnacja?v=tydzien&d=2027-01-05', 'pielegnacja?v=produkty', 'pielegnacja?v=plan', 'pielegnacja?v=fokus&p=rano', 'pielegnacja?d=2026-11-23'], [(2026, 11, 23, 9, 0), (2026, 12, 6, 21, 0), (2027, 5, 13, 19, 0), (2028, 1, 3, 9, 0)]),
  'kalendarz': (['kalendarz', 'kalendarz?m=2027-03&d=2027-03-20', 'kalendarz?m=2026-11', 'kalendarz?m=2027-06&k=thesis', 'kalendarz?m=2026-12&d=2026-12-24', 'kalendarz?m=2027-12&d=2027-12-31'],
    [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 5, 13, 19, 0), (2027, 12, 31, 20, 0), (2028, 1, 3, 9, 0)]),
  'czas': (['dzis?v=tydzien', 'dzis?v=tydzien&d=2026-11-24', 'dzis?v=tydzien&d=2027-03-20', 'dzis?v=tydzien&d=2027-12-31', 'dzis?v=rok', 'dzis?v=pomiary', 'dzis?v=sprawy', 'stojak'],
    [(2026, 11, 23, 9, 0), (2026, 12, 24, 23, 30), (2027, 1, 12, 7, 5), (2027, 1, 12, 18, 40), (2027, 3, 20, 12, 0), (2027, 7, 6, 13, 0), (2027, 12, 31, 20, 0), (2028, 1, 3, 9, 0)]),
  'trening': (['trening', 'trening?v=stat', 'trening?v=stat&r=28&ex=Reverse+crunch', 'trening?v=historia', 'trening?v=fokus', 'trening?d=2027-01-13', 'trening?d=2027-01-14', 'trening?d=2027-01-17', 'trening?d=2026-11-23', 'trening?d=2027-01-14&v=fokus'],
    [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 3, 28, 12, 0), (2027, 5, 13, 19, 0), (2027, 12, 31, 20, 0)]),
  'zapasy': (['zapasy', 'zapasy?s=shop&sort=urgent', 'zapasy?q=ma&c=Lunch', 'zapasy?q=qqq', 'zapasy?a=zakupy'], [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 12, 31, 20, 0), (2028, 1, 3, 9, 0)]),
  'mealprep': (['mealprep', 'mealprep?d=2027-01-13', 'mealprep?v=fokus', 'mealprep?d=2026-11-23', 'mealprep?d=2026-11-23&v=fokus'], [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 5, 13, 19, 0), (2027, 12, 31, 20, 0), (2028, 1, 3, 9, 0)]),
  'dieta': (['dieta', 'dieta?d=2027-01-14', 'dieta?f=0&w=NT', 'dieta?d=2026-11-23'], [(2026, 11, 23, 9, 0), (2026, 12, 24, 12, 0), (2027, 5, 13, 19, 0), (2028, 1, 3, 9, 0)]),
  'suplementy': (['suplementy', 'suplementy?d=2027-01-14', 'suplementy?d=2027-01-10', 'suplementy?d=2026-11-23'], [(2026, 11, 23, 9, 0), (2026, 12, 24, 23, 0), (2027, 5, 13, 19, 0), (2028, 1, 3, 9, 0)]),
}
HIDE = '.skip-link, .tabs, .lv, .toast, .appbar, .more-bar { display: none !important; } .hz-view .is-side { max-height: none !important; }'
async def start(pw, w, theme, big=False):
    b, pg, errs = await boot(pw, w, theme, at(*D)); await seed(pg, DAY, TIME, stock=True, care=True)
    if big: await pg.add_init_script("addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '125%'; })")
    return b, pg, errs
async def show(pg, r): await pg.goto(URL + '#/' + r); await pg.wait_for_selector('.hz-scene, .hz-sj, .hz-fh'); await pg.evaluate(MORE); await pg.wait_for_timeout(170)

async def run_rozmiary(pw, mods, sizes, big=False):
    b, pg, errs = await start(pw, sizes[0], 'light', big); wide, small, cut = [], [], []; n = 0
    for w in sizes:
        await pg.set_viewport_size({'width': w, 'height': 844 if w < 700 else 900}); await pg.goto(URL + '#/wiecej'); await pg.reload()
        for r in (r for m in mods for r in MODS[m][0]):
            await show(pg, r); k = f'{w} {r}'; n += 1
            if await pg.evaluate('document.documentElement.scrollWidth > innerWidth'): wide.append(k)
            small += [f'{k}: {x}' for x in await pg.evaluate(SMALL)]; cut += [f'{k}: {x}' for x in await pg.evaluate(CUT)]
    t = f"Ekrany {'+'.join(mods)}, okno {', '.join(map(str, sizes))} px{', pismo 125%' if big else ''} ({n} widoków)"
    for l, m in ((wide, 'bez przewijania w poziomie'), (cut, 'teksty mieszczą się w polach'), (small, 'cele dotyku ≥ 44 px'), (errs, 'brak błędów w konsoli')): ok(not l, f'{t}: {m} ({len(l)}: {l[:6]})')
    await b.close()

async def run_jezyk(pw, mods):
    b, pg, errs = await start(pw, 390, 'dark'); bad, k = [], 0
    for d in [D] + sorted({x for m in mods for x in MODS[m][1]}):
        await pg.clock.set_system_time(at(*d)); await pg.goto(URL + '#/wiecej'); await pg.wait_for_selector('.more-list, .hz-wg')
        for r in (r for m in mods if d == D or d in MODS[m][1] for r in MODS[m][0]):
            await show(pg, r); t = (await pg.evaluate("document.querySelector('main').innerText")).replace('\xa0', ' '); k += len(t)
            for x in re.findall(r'.{0,18}(?:\bnull\b|undefined|NaN|\bfalse\b|\btrue\b|\[object).{0,18}', t) + re.findall(r'\d{4}-\d\d-\d\d', t) + re.findall(r'.{0,12}\d %', t) + re.findall(r'[\U0001F300-\U0001FAFF]', t) + re.findall(r'.{0,12}(?: \. | ,|,,|\.\.(?!\.))', t) + re.findall(r'\d\.\d{1,2} (?:kg|g|ml|min)\b', t): bad.append(f'{d} {r}: „{x}”')
            z = odmiana_zla(t); bad += [f'{d} {r}: {x}' for x in (z if isinstance(z, (list, set, tuple)) else [z] if z else [])]
    ok(k > 1000 and not bad, f"Ekrany {'+'.join(mods)}, język: {k} znaków, uwag {len(bad)} ({bad[:8]})"); ok(not errs, f"Ekrany {'+'.join(mods)}, język: brak błędów w konsoli ({errs[:2]})"); await b.close()

async def run_kontrast(pw, mods, w, theme):
    b, pg, errs = await start(pw, w, theme); bad, n = [], 0
    for r in (r for m in mods for r in MODS[m][0]): await show(pg, r); n += await contrast(pg, r, bad, HIDE)
    await b.close(); seen = {}
    for x in bad: seen.setdefault(x.split('[')[-1], []).append(x)
    for v in list(seen.values())[:30]: print('   ', v[0], f'(×{len(v)}: {[x[:70] for x in v[1:9]]})' if len(v) > 1 else '')
    ok(not bad, f"Ekrany {'+'.join(mods)} {w} px {theme}: kontrast {n} wierszy tekstu z pikseli — poniżej progu: {len(bad)}"); ok(not errs, f"Ekrany {'+'.join(mods)} {w} px {theme}: brak błędów w konsoli ({errs[:2]})")

PARTS = {'rozmiary': lambda pw, m: [run_rozmiary(pw, m, (320, 375, 390)), run_rozmiary(pw, m, (768, 1000, 1280, 1440, 1920)), run_rozmiary(pw, m, (375, 1280), True)], 'jezyk': lambda pw, m: [run_jezyk(pw, m)],
  'kontrast': lambda pw, m: [run_kontrast(pw, m, w, t) for w in (390, 1280) for t in ('dark', 'light')]}
async def main():
    want = sys.argv[1:]; parts = [x for x in want if x in PARTS] or list(PARTS); mods = [x for x in want if x in MODS] or list(MODS)
    if bad_arg := set(want) - set(PARTS) - set(MODS): sys.exit(f'Nieznane części: {sorted(bad_arg)}')
    async with async_playwright() as pw:
        jobs = [j for m in mods for p in parts for j in PARTS[p](pw, [m])]
        for i in range(0, len(jobs), 3): await asyncio.gather(*jobs[i:i + 3])
    bad = [m for c, m in results if not c]
    print(f'\nHoryzont, ekrany: {len(results)} kontroli, błędów: {len(bad)}'); sys.exit(1 if bad else 0)

if __name__ == '__main__': asyncio.run(main())
