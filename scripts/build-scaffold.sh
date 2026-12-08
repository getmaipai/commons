#!/usr/bin/env bash
# Builds the docs-kit scaffold in a throwaway fake repo, offline of CI: new-site.sh, bun install, bun run build.
# Prints the output folder on the last line. Used by docs-kit/tests/scaffold.test.ts and by hand.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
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
# A page shared from another repo (a sibling checkout), included through docs-sources.json.
cat > "$work/shared/docs/user/shared/privacy.md" <<'MD'
---
type: explanation
audience: user
---
# Privacy of the sample

Nothing leaves your home. See [Start the sample](../../../../docs/user/start.md) to begin.

## What stays home

Everything.
MD
mkdir -p "$work/docs/site"
printf '{ "sources": [ { "from": "shared/docs/user/shared", "into": "user/shared" } ] }\n' > "$work/docs-sources.json.tmp"
# The kit as a consumer sees a tag worktree: sources only, no node_modules.
mkdir -p "$work/kit"
rsync -a --exclude node_modules "$here/docs-kit/" "$work/kit/"
bash "$here/scripts/new-site.sh" "$work/docs/site" --name "MaiPai Sample" --repo getmaipai/sample --kit "$work/kit" >/dev/null
cd "$work/docs/site"
mv "$work/docs-sources.json.tmp" docs-sources.json
MAIPAI_STANDARDS_DIR="$work/no-standards" bun install --silent
MAIPAI_STANDARDS_DIR="$work/no-standards" bun run build
echo "$work/docs/site/out"
