#!/usr/bin/env bash
# Builds the docs-kit scaffold in a throwaway fake repo, offline of CI: new-site.sh, bun install, bun run build.
# Prints the output folder on the last line. Used by docs-kit/tests/scaffold.test.ts and by hand.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
# The org standards core (getmaipai/.github), next to the main commons checkout. Override with MAIPAI_STANDARDS_DIR.
common="$(git -C "$here" rev-parse --path-format=absolute --git-common-dir)"
export MAIPAI_STANDARDS_DIR="${MAIPAI_STANDARDS_DIR:-$(cd "$(dirname "$common")/../.github" && pwd)}"
work="${1:-$(mktemp -d)}"
mkdir -p "$work/docs/user" "$work/docs/plans" "$work/shared/docs/user/shared"
cat > "$work/CHANGELOG.md" <<'MD'
# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-01

- Adds the first sample feature.
- Fixes the second sample problem.
MD
cat > "$work/docs/user/start.md" <<'MD'
---
type: how-to
audience: user
---
# Start the sample

You can start the sample in one step.

## Open it

1. Open the sample.
MD
printf '# A plan\n\nNever published.\n' > "$work/docs/plans/plan.md"
# BAD_PAGE=1 adds a page the docs gate must refuse (the build has to fail).
if [ -n "${BAD_PAGE:-}" ]; then
  cat > "$work/docs/user/bad.md" <<'MD'
---
type: how-to
audience: user
---
# Fix the sample!

Please click on the sample, simply.

## Do it

1. Click here.
MD
fi
# A page shared from another repo (a sibling checkout), included through docs-sources.json.
cat > "$work/shared/docs/user/shared/privacy.md" <<'MD'
---
type: explanation
audience: user
---
# Privacy of the sample

Nothing leaves your home. See [the glossary](words.md) for what each term means.

## What stays home

Everything.
MD
cat > "$work/shared/docs/user/shared/words.md" <<'MD'
---
type: reference
audience: user
---
# Glossary

Each term in the sample, in one place.

## Terms

Sample: a small thing that shows how the site works.
MD
mkdir -p "$work/docs/site"
printf '{ "sources": [ { "from": "shared/docs/user/shared", "into": "user/shared" } ] }\n' > "$work/docs-sources.json.tmp"
# Two real repos: the site's own, and the one that owns the shared page. The gate reads git's file list.
git -C "$work" init -q
git -C "$work/shared" init -q
# The kit as a consumer sees a tag worktree: sources only, no node_modules.
mkdir -p "$work/kit"
rsync -a --exclude node_modules "$here/docs-kit/" "$work/kit/"
bash "$here/scripts/new-site.sh" "$work/docs/site" --name "MaiPai Sample" --repo getmaipai/sample --kit "$work/kit" >/dev/null
cd "$work/docs/site"
# A real product picture (a diagram) so the landing check passes. NO_PICTURE=1 leaves the placeholder: the build must fail.
if [ -z "${NO_PICTURE:-}" ]; then
  mkdir -p public/screens
  printf '%s' '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#eee"/><text x="20" y="95" font-size="16">Sample overview</text></svg>' > public/screens/overview.svg
  sed -i.bak 's#/screens/TODO-screenshot.png#/screens/overview.svg#; s#TODO one sentence on what the picture shows#The sample overview screen with one panel#' features.json
  rm -f features.json.bak
fi
mv "$work/docs-sources.json.tmp" docs-sources.json
bun install --silent
bun run build
echo "$work/docs/site/out"
