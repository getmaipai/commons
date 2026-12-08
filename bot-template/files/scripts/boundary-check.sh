#!/usr/bin/env bash
# Intent: keep this repo inside its boundary (AGENTS.md hard rules). Zero model tokens.
# Fails when (1) a Python file under host/ imports a MaiPai module other than @@MODULE@@ and maipai_bot_host (never Home, never another bot),
# (2) host/pyproject.toml depends on a MaiPai package other than the pinned maipai-bot-host (and not pinned to a bot-host tag),
# (3) a tracked file under host/@@MODULE@@ looks like Home feature logic (household, identity, other devices) and is not on the debt list.
# The debt list (docs/design/boundary-debt.txt) holds the old modules still waiting to leave; it may only shrink. A missing list is empty.
set -eu
cd "$(dirname "$0")/.."
DEBT=docs/design/boundary-debt.txt
bad=0
say() { echo "$1" >&2; bad=1; }
QUESTIONS="Ask three questions: does it need this robot's body or the loop to talk through it (stay here)? is it the same for every bot (shared host code: commons bot-host)? is it about the household, other devices or policy (Home)? See AGENTS.md."
# (1) imports
while IFS= read -r f; do
  [ -f "$f" ] || continue
  hit="$(grep -nE '^[[:space:]]*(from|import)[[:space:]]+maipai_[A-Za-z0-9_]+' "$f" | grep -vE '(from|import)[[:space:]]+(@@MODULE@@|maipai_bot_host)([^A-Za-z0-9_]|$)' | head -1 || true)"
  [ -z "$hit" ] || say "boundary: $f imports another MaiPai module ($hit). Only @@MODULE@@ and the pinned maipai_bot_host are allowed; shared code belongs in commons bot-host."
done < <(git ls-files -co --exclude-standard host 2>/dev/null | grep '\.py$' || true)
# (2) dependencies
if [ -f host/pyproject.toml ]; then
  while IFS= read -r line; do
    case "$line" in
      *maipai-bot-host*) case "$line" in *@bot-host-v*) ;; *) say "boundary: host/pyproject.toml uses maipai-bot-host without a tag pin ($line). Pin it as maipai-bot-host @ git+https://github.com/getmaipai/commons@bot-host-vX.Y.Z#subdirectory=bot-host";; esac ;;
      *@@PACKAGE@@*) ;;
      *) say "boundary: host/pyproject.toml depends on another MaiPai package ($line). Only the pinned maipai-bot-host is allowed.";;
    esac
  done < <(grep -E '"maipai-[A-Za-z0-9._-]+' host/pyproject.toml | grep -vE '^[[:space:]]*(name|description)[[:space:]]*=' || true)
fi
# (3) Home feature logic
PATTERN='(/vision/|presence_watch|companion|announce|routines|speaker_evidence|speaker_fusion|voiceprint|owner_levels|ambient_vision|person_tracker|/dashboard/|watch_mode|monitor_mode|recogni|identity|mqtt|homeassistant|home_assistant)'
while IFS= read -r f; do
  case "$f" in host/tests/*) continue;; esac
  grep -qxF "$f" "$DEBT" 2>/dev/null && continue
  say "boundary: $f looks like Home feature logic and is not on the debt list. $QUESTIONS"
done < <(git ls-files -co --exclude-standard host/@@MODULE@@ 2>/dev/null | grep -E "$PATTERN" || true)
[ $bad -eq 0 ] && echo "boundary: ok"
exit $bad
