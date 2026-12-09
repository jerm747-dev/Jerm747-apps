#!/usr/bin/env bash
# Jerm747 apps — patch runner
# Drop .patch / .diff files into patches/ at the repo root, then run this script.
# Works for any app in the repo (Jerm747-Arcade, jerm747-games, 747GP, PatchBay, ...).
#
#   ./patch.sh                      list patches in patches/ and whether each one applies
#   ./patch.sh check  <patch>       dry run: will it apply? (nothing changes)
#   ./patch.sh apply  <patch>       apply it, then move it to patches/applied/
#   ./patch.sh apply  all           apply every ready patch in patches/, oldest first
#   ./patch.sh undo   <patch>       reverse a patch that was applied
#   ./patch.sh files  <patch>       show which files a patch touches
#   ./patch.sh make   <name>        save your uncommitted changes as patches/<name>.patch
#
# Options (put them after the patch name):
#   --app <folder>   patch paths are relative to one app folder (e.g. app/build.gradle)
#                    instead of the repo root. Example: ./patch.sh apply fix.patch --app 747GP
#   --keep           don't move the patch to patches/applied/ after applying
#
# On Windows, run it from Git Bash:  bash patch.sh

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PATCH_DIR="$ROOT/patches"
DONE_DIR="$PATCH_DIR/applied"
cd "$ROOT" || exit 1

if [ -t 1 ]; then G=$'\e[32m'; Y=$'\e[33m'; R=$'\e[31m'; B=$'\e[1m'; N=$'\e[0m'; else G=; Y=; R=; B=; N=; fi
say()  { printf '%s\n' "$*"; }
ok()   { printf '%s\n' "${G}✔${N} $*"; }
warn() { printf '%s\n' "${Y}!${N} $*"; }
die()  { printf '%s\n' "${R}✘${N} $*" >&2; exit 1; }

command -v git >/dev/null || die "git is not installed."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "Run this from inside the jerm747-apps repo."
mkdir -p "$PATCH_DIR"

APP=""; KEEP=0
parse_opts() {
  while [ $# -gt 0 ]; do
    case "$1" in
      --app)  APP="${2:-}"; [ -n "$APP" ] || die "--app needs a folder name"; [ -d "$ROOT/$APP" ] || die "No folder called $APP in the repo"; shift 2 ;;
      --keep) KEEP=1; shift ;;
      *) die "Unknown option: $1" ;;
    esac
  done
}

# Find a patch by full path, file name, or name inside patches/ (with or without .patch).
resolve() {
  local p="$1"
  for c in "$p" "$PATCH_DIR/$p" "$PATCH_DIR/$p.patch" "$PATCH_DIR/$p.diff" "$DONE_DIR/$p" "$DONE_DIR/$p.patch" "$DONE_DIR/$p.diff"; do
    [ -f "$c" ] && { (cd "$(dirname "$c")" && printf '%s/%s\n' "$(pwd)" "$(basename "$c")"); return 0; }
  done
  die "Can't find patch: $p  (put it in patches/ or give the full path)"
}

# git am-style patches (made with git format-patch) start with "From <sha>".
is_mail() { head -c 5 "$1" | grep -q '^From '; }

gitapply() { # gitapply <patch> [extra git-apply args...]
  local p="$1"; shift
  local dir=(); [ -n "$APP" ] && dir=(--directory="$APP")
  git apply --whitespace=nowarn "${dir[@]}" "$@" "$p"
}

status_of() { # prints: ready | applied | conflict
  if gitapply "$1" --check 2>/dev/null; then echo ready
  elif gitapply "$1" --check -R 2>/dev/null; then echo applied
  else echo conflict; fi
}

list_patches() {
  find "$PATCH_DIR" -maxdepth 1 -type f \( -name '*.patch' -o -name '*.diff' \) -print0 2>/dev/null \
    | xargs -0 -r ls -1tr 2>/dev/null
}

apps_touched() {
  grep -E '^diff --git a/' "$1" | sed -E 's#^diff --git a/([^/ ]+).*#\1#' | sort -u | tr '\n' ' '
}

cmd_list() {
  local any=0
  say "${B}Patches in patches/${N}"
  while IFS= read -r p; do
    [ -n "$p" ] || continue; any=1
    local n st size; n="$(basename "$p")"; st="$(status_of "$p")"
    size="$(du -h "$p" | cut -f1)"
    case "$st" in
      ready)    ok   "$n  ($size) — ready to apply  [$(apps_touched "$p")]" ;;
      applied)  warn "$n  ($size) — already applied" ;;
      conflict) say  "${R}✘${N} $n  ($size) — won't apply cleanly (run: ./patch.sh check $n)" ;;
    esac
  done < <(list_patches)
  [ $any = 1 ] || say "  (none — drop .patch or .diff files into patches/)"
  if [ -d "$DONE_DIR" ] && [ -n "$(ls -A "$DONE_DIR" 2>/dev/null)" ]; then
    say ""; say "Applied before: $(ls -1 "$DONE_DIR" | wc -l | tr -d ' ') patch(es) in patches/applied/"
  fi
}

cmd_check() {
  local p; p="$(resolve "$1")"; shift; parse_opts "$@"
  say "${B}$(basename "$p")${N}  touches: $(apps_touched "$p")"
  case "$(status_of "$p")" in
    ready)   ok "Applies cleanly."; return 0 ;;
    applied) warn "Looks like this patch is already applied."; return 0 ;;
  esac
  say "${R}✘${N} Doesn't apply cleanly. Details:"
  gitapply "$p" --check -v 2>&1 | grep -vE '^(Checking patch|Applied patch|Hunk .* succeeded)' | sed 's/^/   /'
  say ""
  say "Tips: if the paths start below an app folder, add --app <folder>."
  say "      './patch.sh apply $(basename "$p")' will try a 3-way merge and mark any conflicts in the files."
  return 1
}

finish() { # move the patch out of the inbox
  local p="$1"
  [ $KEEP = 1 ] && return 0
  case "$p" in "$PATCH_DIR"/*) mkdir -p "$DONE_DIR"; mv "$p" "$DONE_DIR/" && say "  moved to patches/applied/$(basename "$p")";; esac
  return 0
}

apply_one() {
  local p="$1" n; n="$(basename "$p")"
  case "$(status_of "$p")" in
    applied) warn "$n is already applied — skipping."; finish "$p"; return 0 ;;
    ready)
      if is_mail "$p" && [ -z "$APP" ] && git diff --quiet && git diff --cached --quiet; then
        if git am --whitespace=nowarn "$p" >/dev/null; then ok "$n applied and committed (git am)."; finish "$p"; return 0; fi
        git am --abort 2>/dev/null
      fi
      if gitapply "$p"; then ok "$n applied. Review with 'git status', then commit."; finish "$p"; return 0; fi ;;
  esac
  warn "$n doesn't apply cleanly — trying a 3-way merge…"
  if gitapply "$p" --3way; then
    ok "$n applied with a 3-way merge. Review with 'git status', then commit."; finish "$p"; return 0
  fi
  say "${R}✘${N} $n left conflicts. Files with <<<<<<< markers need fixing by hand:"
  git diff --name-only --diff-filter=U | sed 's/^/   /'
  say "   To back out completely:  git checkout -- . && git clean -fd   (careful: drops ALL uncommitted changes)"
  return 1
}

cmd_apply() {
  local target="$1"; shift; parse_opts "$@"
  if [ "$target" = all ]; then
    local failed=0 any=0
    while IFS= read -r p; do [ -n "$p" ] || continue; any=1; apply_one "$p" || { failed=1; break; }; done < <(list_patches)
    [ $any = 1 ] || say "No patches in patches/."
    return $failed
  fi
  apply_one "$(resolve "$target")"
}

cmd_undo() {
  local p; p="$(resolve "$1")"; shift; parse_opts "$@"
  gitapply "$p" --check -R 2>/dev/null || die "$(basename "$p") can't be reversed cleanly (was it applied? already committed changes on top?)"
  gitapply "$p" -R && ok "Reversed $(basename "$p")."
  case "$p" in "$DONE_DIR"/*) mv "$p" "$PATCH_DIR/" && say "  moved back to patches/";; esac
}

cmd_files() {
  local p; p="$(resolve "$1")"
  git apply --stat "$p" 2>/dev/null || grep -E '^diff --git' "$p" | sed -E 's#^diff --git a/(.*) b/.*#\1#'
}

cmd_make() {
  local name="${1:-}"; [ -n "$name" ] || die "Usage: ./patch.sh make <name>"
  name="${name%.patch}"; local out="$PATCH_DIR/$name.patch"
  [ -e "$out" ] && die "patches/$name.patch already exists."
  # Build the diff in a throwaway index so your real staging area is never touched.
  local tmp_index; tmp_index="$(mktemp)"
  cp "$(git rev-parse --git-path index)" "$tmp_index" 2>/dev/null || true
  GIT_INDEX_FILE="$tmp_index" git add -A -- . ':(exclude)patches' 2>/dev/null
  GIT_INDEX_FILE="$tmp_index" git diff --cached --binary HEAD > "$out"
  rm -f "$tmp_index"
  [ -s "$out" ] || { rm -f "$out"; die "No uncommitted changes to save."; }
  ok "Saved patches/$name.patch ($(du -h "$out" | cut -f1)) — touches: $(apps_touched "$out")"
}

case "${1:-list}" in
  list|ls|status) cmd_list ;;
  check)  [ $# -ge 2 ] || die "Usage: ./patch.sh check <patch>"; shift; cmd_check "$@" ;;
  apply)  [ $# -ge 2 ] || die "Usage: ./patch.sh apply <patch|all>"; shift; cmd_apply "$@" ;;
  undo|revert) [ $# -ge 2 ] || die "Usage: ./patch.sh undo <patch>"; shift; cmd_undo "$@" ;;
  files|stat)  [ $# -ge 2 ] || die "Usage: ./patch.sh files <patch>"; shift; cmd_files "$@" ;;
  make|new)    shift; cmd_make "$@" ;;
  -h|--help|help) sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) die "Unknown command: $1  (try ./patch.sh help)" ;;
esac
