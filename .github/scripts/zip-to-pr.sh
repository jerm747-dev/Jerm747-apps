#!/usr/bin/env bash
# Zip inbox: every .zip in inbox/<target>/ is unpacked over that target's folder on its own
# branch, and a pull request is opened. Run by .github/workflows/zip-to-pr.yml.
# Files in the zip are added or replaced; nothing is deleted. Merging the PR also removes the zip.
# Safe to re-run: a zip whose branch already exists on GitHub is skipped.
#
# Env: GH_TOKEN (for gh), BASE (default main), DRY_RUN=1 to skip push/PR.
set -uo pipefail

BASE="${BASE:-main}"
REPO="${GITHUB_REPOSITORY:-jerm747-dev/Jerm747-apps}"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
base_sha="$(git rev-parse HEAD)"
failed=0; made=0

note() { printf '%s\n' "$*" | tee -a "$SUMMARY"; }

# inbox/<target>/ -> folder in the repo the zip is unpacked into. Add a line to add a target.
target_dir() {
  case "$1" in
    games)        echo "jerm747-games" ;;
    dev)          echo "jerm747-dev" ;;
    flowtainment) echo "jerm747-dev/public/sites/flowtainment" ;;
    747gp)        echo "747GP" ;;
    747heavy)     echo "jerm747-dev/public/sites/747-heavy" ;;
    waverun-heavy) echo "jerm747-dev/public/sites/747-heavy/games/wave-run-747" ;;
    747gp-heavy)  echo "jerm747-dev/public/sites/747-heavy/games/747gp" ;;
    747gp-games)  echo "jerm747-games/public/projects/747GP" ;;
    waverun-games) echo "jerm747-games/public/projects/wave-run-747" ;;
    *)            return 1 ;;
  esac
}

shopt -s nullglob nocaseglob
zips=(inbox/*/*.zip)
[ ${#zips[@]} -gt 0 ] || { note "No zips waiting in inbox/."; exit 0; }

for z in "${zips[@]}"; do
  name="$(basename "$z")"
  target="$(basename "$(dirname "$z")" | tr '[:upper:]' '[:lower:]')"
  if ! dest="$(target_dir "$target")"; then
    failed=1; note "❌ **$z**: no folder is set up for inbox/$target/. Known: games, dev, flowtainment, 747heavy, waverun-heavy, 747gp-heavy, 747gp-games, waverun-games, 747gp."; continue
  fi
  slug="$(printf '%s' "${name%.*}" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g; s/^[.-]*//; s/[.-]*$//')"
  hash="$(sha256sum "$z" | cut -c1-8)"
  branch="zip/$target-${slug:-update}-$hash"

  if [ -z "${DRY_RUN:-}" ] && git ls-remote --exit-code --heads origin "$branch" >/dev/null 2>&1; then
    note "⏭️ **$name**: already has branch \`$branch\`, skipping."; continue
  fi

  work="$(mktemp -d)"
  if ! python3 -I "$HERE/unzip-safe.py" "$z" "$work" "$dest" > "$work.log" 2>&1; then
    failed=1; note "❌ **$name** couldn't be unpacked:"; note '```'; tail -5 "$work.log" | tee -a "$SUMMARY"; note '```'
    rm -rf "$work" "$work.log"; continue
  fi
  src="$(cat "$work.log")"; rm -f "$work.log"

  git switch -q --detach "$base_sha"
  if ! git switch -q -c "$branch"; then
    failed=1; note "❌ **$name**: couldn't create branch \`$branch\`."; rm -rf "$work"; continue
  fi
  mkdir -p "$dest"
  cp -a "$src/." "$dest/"
  rm -rf "$work"
  git add -A -- "$dest"
  git rm -q -- "$z"
  changed="$(git diff --cached --name-only "$base_sha" -- "$dest" ":(exclude)$z" | wc -l)"
  stat="$(git diff --cached --stat "$base_sha" -- "$dest" ":(exclude)$z" | tail -25)"
  if [ "$changed" -eq 0 ]; then
    title="Zip: $name (no file changes, removes the zip)"
  else
    title="Zip: ${name%.*} into $dest"
  fi
  git commit -q -m "$title" -m "Unpacked from $z over $dest/ ($changed files added or changed, nothing deleted)."

  if [ -n "${DRY_RUN:-}" ]; then
    note "🧪 **$name** → \`$dest/\` on \`$branch\`: $changed files (dry run, not pushed)."
    made=$((made+1)); continue
  fi

  git push -q origin "$branch" || { failed=1; note "❌ **$name**: couldn't push \`$branch\`."; continue; }

  body="$(printf 'Unpacked **%s** over `%s/`: %s files added or changed. Nothing was deleted.\n\nMerging this PR also removes the zip from `%s`. Deploy afterwards from the admin app or the Actions tab.\n\n```\n%s\n```\n' \
    "$name" "$dest" "$changed" "$(dirname "$z")/" "$stat")"
  if url="$(gh api "repos/$REPO/pulls" -f base="$BASE" -f head="$branch" -f title="$title" -f body="$body" --jq .html_url 2>pr.err)"; then
    note "✅ **$name** → $url"; made=$((made+1))
  else
    failed=1
    note "⚠️ **$name** was pushed to \`$branch\` but the PR couldn't be opened: $(cat pr.err)"
    note "Open it by hand: https://github.com/$REPO/compare/$BASE...$branch?expand=1"
    note "If the error mentions permissions, turn on Settings → Actions → General → *Allow GitHub Actions to create and approve pull requests*."
  fi
  rm -f pr.err
done

git switch -q --detach "$base_sha"
note ""; note "Pull requests opened: $made"
exit $failed
