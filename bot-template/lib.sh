#!/usr/bin/env bash
# Intent: shared helpers for new-bot.sh and sync-bot.sh (placeholder values, validation, rendering). Sourced, never run.
# Placeholders: @@BOT_NAME@@ @@COMMAND@@ @@PACKAGE@@ @@MODULE@@ @@REPO@@

TEMPLATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FILES_DIR="$TEMPLATE_DIR/files"
SEEDS_FILE="$TEMPLATE_DIR/seeds.txt"
PARTIAL_MARKER='## This robot'   # AGENTS.md is synced only above this line
PARTIAL_FILES="AGENTS.md"

die() { echo "bot-template: $*" >&2; exit 1; }

validate_values() {
  [ -n "${BOT_NAME:-}" ] || die "missing --name. Example: --name \"MaiPai for X\""
  [ -n "${COMMAND:-}" ] || die "missing --command. Example: --command x"
  [ -n "${PACKAGE:-}" ] || die "missing --package. Example: --package maipai-x"
  [ -n "${MODULE:-}" ] || die "missing --module. Example: --module maipai_x"
  [ -n "${REPO:-}" ] || die "missing --repo. Example: --repo getmaipai/x"
  case "$BOT_NAME" in *$'\n'*|*'@@'*) die "--name must be one line and must not contain @@";; esac
  printf '%s' "$COMMAND" | grep -qE '^[a-z][a-z0-9-]*$' || die "--command '$COMMAND' must be lowercase letters, digits and hyphens, starting with a letter."
  printf '%s' "$PACKAGE" | grep -qE '^[a-z][a-z0-9-]*$' || die "--package '$PACKAGE' must be lowercase letters, digits and hyphens, starting with a letter."
  printf '%s' "$MODULE" | grep -qE '^[a-z][a-z0-9_]*$' || die "--module '$MODULE' must be lowercase letters, digits and underscores, starting with a letter."
  printf '%s' "$REPO" | grep -qE '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$' || die "--repo '$REPO' must look like owner/name, for example getmaipai/x."
}

# Escape a value for the replacement side of sed s|..|..|.
sed_escape() { printf '%s' "$1" | sed -e 's/[\\&|]/\\&/g'; }

# render FILE: prints FILE with every placeholder replaced.
render() {
  sed -e "s|@@BOT_NAME@@|$(sed_escape "$BOT_NAME")|g" \
      -e "s|@@COMMAND@@|$(sed_escape "$COMMAND")|g" \
      -e "s|@@PACKAGE@@|$(sed_escape "$PACKAGE")|g" \
      -e "s|@@MODULE@@|$(sed_escape "$MODULE")|g" \
      -e "s|@@REPO@@|$(sed_escape "$REPO")|g" "$1"
}

# template_files: relative paths of every file under files/, sorted.
template_files() {
  (cd "$FILES_DIR" && find . -type f ! -name .DS_Store | sed 's|^\./||' | LC_ALL=C sort)
}

is_partial() { local f; for f in $PARTIAL_FILES; do [ "$f" = "$1" ] && return 0; done; return 1; }
head_of() { awk -v m="$PARTIAL_MARKER" '$0 == m {exit} {print}' "$1"; }
tail_of() { awk -v m="$PARTIAL_MARKER" '$0 == m {f=1} f {print}' "$1"; }
has_marker() { grep -qxF "$PARTIAL_MARKER" "$1"; }

# write_rendered REL DEST: render files/REL into DEST and keep the executable bit.
write_rendered() {
  mkdir -p "$(dirname "$2")"
  render "$FILES_DIR/$1" > "$2"
  if [ -x "$FILES_DIR/$1" ]; then chmod +x "$2"; else chmod -x "$2"; fi
}
