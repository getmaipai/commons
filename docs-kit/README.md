# @maipai/docs-kit

The one site kit for every MaiPai product site: tokens, nav, footer, landing blocks and sponsor list, plus a scaffold that gives a new repo a conforming site. Merged from the Stack and Home site kits (2026-12-08).

- `src/`: the kit. `blocks.tsx` (Nav, Footer, Hero, Section, Stats, cards, Sponsors), `client.tsx` (theme toggle, copy command), `kit.css` (every class and token), `sponsors.json` (the one sponsor list), `types.ts` (`SiteConfig`).
- `scaffold/`: the site template (landing from `features.json` and the latest `CHANGELOG.md` section, docs layout, About, Legal, docs sync with the gate). Its own README is the how-to.
- `scripts/check-no-stars.ts`: fails on a star count, star button or stargazer lookup. The scaffold build runs it.
- `../scripts/new-site.sh`: the one-command copy.

## Chrome standard

Nav: Features (optional), one Docs link, Sponsor, "View on GitHub", theme toggle, Get started. Footer: links, Legal notice, and "Code and documentation are licensed under AGPL-3.0." No star counts anywhere. A site cannot add nav links; extra links go in `footerLinks`.

## Adopt it

1. From commons: `bash scripts/new-site.sh <repo>/docs/site --name "MaiPai Bot" --repo getmaipai/bot`.
2. Fill `features.json`, add the logo, `bun install`, `bun run build`.
3. An existing site swaps `src/kit/` for `import ... from '@maipai/docs-kit'`, the `file:` dependency and `@import '@maipai/docs-kit/kit.css'`.

## What differed between the two copies

Only `blocks.tsx` and `types.ts`. Stack linked Docs with a plain anchor and added `extraLinks`; Home used `next/link` and an `integrationsHref`. Both showed a star button. The merge keeps Stack's single Docs link, uses `next/link` for internal paths and plain anchors for full URLs, replaces `extraLinks` and `integrationsHref` with footer-only `footerLinks`, and drops `stars.ts`.
