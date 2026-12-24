"""D-127: styl aplikacji w zestawach testów. Aplikacja startuje w „Horyzoncie”; zestawy pisane dla wcześniejszego układu wybierają styl jawnie.
LOOK=instrument (domyślnie tutaj) — „Poprzedni”, ustawiany raz na kartę (wybór przyciskiem w teście zostaje po przeładowaniu);
LOOK=horyzont — „Horyzont” na wszystkich ekranach;
LOOK=moduly — moduły w „Horyzoncie”, a „Dziś” (D-126), Nauka (D-128), Trening i grupa Dieta (D-129), Kalendarz, Pielęgnacja, „Więcej”, Ustawienia, Bezpieczeństwo i Rekompozycja (D-131) — przebudowane w „Horyzoncie” — w poprzednim układzie (zmiana przy każdej zmianie trasy): Dane, okna i reszta w stylu domyślnym.
„Dziś” i dolny pasek w „Horyzoncie” sprawdza horyzont_dzis.py, Naukę — horyzont_moduly.py, dalsze moduły — horyzont_trening.py, horyzont_zapasy.py, horyzont_dieta.py itd. oraz horyzont_ekrany.py."""
import os
from playwright.async_api import Browser

LOOK = os.environ.get('LOOK') or 'instrument'
assert LOOK in ('instrument', 'horyzont', 'moduly'), f'LOOK={LOOK}'
HZ = LOOK != 'instrument'          # moduły w „Horyzoncie”
_RAZ = f"try {{ if (!sessionStorage.getItem('t.look')) {{ sessionStorage.setItem('t.look', '1'); if (!localStorage.getItem('p2027.look')) localStorage.setItem('p2027.look', '{LOOK}'); }} }} catch (e) {{}}"
# Zapis tylko przy zmianie stylu (ostatni w sessionStorage): w pliku file:// odczyt localStorage na samym początku przeładowanej strony bywa pusty
_TRASA = """(() => { const ust = () => { try { const hz = !/^(#\\/?)?(dzis|cfa|mpw|trening|zapasy|dieta|suplementy|mealprep|stojak|praca|kalendarz|pielegnacja|wiecej|ustawienia|bezpieczenstwo|rekompozycja|$)/.test(location.hash), w = hz ? 'horyzont' : 'instrument';
  if (sessionStorage.getItem('t.look') !== w) { sessionStorage.setItem('t.look', w); localStorage.setItem('p2027.look', w); }
  const r = document.documentElement; if (r) { if (hz) r.setAttribute('data-look', 'horyzont'); else r.removeAttribute('data-look'); } } catch (e) {} };
  ust(); addEventListener('hashchange', ust, true); addEventListener('popstate', ust, true); })()"""
SET = _TRASA if LOOK == 'moduly' else _RAZ
_new_context = Browser.new_context

async def _with_look(self, **k):
    ctx = await _new_context(self, **k); await ctx.add_init_script(SET); return ctx

def install():
    if Browser.new_context is not _with_look: Browser.new_context = _with_look
install()
