#!/usr/bin/env bash
# Strażnik wizualny w CI (D-115, T5 audytu 10.11): zrzuty wszystkich widoków (390 i 1280 px, motyw ciemny i jasny, oba style) dla commitu bazowego
# i bieżącego, zbudowanych na tej samej maszynie, i porównanie piksel w piksel (tools/visual/compare.py, z tolerancją szumu krawędzi).
# Użycie: tools/visual/ci.sh <commit bazowy> <katalog wyników>   (katalog: przed/, po/, roznice/ + podsumowanie.md)
# Kod wyjścia jak compare.py: 0 — bez zmian wyglądu, 1 — zmiany, 2 — brakujące zrzuty; 3 — zrzuty nie powstały (błąd narzędzia lub budowy, D-125). O tym, czy zmiana to błąd, decyduje workflow
# (osobna linia „[wygląd bez zmian]” w opisie commitu = każda różnica jest błędem).
set -euo pipefail
BASE="$1"; OUT="${2:-${TMPDIR:-/tmp}/wizualny}"
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
WT="$(mktemp -d)/baza"
git worktree add --detach "$WT" "$BASE" >/dev/null
fail() { echo "::error::Strażnik wizualny: $1 — niczego nie porównano"; exit 3; }
trap 'git -C "$ROOT" worktree remove --force "$WT" >/dev/null 2>&1 || true' EXIT
echo "Baza: $(git -C "$WT" log -1 --format='%h %s')"
(cd "$WT" && npm ci --silent --no-audit --no-fund && npm run -s build) || fail 'budowa commitu bazowego nie powiodła się'
rm -rf "$OUT"; mkdir -p "$OUT"
# D-127: oba style („Horyzont” i „Poprzedni”) — nazwy zrzutów „Horyzontu” kończą się na -hz
snap() { for look in horyzont instrument; do LOOK="$look" APP_ROOT="$1" python3 tools/visual/snap.py "$2" 390,1280 dark,light || return 1; done; }
snap "$WT" "$OUT/przed" || fail 'zrzuty commitu bazowego'
npm run -s build || fail 'budowa bieżącego commitu nie powiodła się'
snap "$ROOT" "$OUT/po" || fail 'zrzuty bieżącego commitu'
set +e; python3 tools/visual/compare.py "$OUT/przed" "$OUT/po" "$OUT/roznice"; rc=$?; set -e
exit $rc
