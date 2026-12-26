<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/getmaipai/.github/main/brand/maipai-brand-logo-dark.png">
    <img src="https://raw.githubusercontent.com/getmaipai/.github/main/brand/maipai-brand-logo-light.png" alt="The MaiPai logo" width="320">
  </picture>
</p>

<h3 align="center">The shared libraries behind every MaiPai product.</h3>

<p align="center">

[Documentation](docs/dev.md) · [Releases](https://github.com/getmaipai/commons/tags) · [Sponsor](https://github.com/sponsors/JesseWebDotCom)

</p>

Code every MaiPai product imports, published once and pinned by tag rather than copied. Nothing here phones home, and nothing here imports a product. Decided 2026-09-20 (see [the design record](docs/dev.md)) when the Stack became Home's engine layer.

![Diagram: the ui, core and spec libraries and the docs-kit site kit in commons, and the products that pin each by tag.](docs/images/workspaces.svg)

Status: pre-1.0. Home and the Stack run these libraries daily; expect rough edges.

## Workspaces and their tags

| Workspace | Package | Consumers |
|---|---|---|
| `ui/` | `@maipai/ui` | Home, Stack admin (Go and catalog packages later) |
| `core/` | `@maipai/core` | Home, Stack |
| `spec/` | `@maipai/spec` | Home, Stack, Catalog (Bot and Go later) |
| `docs-kit/` | `@maipai/docs-kit` | Every product's public site (Stack, Home, paddy, bot, stackchan) |
| `bot-host/` | `maipai-bot-host` (Python) | every bot repo (`stackchan`, `reachy-mini`, later ones) |
| `code-agent/` | `@maipai/code-agent` | MaiPai coding sessions (shared Pi pin, guards, approval and todo extensions) |
| `bot-template/` | none (scripts and files, not a package) | every bot repo, through `new-bot.sh` and `sync-bot.sh` |

Cut a tag with `scripts/cut-tag.sh <workspace> <tag> [<ref>] [--push]`. It reads `<workspace>/package.json`, so it works for
`ui`, `core`, `spec`, `docs-kit` and `code-agent`, and it cannot tag `bot-host` (a Python package with a `pyproject.toml`) or
`bot-template` (no package file). It refuses when the version at the tagged commit differs from the tag's version, and never moves an
existing tag (ui-v0.5.1014 was once cut at version 0.5.1013 and broke Home's static check).

A consumer pins one of these tags and states it in its own dev docs. Bumping is two edits in the consumer: the tag in its
`scripts/check.sh` and the matching `file:` path in its
`package.json`, then `bun install --force`; the consumer's gate calls
`scripts/ensure-tag.sh <workspace> <tag>` here, which creates a read-only
worktree of that tag beside this checkout the first time and reuses it after
(the `@maipai/standards` pattern, no registry).

The current tag of each workspace is `git tag --list '<workspace>-v*' --sort=-v:refname |
head -1` and the top entry of that workspace's `CHANGELOG.md`; each
consumer's pin is the tag string in its own `scripts/check.sh`, never
copied here.

Nothing in `commons` imports a product. A consuming repo resolves each
workspace from the per-tag worktree, never from this working checkout
(`MAIPAI_COMMONS_DIR` tells a consumer where this repo is; the default is the
sibling folder); see [docs/dev.md](docs/dev.md) for the pin mechanics,
SHARED-PIN-01, and why there is no registry.

Org standards apply and are auto-loaded from the parent directory
`CLAUDE.md` (source: [getmaipai/.github](https://github.com/getmaipai/.github)).

`bash scripts/check.sh` from the repo root is the pre-commit gate: each
workspace's own lint and tests, then the pinned `@maipai/standards` core
(std-v0.4.3, resolved through a per-tag worktree beside this checkout).

## Documentation

- [Developer docs](docs/dev.md): the pin mechanics, SHARED-PIN-01, and why there is no registry.
- [Site kit](docs-kit/README.md): the `@maipai/docs-kit` package and its scaffold.
- Found a bug? Open an issue on this repo.

## How it was built

MaiPai Commons was built with the help of AI. All code is tested and scanned before release.

## Sponsor

MaiPai is free and open source. Sponsorships pay for the hardware and time it takes to build and test it. [Sponsor on GitHub](https://github.com/sponsors/JesseWebDotCom).

<details>
<summary>Legal notice</summary>

MaiPai is open-source software for personal, self-hosted, non-commercial use by you and your household. It is not affiliated with, endorsed by, or sponsored by any platform it can connect to. All product names and trademarks belong to their respective owners. You are responsible for complying with the terms and laws that apply to you and the services you access.

</details>

Code and documentation are licensed under [AGPL-3.0](LICENSE).
