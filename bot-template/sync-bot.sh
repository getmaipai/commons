#!/usr/bin/env bash
# Intent: show (--check, the default) or apply (--apply) the differences between the template and a robot repo, so a script fix made once reaches every bot.
# Usage: bash bot-template/sync-bot.sh <target-dir> [--check|--apply] [--quiet]
# Skips every path or glob in the repo's .bot-template-ignore. AGENTS.md is compared only above its '## This robot' section.
# Reads the placeholder values from the repo's .bot-template (written by new-bot.sh). --check exits 1 on drift, 0 when in sync.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
. "$HERE/lib.sh"

usage() { echo "usage: sync-bot.sh <target-dir> [--check|--apply] [--quiet]" >&2; exit 2; }
[ $# -ge 1 ] || usage
TARGET="$1"; shift
MODE=check; QUIET=0
while [ $# -gt 0 ]; do
  case "$1" in --check) MODE=check;; --apply) MODE=apply;; --quiet) QUIET=1;; *) usage;; esac
  shift
done
[ -d "$TARGET" ] || die "$TARGET is not a folder."
TARGET="$(cd "$TARGET" && pwd)"
META="$TARGET/.bot-template"
[ -f "$META" ] || die "$META is missing. Run new-bot.sh for this repo, or create the file with BOT_NAME=, COMMAND=, PACKAGE=, MODULE= and REPO= lines."
getval() { grep -E "^$1=" "$META" | head -1 | sed -e "s/^$1=//"; }
BOT_NAME="$(getval BOT_NAME)"; COMMAND="$(getval COMMAND)"; PACKAGE="$(getval PACKAGE)"; MODULE="$(getval MODULE)"; REPO="$(getval REPO)"
validate_values

IGNORE="$TARGET/.bot-template-ignore"
ignored() { # ignored REL: true when a pattern of .bot-template-ignore matches
  [ -f "$IGNORE" ] || return 1
  local pat
  while IFS= read -r pat || [ -n "$pat" ]; do
    case "$pat" in ''|'#'*) continue;; esac
    # shellcheck disable=SC2254
    case "$1" in $pat) return 0;; esac
  done < "$IGNORE"
  return 1
}

TMP="$(mktemp -d "${TMPDIR:-/tmp}/sync-bot.XXXXXX")"
trap 'rm -rf "$TMP"' EXIT
drift=0; skipped=0; applied=0
while IFS= read -r rel; do
  if ignored "$rel"; then skipped=$((skipped + 1)); continue; fi
  dest="$TARGET/$rel"
  render "$FILES_DIR/$rel" > "$TMP/want"
  why=""
  if [ ! -f "$dest" ]; then
    why="missing"
  elif is_partial "$rel" && has_marker "$dest"; then
    head_of "$TMP/want" > "$TMP/want.head"; head_of "$dest" > "$TMP/have.head"
    cmp -s "$TMP/want.head" "$TMP/have.head" || why="differs above '$PARTIAL_MARKER'"
  elif is_partial "$rel"; then
    why="'$PARTIAL_MARKER' section is missing"
  elif ! cmp -s "$TMP/want" "$dest"; then
    why="differs"
  fi
  if [ -z "$why" ] && [ -x "$FILES_DIR/$rel" ] && [ ! -x "$dest" ]; then why="not executable"; fi
  [ -n "$why" ] || continue
  drift=$((drift + 1))
  if [ "$MODE" = apply ]; then
    if is_partial "$rel" && [ -f "$dest" ]; then
      { head_of "$TMP/want"; if has_marker "$dest"; then tail_of "$dest"; else tail_of "$TMP/want"; fi; } > "$TMP/merged"
      cat "$TMP/merged" > "$dest"
      if [ -x "$FILES_DIR/$rel" ]; then chmod +x "$dest"; fi
    else
      write_rendered "$rel" "$dest"
    fi
    applied=$((applied + 1)); echo "updated: $rel ($why)"
  else
    echo "drift: $rel ($why)"
    if [ "$QUIET" -ne 1 ] && [ -f "$dest" ] && [ "$why" != "not executable" ]; then
      if is_partial "$rel" && has_marker "$dest"; then diff -u "$TMP/have.head" "$TMP/want.head" || true; else diff -u "$dest" "$TMP/want" || true; fi | sed -n '1,40p'
    fi
  fi
done < <(template_files)

if [ "$MODE" = apply ]; then
  echo "sync-bot: $applied file(s) updated, $skipped skipped by .bot-template-ignore. Review with git diff, then commit by file name."
  exit 0
fi
if [ "$drift" -eq 0 ]; then echo "sync-bot: no drift ($skipped skipped by .bot-template-ignore)"; exit 0; fi
echo "sync-bot: $drift file(s) differ from the template. Run: bash $HERE/sync-bot.sh $TARGET --apply   (or list a file in .bot-template-ignore to keep your version)"
exit 1
