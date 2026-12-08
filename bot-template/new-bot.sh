#!/usr/bin/env bash
# Intent: start a robot repo from the template. Copies files/ into the target, replaces the placeholders, never overwrites without --force.
# Usage: bash bot-template/new-bot.sh <target-dir> --name "MaiPai for X" --command x --package maipai-x --module maipai_x --repo getmaipai/x [--force]
# Also writes .bot-template (the five values, read by sync-bot.sh) and .bot-template-ignore (the files the bot owns from now on).
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
. "$HERE/lib.sh"

usage() { echo 'usage: new-bot.sh <target-dir> --name "MaiPai for X" --command x --package maipai-x --module maipai_x --repo getmaipai/x [--force]' >&2; exit 2; }
[ $# -ge 1 ] || usage
TARGET="$1"; shift
BOT_NAME=""; COMMAND=""; PACKAGE=""; MODULE=""; REPO=""; FORCE=0
while [ $# -gt 0 ]; do
  case "$1" in
    --name) BOT_NAME="${2:-}"; shift 2 ;;
    --command) COMMAND="${2:-}"; shift 2 ;;
    --package) PACKAGE="${2:-}"; shift 2 ;;
    --module) MODULE="${2:-}"; shift 2 ;;
    --repo) REPO="${2:-}"; shift 2 ;;
    --force) FORCE=1; shift ;;
    *) usage ;;
  esac
done
validate_values
[ -d "$FILES_DIR" ] || die "no files/ folder next to new-bot.sh ($FILES_DIR). Restore it from commons."

mkdir -p "$TARGET"
TARGET="$(cd "$TARGET" && pwd)"
wrote=0; kept=0; replaced=0
put() { # put REL: write one rendered template file unless it exists
  local rel="$1" dest="$TARGET/$1"
  if [ -e "$dest" ] && [ "$FORCE" -ne 1 ]; then
    echo "kept:      $rel (exists; use --force to overwrite)"; kept=$((kept + 1)); return
  fi
  if [ -e "$dest" ]; then replaced=$((replaced + 1)); echo "replaced:  $rel"; else wrote=$((wrote + 1)); echo "wrote:     $rel"; fi
  write_rendered "$rel" "$dest"
}
while IFS= read -r rel; do put "$rel"; done < <(template_files)

# The bookkeeping files sync-bot.sh reads. Written once; --force rewrites them.
meta="$TARGET/.bot-template"
if [ ! -e "$meta" ] || [ "$FORCE" -eq 1 ]; then
  { echo "# Written by bot-template/new-bot.sh. sync-bot.sh reads these values; edit them only to rename the bot."
    echo "BOT_NAME=$BOT_NAME"; echo "COMMAND=$COMMAND"; echo "PACKAGE=$PACKAGE"; echo "MODULE=$MODULE"; echo "REPO=$REPO"; } > "$meta"
  echo "wrote:     .bot-template"; wrote=$((wrote + 1))
else echo "kept:      .bot-template (exists)"; kept=$((kept + 1)); fi
ign="$TARGET/.bot-template-ignore"
if [ ! -e "$ign" ] || [ "$FORCE" -eq 1 ]; then
  { echo "# Files sync-bot.sh skips: yours from now on. One path or glob per line."
    grep -vE '^[[:space:]]*(#|$)' "$SEEDS_FILE"; } > "$ign"
  echo "wrote:     .bot-template-ignore"; wrote=$((wrote + 1))
else echo "kept:      .bot-template-ignore (exists)"; kept=$((kept + 1)); fi

# No placeholder may survive in what was written.
left="$(cd "$TARGET" && while IFS= read -r rel; do grep -lE '@@[A-Z_]+@@' "$rel" 2>/dev/null || true; done < <(template_files))"
[ -z "$left" ] || die "a placeholder is still in: $(echo $left). Fix the template file and run again."

echo "new-bot: $wrote written, $replaced replaced, $kept kept in $TARGET"
echo "next: git init (if new), bash scripts/install-hooks.sh, python3 scripts/make-script-index.py, python3 scripts/repo-map.py,"
echo "      create ~/.config/maipai/no-mention-words.txt, fill in '## This robot' in AGENTS.md, then bash scripts/check.sh."
echo "docs site: bash scripts/new-site.sh $TARGET/docs/site --name \"$BOT_NAME\" --repo $REPO   (run from commons)"
