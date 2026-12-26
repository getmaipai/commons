#!/usr/bin/env bash
# Argument validation of ensure-tag.sh: a bad workspace exits 2 before any git or filesystem action.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$HERE/../ensure-tag.sh"
fail=0
for bad in '../x' 'ui/src' '.' '..' 'ui.x' ''; do
  err="$(bash "$SCRIPT" "$bad" ui-v0.0.0 2>&1 >/dev/null)"; code=$?
  if [ "$code" -ne 2 ] || [[ "$err" != *"is not a workspace name. Use one of the folders with tags"* ]]; then
    echo "FAIL: workspace '$bad' gave exit $code: $err"; fail=1
  else
    echo "ok: workspace '$bad' rejected with exit 2"
  fi
done
exit "$fail"
