// ESLint (D-115, fundament jakości T3): zalecane reguły + reguły kodujące pułapki z tabeli w docs/PULAPKI.md.
// Uruchomienie: `npm run lint` (także w workflow „Testy 2027”). Wyjątek od reguły — tylko komentarzem `eslint-disable-next-line <reguła> -- <powód>`.
import js from '@eslint/js';
import globals from 'globals';

// Pułapki w kodzie przeglądarki (src/)
const SRC_SYNTAX = [
  { selector: "CallExpression[callee.property.name=/^(append|prepend|after|before|replaceChildren)$/] > LogicalExpression.arguments",
    message: 'el.append(cond && x) wyświetla „false”/„null” — użyj add() z ui/dom.js.' },
  { selector: "CallExpression[callee.property.name=/^(append|prepend|after|before|replaceChildren)$/] > ArrayExpression.arguments",
    message: 'Tablica w append() wstawia jej tekst — użyj add() albo rozwinięcia (...).' },
  { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: 'Bez insertAdjacentHTML (§3.8) — budowanie przez h().' },
  { selector: "CallExpression[callee.object.name='document'][callee.property.name=/^write(ln)?$/]", message: 'Bez document.write (§3.8).' },
  { selector: "CallExpression[callee.property.name='reload'][callee.object.name='location']",
    message: 'Bez automatycznego location.reload() (D-057) — tylko po zgodzie użytkownika („Nowa wersja — odśwież”).' },
  { selector: "CallExpression[callee.property.name='addEventListener'][arguments.0.value='scroll']",
    message: 'Bez kodu w zdarzeniu scroll (D-112) — IntersectionObserver albo zapis pozycji przy zmianie trasy.' },
  { selector: "CallExpression[callee.property.name='startViewTransition']",
    message: 'View Transitions tylko przy zmianie motywu (D-110) — trasy: animacja CSS main[data-enter].' },
  { selector: "MemberExpression[object.object.name='SRC'][object.property.name='week'][property.name='days']",
    message: 'Typ dnia zawsze przez dayPlan(date) z resolver.js (wyjątki dat, D-087), nie SRC.week.days[…].' },
  { selector: "NewExpression[callee.name='Store']", message: 'Nowe instancje Store tylko przez attachStore() w app.js (D-107/B10).' },
  { selector: ":not(CallExpression[callee.name='checkInput']) > CallExpression[callee.name='h'][arguments.0.value='input'] > ObjectExpression > Property[key.name='type'][value.value='checkbox']",
    message: 'Pole wyboru zawsze przez checkInput(h("input", …)) z ui/check.js (D-119, D-124).' },
  { selector: "CallExpression[callee.name='h'] :matches(Literal[value=/(?![↔↕™©®])\\p{Extended_Pictographic}/u], TemplateElement[value.raw=/(?![↔↕™©®])\\p{Extended_Pictographic}/u])",
    message: 'Bez emoji w interfejsie (D-124) — icon() z ui/icons.js, teksty źródłowe przez rich() z ui/text.js.' },
];

export default [
  { ignores: ['docs/horyzont/prototyp/**', 'dist/**', 'node_modules/**', 'src/ui/icons.js', '**/__pycache__/**'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      'no-unused-vars': ['error', { ignoreRestSiblings: true, caughtErrors: 'none' }],
      // stała użyta przed deklaracją w tym samym zakresie = ReferenceError (strefa martwa) — pułapki „const po return <widok>()” i „const show”
      'no-use-before-define': ['error', { functions: false, classes: true, variables: false }],
    },
  },
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'no-restricted-syntax': ['error', ...SRC_SYNTAX],
      'no-restricted-properties': ['error',
        { property: 'innerHTML', message: 'Bez innerHTML (§3.8) — h() / textContent.' },
        { property: 'outerHTML', message: 'Bez outerHTML (§3.8).' }],
      'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error',
    },
  },
  { files: ['src/sw.js', 'src/**/*.worker.js'], languageOptions: { globals: { ...globals.serviceworker } } },
  {
    files: ['tools/**/*.mjs', 'tests/**/*.mjs', 'eslint.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // generator dokumentów (D-122): pakiet przeglądarkowy z modułów aplikacji — DOM tylko przez h(), bez innerHTML
    files: ['tools/pdf/entry.mjs'],
    languageOptions: { globals: { ...globals.browser } },
    rules: { 'no-restricted-properties': ['error', { property: 'innerHTML', message: 'Bez innerHTML (§3.8) — h() / textContent.' }] },
  },
  {
    // build: podstawianie znaczników tylko funkcją — `$&` w kodzie psuło 2027.html (pułapka „String.replace(marker, kod)”)
    files: ['tools/build.mjs'],
    rules: { 'no-restricted-syntax': ['error', { selector: "CallExpression[callee.property.name=/^replace(All)?$/][arguments.length=2] > :not(ArrowFunctionExpression, FunctionExpression, Literal).arguments:nth-child(2)",
      message: 'W buildzie podstawiaj funkcją: text.replace(mark, () => value).' }] },
  },
];
