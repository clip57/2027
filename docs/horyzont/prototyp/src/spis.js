// Spis: gdzie w nowym wyglądzie są informacje z obecnego. Bez pomijania różnic.
import { h, znak, nb, guzik } from './kit.js';

const M = [
  ['mpw', 'Dziś', ['dzis', {}], ['Dzień, faza, trening, kalorie i typ diety', 'Bieżący punkt i czas do jego końca', 'Strony, akty, artykuły i zadania bloku albo ćwiczenie z ciężarem, powtórzeniami, RIR i przerwą, albo posiłek z gramaturą', 'Dawki tej pory z odhaczaniem', 'Kolejne punkty z pełnymi szczegółami', 'Wymaga uwagi, liczby dnia, jutro'],
    ['Cały dzień, tydzień i rok na osi czasu', 'Wskazówka, kryterium, powiązane bloki i materiały (na komputerze od razu)', 'Tryb skupienia i widok na stojak'],
    ['Kalorie pokazane do 3 razy', 'Liczba bloków pokazana 3–4 razy', 'Stan zapasów i liczba dawek pokazane po 2 razy', 'Skróty powtarzające nawigację', 'Podsumowanie wieczorne zastępują liczby dnia i „Jutro”, widoczne cały dzień']],
  ['cfa', 'Nauka: MPW i CFA', ['nauka', {}], ['Dni do egzaminu, data, godzina i arkusz', 'Wszystkie bloki planu dzień po dniu na jednym wykresie', 'Bloki, godziny, zaległe, realizacja z 14 dni', 'Przy każdym bloku: źródło, strony PDF i druku, strony w zbiorze aktów, artykuły, numery zadań, strona klucza, liczba stron albo pytań, numer i tryb'],
    ['Zadania, wskazówka, kryterium ukończenia, pytanie z odpowiedzią, zakres KNF, powtórki, powiązane bloki, materiały', 'Zaległe, harmonogram z filtrami, kalendarz, dziennik błędów', 'Plan: postęp, tempo, etapy, arkusze, źródła ze stronami, obszary KNF, działy CFA, kategorie i tryby'],
    ['Postęp MPW pokazany na pięć sposobów: jest jeden wykres i cztery liczby', 'Szacowana data końca: przy nierównym planie wychodziła nawet o kilka miesięcy za późno, choć nic nie było zaległe. Zastąpiło ją tempo potrzebne do końca i realizacja z 14 dni']],
  ['tre', 'Trening', ['trening', {}], ['Sesje tygodnia z liczbą serii', 'Rozgrzewka z dawkami', 'Każde ćwiczenie: serie i powtórzenia, RIR, przerwa, zakres ruchu, progresja, uwagi', 'Ostatni wynik, szacowany 1RM i jego przebieg', 'Ciężar, powtórzenia i RIR każdej serii do wpisania'],
    ['Technika, ustawienie, błędy, schemat ruchu i wideo', 'Mięśnie sesji, objętość, rekordy, postęp ćwiczenia, historia', 'Zasady, trzy poziomy kolana, protokół sauny, rower i basen', 'Tryb skupienia z licznikiem przerwy'],
    []],
  ['jed', 'Dieta, zapasy, meal prep', ['dieta', {}], ['Kalorie i makroskładniki dnia, posiłku i każdego składnika', 'Gramatura i miary domowe', 'Składniki, których zapas się kończy', 'Lista zakupów: ile, jakie opakowanie i do kiedy', 'Kroki przygotowania według godziny, składniki na jutro'],
    ['Różnice między fazami, zamienniki, przyprawy', 'Szczegóły pozycji w zapasach', 'Minutniki, sprzęt i testy, uzasadnienia kroków'], []],
  ['daw', 'Suplementy i pielęgnacja', ['dieta', { w: 'suplementy' }], ['Pory dnia, nazwy, postać i dawki', 'Następna pora i czas do niej', 'Regularność z 28 dni', 'Na ile dni wystarczy każdy preparat', 'Kroki pielęgnacji na dziś'],
    ['Tydzień, produkty i cały plan pielęgnacji'], []],
  ['neu', 'Kalendarz, rekompozycja, bezpieczeństwo', ['wiecej', { w: 'kalendarz' }], ['Nauka, treningi, studia, zakupy i terminy każdego dnia miesiąca', 'Faza, kalorie dzień po dniu', 'Limit przechowywania, poziom dowodów i warunki każdego z 71 produktów'],
    ['24 sekcje planu rekompozycji z wyszukiwaniem', 'Pełna tabela i 11 rozdziałów poradnika'], ['Jeden kolor MPW w całej aplikacji zamiast dwóch']],
];
const BEZ = [['Nauka', 'eksport i import dziennika błędów'], ['Zapasy', 'dodawanie i edycja pozycji, import paragonu, operacje zbiorcze, cofanie, kopia stanów'], ['Szukanie', 'paleta poleceń w całej aplikacji'], ['Dane', 'synchronizacja plikiem i w chmurze, kopie, przypomnienia w kalendarzu, diagnostyka, aktualizacja'], ['Ustawienia', 'zapamiętanie wyborów na urządzeniu, wybór kart w „Dziś”, a w obecnym wyglądzie także akcent i głęboka czerń'], ['Druk', 'arkusze A4 z bezpieczeństwa i rekompozycji']];
const kol = (zn, n, l) => l.length > 0 && h('div', {}, h('h4', {}, znak(zn, 20), n), h('ul', {}, l.map(x => h('li', {}, nb(x)))));
export function spis(root, ctx) {
  root.append(h('section', { class: 'kd spis' }, h('h2', { class: 'kd-t' }, 'Gdzie są informacje'), h('p', { class: 'spis-w' }, 'Od razu znaczy bez klikania, najwyżej po przewinięciu.'),
    M.map(([dz, n, [m, p], a, b, c]) => h('section', { class: 'spis-m', 'data-dz': dz }, h('header', {}, h('h3', {}, n), guzik('Otwórz', () => ctx.go(m, p), { cls: 'is-m', zn: 'prawo', 'aria-label': `Otwórz: ${n}` })), h('div', { class: 'spis-k' }, kol('oko', 'Od razu', a), kol('dotyk', 'Jedno dotknięcie', b), kol('minus', 'Usunięte albo zastąpione', c)))),
    h('section', { class: 'spis-b' }, h('h3', {}, 'Zostaje w aplikacji, choć prototyp tego nie pokazuje'), h('dl', { class: 'opis' }, BEZ.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))))));
}
