"""Zrzuty wzorcowe prototypu „Horyzont 2027” do docs/horyzont/wzory (WebP).

  node docs/horyzont/prototyp/build.mjs                      # najpierw budowa do dist/prototyp
  python3 docs/horyzont/prototyp/zrzuty.py [katalog strony] [katalog wyjściowy] [filtr nazwy]

Nazwa pliku: <ekran>-<szerokość><motyw>.webp, np. nauka-dzien-390d.webp (d = ciemny, l = jasny).
Żeby pliki były małe, zrzuty nie mają ziarna w tle (w prototypie jest: style/ziarno.png), a długie ekrany nie mają dolnego paska; pasek
widać na zrzutach samego okna (np. dzis-trening). Plan na zrzutach pochodzi z repozytorium, odhaczenia, ciężary i stany są przykładowe (src/store.js), a pielęgnacja ma teksty zastępcze.
"""
import asyncio, io, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

REPO = Path(__file__).resolve().parents[3]
STRONA = Path(sys.argv[1]) if len(sys.argv) > 1 else REPO / 'dist/prototyp'
CEL = Path(sys.argv[2]) if len(sys.argv) > 2 else REPO / 'docs/horyzont/wzory'
FILTR = sys.argv[3] if len(sys.argv) > 3 else ''
WT, NAUKA = ('2027-01-12', '16:52'), ('2027-01-12', '17:05')

# nazwa, (data, godzina), moduł, parametry adresu, wysokość strony w px (0 = samo okno)
EKRANY = [
    # etap 2, zrobiony: wzór do porównań
    ('dzis-nauka', WT, 'dzis', {}, 2400), ('dzis-cfa-zadania', ('2026-12-22', '12:25'), 'dzis', {}, 0), ('dzis-trening', ('2027-01-12', '18:41'), 'dzis', {}, 0),
    ('dzis-obiad', ('2027-01-13', '16:25'), 'dzis', {}, 0), ('dzis-studia', ('2027-01-09', '10:20'), 'dzis', {}, 0), ('dzis-egzamin', ('2027-03-20', '10:15'), 'dzis', {}, 0), ('dzis-dzien', WT, 'dzis', {'s': 'dzien'}, 2400),
    # etap 3
    ('nauka-dzien', NAUKA, 'nauka', {}, 2600), ('nauka-cfa', ('2027-04-07', '15:45'), 'nauka', {'plan': 'cfa'}, 1800), ('nauka-zalegle', NAUKA, 'nauka', {'w': 'zalegle'}, 1800),
    ('nauka-harmonogram', NAUKA, 'nauka', {'w': 'harmonogram'}, 2000), ('nauka-kalendarz', NAUKA, 'nauka', {'w': 'kalendarz'}, 1700), ('nauka-bledy', NAUKA, 'nauka', {'w': 'bledy'}, 1700),
    ('nauka-plan', NAUKA, 'nauka', {'w': 'plan'}, 2600), ('nauka-praca', NAUKA, 'nauka', {'plan': 'pra'}, 1900), ('nauka-arkusz', ('2027-02-21', '16:45'), 'nauka', {}, 1600),
    ('trening-sesja', ('2027-01-12', '18:41'), 'trening', {}, 2800), ('trening-statystyki', ('2027-01-12', '18:41'), 'trening', {'w': 'stat'}, 2400), ('trening-historia', ('2027-01-12', '18:41'), 'trening', {'w': 'hist'}, 1700),
    ('zapasy-stany', WT, 'dieta', {'w': 'zapasy'}, 2400), ('zapasy-zakupy', WT, 'dieta', {'w': 'zapasy', 's': 'zakupy'}, 2200),
    ('skupienie-nauka', WT, 'skupienie', {}, 0), ('skupienie-trening', ('2027-01-12', '18:41'), 'skupienie', {'t': '1'}, 0),
    # etap 4
    ('tydzien', WT, 'dzis', {'s': 'tydzien'}, 1900), ('rok', WT, 'dzis', {'s': 'rok'}, 1800), ('stojak', WT, 'stojak', {}, 0),
    # etap 5
    ('dieta-posilki', WT, 'dieta', {}, 2600), ('suplementacja', WT, 'dieta', {'w': 'suplementy'}, 2400), ('mealprep', WT, 'dieta', {'w': 'mealprep'}, 2400), ('pielegnacja', WT, 'wiecej', {'w': 'pielegnacja'}, 1600),
    ('kalendarz', WT, 'wiecej', {'w': 'kalendarz'}, 1900), ('rekompozycja', WT, 'wiecej', {'w': 'rekompozycja'}, 2200), ('bezpieczenstwo', WT, 'wiecej', {'w': 'bezpieczenstwo'}, 2200),
    ('wiecej', WT, 'wiecej', {}, 1700), ('dane', WT, 'wiecej', {'w': 'dane'}, 1400), ('ustawienia', WT, 'wiecej', {'w': 'ustawienia'}, 1700),
]
JASNE = {'dzis-nauka', 'dzis-dzien', 'nauka-dzien', 'nauka-plan', 'trening-sesja', 'zapasy-stany', 'dieta-posilki', 'wiecej', 'tydzien'}


class Cichy(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main():
    CEL.mkdir(parents=True, exist_ok=True)
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Cichy, directory=str(STRONA)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    razem = 0
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for w, okno_h, skala in ((390, 844, 1.2), (1440, 900, .66)):
            ctx = await b.new_context(viewport={'width': w, 'height': okno_h}, device_scale_factor=skala, reduced_motion='reduce', locale='pl-PL', timezone_id='Europe/Warsaw')
            p = await ctx.new_page(); bledy = []
            p.on('pageerror', lambda e: bledy.append(str(e)))
            await p.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); await p.wait_for_function('window.__h && document.querySelector("#tresc").childElementCount')
            await p.add_style_tag(content=':root{--ziarno:linear-gradient(transparent,transparent)!important}#demo{display:none!important}body.bez-paska #dok{display:none!important}')
            for motyw in ('dark', 'light'):
                for nazwa, (d, g), mod, par, wys in EKRANY:
                    if FILTR not in nazwa or (motyw == 'light' and nazwa not in JASNE): continue
                    if mod == 'stojak': await p.set_viewport_size({'width': 844 if w == 390 else w, 'height': 390 if w == 390 else okno_h})
                    await p.evaluate('([d, g, m, p, mo, dl]) => { __h.ustawMotyw(mo); document.body.classList.toggle("bez-paska", dl); __h.chwila(d, g, m, p); }', [d, g, mod, par, motyw, wys > 0])
                    await p.evaluate('document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))')
                    pelna = await p.evaluate('document.documentElement.scrollHeight')
                    png = await p.screenshot(full_page=wys > 0, clip={'x': 0, 'y': 0, 'width': w, 'height': min(wys, pelna)} if wys else None)
                    f = CEL / f'{nazwa}-{w}{motyw[0]}.webp'; Image.open(io.BytesIO(png)).convert('RGB').save(f, 'WEBP', quality=43, method=6); razem += f.stat().st_size
                    if mod == 'stojak': await p.set_viewport_size({'width': w, 'height': okno_h})
            assert not bledy, bledy
            await ctx.close()
        await b.close()
    srv.shutdown(); print(f'{len(list(CEL.glob("*.webp")))} plików, zapisane teraz {razem / 1024:.0f} KB')

asyncio.run(main())
