#!/usr/bin/env bash
# Intent: repo gate. Hygiene over every tracked file, boundary, lint, secrets, docs reading grade and generated indexes; runs no tests.
# A bot adds its own gates in scripts/check-extra.sh (bot-owned, never overwritten by sync-bot.sh).
set -eu
cd "$(dirname "$0")/.."
# The last line always says the outcome, so a caller that filters the output for words still sees a failure.
trap 'rc=$?; if [ "$rc" -eq 0 ]; then echo "check: ALL PASSED"; else echo "check: FAILED (exit $rc), read the lines above"; fi' EXIT
bash scripts/fresh-check.sh || exit 1  # a stale checkout fails first
bash scripts/hygiene-check.sh $(git ls-files -co --exclude-standard)

bash scripts/boundary-check.sh
[ -d host/maipai_body ] && { (cd host && uv run python -m maipai_bot_host.drift_guard maipai_body --allow ../docs/design/shared-code-allow.txt) || exit 1; }  # no copy of a shared dashboard or settings module (commons docs/dev/shared-dashboard-code.md)
bash scripts/cloud-label-check.sh
python3 scripts/lint-check.py || exit 1  # ruff correctness rules on host/ (unused imports and variables, undefined names), baseline in scripts/lint-baseline.json
# Secret scan: tracked files by the file-level scanner, tracked files and history by gitleaks when it is installed.
git ls-files -z | xargs -0 python3 scripts/check-no-keys.py >/dev/null || { echo "secrets: FAIL (check-no-keys.py found a key-shaped value)"; exit 1; }
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks detect --no-git --source . -c .gitleaks.toml --redact --no-banner >/dev/null 2>&1 || { echo "secrets: FAIL (gitleaks, current files)"; exit 1; }
  # History is scanned on request: bash scripts/check.sh --history
  if [ "${1:-}" = "--history" ]; then
    gitleaks detect --source . -c .gitleaks.toml --redact --no-banner --log-opts="--all" >/dev/null 2>&1 || { echo "secrets: FAIL (gitleaks, history)"; exit 1; }
  fi
fi
echo "secrets: ok"
python3 scripts/docs-grade.py --max 7 >/dev/null || { python3 scripts/docs-grade.py --max 7 | grep -B1 "long:"; echo "docs-grade: a user page reads above grade 7; shorten its long sentences"; exit 1; }
echo "docs-grade: ok"
python3 scripts/repo-map.py --check || exit 1  # docs/design/INDEX.md and docs/design/index/*.md are current
python3 scripts/make-script-index.py --check || exit 1  # scripts/INDEX.md is current and every script says what it is for
for r in .claude/rules/*.md; do
  [ -e "$r" ] || continue
  [ "$(wc -l < "$r")" -le 20 ] || { echo "rules: $r is over 20 lines. Shorten it or split it by path; path-scoped rules stay short so they get read."; exit 1; }
done
mkdir -p .runs
if git grep -nI -E '^(<<<<<<< |>>>>>>> )' -- . ':!*.patch' >".runs/conflict-markers.txt" 2>/dev/null; then
  cat ".runs/conflict-markers.txt"; rm -f ".runs/conflict-markers.txt"
  echo "conflict markers: a tracked file still holds merge conflict markers. Resolve them (keep one coherent text) and commit."; exit 1
fi
rm -f ".runs/conflict-markers.txt"
echo "conflict markers: none"
if [ -f scripts/check-extra.sh ]; then bash scripts/check-extra.sh; fi
