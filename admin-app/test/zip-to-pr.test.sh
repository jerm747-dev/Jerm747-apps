#!/usr/bin/env bash
# Runs .github/scripts/zip-to-pr.sh in DRY_RUN mode against a throwaway git repo.
# Usage (from the repo root): bash admin-app/test/zip-to-pr.test.sh
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
fail() { echo "FAIL: $*"; exit 1; }

cd "$T"
git init -q -b main repo && cd repo
git config user.name t; git config user.email t@t
mkdir -p .github/scripts jerm747-dev/public/sites/flowtainment jerm747-games/src jerm747-dev/public/sites/747-heavy/games/wave-run-747/assets jerm747-dev/public/sites/747-heavy/games/747gp/cars
cp "$ROOT/.github/scripts/zip-to-pr.sh" "$ROOT/.github/scripts/unzip-safe.py" .github/scripts/
echo old > jerm747-dev/public/sites/flowtainment/index.html
echo keep > jerm747-dev/public/sites/flowtainment/keep.txt
echo app > jerm747-games/src/App.jsx
echo v15 > jerm747-dev/public/sites/747-heavy/games/wave-run-747/index.html
git add -A && git commit -qm base

mk() { python3 -I - "$@" <<'PY'
import sys, zipfile
out, *pairs = sys.argv[1:]
with zipfile.ZipFile(out, "w") as z:
    for p in pairs:
        name, data = p.split("=", 1)
        z.writestr(name, data)
PY
}
mkdir -p inbox/flowtainment inbox/games inbox/nowhere inbox/waverun-heavy inbox/747gp-heavy inbox/waverun-games inbox/747gp-games
# 1. wrapped in one folder -> wrapper stripped
mk inbox/flowtainment/Flow\ v3.zip "flowtainment-v3/index.html=new" "flowtainment-v3/art/a.txt=a" "__MACOSX/._x=junk"
# 2. zip of src/ for games -> src/ kept because jerm747-games/src exists
mk inbox/games/fix.zip "src/App.jsx=fixed"
# 2b. Wave Run folder zip for 747 Heavy -> wrapper wave-run-747/ stripped into the game folder
mk inbox/waverun-heavy/wave-run-747-0.16.zip "wave-run-747/index.html=v16" "wave-run-747/assets/x.js=x"
mk inbox/747gp-heavy/747GP-r20.zip "747GP/index.html=gp20" "747GP/cars/car.js=c"
# 2c. the games-site copies of the same games
mk inbox/waverun-games/wave-run-747-0.16.zip "wave-run-747/index.html=g16"
mk inbox/747gp-games/747GP-r20.zip "747GP/index.html=ggp20"
git add -A && git commit -qm uploads

out="$(DRY_RUN=1 GITHUB_STEP_SUMMARY=/dev/null bash .github/scripts/zip-to-pr.sh)" || fail "script failed: $out"
echo "$out"
git branch --list 'zip/*' | grep -q 'zip/flowtainment-flow-v3-' || fail "no flowtainment branch"
fb="$(git branch --list 'zip/flowtainment-*' | tr -d ' *')"
[ "$(git show "$fb:jerm747-dev/public/sites/flowtainment/index.html")" = new ] || fail "index.html not replaced"
[ "$(git show "$fb:jerm747-dev/public/sites/flowtainment/art/a.txt")" = a ] || fail "art/a.txt missing"
[ "$(git show "$fb:jerm747-dev/public/sites/flowtainment/keep.txt")" = keep ] || fail "existing file was deleted"
git show "$fb:inbox/flowtainment/Flow v3.zip" >/dev/null 2>&1 && fail "zip not removed on branch"
git ls-tree -r --name-only "$fb" | grep -q MACOSX && fail "__MACOSX not skipped"
gb="$(git branch --list 'zip/games-*' | tr -d ' *')"
[ "$(git show "$gb:jerm747-games/src/App.jsx")" = fixed ] || fail "src/ zip not applied under src/"
git ls-tree -r --name-only "$gb" | grep -q '^jerm747-games/App.jsx$' && fail "src/ wrapper wrongly stripped"

wb="$(git branch --list 'zip/waverun-heavy-*' | tr -d ' *')"
[ "$(git show "$wb:jerm747-dev/public/sites/747-heavy/games/wave-run-747/index.html")" = v16 ] || fail "Wave Run index not updated"
git show "$wb:jerm747-dev/public/sites/747-heavy/games/wave-run-747/assets/x.js" >/dev/null || fail "Wave Run asset missing"

gb2="$(git branch --list 'zip/747gp-heavy-*' | tr -d ' *')"
[ "$(git show "$gb2:jerm747-dev/public/sites/747-heavy/games/747gp/index.html")" = gp20 ] || fail "747 GP index not updated"
git show "$gb2:jerm747-dev/public/sites/747-heavy/games/747gp/cars/car.js" >/dev/null || fail "747 GP car missing"

wg="$(git branch --list 'zip/waverun-games-*' | tr -d ' *')"
[ "$(git show "$wg:jerm747-games/public/projects/wave-run-747/index.html")" = g16 ] || fail "games Wave Run not updated"
gg="$(git branch --list 'zip/747gp-games-*' | tr -d ' *')"
[ "$(git show "$gg:jerm747-games/public/projects/747GP/index.html")" = ggp20 ] || fail "games 747 GP not updated"

# 3. unknown target and unsafe zip are reported as failures, not applied
git switch -q main
mk inbox/nowhere/x.zip "a.txt=1"
mk inbox/games/evil.zip "../../escape.txt=bad"
git add -A && git commit -qm more
if DRY_RUN=1 GITHUB_STEP_SUMMARY=/dev/null bash .github/scripts/zip-to-pr.sh > out.txt 2>&1; then fail "expected a failure exit"; fi
grep -q 'no folder is set up for inbox/nowhere' out.txt || fail "unknown target not reported"
grep -q 'unsafe path' out.txt || fail "unsafe zip not refused"
[ -e "$T/escape.txt" ] || [ -e "$T/repo/../escape.txt" ] && fail "zip escaped its folder"
echo "zip-to-pr tests passed"
