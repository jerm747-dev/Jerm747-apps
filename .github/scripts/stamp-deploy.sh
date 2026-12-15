#!/usr/bin/env bash
# Write data/deployed.json into jerm747.dev site folders right before they are uploaded, so each site
# shows when it last changed. jerm747.dev's Sites pages read it (api/sites_lib.php site_updated) and
# so does the 747 Heavy library page. The file changes on every run, so the change-only upload always
# sends it.
#
#   deployed_at  when this deploy ran
#   changed_at   the last commit in the repo that touched the site's folder (falls back to deployed_at)
#
# Usage: stamp-deploy.sh <site-folder>[=<repo-path>] ...
#        repo-path defaults to the folder itself (right for a checkout, not for dist/).
# Env:   GITHUB_SHA, GITHUB_RUN_NUMBER, GITHUB_REPOSITORY, GH_TOKEN (set by the workflow)
set -euo pipefail
now="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
for arg in "$@"; do
  dir="${arg%%=*}"; src="$dir"; [[ "$arg" == *=* ]] && src="${arg#*=}"
  [[ -d "$dir" ]] || continue
  mkdir -p "$dir/data"
  changed=""
  if [[ -n "${GH_TOKEN:-}" && -n "${GITHUB_REPOSITORY:-}" ]]; then
    changed="$(gh api "repos/$GITHUB_REPOSITORY/commits?sha=${GITHUB_SHA:-main}&path=$src&per_page=1" --jq '.[0].commit.committer.date // ""' 2>/dev/null || true)"
  fi
  gp=""
  # 747 GP's own build number, from the game page
  if [[ -f "$dir/games/747gp/race.html" ]]; then
    gp="$(grep -o 'GP_VERSION="[0-9.]*"' "$dir/games/747gp/race.html" | head -1 | cut -d'"' -f2 || true)"
  fi
  printf '{\n "deployed_at": "%s",\n "changed_at": "%s",\n "commit": "%s",\n "run": "%s",\n "games": {"gp": {"version": "%s"}}\n}\n' \
    "$now" "${changed:-$now}" "${GITHUB_SHA:0:7}" "${GITHUB_RUN_NUMBER:-}" "$gp" > "$dir/data/deployed.json"
  echo "Stamped $dir/data/deployed.json (changed ${changed:-$now})"
done
