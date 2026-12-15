#!/usr/bin/env bash
# Write data/deployed.json into a jerm747.dev site folder right before it is uploaded, so the
# site can show when it was last deployed (747 Heavy shows "Updated <date>" from it).
# The file changes on every run, so the change-only upload always sends it.
#
# Usage: stamp-deploy.sh <site-folder> [<site-folder> ...]
# Env:   GITHUB_SHA, GITHUB_RUN_NUMBER (set by Actions)
set -euo pipefail
now="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
for dir in "$@"; do
  [[ -d "$dir" ]] || continue
  mkdir -p "$dir/data"
  gp=""
  # 747 GP's own build number, from the game page
  if [[ -f "$dir/games/747gp/race.html" ]]; then
    gp="$(grep -o 'GP_VERSION="[0-9.]*"' "$dir/games/747gp/race.html" | head -1 | cut -d'"' -f2 || true)"
  fi
  printf '{\n "deployed_at": "%s",\n "commit": "%s",\n "run": "%s",\n "games": {"gp": {"version": "%s"}}\n}\n' \
    "$now" "${GITHUB_SHA:0:7}" "${GITHUB_RUN_NUMBER:-}" "$gp" > "$dir/data/deployed.json"
  echo "Stamped $dir/data/deployed.json ($now${gp:+, 747 GP v$gp})"
done
