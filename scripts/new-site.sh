#!/usr/bin/env bash
# One-command copy of the docs-kit site scaffold into a repo.
#   bash scripts/new-site.sh <repo>/docs/site --name "MaiPai Bot" --repo getmaipai/bot [--product bot] [--kit <docs-kit dir>]
# Refuses to write into a non-empty target. Prints the next three steps.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
usage() { echo 'usage: new-site.sh <target-dir> --name "MaiPai Bot" --repo owner/repo [--product slug] [--kit <docs-kit dir>]' >&2; exit 2; }

[ $# -ge 1 ] || usage
target="$1"; shift
name=""; repo=""; product=""; kit=""
while [ $# -gt 0 ]; do
  case "$1" in
    --name) name="${2:-}"; shift 2 ;;
    --repo) repo="${2:-}"; shift 2 ;;
    --product) product="${2:-}"; shift 2 ;;
    --kit) kit="${2:-}"; shift 2 ;;
    *) usage ;;
  esac
done
[ -n "$name" ] && [ -n "$repo" ] || usage
case "$repo" in */*) ;; *) echo "--repo must look like owner/repo" >&2; exit 2 ;; esac
user="${repo%%/*}"; rname="${repo##*/}"
product="${product:-$rname}"
slug="$rname"

if [ -e "$target" ] && [ -n "$(ls -A "$target" 2>/dev/null)" ]; then
  echo "new-site: $target is not empty; pick a new folder so nothing is overwritten." >&2; exit 1
fi

# The kit: the newest docs-kit tag through ensure-tag.sh (the consumer pin pattern), else this checkout.
if [ -z "$kit" ]; then
  tag="$(git -C "$here" tag --list 'docs-kit-v*' --sort=-v:refname 2>/dev/null | head -1 || true)"
  if [ -n "$tag" ]; then kit="$(bash "$here/scripts/ensure-tag.sh" docs-kit "$tag")/docs-kit"; else kit="$here/docs-kit"; fi
fi
[ -f "$kit/package.json" ] || { echo "new-site: no docs-kit at $kit" >&2; exit 1; }

mkdir -p "$target"
target="$(cd "$target" && pwd)"
cp -R "$here/docs-kit/scaffold/." "$target/"
kitdep="file:$(python3 -c 'import os,sys;print(os.path.relpath(sys.argv[1],sys.argv[2]))' "$(cd "$kit" && pwd)" "$target")"

# Fill the placeholders in every text file (never the images).
find "$target" -type f \( -name '*.json' -o -name '*.ts' -o -name '*.tsx' -o -name '*.mjs' -o -name '*.css' -o -name '*.md' -o -name '*.svg' \) -print0 |
  while IFS= read -r -d '' f; do
    NAME="$name" SLUG="$slug" USER_="$user" REPO="$rname" PRODUCT="$product" KITDEP="$kitdep" python3 - "$f" <<'PY'
import os, sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()
for k, v in (('__NAME__', 'NAME'), ('__SLUG__', 'SLUG'), ('__USER__', 'USER_'), ('__REPO__', 'REPO'), ('__PRODUCT__', 'PRODUCT'), ('__KIT_DEP__', 'KITDEP')):
    s = s.replace(k, os.environ[v])
open(p, 'w', encoding='utf8').write(s)
PY
  done

cat <<DONE
Site scaffold written to $target
  1. cd $target && bun install
  2. Edit features.json (every TODO), replace public/brand/logo-*.svg with the real logo from brand/.
  3. bun run build   (the static site lands in out/; publishing is a local build and push to gh-pages, no workflow)
Read $target/README.md first.
DONE
