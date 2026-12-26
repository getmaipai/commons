#!/usr/bin/env bash
# Cuts a workspace tag, refusing when the tagged commit's package.json version differs from the tag's version.
# ui-v0.5.1014 was once cut on a commit whose ui package said 0.5.1013; Home's static check then failed on every pin of it.
#
# Usage: scripts/cut-tag.sh <core|ui|spec> <tag> [<ref>=HEAD] [--push]
# Example: scripts/cut-tag.sh ui ui-v0.5.1016
set -euo pipefail
push=0
args=()
for a in "$@"; do if [ "$a" = "--push" ]; then push=1; else args+=("$a"); fi; done
if [ "${#args[@]}" -lt 2 ] || [ "${#args[@]}" -gt 3 ]; then
  echo "usage: cut-tag.sh <workspace> <tag> [<ref>] [--push]" >&2; exit 2
fi
ws="${args[0]}"; tag="${args[1]}"; ref="${args[2]:-HEAD}"
case "$tag" in "$ws"-v[0-9]*) ;; *) echo "cut-tag: tag '$tag' must look like $ws-vX.Y.Z." >&2; exit 2;; esac
want="${tag#"$ws"-v}"
commit="$(git rev-parse --verify "$ref^{commit}")" || { echo "cut-tag: no commit '$ref'." >&2; exit 2; }
have="$(git show "$commit:$ws/package.json" 2>/dev/null | sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)"
if [ -z "$have" ]; then echo "cut-tag: $ws/package.json at $ref has no version." >&2; exit 1; fi
if [ "$have" != "$want" ]; then
  echo "cut-tag: refusing $tag: $ws/package.json at $ref is version $have, but the tag says $want. Bump the package version in a commit, land it, then tag that commit. Never move a published tag." >&2
  exit 1
fi
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then echo "cut-tag: $tag already exists; tags are never moved. Cut the next version." >&2; exit 1; fi
git tag -a "$tag" "$commit" -m "$ws $want"
echo "cut-tag: $tag at $(git rev-parse --short "$commit")"
if [ "$push" = 1 ]; then git push origin "refs/tags/$tag"; fi
