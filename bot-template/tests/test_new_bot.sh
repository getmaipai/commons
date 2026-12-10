#!/usr/bin/env bash
# Intent: prove new-bot.sh and sync-bot.sh: generate a repo from sample values, then check placeholders, forbidden words, hygiene, the gate and drift.
# Usage: bash bot-template/tests/test_new_bot.sh      Prints PASS and exits 0, or FAIL with the failed checks and exits 1.
set -u
HERE="$(cd "$(dirname "$0")/.." && pwd)"
NEW="$HERE/new-bot.sh"; SYNC="$HERE/sync-bot.sh"
# The forbidden words are written in pieces so this file never contains them whole.
FORBIDDEN=("stack""chan" "xiao""zhi" "rea""chy")

WORK="$(mktemp -d "${TMPDIR:-/tmp}/test-new-bot.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
fails=0; checks=0
ok()   { checks=$((checks + 1)); echo "  ok   $1"; }
bad()  { checks=$((checks + 1)); fails=$((fails + 1)); echo "  FAIL $1"; }
check() { # check DESCRIPTION COMMAND...: passes when the command exits 0
  local d="$1"; shift
  if "$@" >"$WORK/last.out" 2>&1; then ok "$d"; else bad "$d"; sed 's/^/       /' "$WORK/last.out" | tail -n 12; fi
}
check_fails() { # check_fails DESCRIPTION COMMAND...: passes when the command exits non-zero
  local d="$1"; shift
  if "$@" >"$WORK/last.out" 2>&1; then bad "$d"; sed 's/^/       /' "$WORK/last.out" | tail -n 12; else ok "$d"; fi
}

# A throwaway home with the private word list stub, so hygiene-check.sh runs here.
export HOME="$WORK/home"
mkdir -p "$HOME/.config/maipai"
printf '%s\n' "${FORBIDDEN[@]}" > "$HOME/.config/maipai/no-mention-words.txt"
unset NO_MENTION_WORDS MAIPAI_GIT_ENV
export GIT_CONFIG_GLOBAL="$WORK/gitconfig" GIT_CONFIG_SYSTEM=/dev/null
printf '[user]\n\tname = Test\n\temail = test@example.com\n[init]\n\tdefaultBranch = main\n' > "$GIT_CONFIG_GLOBAL"

BOT="$WORK/bot"
echo "generate"
check "new-bot.sh writes the repo" bash "$NEW" "$BOT" --name "MaiPai for Sample" --command sample --package maipai-sample --module maipai_sample --repo getmaipai/sample
check "new-bot.sh refuses a missing value" bash -c "! bash '$NEW' '$WORK/none' --name X --command x"
check_fails "new-bot.sh refuses a bad command" bash "$NEW" "$WORK/bad" --name X --command "Bad Cmd" --package maipai-x --module maipai_x --repo getmaipai/x
check "root files exist" bash -c "cd '$BOT' && for f in AGENTS.md CLAUDE.md README.md SECURITY.md SUPPORT.md CONTRIBUTING.md CODE_OF_CONDUCT.md VERIFY.md .gitignore .gitleaks.toml .githooks/pre-commit .githooks/commit-msg .githooks/pre-push .github/ISSUE_TEMPLATE/config.yml scripts/check.sh scripts/hygiene-check.sh .bot-template .bot-template-ignore; do test -f \$f || { echo missing \$f; exit 1; }; done"
check "hooks and scripts are executable" bash -c "cd '$BOT' && test -x .githooks/pre-commit && test -x .githooks/commit-msg && test -x .githooks/pre-push && test -x scripts/check.sh"

echo "content"
check "no placeholder remains" bash -c "! grep -rIn -E '@@[A-Z_]+@@' '$BOT'"
check "sample values are in place" bash -c "grep -q 'MaiPai for Sample' '$BOT/AGENTS.md' && grep -q 'maipai_sample' '$BOT/scripts/boundary-check.sh' && grep -q 'getmaipai/sample' '$BOT/.github/ISSUE_TEMPLATE/config.yml' && grep -q 'sample check' '$BOT/SUPPORT.md'"
for w in "${FORBIDDEN[@]}"; do
  check "no '$w' anywhere in the repo" bash -c "! grep -rIil '$w' '$BOT'"
done
check "no em dash anywhere" bash -c "! grep -rIn \$'\xe2\x80\x94' '$BOT'"
check "AGENTS.md is under 100 lines" bash -c "test \$(wc -l < '$BOT/AGENTS.md') -lt 100"
check "AGENTS.md has the owner routing line and a '## This robot' section" bash -c "grep -q 'edits go to API workers and Codex first' '$BOT/AGENTS.md' && grep -qx '## This robot' '$BOT/AGENTS.md'"
check "every shell script parses" bash -c "cd '$BOT' && for f in scripts/*.sh .githooks/*; do bash -n \$f || exit 1; done"
check "every python script compiles" bash -c "cd '$BOT' && for f in scripts/*.py; do python3 -c \"import ast,sys; ast.parse(open(sys.argv[1]).read())\" \$f || exit 1; done"

echo "overwrite rules"
echo "my own text" > "$BOT/SUPPORT.md"
check "a second run keeps an existing file" bash -c "bash '$NEW' '$BOT' --name 'MaiPai for Sample' --command sample --package maipai-sample --module maipai_sample --repo getmaipai/sample | grep -q 'kept:      SUPPORT.md' && grep -q 'my own text' '$BOT/SUPPORT.md'"
check "the force flag overwrites it" bash -c "bash '$NEW' '$BOT' --name 'MaiPai for Sample' --command sample --package maipai-sample --module maipai_sample --repo getmaipai/sample --force | grep -q 'replaced:  SUPPORT.md' && ! grep -q 'my own text' '$BOT/SUPPORT.md'"

echo "hygiene"
FILES="$(cd "$BOT" && find . -type f ! -path './.git/*' | sed 's|^\./||' | LC_ALL=C sort)"
check "hygiene-check.sh passes on the generated files" bash -c "cd '$BOT' && bash scripts/hygiene-check.sh $(echo $FILES) | grep -q '^hygiene: ok'"
printf 'A sentence with a dash \xe2\x80\x94 in it.\n' > "$BOT/bad-dash.md"
check_fails "hygiene-check.sh catches an em dash" bash -c "cd '$BOT' && bash scripts/hygiene-check.sh bad-dash.md"
printf 'The colour is grey.\n' > "$BOT/bad-spelling.md"
check_fails "hygiene-check.sh catches a British spelling" bash -c "cd '$BOT' && bash scripts/hygiene-check.sh bad-spelling.md"
printf 'We study %s here.\n' "${FORBIDDEN[0]}" > "$BOT/bad-word.md"
check_fails "hygiene-check.sh catches a word from the private list" bash -c "cd '$BOT' && bash scripts/hygiene-check.sh bad-word.md"
rm -f "$BOT/bad-dash.md" "$BOT/bad-spelling.md" "$BOT/bad-word.md"

echo "drift"
check "sync-bot.sh --check reports no drift after generation" bash -c "bash '$SYNC' '$BOT' --check | grep -q 'no drift'"
echo "# local edit" >> "$BOT/scripts/timeout.sh"
check_fails "sync-bot.sh --check reports a changed script" bash "$SYNC" "$BOT" --check
check "the report names the script" bash -c "bash '$SYNC' '$BOT' --check | grep -q 'drift: scripts/timeout.sh'"
check "sync-bot.sh --apply restores it" bash -c "bash '$SYNC' '$BOT' --apply | grep -q 'updated: scripts/timeout.sh' && bash '$SYNC' '$BOT' --check | grep -q 'no drift'"
rm -f "$BOT/scripts/run-bg.sh"
check "a missing script is reported and restored" bash -c "bash '$SYNC' '$BOT' --check | grep -q 'drift: scripts/run-bg.sh (missing)'; bash '$SYNC' '$BOT' --apply >/dev/null; test -f '$BOT/scripts/run-bg.sh' && bash '$SYNC' '$BOT' --check | grep -q 'no drift'"
echo "# bot-only note" >> "$BOT/scripts/gitx.sh"
echo "scripts/gitx.sh" >> "$BOT/.bot-template-ignore"
check "a file in .bot-template-ignore is not reported" bash -c "bash '$SYNC' '$BOT' --check | grep -q 'no drift'"
printf '\nBot text kept below the marker.\n' >> "$BOT/AGENTS.md"
check "text under '## This robot' is not drift" bash -c "bash '$SYNC' '$BOT' --check | grep -q 'no drift'"
sed -i.bak 's/^- No em dashes.*$/- changed rule/' "$BOT/AGENTS.md"; rm -f "$BOT/AGENTS.md.bak"
check_fails "a changed rule above the marker is drift" bash "$SYNC" "$BOT" --check
check "--apply restores the rules and keeps the bot text" bash -c "bash '$SYNC' '$BOT' --apply >/dev/null; grep -q 'Bot text kept below the marker' '$BOT/AGENTS.md' && ! grep -q 'changed rule' '$BOT/AGENTS.md' && bash '$SYNC' '$BOT' --check | grep -q 'no drift'"

echo "gate in a git repo"
(
  cd "$BOT" || exit 1
  git init -q . && git init -q --bare "$WORK/origin.git" && git remote add origin "$WORK/origin.git"
  python3 scripts/make-script-index.py >/dev/null && git add -A && python3 scripts/repo-map.py >/dev/null
) >"$WORK/gitinit.out" 2>&1 || { bad "git setup"; cat "$WORK/gitinit.out"; }
check "the script index writes and checks clean" bash -c "cd '$BOT' && git add -A && python3 scripts/make-script-index.py >/dev/null && python3 scripts/make-script-index.py --check | grep -q 'script-index: ok'"
check "the repo index writes and checks clean" bash -c "cd '$BOT' && python3 scripts/repo-map.py >/dev/null && git add -A && python3 scripts/repo-map.py >/dev/null && python3 scripts/repo-map.py --check | grep -q 'repo-map: ok'"
check "the pre-commit hook passes on the generated tree" bash -c "cd '$BOT' && bash scripts/install-hooks.sh >/dev/null && git add -A && bash .githooks/pre-commit | grep -q 'hygiene: ok'"
check "scripts/check.sh passes on the committed tree" bash -c "cd '$BOT' && git add -A && git -c core.hooksPath=/dev/null commit -q -m 'Start from the template' && git push -q origin HEAD:main && bash scripts/check.sh | tail -n 1 | grep -q 'check: ALL PASSED'"
mkdir -p "$BOT/host/maipai_sample"
printf 'import maipai_other_bot\n' > "$BOT/host/maipai_sample/app.py"
check_fails "boundary-check.sh refuses an import of another MaiPai module" bash "$BOT/scripts/boundary-check.sh"
printf 'import maipai_bot_host\nimport maipai_sample\n' > "$BOT/host/maipai_sample/app.py"
check "boundary-check.sh accepts the pinned host and the own module" bash -c "cd '$BOT' && bash scripts/boundary-check.sh | grep -q 'boundary: ok'"

printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host @ git+https://github.com/getmaipai/commons@bot-host-v0.1.0#subdirectory=bot-host",\n]\n' > "$BOT/host/pyproject.toml"
check_fails "boundary-check.sh refuses a bare tag URL pin" bash "$BOT/scripts/boundary-check.sh"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host @ git+https://github.com/getmaipai/commons@7e0641dc3922a16d58d445816558e0e7ea172eb6#subdirectory=bot-host",  # pinned to the commit of tag bot-host-v0.5.0\n]\n' > "$BOT/host/pyproject.toml"
check "boundary-check.sh accepts a commit pin that names its tag" bash -c "cd '$BOT' && bash scripts/boundary-check.sh | grep -q 'boundary: ok'"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host @ git+https://github.com/getmaipai/commons@7e0641dc3922a16d58d445816558e0e7ea172eb6#subdirectory=bot-host",\n]\n' > "$BOT/host/pyproject.toml"
check_fails "boundary-check.sh refuses a commit pin that names no tag" bash "$BOT/scripts/boundary-check.sh"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host @ git+https://github.com/getmaipai/commons@7e0641dc3922a16d58d445816558e0e7ea172eb6#subdirectory=bot-host",  # pinned to the commit of tag bot-host-v0.5.0\n]\n' > "$BOT/host/pyproject.toml"
mkdir -p "$BOT/host/maipai_extra" "$BOT/docs/design"; printf 'import maipai_extra\n' > "$BOT/host/maipai_sample/extra_use.py"; printf 'x = 1\n' > "$BOT/host/maipai_extra/__init__.py"
check_fails "boundary-check.sh refuses another module not on the allow list" bash "$BOT/scripts/boundary-check.sh"
printf 'maipai_extra\n' > "$BOT/docs/design/boundary-modules.txt"
check "boundary-check.sh accepts a module on the allow list" bash -c "cd '$BOT' && bash scripts/boundary-check.sh | grep -q 'boundary: ok'"
rm -f "$BOT/host/maipai_sample/extra_use.py" "$BOT/docs/design/boundary-modules.txt"; rm -rf "$BOT/host/maipai_extra"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host",\n]\n' > "$BOT/host/pyproject.toml"
check_fails "boundary-check.sh refuses an unpinned maipai-bot-host" bash "$BOT/scripts/boundary-check.sh"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-home>=1",\n]\n' > "$BOT/host/pyproject.toml"
check_fails "boundary-check.sh refuses a dependency on another MaiPai package" bash "$BOT/scripts/boundary-check.sh"
printf '[project]\nname = "maipai-sample"\ndependencies = [\n  "maipai-bot-host @ git+https://github.com/getmaipai/commons@7e0641dc3922a16d58d445816558e0e7ea172eb6#subdirectory=bot-host",  # pinned to the commit of tag bot-host-v0.5.0\n]\n' > "$BOT/host/pyproject.toml"
printf 'x = 1\n' > "$BOT/host/maipai_sample/shell_style.py"
check_fails "boundary-check.sh refuses a copy of a shared bot-host module" bash "$BOT/scripts/boundary-check.sh"
printf 'host/maipai_sample/shell_style.py\n' > "$BOT/docs/design/boundary-debt.txt"
check "boundary-check.sh accepts a duplicate that is on the debt list" bash -c "cd '$BOT' && bash scripts/boundary-check.sh | grep -q 'boundary: ok'"
rm -f "$BOT/host/maipai_sample/shell_style.py" "$BOT/docs/design/boundary-debt.txt"
mkdir -p "$BOT/docs/user"; printf '# Faq\n' > "$BOT/docs/user/faq.md"
check_fails "boundary-check.sh refuses a copy of a shared docs page" bash "$BOT/scripts/boundary-check.sh"
rm -f "$BOT/docs/user/faq.md"
printf 'LABEL = "Cloud"\n' > "$BOT/host/maipai_sample/label.py"
check_fails "cloud-label-check.sh refuses Cloud as a label" bash "$BOT/scripts/cloud-label-check.sh"
printf 'host/maipai_sample/label.py\n' > "$BOT/docs/design/cloud-label-allow.txt"
check "cloud-label-check.sh accepts a file on its allow list" bash -c "cd '$BOT' && bash scripts/cloud-label-check.sh | grep -q 'cloud-label: ok'"
printf 'x = "Cloud notice"  # uses_cloud_service\n' > "$BOT/host/maipai_sample/label.py"; rm -f "$BOT/docs/design/cloud-label-allow.txt"
check "cloud-label-check.sh accepts the uses_cloud_service flag line" bash -c "cd '$BOT' && bash scripts/cloud-label-check.sh | grep -q 'cloud-label: ok'"
rm -f "$BOT/host/maipai_sample/label.py"
check "AGENTS.md carries the Commons first section" grep -qx '## Commons first' "$BOT/AGENTS.md"
echo
if [ "$fails" -eq 0 ]; then echo "PASS ($checks checks)"; exit 0; fi
echo "FAIL ($fails of $checks checks failed)"; exit 1
