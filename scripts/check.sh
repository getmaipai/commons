#!/usr/bin/env bash
# MaiPai Shared pre-commit gate. Runs each populated workspace's own
# lint and tests, then the pinned @maipai/standards core. See docs/dev.md.
# With --docs it runs only the standards core, the gate for a commit that
# touches only Markdown. With --pre (tier T1, `scripts/wt.sh check`) it runs
# installs, lint and typecheck per workspace, ruff, regenerates spec/gen
# without failing on drift, and the standards core; the tests beside the
# changed files run from wt.sh, and the full gate (no flag) stays the T2 gate.
set -euo pipefail
cd "$(dirname "$0")/.."

DOCS_ONLY=0; PRE_ONLY=0
case "${1:-}" in
  --docs) DOCS_ONLY=1 ;;
  --pre) PRE_ONLY=1; echo "== scope: pre (lint, typecheck, regenerated files, standards core)" ;;
  "") ;;
  *) echo "unknown option '$1'; use --docs (standards core only), --pre (cheap preflight) or no flag (full gate)."; exit 2 ;;
esac

STANDARDS_REPO="${MAIPAI_STANDARDS_DIR:-../.github}"
STANDARDS_REPO="$(cd "$STANDARDS_REPO" && pwd)"
export MAIPAI_STANDARDS_DIR="$STANDARDS_REPO"
STD_TAG="std-v0.4.3"
if [ ! -x "$STANDARDS_REPO/standards/bin/ensure-tag.sh" ]; then
  echo "getmaipai/.github is missing at $STANDARDS_REPO or older than std-v0.4.3 (set MAIPAI_STANDARDS_DIR to a checkout that has standards/bin/ensure-tag.sh)"
  exit 1
fi
STANDARDS_DIR="$(bash "$STANDARDS_REPO/standards/bin/ensure-tag.sh" "$STD_TAG")"
if [ "$(cat "$STANDARDS_DIR/standards/VERSION")" != "${STD_TAG#std-v}" ]; then
  echo "@maipai/standards at $STANDARDS_DIR is $(cat "$STANDARDS_DIR/standards/VERSION"), but the tag is $STD_TAG"
  exit 1
fi

if [ "$DOCS_ONLY" = 0 ]; then
  # Installed first, every workspace, before any workspace lints: ui's
  # own tsc follows a raw relative import into spec/gen/ts/*.ts (spec's
  # source, not the installed @maipai/spec package), which itself
  # imports zod - found live in a fresh worktree's gate run, "ui: lint"
  # failing on spec's missing node_modules because the old single loop
  # installed, linted and tested one workspace at a time in the same
  # core/ui/spec order lint itself needs to already be satisfied for.
  for workspace in core ui spec docs-kit; do
    if [ -f "$workspace/package.json" ]; then
      echo "== $workspace: install"
      (cd "$workspace" && bun install --silent)
    fi
  done

  if [ -f "spec/package.json" ]; then
    # status-fixtures.test.ts reads schemas.resolved/; gen-py.sh also builds
    # this ignored bundle later, but TypeScript tests need it beforehand, so it
    # runs before the test loop (a fresh worktree has no bundle yet).
    echo "== spec: resolve schemas"
    # Bundle from the pinned tag checkout, never the sibling working tree,
    # which may be behind or dirty.
    (cd spec && MAIPAI_STANDARDS_DIR="$(cd "$STANDARDS_DIR" && pwd)" bun run scripts/bundle-schemas.ts)
  fi

  for workspace in core ui spec docs-kit; do
    if [ -f "$workspace/package.json" ]; then
      echo "== $workspace: lint"
      (cd "$workspace" && bun run lint)

      if [ "$PRE_ONLY" = 0 ]; then
        echo "== $workspace: test"
        (cd "$workspace" && bun test)
      fi
    fi
  done

  if [ -f "code-agent/package.json" ]; then (cd code-agent && bun install --silent && { [ "$PRE_ONLY" = 1 ] || bun test; }); fi

  if [ -f "spec/pyproject.toml" ]; then
    echo "== spec: ruff"
    (cd spec && uv run ruff check . && uv run ruff format --check .)

    if [ "$PRE_ONLY" = 0 ]; then
      echo "== spec: pytest"
      (cd spec && uv run pytest tests/py -q)
    fi
  fi

  if [ -f "bot-host/pyproject.toml" ]; then
    echo "== bot-host: ruff"
    (cd bot-host && uv run --python 3.13 ruff check . && uv run --python 3.13 ruff format --check .)

    if [ "$PRE_ONLY" = 0 ]; then
      echo "== bot-host: pytest"
      (cd bot-host && uv run --python 3.13 pytest -q)
      # A clean environment must install the package and import it, as a bot repo's pin does.
      echo "== bot-host: clean install"
      BH_TMP="$(mktemp -d)"
      (cd bot-host && uv build --wheel --out-dir "$BH_TMP/dist" >/dev/null \
        && uv venv --python 3.13 "$BH_TMP/venv" >/dev/null \
        && uv pip install --python "$BH_TMP/venv/bin/python" "$BH_TMP"/dist/*.whl >/dev/null \
        && (cd "$BH_TMP" && "$BH_TMP/venv/bin/python" -c "import maipai_bot_host as m; assert m.__version__ != '0.0.0+source', m.__version__; from maipai_bot_host import i18n_tier1 as t1; assert t1.files('nl'), 'the wheel carries no word files'; assert m.__file__ and 'site-packages' in m.__file__")) \
        || { rm -rf "$BH_TMP"; echo "bot-host: the built wheel did not install and import in a clean venv."; exit 1; }
      rm -rf "$BH_TMP"
    fi
  fi

  # ensure-tag.sh: proves it creates a worktree for an existing tag and
  # reuses it on a second call (SHARED-PIN-01), and refuses an unknown
  # tag. core-v0.1.0 always exists in this repo's history, so it's a
  # stable fixture. Leaves the resulting ../commons-tags/core-core-v0.1.0
  # worktree in place afterward on purpose - that cache is meant to be
  # reused by real consumer pins, not torn down by the gate that proved
  # it works.
  if [ "$PRE_ONLY" = 0 ]; then
    echo "== ensure-tag.sh: create, reuse, refuse-unknown"
    FIRST_PATH="$(bash scripts/ensure-tag.sh core core-v0.1.0)"
    SECOND_PATH="$(bash scripts/ensure-tag.sh core core-v0.1.0)"
    if [ "$FIRST_PATH" != "$SECOND_PATH" ] || [ ! -d "$FIRST_PATH" ]; then
      echo "ensure-tag.sh did not reuse the worktree it just created ($FIRST_PATH vs $SECOND_PATH)"
      exit 1
    fi
    if bash scripts/ensure-tag.sh core this-tag-does-not-exist >/dev/null 2>&1; then
      echo "ensure-tag.sh accepted an unknown tag; it must refuse"
      exit 1
    fi
  fi
fi

if [ "$DOCS_ONLY" = 0 ] && [ -d spec/schemas ]; then
  # spec/README.md, "Cross-repo schemas": a schema here $ref's a standards
  # schema by bare filename, so gen:ts/gen-py.sh silently produce a broken
  # import if the sibling checkout's own gen/ output is missing or stale.
  # Moved here from home/scripts/check.sh at spec-v0.1.0 (this workspace's
  # own schemas/gen/ live here now, not in a product). Runs after the
  # workspace loop above so spec's own node_modules are already
  # installed - no second `bun install` here.
  echo "== spec: standards gen/ presence"
  STANDARDS_DIR_ABS="$(cd "$STANDARDS_DIR" && pwd)"
  for lang in ts py; do
    dir="$STANDARDS_DIR_ABS/standards/gen/$lang"
    if [ ! -d "$dir" ] || [ -z "$(ls -A "$dir" 2>/dev/null)" ]; then
      echo "missing or empty $dir - generate the sibling @maipai/standards checkout's own gen/ output first (its own gen:ts / gen-py.sh)."
      exit 1
    fi
  done

  echo "== spec: regenerate and check for drift"
  export MAIPAI_STANDARDS_DIR="$STANDARDS_DIR_ABS"
  (cd spec && bun run gen:ts >/dev/null)
  (cd spec && bash scripts/gen-py.sh >/dev/null)
  if ! git diff --quiet -- spec/gen; then
    if [ "$PRE_ONLY" = 1 ]; then
      echo "spec/gen/ was out of date with spec/schemas/ and has been regenerated; commit it with your change."
      git --no-pager diff --stat -- spec/gen
    else
      echo "spec/gen/ is out of date with spec/schemas/. Run the gen scripts and commit the result."
      git --no-pager diff --stat -- spec/gen
      exit 1
    fi
  fi
fi

echo "== standards core ($STD_TAG)"
bash "$STANDARDS_DIR/standards/bin/check-core.sh" "$(pwd)"

echo "== all checks passed"
