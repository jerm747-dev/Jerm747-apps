#!/usr/bin/env bash
# Turns every .patch / .diff file sitting in patches/ into its own branch + pull request.
# Run by .github/workflows/patch-to-pr.yml. Safe to re-run: a patch whose branch already
# exists on GitHub is skipped.
#
# Env: GH_TOKEN (for gh), BASE (branch to build on, default main), DRY_RUN=1 to skip push/PR.
set -uo pipefail

BASE="${BASE:-main}"
REPO="${GITHUB_REPOSITORY:-jerm747-dev/Jerm747-apps}"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
base_sha="$(git rev-parse HEAD)"
failed=0; made=0

note() { printf '%s\n' "$*" | tee -a "$SUMMARY"; }

# Patches made inside one app folder (paths like src/App.jsx) get applied under that folder.
find_dir() { # find_dir <patch>  -> prints "" for repo root, or the folder name; exit 1 if none fit
  git apply --check --whitespace=nowarn "$1" 2>/dev/null && { echo ""; return 0; }
  local d
  for d in */; do
    d="${d%/}"
    git apply --check --whitespace=nowarn --directory="$d" "$1" 2>/dev/null && { echo "$d"; return 0; }
  done
  return 1
}

shopt -s nullglob nocaseglob
patches=(patches/*.patch patches/*.diff)
[ ${#patches[@]} -gt 0 ] || { note "No patches waiting in patches/."; exit 0; }

for p in "${patches[@]}"; do
  name="$(basename "$p")"
  slug="$(printf '%s' "${name%.*}" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9._-]/-/g; s/^[.-]*//; s/[.-]*$//')"
  hash="$(sha256sum "$p" | cut -c1-8)"
  branch="patch/${slug:-update}-$hash"

  if git ls-remote --exit-code --heads origin "$branch" >/dev/null 2>&1; then
    note "⏭️ **$name**: already has branch \`$branch\`, skipping."
    continue
  fi

  git switch -q --detach "$base_sha"
  git switch -q -c "$branch"

  dir=""; how=""
  if dir="$(find_dir "$p")"; then how="cleanly"; else dir=""; how="with a 3-way merge"; fi
  dirarg=(); [ -n "$dir" ] && dirarg=(--directory="$dir")

  ok=0
  if head -c 5 "$p" | grep -q '^From ' && [ -z "$dir" ] && [ "$how" = cleanly ]; then
    # Made with git format-patch: keep its own commit message and author.
    git am -q --whitespace=nowarn "$p" && ok=1 || git am --abort 2>/dev/null
  fi
  if [ $ok = 0 ]; then
    extra=(); [ "$how" = cleanly ] || extra=(--3way)
    if git apply --index --whitespace=nowarn "${dirarg[@]}" "${extra[@]}" "$p" 2>apply.err; then
      subject="$(sed -n 's/^Subject: *\(\[PATCH[^]]*\] *\)\{0,1\}//p' "$p" | head -1)"
      git commit -q -m "${subject:-Apply $name}" -m "Applied from patches/$name${dir:+ inside $dir/}."
      ok=1
    fi
  fi

  if [ $ok = 0 ]; then
    failed=1
    note "❌ **$name** doesn't apply to \`$BASE\`. Send a refreshed patch, or delete this one from patches/."
    note '```'; grep -vE '^(Checking|Falling back|Performing three-way|error: repository lacks)' apply.err 2>/dev/null | head -20 | tee -a "$SUMMARY"; note '```'
    git reset -q --hard; git switch -q --detach "$base_sha"; git branch -q -D "$branch"
    rm -f apply.err
    continue
  fi
  rm -f apply.err

  # Take the patch out of the inbox in the same PR, so merging it clears the inbox.
  git rm -q "$p"
  git commit -q -m "Remove $name from the patch inbox"

  stat="$(git diff --stat "$base_sha"..HEAD -- . ":(exclude)$p" | tail -25)"
  if [ -n "${DRY_RUN:-}" ]; then
    note "🧪 **$name** applied $how${dir:+ inside $dir/} on \`$branch\` (dry run, not pushed)."
    made=$((made+1)); continue
  fi

  git push -q origin "$branch" || { failed=1; note "❌ **$name**: couldn't push \`$branch\`."; continue; }

  body="$(printf 'Applied **%s** %s%s.\n\nUploaded in %s. Merging this PR also removes the patch file from `patches/`.\n\n```\n%s\n```\n' \
    "$name" "$how" "${dir:+ inside \`$dir/\`}" "${base_sha:0:7}" "$stat")"
  if url="$(gh api "repos/$REPO/pulls" -f base="$BASE" -f head="$branch" \
              -f title="Patch: ${name%.*}" -f body="$body" --jq .html_url 2>pr.err)"; then
    note "✅ **$name** → $url"
    made=$((made+1))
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
